import { assertRole, loadAdminStore, resolveStaffActor } from './_adminStore.mjs';
import {
  computeProductMetricsReport,
  formatMetricsReportAsCsv,
  loadMetricsStore,
  saveMetricsStore,
} from './_metricsStore.mjs';
import type { MetricEvent, MetricEventType, WeeklySurveyRecord } from './_metricsStore.d.ts';
import { loadSubmissionsStore } from './_submissionsStore.mjs';
import { loadSubscriptionStore, verifyTelegramInitData } from './_subscriptionStore.mjs';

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
  send?: (body: string) => void;
}

function readHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  key: string
): string {
  const val = headers?.[key] ?? headers?.[key.toLowerCase()];
  if (Array.isArray(val)) return String(val[0] ?? '').trim();
  return String(val ?? '').trim();
}

function readQuery(
  query: Record<string, string | string[] | undefined> | undefined,
  key: string
): string {
  const val = query?.[key];
  if (Array.isArray(val)) return String(val[0] ?? '').trim();
  return String(val ?? '').trim();
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader?.('Cache-Control', 'no-store');
  const method = String(req.method || 'GET').toUpperCase();

  try {
    if (method === 'POST') {
      const body =
        typeof req.body === 'object' && req.body !== null
          ? (req.body as Record<string, unknown>)
          : {};
      const store = await loadMetricsStore();
      const nowIso = new Date().toISOString();

      const incomingEvents = Array.isArray(body.events)
        ? body.events
        : body.eventType
          ? [body]
          : [];

      const appendedEvents: MetricEvent[] = [];
      for (const raw of incomingEvents) {
        if (typeof raw !== 'object' || raw === null) continue;
        const r = raw as Record<string, unknown>;
        const eventType = String(r.eventType ?? '').trim() as MetricEventType;
        if (!eventType) continue;
        const ev: MetricEvent = {
          id:
            typeof r.id === 'string' && r.id.trim()
              ? r.id.trim()
              : `ev_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          eventType,
          telegramId: String(r.telegramId ?? 'anon').trim() || 'anon',
          timestampIso:
            typeof r.timestampIso === 'string' && r.timestampIso.trim()
              ? r.timestampIso.trim()
              : nowIso,
          payload:
            typeof r.payload === 'object' && r.payload !== null
              ? (r.payload as Record<string, unknown>)
              : undefined,
        };
        appendedEvents.push(ev);

        if (eventType === 'weekly_survey_submitted' && ev.payload) {
          const p = ev.payload;
          const survey: WeeklySurveyRecord = {
            id: `sv_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
            telegramId: ev.telegramId,
            weekNumber: Number(p.weekNumber ?? 1),
            clarity: Math.max(1, Math.min(5, Number(p.clarity ?? 3))),
            usefulness: Math.max(1, Math.min(5, Number(p.usefulness ?? 3))),
            difficulty:
              p.difficulty === 'too_easy' || p.difficulty === 'too_hard'
                ? p.difficulty
                : 'just_right',
            support:
              p.support === 'not_enough' || p.support === 'too_much'
                ? p.support
                : 'just_right',
            comment: typeof p.comment === 'string' ? p.comment.trim() : undefined,
            createdAtIso: nowIso,
          };
          store.surveys.unshift(survey);
        }
      }

      if (appendedEvents.length > 0) {
        store.events = [...appendedEvents, ...store.events].slice(0, 5000);
        store.surveys = store.surveys.slice(0, 1000);
        await saveMetricsStore(store);
      }

      res.status(200).json({ ok: true, accepted: appendedEvents.length });
      return;
    }

    if (method === 'GET') {
      const adminStore = await loadAdminStore();
      const staffCode = readHeader(req.headers, 'x-staff-code');
      let staffId = readHeader(req.headers, 'x-staff-id');
      let staffUsername = readHeader(req.headers, 'x-staff-username');
      const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
      const initData = readHeader(req.headers, 'x-telegram-init-data');
      if (botToken && initData) {
        const check = verifyTelegramInitData(initData, botToken);
        if (check.valid) {
          if (check.telegramId) staffId = check.telegramId;
          if (check.user?.username) staffUsername = String(check.user.username).trim();
        }
      }
      const actor = resolveStaffActor(adminStore, {
        passcode: staffCode,
        telegramId: staffId,
        username: staffUsername,
      });
      assertRole(actor, ['admin', 'owner', 'tech']);

      const [metricsStore, subStore, submissionsStore] = await Promise.all([
        loadMetricsStore(),
        loadSubscriptionStore(),
        loadSubmissionsStore(),
      ]);

      const report = computeProductMetricsReport({
        events: metricsStore.events,
        surveys: metricsStore.surveys,
        subscriptions: subStore.records,
        members: adminStore.members,
        submissions: submissionsStore.submissions,
        curators: adminStore.curators,
      });

      const format = readQuery(req.query, 'format').toLowerCase();
      if (format === 'csv') {
        const csv = formatMetricsReportAsCsv(report);
        res.setHeader?.('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader?.('Content-Disposition', 'attachment; filename="hhc-metrics-22.csv"');
        if (res.send) {
          res.status(200);
          res.send(csv);
        } else {
          res.status(200).json({ ok: true, csv });
        }
        return;
      }

      res.status(200).json({ ok: true, report });
      return;
    }

    res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    const statusCode =
      err && typeof err === 'object' && 'statusCode' in err
        ? Number((err as { statusCode?: number }).statusCode) || 500
        : 500;
    res.status(statusCode).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Ошибка сервера метрик.',
    });
  }
}
