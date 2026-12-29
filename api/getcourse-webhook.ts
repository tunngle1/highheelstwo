import crypto from 'node:crypto';
import { loadAdminStore, saveAdminStore, upsertMemberProfile } from './_adminStore.mjs';
import { loadMetricsStore, saveMetricsStore } from './_metricsStore.mjs';
import { dispatchNotification } from './_notifications.mjs';
import { syncMemberChannelAccess } from './_telegramChannel.mjs';
import {
  appendWebhookLog,
  applyGetCourseEvent,
  formatRuDateLabel,
  loadSubscriptionStore,
  saveSubscriptionStore,
} from './_subscriptionStore.mjs';

interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  setHeader?: (name: string, value: string) => void;
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
}

function readSingle(val: unknown): string {
  if (Array.isArray(val)) return String(val[0] ?? '').trim();
  if (val === undefined || val === null) return '';
  return String(val).trim();
}

function parseBodyObject(rawBody: unknown): Record<string, unknown> {
  if (!rawBody) return {};
  if (typeof rawBody === 'object' && !Buffer.isBuffer(rawBody)) {
    return rawBody as Record<string, unknown>;
  }
  const str = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody);
  const trimmed = str.trim();
  if (!trimmed) return {};
  if (trimmed.startsWith('{')) {
    try {
      return JSON.parse(trimmed) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return Object.fromEntries(new URLSearchParams(trimmed).entries());
}

function constantTimeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader?.('Cache-Control', 'no-store');

  const method = String(req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const configuredSecret = process.env.GETCOURSE_WEBHOOK_SECRET?.trim();
  if (!configuredSecret) {
    res.status(503).json({
      ok: false,
      error: 'GETCOURSE_WEBHOOK_SECRET не настроен на сервере.',
    });
    return;
  }

  const bodyObj = parseBodyObject(req.body);
  const queryObj = req.query ?? {};
  const payload: Record<string, unknown> = { ...queryObj };
  for (const [key, val] of Object.entries(bodyObj)) {
    if (readSingle(val) !== '') {
      payload[key] = val;
    }
  }

  const rawEvent = readSingle(payload.event);
  const rawEmail = readSingle(payload.email ?? payload.user_email);
  const rawGcUserId = readSingle(payload.gc_user_id ?? payload.user_id ?? payload.uid);
  const rawOrderId = readSingle(
    payload.order_id ?? payload.deal_id ?? payload.deal_number ?? payload.number
  );
  const rawTelegramId = readSingle(
    payload.telegram_id ?? payload.telegramId ?? payload.tg_id ?? payload.telegram
  );

  const providedSecret =
    readSingle(req.headers?.['x-webhook-secret']) ||
    readSingle(queryObj.secret) ||
    readSingle(bodyObj.secret);

  if (!constantTimeEquals(providedSecret, configuredSecret)) {
    try {
      const store = await loadSubscriptionStore();
      const logged = appendWebhookLog(store, {
        method,
        statusCode: 401,
        ok: false,
        event: rawEvent || undefined,
        rawEmail: rawEmail || undefined,
        rawGcUserId: rawGcUserId || undefined,
        rawOrderId: rawOrderId || undefined,
        rawTelegramId: rawTelegramId || undefined,
        error: 'Неверный или пустой secret в запросе от GetCourse',
      });
      await saveSubscriptionStore(logged);
    } catch {
      // Non-fatal diagnostic log
    }
    res.status(401).json({ ok: false, error: 'Неверный секретный токен вебхука.' });
    return;
  }

  try {
    const store = await loadSubscriptionStore();
    const { store: nextStore, record, duplicate } = applyGetCourseEvent(store, payload);
    const storeWithLog = appendWebhookLog(nextStore, {
      method,
      statusCode: 200,
      ok: true,
      duplicate,
      event: record.lastEvent || rawEvent || undefined,
      rawEmail: rawEmail || undefined,
      rawGcUserId: rawGcUserId || undefined,
      rawOrderId: rawOrderId || undefined,
      rawTelegramId: rawTelegramId || undefined,
      linkedTelegramId: record.telegramId || undefined,
    });
    await saveSubscriptionStore(storeWithLog, record);

    if (!duplicate && record.telegramId) {
      if (record.lastEvent === 'subscribed' || record.lastEvent === 'renewed') {
        try {
          const mStore = await loadMetricsStore();
          mStore.events.unshift({
            id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            eventType: 'payment_recorded',
            telegramId: record.telegramId,
            timestampIso: new Date().toISOString(),
            payload: {
              event: record.lastEvent,
              orderId: record.orderId ?? null,
            },
          });
          mStore.events = mStore.events.slice(0, 5000);
          await saveMetricsStore(mStore);
        } catch {
          // Non-fatal telemetry write
        }
      }
      const eventKey =
        readSingle(payload.event_id ?? payload.eventId) ||
        `${record.lastEvent}:${record.orderId || record.id}:${record.updatedAtIso.slice(0, 10)}`;
      const accessUntilLabel = formatRuDateLabel(record.accessUntilIso ?? record.paidUntilIso);
      if (record.lastEvent === 'subscribed') {
        const adminStore = await loadAdminStore().catch(() => null);
        const channelRes = await syncMemberChannelAccess({
          action: 'grant',
          telegramId: record.telegramId,
          memberName: record.name,
          adminStore,
        }).catch(() => null);
        if (channelRes?.inviteLink && adminStore) {
          const updatedAdmin = upsertMemberProfile(adminStore, {
            telegramId: record.telegramId,
            clubChannelLink: channelRes.inviteLink,
          });
          await saveAdminStore(updatedAdmin.store).catch(() => undefined);
        }
        await dispatchNotification({
          eventKey: `payment:${record.lastEvent}:${record.orderId || record.id}`,
          eventType: 'payment_confirmed',
          telegramId: record.telegramId,
          context: {
            accessUntilLabel,
            clubChannelUrl: channelRes?.inviteLink || adminStore?.chatSettings?.clubChannelLink,
          },
        }).catch(() => undefined);
      } else if (record.lastEvent === 'renewed') {
        const adminStore = await loadAdminStore().catch(() => null);
        const channelRes = await syncMemberChannelAccess({
          action: 'grant',
          telegramId: record.telegramId,
          memberName: record.name,
          adminStore,
        }).catch(() => null);
        if (channelRes?.inviteLink && adminStore) {
          const updatedAdmin = upsertMemberProfile(adminStore, {
            telegramId: record.telegramId,
            clubChannelLink: channelRes.inviteLink,
          });
          await saveAdminStore(updatedAdmin.store).catch(() => undefined);
        }
        await dispatchNotification({
          eventKey: `renewal:${eventKey}`,
          eventType: 'renewal_confirmed',
          telegramId: record.telegramId,
          context: {
            accessUntilLabel,
          },
        }).catch(() => undefined);
      } else if (record.lastEvent === 'autorenew_disabled') {
        await dispatchNotification({
          eventKey: `autorenew_disabled:${record.telegramId}:${record.updatedAtIso.slice(0, 10)}`,
          eventType: 'autorenew_disabled',
          telegramId: record.telegramId,
          context: {
            accessUntilLabel,
          },
        }).catch(() => undefined);
      } else if (record.lastEvent === 'expired') {
        const adminStore = await loadAdminStore().catch(() => null);
        await syncMemberChannelAccess({
          action: 'revoke',
          telegramId: record.telegramId,
          adminStore,
        }).catch(() => undefined);
        await dispatchNotification({
          eventKey: `access_ended:${record.telegramId}:${String(record.accessUntilIso || record.paidUntilIso || record.updatedAtIso).slice(0, 10)}`,
          eventType: 'access_ended',
          telegramId: record.telegramId,
        }).catch(() => undefined);
      } else if (record.lastEvent === 'payment_failed') {
        await dispatchNotification({
          eventKey: `payfail:${eventKey}`,
          eventType: 'autocharge_failed',
          telegramId: record.telegramId,
        }).catch(() => undefined);
      }
    }

    res.status(200).json({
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
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Ошибка сохранения статуса подписки.',
    });
  }
}
