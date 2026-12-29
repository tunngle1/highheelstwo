import { dispatchNotification } from './_notifications.mjs';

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
      await dispatchNotification({
        eventKey: `welcome:${chatId}:${msg?.message_id ?? update.update_id ?? Date.now()}`,
        eventType: 'welcome',
        telegramId: String(chatId),
        context: {
          memberName: firstName || undefined,
        },
      }).catch(() => undefined);
    }
  } catch {
    // Always return 200 to Telegram so stale updates are not retried infinitely
  }

  res.status(200).json({ ok: true });
}
