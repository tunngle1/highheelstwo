export type SkillId =
  | 'technique'
  | 'musicality'
  | 'plasticity'
  | 'strength'
  | 'expression'
  | 'improvisation';

export type DifficultyLevel = 1 | 2 | 3;

export type DirectionId =
  | 'teacher'
  | 'freestyler'
  | 'soul_dance'
  | 'choreographer'
  | 'artist';

export type LegacyDirectionId =
  | 'organizer'
  | 'heels_base'
  | 'stage_choreo'
  | 'sensual_flow'
  | 'freestyle_freedom';

export type SubscriptionStatus =
  | 'active'
  | 'past_due'
  | 'expired'
  | 'pending_renewal'
  | 'none';

export type DanceStatus =
  | 'beginner_dancer'
  | 'continuing_dancer'
  | 'beginner_teacher'
  | 'active_teacher';

export type LegacyDanceStatus = 'beginner' | 'continuing' | 'teacher';

export type SubmissionStatus =
  | 'not_submitted'
  | 'submitted'
  | 'in_review'
  | 'more_video_needed'
  | 'revision_needed'
  | 'approved';

export type TabId = 'home' | 'route' | 'lessons' | 'club' | 'profile';

export type StaffRole = 'member' | 'curator' | 'admin' | 'owner' | 'tech';

export type SupportPreference = 'support' | 'self_paced';

export type AutoRenewStatus = 'enabled' | 'disabled' | 'unknown';

export type ExpertSkillScores = Partial<Record<SkillId, number | null>>;

export interface LessonCatalogEntry {
  id: string;
  skillId: SkillId;
  internalLevel: DifficultyLevel;
  title: string;
  description: string;
  benefit: string;
  durationMinutes: number;
  instruction: string;
  coverUrl?: string;
  kinescopeVideoId?: string;
  publishStatus: 'draft' | 'published';
  accessType: 'route' | 'bonus';
  updatedAtIso: string;
}

export interface WeeklySurveyResponse {
  id: string;
  telegramId: string;
  weekNumber: number;
  clarity: number; // 1..5
  usefulness: number; // 1..5
  difficulty: 'too_easy' | 'just_right' | 'too_hard';
  support: 'not_enough' | 'just_right' | 'too_much';
  comment?: string;
  createdAtIso: string;
}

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
  image: string;
  targetProfile: Record<SkillId, number>;
  primarySkills: SkillId[];
}

export interface GoalOption {
  id: string;
  label: string;
  isRoutable: boolean;
  recommendedDirections: DirectionId[];
  skillWeights: Record<SkillId, number>;
}

export interface WishOption {
  id: string;
  label: string;
  skillIds: SkillId[];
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
  accessType?: 'route' | 'bonus' | 'choreography';
}

export interface ChoreoRoutineItem {
  id: string;
  kind: 'choreo' | 'routine';
  title: string;
  subtitle: string;
  durationMinutes: number;
  levelLabel: string;
  image: string;
  teacher: string;
  bpm: string;
  description: string;
  lessonId?: string;
}

export interface LessonWatchMetric {
  lessonId: string;
  openedCount: number;
  maxWatchPercent: number;
  totalWatchSeconds: number;
  lastWatchedAt: string;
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
  memberName?: string;
  danceStatus?: DanceStatus;
  directionId: DirectionId;
  secondaryDirectionId?: DirectionId | null;
  primaryGoalId?: string;
  primaryGoal?: string;
  selectedGoals: string[];
  selectedQualities?: string[];
  selectedFeelings?: string[];
  supportPreference?: SupportPreference;
  initialScores: Record<SkillId, number>;
  goal12Weeks: string;
  introVideoDeferred: boolean;
  levelAssessment: DancerLevelAssessment;
}

export interface RouteWeekPlan {
  weekNumber: number; // 1..4
  blockNumber: 1 | 2 | 3;
  isCheckpointWeek: boolean;
  unlockDateLabel: string;
  checkpointTitle?: string;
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
  pointBScores?: Record<SkillId, number>;
}

export interface PersonalRoute {
  cycleNumber: number;
  startedAt: string;
  targetEndDate: string;
  currentWeek: number;
  baseLevel: DifficultyLevel;
  isPreliminary?: boolean;
  methodologyStatus: 'preliminary_demo' | 'curator_confirmed';
  scoreSource?: 'self_assessment' | 'expert_point_a';
  expertDiagnosticScores?: ExpertSkillScores;
  curatorDiagnosticScores?: Record<SkillId, number>;
  pointBScores?: Record<SkillId, number>;
  pointBCompletedAtIso?: string;
  adjustedOnInitialReview?: boolean;
  adjustmentReasons?: string[];
  gapCompensatedSkills: SkillId[];
  strongestSkills?: SkillId[];
  priorityScores?: Record<SkillId, number>;
  prioritySkills: SkillId[];
  recommendedLevels: Record<SkillId, DifficultyLevel>;
  weeks: RouteWeekPlan[];
  curatorOverride?: CuratorRouteOverride;
  algorithmVersion: string;
}

export interface CuratorStructuredFeedback {
  whatWorked: string;
  whatToImprove: string;
  nextStep: string;
}

export interface PracticeSubmission {
  id: string;
  memberTelegramId?: string;
  memberName?: string;
  memberUsername?: string;
  type: 'diagnostic' | 'practice' | 'checkpoint' | 'point_b';
  disciplineId?: SkillId;
  lessonId?: string;
  weekNumber?: number;
  attemptNumber: number;
  submittedAt: string;
  videoTitle: string;
  videoSourceType: 'file' | 'link' | 'demo';
  videoUrl?: string;
  kinescopeVideoId?: string;
  kinescopeEmbedUrl?: string;
  kinescopePlayUrl?: string;
  kinescopeStatus?: string;
  posterUrl?: string;
  durationLabel: string;
  memberComment: string;
  status: SubmissionStatus;
  reviewStartedAt?: string;
  curatorName?: string;
  curatorFeedback?: string;
  curatorStructuredFeedback?: CuratorStructuredFeedback;
  curatorTimecodes?: { time: string; note: string }[];
  expertScores?: ExpertSkillScores;
  publishedAtIso?: string;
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
  monthShort?: string;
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
  photoUrl?: string;
  email?: string;
  gcUserId?: string;
  cohortNumber: number; // e.g., 42 из 150
  cohortTotal: number; // 150
  launchDateLabel: string; // 20 декабря 2026
  tariffLabel: string; // Единый стартовый тариф
  subscriptionStatus: SubscriptionStatus;
  subscriptionValidUntil: string;
  paidPeriodStartIso?: string;
  paidUntilIso?: string;
  accessUntilIso?: string;
  nextBillingIso?: string;
  autoRenewStatus?: AutoRenewStatus;
  graceUntilLabel?: string;
  checkoutUrl?: string;
  apiCheckoutEnabled?: boolean;
  supportUrl?: string;
  manageSubscriptionUrl?: string;
  appOpenDate?: string;
  appOpenIso?: string;
  appOpenLabel?: string;
  lessonsStartDate?: string;
  lessonsStartLabel?: string;
  billingStartDate?: string;
  billingStartLabel?: string;
  cohortStartDate?: string;
  cohortStartLabel?: string;
  isAppLocked?: boolean;
  isPreLaunch?: boolean;
  subscriptionEnforced?: boolean;
  staffRole?: StaffRole;
  studentTestAccessEnabled?: boolean;
  manualAccessGranted?: boolean;
  assignedCuratorId?: string;
  assignedCuratorName?: string;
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
  lessonWatchMetrics: Record<string, LessonWatchMetric>;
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
