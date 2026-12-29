import type { StaffRole, SubscriptionStatus } from '../types/club';

export interface ServerSubscriptionState {
  enforced: boolean;
  verified: boolean;
  staffRole?: StaffRole;
  studentTestAccessEnabled?: boolean;
  manualAccessGranted?: boolean;
  subscriptionStatus: SubscriptionStatus;
  paidPeriodStartIso?: string | null;
  paidUntilIso: string | null;
  paidUntilLabel: string;
  accessUntilIso?: string | null;
  accessUntilLabel?: string | null;
  nextBillingIso?: string | null;
  nextBillingLabel?: string | null;
  autoRenewStatus?: 'enabled' | 'disabled' | 'unknown';
  graceUntilIso: string | null;
  graceUntilLabel: string | null;
  email: string | null;
  gcUserId: string | null;
  checkoutUrl: string;
  apiCheckoutEnabled?: boolean;
  supportUrl: string;
  manageSubscriptionUrl?: string;
  appOpenDate?: string;
  appOpenIso?: string;
  appOpenLabel?: string;
  lessonsStartDate?: string;
  lessonsStartIso?: string;
  lessonsStartLabel?: string;
  billingStartDate?: string;
  billingStartLabel?: string;
  cohortStartDate: string;
  cohortStartLabel: string;
  isAppLocked?: boolean;
  isPreLaunch: boolean;
}

function getTelegramContext() {
  if (typeof window === 'undefined') {
    return { initData: '', startParam: '', username: '' };
  }
  const initData = window.Telegram?.WebApp?.initData || '';
  const search = new URLSearchParams(window.location.search);
  const startParam =
    window.Telegram?.WebApp?.initDataUnsafe?.start_param ||
    search.get('tgWebAppStartParam') ||
    search.get('startapp') ||
    search.get('gc') ||
    '';
  const username = window.Telegram?.WebApp?.initDataUnsafe?.user?.username || '';
  return { initData, startParam, username };
}

export async function fetchServerSubscription(
  telegramId: string
): Promise<ServerSubscriptionState | null> {
  try {
    const { initData, startParam, username } = getTelegramContext();
    const qs = new URLSearchParams();
    if (telegramId) qs.set('telegramId', telegramId);
    if (startParam) qs.set('startParam', startParam);
    if (username) qs.set('username', username);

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

export async function createGetCourseCheckoutApi(params: {
  telegramId: string;
  email: string;
  phone?: string;
  firstName?: string;
  lastName?: string;
}): Promise<{
  ok: boolean;
  paymentLink?: string;
  dealId?: string;
  dealNumber?: string;
  error?: string;
}> {
  try {
    const { initData } = getTelegramContext();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (initData) {
      headers['x-telegram-init-data'] = initData;
    }
    const res = await fetch('/api/getcourse-checkout', {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    });
    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
      return { ok: false, error: 'Сервер создания заказа недоступен. Попробуйте позже.' };
    }
    const body = (await res.json()) as {
      ok?: boolean;
      paymentLink?: string;
      dealId?: string;
      dealNumber?: string;
      error?: string;
    };
    if (!res.ok || !body.ok || !body.paymentLink) {
      return { ok: false, error: body.error || 'Не удалось создать заказ в GetCourse.' };
    }
    return {
      ok: true,
      paymentLink: body.paymentLink,
      dealId: body.dealId,
      dealNumber: body.dealNumber,
    };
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
