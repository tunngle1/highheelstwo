import {
  loadAdminStore,
  reconcileStaffIdentity,
  resolveStaffActor,
  saveAdminStore,
  upsertMemberProfile,
} from './_adminStore.mjs';
import type { StaffRole } from './_adminStore.d.ts';
import { isGetCourseApiConfigured } from './_getcourseApi.mjs';
import { dispatchNotification } from './_notifications.mjs';
import { syncMemberChannelAccess } from './_telegramChannel.mjs';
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
  staffRole?: StaffRole;
  studentTestAccessEnabled?: boolean;
}) {
  const { record, telegramId, verified, staffRole = 'member', studentTestAccessEnabled = false } = params;
  const isStaff = staffRole !== 'member';
  const enforced = process.env.ENFORCE_SUBSCRIPTION_GATE === 'true';
  const cohort = computeCohortAccess();
  const baseCheckout = process.env.GETCOURSE_CHECKOUT_URL?.trim() || '';
  const checkoutUrl = buildGetCourseCheckoutUrl(baseCheckout, telegramId);
  const supportUrl =
    process.env.CLUB_SUPPORT_URL?.trim() || 'https://t.me/kkulakova_bot';
  const envManageUrl = process.env.GETCOURSE_MANAGE_SUBSCRIPTION_URL?.trim() || '';
  const manageSubscriptionUrl =
    envManageUrl && !envManageUrl.includes('/sales/control/userProduct/my')
      ? envManageUrl
      : 'https://kkulakovaa.online/user/my/profile';

  const effectiveStatus = record ? resolveEffectiveStatus(record) : 'none';
  const hasActiveManualGrant = Boolean(
    record?.manualAccessOverride?.mode === 'grant' && effectiveStatus === 'active'
  );
  const exposedStatus = isStaff
    ? 'active'
    : !enforced && effectiveStatus === 'none'
      ? 'active'
      : effectiveStatus;

  const accessUntilIso = hasActiveManualGrant && record?.manualAccessOverride?.untilIso
    ? record.manualAccessOverride.untilIso
    : record?.accessUntilIso ?? record?.paidUntilIso ?? (enforced ? null : cohort.accessUntilIso);
  const paidUntilIso = record?.paidUntilIso ?? (enforced ? null : cohort.paidPeriodEndIso);
  const paidPeriodStartIso = record?.paidPeriodStartIso ?? cohort.paidPeriodStartIso;
  const nextBillingIso = record?.nextBillingIso ?? (enforced ? null : cohort.nextBillingIso);

  const paidUntilLabel = isStaff
    ? 'Доступ команды'
    : exposedStatus === 'expired'
      ? paidUntilIso
        ? `Истекла ${formatRuDateLabel(paidUntilIso)}`
        : 'Подписка не активна'
      : accessUntilIso
        ? formatRuDateLabel(accessUntilIso)
        : !enforced
          ? '1 марта 2027'
          : 'Доступ ограничен';

  const bypassLocks = isStaff || studentTestAccessEnabled || hasActiveManualGrant;

  return {
    enforced,
    verified,
    staffRole,
    studentTestAccessEnabled,
    manualAccessGranted: hasActiveManualGrant,
    subscriptionStatus: exposedStatus,
    paidPeriodStartIso,
    paidUntilIso,
    paidUntilLabel,
    accessUntilIso,
    accessUntilLabel: isStaff
      ? 'Доступ команды'
      : accessUntilIso
        ? formatRuDateLabel(accessUntilIso)
        : null,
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
    isAppLocked: bypassLocks ? false : cohort.isAppLocked,
    isPreLaunch: bypassLocks ? false : cohort.isPreLaunch,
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
  const fallbackUsername = readQuery(req.query, 'username');

  let telegramId = fallbackTgId;
  let startParam = fallbackStartParam;
  let username = fallbackUsername;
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
    if (check.user?.username) username = String(check.user.username).trim();
  } else if (enforced && botToken) {
    res.status(401).json({ error: 'Откройте Mini App из Telegram для проверки подписки.' });
    return;
  }

  try {
    let store = await loadSubscriptionStore();
    const adminStore = await loadAdminStore().catch(() => null);
    const staffActor =
      adminStore && (telegramId || username)
        ? resolveStaffActor(adminStore, { telegramId, username })
        : null;
    if (adminStore && staffActor && telegramId && /^tg_\d+$/.test(telegramId)) {
      const reconciled = reconcileStaffIdentity(adminStore, { telegramId, username });
      if (reconciled.changed) {
        await saveAdminStore(reconciled.store).catch(() => {});
      }
    }
    const staffRole: StaffRole = staffActor?.role ?? 'member';
    const studentTestAccessEnabled = Boolean(
      adminStore?.appSettings?.studentTestAccessEnabled ||
        process.env.ENABLE_STUDENT_TEST_ACCESS === 'true'
    );

    if (method === 'GET') {
      if (telegramId && startParam && startParam.startsWith('gc_')) {
        const claimed = claimRecordForTelegram(store, { telegramId, claimCode: startParam });
        if (claimed.claimed && claimed.record) {
          store = claimed.store;
          await saveSubscriptionStore(store, claimed.record);
        }
      }
      const record = telegramId ? findSubscriptionByTelegramId(store, telegramId) : null;
      res.status(200).json(
        buildSubscriptionResponse({
          record,
          telegramId,
          verified,
          staffRole,
          studentTestAccessEnabled,
        })
      );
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
        if (resolveEffectiveStatus(claimed.record) === 'active') {
          const channelRes = await syncMemberChannelAccess({
            action: 'grant',
            telegramId,
            memberName: claimed.record.name,
            adminStore,
          }).catch(() => null);
          if (channelRes?.inviteLink && adminStore) {
            const updatedAdmin = upsertMemberProfile(adminStore, {
              telegramId,
              clubChannelLink: channelRes.inviteLink,
            });
            await saveAdminStore(updatedAdmin.store).catch(() => undefined);
          }
          void dispatchNotification({
            eventKey: `payment:${claimed.record.lastEvent || 'subscribed'}:${claimed.record.orderId || claimed.record.id}`,
            eventType: 'payment_confirmed',
            telegramId,
            context: {
              accessUntilLabel: formatRuDateLabel(
                claimed.record.accessUntilIso ?? claimed.record.paidUntilIso
              ),
              clubChannelUrl: channelRes?.inviteLink || adminStore?.chatSettings?.clubChannelLink,
            },
          }).catch(() => undefined);
        }
        res.status(200).json(
          buildSubscriptionResponse({
            record: claimed.record,
            telegramId,
            verified,
            staffRole,
            studentTestAccessEnabled,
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
