import { createGetCourseDeal } from './_getcourseApi.mjs';
import {
  loadSubscriptionStore,
  normalizeTelegramId,
  registerPendingCheckout,
  saveSubscriptionStore,
  verifyTelegramInitData,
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
  const method = String(req.method || 'GET').toUpperCase();
  if (method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method not allowed' });
    return;
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const enforced = process.env.ENFORCE_SUBSCRIPTION_GATE === 'true';
  const initData = readHeader(req.headers, 'x-telegram-init-data');
  const body =
    typeof req.body === 'object' && req.body !== null
      ? (req.body as Record<string, unknown>)
      : {};

  let telegramId = normalizeTelegramId(body.telegramId);
  let firstName = typeof body.firstName === 'string' ? body.firstName.trim() : '';
  let lastName = typeof body.lastName === 'string' ? body.lastName.trim() : '';

  if (botToken && initData) {
    const check = verifyTelegramInitData(initData, botToken);
    if (!check.valid) {
      res.status(401).json({ ok: false, error: 'Не пройдена проверка подписи Telegram initData.' });
      return;
    }
    if (check.telegramId) telegramId = check.telegramId;
    if (!firstName && check.user?.first_name) firstName = String(check.user.first_name).trim();
    if (!lastName && check.user?.last_name) lastName = String(check.user.last_name).trim();
  } else if (enforced && botToken) {
    res
      .status(401)
      .json({ ok: false, error: 'Откройте Mini App из Telegram для создания заказа.' });
    return;
  }

  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';

  const result = await createGetCourseDeal({
    email,
    phone,
    firstName,
    lastName,
    telegramId,
  });

  if (!result.ok) {
    res.status(result.statusCode || 400).json({
      ok: false,
      error: result.error || 'Не удалось создать заказ в GetCourse.',
    });
    return;
  }

  try {
    const store = await loadSubscriptionStore();
    const { store: nextStore, record } = registerPendingCheckout(store, {
      telegramId,
      email,
      gcUserId: result.gcUserId,
      orderId: result.dealNumber || result.dealId,
      name: [firstName, lastName].filter(Boolean).join(' '),
    });
    await saveSubscriptionStore(nextStore, record);
  } catch {
    // Ошибка кэша не должна срывать возврат готовой ссылки на оплату
  }

  res.status(200).json({
    ok: true,
    paymentLink: result.paymentLink,
    dealId: result.dealId,
    dealNumber: result.dealNumber,
    gcUserId: result.gcUserId,
  });
}
