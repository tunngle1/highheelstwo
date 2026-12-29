import fs from 'node:fs/promises';
import { resolveDataFilePath, writeJsonAtomic } from './_atomicFile.mjs';
import { hasPostgresConfig, loadPgJson, savePgJson } from './_pgStore.mjs';

const NOTIFICATIONS_FILENAME = 'notifications.json';

/** @returns {import('./_notifications.d.ts').NotificationStoreData} */
export function createEmptyNotificationStore() {
  return { events: [] };
}

/**
 * Генерирует безопасный текст для 10 событий уведомлений Telegram-бота (§ 1.6 NOT-01–05 + биллинг).
 * Формат «В своём ритме» (ONB-16) НЕ отключает эти уведомления.
 *
 * @param {import('./_notifications.d.ts').NotificationEventType} eventType
 * @param {import('./_notifications.d.ts').NotificationContext} [context]
 * @returns {string}
 */
export function buildNotificationText(eventType, context = {}) {
  const now = context.now ?? new Date();
  const learningStartDate = context.learningStartDate || process.env.CLUB_LESSONS_START_DATE || '2027-01-11';
  const learningStartMs = Date.parse(`${learningStartDate}T00:00:00+03:00`);
  const isBeforeLearningStart = Number.isFinite(learningStartMs) && now.getTime() < learningStartMs;

  switch (eventType) {
    case 'payment_confirmed':
      return `Оплата подтверждена! Доступ в High Heels Club открыт${context.accessUntilLabel ? ` до ${context.accessUntilLabel}` : ''}.`;
    case 'renewal_confirmed':
      return `Подписка успешно продлена${context.accessUntilLabel ? ` до ${context.accessUntilLabel}` : ''}.`;
    case 'early_access_opened':
      return 'Открыт ранний доступ: можно пройти онбординг, увидеть предварительный маршрут и загрузить видео Точки А.';
    case 'point_a_uploaded_member':
      return 'Твоё видео Точки А получено и отправлено куратору на проверку. Мы уведомим тебя, когда маршрут будет подтверждён.';
    case 'point_a_uploaded_curator':
      return `Участница ${context.memberName || ''} загрузила видео Точки А — проверь его в кабинете куратора.`.trim();
    case 'curator_new_video': {
      const parts = [
        `🎬 Новое видео на проверку (${context.videoLabel || 'Видео'})`,
        context.memberName ? `Участница: ${context.memberName}` : '',
        context.videoTitle ? `Файл: ${context.videoTitle}` : '',
        context.videoLink ? `Kinescope: ${context.videoLink}` : '',
        'Открой кабинет куратора в мини-приложении, чтобы посмотреть и оценить.',
      ].filter(Boolean);
      return parts.join('\n');
    }
    case 'video_reupload_requested': {
      const label = context.videoLabel || 'Точки А';
      const reasonLine = context.reason ? `\nКомментарий куратора: ${context.reason}` : '';
      return `Куратор попросила загрузить видео ${label} повторно.${reasonLine}\nОткрой мини-приложение — кнопка загрузки снова доступна.`;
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
    case 'route_confirmed':
      if (isBeforeLearningStart) {
        return 'Куратор проверил Точку А и подтвердил твой персональный маршрут! Основные уроки откроются 11 января — мы дополнительно напишем в день старта.';
      }
      return 'Куратор проверил Точку А и подтвердил твой персональный маршрут! Уроки первой недели уже доступны в приложении.';
    case 'learning_opened':
      return 'Стартуем! Сегодня, 11 января, открыты уроки первой недели по твоему подтверждённому маршруту.';
    case 'point_b_published':
      return 'Куратор оценил твою Точку Б и опубликовал итоговый разбор месяца. Загляни в профиль, чтобы увидеть динамику навыков.';
    case 'upcoming_autocharge':
      return `Напоминание: ${context.nextBillingLabel || 'скоро'} запланировано автоматическое продление подписки клуба.`;
    case 'access_expiring_soon':
      return `Срок твоего доступа в клуб заканчивается${context.accessUntilLabel ? ` ${context.accessUntilLabel}` : ' скоро'}.`;
    case 'autocharge_failed':
      return 'Не удалось провести автоматическое продление подписки. Проверь карту в личном кабинете GetCourse, чтобы сохранить доступ.';
    case 'access_ended':
      return 'Срок доступа в High Heels Club завершился. Вернуться в клуб можно после оформления или продления подписки.';
    default:
      return 'Обновление в High Heels Club.';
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
    const miniAppUrl = process.env.CLUB_MINIAPP_URL?.trim() || 'https://t.me/Hight_heels_club_app/club';
    const payload = {
      chat_id: rawChatId,
      text,
      disable_web_page_preview: true,
      ...(miniAppUrl
        ? {
            reply_markup: {
              inline_keyboard: [[{ text: 'Открыть High Heels Club', url: miniAppUrl }]],
            },
          }
        : {}),
    };
    const res = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    entry.status = res.ok ? 'sent' : 'failed';
    await saveNotificationStore(nextStore, entry);
    return { sent: res.ok, deduplicated: false, entry };
  } catch {
    entry.status = 'failed';
    await saveNotificationStore(nextStore, entry);
    return { sent: false, deduplicated: false, skippedReason: 'network_error', entry };
  }
}

export async function listNotificationLog() {
  const store = await loadNotificationStore();
  return store.events;
}
