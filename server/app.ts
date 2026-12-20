import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import {
  buildDancerLevelAssessment,
  DANCER_LEVELS,
  DEFAULT_LEVEL_THRESHOLDS,
  evaluateDancerLevel,
} from '../src/engine/levelEngine.ts';
import type {
  DancerLevelAssessment,
  DifficultyLevel,
  LevelChangeHistoryEntry,
  LevelChangeSource,
} from '../src/types/club.ts';
import { createGetCourseDeal, isGetCourseApiConfigured } from '../api/_getcourseApi.mjs';
import {
  fetchKinescopeVideoInfo,
  initKinescopeTusUpload,
} from '../api/_kinescopeSubmissions.mjs';
import {
  addSubmissionRecord,
  listSubmissions,
  loadSubmissionsStore,
  notifyCuratorTelegram,
  saveSubmissionsStore,
  updateSubmissionRecord,
} from '../api/_submissionsStore.mjs';
import adminHandler from '../api/admin.ts';
import { loadAdminStore } from '../api/_adminStore.mjs';
import type { AdminStoreData } from '../api/_adminStore.d.ts';
import { loadMetricsStore, saveMetricsStore } from '../api/_metricsStore.mjs';
import metricsHandler from '../api/metrics.ts';
import {
  applyGetCourseEvent,
  buildGetCourseCheckoutUrl,
  claimRecordForTelegram,
  computeCohortAccess,
  findSubscriptionByTelegramId,
  formatRuDateLabel,
  loadSubscriptionStore,
  normalizeTelegramId,
  registerPendingCheckout,
  resolveEffectiveStatus,
  saveSubscriptionStore,
  verifyTelegramInitData,
} from '../api/_subscriptionStore.mjs';

const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const DATA_DIR = process.env.HHC_DATA_DIR
  ? path.resolve(process.env.HHC_DATA_DIR)
  : process.env.VERCEL
    ? path.resolve('/tmp', 'high-heels-club-data')
    : path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DATA_DIR, 'club_assessments.json');

interface MemberDbRecord {
  telegramId: string;
  assessment: DancerLevelAssessment;
  level_history: LevelChangeHistoryEntry[];
  updated_at: string;
}

interface ClubDatabase {
  curatorPasscodeHash?: string;
  members: Record<string, MemberDbRecord>;
}

interface KinescopePlaybackPayload {
  hasVideo: boolean;
  provider: 'kinescope' | null;
  source?: 'kinescope_api' | 'fallback_embed';
  videoId?: string;
  embedUrl?: string;
  title?: string;
  status?: string;
  durationSeconds?: number;
  posterUrl?: string;
}

const DEFAULT_TEST_KINESCOPE_VIDEO = {
  videoId: '6c188475-761a-48e4-85b4-924de7663986',
  fallbackEmbedUrl: 'https://kinescope.io/embed/emc6FXqCmf4iy3gay2Uumw',
  fallbackTitle: '2190',
  fallbackDuration: 54.48,
};

const LESSON_KINESCOPE_MAP: Record<string, typeof DEFAULT_TEST_KINESCOPE_VIDEO> = {
  'tech-1': DEFAULT_TEST_KINESCOPE_VIDEO,
};

const kinescopeVideoCache = new Map<
  string,
  { expiresAt: number; payload: KinescopePlaybackPayload }
>();

async function resolveKinescopeVideo(
  mapping: typeof DEFAULT_TEST_KINESCOPE_VIDEO
): Promise<KinescopePlaybackPayload> {
  const cached = kinescopeVideoCache.get(mapping.videoId);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const token = process.env.KINESCOPE_API_TOKEN?.trim();
  if (token) {
    try {
      const response = await fetch(
        `https://api.kinescope.io/v1/videos/${encodeURIComponent(mapping.videoId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const body = (await response.json()) as {
          data?: {
            id?: string;
            title?: string;
            status?: string;
            duration?: number;
            embed_link?: string;
            poster?: { original?: string };
          };
        };
        const data = body?.data;
        if (data) {
          const status = data.status || 'done';
          const payload: KinescopePlaybackPayload = {
            hasVideo: true,
            provider: 'kinescope',
            source: 'kinescope_api',
            videoId: data.id || mapping.videoId,
            embedUrl: data.embed_link || mapping.fallbackEmbedUrl,
            title: data.title || mapping.fallbackTitle,
            status,
            durationSeconds:
              typeof data.duration === 'number' ? data.duration : mapping.fallbackDuration,
            posterUrl: data.poster?.original || undefined,
          };
          const ttlMs = status === 'processing' ? 10_000 : 60_000;
          kinescopeVideoCache.set(mapping.videoId, {
            expiresAt: Date.now() + ttlMs,
            payload,
          });
          return payload;
        }
      }
    } catch {
      // Fall back to embed metadata below without exposing any token details.
    }
  }

  return {
    hasVideo: true,
    provider: 'kinescope',
    source: 'fallback_embed',
    videoId: mapping.videoId,
    embedUrl: mapping.fallbackEmbedUrl,
    title: mapping.fallbackTitle,
    status: 'done',
    durationSeconds: mapping.fallbackDuration,
  };
}

const DEFAULT_DEMO_ASSESSMENT: DancerLevelAssessment = {
  skill_technique: 3,
  skill_musicality: 6,
  skill_plasticity: 5,
  skill_strength: 3,
  skill_emotions: 6,
  skill_improvisation: 4,
  average_skill_score: 4.5,
  calculated_level: 2,
  selected_level: 2,
  level_was_changed: false,
  level_updated_at: '2026-12-20T10:00:00.000Z',
};

function readDb(): ClubDatabase {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initial: ClubDatabase = {
        members: {
          tg_8492014: {
            telegramId: 'tg_8492014',
            assessment: DEFAULT_DEMO_ASSESSMENT,
            level_history: [],
            updated_at: DEFAULT_DEMO_ASSESSMENT.level_updated_at,
          },
        },
      };
      writeDb(initial);
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as ClubDatabase;
    return {
      curatorPasscodeHash: parsed.curatorPasscodeHash,
      members: parsed.members ?? {},
    };
  } catch {
    return { members: {} };
  }
}

function writeDb(db: ClubDatabase): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tempPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, DB_FILE);
}

interface SessionPayload {
  telegramId: string;
  role: 'member' | 'curator' | 'admin';
  displayName: string;
  exp: number;
}

function signSessionToken(payload: SessionPayload): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(authHeader: string | undefined): SessionPayload | null {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expected = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function hashPasscode(passcode: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPasscodeHash(passcode: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(passcode, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return crypto.timingSafeEqual(derived, storedBuf);
}

function isValidTelegramId(id: string): boolean {
  if (id === '__proto__' || id === 'constructor' || id === 'prototype') return false;
  return /^[a-zA-Z0-9_-]{2,64}$/.test(id);
}

function parseDifficultyLevel(val: unknown): DifficultyLevel | null {
  if (val === 1 || val === 2 || val === 3) return val;
  return null;
}

const VALID_SOURCES: ReadonlySet<LevelChangeSource> = new Set([
  'onboarding_override',
  'video_diagnostic',
  'curator_recommendation',
  'cycle_completed',
  'admin_manual',
]);

export function createApiApp(): express.Express {
  const app = express();
  const api = express.Router();

  app.use(express.json({ limit: '128kb' }));

  api.get('/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'high-heels-club',
      storage: process.env.VERCEL ? 'ephemeral-tmp' : 'local-file',
    });
  });

  api.get('/level/config', (_req, res) => {
    res.json({
      thresholds: DEFAULT_LEVEL_THRESHOLDS,
      levels: DANCER_LEVELS,
    });
  });

  api.post('/level/evaluate', (req, res) => {
    const body = req.body ?? {};
    const evaluation = evaluateDancerLevel({
      skill_technique: body.skill_technique,
      skill_musicality: body.skill_musicality,
      skill_plasticity: body.skill_plasticity,
      skill_strength: body.skill_strength,
      skill_emotions: body.skill_emotions,
      skill_improvisation: body.skill_improvisation,
    });

    if (!evaluation.valid) {
      res.status(400).json({
        error: evaluation.error,
        missingFields: evaluation.missingFields,
      });
      return;
    }

    res.json(evaluation);
  });

  api.post('/session/issue', (req, res) => {
    const telegramId = typeof req.body?.telegramId === 'string' ? req.body.telegramId.trim() : '';
    const displayName =
      typeof req.body?.displayName === 'string' && req.body.displayName.trim()
        ? req.body.displayName.trim().slice(0, 64)
        : 'Участница';

    if (!isValidTelegramId(telegramId)) {
      res.status(400).json({ error: 'Некорректный идентификатор участницы Telegram.' });
      return;
    }

    const token = signSessionToken({
      telegramId,
      role: 'member',
      displayName,
      exp: Date.now() + 1000 * 60 * 60 * 12,
    });

    res.json({ token, role: 'member', telegramId });
  });

  const DEFAULT_CURATOR_ACCESS_CODE = '111111';
  const getEffectiveCuratorCode = (): string =>
    process.env.CURATOR_ACCESS_CODE?.trim() || DEFAULT_CURATOR_ACCESS_CODE;

  api.get('/auth/curator-status', (_req, res) => {
    const activeCode = getEffectiveCuratorCode();
    const db = readDb();
    res.json({
      configured: Boolean(activeCode) || Boolean(db.curatorPasscodeHash),
      managedByEnv: Boolean(activeCode),
    });
  });

  api.post('/auth/curator-setup', (req, res) => {
    const activeCode = getEffectiveCuratorCode();
    if (activeCode) {
      res.status(403).json({ error: 'Код доступа куратора уже задан.' });
      return;
    }

    const db = readDb();
    if (db.curatorPasscodeHash) {
      res.status(409).json({ error: 'Код доступа куратора уже настроен. Выполните вход.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const curatorName =
      typeof req.body?.curatorName === 'string' && req.body.curatorName.trim()
        ? req.body.curatorName.trim().slice(0, 64)
        : 'Алина Соколова';

    if (passcode.length < 6 || passcode.length > 64) {
      res.status(400).json({ error: 'Код доступа должен содержать от 6 до 64 символов.' });
      return;
    }

    db.curatorPasscodeHash = hashPasscode(passcode);
    writeDb(db);

    const token = signSessionToken({
      telegramId: 'curator_staff',
      role: 'curator',
      displayName: curatorName,
      exp: Date.now() + 1000 * 60 * 60 * 8,
    });

    res.status(201).json({ token, role: 'curator', displayName: curatorName });
  });

  api.post('/auth/curator-login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    const requestedRole = req.body?.role === 'admin' ? 'admin' : 'curator';
    const displayName =
      typeof req.body?.curatorName === 'string' && req.body.curatorName.trim()
        ? req.body.curatorName.trim().slice(0, 64)
        : requestedRole === 'admin'
          ? 'Администратор клуба'
          : 'Алина Соколова';

    if (!passcode) {
      res.status(400).json({ error: 'Введите код доступа куратора.' });
      return;
    }

    const activeCode = getEffectiveCuratorCode();
    const db = readDb();

    let authenticated = false;
    if (activeCode) {
      const a = Buffer.from(passcode);
      const b = Buffer.from(activeCode);
      authenticated = a.length === b.length && crypto.timingSafeEqual(a, b);
    } else if (db.curatorPasscodeHash) {
      authenticated = verifyPasscodeHash(passcode, db.curatorPasscodeHash);
    } else {
      res.status(409).json({
        error: 'Код доступа куратора ещё не задан. Сначала выполните первичную настройку.',
        needsSetup: true,
      });
      return;
    }

    if (!authenticated) {
      res.status(401).json({ error: 'Неверный код доступа куратора.' });
      return;
    }

    const token = signSessionToken({
      telegramId: requestedRole === 'admin' ? 'admin_staff' : 'curator_staff',
      role: requestedRole,
      displayName,
      exp: Date.now() + 1000 * 60 * 60 * 8,
    });

    res.json({ token, role: requestedRole, displayName });
  });

  api.get('/members/:telegramId/assessment', (req, res) => {
    const { telegramId } = req.params;
    if (!isValidTelegramId(telegramId)) {
      res.status(400).json({ error: 'Некорректный идентификатор участницы.' });
      return;
    }

    const session = verifySessionToken(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Требуется авторизация сессии.' });
      return;
    }
    const isStaff = session.role === 'curator' || session.role === 'admin';
    if (!isStaff && session.telegramId !== telegramId) {
      res.status(403).json({ error: 'Недостаточно прав для просмотра данных другой участницы.' });
      return;
    }

    const db = readDb();
    const record = db.members[telegramId];
    if (!record) {
      res.status(404).json({ error: 'Оценка уровня участницы ещё не сохранена.' });
      return;
    }

    res.json(record);
  });

  api.post('/members/:telegramId/assessment', (req, res) => {
    const { telegramId } = req.params;
    if (!isValidTelegramId(telegramId)) {
      res.status(400).json({ error: 'Некорректный идентификатор участницы.' });
      return;
    }

    const session = verifySessionToken(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Требуется авторизация сессии.' });
      return;
    }
    const isStaff = session.role === 'curator' || session.role === 'admin';
    if (!isStaff && session.telegramId !== telegramId) {
      res.status(403).json({ error: 'Недостаточно прав для сохранения чужой анкеты.' });
      return;
    }

    const body = req.body ?? {};
    const evaluation = evaluateDancerLevel({
      skill_technique: body.skill_technique,
      skill_musicality: body.skill_musicality,
      skill_plasticity: body.skill_plasticity,
      skill_strength: body.skill_strength,
      skill_emotions: body.skill_emotions,
      skill_improvisation: body.skill_improvisation,
    });

    if (!evaluation.valid) {
      res.status(400).json({
        error: evaluation.error,
        missingFields: evaluation.missingFields,
      });
      return;
    }

    const selectedLevel = parseDifficultyLevel(body.selected_level) ?? evaluation.calculated_level;
    const nowIso = new Date().toISOString();
    const assessment = buildDancerLevelAssessment(evaluation, selectedLevel, nowIso);

    const db = readDb();
    const existingHistory = db.members[telegramId]?.level_history ?? [];
    const nextHistory = [...existingHistory];

    if (assessment.level_was_changed) {
      nextHistory.unshift({
        id: `lvl-${Date.now()}`,
        previous_level: assessment.calculated_level,
        new_level: assessment.selected_level,
        changed_by: session.displayName,
        changed_by_role: 'member',
        changed_at: nowIso,
        reason: `Участница самостоятельно выбрала уровень «${DANCER_LEVELS[assessment.selected_level].label}» при онбординге (расчётный: «${DANCER_LEVELS[assessment.calculated_level].label}»).`,
        source: 'onboarding_override',
      });
    }

    const record: MemberDbRecord = {
      telegramId,
      assessment,
      level_history: nextHistory,
      updated_at: nowIso,
    };

    db.members[telegramId] = record;
    writeDb(db);

    res.status(200).json(record);
  });

  api.patch('/members/:telegramId/level', (req, res) => {
    const { telegramId } = req.params;
    if (!isValidTelegramId(telegramId)) {
      res.status(400).json({ error: 'Некорректный идентификатор участницы.' });
      return;
    }

    const session = verifySessionToken(req.headers.authorization);
    if (!session) {
      res.status(401).json({ error: 'Требуется авторизация сессии.' });
      return;
    }

    const newLevel = parseDifficultyLevel(req.body?.new_level);
    const source = req.body?.source as LevelChangeSource;
    const reason =
      typeof req.body?.reason === 'string' ? req.body.reason.trim().slice(0, 300) : '';

    if (!newLevel) {
      res.status(400).json({ error: 'Новый уровень должен быть 1, 2 или 3.' });
      return;
    }
    if (!VALID_SOURCES.has(source)) {
      res.status(400).json({ error: 'Указан недопустимый источник изменения уровня.' });
      return;
    }
    if (reason.length < 3) {
      res.status(400).json({ error: 'Укажите причину изменения уровня.' });
      return;
    }

    const isStaff = session.role === 'curator' || session.role === 'admin';
    const requiresStaff =
      source === 'video_diagnostic' ||
      source === 'curator_recommendation' ||
      source === 'admin_manual';

    if (requiresStaff && !isStaff) {
      res.status(403).json({
        error: 'Изменять уровень по диагностике, рекомендации куратора или вручную может только куратор или администратор.',
      });
      return;
    }
    if (!isStaff && session.telegramId !== telegramId) {
      res.status(403).json({ error: 'Недостаточно прав для изменения уровня другой участницы.' });
      return;
    }

    const db = readDb();
    const existing = db.members[telegramId] ?? {
      telegramId,
      assessment: { ...DEFAULT_DEMO_ASSESSMENT },
      level_history: [],
      updated_at: new Date().toISOString(),
    };

    const previousLevel = existing.assessment.selected_level;
    const nowIso = new Date().toISOString();

    const updatedAssessment: DancerLevelAssessment = {
      ...existing.assessment,
      selected_level: newLevel,
      level_was_changed: newLevel !== existing.assessment.calculated_level,
      level_updated_at: nowIso,
    };

    const historyEntry: LevelChangeHistoryEntry = {
      id: `lvl-${Date.now()}`,
      previous_level: previousLevel,
      new_level: newLevel,
      changed_by: session.displayName,
      changed_by_role: session.role,
      changed_at: nowIso,
      reason,
      source,
    };

    const record: MemberDbRecord = {
      telegramId,
      assessment: updatedAssessment,
      level_history: [historyEntry, ...existing.level_history],
      updated_at: nowIso,
    };

    db.members[telegramId] = record;
    writeDb(db);

    res.json({ record, historyEntry });
  });

  api.get('/kinescope/videos', async (_req, res) => {
    const token = process.env.KINESCOPE_API_TOKEN?.trim();
    if (!token) {
      res.status(503).json({ error: 'KINESCOPE_API_TOKEN не настроен на сервере.' });
      return;
    }

    try {
      const response = await fetch('https://api.kinescope.io/v1/videos?per_page=50', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!response.ok) {
        res.status(502).json({ error: 'Не удалось получить список видео из Kinescope.' });
        return;
      }

      const body = (await response.json()) as {
        data?: Array<{
          id?: string;
          title?: string;
          status?: string;
          duration?: number;
          embed_link?: string;
          project_id?: string;
        }>;
      };
      const videos = (body.data ?? []).map((item) => ({
        id: item.id ?? '',
        title: item.title ?? '',
        status: item.status ?? 'unknown',
        duration: typeof item.duration === 'number' ? item.duration : 0,
        embedLink: item.embed_link ?? '',
        projectId: item.project_id ?? '',
      }));
      res.json({ videos });
    } catch {
      res.status(502).json({ error: 'Ошибка запроса к Kinescope API.' });
    }
  });

  api.get('/playback', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const lessonId = String(req.query.lessonId || '').trim();
    const isFirstSlot = req.query.slot === 'first';
    let mapping =
      LESSON_KINESCOPE_MAP[lessonId] ??
      (isFirstSlot ? DEFAULT_TEST_KINESCOPE_VIDEO : undefined);

    try {
      const adminStore: AdminStoreData = await loadAdminStore();
      const adminLesson = adminStore.lessons.find((l) => l.id === lessonId);
      if (adminLesson) {
        const rawId = (adminLesson.kinescopeVideoId || '').trim();
        const rawEmbed = (adminLesson.kinescopeEmbedUrl || '').trim();
        const isDirectUrl = rawId.startsWith('http://') || rawId.startsWith('https://');
        const resolvedEmbed = rawEmbed || (isDirectUrl ? rawId : '');
        const resolvedVideoId = !isDirectUrl && rawId ? rawId : mapping?.videoId || '';
        if (resolvedVideoId || resolvedEmbed) {
          mapping = {
            videoId: resolvedVideoId || `embed_${lessonId}`,
            fallbackEmbedUrl:
              resolvedEmbed || `https://kinescope.io/embed/${encodeURIComponent(resolvedVideoId)}`,
            fallbackTitle: adminLesson.title || 'Урок High Heels Club',
            fallbackDuration: (adminLesson.durationMinutes || 8) * 60,
          };
        }
      }
    } catch {
      // Fallback safely
    }

    if (!mapping) {
      res.json({ hasVideo: false, provider: null } satisfies KinescopePlaybackPayload);
      return;
    }

    const payload = await resolveKinescopeVideo(mapping);
    res.json(payload);
  });

  api.get('/lessons/:lessonId/playback', async (req, res) => {
    const lessonId = String(req.params.lessonId || '').trim();
    const isFirstSlot = req.query.slot === 'first';
    const mapping =
      LESSON_KINESCOPE_MAP[lessonId] ??
      (isFirstSlot ? DEFAULT_TEST_KINESCOPE_VIDEO : undefined);

    if (!mapping) {
      res.json({ hasVideo: false, provider: null } satisfies KinescopePlaybackPayload);
      return;
    }

    const payload = await resolveKinescopeVideo(mapping);
    res.json(payload);
  });

  api.all('/getcourse-webhook', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.status(405).json({ ok: false, error: 'Method not allowed' });
      return;
    }
    const configuredSecret = process.env.GETCOURSE_WEBHOOK_SECRET?.trim();
    if (!configuredSecret) {
      res.status(503).json({ ok: false, error: 'GETCOURSE_WEBHOOK_SECRET не настроен на сервере.' });
      return;
    }
    const bodyObj =
      typeof req.body === 'object' && req.body !== null
        ? (req.body as Record<string, unknown>)
        : {};
    const queryObj = req.query as Record<string, unknown>;
    const providedSecret = String(
      req.headers['x-webhook-secret'] ?? queryObj.secret ?? bodyObj.secret ?? ''
    ).trim();
    const bufA = Buffer.from(providedSecret, 'utf8');
    const bufB = Buffer.from(configuredSecret, 'utf8');
    if (bufA.length === 0 || bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
      res.status(401).json({ ok: false, error: 'Неверный секретный токен вебхука.' });
      return;
    }
    const store = await loadSubscriptionStore();
    const { store: nextStore, record, duplicate } = applyGetCourseEvent(store, { ...queryObj, ...bodyObj });
    if (!duplicate) {
      await saveSubscriptionStore(nextStore, record);
      if (record.telegramId && (record.lastEvent === 'subscribed' || record.lastEvent === 'renewed')) {
        try {
          const mStore = await loadMetricsStore();
          mStore.events.unshift({
            id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            eventType: 'payment_recorded',
            telegramId: record.telegramId,
            timestampIso: new Date().toISOString(),
            payload: { event: record.lastEvent, orderId: record.orderId ?? null },
          });
          mStore.events = mStore.events.slice(0, 5000);
          await saveMetricsStore(mStore);
        } catch {
          // Non-fatal telemetry write
        }
      }
    }
    res.json({
      ok: true,
      duplicate,
      event: record.lastEvent,
      status: record.status,
      telegramId: record.telegramId ?? null,
      gcUserId: record.gcUserId ?? null,
      email: record.email ?? null,
      paidPeriodStartIso: record.paidPeriodStartIso ?? null,
      paidUntilIso: record.paidUntilIso ?? null,
      accessUntilIso: record.accessUntilIso ?? null,
      nextBillingIso: record.nextBillingIso ?? null,
      autoRenewStatus: record.autoRenewStatus ?? 'unknown',
      linked: Boolean(record.telegramId),
    });
  });

  api.all('/subscription', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
    const enforced = process.env.ENFORCE_SUBSCRIPTION_GATE === 'true';
    const initData = String(req.headers['x-telegram-init-data'] ?? '').trim();
    let telegramId = normalizeTelegramId(
      req.query.telegramId ??
        (typeof req.body === 'object' && req.body !== null
          ? (req.body as Record<string, unknown>).telegramId
          : '')
    );
    let startParam = String(req.query.startParam ?? '').trim();
    let verified = false;

    if (botToken && initData) {
      const check = verifyTelegramInitData(initData, botToken);
      if (!check.valid) {
        res.status(401).json({ error: 'Не пройдена проверка подписи Telegram initData.' });
        return;
      }
      verified = true;
      if (check.telegramId) telegramId = check.telegramId;
      if (check.startParam) startParam = check.startParam;
    } else if (enforced && botToken) {
      res.status(401).json({ error: 'Откройте Mini App из Telegram для проверки подписки.' });
      return;
    }

    let store = await loadSubscriptionStore();
    const cohort = computeCohortAccess();
    const checkoutUrl = buildGetCourseCheckoutUrl(
      process.env.GETCOURSE_CHECKOUT_URL?.trim(),
      telegramId
    );
    const supportUrl =
      process.env.CLUB_SUPPORT_URL?.trim() || 'https://t.me/highheelsclub_support';

    if (req.method === 'POST') {
      const bodyObj =
        typeof req.body === 'object' && req.body !== null
          ? (req.body as Record<string, unknown>)
          : {};
      const action = String(bodyObj.action || 'claim_by_email').trim();
      const claimed = claimRecordForTelegram(store, {
        telegramId,
        email: action === 'claim_by_email' ? String(bodyObj.email || '') : undefined,
        claimCode: action === 'claim_by_code' ? String(bodyObj.code || '') : undefined,
      });
      if (!claimed.claimed || !claimed.record) {
        res.status(404).json({
          error:
            claimed.reason === 'already_bound_to_other_user'
              ? 'Эта покупка уже привязана к другому Telegram-аккаунту.'
              : 'Оплата с этим email не найдена.',
        });
        return;
      }
      await saveSubscriptionStore(claimed.store, claimed.record);
      const effectiveStatus = resolveEffectiveStatus(claimed.record);
      res.json({
        enforced,
        verified,
        subscriptionStatus: !enforced && effectiveStatus === 'none' ? 'active' : effectiveStatus,
        paidUntilIso: claimed.record.paidUntilIso ?? null,
        paidUntilLabel: claimed.record.paidUntilIso
          ? formatRuDateLabel(claimed.record.paidUntilIso)
          : '11 февраля 2027',
        graceUntilIso: claimed.record.graceUntilIso ?? null,
        graceUntilLabel: claimed.record.graceUntilIso
          ? formatRuDateLabel(claimed.record.graceUntilIso)
          : null,
        email: claimed.record.email ?? null,
        gcUserId: claimed.record.gcUserId ?? null,
        checkoutUrl,
        apiCheckoutEnabled: isGetCourseApiConfigured(),
        supportUrl,
        ...cohort,
      });
      return;
    }

    if (telegramId && startParam && startParam.startsWith('gc_')) {
      const claimed = claimRecordForTelegram(store, { telegramId, claimCode: startParam });
      if (claimed.claimed && claimed.record) {
        store = claimed.store;
        await saveSubscriptionStore(store, claimed.record);
      }
    }
    const record = telegramId ? findSubscriptionByTelegramId(store, telegramId) : null;
    const effectiveStatus = record ? resolveEffectiveStatus(record) : 'none';
    const exposedStatus = !enforced && effectiveStatus === 'none' ? 'active' : effectiveStatus;
    const accessUntilIso =
      record?.accessUntilIso ?? record?.paidUntilIso ?? (enforced ? null : cohort.accessUntilIso);
    const paidUntilIso = record?.paidUntilIso ?? (enforced ? null : cohort.paidPeriodEndIso);
    const paidPeriodStartIso = record?.paidPeriodStartIso ?? cohort.paidPeriodStartIso;
    const nextBillingIso = record?.nextBillingIso ?? (enforced ? null : cohort.nextBillingIso);
    res.json({
      ...cohort,
      enforced,
      verified,
      subscriptionStatus: exposedStatus,
      paidPeriodStartIso,
      paidUntilIso,
      paidUntilLabel:
        exposedStatus === 'expired'
          ? paidUntilIso
            ? `Истекла ${formatRuDateLabel(paidUntilIso)}`
            : 'Подписка не активна'
          : accessUntilIso
            ? formatRuDateLabel(accessUntilIso)
            : !enforced
              ? '1 марта 2027'
              : 'Доступ ограничен',
      accessUntilIso,
      accessUntilLabel: accessUntilIso ? formatRuDateLabel(accessUntilIso) : null,
      nextBillingIso,
      nextBillingLabel: nextBillingIso ? formatRuDateLabel(nextBillingIso) : null,
      autoRenewStatus: record?.autoRenewStatus ?? 'unknown',
      manualAccessOverride: record?.manualAccessOverride ?? null,
      graceUntilIso: record?.graceUntilIso ?? null,
      graceUntilLabel: record?.graceUntilIso ? formatRuDateLabel(record.graceUntilIso) : null,
      email: record?.email ?? null,
      gcUserId: record?.gcUserId ?? null,
      checkoutUrl,
      apiCheckoutEnabled: isGetCourseApiConfigured(),
      supportUrl,
    });
  });

  api.post('/getcourse-checkout', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
    const enforced = process.env.ENFORCE_SUBSCRIPTION_GATE === 'true';
    const initData = String(req.headers['x-telegram-init-data'] ?? '').trim();
    const bodyObj =
      typeof req.body === 'object' && req.body !== null
        ? (req.body as Record<string, unknown>)
        : {};

    let telegramId = normalizeTelegramId(bodyObj.telegramId);
    let firstName = typeof bodyObj.firstName === 'string' ? bodyObj.firstName.trim() : '';
    let lastName = typeof bodyObj.lastName === 'string' ? bodyObj.lastName.trim() : '';

    if (botToken && initData) {
      const check = verifyTelegramInitData(initData, botToken);
      if (!check.valid) {
        res
          .status(401)
          .json({ ok: false, error: 'Не пройдена проверка подписи Telegram initData.' });
        return;
      }
      if (check.telegramId) telegramId = check.telegramId;
      if (!firstName && check.user?.first_name) firstName = String(check.user.first_name).trim();
      if (!lastName && check.user?.last_name) lastName = String(check.user.last_name).trim();
    } else if (enforced && botToken) {
      res
        .status(401)
        .json({ ok: false, error: 'Откройте Mini App из Telegram для создания заказа.' });
      return;
    }

    const email = typeof bodyObj.email === 'string' ? bodyObj.email.trim() : '';
    const phone = typeof bodyObj.phone === 'string' ? bodyObj.phone.trim() : '';

    const result = await createGetCourseDeal({
      email,
      phone,
      firstName,
      lastName,
      telegramId,
    });

    if (!result.ok) {
      res.status(result.statusCode || 400).json({
        ok: false,
        error: result.error || 'Не удалось создать заказ в GetCourse.',
      });
      return;
    }

    try {
      const store = await loadSubscriptionStore();
      const { store: nextStore, record } = registerPendingCheckout(store, {
        telegramId,
        email,
        gcUserId: result.gcUserId,
        orderId: result.dealNumber || result.dealId,
        name: [firstName, lastName].filter(Boolean).join(' '),
      });
      await saveSubscriptionStore(nextStore, record);
    } catch {
      // Non-fatal storage error
    }

    res.json({
      ok: true,
      paymentLink: result.paymentLink,
      dealId: result.dealId,
      dealNumber: result.dealNumber,
      gcUserId: result.gcUserId,
    });
  });

  api.get('/kinescope-upload', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const videoId = String(req.query.videoId ?? '').trim();
    const info = await fetchKinescopeVideoInfo({ videoId });
    res.status(info.statusCode || (info.ok ? 200 : 400)).json(info);
  });

  api.post('/kinescope-upload', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const bodyObj =
      typeof req.body === 'object' && req.body !== null
        ? (req.body as Record<string, unknown>)
        : {};
    const init = await initKinescopeTusUpload({
      filename: typeof bodyObj.filename === 'string' ? bodyObj.filename : '',
      filesize: Number(bodyObj.filesize ?? 0),
      title: typeof bodyObj.title === 'string' ? bodyObj.title : '',
      description: typeof bodyObj.description === 'string' ? bodyObj.description : '',
    });
    res.status(init.statusCode || (init.ok ? 200 : 400)).json(init);
  });

  api.get('/submissions', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const store = await loadSubmissionsStore();
      const scope = String(req.query.scope ?? '') === 'curator' ? 'curator' : 'member';
      const telegramId = normalizeTelegramId(req.query.telegramId ?? '');
      const submissions = listSubmissions(store, { scope, telegramId });
      res.json({ ok: true, submissions });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Ошибка загрузки очереди работ.',
      });
    }
  });

  api.post('/submissions', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const store = await loadSubmissionsStore();
      const bodyObj =
        typeof req.body === 'object' && req.body !== null
          ? (req.body as Record<string, unknown>)
          : {};
      const { store: nextStore, submission } = addSubmissionRecord(store, {
        id: typeof bodyObj.id === 'string' ? bodyObj.id : undefined,
        memberTelegramId:
          normalizeTelegramId(bodyObj.memberTelegramId) || 'tg_member',
        memberName: typeof bodyObj.memberName === 'string' ? bodyObj.memberName : 'Участница',
        memberUsername:
          typeof bodyObj.memberUsername === 'string' ? bodyObj.memberUsername : undefined,
        type:
          bodyObj.type === 'diagnostic' ||
          bodyObj.type === 'checkpoint' ||
          bodyObj.type === 'point_b'
            ? bodyObj.type
            : 'practice',
        disciplineId:
          typeof bodyObj.disciplineId === 'string' ? bodyObj.disciplineId : undefined,
        lessonId: typeof bodyObj.lessonId === 'string' ? bodyObj.lessonId : undefined,
        weekNumber: typeof bodyObj.weekNumber === 'number' ? bodyObj.weekNumber : undefined,
        submittedAt: typeof bodyObj.submittedAt === 'string' ? bodyObj.submittedAt : undefined,
        videoTitle:
          typeof bodyObj.videoTitle === 'string' ? bodyObj.videoTitle : 'Видео на проверку',
        videoSourceType:
          bodyObj.videoSourceType === 'link' || bodyObj.videoSourceType === 'demo'
            ? bodyObj.videoSourceType
            : 'file',
        videoUrl: typeof bodyObj.videoUrl === 'string' ? bodyObj.videoUrl : undefined,
        kinescopeVideoId:
          typeof bodyObj.kinescopeVideoId === 'string' ? bodyObj.kinescopeVideoId : undefined,
        kinescopeEmbedUrl:
          typeof bodyObj.kinescopeEmbedUrl === 'string' ? bodyObj.kinescopeEmbedUrl : undefined,
        kinescopePlayUrl:
          typeof bodyObj.kinescopePlayUrl === 'string' ? bodyObj.kinescopePlayUrl : undefined,
        kinescopeStatus:
          typeof bodyObj.kinescopeStatus === 'string' ? bodyObj.kinescopeStatus : undefined,
        posterUrl: typeof bodyObj.posterUrl === 'string' ? bodyObj.posterUrl : undefined,
        durationLabel:
          typeof bodyObj.durationLabel === 'string' ? bodyObj.durationLabel : '00:45',
        memberComment:
          typeof bodyObj.memberComment === 'string' ? bodyObj.memberComment : '',
      });
      await saveSubmissionsStore(nextStore, submission);
      void notifyCuratorTelegram(submission);
      res.json({ ok: true, submission });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Ошибка сохранения работы.',
      });
    }
  });

  api.patch('/submissions', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    try {
      const store = await loadSubmissionsStore();
      const bodyObj =
        typeof req.body === 'object' && req.body !== null
          ? (req.body as Record<string, unknown>)
          : {};
      const submissionId =
        typeof bodyObj.submissionId === 'string' ? bodyObj.submissionId.trim() : '';
      const action =
        bodyObj.action === 'start_review' ||
        bodyObj.action === 'refresh_video' ||
        bodyObj.action === 'review'
          ? bodyObj.action
          : 'review';

      if (!submissionId) {
        res.status(400).json({ ok: false, error: 'Не указан submissionId.' });
        return;
      }

      let videoMeta:
        | { embedUrl?: string; playUrl?: string; status?: string; posterUrl?: string }
        | undefined;
      if (action === 'refresh_video') {
        const existing = store.submissions.find((s) => s.id === submissionId);
        const videoId =
          (typeof bodyObj.videoId === 'string' && bodyObj.videoId.trim()) ||
          existing?.kinescopeVideoId ||
          '';
        if (!videoId) {
          res.status(400).json({ ok: false, error: 'У работы нет videoId в Kinescope.' });
          return;
        }
        const info = await fetchKinescopeVideoInfo({ videoId });
        if (!info.ok) {
          res.status(info.statusCode || 502).json({ ok: false, error: info.error });
          return;
        }
        videoMeta = {
          embedUrl: info.embedUrl,
          playUrl: info.playUrl,
          status: info.status,
          posterUrl: info.posterUrl,
        };
      }

      const updated = updateSubmissionRecord(store, {
        submissionId,
        action,
        curatorName: typeof bodyObj.curatorName === 'string' ? bodyObj.curatorName : undefined,
        decision:
          bodyObj.decision === 'approved' ||
          bodyObj.decision === 'revision_needed' ||
          bodyObj.decision === 'more_video_needed'
            ? bodyObj.decision
            : undefined,
        feedback: typeof bodyObj.feedback === 'string' ? bodyObj.feedback : undefined,
        structuredFeedback:
          typeof bodyObj.structuredFeedback === 'object' && bodyObj.structuredFeedback !== null
            ? (bodyObj.structuredFeedback as {
                whatWorked: string;
                whatToImprove: string;
                nextStep: string;
              })
            : undefined,
        timecodeNote:
          typeof bodyObj.timecodeNote === 'string' ? bodyObj.timecodeNote : undefined,
        videoMeta,
      });

      if (!updated.found || !updated.submission) {
        res.status(404).json({ ok: false, error: 'Работа не найдена.' });
        return;
      }

      await saveSubmissionsStore(updated.store, updated.submission);
      res.json({ ok: true, submission: updated.submission });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Ошибка обновления работы.',
      });
    }
  });

  api.all('/admin', (req, res) => {
    void adminHandler(req as never, res as never);
  });

  api.all('/metrics', (req, res) => {
    void metricsHandler(req as never, res as never);
  });

  app.use('/api', api);
  app.use(api);

  return app;
}
