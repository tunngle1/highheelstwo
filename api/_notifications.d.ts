export type NotificationEventType =
  | 'welcome'
  | 'payment_confirmed'
  | 'renewal_confirmed'
  | 'autorenew_disabled'
  | 'early_access_opened'
  | 'point_a_uploaded_member'
  | 'point_a_uploaded_curator'
  | 'curator_new_video'
  | 'video_reupload_requested'
  | 'lesson_reviewed'
  | 'route_confirmed'
  | 'learning_opened'
  | 'point_b_due'
  | 'point_b_published'
  | 'upcoming_autocharge'
  | 'access_expiring_soon'
  | 'autocharge_failed'
  | 'access_ended';

export interface NotificationLogEntry {
  id: string;
  eventKey: string;
  eventType: NotificationEventType;
  telegramId: string;
  text: string;
  status: 'queued' | 'sent' | 'dry_log' | 'failed';
  error?: string;
  createdAtIso: string;
}

export interface NotificationStoreData {
  events: NotificationLogEntry[];
}

export interface NotificationContext {
  memberName?: string;
  paidUntilLabel?: string;
  accessUntilLabel?: string;
  nextBillingLabel?: string;
  learningStartDate?: string;
  videoLabel?: string;
  videoTitle?: string;
  videoLink?: string;
  reason?: string;
  decision?: 'approved' | 'revision_needed' | 'more_video_needed';
  miniAppUrl?: string;
  supportUrl?: string;
  clubChannelUrl?: string;
  manageSubscriptionUrl?: string;
  now?: Date;
}

export interface DispatchNotificationParams {
  eventKey: string;
  eventType: NotificationEventType;
  telegramId: string;
  text?: string;
  status?: 'queued' | 'sent' | 'dry_log' | 'failed';
  context?: NotificationContext;
}

export function createEmptyNotificationStore(): NotificationStoreData;
export function buildNotificationText(
  eventType: NotificationEventType,
  context?: NotificationContext
): string;
export function buildNotificationButtons(
  eventType: NotificationEventType,
  context?: NotificationContext
): Array<Array<{ text: string; url: string }>>;
export function recordNotificationEvent(
  store: NotificationStoreData,
  params: DispatchNotificationParams,
  now?: Date
): {
  store: NotificationStoreData;
  entry: NotificationLogEntry;
  deduplicated: boolean;
};
export function loadNotificationStore(): Promise<NotificationStoreData>;
export function saveNotificationStore(
  store: NotificationStoreData,
  changedEntry?: NotificationLogEntry
): Promise<void>;
export function dispatchNotification(params: DispatchNotificationParams): Promise<{
  sent: boolean;
  deduplicated: boolean;
  skippedReason?: string;
  error?: string;
  entry: NotificationLogEntry;
}>;
export function listNotificationLog(): Promise<NotificationLogEntry[]>;
export function sendDirectTelegramMessage(params: {
  telegramId: string;
  text: string;
  includeOpenClubButton?: boolean;
  miniAppUrl?: string;
}): Promise<{ ok: boolean; error?: string; skippedReason?: string }>;
export function runScheduledNotifications(params: {
  subscriptions: Array<unknown>;
  members: Array<unknown>;
  adminStore?: unknown;
  resolveEffectiveStatus: (record: unknown, now?: Date) => string;
  now?: Date;
}): Promise<{
  pointBDueSent: number;
  upcomingAutochargeSent: number;
  accessEndedSent: number;
  skippedDuplicates: number;
}>;
