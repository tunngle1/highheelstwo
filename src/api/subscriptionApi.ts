import type { SubscriptionStatus } from '../types/club';

export interface ServerSubscriptionState {
  enforced: boolean;
  verified: boolean;
  subscriptionStatus: SubscriptionStatus;
  paidUntilIso: string | null;
  paidUntilLabel: string;
  graceUntilIso: string | null;
  graceUntilLabel: string | null;
  email: string | null;
  gcUserId: string | null;
  checkoutUrl: string;
  supportUrl: string;
  cohortStartDate: string;
  cohortStartLabel: string;
  isPreLaunch: boolean;
}

function getTelegramContext() {
  if (typeof window === 'undefined') {
    return { initData: '', startParam: '' };
  }
  const initData = window.Telegram?.WebApp?.initData || '';
  const search = new URLSearchParams(window.location.search);
  const startParam =
    window.Telegram?.WebApp?.initDataUnsafe?.start_param ||
    search.get('tgWebAppStartParam') ||
    search.get('startapp') ||
    search.get('gc') ||
    '';
  return { initData, startParam };
}

export async function fetchServerSubscription(
  telegramId: string
): Promise<ServerSubscriptionState | null> {
  try {
    const { initData, startParam } = getTelegramContext();
    const qs = new URLSearchParams();
    if (telegramId) qs.set('telegramId', telegramId);
    if (startParam) qs.set('startParam', startParam);

    const headers: Record<string, string> = {};
    if (initData) {
      headers['x-telegram-init-data'] = initData;
    }

    const res = await fetch(`/api/subscription?${qs.toString()}`, { headers });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return null;
    return (await res.json()) as ServerSubscriptionState;
  } catch {
    return null;
  }
}

export async function claimSubscriptionByEmailApi(
  telegramId: string,
  email: string
): Promise<{ ok: boolean; data?: ServerSubscriptionState; error?: string }> {
  try {
    const { initData } = getTelegramContext();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (initData) {
      headers['x-telegram-init-data'] = initData;
    }
    const res = await fetch('/api/subscription', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        action: 'claim_by_email',
        telegramId,
        email,
      }),
    });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return { ok: false, error: 'Сервер недоступен. Попробуйте позже.' };
    }
    const body = (await res.json()) as ServerSubscriptionState & { error?: string };
    if (!res.ok) {
      return { ok: false, error: body.error || 'Оплата с этим email не найдена.' };
    }
    return { ok: true, data: body };
  } catch {
    return { ok: false, error: 'Не удалось связаться с сервером. Проверьте сеть.' };
  }
}

export function openExternalCheckout(url: string) {
  if (!url) return;
  const tgOpen = window.Telegram?.WebApp?.openLink;
  if (typeof tgOpen === 'function') {
    tgOpen(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
