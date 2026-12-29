import type { AdminStoreData } from './_adminStore.d.ts';

export interface ChannelInviteResult {
  ok: boolean;
  skipped?: boolean;
  inviteLink?: string;
  error?: string;
}

export interface ChannelRemovalResult {
  ok: boolean;
  skipped?: boolean;
  error?: string;
}

export interface SyncChannelAccessResult {
  ok: boolean;
  skipped?: boolean;
  inviteLink?: string;
  removedChats: string[];
  error?: string;
}

export function extractNumericTelegramUserId(telegramId: string | undefined | null): number | null;
export function resolveClubChannelChatId(
  adminStore: AdminStoreData | null | undefined,
  env?: Record<string, string | undefined>
): string;
export function isAutoChannelAccessEnabled(
  adminStore: AdminStoreData | null | undefined,
  env?: Record<string, string | undefined>
): boolean;
export function createMemberChannelInviteLink(params?: {
  telegramId?: string;
  memberName?: string;
  chatId?: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<ChannelInviteResult>;
export function removeMemberFromChannel(params?: {
  telegramId?: string;
  chatId?: string;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<ChannelRemovalResult>;
export function syncMemberChannelAccess(params: {
  action: 'grant' | 'revoke';
  telegramId: string;
  memberName?: string;
  adminStore?: AdminStoreData | null;
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
}): Promise<SyncChannelAccessResult>;
