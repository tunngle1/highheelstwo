import crypto from 'node:crypto';
import { loadMetricsStore, saveMetricsStore } from './_metricsStore.mjs';
import { dispatchNotification } from './_notifications.mjs';
import {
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
  const payload: Record<string, unknown> = {
    ...queryObj,
    ...bodyObj,
  };

  const providedSecret =
    readSingle(req.headers?.['x-webhook-secret']) ||
    readSingle(queryObj.secret) ||
    readSingle(bodyObj.secret);

  if (!constantTimeEquals(providedSecret, configuredSecret)) {
    res.status(401).json({ ok: false, error: 'Неверный секретный токен вебхука.' });
    return;
  }

  try {
    const store = await loadSubscriptionStore();
    const { store: nextStore, record, duplicate } = applyGetCourseEvent(store, payload);
    if (!duplicate) {
      await saveSubscriptionStore(nextStore, record);
    }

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
      if (record.lastEvent === 'subscribed') {
        await dispatchNotification({
          eventKey: `payment:${eventKey}`,
          eventType: 'payment_confirmed',
          telegramId: record.telegramId,
          context: {
            accessUntilLabel: formatRuDateLabel(record.accessUntilIso ?? record.paidUntilIso),
          },
        }).catch(() => undefined);
      } else if (record.lastEvent === 'renewed') {
        await dispatchNotification({
          eventKey: `renewal:${eventKey}`,
          eventType: 'renewal_confirmed',
          telegramId: record.telegramId,
          context: {
            accessUntilLabel: formatRuDateLabel(record.accessUntilIso ?? record.paidUntilIso),
          },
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
