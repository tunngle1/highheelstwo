/**
 * Автоматическое управление доступом участниц в закрытый Telegram-канал клуба (и чаты кураторов):
 * - При оплате / продлении / ручной выдаче: создаётся одноразовая ссылка-приглашение (member_limit: 1)
 * - При завершении подписки / ручном отзыве: участница исключается (banChatMember + unbanChatMember,
 *   чтобы она могла вернуться при повторной оплате без вечного бана).
 */

/**
 * @param {string | undefined | null} telegramId
 * @returns {number | null}
 */
export function extractNumericTelegramUserId(telegramId) {
  const digits = String(telegramId || '')
    .trim()
    .replace(/^tg_/i, '');
  if (!/^\d{4,}$/.test(digits)) return null;
  const num = Number(digits);
  return Number.isSafeInteger(num) && num > 0 ? num : null;
}

/**
 * @param {any} adminStore
 * @param {Record<string, string | undefined>} [env]
 * @returns {string}
 */
export function resolveClubChannelChatId(adminStore, env = process.env) {
  const fromSettings = String(adminStore?.chatSettings?.clubChannelChatId || '').trim();
  if (fromSettings) return fromSettings;
  return String(env?.CLUB_CHANNEL_CHAT_ID || '').trim();
}

/**
 * @param {any} adminStore
 * @param {Record<string, string | undefined>} [env]
 * @returns {boolean}
 */
export function isAutoChannelAccessEnabled(adminStore, env = process.env) {
  if (!resolveClubChannelChatId(adminStore, env)) return false;
  return adminStore?.chatSettings?.autoManageChannelAccess !== false;
}

/**
 * Создаёт одноразовую персональную ссылку-приглашение в канал/чат.
 * Перед этим снимает прошлый бан (only_if_banned: true), чтобы участница могла вернуться после продления.
 *
 * @param {{
 *   telegramId?: string;
 *   memberName?: string;
 *   chatId?: string;
 *   env?: Record<string, string | undefined>;
 *   fetchImpl?: typeof fetch;
 * }} params
 */
export async function createMemberChannelInviteLink({
  telegramId = '',
  memberName = '',
  chatId = '',
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = env?.TELEGRAM_BOT_TOKEN?.trim() || '';
  const targetChatId = String(chatId || '').trim();
  if (!token || !targetChatId) {
    return { ok: false, skipped: true };
  }

  const numericUserId = extractNumericTelegramUserId(telegramId);
  if (numericUserId) {
    try {
      await fetchImpl(`https://api.telegram.org/bot${token}/unbanChatMember`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: targetChatId,
          user_id: numericUserId,
          only_if_banned: true,
        }),
      });
    } catch {
      // Non-fatal unban check before inviting
    }
  }

  const label = String(memberName || telegramId || 'member')
    .trim()
    .slice(0, 32);

  try {
    const res = await fetchImpl(`https://api.telegram.org/bot${token}/createChatInviteLink`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: targetChatId,
        member_limit: 1,
        ...(label ? { name: label } : {}),
      }),
    });
    const data = await res.json().catch(() => ({}));
    const inviteLink = String(data?.result?.invite_link || '').trim();
    if (!res.ok || !data?.ok || !inviteLink) {
      return {
        ok: false,
        error: String(data?.description || `Telegram HTTP ${res.status}`),
      };
    }
    return { ok: true, inviteLink };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

/**
 * Исключает участницу из закрытого канала/чата без вечного бана (ban + unban only_if_banned).
 *
 * @param {{
 *   telegramId?: string;
 *   chatId?: string;
 *   env?: Record<string, string | undefined>;
 *   fetchImpl?: typeof fetch;
 * }} params
 */
export async function removeMemberFromChannel({
  telegramId = '',
  chatId = '',
  env = process.env,
  fetchImpl = fetch,
} = {}) {
  const token = env?.TELEGRAM_BOT_TOKEN?.trim() || '';
  const targetChatId = String(chatId || '').trim();
  const numericUserId = extractNumericTelegramUserId(telegramId);
  if (!token || !targetChatId || !numericUserId) {
    return { ok: false, skipped: true };
  }

  try {
    const banRes = await fetchImpl(`https://api.telegram.org/bot${token}/banChatMember`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: targetChatId,
        user_id: numericUserId,
      }),
    });
    const banData = await banRes.json().catch(() => ({}));
    if (!banRes.ok || !banData?.ok) {
      return {
        ok: false,
        error: String(banData?.description || `Telegram HTTP ${banRes.status}`),
      };
    }

    await fetchImpl(`https://api.telegram.org/bot${token}/unbanChatMember`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: targetChatId,
        user_id: numericUserId,
        only_if_banned: true,
      }),
    }).catch(() => undefined);

    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

/**
 * Синхронизирует доступ участницы в закрытый канал клуба и опциональный чат куратора.
 *
 * @param {{
 *   action: 'grant' | 'revoke';
 *   telegramId: string;
 *   memberName?: string;
 *   adminStore?: any;
 *   env?: Record<string, string | undefined>;
 *   fetchImpl?: typeof fetch;
 * }} params
 */
export async function syncMemberChannelAccess({
  action,
  telegramId,
  memberName = '',
  adminStore = null,
  env = process.env,
  fetchImpl = fetch,
}) {
  const clubChatId = resolveClubChannelChatId(adminStore, env);
  const autoClub = isAutoChannelAccessEnabled(adminStore, env);

  const normTg = String(telegramId || '').trim().replace(/^tg_/i, '').toLowerCase();
  const member = Array.isArray(adminStore?.members)
    ? adminStore.members.find(
        (m) => String(m?.telegramId || '').trim().replace(/^tg_/i, '').toLowerCase() === normTg
      )
    : undefined;
  const assignedCurator =
    member?.assignedCuratorId && Array.isArray(adminStore?.curators)
      ? adminStore.curators.find((c) => c?.id === member.assignedCuratorId)
      : undefined;
  const curatorChatId = String(assignedCurator?.telegramChatId || '').trim();

  if (!autoClub && !curatorChatId) {
    return { ok: false, skipped: true, removedChats: [] };
  }

  if (action === 'grant') {
    if (!autoClub || !clubChatId) {
      return { ok: false, skipped: true, removedChats: [] };
    }
    const res = await createMemberChannelInviteLink({
      telegramId,
      memberName: memberName || member?.name || '',
      chatId: clubChatId,
      env,
      fetchImpl,
    });
    return {
      ok: res.ok,
      skipped: Boolean(res.skipped),
      inviteLink: res.inviteLink,
      removedChats: [],
      error: res.error,
    };
  }

  /** @type {string[]} */
  const removedChats = [];
  /** @type {string[]} */
  const errors = [];

  if (autoClub && clubChatId) {
    const clubRes = await removeMemberFromChannel({
      telegramId,
      chatId: clubChatId,
      env,
      fetchImpl,
    });
    if (clubRes.ok) removedChats.push(clubChatId);
    else if (!clubRes.skipped && clubRes.error) errors.push(clubRes.error);
  }

  if (curatorChatId && curatorChatId !== clubChatId) {
    const curRes = await removeMemberFromChannel({
      telegramId,
      chatId: curatorChatId,
      env,
      fetchImpl,
    });
    if (curRes.ok) removedChats.push(curatorChatId);
    else if (!curRes.skipped && curRes.error) errors.push(curRes.error);
  }

  return {
    ok: removedChats.length > 0 && errors.length === 0,
    skipped: removedChats.length === 0 && errors.length === 0,
    removedChats,
    error: errors.length > 0 ? errors.join('; ') : undefined,
  };
}
