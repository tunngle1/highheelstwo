export type MetricEventType =
  | 'payment_recorded'
  | 'first_login'
  | 'session_ping'
  | 'onboarding_started'
  | 'onboarding_step_viewed'
  | 'onboarding_step_completed'
  | 'onboarding_completed'
  | 'preliminary_route_created'
  | 'diagnostic_a_submitted'
  | 'diagnostic_a_published'
  | 'route_adjusted_on_initial_review'
  | 'lesson_assigned'
  | 'lesson_video_started'
  | 'lesson_video_segment'
  | 'lesson_marked_done'
  | 'diagnostic_b_submitted'
  | 'diagnostic_b_published'
  | 'month_completed'
  | 'weekly_survey_submitted'
  | 'action_error';

export interface MetricEvent {
  id: string;
  eventType: MetricEventType;
  telegramId: string;
  timestampIso: string;
  payload?: Record<string, unknown>;
}

export interface WeeklySurveyRecord {
  id: string;
  telegramId: string;
  weekNumber: number;
  clarity: number;
  usefulness: number;
  difficulty: 'too_easy' | 'just_right' | 'too_hard';
  support: 'not_enough' | 'just_right' | 'too_much';
  comment?: string;
  createdAtIso: string;
}

export interface MetricsStoreData {
  events: MetricEvent[];
  surveys: WeeklySurveyRecord[];
}

export interface ProductMetricsReport {
  generatedAtIso: string;
  totals: {
    paidUsers: number;
    paidOver7Days: number;
    membersCount: number;
    eventsCount: number;
    surveysCount: number;
  };
  block1Activation: {
    m1FirstWeekActivationPct: number | null;
    m1Numerator: number;
    m1Denominator: number;
    m1TargetLabel: string;
    m2FirstLoginPct: number | null;
    m2Count: number;
    m3OnboardingStartedPct: number | null;
    m3Count: number;
    m4OnboardingCompletedPct: number | null;
    m4Count: number;
    m5DiagnosticASubmittedPct: number | null;
    m5Count: number;
    m6DiagnosticACompletedPct: number | null;
    m6Count: number;
    m6PendingCount: number;
    m7OnboardingStepDropoff: Array<{
      step: number;
      reached: number;
      completed: number;
      dropped: number;
      dropoffPercent: number | null;
    }>;
  };
  block2ActivityContent: {
    m8LastActions: Array<{
      telegramId: string;
      name: string;
      lastLoginAt: string | null;
      lastLearningActionAt: string;
      inactivityTracked: boolean;
    }>;
    m9StartedLessonRoutePct: number | null;
    m9RouteStartersCount: number;
    m9BonusStartersCount: number;
    m10AvgWatchCompletionPct: number | null;
    m11FinishedWatch90Pct: number | null;
    m11FinishedWatchCount: number;
    m12MarkedLessonDonePct: number | null;
    m12MarkedDoneCount: number;
    m13RepeatViewsPct: number | null;
    m13RepeatViewsCount: number;
    m14AvgMonthProgressOf6Pct: number | null;
    m14AvgMonthProgressOfOpenPct: number | null;
    m15PointBSubmittedPct: number | null;
    m15PointBCount: number;
    m16MonthCompletedPct: number | null;
    m16MonthCompletedCount: number;
  };
  block3ResultMethodology: {
    m17ConfirmedGrowthPct: number | null;
    m17ConfirmedGrowthCount: number;
    m17CompletedMonthTotal: number;
    m17SkillDeltas: Array<{
      skillId: string;
      avgDelta: number | null;
      ratedPairs: number;
    }>;
    m17RouteAdjustmentPct: number | null;
    m17AdjustedCount: number;
    m17ReviewedCount: number;
    m17Breakdown: {
      priority: number;
      level: number;
      byReason: Record<string, number>;
    };
  };
  block4CuratorSupport: {
    m18SlaCompliancePct: number | null;
    m18OnTimeCount: number;
    m18DueCount: number;
    m18CuratorWorkload: Array<{
      curatorId: string;
      name: string;
      assignedMembers: number;
      incomingWorks: number;
      openQueue: number;
      pendingPointA: number;
    }>;
    m20FeedbackRequestsTotal: number;
    m20FeedbackRequestsClosed: number;
    m20FeedbackRequestsClosedPct: number | null;
    m20FeedbackRequestsByType: Array<{
      type: string;
      label: string;
      total: number;
      closed: number;
      closedPct: number | null;
    }>;
    m19SupportCompletenessPct: number | null;
    m19FulfilledCount: number;
    m19DueCount: number;
    m20FirstResponseMeanHours: number | null;
    m20FirstResponseMedianHours: number | null;
  };
  block5ProductQuality: {
    m21SurveyResponseRatePct: number | null;
    m21ClarityMean: number | null;
    m21UsefulnessMean: number | null;
    m21DifficultyDist: { too_easy: number; just_right: number; too_hard: number };
    m21SupportDist: { not_enough: number; just_right: number; too_much: number };
    m22UniqueErrorsCount: number;
    m22ErrorRatesByAction: Array<{
      action: string;
      failedCount: number;
      totalAttempts: number;
      failurePercent: number | null;
    }>;
  };
}

export function createEmptyMetricsStore(): MetricsStoreData;
export function mergeWatchedIntervals(
  intervals: Array<[number, number]>,
  durationSec: number
): Array<[number, number]>;
export function computeUniqueWatchedSeconds(
  intervals: Array<[number, number]>,
  durationSec: number
): number;
export function isLessonWatchCompleted(uniqueWatchedSec: number, durationSec: number): boolean;
export function computeMean(values: number[]): number | null;
export function computeMedian(values: number[]): number | null;
export function dedupeErrors(events: MetricEvent[]): MetricEvent[];
export function computeProductMetricsReport(input: {
  events: MetricEvent[];
  surveys?: WeeklySurveyRecord[];
  subscriptions?: Array<{
    telegramId?: string;
    status?: string;
    updatedAtIso?: string;
    paidPeriodStartIso?: string;
  }>;
  members?: Array<{
    telegramId: string;
    name?: string;
    assignedCuratorId?: string;
    pointAStatus?: string;
    pointBStatus?: string;
    expertScores?: Record<string, number | null>;
    pointBScores?: Record<string, number | null>;
  }>;
  submissions?: Array<{
    id: string;
    memberTelegramId: string;
    type: string;
    status: string;
    submittedAt?: string;
    reviewedAt?: string;
    createdAtIso?: string;
    updatedAtIso?: string;
  }>;
  curators?: Array<{ id: string; name: string }>;
  now?: Date;
}): ProductMetricsReport;
export function formatMetricsReportAsCsv(report: ProductMetricsReport): string;
export function loadMetricsStore(): Promise<MetricsStoreData>;
export function saveMetricsStore(store: MetricsStoreData): Promise<void>;
