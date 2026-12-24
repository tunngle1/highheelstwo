import { isGetCourseApiConfigured, resolveGetCourseBaseUrl } from './_getcourseApi.mjs';
import {
  buildGetCourseCheckoutUrl,
  claimRecordForTelegram,
  computeCohortAccess,
  findSubscriptionByTelegramId,
  formatRuDateLabel,
  loadSubscriptionStore,
  normalizeTelegramId,
  resolveEffectiveStatus,
  saveSubscriptionStore,
  verifyTelegramInitData,
} from './_subscriptionStore.mjs';
import type { SubscriptionRecord } from './_subscriptionStore.d.ts';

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

function buildSubscriptionResponse(params: {
  record: SubscriptionRecord | null;
  telegramId: string;
  verified: boolean;
}) {
  const { record, telegramId, verified } = params;
  const enforced = process.env.ENFORCE_SUBSCRIPTION_GATE === 'true';
  const cohort = computeCohortAccess();
  const baseCheckout = process.env.GETCOURSE_CHECKOUT_URL?.trim() || '';
  const checkoutUrl = buildGetCourseCheckoutUrl(baseCheckout, telegramId);
  const supportUrl =
    process.env.CLUB_SUPPORT_URL?.trim() || 'https://t.me/highheelsclub_support';
  const gcBaseUrl = resolveGetCourseBaseUrl(process.env.GETCOURSE_ACCOUNT_NAME);
  const manageSubscriptionUrl =
    process.env.GETCOURSE_MANAGE_SUBSCRIPTION_URL?.trim() ||
    (gcBaseUrl
      ? `${gcBaseUrl}/sales/control/userProduct/my`
      : 'https://kkulakovaa.online/sales/control/userProduct/my');

  const effectiveStatus = record ? resolveEffectiveStatus(record) : 'none';
  const exposedStatus =
    !enforced && effectiveStatus === 'none' ? 'active' : effectiveStatus;

  const accessUntilIso = record?.accessUntilIso ?? record?.paidUntilIso ?? (enforced ? null : cohort.accessUntilIso);
  const paidUntilIso = record?.paidUntilIso ?? (enforced ? null : cohort.paidPeriodEndIso);
  const paidPeriodStartIso = record?.paidPeriodStartIso ?? cohort.paidPeriodStartIso;
  const nextBillingIso = record?.nextBillingIso ?? (enforced ? null : cohort.nextBillingIso);

  const paidUntilLabel =
    exposedStatus === 'expired'
      ? paidUntilIso
        ? `Истекла ${formatRuDateLabel(paidUntilIso)}`
        : 'Подписка не активна'
      : accessUntilIso
        ? formatRuDateLabel(accessUntilIso)
        : !enforced
          ? '1 марта 2027'
          : 'Доступ ограничен';

  return {
    enforced,
    verified,
    subscriptionStatus: exposedStatus,
    paidPeriodStartIso,
    paidUntilIso,
    paidUntilLabel,
    accessUntilIso,
    accessUntilLabel: accessUntilIso ? formatRuDateLabel(accessUntilIso) : null,
    nextBillingIso,
    nextBillingLabel: nextBillingIso ? formatRuDateLabel(nextBillingIso) : null,
    autoRenewStatus: record?.autoRenewStatus ?? 'unknown',
    manualAccessOverride: record?.manualAccessOverride ?? null,
    graceUntilIso: record?.graceUntilIso ?? null,
    graceUntilLabel: record?.graceUntilIso ? formatRuDateLabel(record.graceUntilIso) : null,
    email: record?.email ?? null,
    gcUserId: record?.gcUserId ?? null,
    checkoutUrl,
    apiCheckoutEnabled: isGetCourseApiConfigured(),
    supportUrl,
    manageSubscriptionUrl,
    appOpenDate: cohort.appOpenDate,
    appOpenIso: cohort.appOpenIso,
    appOpenLabel: cohort.appOpenLabel,
    lessonsStartDate: cohort.lessonsStartDate,
    lessonsStartIso: cohort.lessonsStartIso,
    lessonsStartLabel: cohort.lessonsStartLabel,
    paidPeriodEndDate: cohort.paidPeriodEndDate,
    accessUntilDate: cohort.accessUntilDate,
    nextBillingDate: cohort.nextBillingDate,
    billingStartDate: cohort.billingStartDate,
    billingStartLabel: cohort.billingStartLabel,
    cohortStartDate: cohort.cohortStartDate,
    cohortStartLabel: cohort.cohortStartLabel,
    isAppLocked: cohort.isAppLocked,
    isPreLaunch: cohort.isPreLaunch,
  };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader?.('Cache-Control', 'no-store');
  const method = String(req.method || 'GET').toUpperCase();

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const enforced = process.env.ENFORCE_SUBSCRIPTION_GATE === 'true';
  const initData = readHeader(req.headers, 'x-telegram-init-data');
  const fallbackTgId = normalizeTelegramId(
    readQuery(req.query, 'telegramId') ||
      (typeof req.body === 'object' && req.body !== null
        ? (req.body as Record<string, unknown>).telegramId
        : '')
  );
  const fallbackStartParam = readQuery(req.query, 'startParam');

  let telegramId = fallbackTgId;
  let startParam = fallbackStartParam;
  let verified = false;

  if (botToken && initData) {
    const check = verifyTelegramInitData(initData, botToken);
    if (!check.valid) {
      res.status(401).json({ error: 'Не пройдена проверка подписи Telegram initData.' });
      return;
    }
    verified = true;
    if (check.telegramId) telegramId = check.telegramId;
    if (check.startParam) startParam = check.startParam;
  } else if (enforced && botToken) {
    res.status(401).json({ error: 'Откройте Mini App из Telegram для проверки подписки.' });
    return;
  }

  try {
    let store = await loadSubscriptionStore();

    if (method === 'GET') {
      if (telegramId && startParam && startParam.startsWith('gc_')) {
        const claimed = claimRecordForTelegram(store, { telegramId, claimCode: startParam });
        if (claimed.claimed && claimed.record) {
          store = claimed.store;
          await saveSubscriptionStore(store, claimed.record);
        }
      }
      const record = telegramId ? findSubscriptionByTelegramId(store, telegramId) : null;
      res.status(200).json(buildSubscriptionResponse({ record, telegramId, verified }));
      return;
    }

    if (method === 'POST') {
      const body =
        typeof req.body === 'object' && req.body !== null
          ? (req.body as Record<string, unknown>)
          : {};
      const action = String(body.action || 'claim_by_email').trim();
      const email = typeof body.email === 'string' ? body.email.trim() : '';
      const code = typeof body.code === 'string' ? body.code.trim() : '';

      if (!telegramId) {
        res.status(400).json({ error: 'Не удалось определить Telegram ID.' });
        return;
      }

      if (action === 'claim_by_email' || action === 'claim_by_code') {
        const claimed = claimRecordForTelegram(store, {
          telegramId,
          email: action === 'claim_by_email' ? email : undefined,
          claimCode: action === 'claim_by_code' ? code : undefined,
        });

        if (!claimed.claimed || !claimed.record) {
          const message =
            claimed.reason === 'already_bound_to_other_user'
              ? 'Эта покупка уже привязана к другому Telegram-аккаунту. Напишите в поддержку.'
              : claimed.reason === 'not_paid'
                ? 'Заказ с этим email найден, но подтверждение оплаты от GetCourse ещё не пришло. Подождите минуту или напишите в поддержку.'
                : 'Оплата с этим email не найдена. Проверьте адрес или напишите в поддержку.';
          res.status(404).json({ error: message });
          return;
        }

        await saveSubscriptionStore(claimed.store, claimed.record);
        res.status(200).json(
          buildSubscriptionResponse({
            record: claimed.record,
            telegramId,
            verified,
          })
        );
        return;
      }

      res.status(400).json({ error: 'Неизвестное действие.' });
      return;
    }

    res.status(405).json({ error: 'Method not allowed' });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Ошибка сервера проверки подписки.',
    });
  }
}
