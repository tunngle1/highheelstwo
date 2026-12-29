import type { MetricEventType, ProductMetricsReport } from '../../api/_metricsStore.d.ts';

const RECENT_ERROR_KEYS = new Map<string, number>();

export function trackMetricEvent(
  eventType: MetricEventType,
  telegramId: string,
  payload?: Record<string, unknown>
): void {
  if (typeof fetch === 'undefined') return;

  if (eventType === 'action_error') {
    const action = String(payload?.action || 'unknown');
    const code = String(payload?.errorCode || payload?.message || 'err');
    const key =
      typeof payload?.dedupeKey === 'string' && payload.dedupeKey.trim()
        ? payload.dedupeKey.trim()
        : `${telegramId}:${action}:${code}`;
    const lastTs = RECENT_ERROR_KEYS.get(key) || 0;
    if (Date.now() - lastTs < 60_000) return;
    RECENT_ERROR_KEYS.set(key, Date.now());
  }

  void fetch('/api/metrics', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      eventType,
      telegramId: telegramId || 'anon',
      timestampIso: new Date().toISOString(),
      payload,
    }),
  }).catch(() => undefined);
}

export async function submitWeeklySurvey(params: {
  telegramId: string;
  weekNumber: number;
  clarity: number;
  usefulness: number;
  difficulty: 'too_easy' | 'just_right' | 'too_hard';
  support: 'not_enough' | 'just_right' | 'too_much';
  comment?: string;
}): Promise<boolean> {
  try {
    const res = await fetch('/api/metrics', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        eventType: 'weekly_survey_submitted',
        telegramId: params.telegramId || 'anon',
        timestampIso: new Date().toISOString(),
        payload: {
          weekNumber: params.weekNumber,
          clarity: params.clarity,
          usefulness: params.usefulness,
          difficulty: params.difficulty,
          support: params.support,
          comment: params.comment?.trim() || undefined,
        },
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}

function buildMetricsAuthHeaders(auth: { passcode: string; staffId?: string }): Record<string, string> {
  const initData =
    typeof window !== 'undefined' ? window.Telegram?.WebApp?.initData || '' : '';
  const username =
    typeof window !== 'undefined'
      ? window.Telegram?.WebApp?.initDataUnsafe?.user?.username || ''
      : '';
  return {
    'x-staff-code': auth.passcode,
    ...(auth.staffId ? { 'x-staff-id': auth.staffId } : {}),
    ...(initData ? { 'x-telegram-init-data': initData } : {}),
    ...(username ? { 'x-staff-username': username } : {}),
  };
}

export async function fetchMetricsReport(auth: {
  passcode: string;
  staffId?: string;
}): Promise<{ ok: boolean; report?: ProductMetricsReport; error?: string }> {
  try {
    const res = await fetch('/api/metrics', {
      headers: buildMetricsAuthHeaders(auth),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      report?: ProductMetricsReport;
      error?: string;
    };
    if (!res.ok || !data.ok || !data.report) {
      return { ok: false, error: data.error || 'Не удалось загрузить метрики.' };
    }
    return { ok: true, report: data.report };
  } catch {
    return { ok: false, error: 'Сервер метрик недоступен.' };
  }
}

export async function downloadMetricsCsv(auth: {
  passcode: string;
  staffId?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/metrics?format=csv', {
      headers: buildMetricsAuthHeaders(auth),
    });
    if (!res.ok) {
      return { ok: false, error: 'Не удалось выгрузить CSV.' };
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hhc-metrics-22-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return { ok: true };
  } catch {
    return { ok: false, error: 'Ошибка выгрузки CSV.' };
  }
}
