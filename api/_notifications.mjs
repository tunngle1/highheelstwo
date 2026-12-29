import fs from 'node:fs/promises';
import { resolveDataFilePath, writeJsonAtomic } from './_atomicFile.mjs';
import { hasPostgresConfig, loadPgJson, savePgJson } from './_pgStore.mjs';
import { syncMemberChannelAccess } from './_telegramChannel.mjs';

const NOTIFICATIONS_FILENAME = 'notifications.json';

/** @returns {import('./_notifications.d.ts').NotificationStoreData} */
export function createEmptyNotificationStore() {
  return { events: [] };
}

const DEFAULT_MINIAPP_URL = 'https://t.me/high_heels_club_app/club';
const DEFAULT_SUPPORT_URL = 'https://t.me/kkulakova_bot';
const DEFAULT_CLUB_CHANNEL_URL = 'https://t.me/+TysMDnO3WbozOGMy';
const DEFAULT_MANAGE_SUB_URL = 'https://kkulakovaa.online/user/my/profile';

async function fetchTelegramWithRetry(url, init, maxAttempts = 3) {
  let lastErr;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const res = await fetch(url, init);
      if (res.status >= 500 && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt === 1 ? 300 : 800));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, attempt === 1 ? 300 : 800));
      }
    }
  }
  throw lastErr;
}

/**
 * Прямая отправка произвольного сообщения в Telegram-бот (для рассылок админа / владельца / тех. спеца).
 */
export async function sendDirectTelegramMessage({
  telegramId,
  text,
  includeOpenClubButton = true,
  miniAppUrl = '',
}) {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const rawChatId = String(telegramId || '').replace(/^tg_/i, '').trim();
  if (!botToken) {
    return { ok: false, skippedReason: 'missing_bot_token', error: 'TELEGRAM_BOT_TOKEN не задан на сервере.' };
  }
  if (!/^\d{5,}$/.test(rawChatId)) {
    return { ok: false, skippedReason: 'non_numeric_telegram_id', error: 'Некорректный Telegram ID.' };
  }
  const cleanText = String(text || '').trim();
  if (!cleanText) {
    return { ok: false, error: 'Пустой текст сообщения.' };
  }
  const resolvedAppUrl = normalizeHttpsUrl(
    miniAppUrl || process.env.CLUB_MINIAPP_URL,
    DEFAULT_MINIAPP_URL
  );
  const payload = {
    chat_id: rawChatId,
    text: cleanText,
    disable_web_page_preview: true,
    ...(includeOpenClubButton
      ? {
          reply_markup: {
            inline_keyboard: [[{ text: 'Открыть клуб 💋', url: resolvedAppUrl }]],
          },
        }
      : {}),
  };
  try {
    const res = await fetchTelegramWithRetry(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const description =
        typeof errBody?.description === 'string' && errBody.description.trim()
          ? errBody.description.trim()
          : `HTTP ${res.status}`;
      return { ok: false, error: description };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'network_error',
    };
  }
}

/**
 * Генерирует официальный текст уведомлений Telegram-бота (сообщения 1–9 + служебные).
 * Формат «В своём ритме» (ONB-16) НЕ отключает эти уведомления.
 *
 * @param {import('./_notifications.d.ts').NotificationEventType} eventType
 * @param {import('./_notifications.d.ts').NotificationContext} [context]
 * @returns {string}
 */
export function buildNotificationText(eventType, context = {}) {
  const cleanName = String(context.memberName || '').trim();
  const now = context.now ?? new Date();
  const learningStartDate = context.learningStartDate || process.env.CLUB_LESSONS_START_DATE || '2027-01-11';
  const learningStartMs = Date.parse(`${learningStartDate}T00:00:00+03:00`);
  const isBeforeLearningStart = Number.isFinite(learningStartMs) && now.getTime() < learningStartMs;

  switch (eventType) {
    case 'welcome':
      return [
        cleanName ? `Приветик, ${cleanName}! 🩷` : 'Приветик! 🩷',
        '',
        'Давно хотела создать пространство, в котором мы сможем регулярно заниматься вместе, где бы мы ни находились.',
        'И вот он — HIGH HEELS CLUB 👠',
        '',
        'Здесь у каждой хилщицы свой маршрут тренировок, который мы выстраиваем относительно её уровня, сильных и слабых сторон и, главное, того, к чему она сама хочет прийти в танце.',
        '',
        'Каждый месяц тебя ждут 6 уроков по твоему персональному маршруту, работа с куратором, оценка твоего прогресса и, конечно, общение внутри нашего High Heels-комьюнити!',
        '',
        'Стоимость участия 2 990 ₽ в месяц.',
        'В приложении можешь подробнее познакомиться с клубом и присоединиться к нам 🫦',
      ].join('\n');
    case 'payment_confirmed':
      return [
        'Ура, ты в HIGH HEELS CLUB! ❤️‍🔥',
        '',
        'В приложении тебя ждёт всё необходимое для развития в танце, а в закрытом канале клуба будем делиться новостями, анонсами и всей важной информацией.',
      ].join('\n');
    case 'point_a_uploaded_member':
      return [
        'Первый этап пройден! 🩷',
        '',
        'Анкетка заполнена, видео точки А загружено - теперь дело за куратором.',
        'Как только куратор проверит твою диагностику и согласует персональный маршрут, мы пришлём тебе уведомление!',
      ].join('\n');
    case 'route_confirmed':
      return [
        'Ну что, начинаем тренить? 👠',
        '',
        'Куратор проверил твою диагностику, и твой персональный маршрут уже доступен в приложении!',
        isBeforeLearningStart
          ? 'Уроки первой недели откроются 11 января — заглядывай, знакомься с маршрутом и готовься к старту.'
          : 'Заглядывай, знакомься с уроками и приступай к тренировкам.',
      ].join('\n');
    case 'video_reupload_requested': {
      const customReason = String(context.reason || '').trim();
      const showReason =
        customReason &&
        customReason !== 'Пожалуйста, запиши и загрузи видео повторно.';
      return [
        'Чтобы куратор мог точнее оценить твои танцевальные навыки и подобрать уроки под твой уровень, нужно перезаписать видео точки А.',
        'Пожалуйста, ещё раз ознакомься с требованиями к видео в приложении и загрузи новую запись 🩷',
        ...(showReason ? ['', `Комментарий куратора: ${customReason}`] : []),
      ].join('\n');
    }
    case 'point_b_due':
      return [
        'Ну что, посмотрим, как изменился твой танец за этот месяц? 🥹',
        '',
        'Пришло время записать и загрузить видео точки Б, чтобы куратор мог оценить твой прогресс и дать обратную связь.',
      ].join('\n');
    case 'upcoming_autocharge':
      return [
        'Через 3 дня твоя подписка на HIGH HEELS CLUB будет автоматически продлена.',
        'Сумма: 2 990 ₽',
        '',
        'Посмотреть информацию о подписке или отключить автопродление можно в профиле.',
      ].join('\n');
    case 'autorenew_disabled': {
      const untilPart = context.accessUntilLabel ? ` до ${context.accessUntilLabel} включительно` : '';
      return [
        'Автопродление подписки отключено. Следующего автоматического списания не будет.',
        `Ты можешь продолжать заниматься и пользоваться всеми возможностями клуба${untilPart}.`,
      ].join('\n');
    }
    case 'renewal_confirmed':
      return [
        'Ещё месяц танцуем вместе! ❤️‍🔥',
        'Твоя подписка на HIGH HEELS CLUB успешно продлена.',
        'Продолжаем тренить и двигаться к твоим танцевальным целям!',
      ].join('\n');
    case 'access_ended':
      return [
        'Срок действия твоей подписки на HIGH HEELS CLUB закончился.',
        'Ты по-прежнему можешь заходить в приложение, но тренировки и другие материалы клуба пока недоступны.',
        'Если захочешь продолжить заниматься вместе с нами, возобновить подписку можно в приложении.',
        '',
        'Будем рады видеть тебя снова! 🩷',
      ].join('\n');
    case 'early_access_opened':
      return 'Открыт ранний доступ: можно пройти онбординг, увидеть предварительный маршрут и загрузить видео Точки А.';
    case 'point_a_uploaded_curator':
      return `Участница ${cleanName} загрузила видео Точки А — проверь его в кабинете куратора.`.trim();
    case 'curator_new_video': {
      const parts = [
        `🎬 Новое видео на проверку (${context.videoLabel || 'Видео'})`,
        cleanName ? `Участница: ${cleanName}` : '',
        context.videoTitle ? `Файл: ${context.videoTitle}` : '',
        context.videoLink ? `Kinescope: ${context.videoLink}` : '',
        'Открой кабинет куратора в мини-приложении, чтобы посмотреть и оценить.',
      ].filter(Boolean);
      return parts.join('\n');
    }
    case 'lesson_reviewed': {
      const label = context.videoTitle || context.videoLabel || 'твою работу';
      const decisionText =
        context.decision === 'approved'
          ? 'Куратор проверила и зачла'
          : 'Куратор оставила разбор и попросила доработать';
      const feedbackLine = context.reason ? `\nКомментарий: ${context.reason}` : '';
      return `${decisionText} ${label}.${feedbackLine}\nПодробности ждут тебя в мини-приложении.`;
    }
    case 'learning_opened':
      return 'Стартуем! Сегодня, 11 января, открыты уроки первой недели по твоему подтверждённому маршруту.';
    case 'point_b_published':
      return 'Куратор оценил твою Точку Б и опубликовал итоговый разбор месяца. Загляни в профиль, чтобы увидеть динамику навыков.';
    case 'access_expiring_soon':
      return `Срок твоего доступа в клуб заканчивается${context.accessUntilLabel ? ` ${context.accessUntilLabel}` : ' скоро'}.`;
    case 'autocharge_failed':
      return 'Не удалось провести автоматическое продление подписки. Проверь карту в личном кабинете GetCourse, чтобы сохранить доступ.';
    default:
      return 'Обновление в High Heels Club.';
  }
}

function normalizeHttpsUrl(raw, fallback) {
  const s = String(raw || '').trim();
  if (!s) return fallback;
  if (s.startsWith('https://') || s.startsWith('http://')) return s;
  if (s.startsWith('t.me/')) return `https://${s}`;
  if (s.startsWith('@')) return `https://t.me/${s.slice(1)}`;
  return fallback;
}

/**
 * Возвращает точные inline-кнопки Telegram для каждого типа уведомления (сообщения 1–9).
 *
 * @param {import('./_notifications.d.ts').NotificationEventType} eventType
 * @param {import('./_notifications.d.ts').NotificationContext} [context]
 * @returns {Array<Array<{ text: string; url: string }>>}
 */
export function buildNotificationButtons(eventType, context = {}) {
  const miniAppUrl = normalizeHttpsUrl(
    context.miniAppUrl || process.env.CLUB_MINIAPP_URL,
    DEFAULT_MINIAPP_URL
  );
  const supportUrl = normalizeHttpsUrl(
    context.supportUrl || process.env.CLUB_SUPPORT_URL,
    DEFAULT_SUPPORT_URL
  );
  const clubChannelUrl = normalizeHttpsUrl(
    context.clubChannelUrl || process.env.CLUB_CHANNEL_URL,
    DEFAULT_CLUB_CHANNEL_URL
  );
  const envManageUrl = process.env.GETCOURSE_MANAGE_SUBSCRIPTION_URL?.trim() || '';
  const manageUrl = normalizeHttpsUrl(
    context.manageSubscriptionUrl ||
      (envManageUrl && !envManageUrl.includes('/sales/control/userProduct/my')
        ? envManageUrl
        : ''),
    DEFAULT_MANAGE_SUB_URL
  );

  switch (eventType) {
    case 'welcome':
      return [
        [{ text: 'Заглянуть в клуб! 👠', url: miniAppUrl }],
        [{ text: 'Техподдержка 💬', url: supportUrl }],
      ];
    case 'payment_confirmed':
      return [
        [{ text: 'Открыть клуб 💋', url: miniAppUrl }],
        [{ text: 'Канал для участниц 💌', url: clubChannelUrl }],
      ];
    case 'point_a_uploaded_member':
      return [[{ text: 'Открыть приложение', url: miniAppUrl }]];
    case 'route_confirmed':
      return [[{ text: 'Начать тренить ❤️‍🔥', url: miniAppUrl }]];
    case 'video_reupload_requested':
      return [[{ text: 'Загрузить новое видео 🎥', url: miniAppUrl }]];
    case 'point_b_due':
      return [[{ text: 'Показать, как я выросла ⭐️', url: miniAppUrl }]];
    case 'upcoming_autocharge':
      return [[{ text: 'Управление подпиской', url: manageUrl }]];
    case 'autorenew_disabled':
      return [[{ text: 'Управление подпиской', url: manageUrl }]];
    case 'renewal_confirmed':
      return [[{ text: 'Открыть клуб 💋', url: miniAppUrl }]];
    case 'access_ended':
      return [[{ text: 'Вернуться в клуб 🩷', url: miniAppUrl }]];
    default:
      return [[{ text: 'Открыть High Heels Club', url: miniAppUrl }]];
  }
}

/**
 * Дедупликация отправки уведомления по eventKey (чистая функция).
 *
 * @param {import('./_notifications.d.ts').NotificationStoreData} store
 * @param {import('./_notifications.d.ts').DispatchNotificationParams} params
 * @param {Date} [now]
 */
export function recordNotificationEvent(store, params, now = new Date()) {
  const events = Array.isArray(store?.events) ? [...store.events] : [];
  const cleanKey = String(params.eventKey || '').trim();
  if (!cleanKey) {
    throw new Error('eventKey is required for notification deduplication');
  }

  const existing = events.find((e) => e.eventKey === cleanKey);
  if (existing) {
    return {
      store: { events },
      entry: existing,
      deduplicated: true,
    };
  }

  const entry = {
    id: `ntf_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    eventKey: cleanKey,
    eventType: params.eventType,
    telegramId: String(params.telegramId || ''),
    text: params.text || buildNotificationText(params.eventType, { now }),
    status: params.status || 'queued',
    createdAtIso: now.toISOString(),
  };

  events.unshift(entry);
  return {
    store: { events: events.slice(0, 1000) },
    entry,
    deduplicated: false,
  };
}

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

export async function loadNotificationStore() {
  if (hasPostgresConfig()) {
    const parsed = await loadPgJson('notifications');
    if (!parsed) return createEmptyNotificationStore();
    return {
      events: Array.isArray(parsed?.events) ? parsed.events : [],
    };
  }

  if (hasSupabaseConfig()) {
    const base = process.env.SUPABASE_URL.trim().replace(/\/$/, '');
    const res = await fetch(`${base}/rest/v1/notification_events?select=*&order=created_at_iso.desc&limit=500`, {
      headers: supabaseHeaders(),
    });
    if (res.ok) {
      const rows = await res.json();
      return {
        events: Array.isArray(rows)
          ? rows.map((r) => ({
              id: r.id,
              eventKey: r.event_key,
              eventType: r.event_type,
              telegramId: r.telegram_id,
              text: r.text,
              status: r.status,
              createdAtIso: r.created_at_iso,
            }))
          : [],
      };
    }
  }

  if (hasUpstashConfig()) {
    const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
    const res = await fetch(`${base}/get/hhc:notifications:v1`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      const body = await res.json();
      if (body?.result) {
        try {
          const parsed = JSON.parse(body.result);
          return { events: Array.isArray(parsed?.events) ? parsed.events : [] };
        } catch {
          return createEmptyNotificationStore();
        }
      }
    }
  }

  try {
    const raw = await fs.readFile(resolveDataFilePath(NOTIFICATIONS_FILENAME), 'utf8');
    const parsed = JSON.parse(raw);
    return { events: Array.isArray(parsed?.events) ? parsed.events : [] };
  } catch {
    return createEmptyNotificationStore();
  }
}

export async function saveNotificationStore(store, changedEntry) {
  if (hasPostgresConfig()) {
    await savePgJson('notifications', store);
    return;
  }

  if (hasSupabaseConfig() && changedEntry) {
    const base = process.env.SUPABASE_URL.trim().replace(/\/$/, '');
    const res = await fetch(`${base}/rest/v1/notification_events?on_conflict=event_key`, {
      method: 'POST',
      headers: {
        ...supabaseHeaders(),
        Prefer: 'resolution=ignore-duplicates,return=minimal',
      },
      body: JSON.stringify([
        {
          id: changedEntry.id,
          event_key: changedEntry.eventKey,
          event_type: changedEntry.eventType,
          telegram_id: changedEntry.telegramId,
          text: changedEntry.text,
          status: changedEntry.status,
          created_at_iso: changedEntry.createdAtIso,
        },
      ]),
    });
    if (res.ok) return;
  }

  if (hasUpstashConfig()) {
    const base = process.env.UPSTASH_REDIS_REST_URL.trim().replace(/\/$/, '');
    const token = process.env.UPSTASH_REDIS_REST_TOKEN.trim();
    await fetch(`${base}/set/hhc:notifications:v1`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(JSON.stringify(store)),
    });
    return;
  }

  await writeJsonAtomic(resolveDataFilePath(NOTIFICATIONS_FILENAME), store);
}

/**
 * Серверная отправка Telegram-уведомления с дедупликацией по eventKey.
 *
 * @param {import('./_notifications.d.ts').DispatchNotificationParams} params
 */
export async function dispatchNotification(params) {
  const store = await loadNotificationStore();
  const text = params.text || buildNotificationText(params.eventType, params.context);
  const { store: nextStore, entry, deduplicated } = recordNotificationEvent(store, {
    ...params,
    text,
    status: 'queued',
  });

  if (deduplicated) {
    return { sent: false, deduplicated: true, skippedReason: 'duplicate_event_key', entry };
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const rawChatId = String(params.telegramId || '').replace(/^tg_/, '').trim();
  const isNumericChatId = /^\d+$/.test(rawChatId);

  if (!botToken || !isNumericChatId) {
    entry.status = 'dry_log';
    await saveNotificationStore(nextStore, entry);
    return {
      sent: false,
      deduplicated: false,
      skippedReason: !botToken ? 'missing_bot_token' : 'non_numeric_telegram_id',
      entry,
    };
  }

  try {
    const inlineKeyboard = buildNotificationButtons(params.eventType, params.context);
    const payload = {
      chat_id: rawChatId,
      text,
      disable_web_page_preview: true,
      ...(inlineKeyboard.length > 0
        ? {
            reply_markup: {
              inline_keyboard: inlineKeyboard,
            },
          }
        : {}),
    };
    const res = await fetchTelegramWithRetry(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );
    if (!res.ok) {
      const errBody = await res.json().catch(() => ({}));
      const description =
        typeof errBody?.description === 'string' && errBody.description.trim()
          ? errBody.description.trim()
          : `HTTP ${res.status}`;
      entry.status = 'failed';
      entry.error = description;
      await saveNotificationStore(nextStore, entry);
      return { sent: false, deduplicated: false, error: description, entry };
    }
    entry.status = 'sent';
    await saveNotificationStore(nextStore, entry);
    return { sent: true, deduplicated: false, entry };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'network_error';
    entry.status = 'failed';
    entry.error = message;
    await saveNotificationStore(nextStore, entry);
    return { sent: false, deduplicated: false, skippedReason: 'network_error', error: message, entry };
  }
}

export async function listNotificationLog() {
  const store = await loadNotificationStore();
  return store.events;
}

/**
 * Проверяет и отправляет отложенные уведомления (с дедупликацией):
 * - #5 point_b_due (наступила 4-я неделя / CLUB_POINT_B_START_DATE)
 * - #6 upcoming_autocharge (за 3 дня до nextBillingIso при включённом автопродлении)
 * - #9 access_ended (подписка завершилась)
 *
 * @param {{
 *   subscriptions: Array<any>;
 *   members: Array<any>;
 *   adminStore?: any;
 *   resolveEffectiveStatus: (r: any, now?: Date) => string;
 *   now?: Date;
 * }} params
 */
export async function runScheduledNotifications({
  subscriptions = [],
  members = [],
  adminStore = null,
  resolveEffectiveStatus,
  now = new Date(),
}) {
  const nowMs = now.getTime();
  const pointBDateStr = (process.env.CLUB_POINT_B_START_DATE || '2027-02-01').trim();
  const pointBStartMs = Date.parse(`${pointBDateStr}T09:00:00+03:00`);
  const isPointBDueNow = Number.isFinite(pointBStartMs) && nowMs >= pointBStartMs;

  const summary = {
    pointBDueSent: 0,
    upcomingAutochargeSent: 0,
    accessEndedSent: 0,
    skippedDuplicates: 0,
  };

  for (const sub of subscriptions) {
    const tgId = String(sub?.telegramId || '').trim();
    if (!tgId) continue;
    const status = resolveEffectiveStatus(sub, now);

    // #6: За 3 дня до автосписания (окно 0..3.5 дней)
    if (
      status === 'active' &&
      sub.autoRenewStatus !== 'disabled' &&
      sub.nextBillingIso
    ) {
      const billingMs = Date.parse(sub.nextBillingIso);
      const daysUntil = (billingMs - nowMs) / 86_400_000;
      if (Number.isFinite(daysUntil) && daysUntil > 0 && daysUntil <= 3.5) {
        const res = await dispatchNotification({
          eventKey: `upcoming_autocharge:${tgId}:${String(sub.nextBillingIso).slice(0, 10)}`,
          eventType: 'upcoming_autocharge',
          telegramId: tgId,
        });
        if (res.sent) summary.upcomingAutochargeSent += 1;
        else if (res.deduplicated) summary.skippedDuplicates += 1;
      }
    }

    // #9: Подписка завершилась
    if (status === 'expired' && (sub.accessUntilIso || sub.paidUntilIso)) {
      const endIso = String(sub.accessUntilIso || sub.paidUntilIso);
      const endMs = Date.parse(endIso);
      if (Number.isFinite(endMs) && nowMs > endMs) {
        const res = await dispatchNotification({
          eventKey: `access_ended:${tgId}:${endIso.slice(0, 10)}`,
          eventType: 'access_ended',
          telegramId: tgId,
        });
        if (res.sent) {
          summary.accessEndedSent += 1;
          await syncMemberChannelAccess({
            action: 'revoke',
            telegramId: tgId,
            adminStore,
          }).catch(() => undefined);
        } else if (res.deduplicated) summary.skippedDuplicates += 1;
      }
    }

    // #5: Пора загрузить Точку Б
    if (isPointBDueNow && status === 'active') {
      const member = members.find(
        (m) => String(m?.telegramId || '').replace(/^tg_/i, '') === tgId.replace(/^tg_/i, '')
      );
      if (!member || member.pointBStatus === 'not_submitted') {
        const res = await dispatchNotification({
          eventKey: `point_b_due:${tgId}:${pointBDateStr}`,
          eventType: 'point_b_due',
          telegramId: tgId,
        });
        if (res.sent) summary.pointBDueSent += 1;
        else if (res.deduplicated) summary.skippedDuplicates += 1;
      }
    }
  }

  return summary;
}
