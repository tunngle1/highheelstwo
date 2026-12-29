export type StaffRole = 'member' | 'curator' | 'admin' | 'owner' | 'tech';

export interface AppSettings {
  studentTestAccessEnabled: boolean;
}

export interface StaffActor {
  telegramId: string;
  name: string;
  role: StaffRole;
  curatorId?: string;
}

export interface StaffRosterEntry {
  telegramId: string;
  name: string;
  username?: string;
  role: StaffRole;
  curatorId?: string;
  curatorChatLink?: string;
  updatedAtIso: string;
}

export interface CuratorEntry {
  id: string;
  name: string;
  telegramId?: string;
  username?: string;
  telegramChatLink: string;
  telegramChatId?: string;
  createdAtIso: string;
}

export interface ChatLinkPoolItem {
  id: string;
  title: string;
  link: string;
  curatorId?: string;
}

export interface ChatSettings {
  clubChannelLink: string;
  clubChannelChatId?: string;
  autoManageChannelAccess?: boolean;
  curatorChatPool: ChatLinkPoolItem[];
  autoDistributeEnabled: boolean;
}

export interface AdminMemberRecord {
  telegramId: string;
  name: string;
  username?: string;
  email?: string;
  goalLabel?: string;
  directionId?: string;
  supportPreference?: 'support' | 'self_paced';
  assignedCuratorId?: string;
  assignedCuratorName?: string;
  curatorChatLink?: string;
  clubChannelLink?: string;
  pointAStatus: string;
  pointBStatus: string;
  routeStatus?: string;
  routeSummary?: string;
  initialScores?: Record<string, number>;
  expertScores?: Record<string, number | null>;
  pointBScores?: Record<string, number | null>;
  calculatedLevel?: 1 | 2 | 3;
  selectedLevel?: 1 | 2 | 3;
  overrideLevel?: 1 | 2 | 3;
  priorityOrder?: string[];
  levelOverrides?: Record<string, 1 | 2 | 3>;
  diagnosticUpdatedAtIso?: string;
  updatedAtIso: string;
}

export interface AdminLessonEntry {
  id: string;
  skillId: string;
  internalLevel: 1 | 2 | 3;
  title: string;
  description: string;
  benefit: string;
  durationMinutes: number;
  instruction: string;
  coverUrl?: string;
  kinescopeVideoId?: string;
  kinescopeEmbedUrl?: string;
  publishStatus: 'draft' | 'published';
  accessType: 'route' | 'bonus' | 'choreography';
  publishedAtIso?: string;
  updatedAtIso: string;
}

export interface AdminStoreData {
  staff: StaffRosterEntry[];
  curators: CuratorEntry[];
  members: AdminMemberRecord[];
  lessons: AdminLessonEntry[];
  chatSettings?: ChatSettings;
  appSettings?: AppSettings;
}

export interface CuratorWorkloadRow {
  curatorId: string;
  name: string;
  telegramId?: string;
  username?: string;
  telegramChatLink: string;
  assignedMembersCount: number;
  incomingWorksCount: number;
  pendingQueueCount: number;
  pendingPointACount: number;
  pendingPointBCount: number;
}

export function stripUntouchedMockLessons(lessons: unknown): {
  cleaned: AdminLessonEntry[];
  removed: boolean;
};
export function createEmptyAdminStore(): AdminStoreData;
export function resolveStaffActor(
  store: AdminStoreData,
  params?: {
    passcode?: string;
    telegramId?: string;
    username?: string;
    env?: Record<string, string | undefined>;
  }
): StaffActor | null;
export function assertRole(actor: StaffActor | null | undefined, allowedRoles: StaffRole[]): void;
export function assertCuratorMemberAccess(
  store: AdminStoreData,
  actor: StaffActor,
  memberTelegramId: string
): boolean;
export function setStaffRole(
  store: AdminStoreData,
  actor: StaffActor,
  payload: {
    telegramId: string;
    name: string;
    username?: string;
    role: StaffRole;
    curatorId?: string;
    curatorChatLink?: string;
  },
  now?: Date
): { store: AdminStoreData; entry: StaffRosterEntry | null };
export function addCurator(
  store: AdminStoreData,
  actor: StaffActor,
  payload: {
    id?: string;
    name: string;
    telegramId?: string;
    username?: string;
    telegramChatLink?: string;
    telegramChatId?: string;
  },
  now?: Date
): { store: AdminStoreData; curator: CuratorEntry };
export function assignMemberToCurator(
  store: AdminStoreData,
  actor: StaffActor,
  payload: { memberTelegramId: string; curatorId: string; curatorChatLink?: string },
  now?: Date
): { store: AdminStoreData; member: AdminMemberRecord };
export function upsertMemberProfile(
  store: AdminStoreData,
  payload: Partial<AdminMemberRecord> & { telegramId: string },
  now?: Date
): { store: AdminStoreData; member: AdminMemberRecord | null };
export function listMembersForActor(
  store: AdminStoreData,
  actor: StaffActor,
  searchQuery?: string
): AdminMemberRecord[];
export function upsertLesson(
  store: AdminStoreData,
  actor: StaffActor,
  payload: Partial<AdminLessonEntry> & { id?: string },
  now?: Date
): { store: AdminStoreData; lesson: AdminLessonEntry };
export function deleteLesson(
  store: AdminStoreData,
  actor: StaffActor,
  lessonId: string
): { store: AdminStoreData; deletedId: string };
export function getCuratorWorkload(
  store: AdminStoreData,
  submissions?: Array<{ memberTelegramId: string; type: string; status: string }>
): CuratorWorkloadRow[];
export function updateChatSettings(
  store: AdminStoreData,
  actor: StaffActor,
  payload: Partial<ChatSettings>
): { store: AdminStoreData; chatSettings: ChatSettings };
export function assignMemberChatLinks(
  store: AdminStoreData,
  actor: StaffActor,
  payload: { memberTelegramId: string; curatorChatLink?: string; clubChannelLink?: string },
  now?: Date
): { store: AdminStoreData; member: AdminMemberRecord };
export function autoDistributeMemberChats(
  store: AdminStoreData,
  actor: StaffActor,
  payload?: { onlyUnassigned?: boolean },
  now?: Date
): { store: AdminStoreData; updatedCount: number };
export function normalizeStaffTgId(raw: unknown): string;
export function normalizeStaffUsername(raw: unknown): string;
export function reconcileStaffIdentity(
  store: AdminStoreData,
  params?: { telegramId?: string; username?: string }
): { store: AdminStoreData; changed: boolean };
export function updateAppSettings(
  store: AdminStoreData,
  actor: StaffActor,
  payload?: Partial<AppSettings>
): { store: AdminStoreData; appSettings: AppSettings };
export function loadAdminStore(): Promise<AdminStoreData>;
export function saveAdminStore(store: AdminStoreData): Promise<void>;
