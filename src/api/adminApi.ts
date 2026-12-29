import type {
  AdminLessonEntry,
  AdminMemberRecord,
  AppSettings,
  ChatSettings,
  CuratorEntry,
  CuratorWorkloadRow,
  StaffActor,
  StaffRole,
  StaffRosterEntry,
} from '../../api/_adminStore.d.ts';
import type { NotificationLogEntry } from '../../api/_notifications.d.ts';
import type { UnmatchedPaymentRecord, WebhookLogEntry } from '../../api/_subscriptionStore.d.ts';

import type { PracticeSubmission } from '../types/club';

export interface TechDiagnosticsPayload {
  storageBackend: 'postgres' | 'local_json';
  serverTimeIso: string;
  nodeVersion: string;
  envFlags: {
    databaseUrl: boolean;
    telegramBotToken: boolean;
    getcourseApiKey: boolean;
    getcourseWebhookSecret: boolean;
    kinescopeApiToken: boolean;
    kinescopeProjectId: boolean;
    enforceSubscription: boolean;
    enforceCohortStart: boolean;
    studentTestAccessEnv: boolean;
  };
  counts: {
    members: number;
    curators: number;
    staff: number;
    lessonsPublished: number;
    lessonsDraft: number;
    submissionsTotal: number;
    submissionsPending: number;
    subscriptionsTotal: number;
    subscriptionsActive: number;
    unmatchedPayments: number;
    notificationsSent: number;
    notificationsFailed: number;
    errorEvents: number;
  };
  recentNotifications: NotificationLogEntry[];
  recentErrors: Array<{
    id?: string;
    timestampIso?: string;
    telegramId?: string;
    payload?: Record<string, unknown>;
  }>;
}

export interface StaffMemberWithSub extends AdminMemberRecord {
  subscription: {
    status: string;
    orderId?: string | null;
    gcUserId?: string | null;
    lastEvent?: string | null;
    lastPaymentFailedAtIso?: string | null;
    updatedAtIso?: string | null;
    paidPeriodStartIso: string | null;
    paidUntilIso: string | null;
    accessUntilIso: string | null;
    nextBillingIso: string | null;
    autoRenewStatus: 'enabled' | 'disabled' | 'unknown';
    manualAccessOverride: {
      mode: 'grant' | 'revoke';
      untilIso: string | null;
      updatedBy: string;
      updatedAtIso: string;
      note?: string;
    } | null;
  } | null;
}

export interface AdminOverviewResponse {
  ok: boolean;
  actor?: StaffActor;
  members: StaffMemberWithSub[];
  submissions?: PracticeSubmission[];
  curators: CuratorEntry[];
  workload: CuratorWorkloadRow[];
  staff: StaffRosterEntry[];
  lessons: AdminLessonEntry[];
  chatSettings?: ChatSettings;
  appSettings?: AppSettings;
  techDiagnostics?: TechDiagnosticsPayload;
  unmatchedPayments: UnmatchedPaymentRecord[];
  webhookLogs?: WebhookLogEntry[];
  error?: string;
}

function getTelegramAuthMeta(): { initData: string; username: string } {
  if (typeof window === 'undefined') {
    return { initData: '', username: '' };
  }
  return {
    initData: window.Telegram?.WebApp?.initData || '',
    username: window.Telegram?.WebApp?.initDataUnsafe?.user?.username || '',
  };
}

function authHeaders(passcode: string, staffId?: string): Record<string, string> {
  const { initData, username } = getTelegramAuthMeta();
  return {
    'Content-Type': 'application/json',
    'x-staff-code': passcode,
    ...(staffId ? { 'x-staff-id': staffId } : {}),
    ...(initData ? { 'x-telegram-init-data': initData } : {}),
    ...(username ? { 'x-staff-username': username } : {}),
  };
}

export async function staffLoginApi(
  passcode: string,
  staffTelegramId?: string
): Promise<{ ok: boolean; actor?: StaffActor; error?: string }> {
  try {
    const { username } = getTelegramAuthMeta();
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffTelegramId),
      body: JSON.stringify({
        action: 'auth',
        passcode,
        staffTelegramId,
        ...(username ? { staffUsername: username } : {}),
      }),
    });
    const data = (await res.json()) as { ok?: boolean; actor?: StaffActor; error?: string };
    if (!res.ok || !data.ok || !data.actor) {
      return { ok: false, error: data.error || 'Неверный код доступа.' };
    }
    return { ok: true, actor: data.actor };
  } catch {
    return { ok: false, error: 'Сервер авторизации недоступен.' };
  }
}

export async function fetchAdminOverviewApi(
  passcode: string,
  staffId?: string,
  searchQuery?: string
): Promise<AdminOverviewResponse> {
  try {
    const q = searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : '';
    const res = await fetch(`/api/admin?resource=overview${q}`, {
      headers: authHeaders(passcode, staffId),
    });
    const data = (await res.json()) as AdminOverviewResponse;
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        members: [],
        curators: [],
        workload: [],
        staff: [],
        lessons: [],
        unmatchedPayments: [],
        error: data.error || 'Ошибка загрузки панели.',
      };
    }
    return data;
  } catch {
    return {
      ok: false,
      members: [],
      curators: [],
      workload: [],
      staff: [],
      lessons: [],
      unmatchedPayments: [],
      error: 'Сервер недоступен.',
    };
  }
}

export async function fetchPublishedLessonsApi(): Promise<AdminLessonEntry[]> {
  try {
    const res = await fetch('/api/admin?resource=lessons');
    if (!res.ok) return [];
    const data = (await res.json()) as { ok?: boolean; lessons?: AdminLessonEntry[] };
    return data.ok && Array.isArray(data.lessons) ? data.lessons : [];
  } catch {
    return [];
  }
}

export async function syncMemberProfileApi(payload: {
  telegramId: string;
  name?: string;
  username?: string;
  email?: string;
  goalLabel?: string;
  directionId?: string;
  supportPreference?: 'support' | 'self_paced';
  pointAStatus?: string;
  pointBStatus?: string;
  routeStatus?: string;
  routeSummary?: string;
  initialScores?: Record<string, number>;
  calculatedLevel?: 1 | 2 | 3;
  selectedLevel?: 1 | 2 | 3;
}): Promise<void> {
  if (typeof fetch === 'undefined') return;
  try {
    await fetch('/api/admin', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'upsert_member', ...payload }),
    });
  } catch {
    // Non-fatal offline sync
  }
}

export async function grantOrRevokeManualAccessApi(
  passcode: string,
  params: {
    memberTelegramId: string;
    name?: string;
    mode: 'grant' | 'revoke';
    untilIso?: string;
    note?: string;
  },
  staffId?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'manual_access', ...params }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    return res.ok && data.ok ? { ok: true } : { ok: false, error: data.error || 'Ошибка доступа.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function addCuratorApi(
  passcode: string,
  params: { id?: string; name: string; telegramId?: string; telegramChatLink?: string },
  staffId?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'add_curator', ...params }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Не удалось добавить куратора.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function assignCuratorApi(
  passcode: string,
  params: { memberTelegramId: string; curatorId: string; curatorChatLink?: string },
  staffId?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'assign_curator', ...params }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Не удалось перераспределить участницу.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function upsertLessonApi(
  passcode: string,
  lesson: Partial<AdminLessonEntry> & { id?: string },
  staffId?: string
): Promise<{ ok: boolean; lesson?: AdminLessonEntry; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'upsert_lesson', ...lesson }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      lesson?: AdminLessonEntry;
      error?: string;
    };
    return res.ok && data.ok
      ? { ok: true, lesson: data.lesson }
      : { ok: false, error: data.error || 'Не удалось сохранить урок.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function deleteLessonApi(
  passcode: string,
  lessonId: string,
  staffId?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'delete_lesson', lessonId }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Не удалось удалить урок.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function setStaffRoleApi(
  passcode: string,
  params: {
    telegramId: string;
    name: string;
    username?: string;
    role: StaffRole;
    curatorChatLink?: string;
  },
  staffId?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'set_staff_role', ...params }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Недостаточно прав (доступно только владельцу).' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function publishDiagnosticApi(
  passcode: string,
  params: {
    memberTelegramId: string;
    checkpoint: 'point_a' | 'point_b';
    expertScores: Record<string, number | null>;
    overrideLevel?: 1 | 2 | 3;
    priorityOrder?: string[];
    levelOverrides?: Record<string, 1 | 2 | 3>;
  },
  staffId?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'publish_diagnostic', ...params }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Не удалось опубликовать результат.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function updateAppSettingsApi(
  passcode: string,
  params: { studentTestAccessEnabled: boolean },
  staffId?: string
): Promise<{ ok: boolean; appSettings?: AppSettings; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'update_app_settings', ...params }),
    });
    const data = (await res.json()) as { ok?: boolean; appSettings?: AppSettings; error?: string };
    return res.ok && data.ok
      ? { ok: true, appSettings: data.appSettings }
      : { ok: false, error: data.error || 'Не удалось обновить настройку.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function setupTelegramWebhookApi(
  passcode: string,
  origin: string,
  staffId?: string
): Promise<{ ok: boolean; webhookUrl?: string; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'setup_telegram_webhook', origin }),
    });
    const data = (await res.json()) as { ok?: boolean; webhookUrl?: string; error?: string };
    return res.ok && data.ok
      ? { ok: true, webhookUrl: data.webhookUrl }
      : { ok: false, error: data.error || 'Не удалось подключить вебхук.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function runScheduledNotificationsApi(
  passcode: string,
  staffId?: string
): Promise<{
  ok: boolean;
  summary?: {
    pointBDueSent: number;
    upcomingAutochargeSent: number;
    accessEndedSent: number;
    skippedDuplicates: number;
  };
  error?: string;
}> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'run_scheduled_notifications' }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      summary?: {
        pointBDueSent: number;
        upcomingAutochargeSent: number;
        accessEndedSent: number;
        skippedDuplicates: number;
      };
      error?: string;
    };
    return res.ok && data.ok
      ? { ok: true, summary: data.summary }
      : { ok: false, error: data.error || 'Не удалось проверить уведомления.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function sendTestNotificationApi(
  passcode: string,
  params: { eventType: string; telegramId?: string; memberName?: string },
  staffId?: string
): Promise<{ ok: boolean; status?: string; error?: string | null }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'send_test_notification', ...params }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      status?: string;
      error?: string | null;
    };
    return {
      ok: Boolean(res.ok && data.ok),
      status: data.status,
      error: data.error ?? null,
    };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function fetchMemberChatLinksApi(telegramId: string): Promise<{
  ok: boolean;
  curatorName?: string;
  curatorChatLink?: string;
  clubChannelLink?: string;
  pointAStatus?: string;
  pointBStatus?: string;
  routeStatus?: string;
  expertScores?: Record<string, number | null>;
  pointBScores?: Record<string, number | null>;
  overrideLevel?: 1 | 2 | 3;
  priorityOrder?: string[];
  levelOverrides?: Record<string, 1 | 2 | 3>;
  diagnosticUpdatedAtIso?: string;
}> {
  if (typeof fetch === 'undefined' || !telegramId) return { ok: false };
  try {
    const res = await fetch(
      `/api/admin?resource=member_chats&telegramId=${encodeURIComponent(telegramId)}`
    );
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as {
      ok?: boolean;
      curatorName?: string;
      curatorChatLink?: string;
      clubChannelLink?: string;
      pointAStatus?: string;
      pointBStatus?: string;
      routeStatus?: string;
      expertScores?: Record<string, number | null>;
      pointBScores?: Record<string, number | null>;
      overrideLevel?: 1 | 2 | 3;
      priorityOrder?: string[];
      levelOverrides?: Record<string, 1 | 2 | 3>;
      diagnosticUpdatedAtIso?: string;
    };
    return data.ok ? { ok: true, ...data } : { ok: false };
  } catch {
    return { ok: false };
  }
}

export async function updateChatSettingsApi(
  passcode: string,
  payload: Partial<ChatSettings>,
  staffId?: string
): Promise<{ ok: boolean; chatSettings?: ChatSettings; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'update_chat_settings', ...payload }),
    });
    const data = (await res.json()) as { ok?: boolean; chatSettings?: ChatSettings; error?: string };
    return res.ok && data.ok
      ? { ok: true, chatSettings: data.chatSettings }
      : { ok: false, error: data.error || 'Не удалось сохранить настройки чатов.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function assignMemberChatLinksApi(
  passcode: string,
  params: { memberTelegramId: string; curatorChatLink?: string; clubChannelLink?: string },
  staffId?: string
): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'assign_member_chats', ...params }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    return res.ok && data.ok
      ? { ok: true }
      : { ok: false, error: data.error || 'Не удалось сохранить ссылки участницы.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function autoDistributeChatsApi(
  passcode: string,
  onlyUnassigned = false,
  staffId?: string
): Promise<{ ok: boolean; updatedCount?: number; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'auto_distribute_chats', onlyUnassigned }),
    });
    const data = (await res.json()) as { ok?: boolean; updatedCount?: number; error?: string };
    return res.ok && data.ok
      ? { ok: true, updatedCount: data.updatedCount }
      : { ok: false, error: data.error || 'Не удалось распределить участниц.' };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export interface KinescopeUnassignedVideo {
  videoId: string;
  title: string;
  description: string;
  durationSeconds?: number;
  status: string;
  embedUrl: string;
  playUrl: string;
  posterUrl?: string;
  createdAt?: string;
  folderId?: string;
  projectId?: string;
}

export type BroadcastAudience = 'active' | 'all' | 'waiting_point_a' | 'test_self';

export async function broadcastMessageApi(
  passcode: string,
  params: {
    text: string;
    audience: BroadcastAudience;
    includeClubButton?: boolean;
    dryRun?: boolean;
  },
  staffId?: string
): Promise<{
  ok: boolean;
  audience?: BroadcastAudience;
  totalRecipients?: number;
  sentCount?: number;
  failedCount?: number;
  errorsSample?: string[];
  error?: string;
}> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: authHeaders(passcode, staffId),
      body: JSON.stringify({ action: 'broadcast_message', ...params }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      audience?: BroadcastAudience;
      totalRecipients?: number;
      sentCount?: number;
      failedCount?: number;
      errorsSample?: string[];
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return { ok: false, error: data.error || 'Не удалось выполнить рассылку.' };
    }
    return {
      ok: true,
      audience: data.audience,
      totalRecipients: data.totalRecipients,
      sentCount: data.sentCount,
      failedCount: data.failedCount,
      errorsSample: data.errorsSample,
    };
  } catch {
    return { ok: false, error: 'Сервер недоступен.' };
  }
}

export async function fetchUnassignedKinescopeVideosApi(
  passcode: string,
  staffId?: string
): Promise<{ ok: boolean; videos: KinescopeUnassignedVideo[]; error?: string }> {
  try {
    const res = await fetch('/api/admin?resource=kinescope_unassigned', {
      headers: authHeaders(passcode, staffId),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      videos?: KinescopeUnassignedVideo[];
      error?: string;
    };
    if (!res.ok || !data.ok) {
      return {
        ok: false,
        videos: [],
        error: data.error || 'Не удалось загрузить нераспределённые видео из Kinescope.',
      };
    }
    return {
      ok: true,
      videos: Array.isArray(data.videos) ? data.videos : [],
    };
  } catch {
    return {
      ok: false,
      videos: [],
      error: 'Сервер недоступен.',
    };
  }
}
