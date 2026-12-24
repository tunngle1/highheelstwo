export type SubscriptionLifecycleStatus =
  | 'active'
  | 'past_due'
  | 'expired'
  | 'pending_renewal'
  | 'none';

export type AutoRenewStatus = 'enabled' | 'disabled' | 'unknown';

export interface ManualAccessOverride {
  mode: 'grant' | 'revoke';
  untilIso: string | null;
  updatedBy: string;
  updatedAtIso: string;
  note?: string;
}

export interface UnmatchedPaymentRecord {
  id: string;
  eventKey?: string;
  eventType: string;
  gcUserId?: string;
  email?: string;
  name?: string;
  orderId?: string;
  receivedAtIso: string;
  resolved: boolean;
  resolvedTelegramId?: string;
}

export interface SubscriptionRecord {
  id: string;
  telegramId?: string;
  gcUserId?: string;
  email?: string;
  phone?: string;
  name?: string;
  orderId?: string;
  status: SubscriptionLifecycleStatus;
  paidPeriodStartIso?: string;
  paidUntilIso?: string;
  accessUntilIso?: string;
  nextBillingIso?: string;
  autoRenewStatus?: AutoRenewStatus;
  graceUntilIso?: string;
  lastPaymentFailedAtIso?: string;
  manualAccessOverride?: ManualAccessOverride | null;
  processedEventKeys?: string[];
  lastEvent?: string;
  updatedAtIso: string;
}

export interface WebhookLogEntry {
  id: string;
  receivedAtIso: string;
  method: string;
  statusCode: number;
  ok: boolean;
  duplicate?: boolean;
  event?: string;
  rawEmail?: string;
  rawGcUserId?: string;
  rawOrderId?: string;
  rawTelegramId?: string;
  linkedTelegramId?: string;
  error?: string;
}

export interface SubscriptionStoreData {
  records: SubscriptionRecord[];
  unmatchedPayments?: UnmatchedPaymentRecord[];
  webhookLogs?: WebhookLogEntry[];
}

export interface TelegramInitDataVerification {
  valid: boolean;
  reason?: string;
  telegramId?: string;
  startParam?: string;
  user?: {
    id?: number;
    first_name?: string;
    last_name?: string;
    username?: string;
  } | null;
}

export function normalizeTelegramId(raw: unknown): string;
export function normalizeEmail(raw: unknown): string;
export function appendWebhookLog(
  store: SubscriptionStoreData,
  entry: Omit<WebhookLogEntry, 'id' | 'receivedAtIso'>,
  now?: Date
): SubscriptionStoreData;
export function listWebhookLogs(store: SubscriptionStoreData): WebhookLogEntry[];
export function formatRuDateLabel(iso?: string): string;
export function parseDateToIso(
  raw?: string | number,
  fallbackDaysAhead?: number,
  nowMs?: number
): string | undefined;
export function verifyTelegramInitData(
  initData: string,
  botToken: string,
  nowMs?: number
): TelegramInitDataVerification;
export function buildGetCourseCheckoutUrl(baseUrl: string | undefined, telegramId: string): string;
export function addOneMonthIso(startMs: number): string;
export function computeCohortAccess(
  now?: Date,
  env?: Record<string, string | undefined>
): {
  appOpenDate: string;
  appOpenIso: string;
  appOpenLabel: string;
  lessonsStartDate: string;
  lessonsStartIso: string;
  lessonsStartLabel: string;
  paidPeriodStartDate: string;
  paidPeriodStartIso: string;
  paidPeriodEndDate: string;
  paidPeriodEndIso: string;
  accessUntilDate: string;
  accessUntilIso: string;
  nextBillingDate: string;
  nextBillingIso: string;
  billingStartDate: string;
  billingStartLabel: string;
  cohortStartDate: string;
  cohortStartLabel: string;
  isAppLocked: boolean;
  isPreLaunch: boolean;
};
export function resolveEffectiveStatus(
  record: SubscriptionRecord | null | undefined,
  now?: Date
): SubscriptionLifecycleStatus;
export function createEmptyStore(): SubscriptionStoreData;
export function findSubscriptionByTelegramId(
  store: SubscriptionStoreData,
  telegramId: string
): SubscriptionRecord | null;
export function applyGetCourseEvent(
  store: SubscriptionStoreData,
  rawPayload: Record<string, unknown>,
  now?: Date
): { store: SubscriptionStoreData; record: SubscriptionRecord; duplicate: boolean };
export function applyManualAccessOverride(
  store: SubscriptionStoreData,
  params: {
    telegramId: string;
    mode: 'grant' | 'revoke';
    untilIso?: string | null;
    actorId: string;
    note?: string;
  },
  now?: Date
): { store: SubscriptionStoreData; record: SubscriptionRecord };
export function listUnmatchedPayments(store: SubscriptionStoreData): UnmatchedPaymentRecord[];
export function claimRecordForTelegram(
  store: SubscriptionStoreData,
  params: { telegramId: string; email?: string; claimCode?: string },
  now?: Date
): {
  claimed: boolean;
  reason?: string;
  store: SubscriptionStoreData;
  record: SubscriptionRecord | null;
};
export function registerPendingCheckout(
  store: SubscriptionStoreData,
  params: {
    telegramId?: string;
    email?: string;
    gcUserId?: string;
    orderId?: string;
    name?: string;
  },
  now?: Date
): {
  store: SubscriptionStoreData;
  record: SubscriptionRecord;
};
export function loadSubscriptionStore(): Promise<SubscriptionStoreData>;
export function saveSubscriptionStore(
  store: SubscriptionStoreData,
  changedRecord?: SubscriptionRecord
): Promise<void>;
