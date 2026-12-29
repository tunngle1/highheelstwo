import { loadAdminStore, saveAdminStore, upsertMemberProfile } from './_adminStore.mjs';
import { dispatchNotification } from './_notifications.mjs';
import { syncMemberChannelAccess } from './_telegramChannel.mjs';
import {
  claimRecordForTelegram,
  findSubscriptionByTelegramId,
  formatRuDateLabel,
  loadSubscriptionStore,
  normalizeTelegramId,
  registerPendingCheckout,
  resolveEffectiveStatus,
  saveSubscriptionStore,
} from './_subscriptionStore.mjs';

interface VercelReq {
  method?: string;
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

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader?.('Cache-Control', 'no-store');
  if (String(req.method || 'POST').toUpperCase() !== 'POST') {
    res.status(200).json({ ok: true });
    return;
  }

  const configuredSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (configuredSecret) {
    const provided = readHeader(req.headers, 'x-telegram-bot-api-secret-token');
    if (provided !== configuredSecret) {
      res.status(401).json({ ok: false, error: 'Invalid webhook secret token' });
      return;
    }
  }

  try {
    const update =
      typeof req.body === 'object' && req.body !== null
        ? (req.body as {
            update_id?: number;
            message?: {
              message_id?: number;
              text?: string;
              chat?: { id?: number; type?: string };
              from?: { id?: number; first_name?: string };
            };
          })
        : {};

    const msg = update.message;
    const text = String(msg?.text || '').trim();
    const chatId = msg?.chat?.id;
    const chatType = msg?.chat?.type;

    if (chatId && chatType === 'private' && /^(?:\/start(?:\s|$|@)|старт$)/i.test(text)) {
      const firstName = String(msg?.from?.first_name || '').trim();
      const startPayload =
        text.match(/^\/start(?:@\S+)?(?:\s+(\S+))?/i)?.[1]?.trim() || '';
      const tgId = normalizeTelegramId(String(chatId)) || `tg_${chatId}`;
      const baseMiniAppUrl = (
        process.env.CLUB_MINIAPP_URL?.trim() || 'https://t.me/high_heels_club_app/club'
      ).replace(/\?.*$/, '');
      const deepMiniAppUrl =
        startPayload && startPayload.startsWith('gc_')
          ? `${baseMiniAppUrl}?startapp=${encodeURIComponent(startPayload)}`
          : baseMiniAppUrl;
      const msgKey = msg?.message_id ?? update.update_id ?? Date.now();

      if (startPayload.startsWith('gc_')) {
        const subStore = await loadSubscriptionStore();
        const adminStore = await loadAdminStore().catch(() => null);
        const claimed = claimRecordForTelegram(subStore, {
          telegramId: tgId,
          claimCode: startPayload,
        });

        if (claimed.claimed && claimed.record) {
          await saveSubscriptionStore(claimed.store, claimed.record);
          if (resolveEffectiveStatus(claimed.record) === 'active') {
            const channelRes = await syncMemberChannelAccess({
              action: 'grant',
              telegramId: tgId,
              memberName: firstName || claimed.record.name,
              adminStore,
            }).catch(() => null);
            if (channelRes?.inviteLink && adminStore) {
              const updatedAdmin = upsertMemberProfile(adminStore, {
                telegramId: tgId,
                clubChannelLink: channelRes.inviteLink,
              });
              await saveAdminStore(updatedAdmin.store).catch(() => undefined);
            }
            await dispatchNotification({
              eventKey: `payment:${claimed.record.lastEvent || 'subscribed'}:${claimed.record.orderId || claimed.record.id}`,
              eventType: 'payment_confirmed',
              telegramId: tgId,
              context: {
                memberName: firstName || undefined,
                accessUntilLabel: formatRuDateLabel(
                  claimed.record.accessUntilIso ?? claimed.record.paidUntilIso
                ),
                clubChannelUrl: channelRes?.inviteLink || adminStore?.chatSettings?.clubChannelLink,
                miniAppUrl: deepMiniAppUrl,
              },
            }).catch(() => undefined);
            res.status(200).json({ ok: true });
            return;
          }
        } else {
          const existing = findSubscriptionByTelegramId(subStore, tgId);
          if (existing && resolveEffectiveStatus(existing) === 'active') {
            const channelRes = await syncMemberChannelAccess({
              action: 'grant',
              telegramId: tgId,
              memberName: firstName || existing.name,
              adminStore,
            }).catch(() => null);
            await dispatchNotification({
              eventKey: `start_paid:${tgId}:${msgKey}`,
              eventType: 'payment_confirmed',
              telegramId: tgId,
              context: {
                memberName: firstName || undefined,
                accessUntilLabel: formatRuDateLabel(
                  existing.accessUntilIso ?? existing.paidUntilIso
                ),
                clubChannelUrl: channelRes?.inviteLink || adminStore?.chatSettings?.clubChannelLink,
                miniAppUrl: deepMiniAppUrl,
              },
            }).catch(() => undefined);
            res.status(200).json({ ok: true });
            return;
          }

          const rawGcUid = startPayload.slice(3).trim();
          if (rawGcUid && !rawGcUid.includes('{') && !rawGcUid.includes('}')) {
            const pending = registerPendingCheckout(subStore, {
              telegramId: tgId,
              gcUserId: rawGcUid,
              name: firstName,
            });
            await saveSubscriptionStore(pending.store, pending.record).catch(() => undefined);
          }
        }
      }

      await dispatchNotification({
        eventKey: `welcome:${chatId}:${msgKey}`,
        eventType: 'welcome',
        telegramId: String(chatId),
        context: {
          memberName: firstName || undefined,
          miniAppUrl: deepMiniAppUrl,
        },
      }).catch(() => undefined);
    }
  } catch {
    // Always return 200 to Telegram so stale updates are not retried infinitely
  }

  res.status(200).json({ ok: true });
}
