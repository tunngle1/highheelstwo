import fs from 'node:fs/promises';
import { resolveDataFilePath, writeJsonAtomic } from './_atomicFile.mjs';
import { hasPostgresConfig, loadPgJson, savePgJson } from './_pgStore.mjs';

const METRICS_FILENAME = 'metrics.json';

/** @returns {import('./_metricsStore.d.ts').MetricsStoreData} */
export function createEmptyMetricsStore() {
  return { events: [], surveys: [] };
}

/**
 * Слияние просмотренных интервалов [startSec, endSec]:
 * повторные просмотры и перемотка вперёд НЕ увеличивают уникальное время просмотра.
 *
 * @param {Array<[number, number]>} intervals
 * @param {number} durationSec
 * @returns {Array<[number, number]>}
 */
export function mergeWatchedIntervals(intervals, durationSec) {
  if (!Array.isArray(intervals) || intervals.length === 0) return [];
  const maxDur = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : Number.POSITIVE_INFINITY;

  const cleaned = intervals
    .map(([rawStart, rawEnd]) => {
      const start = Math.max(0, Math.min(maxDur, Number(rawStart) || 0));
      const end = Math.max(0, Math.min(maxDur, Number(rawEnd) || 0));
      return start < end ? /** @type {[number, number]} */ ([start, end]) : null;
    })
    .filter((item) => item !== null)
    .sort((a, b) => a[0] - b[0]);

  /** @type {Array<[number, number]>} */
  const merged = [];
  for (const [start, end] of cleaned) {
    if (merged.length === 0 || start > merged[merged.length - 1][1]) {
      merged.push([start, end]);
    } else if (end > merged[merged.length - 1][1]) {
      merged[merged.length - 1][1] = end;
    }
  }
  return merged;
}

/**
 * @param {Array<[number, number]>} intervals
 * @param {number} durationSec
 */
export function computeUniqueWatchedSeconds(intervals, durationSec) {
  return mergeWatchedIntervals(intervals, durationSec).reduce(
    (sum, [s, e]) => sum + (e - s),
    0
  );
}

/**
 * @param {number} uniqueWatchedSec
 * @param {number} durationSec
 */
export function isLessonWatchCompleted(uniqueWatchedSec, durationSec) {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return false;
  return uniqueWatchedSec / durationSec >= 0.9;
}

/** @param {number[]} values */
export function computeMean(values) {
  if (!Array.isArray(values) || values.length === 0) return null;
  const sum = values.reduce((acc, v) => acc + v, 0);
  return Number((sum / values.length).toFixed(2));
}

/** @param {number[]} values */
export function computeMedian(values) {
  if (!Array.isArray(values) || values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const med = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
  return Number(med.toFixed(2));
}

/**
 * Дедупликация повторных сообщений об одной и той же ошибке.
 *
 * @param {import('./_metricsStore.d.ts').MetricEvent[]} events
 * @returns {import('./_metricsStore.d.ts').MetricEvent[]}
 */
export function dedupeErrors(events) {
  const seen = new Set();
  /** @type {import('./_metricsStore.d.ts').MetricEvent[]} */
  const result = [];
  for (const ev of events) {
    if (ev.eventType !== 'action_error') continue;
    const payload = ev.payload || {};
    const bucket = Math.floor((Date.parse(ev.timestampIso) || 0) / (5 * 60 * 1000));
    const key =
      typeof payload.dedupeKey === 'string' && payload.dedupeKey.trim()
        ? payload.dedupeKey.trim()
        : `${ev.telegramId || 'anon'}:${String(payload.action || 'unknown')}:${String(payload.errorCode || 'err')}:${bucket}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(ev);
  }
  return result;
}

function pct(num, denom) {
  if (!denom || denom <= 0) return null;
  return Number(((num / denom) * 100).toFixed(1));
}

const SKILL_IDS_ORDERED = [
  'technique',
  'musicality',
  'plasticity',
  'strength',
  'expression',
  'improvisation',
];

const FEEDBACK_TYPE_LABELS = {
  diagnostic: 'Точка А',
  point_b: 'Точка Б',
  practice: 'Практики',
  checkpoint: 'Контроль',
};

function parseBestTimestampMs(...candidates) {
  for (const c of candidates) {
    if (!c) continue;
    const ms = Date.parse(String(c));
    if (Number.isFinite(ms)) return ms;
  }
  return NaN;
}

/**
 * Расчёт всех 25 продуктовых метрик (5 блоков) из листа «Продуктовые метрики» файла «Метрики клуба.xlsx».
 *
 * @param {{
 *   events: import('./_metricsStore.d.ts').MetricEvent[];
 *   surveys?: import('./_metricsStore.d.ts').WeeklySurveyRecord[];
 *   subscriptions?: Array<{ telegramId?: string; status?: string; updatedAtIso?: string; paidPeriodStartIso?: string }>;
 *   members?: Array<{ telegramId: string; name?: string; assignedCuratorId?: string; pointAStatus?: string; pointBStatus?: string; expertScores?: Record<string, number | null>; pointBScores?: Record<string, number | null> }>;
 *   submissions?: Array<{ id: string; memberTelegramId: string; type: string; status: string; submittedAt?: string; reviewedAt?: string; createdAtIso?: string; updatedAtIso?: string }>;
 *   curators?: Array<{ id: string; name: string }>;
 *   now?: Date;
 * }} input
 * @returns {import('./_metricsStore.d.ts').ProductMetricsReport}
 */
export function computeProductMetricsReport(input) {
  const events = Array.isArray(input.events) ? input.events : [];
  const surveys = Array.isArray(input.surveys) ? input.surveys : [];
  const subscriptions = Array.isArray(input.subscriptions) ? input.subscriptions : [];
  const members = Array.isArray(input.members) ? input.members : [];
  const submissions = Array.isArray(input.submissions) ? input.submissions : [];
  const curators = Array.isArray(input.curators) ? input.curators : [];
  const now = input.now ?? new Date();
  const nowMs = now.getTime();

  const paidUsers = new Set();
  const paidOver7DaysUsers = new Set();
  const firstLoginUsers = new Set();
  const onboardingStartedUsers = new Set();
  const onboardingCompletedUsers = new Set();
  const prelimRouteUsers = new Set();
  const diagASubmittedUsers = new Set();
  const diagAPublishedUsers = new Set();
  const diagBSubmittedUsers = new Set();
  const monthCompletedUsers = new Set();
  const routeReviewedSet = new Set();
  const routeAdjustedSet = new Set();

  /** @type {Record<string, number>} */
  const adjustmentByReason = {};
  const adjustmentBreakdown = { priority: 0, level: 0 };

  /** @type {Map<number, Set<string>>} */
  const stepReached = new Map();
  /** @type {Map<number, Set<string>>} */
  const stepCompleted = new Map();
  for (let s = 1; s <= 10; s++) {
    stepReached.set(s, new Set());
    stepCompleted.set(s, new Set());
  }

  /** @type {Map<string, string>} */
  const lastLoginAt = new Map();
  /** @type {Map<string, string>} */
  const lastLearningAt = new Map();

  // lesson video tracking per user+lesson (route vs bonus)
  /** @type {Map<string, { telegramId: string; lessonId: string; accessType: string; durationSec: number; intervals: Array<[number, number]>; sessions: Set<string> }>} */
  const watchMap = new Map();
  const activeAssignments = new Set();
  const markedDoneAssignments = new Set();
  const bonusStartedUsers = new Set();
  /** @type {Map<string, Set<string>>} */
  const completedLessonsPerUser = new Map();
  /** @type {Map<string, number>} */
  const openLessonsPerUser = new Map();

  /** @type {Map<string, number>} */
  const actionAttempts = new Map();

  for (const sub of subscriptions) {
    if (!sub.telegramId) continue;
    if (sub.status === 'active' || sub.status === 'past_due' || sub.status === 'expired') {
      paidUsers.add(sub.telegramId);
      const startMs = Date.parse(sub.paidPeriodStartIso || sub.updatedAtIso || '');
      if (Number.isFinite(startMs) && nowMs - startMs >= 7 * 86_400_000) {
        paidOver7DaysUsers.add(sub.telegramId);
      }
    }
  }

  for (const ev of events) {
    const tg = ev.telegramId || '';
    const p = ev.payload || {};
    const ts = ev.timestampIso;

    if (tg && (ev.eventType === 'first_login' || ev.eventType === 'session_ping')) {
      firstLoginUsers.add(tg);
      if (!lastLoginAt.has(tg) || ts > String(lastLoginAt.get(tg))) {
        lastLoginAt.set(tg, ts);
      }
    }

    if (ev.eventType === 'payment_recorded' && tg) {
      paidUsers.add(tg);
      const payMs = Date.parse(ts);
      if (Number.isFinite(payMs) && nowMs - payMs >= 7 * 86_400_000) {
        paidOver7DaysUsers.add(tg);
      }
    }

    if (ev.eventType === 'onboarding_started' && tg) onboardingStartedUsers.add(tg);
    if (ev.eventType === 'onboarding_completed' && tg) onboardingCompletedUsers.add(tg);
    if (ev.eventType === 'preliminary_route_created' && tg) prelimRouteUsers.add(tg);

    if (ev.eventType === 'onboarding_step_viewed' && tg) {
      const step = Number(p.step);
      if (step >= 1 && step <= 10) stepReached.get(step)?.add(tg);
    }
    if (ev.eventType === 'onboarding_step_completed' && tg) {
      const step = Number(p.step);
      if (step >= 1 && step <= 10) {
        stepReached.get(step)?.add(tg);
        stepCompleted.get(step)?.add(tg);
      }
    }

    if (ev.eventType === 'diagnostic_a_submitted' && tg) {
      diagASubmittedUsers.add(tg);
      if (!lastLearningAt.has(tg) || ts > String(lastLearningAt.get(tg))) lastLearningAt.set(tg, ts);
    }
    if (ev.eventType === 'diagnostic_a_published' && tg) {
      diagAPublishedUsers.add(tg);
      const routeId = String(p.routeId || `${tg}:cycle1`);
      routeReviewedSet.add(routeId);
    }
    if (ev.eventType === 'route_adjusted_on_initial_review' && tg) {
      const routeId = String(p.routeId || `${tg}:cycle1`);
      if (!routeAdjustedSet.has(routeId)) {
        routeAdjustedSet.add(routeId);
        if (p.priorityChanged) adjustmentBreakdown.priority += 1;
        if (p.levelChanged) adjustmentBreakdown.level += 1;
        const reasons = Array.isArray(p.reasons) ? p.reasons : [];
        for (const r of reasons) {
          const k = String(r || 'unspecified');
          adjustmentByReason[k] = (adjustmentByReason[k] || 0) + 1;
        }
      }
    }

    if (ev.eventType === 'lesson_assigned' && tg) {
      const lessonId = String(p.lessonId || '');
      const isReplaced = Boolean(p.replaced);
      if (lessonId && !isReplaced && p.accessType !== 'bonus') {
        activeAssignments.add(`${tg}:${lessonId}`);
        openLessonsPerUser.set(tg, Math.max(openLessonsPerUser.get(tg) || 0, Number(p.openCount || 0)));
      }
    }

    if (ev.eventType === 'lesson_video_started' && tg) {
      const lessonId = String(p.lessonId || '');
      const accessType = p.accessType === 'bonus' ? 'bonus' : 'route';
      if (accessType === 'bonus') {
        bonusStartedUsers.add(tg);
      } else if (lessonId) {
        const key = `${tg}:${lessonId}`;
        if (!watchMap.has(key)) {
          watchMap.set(key, {
            telegramId: tg,
            lessonId,
            accessType,
            durationSec: Number(p.durationSec || 480),
            intervals: [],
            sessions: new Set(),
          });
        }
        watchMap.get(key)?.sessions.add(String(p.sessionId || ts.slice(0, 13)));
      }
      if (!lastLearningAt.has(tg) || ts > String(lastLearningAt.get(tg))) lastLearningAt.set(tg, ts);
    }

    if (ev.eventType === 'lesson_video_segment' && tg) {
      const lessonId = String(p.lessonId || '');
      const accessType = p.accessType === 'bonus' ? 'bonus' : 'route';
      if (accessType === 'route' && lessonId) {
        const key = `${tg}:${lessonId}`;
        if (!watchMap.has(key)) {
          watchMap.set(key, {
            telegramId: tg,
            lessonId,
            accessType,
            durationSec: Number(p.durationSec || 480),
            intervals: [],
            sessions: new Set(),
          });
        }
        const entry = watchMap.get(key);
        if (entry) {
          if (Number(p.durationSec) > 0) entry.durationSec = Number(p.durationSec);
          entry.intervals.push([Number(p.startSec || 0), Number(p.endSec || 0)]);
          if (p.sessionId) entry.sessions.add(String(p.sessionId));
        }
      }
      if (!lastLearningAt.has(tg) || ts > String(lastLearningAt.get(tg))) lastLearningAt.set(tg, ts);
    }

    if (ev.eventType === 'lesson_marked_done' && tg) {
      const lessonId = String(p.lessonId || '');
      const isReplaced = Boolean(p.replaced);
      if (lessonId && !isReplaced && p.accessType !== 'bonus') {
        markedDoneAssignments.add(`${tg}:${lessonId}`);
        if (!completedLessonsPerUser.has(tg)) completedLessonsPerUser.set(tg, new Set());
        completedLessonsPerUser.get(tg)?.add(lessonId);
      }
      if (!lastLearningAt.has(tg) || ts > String(lastLearningAt.get(tg))) lastLearningAt.set(tg, ts);
    }

    if (ev.eventType === 'diagnostic_b_submitted' && tg) {
      diagBSubmittedUsers.add(tg);
      if (!lastLearningAt.has(tg) || ts > String(lastLearningAt.get(tg))) lastLearningAt.set(tg, ts);
    }
    if (ev.eventType === 'month_completed' && tg) monthCompletedUsers.add(tg);

    // Счётчик попыток для оценки доли сбоев (Метрика 22)
    if (
      ev.eventType === 'onboarding_completed' ||
      ev.eventType === 'diagnostic_a_submitted' ||
      ev.eventType === 'diagnostic_b_submitted' ||
      ev.eventType === 'lesson_video_started' ||
      ev.eventType === 'lesson_marked_done' ||
      ev.eventType === 'weekly_survey_submitted'
    ) {
      actionAttempts.set(ev.eventType, (actionAttempts.get(ev.eventType) || 0) + 1);
    }
  }

  for (const s of submissions) {
    if (s.type === 'diagnostic') {
      diagASubmittedUsers.add(s.memberTelegramId);
      if (s.status === 'approved' || s.reviewedAt) diagAPublishedUsers.add(s.memberTelegramId);
    }
    if (s.type === 'point_b') {
      diagBSubmittedUsers.add(s.memberTelegramId);
      if (s.status === 'approved' || s.reviewedAt) monthCompletedUsers.add(s.memberTelegramId);
    }
  }

  // Блок 1: Активация (1–7)
  const startedLessonUsers = new Set([...watchMap.values()].map((w) => w.telegramId));
  const activatedFirstWeek = [...paidOver7DaysUsers].filter(
    (tg) => diagAPublishedUsers.has(tg) && (startedLessonUsers.has(tg) || lastLearningAt.has(tg))
  ).length;
  const pendingPointACount = [...diagASubmittedUsers].filter(
    (tg) => !diagAPublishedUsers.has(tg)
  ).length;

  const onboardingStartedAmongLoggedIn = [...firstLoginUsers].filter((tg) =>
    onboardingStartedUsers.has(tg)
  ).length;

  const stepDropoff = [];
  for (let s = 1; s <= 10; s++) {
    const reached = stepReached.get(s)?.size || 0;
    const completed = stepCompleted.get(s)?.size || 0;
    const dropped = Math.max(0, reached - completed);
    stepDropoff.push({
      step: s,
      reached,
      completed,
      dropped,
      dropoffPercent: pct(dropped, reached),
    });
  }

  // Блок 2: Активность и контент (8–16)
  const routeStarters = new Set();
  const watchPercentages = [];
  let completedWatchCount = 0;
  let repeatWatchCount = 0;

  for (const entry of watchMap.values()) {
    routeStarters.add(entry.telegramId);
    const uniqueSec = computeUniqueWatchedSeconds(entry.intervals, entry.durationSec);
    const ratio = entry.durationSec > 0 ? Math.min(100, (uniqueSec / entry.durationSec) * 100) : 0;
    watchPercentages.push(ratio);
    if (isLessonWatchCompleted(uniqueSec, entry.durationSec)) completedWatchCount += 1;
    if (entry.sessions.size > 1) repeatWatchCount += 1;
  }

  const totalWatchPairs = watchMap.size;
  const avgWatchCompletionPct =
    watchPercentages.length > 0
      ? Number((watchPercentages.reduce((a, b) => a + b, 0) / watchPercentages.length).toFixed(1))
      : null;

  const activeUsersWithRoute = new Set([...diagAPublishedUsers, ...routeStarters]);
  const lastActions = members.map((m) => ({
    telegramId: m.telegramId,
    name: m.name || m.telegramId,
    lastLoginAt: lastLoginAt.get(m.telegramId) || null,
    lastLearningActionAt: lastLearningAt.get(m.telegramId) || 'не начинала',
    inactivityTracked: diagAPublishedUsers.has(m.telegramId),
  }));

  const monthProgressRatios6 = [];
  const monthProgressRatiosOpen = [];
  for (const tg of activeUsersWithRoute) {
    const done = completedLessonsPerUser.get(tg)?.size || 0;
    monthProgressRatios6.push(Math.min(100, (done / 6) * 100));
    const open = openLessonsPerUser.get(tg) || 0;
    if (open > 0) monthProgressRatiosOpen.push(Math.min(100, (done / open) * 100));
  }

  // Блок 3: Результат и методология (подтверждённый рост [КЛЮЧЕВАЯ], А → Б по навыкам, корректировки)
  let confirmedGrowthCount = 0;
  let completedWithBothABCount = 0;
  /** @type {Map<string, number[]>} */
  const skillDeltaLists = new Map(SKILL_IDS_ORDERED.map((id) => [id, []]));

  for (const m of members) {
    const scoresA = m?.expertScores;
    const scoresB = m?.pointBScores;
    if (!scoresA || !scoresB || typeof scoresA !== 'object' || typeof scoresB !== 'object') {
      continue;
    }
    let sumA = 0;
    let sumB = 0;
    let pairs = 0;
    for (const sk of SKILL_IDS_ORDERED) {
      const a = scoresA[sk];
      const b = scoresB[sk];
      if (typeof a === 'number' && Number.isFinite(a) && typeof b === 'number' && Number.isFinite(b)) {
        sumA += a;
        sumB += b;
        pairs += 1;
        skillDeltaLists.get(sk)?.push(b - a);
      }
    }
    if (pairs > 0) {
      completedWithBothABCount += 1;
      if (sumB > sumA) {
        confirmedGrowthCount += 1;
      }
    }
  }

  const skillDeltas = SKILL_IDS_ORDERED.map((skillId) => ({
    skillId,
    avgDelta: computeMean(skillDeltaLists.get(skillId) || []),
    ratedPairs: (skillDeltaLists.get(skillId) || []).length,
  }));

  // Блок 4: Кураторское сопровождение (SLA 48 ч [КЛЮЧЕВАЯ], нагрузка, запросы ОС по типам, полнота, время ответа)
  const responseHours = [];
  let dueChecks = 0;
  let fulfilledChecks = 0;
  let onTimeChecks = 0;
  /** @type {Map<string, { total: number; closed: number }>} */
  const feedbackByType = new Map();
  let feedbackTotal = 0;
  let feedbackClosed = 0;

  for (const s of submissions) {
    const fType = String(s.type || 'practice');
    if (!feedbackByType.has(fType)) feedbackByType.set(fType, { total: 0, closed: 0 });
    const bucket = feedbackByType.get(fType);
    const isClosed =
      s.status === 'approved' ||
      s.status === 'revision_needed' ||
      s.status === 'more_video_needed' ||
      Boolean(s.reviewedAt);
    if (bucket) {
      bucket.total += 1;
      if (isClosed) bucket.closed += 1;
    }
    feedbackTotal += 1;
    if (isClosed) feedbackClosed += 1;

    const subMs = parseBestTimestampMs(s.createdAtIso, s.submittedAt);
    const revMs = isClosed ? parseBestTimestampMs(s.reviewedAt, s.updatedAtIso) : NaN;
    if (Number.isFinite(subMs)) {
      const deadlinePassed = nowMs - subMs >= 48 * 3_600_000;
      if (deadlinePassed || Number.isFinite(revMs)) {
        dueChecks += 1;
        if (Number.isFinite(revMs) && revMs >= subMs) {
          fulfilledChecks += 1;
          if (revMs - subMs <= 48 * 3_600_000) {
            onTimeChecks += 1;
          }
        }
      }
    }
    if (Number.isFinite(subMs) && Number.isFinite(revMs) && revMs >= subMs) {
      responseHours.push((revMs - subMs) / 3_600_000);
    }
  }

  const feedbackRequestsByType = Array.from(feedbackByType.entries()).map(([type, counts]) => ({
    type,
    label: FEEDBACK_TYPE_LABELS[type] || type,
    total: counts.total,
    closed: counts.closed,
    closedPct: pct(counts.closed, counts.total),
  }));

  const memberToCurator = new Map(members.map((m) => [m.telegramId, m.assignedCuratorId || 'unassigned']));
  const curatorLoads = curators.map((cur) => {
    const assignedMembers = members.filter((m) => m.assignedCuratorId === cur.id).length;
    const curSubs = submissions.filter((s) => memberToCurator.get(s.memberTelegramId) === cur.id);
    return {
      curatorId: cur.id,
      name: cur.name,
      assignedMembers,
      incomingWorks: curSubs.length,
      openQueue: curSubs.filter((s) => s.status === 'submitted' || s.status === 'in_review').length,
      pendingPointA: curSubs.filter(
        (s) => s.type === 'diagnostic' && (s.status === 'submitted' || s.status === 'in_review')
      ).length,
    };
  });

  // Блок 5: Качество продукта (21–22)
  const difficultyDist = { too_easy: 0, just_right: 0, too_hard: 0 };
  const supportDist = { not_enough: 0, just_right: 0, too_much: 0 };
  const clarityScores = [];
  const usefulnessScores = [];
  for (const sv of surveys) {
    if (Number.isFinite(sv.clarity)) clarityScores.push(sv.clarity);
    if (Number.isFinite(sv.usefulness)) usefulnessScores.push(sv.usefulness);
    if (sv.difficulty in difficultyDist) difficultyDist[sv.difficulty] += 1;
    if (sv.support in supportDist) supportDist[sv.support] += 1;
  }

  const uniqueErrors = dedupeErrors(events);
  /** @type {Record<string, number>} */
  const errorsByAction = {};
  for (const err of uniqueErrors) {
    const action = String(err.payload?.action || 'unknown');
    errorsByAction[action] = (errorsByAction[action] || 0) + 1;
  }
  const errorRatesByAction = Object.entries(errorsByAction).map(([action, failedCount]) => {
    const successCount = actionAttempts.get(action) || 0;
    const totalAttempts = failedCount + successCount;
    return {
      action,
      failedCount,
      totalAttempts,
      failurePercent: pct(failedCount, totalAttempts),
    };
  });

  return {
    generatedAtIso: now.toISOString(),
    totals: {
      paidUsers: paidUsers.size,
      paidOver7Days: paidOver7DaysUsers.size,
      membersCount: members.length,
      eventsCount: events.length,
      surveysCount: surveys.length,
    },
    block1Activation: {
      m1FirstWeekActivationPct: pct(activatedFirstWeek, paidOver7DaysUsers.size),
      m1Numerator: activatedFirstWeek,
      m1Denominator: paidOver7DaysUsers.size,
      m1TargetLabel: '80–90%',
      m2FirstLoginPct: pct(firstLoginUsers.size, paidUsers.size),
      m2Count: firstLoginUsers.size,
      m3OnboardingStartedPct: pct(onboardingStartedAmongLoggedIn, firstLoginUsers.size),
      m3Count: onboardingStartedAmongLoggedIn,
      m4OnboardingCompletedPct: pct(onboardingCompletedUsers.size, onboardingStartedUsers.size),
      m4Count: onboardingCompletedUsers.size,
      m5DiagnosticASubmittedPct: pct(diagASubmittedUsers.size, prelimRouteUsers.size || onboardingCompletedUsers.size),
      m5Count: diagASubmittedUsers.size,
      m6DiagnosticACompletedPct: pct(diagAPublishedUsers.size, diagASubmittedUsers.size),
      m6Count: diagAPublishedUsers.size,
      m6PendingCount: pendingPointACount,
      m7OnboardingStepDropoff: stepDropoff,
    },
    block2ActivityContent: {
      m8LastActions: lastActions,
      m9StartedLessonRoutePct: pct(routeStarters.size, activeUsersWithRoute.size),
      m9RouteStartersCount: routeStarters.size,
      m9BonusStartersCount: bonusStartedUsers.size,
      m10AvgWatchCompletionPct: avgWatchCompletionPct,
      m11FinishedWatch90Pct: pct(completedWatchCount, totalWatchPairs),
      m11FinishedWatchCount: completedWatchCount,
      m12MarkedLessonDonePct: pct(
        markedDoneAssignments.size,
        activeAssignments.size || totalWatchPairs
      ),
      m12MarkedDoneCount: markedDoneAssignments.size,
      m13RepeatViewsPct: pct(repeatWatchCount, totalWatchPairs),
      m13RepeatViewsCount: repeatWatchCount,
      m14AvgMonthProgressOf6Pct: computeMean(monthProgressRatios6),
      m14AvgMonthProgressOfOpenPct: computeMean(monthProgressRatiosOpen),
      m15PointBSubmittedPct: pct(diagBSubmittedUsers.size, activeUsersWithRoute.size),
      m15PointBCount: diagBSubmittedUsers.size,
      m16MonthCompletedPct: pct(monthCompletedUsers.size, activeUsersWithRoute.size),
      m16MonthCompletedCount: monthCompletedUsers.size,
    },
    block3ResultMethodology: {
      m17ConfirmedGrowthPct: pct(confirmedGrowthCount, completedWithBothABCount),
      m17ConfirmedGrowthCount: confirmedGrowthCount,
      m17CompletedMonthTotal: completedWithBothABCount,
      m17SkillDeltas: skillDeltas,
      m17RouteAdjustmentPct: pct(routeAdjustedSet.size, routeReviewedSet.size),
      m17AdjustedCount: routeAdjustedSet.size,
      m17ReviewedCount: routeReviewedSet.size,
      m17Breakdown: {
        ...adjustmentBreakdown,
        byReason: adjustmentByReason,
      },
    },
    block4CuratorSupport: {
      m18SlaCompliancePct: pct(onTimeChecks, dueChecks),
      m18OnTimeCount: onTimeChecks,
      m18DueCount: dueChecks,
      m18CuratorWorkload: curatorLoads,
      m20FeedbackRequestsTotal: feedbackTotal,
      m20FeedbackRequestsClosed: feedbackClosed,
      m20FeedbackRequestsClosedPct: pct(feedbackClosed, feedbackTotal),
      m20FeedbackRequestsByType: feedbackRequestsByType,
      m19SupportCompletenessPct: pct(fulfilledChecks, dueChecks),
      m19FulfilledCount: fulfilledChecks,
      m19DueCount: dueChecks,
      m20FirstResponseMeanHours: computeMean(responseHours),
      m20FirstResponseMedianHours: computeMedian(responseHours),
    },
    block5ProductQuality: {
      m21SurveyResponseRatePct: pct(surveys.length, activeUsersWithRoute.size || paidUsers.size),
      m21ClarityMean: computeMean(clarityScores),
      m21UsefulnessMean: computeMean(usefulnessScores),
      m21DifficultyDist: difficultyDist,
      m21SupportDist: supportDist,
      m22UniqueErrorsCount: uniqueErrors.length,
      m22ErrorRatesByAction: errorRatesByAction,
    },
  };
}

/**
 * Экспорт 22 метрик в CSV с UTF-8 BOM для корректного открытия в Excel.
 *
 * @param {import('./_metricsStore.d.ts').ProductMetricsReport} report
 * @returns {string}
 */
export function formatMetricsReportAsCsv(report) {
  const rows = [
    ['Блок', '№', 'Метрика', 'Значение', 'Комментарий'],
    ['Активация', '1', 'Активация в первую неделю (ключевая)', `${report.block1Activation.m1FirstWeekActivationPct ?? '—'}%`, `${report.block1Activation.m1Numerator}/${report.block1Activation.m1Denominator}, цель ${report.block1Activation.m1TargetLabel}`],
    ['Активация', '2', 'Первый вход после оплаты', `${report.block1Activation.m2FirstLoginPct ?? '—'}%`, `${report.block1Activation.m2Count} чел.`],
    ['Активация', '3', 'Начало онбординга (от вошедших)', `${report.block1Activation.m3OnboardingStartedPct ?? '—'}%`, `${report.block1Activation.m3Count} чел.`],
    ['Активация', '4', 'Завершение онбординга (ответы сохранены)', `${report.block1Activation.m4OnboardingCompletedPct ?? '—'}%`, `${report.block1Activation.m4Count} чел.`],
    ['Активация', '5', 'Сдача диагностики А', `${report.block1Activation.m5DiagnosticASubmittedPct ?? '—'}%`, `${report.block1Activation.m5Count} чел.`],
    ['Активация', '6', 'Завершение диагностики А', `${report.block1Activation.m6DiagnosticACompletedPct ?? '—'}%`, `Готово: ${report.block1Activation.m6Count}, в ожидании: ${report.block1Activation.m6PendingCount}`],
    ['Активация', '7', 'Отвал по шагам анкеты 1–10', report.block1Activation.m7OnboardingStepDropoff.map((s) => `Ш${s.step}:${s.dropoffPercent ?? '—'}%`).join('; '), 'Доля не завершивших шаг'],
    ['Активность и контент', '8', 'Последнее действие', `${report.block2ActivityContent.m8LastActions.length} участниц`, 'last_login_at и last_learning_action_at раздельно'],
    ['Активность и контент', '9', 'Начали смотреть урок', `${report.block2ActivityContent.m9StartedLessonRoutePct ?? '—'}%`, `Маршрут: ${report.block2ActivityContent.m9RouteStartersCount}, бонусы: ${report.block2ActivityContent.m9BonusStartersCount}`],
    ['Активность и контент', '10', 'Досматриваемость урока (уникальные сегменты)', `${report.block2ActivityContent.m10AvgWatchCompletionPct ?? '—'}%`, 'Без повторов и перемотки'],
    ['Активность и контент', '11', 'Завершили просмотр (>=90%)', `${report.block2ActivityContent.m11FinishedWatch90Pct ?? '—'}%`, `${report.block2ActivityContent.m11FinishedWatchCount} просмотров`],
    ['Активность и контент', '12', 'Отметили урок пройденным', `${report.block2ActivityContent.m12MarkedLessonDonePct ?? '—'}%`, `${report.block2ActivityContent.m12MarkedDoneCount} активных назначений`],
    ['Активность и контент', '13', 'Повторные просмотры (>1 сессии)', `${report.block2ActivityContent.m13RepeatViewsPct ?? '—'}%`, `${report.block2ActivityContent.m13RepeatViewsCount} просмотров`],
    ['Активность и контент', '14', 'Прогресс месяца (из 6 / из открытых)', `${report.block2ActivityContent.m14AvgMonthProgressOf6Pct ?? '—'}% / ${report.block2ActivityContent.m14AvgMonthProgressOfOpenPct ?? '—'}%`, 'Среднее по активным участницам'],
    ['Активность и контент', '15', 'Сдача точки Б', `${report.block2ActivityContent.m15PointBSubmittedPct ?? '—'}%`, `${report.block2ActivityContent.m15PointBCount} чел.`],
    ['Активность и контент', '16', 'Завершили месяц', `${report.block2ActivityContent.m16MonthCompletedPct ?? '—'}%`, `${report.block2ActivityContent.m16MonthCompletedCount} чел.`],
    ['Результат и методология', '17', 'Подтверждённый рост участниц (ключевая)', `${report.block3ResultMethodology.m17ConfirmedGrowthPct ?? '—'}%`, `${report.block3ResultMethodology.m17ConfirmedGrowthCount}/${report.block3ResultMethodology.m17CompletedMonthTotal} (A→B)`],
    ['Результат и методология', '18', 'Изменение А → Б по навыкам', report.block3ResultMethodology.m17SkillDeltas.map((d) => `${d.skillId}:${d.avgDelta === null ? '—' : (d.avgDelta >= 0 ? `+${d.avgDelta}` : d.avgDelta)}`).join('; '), 'Средняя дельта B-A'],
    ['Результат и методология', '19', 'Корректировки маршрута при первом разборе', `${report.block3ResultMethodology.m17RouteAdjustmentPct ?? '—'}%`, `${report.block3ResultMethodology.m17AdjustedCount}/${report.block3ResultMethodology.m17ReviewedCount}`],
    ['Кураторское сопровождение', '20', 'Соблюдение регламента кураторства (ключевая, SLA 48 ч)', `${report.block4CuratorSupport.m18SlaCompliancePct ?? '—'}%`, `${report.block4CuratorSupport.m18OnTimeCount}/${report.block4CuratorSupport.m18DueCount}`],
    ['Кураторское сопровождение', '21', 'Нагрузка и очередь кураторов', `${report.block4CuratorSupport.m18CuratorWorkload.length} куратора`, report.block4CuratorSupport.m18CuratorWorkload.map((c) => `${c.name}: ${c.assignedMembers} уч., очередь ${c.openQueue} (А: ${c.pendingPointA})`).join('; ')],
    ['Кураторское сопровождение', '22', 'Запросы ОС по типам', `${report.block4CuratorSupport.m20FeedbackRequestsClosed}/${report.block4CuratorSupport.m20FeedbackRequestsTotal} (${report.block4CuratorSupport.m20FeedbackRequestsClosedPct ?? '—'}%)`, report.block4CuratorSupport.m20FeedbackRequestsByType.map((t) => `${t.label}: ${t.closed}/${t.total}`).join('; ')],
    ['Кураторское сопровождение', '23', 'Полнота сопровождения (SLA 48 ч)', `${report.block4CuratorSupport.m19SupportCompletenessPct ?? '—'}%`, `${report.block4CuratorSupport.m19FulfilledCount}/${report.block4CuratorSupport.m19DueCount}`],
    ['Кураторское сопровождение', '24', 'Время первого ответа (среднее / медиана)', `${report.block4CuratorSupport.m20FirstResponseMeanHours ?? '—'} ч / ${report.block4CuratorSupport.m20FirstResponseMedianHours ?? '—'} ч`, 'От создания работы до публикации'],
    ['Качество продукта', '25', 'Еженедельная ОС', `${report.block5ProductQuality.m21SurveyResponseRatePct ?? '—'}%`, `Ясность: ${report.block5ProductQuality.m21ClarityMean ?? '—'}, польза: ${report.block5ProductQuality.m21UsefulnessMean ?? '—'}`],
    ['Качество продукта', '26', 'Сбои ключевых действий (дедуплицировано)', `${report.block5ProductQuality.m22UniqueErrorsCount}`, report.block5ProductQuality.m22ErrorRatesByAction.map((e) => `${e.action}: ${e.failurePercent ?? '—'}%`).join('; ')],
  ];

  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  return '\uFEFF' + rows.map((r) => r.map(escape).join(';')).join('\n');
}

function hasUpstashConfig() {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
  );
}

export async function loadMetricsStore() {
  if (hasPostgresConfig()) {
    const parsed = await loadPgJson('metrics');
    if (!parsed) return createEmptyMetricsStore();
    return {
      events: Array.isArray(parsed?.events) ? parsed.events : [],
      surveys: Array.isArray(parsed?.surveys) ? parsed.surveys : [],
    };
  }

  if (hasUpstashConfig()) {
    const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
    const res = await fetch(`${base}/get/hhc:metrics:v1`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const body = await res.json();
      if (body?.result) {
        try {
          const parsed = JSON.parse(body.result);
          return {
            events: Array.isArray(parsed?.events) ? parsed.events : [],
            surveys: Array.isArray(parsed?.surveys) ? parsed.surveys : [],
          };
        } catch {
          return createEmptyMetricsStore();
        }
      }
    }
  }

  try {
    const raw = await fs.readFile(resolveDataFilePath(METRICS_FILENAME), 'utf8');
    const parsed = JSON.parse(raw);
    return {
      events: Array.isArray(parsed?.events) ? parsed.events : [],
      surveys: Array.isArray(parsed?.surveys) ? parsed.surveys : [],
    };
  } catch {
    return createEmptyMetricsStore();
  }
}

export async function saveMetricsStore(store) {
  if (hasPostgresConfig()) {
    await savePgJson('metrics', store);
    return;
  }

  if (hasUpstashConfig()) {
    const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
    await fetch(`${base}/set/hhc:metrics:v1`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(store)),
    });
    return;
  }

  await writeJsonAtomic(resolveDataFilePath(METRICS_FILENAME), store);
}
