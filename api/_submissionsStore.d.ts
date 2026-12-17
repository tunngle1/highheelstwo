export interface StoredStructuredFeedback {
  whatWorked: string;
  whatToImprove: string;
  nextStep: string;
}

export interface StoredSubmissionRecord {
  id: string;
  memberTelegramId: string;
  memberName: string;
  memberUsername?: string;
  type: 'diagnostic' | 'practice' | 'checkpoint' | 'point_b';
  disciplineId?: string;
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
  status:
    | 'not_submitted'
    | 'submitted'
    | 'in_review'
    | 'more_video_needed'
    | 'revision_needed'
    | 'approved';
  reviewStartedAt?: string;
  curatorName?: string;
  curatorFeedback?: string;
  curatorStructuredFeedback?: StoredStructuredFeedback;
  curatorTimecodes?: { time: string; note: string }[];
  reviewedAt?: string;
  updatedAtIso: string;
}

export interface SubmissionsStoreData {
  submissions: StoredSubmissionRecord[];
}

export interface NewSubmissionInput {
  id?: string;
  memberTelegramId: string;
  memberName?: string;
  memberUsername?: string;
  type: 'diagnostic' | 'practice' | 'checkpoint' | 'point_b';
  disciplineId?: string;
  lessonId?: string;
  weekNumber?: number;
  submittedAt?: string;
  videoTitle: string;
  videoSourceType: 'file' | 'link' | 'demo';
  videoUrl?: string;
  kinescopeVideoId?: string;
  kinescopeEmbedUrl?: string;
  kinescopePlayUrl?: string;
  kinescopeStatus?: string;
  posterUrl?: string;
  durationLabel?: string;
  memberComment: string;
}

export interface UpdateSubmissionInput {
  submissionId: string;
  action: 'start_review' | 'review' | 'refresh_video';
  curatorName?: string;
  decision?: 'approved' | 'revision_needed' | 'more_video_needed';
  feedback?: string;
  structuredFeedback?: StoredStructuredFeedback;
  timecodeNote?: string;
  videoMeta?: {
    embedUrl?: string;
    playUrl?: string;
    status?: string;
    posterUrl?: string;
  };
}

export function createEmptySubmissionsStore(): SubmissionsStoreData;

export function addSubmissionRecord(
  store: SubmissionsStoreData,
  input: NewSubmissionInput,
  now?: Date
): { store: SubmissionsStoreData; submission: StoredSubmissionRecord };

export function listSubmissions(
  store: SubmissionsStoreData,
  params?: { scope?: 'member' | 'curator'; telegramId?: string }
): StoredSubmissionRecord[];

export function updateSubmissionRecord(
  store: SubmissionsStoreData,
  params: UpdateSubmissionInput,
  now?: Date
): {
  found: boolean;
  store: SubmissionsStoreData;
  submission: StoredSubmissionRecord | null;
};

export function notifyCuratorTelegram(
  submission: StoredSubmissionRecord,
  env?: Record<string, string | undefined>,
  fetchImpl?: typeof fetch
): Promise<void>;

export function loadSubmissionsStore(): Promise<SubmissionsStoreData>;

export function saveSubmissionsStore(
  store: SubmissionsStoreData,
  changedSubmission?: StoredSubmissionRecord
): Promise<void>;
