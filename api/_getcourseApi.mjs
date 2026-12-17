import { normalizeEmail, normalizeTelegramId } from './_subscriptionStore.mjs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isGcTruthy(val) {
  return val === true || val === 'true' || val === 1 || val === '1';
}

export function resolveGetCourseBaseUrl(accountName) {
  const clean = typeof accountName === 'string' ? accountName.trim() : '';
  if (!clean) return '';
  if (/^https?:\/\//i.test(clean)) {
    return clean.replace(/\/+$/, '');
  }
  if (clean.includes('.')) {
    return `https://${clean.replace(/\/+$/, '')}`;
  }
  return `https://${clean}.getcourse.ru`;
}

export function isGetCourseApiConfigured(env = process.env) {
  return Boolean(
    env?.GETCOURSE_API_KEY?.trim() && resolveGetCourseBaseUrl(env?.GETCOURSE_ACCOUNT_NAME)
  );
}

/**
 * @param {import('./_getcourseApi.d.ts').GetCourseDealPayloadInput} input
 * @returns {import('./_getcourseApi.d.ts').GetCourseDealPayload}
 */
export function buildGetCourseDealPayload({
  email,
  phone = '',
  firstName = '',
  lastName = '',
  telegramId = '',
  offerCode = '',
  productTitle = '',
  dealCost = '',
  telegramFieldName = 'telegram_id',
}) {
  const normalizedEmail = normalizeEmail(email);
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
  const cleanFirstName = typeof firstName === 'string' ? firstName.trim() : '';
  const cleanLastName = typeof lastName === 'string' ? lastName.trim() : '';
  const normTgId = normalizeTelegramId(telegramId);
  const fieldName = typeof telegramFieldName === 'string' ? telegramFieldName.trim() : 'telegram_id';

  const cleanOfferCode = typeof offerCode === 'string' ? offerCode.trim() : '';
  const cleanTitle = typeof productTitle === 'string' ? productTitle.trim() : '';
  const numericCost = Number(dealCost);

  const user = {
    email: normalizedEmail,
    ...(cleanPhone ? { phone: cleanPhone } : {}),
    ...(cleanFirstName ? { first_name: cleanFirstName } : {}),
    ...(cleanLastName ? { last_name: cleanLastName } : {}),
    ...(normTgId && fieldName ? { addfields: { [fieldName]: normTgId } } : {}),
  };

  const deal = {
    ...(cleanOfferCode ? { offer_code: cleanOfferCode } : {}),
    ...(cleanTitle ? { product_title: cleanTitle } : {}),
    ...(Number.isFinite(numericCost) && numericCost > 0 ? { deal_cost: numericCost } : {}),
    deal_status: 'new',
    deal_is_paid: 0,
    deal_comment: normTgId ? `Telegram Mini App · ${normTgId}` : 'Telegram Mini App',
  };

  return {
    user,
    system: {
      refresh_if_exists: 1,
      return_payment_link: 1,
    },
    deal,
  };
}

export function encodeGetCourseParams(payload) {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64');
}

/**
 * @param {{
 *   email: string;
 *   phone?: string;
 *   firstName?: string;
 *   lastName?: string;
 *   telegramId?: string;
 *   env?: Record<string, string | undefined>;
 *   fetchImpl?: typeof fetch;
 * }} params
 * @returns {Promise<import('./_getcourseApi.d.ts').CreateGetCourseDealResult>}
 */
export async function createGetCourseDeal({
  email,
  phone = '',
  firstName = '',
  lastName = '',
  telegramId = '',
  env = process.env,
  fetchImpl = fetch,
}) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail || !EMAIL_RE.test(normalizedEmail)) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Укажите корректный email для создания заказа в GetCourse.',
    };
  }

  const apiKey = env?.GETCOURSE_API_KEY?.trim() || '';
  const baseUrl = resolveGetCourseBaseUrl(env?.GETCOURSE_ACCOUNT_NAME);
  if (!apiKey || !baseUrl) {
    return {
      ok: false,
      statusCode: 503,
      error:
        'GetCourse API не настроен на сервере (не заполнены GETCOURSE_API_KEY и GETCOURSE_ACCOUNT_NAME).',
    };
  }

  const payload = buildGetCourseDealPayload({
    email: normalizedEmail,
    phone,
    firstName,
    lastName,
    telegramId,
    offerCode: env?.GETCOURSE_OFFER_CODE,
    productTitle: env?.GETCOURSE_PRODUCT_TITLE || 'High Heels Club · Подписка (1 месяц)',
    dealCost: env?.GETCOURSE_DEAL_COST,
    telegramFieldName: env?.GETCOURSE_TELEGRAM_FIELD_NAME || 'telegram_id',
  });

  const formBody = new URLSearchParams({
    action: 'add',
    key: apiKey,
    params: encodeGetCourseParams(payload),
  }).toString();

  let response;
  let rawText = '';
  try {
    response = await fetchImpl(`${baseUrl}/pl/api/deals`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Accept: 'application/json',
      },
      body: formBody,
    });
    rawText = await response.text();
  } catch {
    return {
      ok: false,
      statusCode: 502,
      error: 'Не удалось соединиться с GetCourse API. Попробуйте снова чуть позже.',
    };
  }

  let data = null;
  if (rawText.trim()) {
    try {
      data = JSON.parse(rawText);
    } catch {
      data = null;
    }
  }

  if (!data || typeof data !== 'object') {
    return {
      ok: false,
      statusCode: 502,
      error: `GetCourse вернул неожиданный ответ (HTTP ${response.status}).`,
    };
  }

  if (isGcTruthy(data.success) && isGcTruthy(data.result?.success)) {
    const paymentLink = String(data.result?.payment_link || '').trim();
    const dealId = String(data.result?.deal_id ?? '').trim();
    const dealNumber = String(data.result?.deal_number ?? '').trim();
    const gcUserId = String(data.result?.user_id ?? '').trim();

    if (!paymentLink) {
      return {
        ok: false,
        statusCode: 502,
        error:
          'GetCourse создал заказ, но не вернул ссылку на оплату (payment_link). Проверьте настройки платёжной системы и предложения в GetCourse.',
      };
    }

    return {
      ok: true,
      statusCode: 200,
      paymentLink,
      dealId,
      dealNumber,
      gcUserId,
    };
  }

  const gcErrorMessage =
    String(data.result?.error_message || data.error_message || '').trim() ||
    'GetCourse отклонил создание заказа.';

  return {
    ok: false,
    statusCode: response.ok ? 400 : response.status,
    error: gcErrorMessage,
    gcErrorCode: data.error_code,
  };
}
