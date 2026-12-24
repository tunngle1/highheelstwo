import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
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
import adminHandler from '../api/admin.ts';
import getcourseCheckoutHandler from '../api/getcourse-checkout.ts';
import getcourseWebhookHandler from '../api/getcourse-webhook.ts';
import kinescopeUploadHandler from '../api/kinescope-upload.ts';
import metricsHandler from '../api/metrics.ts';
import playbackHandler from '../api/playback.ts';
import submissionsHandler from '../api/submissions.ts';
import subscriptionHandler from '../api/subscription.ts';
import {
  checkPgConnection,
  hasPostgresConfig,
  loadPgJson,
  savePgJson,
} from '../api/_pgStore.mjs';

let ephemeralSessionSecret: string | null = null;
function getSessionSecret(): string {
  const configured = process.env.SESSION_SECRET?.trim();
  if (configured && configured.length >= 16) return configured;
  if (!ephemeralSessionSecret) {
    ephemeralSessionSecret = crypto.randomBytes(32).toString('hex');
  }
  return ephemeralSessionSecret;
}

function getDataDir(): string {
  if (process.env.HHC_DATA_DIR?.trim()) {
    return path.resolve(process.env.HHC_DATA_DIR.trim());
  }
  if (process.env.VERCEL) {
    return path.resolve('/tmp', 'high-heels-club-data');
  }
  return path.resolve(process.cwd(), 'data');
}

function getDbFilePath(): string {
  return path.resolve(getDataDir(), 'club_assessments.json');
}

function resolveStorageKind(): 'postgres' | 'supabase' | 'upstash' | 'ephemeral-tmp' | 'local-file' {
  if (hasPostgresConfig()) return 'postgres';
  if (process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()) {
    return 'supabase';
  }
  if (
    process.env.UPSTASH_REDIS_REST_URL?.trim() &&
    process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  ) {
    return 'upstash';
  }
  if (process.env.VERCEL) return 'ephemeral-tmp';
  return 'local-file';
}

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

async function readDb(): Promise<ClubDatabase> {
  const createInitial = (): ClubDatabase => ({
    members: {
      tg_8492014: {
        telegramId: 'tg_8492014',
        assessment: DEFAULT_DEMO_ASSESSMENT,
        level_history: [],
        updated_at: DEFAULT_DEMO_ASSESSMENT.level_updated_at,
      },
    },
  });

  if (hasPostgresConfig()) {
    try {
      const parsed = (await loadPgJson('assessments')) as ClubDatabase | null;
      if (!parsed) {
        const initial = createInitial();
        await savePgJson('assessments', initial);
        return initial;
      }
      return {
        curatorPasscodeHash: parsed.curatorPasscodeHash,
        members: parsed.members ?? {},
      };
    } catch {
      return { members: {} };
    }
  }

  const dbFile = getDbFilePath();
  try {
    if (!fs.existsSync(dbFile)) {
      const initial = createInitial();
      await writeDb(initial);
      return initial;
    }
    const raw = fs.readFileSync(dbFile, 'utf8');
    const parsed = JSON.parse(raw) as ClubDatabase;
    return {
      curatorPasscodeHash: parsed.curatorPasscodeHash,
      members: parsed.members ?? {},
    };
  } catch {
    return { members: {} };
  }
}

async function writeDb(db: ClubDatabase): Promise<void> {
  if (hasPostgresConfig()) {
    await savePgJson('assessments', db);
    return;
  }
  const dataDir = getDataDir();
  const dbFile = getDbFilePath();
  fs.mkdirSync(dataDir, { recursive: true });
  const tempPath = `${dbFile}.${process.pid}.${Date.now()}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tempPath, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tempPath, dbFile);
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
    .createHmac('sha256', getSessionSecret())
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
    .createHmac('sha256', getSessionSecret())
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

function wrapAsyncHandler(
  handler: (req: never, res: never) => unknown | Promise<unknown>
): (req: Request, res: Response) => void {
  return (req, res) => {
    Promise.resolve(handler(req as never, res as never)).catch(() => {
      if (!res.headersSent) {
        res.status(500).json({ ok: false, error: 'Internal server error' });
      }
    });
  };
}

export function createApiApp(options?: { mountRootAlias?: boolean }): express.Express {
  const mountRootAlias = options?.mountRootAlias ?? false;
  const app = express();
  const api = express.Router();

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '128kb' }));
  app.use(express.urlencoded({ extended: true, limit: '128kb' }));

  api.get('/health', async (_req, res) => {
    const storage = resolveStorageKind();
    const payload: Record<string, unknown> = {
      ok: true,
      service: 'high-heels-club',
      storage,
      uptimeSec: Math.floor(process.uptime()),
      timestampIso: new Date().toISOString(),
    };
    if (storage === 'postgres') {
      const pgCheck = await checkPgConnection();
      payload.dbConnected = pgCheck.ok;
      if (!pgCheck.ok && pgCheck.error) {
        payload.dbError = pgCheck.error;
      }
    }
    res.json(payload);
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

  api.get('/auth/curator-status', async (_req, res) => {
    try {
      const activeCode = getEffectiveCuratorCode();
      const db = await readDb();
      res.json({
        configured: Boolean(activeCode) || Boolean(db.curatorPasscodeHash),
        managedByEnv: Boolean(activeCode),
      });
    } catch {
      res.status(500).json({ error: 'Ошибка чтения состояния доступа.' });
    }
  });

  api.post('/auth/curator-setup', async (req, res) => {
    try {
      const activeCode = getEffectiveCuratorCode();
      if (activeCode) {
        res.status(403).json({ error: 'Код доступа куратора уже задан.' });
        return;
      }

      const db = await readDb();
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
      await writeDb(db);

      const token = signSessionToken({
        telegramId: 'curator_staff',
        role: 'curator',
        displayName: curatorName,
        exp: Date.now() + 1000 * 60 * 60 * 8,
      });

      res.status(201).json({ token, role: 'curator', displayName: curatorName });
    } catch {
      res.status(500).json({ error: 'Ошибка сохранения кода доступа.' });
    }
  });

  api.post('/auth/curator-login', async (req, res) => {
    try {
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
      const db = await readDb();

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
    } catch {
      res.status(500).json({ error: 'Ошибка авторизации куратора.' });
    }
  });

  api.get('/members/:telegramId/assessment', async (req, res) => {
    try {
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

      const db = await readDb();
      const record = db.members[telegramId];
      if (!record) {
        res.status(404).json({ error: 'Оценка уровня участницы ещё не сохранена.' });
        return;
      }

      res.json(record);
    } catch {
      res.status(500).json({ error: 'Ошибка загрузки оценки уровня.' });
    }
  });

  api.post('/members/:telegramId/assessment', async (req, res) => {
    try {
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

      const db = await readDb();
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
      await writeDb(db);

      res.status(200).json(record);
    } catch {
      res.status(500).json({ error: 'Ошибка сохранения оценки уровня.' });
    }
  });

  api.patch('/members/:telegramId/level', async (req, res) => {
    try {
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

      const db = await readDb();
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
      await writeDb(db);

      res.json({ record, historyEntry });
    } catch {
      res.status(500).json({ error: 'Ошибка обновления уровня участницы.' });
    }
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

  // Единые обработчики из api/*.ts (общие для Timeweb Express и Vercel Serverless)
  api.all('/playback', wrapAsyncHandler(playbackHandler));
  api.get('/lessons/:lessonId/playback', (req, res) => {
    const proxyReq = {
      query: {
        ...(req.query as Record<string, string | string[] | undefined>),
        lessonId: req.params.lessonId,
      },
    };
    Promise.resolve(playbackHandler(proxyReq, res as never)).catch(() => {
      if (!res.headersSent) {
        res.status(500).json({ ok: false, error: 'Internal server error' });
      }
    });
  });

  api.all('/getcourse-webhook', wrapAsyncHandler(getcourseWebhookHandler));
  api.all('/subscription', wrapAsyncHandler(subscriptionHandler));
  api.all('/getcourse-checkout', wrapAsyncHandler(getcourseCheckoutHandler));
  api.all('/kinescope-upload', wrapAsyncHandler(kinescopeUploadHandler));
  api.all('/submissions', wrapAsyncHandler(submissionsHandler));
  api.all('/admin', wrapAsyncHandler(adminHandler));
  api.all('/metrics', wrapAsyncHandler(metricsHandler));

  api.use((_req, res) => {
    res.status(404).json({ ok: false, error: 'API endpoint not found.' });
  });

  app.use('/api', api);
  if (mountRootAlias) {
    app.use(api);
  }

  return app;
}
