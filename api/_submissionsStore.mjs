import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { resolveDataFilePath, writeJsonAtomic } from './_atomicFile.mjs';
import { hasPostgresConfig, loadPgJson, savePgJson } from './_pgStore.mjs';
import { normalizeTelegramId } from './_subscriptionStore.mjs';

const SUBMISSIONS_FILENAME = 'submissions.json';

function formatRuTimestamp(now = new Date()) {
  const msk = new Date(now.getTime() + 3 * 3_600_000);
  const hh = String(msk.getUTCHours()).padStart(2, '0');
  const mm = String(msk.getUTCMinutes()).padStart(2, '0');
  return `Сегодня, ${hh}:${mm}`;
}

/**
 * @returns {import('./_submissionsStore.d.ts').SubmissionsStoreData}
 */
export function createEmptySubmissionsStore() {
  return { submissions: [] };
}

/**
 * @param {import('./_submissionsStore.d.ts').SubmissionsStoreData} store
 * @param {import('./_submissionsStore.d.ts').NewSubmissionInput} input
 * @param {Date} [now]
 * @returns {{ store: import('./_submissionsStore.d.ts').SubmissionsStoreData; submission: import('./_submissionsStore.d.ts').StoredSubmissionRecord }}
 */
export function addSubmissionRecord(store, input, now = new Date()) {
  const list = Array.isArray(store?.submissions) ? [...store.submissions] : [];
  const normTg = normalizeTelegramId(input.memberTelegramId) || 'tg_member';
  const type = input.type || 'practice';
  const cleanId = typeof input.id === 'string' && input.id.trim()
    ? input.id.trim()
    : `sub_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`;

  const matchingAttempts = list.filter(
    (s) =>
      normalizeTelegramId(s.memberTelegramId) === normTg &&
      s.type === type &&
      (!input.lessonId || s.lessonId === input.lessonId) &&
      (!input.weekNumber || s.weekNumber === input.weekNumber)
  ).length;

  const existingIdx = list.findIndex((s) => s.id === cleanId);

  /** @type {import('./_submissionsStore.d.ts').StoredSubmissionRecord} */
  const submission = {
    id: cleanId,
    memberTelegramId: normTg,
    memberName: String(input.memberName || 'Участница').trim(),
    memberUsername: String(input.memberUsername || '').trim() || undefined,
    type,
    disciplineId: input.disciplineId || undefined,
    lessonId: input.lessonId || undefined,
    weekNumber: typeof input.weekNumber === 'number' ? input.weekNumber : undefined,
    attemptNumber:
      existingIdx >= 0 ? list[existingIdx].attemptNumber : matchingAttempts + 1,
    submittedAt: String(input.submittedAt || '').trim() || formatRuTimestamp(now),
    videoTitle: String(input.videoTitle || 'Видео на проверку').trim(),
    videoSourceType: input.videoSourceType || 'file',
    videoUrl: input.videoUrl || undefined,
    kinescopeVideoId: input.kinescopeVideoId || undefined,
    kinescopeEmbedUrl: input.kinescopeEmbedUrl || undefined,
    kinescopePlayUrl: input.kinescopePlayUrl || undefined,
    kinescopeStatus: input.kinescopeStatus || undefined,
    posterUrl: input.posterUrl || undefined,
    durationLabel: String(input.durationLabel || '00:45').trim(),
    memberComment: String(input.memberComment || '').trim(),
    status: 'submitted',
    updatedAtIso: now.toISOString(),
  };

  if (existingIdx >= 0) {
    list[existingIdx] = submission;
  } else {
    list.unshift(submission);
  }

  return { store: { submissions: list }, submission };
}

/**
 * @param {import('./_submissionsStore.d.ts').SubmissionsStoreData} store
 * @param {{ scope?: 'member' | 'curator'; telegramId?: string }} params
 * @returns {import('./_submissionsStore.d.ts').StoredSubmissionRecord[]}
 */
export function listSubmissions(store, { scope = 'member', telegramId = '' } = {}) {
  const all = Array.isArray(store?.submissions) ? [...store.submissions] : [];
  all.sort((a, b) => String(b.updatedAtIso || '').localeCompare(String(a.updatedAtIso || '')));
  if (scope === 'curator') {
    return all;
  }
  const normTg = normalizeTelegramId(telegramId);
  if (!normTg) return [];
  return all.filter((s) => normalizeTelegramId(s.memberTelegramId) === normTg);
}

/**
 * @param {import('./_submissionsStore.d.ts').SubmissionsStoreData} store
 * @param {import('./_submissionsStore.d.ts').UpdateSubmissionInput} params
 * @param {Date} [now]
 * @returns {{ found: boolean; store: import('./_submissionsStore.d.ts').SubmissionsStoreData; submission: import('./_submissionsStore.d.ts').StoredSubmissionRecord | null }}
 */
export function updateSubmissionRecord(store, params, now = new Date()) {
  const list = Array.isArray(store?.submissions) ? [...store.submissions] : [];
  const idx = list.findIndex((s) => s.id === params.submissionId);
  if (idx < 0) {
    return { found: false, store: { submissions: list }, submission: null };
  }

  const current = list[idx];
  /** @type {import('./_submissionsStore.d.ts').StoredSubmissionRecord} */
  let updated = { ...current, updatedAtIso: now.toISOString() };

  if (params.action === 'start_review') {
    updated = {
      ...updated,
      status: 'in_review',
      reviewStartedAt: current.reviewStartedAt || formatRuTimestamp(now),
      curatorName: params.curatorName || current.curatorName,
    };
  } else if (params.action === 'review') {
    updated = {
      ...updated,
      status: params.decision || 'approved',
      curatorName: params.curatorName || current.curatorName || 'Куратор клуба',
      curatorFeedback: params.feedback || current.curatorFeedback,
      curatorStructuredFeedback:
        params.structuredFeedback || current.curatorStructuredFeedback,
      curatorTimecodes: params.timecodeNote
        ? [{ time: '00:24', note: params.timecodeNote }]
        : current.curatorTimecodes,
      reviewedAt: formatRuTimestamp(now),
    };
  } else if (params.action === 'refresh_video' && params.videoMeta) {
    updated = {
      ...updated,
      kinescopeEmbedUrl: params.videoMeta.embedUrl || current.kinescopeEmbedUrl,
      kinescopePlayUrl: params.videoMeta.playUrl || current.kinescopePlayUrl,
      kinescopeStatus: params.videoMeta.status || current.kinescopeStatus,
      posterUrl: params.videoMeta.posterUrl || current.posterUrl,
      videoUrl:
        params.videoMeta.playUrl ||
        params.videoMeta.embedUrl ||
        current.videoUrl,
    };
  }

  list[idx] = updated;
  return { found: true, store: { submissions: list }, submission: updated };
}

/**
 * Опциональное уведомление куратору в Telegram Bot API, если задан CURATOR_TELEGRAM_CHAT_ID
 *
 * @param {import('./_submissionsStore.d.ts').StoredSubmissionRecord} submission
 * @param {Record<string, string | undefined>} [env]
 * @param {typeof fetch} [fetchImpl]
 */
export async function notifyCuratorTelegram(
  submission,
  env = process.env,
  fetchImpl = fetch
) {
  const botToken = env?.TELEGRAM_BOT_TOKEN?.trim();
  const chatId = env?.CURATOR_TELEGRAM_CHAT_ID?.trim();
  if (!botToken || !chatId) return;

  const typeLabel =
    submission.type === 'diagnostic'
      ? 'Точка А (стартовое видео)'
      : submission.type === 'point_b'
        ? 'Точка Б (финальное видео)'
        : submission.type === 'checkpoint'
          ? `Контрольное задание (Нед. ${submission.weekNumber ?? 4})`
          : 'Практика по уроку';

  const lines = [
    '🎬 Новое видео на проверку от участницы',
    `Участница: ${submission.memberName}${submission.memberUsername ? ` (${submission.memberUsername})` : ''}`,
    `Тип: ${typeLabel}`,
    `Видео: ${submission.videoTitle} · ${submission.durationLabel}`,
  ];
  if (submission.memberComment) {
    lines.push(`Комментарий: ${submission.memberComment}`);
  }
  const watchLink = submission.kinescopePlayUrl || submission.kinescopeEmbedUrl || '';
  if (watchLink) {
    lines.push(`Kinescope: ${watchLink}`);
  }

  try {
    await fetchImpl(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: lines.join('\n'),
        disable_web_page_preview: false,
      }),
    });
  } catch {
    // Non-blocking notification
  }
}

// ==================== STORAGE ADAPTERS (Supabase -> Upstash Redis -> Local JSON) ====================

function hasSupabaseConfig() {
  return Boolean(
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

function hasUpstashConfig() {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

function supabaseHeaders() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY.trim();
  return {
    apikey: key,
    Authorization: `Bearer ${key}`,
    'Content-Type': 'application/json',
  };
}

function rowToSubmission(row) {
  return {
    id: row.id,
    memberTelegramId: row.member_telegram_id,
    memberName: row.member_name ?? 'Участница',
    memberUsername: row.member_username ?? undefined,
    type: row.type,
    disciplineId: row.discipline_id ?? undefined,
    lessonId: row.lesson_id ?? undefined,
    weekNumber: typeof row.week_number === 'number' ? row.week_number : undefined,
    attemptNumber: typeof row.attempt_number === 'number' ? row.attempt_number : 1,
    submittedAt: row.submitted_at,
    videoTitle: row.video_title,
    videoSourceType: row.video_source_type,
    videoUrl: row.video_url ?? undefined,
    kinescopeVideoId: row.kinescope_video_id ?? undefined,
    kinescopeEmbedUrl: row.kinescope_embed_url ?? undefined,
    kinescopePlayUrl: row.kinescope_play_url ?? undefined,
    kinescopeStatus: row.kinescope_status ?? undefined,
    posterUrl: row.poster_url ?? undefined,
    durationLabel: row.duration_label,
    memberComment: row.member_comment,
    status: row.status ?? 'submitted',
    reviewStartedAt: row.review_started_at ?? undefined,
    curatorName: row.curator_name ?? undefined,
    curatorFeedback: row.curator_feedback ?? undefined,
    curatorStructuredFeedback: row.curator_structured_feedback ?? undefined,
    curatorTimecodes: row.curator_timecodes ?? undefined,
    reviewedAt: row.reviewed_at ?? undefined,
    updatedAtIso: row.updated_at_iso ?? new Date().toISOString(),
  };
}

function submissionToRow(sub) {
  return {
    id: sub.id,
    member_telegram_id: sub.memberTelegramId,
    member_name: sub.memberName ?? null,
    member_username: sub.memberUsername ?? null,
    type: sub.type,
    discipline_id: sub.disciplineId ?? null,
    lesson_id: sub.lessonId ?? null,
    week_number: sub.weekNumber ?? null,
    attempt_number: sub.attemptNumber ?? 1,
    submitted_at: sub.submittedAt,
    video_title: sub.videoTitle,
    video_source_type: sub.videoSourceType,
    video_url: sub.videoUrl ?? null,
    kinescope_video_id: sub.kinescopeVideoId ?? null,
    kinescope_embed_url: sub.kinescopeEmbedUrl ?? null,
    kinescope_play_url: sub.kinescopePlayUrl ?? null,
    kinescope_status: sub.kinescopeStatus ?? null,
    poster_url: sub.posterUrl ?? null,
    duration_label: sub.durationLabel,
    member_comment: sub.memberComment,
    status: sub.status,
    review_started_at: sub.reviewStartedAt ?? null,
    curator_name: sub.curatorName ?? null,
    curator_feedback: sub.curatorFeedback ?? null,
    curator_structured_feedback: sub.curatorStructuredFeedback ?? null,
    curator_timecodes: sub.curatorTimecodes ?? null,
    reviewed_at: sub.reviewedAt ?? null,
    updated_at_iso: sub.updatedAtIso,
  };
}

/**
 * @returns {Promise<import('./_submissionsStore.d.ts').SubmissionsStoreData>}
 */
export async function loadSubmissionsStore() {
  if (hasPostgresConfig()) {
    const parsed = await loadPgJson('submissions');
    if (!parsed) return createEmptySubmissionsStore();
    return {
      submissions: Array.isArray(parsed?.submissions) ? parsed.submissions : [],
    };
  }

  if (hasSupabaseConfig()) {
    const base = process.env.SUPABASE_URL.trim().replace(/\/$/, '');
    const res = await fetch(
      `${base}/rest/v1/club_submissions?select=*&order=updated_at_iso.desc`,
      { headers: supabaseHeaders() }
    );
    if (!res.ok) {
      throw new Error(`Supabase submissions load failed: ${res.status}`);
    }
    const rows = await res.json();
    return { submissions: Array.isArray(rows) ? rows.map(rowToSubmission) : [] };
  }

  if (hasUpstashConfig()) {
    const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
    const res = await fetch(`${base}/get/hhc:submissions:v1`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`Upstash submissions load failed: ${res.status}`);
    }
    const body = await res.json();
    if (!body?.result) return createEmptySubmissionsStore();
    try {
      const parsed = JSON.parse(body.result);
      return {
        submissions: Array.isArray(parsed?.submissions) ? parsed.submissions : [],
      };
    } catch {
      return createEmptySubmissionsStore();
    }
  }

  try {
    const raw = await fs.readFile(resolveDataFilePath(SUBMISSIONS_FILENAME), 'utf8');
    const parsed = JSON.parse(raw);
    return {
      submissions: Array.isArray(parsed?.submissions) ? parsed.submissions : [],
    };
  } catch {
    return createEmptySubmissionsStore();
  }
}

export async function saveSubmissionsStore(store, changedSubmission) {
  if (hasPostgresConfig()) {
    await savePgJson('submissions', store);
    return;
  }

  if (hasSupabaseConfig()) {
    const base = process.env.SUPABASE_URL.trim().replace(/\/$/, '');
    const payload = changedSubmission
      ? [submissionToRow(changedSubmission)]
      : (store.submissions || []).map(submissionToRow);
    if (payload.length === 0) return;
    const res = await fetch(`${base}/rest/v1/club_submissions?on_conflict=id`, {
      method: 'POST',
      headers: {
        ...supabaseHeaders(),
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Supabase submissions save failed: ${res.status}`);
    }
    return;
  }

  if (hasUpstashConfig()) {
    const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
    const res = await fetch(`${base}/set/hhc:submissions:v1`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(store)),
    });
    if (!res.ok) {
      throw new Error(`Upstash submissions save failed: ${res.status}`);
    }
    return;
  }

  await writeJsonAtomic(resolveDataFilePath(SUBMISSIONS_FILENAME), store);
}
