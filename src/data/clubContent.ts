import {
  ClubEvent,
  ClubMediaItem,
  ClubNotification,
  CommunityPost,
  CuratorMessage,
  CuratorRosterItem,
  DifficultyLevel,
  MoodboardItem,
  PracticeSubmission,
  TelegramUserProfile,
} from '../types/club';

export const CURATORS_BY_LEVEL: Record<DifficultyLevel, CuratorRosterItem> = {
  1: {
    id: 'cur-lvl-1',
    level: 1,
    name: 'Куратор клуба',
    handle: '',
    groupLabel: 'Группа Ур. 1 · База',
    chatLink: 'https://t.me/highheelsclub_support',
    capacity: 50,
    scaleCapacity: 30,
    assignedMembers: 0,
    activeMembers: 0,
    incomingChecks: 0,
    reviewedChecks: 0,
    pendingDiagnostics: 0,
    pendingPractices: 0,
    avgFeedbackHours: 0,
    overdueCount: 0,
    slaHours: 24,
  },
  2: {
    id: 'cur-lvl-2',
    level: 2,
    name: 'Куратор клуба',
    handle: '',
    groupLabel: 'Группа Ур. 2 · Усложнённый',
    chatLink: 'https://t.me/highheelsclub_support',
    capacity: 50,
    scaleCapacity: 30,
    assignedMembers: 0,
    activeMembers: 0,
    incomingChecks: 0,
    reviewedChecks: 0,
    pendingDiagnostics: 0,
    pendingPractices: 0,
    avgFeedbackHours: 0,
    overdueCount: 0,
    slaHours: 24,
  },
  3: {
    id: 'cur-lvl-3',
    level: 3,
    name: 'Куратор клуба',
    handle: '',
    groupLabel: 'Группа Ур. 3 · PRO',
    chatLink: 'https://t.me/highheelsclub_support',
    capacity: 50,
    scaleCapacity: 30,
    assignedMembers: 0,
    activeMembers: 0,
    incomingChecks: 0,
    reviewedChecks: 0,
    pendingDiagnostics: 0,
    pendingPractices: 0,
    avgFeedbackHours: 0,
    overdueCount: 0,
    slaHours: 24,
  },
};

export interface CuratorMemberQueueRow {
  id: string;
  memberName: string;
  handle: string;
  level: DifficultyLevel;
  curatorName: string;
  lastFeedbackAt: string;
  unreviewedTasks: number;
  diagnosticStatus: 'Подтверждена' | 'Ожидает проверки' | 'Не отправлена';
}

export const CURATOR_MEMBER_QUEUE_DEMO: CuratorMemberQueueRow[] = [];

export const SINGLE_TARIFF_LABEL = 'Базовый тариф · кураторское сопровождение';

export interface LessonRetentionStat {
  lessonId: string;
  title: string;
  uniqueViewers: number;
  starts: number;
  avgWatchPercent: number;
  completedOver80: number;
  manualMarks: number;
}

export const DEMO_LESSON_RETENTION_STATS: LessonRetentionStat[] = [];

export const CLUB_EVENTS: ClubEvent[] = [];

export const INITIAL_COMMUNITY_POSTS: CommunityPost[] = [];

export const CLUB_MEDIA_LIBRARY: ClubMediaItem[] = [];

export const MOODBOARD_ITEMS: MoodboardItem[] = [];

export const DEMO_EXISTING_USER: TelegramUserProfile = {
  telegramId: '',
  username: '',
  firstName: 'Участница',
  lastName: '',
  cohortNumber: 1,
  cohortTotal: 150,
  launchDateLabel: '11 января 2027',
  tariffLabel: SINGLE_TARIFF_LABEL,
  subscriptionStatus: 'none',
  subscriptionValidUntil: 'Подписка не активна',
  curatorName: 'Куратор клуба',
  curatorHandle: '',
  curatorGroupLabel: '',
  curatorChatLink: 'https://t.me/highheelsclub_support',
  communityChatLink: 'https://t.me/highheelsclub_cohort1',
};

export const DEMO_INITIAL_SUBMISSIONS: PracticeSubmission[] = [];

export const DEMO_NOTIFICATIONS: ClubNotification[] = [];

export const DEMO_CURATOR_MESSAGES: CuratorMessage[] = [];
