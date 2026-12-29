import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { resolveDataFilePath, writeJsonAtomic } from './_atomicFile.mjs';
import { hasPostgresConfig, loadPgJson, savePgJson } from './_pgStore.mjs';

const SUBSCRIPTIONS_FILENAME = 'subscriptions.json';

const MONTHS_RU_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];

function isUnexpandedTemplate(raw) {
  if (typeof raw !== 'string') return false;
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.includes('{') || trimmed.includes('}')) return true;
  const lower = trimmed.toLowerCase();
  return lower === 'null' || lower === 'undefined' || lower === 'none' || lower === '-';
}

function cleanGcString(raw) {
  if (raw === undefined || raw === null) return '';
  const trimmed = String(raw).trim();
  if (isUnexpandedTemplate(trimmed)) return '';
  return trimmed;
}

export function normalizeTelegramId(raw) {
  if (raw === undefined || raw === null) return '';
  const trimmed = String(raw).trim();
  if (isUnexpandedTemplate(trimmed)) return '';
  if (/^\d+$/.test(trimmed)) return `tg_${trimmed}`;
  if (/^tg_[a-zA-Z0-9_]{3,64}$/.test(trimmed)) return trimmed;
  return '';
}

export function normalizeEmail(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim().toLowerCase();
  if (isUnexpandedTemplate(trimmed)) return '';
  if (!trimmed.includes('@')) return '';
  return trimmed;
}

export function formatRuDateLabel(iso) {
  if (!iso) return 'Без ограничения';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Без ограничения';
  const day = d.getUTCDate();
  const month = MONTHS_RU_GENITIVE[d.getUTCMonth()] ?? '';
  const year = d.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

export function parseDateToIso(raw, fallbackDaysAhead, nowMs = Date.now()) {
  if (typeof raw === 'string' && raw.trim()) {
    const trimmed = raw.trim();
    // DD.MM.YYYY
    const dmy = trimmed.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/);
    if (dmy) {
      const dd = Number(dmy[1]);
      const mm = Number(dmy[2]) - 1;
      const yyyy = Number(dmy[3]);
      const parsed = new Date(Date.UTC(yyyy, mm, dd, 23, 59, 59));
      if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
    }
    const direct = new Date(trimmed);
    if (!Number.isNaN(direct.getTime())) {
      return direct.toISOString();
    }
  }
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    const ms = raw > 1e12 ? raw : raw * 1000;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  if (typeof fallbackDaysAhead === 'number') {
    return new Date(nowMs + fallbackDaysAhead * 86_400_000).toISOString();
  }
  return undefined;
}

/**
 * Официальная проверка подписи Telegram Mini App initData (HMAC-SHA256)
 */
export function verifyTelegramInitData(initData, botToken, nowMs = Date.now()) {
  if (!initData || typeof initData !== 'string' || !botToken) {
    return { valid: false, reason: 'missing_init_data_or_token' };
  }

  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) {
    return { valid: false, reason: 'missing_hash' };
  }

  const authDateSec = Number(params.get('auth_date') || '0');
  if (authDateSec > 0) {
    const ageSec = Math.floor(nowMs / 1000) - authDateSec;
    if (ageSec > 86_400 || ageSec < -300) {
      return { valid: false, reason: 'expired_auth_date' };
    }
  }

  const pairs = [];
  for (const [key, value] of params.entries()) {
    if (key === 'hash') continue;
    pairs.push([key, value]);
  }
  pairs.sort((a, b) => a[0].localeCompare(b[0]));
  const dataCheckString = pairs.map(([k, v]) => `${k}=${v}`).join('\n');

  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const computedHash = crypto
    .createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  const expectedBuf = Buffer.from(computedHash, 'hex');
  const receivedBuf = Buffer.from(hash, 'hex');
  if (
    expectedBuf.length === 0 ||
    expectedBuf.length !== receivedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, receivedBuf)
  ) {
    return { valid: false, reason: 'invalid_signature' };
  }

  let user = null;
  const userRaw = params.get('user');
  if (userRaw) {
    try {
      user = JSON.parse(userRaw);
    } catch {
      user = null;
    }
  }

  const telegramId = user?.id ? `tg_${user.id}` : '';
  const startParam = params.get('start_param') || '';

  return {
    valid: true,
    telegramId,
    startParam,
    user,
  };
}

export function buildGetCourseCheckoutUrl(baseUrl, telegramId) {
  const trimmed = typeof baseUrl === 'string' ? baseUrl.trim() : '';
  if (!trimmed) return '';
  try {
    const url = new URL(trimmed);
    if (telegramId) {
      url.searchParams.set('telegram_id', telegramId);
    }
    return url.toString();
  } catch {
    if (!telegramId) return trimmed;
    const sep = trimmed.includes('?') ? '&' : '?';
    return `${trimmed}${sep}telegram_id=${encodeURIComponent(telegramId)}`;
  }
}

export function addOneMonthIso(startMs) {
  const msk = new Date(startMs + 3 * 3_600_000);
  const year = msk.getUTCFullYear();
  const month = msk.getUTCMonth();
  const day = msk.getUTCDate();
  const targetMonthDate = new Date(Date.UTC(year, month + 1, 1));
  const maxDayInTargetMonth = new Date(
    Date.UTC(targetMonthDate.getUTCFullYear(), targetMonthDate.getUTCMonth() + 1, 0)
  ).getUTCDate();
  const clampedDay = Math.min(day, maxDayInTargetMonth);
  return new Date(
    Date.UTC(
      targetMonthDate.getUTCFullYear(),
      targetMonthDate.getUTCMonth(),
      clampedDay,
      20,
      59,
      59
    )
  ).toISOString();
}

export function computeCohortAccess(now = new Date(), env = process.env) {
  const appOpenDate = (env.CLUB_APP_OPEN_DATE || env.CLUB_COHORT_START_DATE || '2027-01-04').trim();
  const appOpenLabel = (env.CLUB_APP_OPEN_LABEL || '4 января').trim();
  const appOpenIso = `${appOpenDate}T00:00:00+03:00`;

  const lessonsStartDate = (env.CLUB_LESSONS_START_DATE || '2027-01-11').trim();
  const lessonsStartLabel = (env.CLUB_LESSONS_START_LABEL || '11 января').trim();
  const lessonsStartIso = `${lessonsStartDate}T00:00:00+03:00`;

  const paidPeriodStartDate = (env.CLUB_PAID_PERIOD_START_DATE || lessonsStartDate).trim();
  const paidPeriodStartIso = `${paidPeriodStartDate}T00:00:00+03:00`;
  const paidPeriodEndDate = (env.CLUB_PAID_PERIOD_END_DATE || '2027-02-11').trim();
  const paidPeriodEndIso = `${paidPeriodEndDate}T23:59:59+03:00`;
  const accessUntilDate = (env.CLUB_ACCESS_UNTIL_DATE || '2027-03-01').trim();
  const accessUntilIso = `${accessUntilDate}T23:59:59+03:00`;
  const nextBillingDate = (env.CLUB_NEXT_BILLING_DATE || '2027-03-01').trim();
  const nextBillingIso = `${nextBillingDate}T10:00:00+03:00`;

  const enforceCohortStart = env.ENFORCE_COHORT_START !== 'false';

  if (!enforceCohortStart) {
    return {
      appOpenDate,
      appOpenIso,
      appOpenLabel,
      lessonsStartDate,
      lessonsStartIso,
      lessonsStartLabel,
      paidPeriodStartDate,
      paidPeriodStartIso,
      paidPeriodEndDate,
      paidPeriodEndIso,
      accessUntilDate,
      accessUntilIso,
      nextBillingDate,
      nextBillingIso,
      billingStartDate: lessonsStartDate,
      billingStartLabel: lessonsStartLabel,
      cohortStartDate: lessonsStartDate,
      cohortStartLabel: lessonsStartLabel,
      isAppLocked: false,
      isPreLaunch: false,
    };
  }

  const appOpenMs = Date.parse(appOpenIso);
  const lessonsStartMs = Date.parse(lessonsStartIso);
  const nowMs = now.getTime();

  const isAppLocked = Number.isFinite(appOpenMs) ? nowMs < appOpenMs : false;
  const isPreLaunch = Number.isFinite(lessonsStartMs) ? nowMs < lessonsStartMs : false;

  return {
    appOpenDate,
    appOpenIso,
    appOpenLabel,
    lessonsStartDate,
    lessonsStartIso,
    lessonsStartLabel,
    paidPeriodStartDate,
    paidPeriodStartIso,
    paidPeriodEndDate,
    paidPeriodEndIso,
    accessUntilDate,
    accessUntilIso,
    nextBillingDate,
    nextBillingIso,
    billingStartDate: lessonsStartDate,
    billingStartLabel: lessonsStartLabel,
    cohortStartDate: lessonsStartDate,
    cohortStartLabel: lessonsStartLabel,
    isAppLocked,
    isPreLaunch,
  };
}

/**
 * @param {import('./_subscriptionStore.d.ts').SubscriptionRecord | null | undefined} record
 * @param {Date} [now]
 * @returns {import('./_subscriptionStore.d.ts').SubscriptionLifecycleStatus}
 */
export function resolveEffectiveStatus(record, now = new Date()) {
  if (!record) return 'none';
  const nowMs = now.getTime();

  // Ручное управление доступом администратором (ADM-02)
  if (record.manualAccessOverride?.mode === 'revoke') {
    return 'expired';
  }
  if (record.manualAccessOverride?.mode === 'grant') {
    const manualUntil = record.manualAccessOverride.untilIso;
    if (!manualUntil) return 'active';
    const manualUntilMs = Date.parse(manualUntil);
    if (!Number.isFinite(manualUntilMs) || nowMs <= manualUntilMs) {
      return 'active';
    }
    return 'expired';
  }

  if (!record.status || record.status === 'none') {
    return 'none';
  }
  if (record.status === 'active') {
    // Подарочный период: если задан accessUntilIso (например 1 марта), доступ НЕ закрывается 11 февраля
    const effectiveEndIso = record.accessUntilIso || record.paidUntilIso;
    if (effectiveEndIso) {
      const endMs = Date.parse(effectiveEndIso);
      if (Number.isFinite(endMs) && nowMs > endMs) {
        return 'expired';
      }
    }
    return 'active';
  }
  if (record.status === 'past_due') {
    if (record.graceUntilIso) {
      const graceUntilMs = Date.parse(record.graceUntilIso);
      if (Number.isFinite(graceUntilMs) && nowMs > graceUntilMs) {
        return 'expired';
      }
    }
    return 'past_due';
  }
  if (record.status === 'pending_renewal') {
    return 'pending_renewal';
  }
  return 'expired';
}

function parseBooleanLike(raw) {
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'number') {
    if (raw === 1) return true;
    if (raw === 0) return false;
    return undefined;
  }
  if (typeof raw === 'string') {
    const s = raw.trim().toLowerCase();
    if (['true', '1', 'yes', 'on', 'enabled', 'да'].includes(s)) return true;
    if (['false', '0', 'no', 'off', 'disabled', 'нет'].includes(s)) return false;
  }
  return undefined;
}

function normalizeGetCourseEventType(raw) {
  const s = String(raw || 'subscribed').trim().toLowerCase();
  if (['renewed', 'renewal', 'prolonged', 'recurring_success'].includes(s)) return 'renewed';
  if (['payment_failed', 'failed', 'past_due', 'charge_failed', 'fail'].includes(s)) {
    return 'payment_failed';
  }
  if (['autorenew_disabled', 'subscription_cancelled', 'subscription_canceled', 'cancel_autorenew'].includes(s)) {
    return 'autorenew_disabled';
  }
  if (['autorenew_enabled', 'subscription_resumed', 'enable_autorenew'].includes(s)) {
    return 'autorenew_enabled';
  }
  if (['expired', 'cancelled', 'canceled', 'revoked', 'ended', 'stop'].includes(s)) {
    return 'expired';
  }
  return 'subscribed';
}

/** @returns {import('./_subscriptionStore.d.ts').SubscriptionStoreData} */
export function createEmptyStore() {
  return { records: [], unmatchedPayments: [], webhookLogs: [] };
}

/**
 * @param {import('./_subscriptionStore.d.ts').SubscriptionStoreData} store
 * @param {Omit<import('./_subscriptionStore.d.ts').WebhookLogEntry, 'id' | 'receivedAtIso'>} entry
 * @param {Date} [now]
 * @returns {import('./_subscriptionStore.d.ts').SubscriptionStoreData}
 */
export function appendWebhookLog(store, entry, now = new Date()) {
  const existingLogs = Array.isArray(store?.webhookLogs) ? store.webhookLogs : [];
  const nextEntry = {
    id: `whl_${now.getTime()}_${Math.random().toString(36).slice(2, 7)}`,
    receivedAtIso: now.toISOString(),
    method: String(entry.method || 'POST'),
    statusCode: Number(entry.statusCode || 200),
    ok: Boolean(entry.ok),
    duplicate: Boolean(entry.duplicate),
    event: entry.event ? String(entry.event).slice(0, 64) : undefined,
    rawEmail: entry.rawEmail ? String(entry.rawEmail).slice(0, 128) : undefined,
    rawGcUserId: entry.rawGcUserId ? String(entry.rawGcUserId).slice(0, 64) : undefined,
    rawOrderId: entry.rawOrderId ? String(entry.rawOrderId).slice(0, 64) : undefined,
    rawTelegramId: entry.rawTelegramId ? String(entry.rawTelegramId).slice(0, 64) : undefined,
    linkedTelegramId: entry.linkedTelegramId ? String(entry.linkedTelegramId).slice(0, 64) : undefined,
    error: entry.error ? String(entry.error).slice(0, 200) : undefined,
  };
  return {
    records: Array.isArray(store?.records) ? store.records : [],
    unmatchedPayments: Array.isArray(store?.unmatchedPayments) ? store.unmatchedPayments : [],
    webhookLogs: [nextEntry, ...existingLogs].slice(0, 25),
  };
}

/**
 * @param {import('./_subscriptionStore.d.ts').SubscriptionStoreData} store
 * @returns {import('./_subscriptionStore.d.ts').WebhookLogEntry[]}
 */
export function listWebhookLogs(store) {
  return Array.isArray(store?.webhookLogs) ? store.webhookLogs : [];
}

export function findSubscriptionByTelegramId(store, telegramId) {
  const normTg = normalizeTelegramId(telegramId);
  if (!normTg) return null;
  return (store.records || []).find((r) => normalizeTelegramId(r.telegramId) === normTg) ?? null;
}

/**
 * @param {import('./_subscriptionStore.d.ts').SubscriptionStoreData} store
 * @param {Record<string, any>} rawPayload
 * @param {Date} [now]
 * @returns {{ store: import('./_subscriptionStore.d.ts').SubscriptionStoreData; record: import('./_subscriptionStore.d.ts').SubscriptionRecord; duplicate: boolean }}
 */
export function applyGetCourseEvent(store, rawPayload, now = new Date()) {
  const nextStore = {
    records: Array.isArray(store?.records) ? [...store.records] : [],
    unmatchedPayments: Array.isArray(store?.unmatchedPayments) ? [...store.unmatchedPayments] : [],
    webhookLogs: Array.isArray(store?.webhookLogs) ? [...store.webhookLogs] : [],
  };

  const eventType = normalizeGetCourseEventType(rawPayload?.event);
  const telegramId = normalizeTelegramId(
    rawPayload?.telegram_id ?? rawPayload?.telegramId ?? rawPayload?.tg_id ?? rawPayload?.telegram
  );
  const cleanGcUserId = cleanGcString(
    rawPayload?.gc_user_id ?? rawPayload?.user_id ?? rawPayload?.uid
  );
  const email = normalizeEmail(rawPayload?.email ?? rawPayload?.user_email);
  const phone = cleanGcString(rawPayload?.phone);
  const name = cleanGcString(rawPayload?.name);
  const orderId = cleanGcString(
    rawPayload?.order_id ?? rawPayload?.deal_id ?? rawPayload?.deal_number ?? rawPayload?.number
  );

  const rawEventId = rawPayload?.event_id ?? rawPayload?.eventId;
  const cleanEventId = cleanGcString(rawEventId);
  const isAutoRenewToggleEvent =
    eventType === 'autorenew_disabled' || eventType === 'autorenew_enabled';
  const eventKey = cleanEventId
    ? cleanEventId
    : orderId && !isAutoRenewToggleEvent
      ? `${eventType}:${orderId}`
      : '';

  // Ищем существующую запись по telegramId -> gcUserId -> email -> orderId
  // При нескольких совпадениях предпочитаем запись, у которой уже есть валидный telegramId
  const matchScores = nextStore.records
    .map((r, idx) => {
      const rTg = normalizeTelegramId(r.telegramId);
      let score = 0;
      if (telegramId && rTg === telegramId) score = Math.max(score, 100);
      if (cleanGcUserId && cleanGcString(r.gcUserId) === cleanGcUserId) score = Math.max(score, 80);
      if (email && normalizeEmail(r.email) === email) score = Math.max(score, 60);
      if (orderId && cleanGcString(r.orderId) === orderId) score = Math.max(score, 50);
      if (score > 0 && rTg) score += 10;
      return { idx, score };
    })
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score);

  let existingIndex = matchScores.length > 0 ? matchScores[0].idx : -1;
  const inheritedTelegramId =
    matchScores
      .map((m) => normalizeTelegramId(nextStore.records[m.idx]?.telegramId))
      .find(Boolean) || '';

  const existing = existingIndex >= 0 ? nextStore.records[existingIndex] : null;
  const existingKeys = Array.isArray(existing?.processedEventKeys)
    ? existing.processedEventKeys
    : [];

  // Идемпотентность: повторный вебхук с тем же event_id или event:order_id не продлевает срок дважды
  if (existing && eventKey && existingKeys.includes(eventKey)) {
    return { store: nextStore, record: existing, duplicate: true };
  }

  const nowIso = now.toISOString();
  const cohort = computeCohortAccess(now);

  let status = existing?.status ?? 'none';
  let paidPeriodStartIso = existing?.paidPeriodStartIso;
  let paidUntilIso = existing?.paidUntilIso;
  let accessUntilIso = existing?.accessUntilIso;
  let nextBillingIso = existing?.nextBillingIso;
  let graceUntilIso = existing?.graceUntilIso;
  let autoRenewStatus = existing?.autoRenewStatus ?? 'unknown';
  let lastPaymentFailedAtIso = existing?.lastPaymentFailedAtIso;

  const parsedAutoRenew = parseBooleanLike(rawPayload?.auto_renew ?? rawPayload?.autoRenew);
  if (parsedAutoRenew !== undefined) {
    autoRenewStatus = parsedAutoRenew ? 'enabled' : 'disabled';
  }

  if (eventType === 'subscribed' || eventType === 'renewed') {
    status = 'active';
    const rawPaidUntil = rawPayload?.paid_until ?? rawPayload?.paidUntil;
    const explicitPaidUntil =
      rawPaidUntil !== undefined && rawPaidUntil !== null && String(rawPaidUntil).trim() !== ''
        ? parseDateToIso(rawPaidUntil)
        : undefined;

    if (explicitPaidUntil) {
      paidUntilIso = explicitPaidUntil;
      accessUntilIso = parseDateToIso(rawPayload?.access_until ?? rawPayload?.accessUntil) ?? explicitPaidUntil;
      nextBillingIso = parseDateToIso(rawPayload?.next_billing_at ?? rawPayload?.nextBillingIso) ?? explicitPaidUntil;
    } else {
      const lessonsStartDate = (process.env.CLUB_LESSONS_START_DATE || '2027-01-11').trim();
      const lessonsStartMs = Date.parse(`${lessonsStartDate}T00:00:00+03:00`);
      const isInitialPrelaunch = Number.isFinite(lessonsStartMs) && now.getTime() < lessonsStartMs;

      if (isInitialPrelaunch) {
        // Оплата до старта: оплаченный месяц 11 января — 11 февраля, подарочный доступ и следующее списание — 1 марта
        paidPeriodStartIso = cohort.paidPeriodStartIso;
        paidUntilIso = addOneMonthIso(lessonsStartMs);
        accessUntilIso =
          parseDateToIso(rawPayload?.access_until ?? rawPayload?.accessUntil) ??
          cohort.accessUntilIso;
        nextBillingIso =
          parseDateToIso(rawPayload?.next_billing_at ?? rawPayload?.nextBillingIso) ??
          cohort.nextBillingIso;
      } else {
        const baseMs =
          existing?.paidUntilIso && Date.parse(existing.paidUntilIso) > now.getTime()
            ? Date.parse(existing.paidUntilIso)
            : now.getTime();
        paidPeriodStartIso = paidPeriodStartIso ?? new Date(baseMs).toISOString();
        paidUntilIso = addOneMonthIso(baseMs);
        accessUntilIso =
          parseDateToIso(rawPayload?.access_until ?? rawPayload?.accessUntil) ?? paidUntilIso;
        nextBillingIso =
          parseDateToIso(rawPayload?.next_billing_at ?? rawPayload?.nextBillingIso) ?? paidUntilIso;
      }
    }

    if (parsedAutoRenew === undefined && autoRenewStatus === 'unknown') {
      autoRenewStatus = 'enabled';
    }
    graceUntilIso = undefined;
  } else if (eventType === 'autorenew_disabled') {
    // Отмена автопродления НЕ забирает уже оплаченный/выданный доступ (PAY-04)
    autoRenewStatus = 'disabled';
  } else if (eventType === 'autorenew_enabled') {
    // Повторное включение автопродления
    autoRenewStatus = 'enabled';
  } else if (eventType === 'payment_failed') {
    // Неудачный платёж НИКОГДА не продлевает оплаченный срок или фактический доступ
    status = 'past_due';
    lastPaymentFailedAtIso = nowIso;
    graceUntilIso =
      parseDateToIso(rawPayload?.grace_until ?? rawPayload?.graceUntil, 3, now.getTime()) ??
      new Date(now.getTime() + 3 * 86_400_000).toISOString();
  } else if (eventType === 'expired') {
    status = 'expired';
    if (rawPayload?.paid_until || rawPayload?.paidUntil) {
      paidUntilIso = parseDateToIso(rawPayload?.paid_until ?? rawPayload?.paidUntil);
    }
    graceUntilIso = undefined;
  }

  const nextKeys = eventKey ? [...existingKeys, eventKey].slice(-100) : existingKeys;

  const resolvedTelegramId =
    normalizeTelegramId(existing?.telegramId) || telegramId || inheritedTelegramId || undefined;

  const record = {
    id:
      existing?.id ||
      (cleanGcUserId ? `gc_${cleanGcUserId}` : resolvedTelegramId || `sub_${Date.now()}`),
    telegramId: resolvedTelegramId,
    gcUserId: cleanGcUserId || existing?.gcUserId || undefined,
    email: email || existing?.email || undefined,
    phone: phone || existing?.phone || undefined,
    name: name || existing?.name || undefined,
    orderId: orderId || existing?.orderId || undefined,
    status,
    paidPeriodStartIso,
    paidUntilIso,
    accessUntilIso,
    nextBillingIso,
    autoRenewStatus,
    graceUntilIso,
    lastPaymentFailedAtIso,
    manualAccessOverride: existing?.manualAccessOverride ?? null,
    processedEventKeys: nextKeys,
    lastEvent: eventType,
    updatedAtIso: nowIso,
  };

  if (existingIndex >= 0) {
    nextStore.records[existingIndex] = record;
  } else {
    nextStore.records.unshift(record);
  }

  // Фиксируем несопоставленный платёж, чтобы администратор видел его в панели (DATA-04)
  if (!record.telegramId && (eventType === 'subscribed' || eventType === 'renewed')) {
    const unmatchedEntry = {
      id: `unm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      eventKey: eventKey || undefined,
      eventType,
      gcUserId: record.gcUserId,
      email: record.email,
      name: record.name,
      orderId: record.orderId,
      receivedAtIso: nowIso,
      resolved: false,
    };
    const alreadyLogged = eventKey
      ? nextStore.unmatchedPayments.some((p) => p.eventKey === eventKey)
      : false;
    if (!alreadyLogged) {
      nextStore.unmatchedPayments.unshift(unmatchedEntry);
    }
  }

  return { store: nextStore, record, duplicate: false };
}

/**
 * Ручная выдача, продление или отзыв доступа администратором (ADM-02).
 * Не означает факт оплаты и не отменяет автосписание в GetCourse.
 *
 * @param {import('./_subscriptionStore.d.ts').SubscriptionStoreData} store
 * @param {{ telegramId: string; mode: 'grant' | 'revoke'; untilIso?: string | null; actorId: string; note?: string }} params
 * @param {Date} [now]
 * @returns {{ store: import('./_subscriptionStore.d.ts').SubscriptionStoreData; record: import('./_subscriptionStore.d.ts').SubscriptionRecord }}
 */
export function applyManualAccessOverride(store, { telegramId, mode, untilIso = null, actorId, note = '' }, now = new Date()) {
  const normTg = normalizeTelegramId(telegramId);
  if (!normTg) {
    throw new Error('Не указан telegramId участницы.');
  }

  const nextStore = {
    records: Array.isArray(store?.records) ? [...store.records] : [],
    unmatchedPayments: Array.isArray(store?.unmatchedPayments) ? [...store.unmatchedPayments] : [],
    webhookLogs: Array.isArray(store?.webhookLogs) ? [...store.webhookLogs] : [],
  };

  const existingIndex = nextStore.records.findIndex(
    (r) => normalizeTelegramId(r.telegramId) === normTg
  );
  const existing = existingIndex >= 0 ? nextStore.records[existingIndex] : null;
  const nowIso = now.toISOString();

  const parsedUntil =
    mode === 'grant' && untilIso ? parseDateToIso(untilIso) ?? untilIso : null;

  const override = {
    mode,
    untilIso: mode === 'grant' ? parsedUntil : null,
    updatedBy: actorId,
    updatedAtIso: nowIso,
    note: note.trim() || undefined,
  };

  const record = {
    id: existing?.id || normTg,
    telegramId: normTg,
    gcUserId: existing?.gcUserId,
    email: existing?.email,
    phone: existing?.phone,
    name: existing?.name,
    orderId: existing?.orderId,
    status: existing?.status ?? (mode === 'grant' ? 'active' : 'expired'),
    paidPeriodStartIso: existing?.paidPeriodStartIso,
    paidUntilIso: existing?.paidUntilIso,
    accessUntilIso: mode === 'grant' && parsedUntil ? parsedUntil : existing?.accessUntilIso,
    nextBillingIso: existing?.nextBillingIso,
    autoRenewStatus: existing?.autoRenewStatus ?? 'unknown',
    graceUntilIso: existing?.graceUntilIso,
    lastPaymentFailedAtIso: existing?.lastPaymentFailedAtIso,
    manualAccessOverride: override,
    processedEventKeys: existing?.processedEventKeys ?? [],
    lastEvent: mode === 'grant' ? 'manual_access_granted' : 'manual_access_revoked',
    updatedAtIso: nowIso,
  };

  if (existingIndex >= 0) {
    nextStore.records[existingIndex] = record;
  } else {
    nextStore.records.unshift(record);
  }

  return { store: nextStore, record };
}

/**
 * @param {import('./_subscriptionStore.d.ts').SubscriptionStoreData} store
 * @returns {import('./_subscriptionStore.d.ts').UnmatchedPaymentRecord[]}
 */
export function listUnmatchedPayments(store) {
  return Array.isArray(store?.unmatchedPayments) ? store.unmatchedPayments : [];
}

/**
 * @param {import('./_subscriptionStore.d.ts').SubscriptionStoreData} store
 * @param {{ telegramId: string; email?: string; claimCode?: string }} params
 * @param {Date} [now]
 */
export function claimRecordForTelegram(store, { telegramId, email = '', claimCode = '' }, now = new Date()) {
  const normTg = normalizeTelegramId(telegramId);
  if (!normTg) {
    return { claimed: false, reason: 'missing_telegram_id', store, record: null };
  }

  const nextStore = {
    records: Array.isArray(store?.records) ? [...store.records] : [],
    unmatchedPayments: Array.isArray(store?.unmatchedPayments) ? [...store.unmatchedPayments] : [],
    webhookLogs: Array.isArray(store?.webhookLogs) ? [...store.webhookLogs] : [],
  };

  const normEmail = normalizeEmail(email);
  const cleanCode = cleanGcString(claimCode);
  const strippedGcId = cleanCode.startsWith('gc_') ? cleanCode.slice(3) : cleanCode;

  const matches = nextStore.records
    .map((r, idx) => {
      const matched =
        (normEmail && normalizeEmail(r.email) === normEmail) ||
        (cleanCode &&
          ((r.gcUserId && (String(r.gcUserId) === cleanCode || String(r.gcUserId) === strippedGcId)) ||
            (r.orderId && String(r.orderId) === cleanCode) ||
            r.id === cleanCode));
      if (!matched) return null;
      const eff = resolveEffectiveStatus(r, now);
      const priority =
        eff === 'active' || eff === 'past_due'
          ? 3
          : eff === 'expired' || eff === 'pending_renewal'
            ? 2
            : 1;
      return { idx, priority, updatedAt: Date.parse(r.updatedAtIso || '') || 0 };
    })
    .filter(Boolean)
    .sort((a, b) => b.priority - a.priority || b.updatedAt - a.updatedAt);

  if (matches.length === 0) {
    return { claimed: false, reason: 'not_found', store: nextStore, record: null };
  }

  const targetIndex = matches[0].idx;
  const candidate = nextStore.records[targetIndex];
  if (candidate.status === 'none' && !candidate.manualAccessOverride) {
    return { claimed: false, reason: 'not_paid', store: nextStore, record: null };
  }

  const candidateTg = normalizeTelegramId(candidate.telegramId);
  if (candidateTg && candidateTg !== normTg) {
    return { claimed: false, reason: 'already_bound_to_other_user', store: nextStore, record: null };
  }

  // Удаляем возможную пустую заглушку с тем же telegramId
  const filtered = nextStore.records.filter(
    (r, idx) => idx === targetIndex || normalizeTelegramId(r.telegramId) !== normTg
  );
  const updatedRecord = {
    ...candidate,
    telegramId: normTg,
    updatedAtIso: now.toISOString(),
  };
  const updatedIdx = filtered.findIndex((r) => r.id === candidate.id);
  if (updatedIdx >= 0) {
    filtered[updatedIdx] = updatedRecord;
  }

  return {
    claimed: true,
    store: {
      records: filtered,
      unmatchedPayments: nextStore.unmatchedPayments.map((p) =>
        p.email && normalizeEmail(p.email) === normalizeEmail(updatedRecord.email)
          ? { ...p, resolved: true, resolvedTelegramId: normTg }
          : p
      ),
      webhookLogs: nextStore.webhookLogs,
    },
    record: updatedRecord,
  };
}

/**
 * Регистрирует предварительно созданный через GetCourse Import API заказ,
 * не понижая уже активный статус подписки, чтобы вебхук об оплате сразу связался с telegramId.
 *
 * @param {import('./_subscriptionStore.d.ts').SubscriptionStoreData} store
 * @param {{ telegramId?: string; email?: string; gcUserId?: string; orderId?: string; name?: string }} params
 * @param {Date} [now]
 * @returns {{ store: import('./_subscriptionStore.d.ts').SubscriptionStoreData; record: import('./_subscriptionStore.d.ts').SubscriptionRecord }}
 */
export function registerPendingCheckout(
  store,
  { telegramId = '', email = '', gcUserId = '', orderId = '', name = '' },
  now = new Date()
) {
  const nextStore = {
    records: Array.isArray(store?.records) ? [...store.records] : [],
    unmatchedPayments: Array.isArray(store?.unmatchedPayments) ? [...store.unmatchedPayments] : [],
    webhookLogs: Array.isArray(store?.webhookLogs) ? [...store.webhookLogs] : [],
  };

  const normTg = normalizeTelegramId(telegramId);
  const normEmail = normalizeEmail(email);
  const cleanGcUserId = cleanGcString(gcUserId);
  const cleanOrderId = cleanGcString(orderId);
  const cleanName = cleanGcString(name);

  const existingIndex = nextStore.records.findIndex((r) => {
    if (normTg && normalizeTelegramId(r.telegramId) === normTg) return true;
    if (cleanGcUserId && r.gcUserId && String(r.gcUserId) === cleanGcUserId) return true;
    if (normEmail && r.email && normalizeEmail(r.email) === normEmail) return true;
    return false;
  });

  const existing = existingIndex >= 0 ? nextStore.records[existingIndex] : null;
  const keepExistingStatus =
    existing?.status === 'active' || existing?.status === 'past_due';

  const record = {
    id:
      existing?.id ||
      (cleanGcUserId ? `gc_${cleanGcUserId}` : normTg || `pending_${Date.now()}`),
    telegramId: normalizeTelegramId(existing?.telegramId) || normTg || undefined,
    gcUserId: cleanGcUserId || existing?.gcUserId || undefined,
    email: normEmail || existing?.email || undefined,
    phone: existing?.phone || undefined,
    name: cleanName || existing?.name || undefined,
    orderId: cleanOrderId || existing?.orderId || undefined,
    status: existing?.status ?? 'none',
    paidUntilIso: existing?.paidUntilIso,
    graceUntilIso: existing?.graceUntilIso,
    lastEvent: keepExistingStatus ? existing?.lastEvent || 'checkout_created' : 'checkout_created',
    updatedAtIso: now.toISOString(),
  };

  if (existingIndex >= 0) {
    nextStore.records[existingIndex] = record;
  } else {
    nextStore.records.unshift(record);
  }

  return { store: nextStore, record };
}

// ==================== STORAGE ADAPTERS (Supabase -> Upstash Redis -> Local JSON) ====================

function hasSupabaseConfig() {
  return Boolean(process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SERVICE_ROLE_KEY?.trim());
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

function rowToRecord(row) {
  return {
    id: row.id,
    telegramId: row.telegram_id ?? undefined,
    gcUserId: row.gc_user_id ?? undefined,
    email: row.email ?? undefined,
    phone: row.phone ?? undefined,
    name: row.name ?? undefined,
    orderId: row.order_id ?? undefined,
    status: row.status ?? 'none',
    paidPeriodStartIso: row.paid_period_start_iso ?? undefined,
    paidUntilIso: row.paid_until_iso ?? undefined,
    accessUntilIso: row.access_until_iso ?? undefined,
    nextBillingIso: row.next_billing_iso ?? undefined,
    autoRenewStatus: row.auto_renew_status ?? 'unknown',
    graceUntilIso: row.grace_until_iso ?? undefined,
    lastPaymentFailedAtIso: row.last_payment_failed_at_iso ?? undefined,
    manualAccessOverride: row.manual_access_override ?? null,
    processedEventKeys: Array.isArray(row.processed_event_keys) ? row.processed_event_keys : [],
    lastEvent: row.last_event ?? undefined,
    updatedAtIso: row.updated_at_iso ?? new Date().toISOString(),
  };
}

function recordToRow(rec) {
  return {
    id: rec.id,
    telegram_id: rec.telegramId ?? null,
    gc_user_id: rec.gcUserId ?? null,
    email: rec.email ?? null,
    phone: rec.phone ?? null,
    name: rec.name ?? null,
    order_id: rec.orderId ?? null,
    status: rec.status,
    paid_period_start_iso: rec.paidPeriodStartIso ?? null,
    paid_until_iso: rec.paidUntilIso ?? null,
    access_until_iso: rec.accessUntilIso ?? null,
    next_billing_iso: rec.nextBillingIso ?? null,
    auto_renew_status: rec.autoRenewStatus ?? 'unknown',
    grace_until_iso: rec.graceUntilIso ?? null,
    last_payment_failed_at_iso: rec.lastPaymentFailedAtIso ?? null,
    manual_access_override: rec.manualAccessOverride ?? null,
    processed_event_keys: Array.isArray(rec.processedEventKeys) ? rec.processedEventKeys : [],
    last_event: rec.lastEvent ?? null,
    updated_at_iso: rec.updatedAtIso,
  };
}

function sanitizeLoadedStore(parsed) {
  const rawRecords = Array.isArray(parsed?.records) ? parsed.records : [];
  const records = rawRecords.map((r) => {
    if (!r || typeof r !== 'object') return r;
    const cleanTg = normalizeTelegramId(r.telegramId);
    if (r.telegramId && !cleanTg) {
      return { ...r, telegramId: undefined };
    }
    return cleanTg ? { ...r, telegramId: cleanTg } : r;
  });
  return {
    records,
    unmatchedPayments: Array.isArray(parsed?.unmatchedPayments) ? parsed.unmatchedPayments : [],
    webhookLogs: Array.isArray(parsed?.webhookLogs) ? parsed.webhookLogs : [],
  };
}

export async function loadSubscriptionStore() {
  if (hasPostgresConfig()) {
    const parsed = await loadPgJson('subscriptions');
    if (!parsed) return createEmptyStore();
    return sanitizeLoadedStore(parsed);
  }

  if (hasSupabaseConfig()) {
    const base = process.env.SUPABASE_URL.trim().replace(/\/$/, '');
    const res = await fetch(`${base}/rest/v1/club_subscriptions?select=*`, {
      headers: supabaseHeaders(),
    });
    if (!res.ok) {
      throw new Error(`Supabase load failed: ${res.status}`);
    }
    const rows = await res.json();
    return sanitizeLoadedStore({
      records: Array.isArray(rows) ? rows.map(rowToRecord) : [],
      unmatchedPayments: [],
      webhookLogs: [],
    });
  }

  if (hasUpstashConfig()) {
    const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
    const res = await fetch(`${base}/get/hhc:subscriptions:v1`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) {
      throw new Error(`Upstash load failed: ${res.status}`);
    }
    const body = await res.json();
    if (!body?.result) return createEmptyStore();
    try {
      const parsed = JSON.parse(body.result);
      return sanitizeLoadedStore(parsed);
    } catch {
      return createEmptyStore();
    }
  }

  try {
    const raw = await fs.readFile(resolveDataFilePath(SUBSCRIPTIONS_FILENAME), 'utf8');
    const parsed = JSON.parse(raw);
    return sanitizeLoadedStore(parsed);
  } catch {
    return createEmptyStore();
  }
}

export async function saveSubscriptionStore(store, changedRecord) {
  if (hasPostgresConfig()) {
    await savePgJson('subscriptions', store);
    return;
  }

  if (hasSupabaseConfig()) {
    const base = process.env.SUPABASE_URL.trim().replace(/\/$/, '');
    const payload = changedRecord
      ? [recordToRow(changedRecord)]
      : (store.records || []).map(recordToRow);
    if (payload.length === 0) return;
    const res = await fetch(`${base}/rest/v1/club_subscriptions?on_conflict=id`, {
      method: 'POST',
      headers: {
        ...supabaseHeaders(),
        Prefer: 'resolution=merge-duplicates,return=minimal',
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      throw new Error(`Supabase save failed: ${res.status}`);
    }
    return;
  }

  if (hasUpstashConfig()) {
    const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
    const res = await fetch(`${base}/set/hhc:subscriptions:v1`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(store)),
    });
    if (!res.ok) {
      throw new Error(`Upstash save failed: ${res.status}`);
    }
    return;
  }

  await writeJsonAtomic(resolveDataFilePath(SUBSCRIPTIONS_FILENAME), store);
}
