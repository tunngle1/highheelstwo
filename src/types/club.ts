export type SkillId =
  | 'technique'
  | 'musicality'
  | 'plasticity'
  | 'strength'
  | 'expression'
  | 'improvisation';

export type DifficultyLevel = 1 | 2 | 3;

export type DirectionId =
  | 'heels_base'
  | 'stage_choreo'
  | 'sensual_flow'
  | 'freestyle_freedom';

export type SubscriptionStatus = 'active' | 'expired' | 'pending_renewal';

export type SubmissionStatus =
  | 'not_submitted'
  | 'submitted'
  | 'in_review'
  | 'revision_needed'
  | 'approved';

export type TabId = 'home' | 'explore' | 'schedule' | 'community' | 'profile';

export interface SkillMeta {
  id: SkillId;
  name: string;
  shortName: string;
  description: string;
  accentHex: string;
}

export interface DirectionOption {
  id: DirectionId;
  title: string;
  subtitle: string;
  targetProfile: Record<SkillId, number>;
  primarySkills: SkillId[];
}

export interface LessonChapter {
  timecode: string;
  title: string;
  durationSec: number;
}

export interface Lesson {
  id: string;
  skillId: SkillId;
  level: DifficultyLevel;
  levelLabel: string;
  title: string;
  subtitle: string;
  teacher: string;
  durationMinutes: number;
  bpm: string;
  heelsHeight: string;
  description: string;
  practiceTask: string;
  criteria: string[];
  chapters: LessonChapter[];
  visualTheme: 'noir' | 'hot_pink' | 'blush' | 'crimson' | 'lilac' | 'editorial_bw';
  issueCode: string;
}

export type LevelChangeSource =
  | 'onboarding_override'
  | 'video_diagnostic'
  | 'curator_recommendation'
  | 'cycle_completed'
  | 'admin_manual';

export interface DancerLevelInfo {
  id: DifficultyLevel;
  name: 'НОВИЧОК' | 'СРЕДНИЙ' | 'ПРОФИ';
  label: 'Новичок' | 'Средний' | 'Профи';
  rangeLabel: string;
  description: string;
  routeFocusBullets: string[];
}

export interface DancerLevelAssessment {
  skill_technique: number;
  skill_musicality: number;
  skill_plasticity: number;
  skill_strength: number;
  skill_emotions: number;
  skill_improvisation: number;
  average_skill_score: number;
  calculated_level: DifficultyLevel;
  selected_level: DifficultyLevel;
  level_was_changed: boolean;
  level_updated_at: string;
}

export interface LevelChangeHistoryEntry {
  id: string;
  previous_level: DifficultyLevel;
  new_level: DifficultyLevel;
  changed_by: string;
  changed_by_role: 'member' | 'curator' | 'admin' | 'system';
  changed_at: string;
  reason: string;
  source: LevelChangeSource;
}

export interface OnboardingData {
  completedAt: string;
  directionId: DirectionId;
  selectedGoals: string[];
  initialScores: Record<SkillId, number>;
  goal12Weeks: string;
  introVideoDeferred: boolean;
  levelAssessment: DancerLevelAssessment;
}

export interface RouteWeekPlan {
  weekNumber: number; // 1..12
  phase: 'Фундамент' | 'Развитие и связки' | 'Сцена и реализация';
  focusSkillId: SkillId;
  secondarySkillId: SkillId;
  assignedLessonIds: string[];
  weeklyMission: string;
  criteria: string[];
  adjustedByCurator?: boolean;
}

export interface CuratorRouteOverride {
  updatedAt: string;
  curatorName: string;
  note: string;
  priorityOrder: SkillId[];
  levelOverrides: Partial<Record<SkillId, DifficultyLevel>>;
  diagnosticScores?: Record<SkillId, number>;
}

export interface PersonalRoute {
  cycleNumber: number;
  startedAt: string;
  targetEndDate: string;
  currentWeek: number;
  baseLevel: DifficultyLevel;
  isPreliminary?: boolean;
  curatorDiagnosticScores?: Record<SkillId, number>;
  gapCompensatedSkills: SkillId[];
  prioritySkills: SkillId[];
  recommendedLevels: Record<SkillId, DifficultyLevel>;
  weeks: RouteWeekPlan[];
  curatorOverride?: CuratorRouteOverride;
  algorithmVersion: string;
}

export interface PracticeSubmission {
  id: string;
  type: 'diagnostic' | 'practice';
  lessonId?: string;
  weekNumber?: number;
  attemptNumber: number;
  submittedAt: string;
  videoTitle: string;
  videoSourceType: 'file' | 'link' | 'demo';
  videoUrl?: string;
  durationLabel: string;
  memberComment: string;
  status: SubmissionStatus;
  curatorName?: string;
  curatorFeedback?: string;
  curatorTimecodes?: { time: string; note: string }[];
  reviewedAt?: string;
  skillGainDelta?: Partial<Record<SkillId, number>>;
}

export interface CompletedCycleArchive {
  cycleNumber: number;
  startedAt: string;
  completedAt: string;
  goal12Weeks: string;
  startScores: Record<SkillId, number>;
  endScores: Record<SkillId, number>;
  approvedSubmissionsCount: number;
  watchedLessonsCount: number;
  curatorSummary: string;
}

export interface ClubEvent {
  id: string;
  title: string;
  host: string;
  category: 'Эфир с Кристиной' | 'Разбор куратора' | 'Мастер-класс' | 'Встреча набора';
  dateLabel: string;
  dayShort: string;
  dayNumber: string;
  time: string;
  format: string;
  spotsTotal: number;
  spotsBooked: number;
  description: string;
  visualTheme: 'noir' | 'hot_pink' | 'crimson' | 'lilac';
}

export interface CommunityComment {
  id: string;
  authorName: string;
  authorHandle: string;
  role: 'Участница' | 'Куратор' | 'Кристина';
  text: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorName: string;
  authorHandle: string;
  authorBadge: string;
  isPinned?: boolean;
  publishedAt: string;
  category: 'Анонс' | 'Практика' | 'Вдохновение' | 'Backstage';
  text: string;
  visualTheme?: 'noir' | 'hot_pink' | 'blush' | 'crimson' | 'lilac';
  visualCaption?: string;
  likesCount: number;
  likedByMe: boolean;
  comments: CommunityComment[];
}

export interface ClubMediaItem {
  id: string;
  type: 'podcast' | 'replay' | 'bonus';
  title: string;
  speaker: string;
  duration: string;
  publishedAt: string;
  description: string;
  theme: 'noir' | 'hot_pink' | 'lilac' | 'crimson';
  available: boolean;
}

export interface MoodboardItem {
  id: string;
  category: 'Heels' | 'Choreo' | 'Looks' | 'Music' | 'Backstage';
  title: string;
  subtitle: string;
  quote?: string;
  aspect: 'tall' | 'square' | 'wide';
  theme: 'noir' | 'hot_pink' | 'blush' | 'crimson' | 'lilac' | 'editorial_bw';
}

export interface CuratorMessage {
  id: string;
  sender: 'member' | 'curator';
  senderName: string;
  text: string;
  timestamp: string;
}

export interface ClubNotification {
  id: string;
  title: string;
  body: string;
  category: 'check' | 'event' | 'route' | 'club';
  createdAt: string;
  read: boolean;
  targetTab?: TabId;
}

export interface CuratorRosterItem {
  id: string;
  level: DifficultyLevel;
  name: string;
  handle: string;
  groupLabel: string;
  chatLink: string;
  capacity: number;
  scaleCapacity: number;
  assignedMembers: number;
  activeMembers: number;
  incomingChecks: number;
  reviewedChecks: number;
  pendingDiagnostics: number;
  pendingPractices: number;
  avgFeedbackHours: number;
  overdueCount: number;
  slaHours: number;
}

export interface TelegramUserProfile {
  telegramId: string;
  username: string;
  firstName: string;
  lastName: string;
  cohortNumber: number; // e.g., 42 из 150
  cohortTotal: number; // 150
  launchDateLabel: string; // 20 декабря 2026
  subscriptionStatus: SubscriptionStatus;
  subscriptionValidUntil: string;
  curatorName: string;
  curatorHandle: string;
  curatorGroupLabel?: string;
  curatorChatLink: string;
  communityChatLink: string;
}

export interface MemberState {
  isAuthenticated: boolean;
  user: TelegramUserProfile | null;
  onboarding: OnboardingData | null;
  route: PersonalRoute | null;
  confirmedScores: Record<SkillId, number>;
  watchedLessonIds: string[];
  savedLessonIds: string[];
  savedMoodboardIds: string[];
  bookedEventIds: string[];
  submissions: PracticeSubmission[];
  levelHistory: LevelChangeHistoryEntry[];
  notifications: ClubNotification[];
  curatorMessages: CuratorMessage[];
  completedCycles: CompletedCycleArchive[];
  posts: CommunityPost[];
}
