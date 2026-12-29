import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Film,
  Lock,
  LogOut,
  Megaphone,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Server,
  Shield,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import type { AdminLessonEntry, StaffRole } from '../../api/_adminStore.d.ts';
import type { ProductMetricsReport } from '../../api/_metricsStore.d.ts';
import {
  addCuratorApi,
  assignCuratorApi,
  assignMemberChatLinksApi,
  autoDistributeChatsApi,
  broadcastMessageApi,
  deleteLessonApi,
  fetchAdminOverviewApi,
  fetchUnassignedKinescopeVideosApi,
  grantOrRevokeManualAccessApi,
  publishDiagnosticApi,
  runScheduledNotificationsApi,
  sendTestNotificationApi,
  setStaffRoleApi,
  setupTelegramWebhookApi,
  staffLoginApi,
  updateAppSettingsApi,
  updateChatSettingsApi,
  upsertLessonApi,
  type AdminOverviewResponse,
  type BroadcastAudience,
  type KinescopeUnassignedVideo,
  type StaffMemberWithSub,
} from '../api/adminApi';
import { downloadMetricsCsv, fetchMetricsReport } from '../api/metricsApi';
import {
  setActiveStaffContext,
  updateSubmissionOnServer,
  uploadVideoToKinescope,
} from '../api/videoUploadApi';
import { DIRECTIONS, SKILLS, SKILL_MAP } from '../data/lessons';
import type {
  CuratorMessage,
  DancerLevelAssessment,
  DifficultyLevel,
  ExpertSkillScores,
  LessonWatchMetric,
  LevelChangeHistoryEntry,
  LevelChangeSource,
  OnboardingData,
  PersonalRoute,
  PracticeSubmission,
  SkillId,
  SupportPreference,
  TelegramUserProfile,
} from '../types/club';

interface CuratorDrawerProps {
  open: boolean;
  displayMode?: 'page' | 'modal';
  initialMode?: 'chat' | 'studio' | 'stats';
  allowStaffTabs?: boolean;
  overrideStaffSession?: { role: StaffRole; passcode: string } | null;
  onStaffSessionChange?: (session: { role: StaffRole; passcode: string } | null) => void;
  onSwitchToStudentView?: () => void;
  user: TelegramUserProfile;
  onboarding?: OnboardingData | null;
  route: PersonalRoute | null;
  supportPreference?: SupportPreference;
  levelAssessment?: DancerLevelAssessment | null;
  initialScores?: Record<SkillId, number>;
  watchedLessonIds?: string[];
  lessonWatchMetrics?: Record<string, LessonWatchMetric>;
  messages?: CuratorMessage[];
  submissions: PracticeSubmission[];
  onClose: () => void;
  onCatalogUpdated?: () => void;
  onSyncSubmission?: (sub: PracticeSubmission) => void;
  onSendMessage?: (text: string) => void;
  onStartReview?: (submissionId: string) => void;
  onReviewSubmission?: (params: {
    submissionId: string;
    decision: 'approved' | 'revision_needed' | 'more_video_needed';
    feedback: string;
    structuredFeedback?: { whatWorked: string; whatToImprove: string; nextStep: string };
    timecodeNote?: string;
  }) => void;
  onPublishExpertDiagnostic?: (
    expertScores: ExpertSkillScores,
    options?: {
      targetCheckpoint?: 'point_a' | 'point_b';
      priorityOrder?: SkillId[];
      levelOverrides?: Partial<Record<SkillId, DifficultyLevel>>;
      adjustmentReasons?: string[];
      overrideLevel?: DifficultyLevel;
    }
  ) => void;
  onUpdateRoute?: (params: {
    priorityOrder: SkillId[];
    levelOverrides: Partial<Record<SkillId, DifficultyLevel>>;
    diagnosticScores?: Record<SkillId, number>;
    pointBScores?: Record<SkillId, number>;
    note: string;
  }) => void;
  onChangeMemberLevel?: (params: {
    newLevel: DifficultyLevel;
    source: LevelChangeSource;
    reason: string;
    changedBy: string;
    changedByRole: 'member' | 'curator' | 'admin';
    serverAssessment?: DancerLevelAssessment;
    serverHistory?: LevelChangeHistoryEntry[];
  }) => void;
}

type StudioTab =
  | 'lessons'
  | 'members'
  | 'curators'
  | 'reviews'
  | 'metrics'
  | 'broadcast'
  | 'roles'
  | 'tech';

const LEVEL_LABELS: Record<1 | 2 | 3, string> = {
  1: 'Новичок',
  2: 'Средний',
  3: 'Профи',
};

const ROLE_LABELS: Record<StaffRole, string> = {
  owner: 'Владелец',
  tech: 'Тех. специалист',
  admin: 'Администратор',
  curator: 'Куратор',
  member: 'Участница',
};

const ROLE_WORKSPACE_META: Record<
  Exclude<StaffRole, 'member'>,
  {
    title: string;
    subtitle: string;
    defaultTab: StudioTab;
    iconClass: string;
    badgeClass: string;
  }
> = {
  curator: {
    title: 'Кабинет куратора',
    subtitle: 'Мои ученицы · проверка видео · маршруты',
    defaultTab: 'reviews',
    iconClass: 'bg-[#E91E78] text-white',
    badgeClass: 'bg-[#FCD6E7] text-[#B8135C]',
  },
  admin: {
    title: 'Кабинет администратора',
    subtitle: 'Участницы · уроки · кураторы и чаты',
    defaultTab: 'members',
    iconClass: 'bg-[#111111] text-[#FF8DC7]',
    badgeClass: 'bg-[#F3E8FF] text-[#6B21A8]',
  },
  owner: {
    title: 'Кабинет владельца',
    subtitle: 'Показатели клуба · команда · управление',
    defaultTab: 'metrics',
    iconClass: 'bg-[#111111] text-[#FBBF24]',
    badgeClass: 'bg-[#FEF3C7] text-[#92400E]',
  },
  tech: {
    title: 'Тех. кабинет',
    subtitle: 'Интеграции · бот · вебхуки · диагностика',
    defaultTab: 'tech',
    iconClass: 'bg-[#312E81] text-[#A5B4FC]',
    badgeClass: 'bg-[#E0E7FF] text-[#3730A3]',
  },
};

function normTg(raw?: string | null): string {
  return String(raw || '').trim().replace(/^tg_/i, '').toLowerCase();
}

function resolveMemberEffectiveLevel(m: {
  overrideLevel?: number | null;
  selectedLevel?: number | null;
  calculatedLevel?: number | null;
  initialScores?: Record<string, number>;
}): DifficultyLevel | null {
  if (m.overrideLevel === 1 || m.overrideLevel === 2 || m.overrideLevel === 3) {
    return m.overrideLevel;
  }
  if (m.selectedLevel === 1 || m.selectedLevel === 2 || m.selectedLevel === 3) {
    return m.selectedLevel;
  }
  if (m.calculatedLevel === 1 || m.calculatedLevel === 2 || m.calculatedLevel === 3) {
    return m.calculatedLevel;
  }
  if (m.initialScores) {
    const vals = Object.values(m.initialScores).filter((v) => typeof v === 'number');
    if (vals.length > 0) {
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      return avg < 4 ? 1 : avg < 8 ? 2 : 3;
    }
  }
  return null;
}

const SUB_STATUS_LABELS: Record<string, { label: string; className: string }> = {
  active: { label: 'Активна', className: 'bg-[#E3F9E5] text-[#1E6B38]' },
  past_due: { label: 'Льготный период', className: 'bg-[#FEF3C7] text-[#92400E]' },
  expired: { label: 'Истекла', className: 'bg-[#FEE2E2] text-[#991B1B]' },
  pending_renewal: { label: 'Ожидает продления', className: 'bg-[#EDE9FE] text-[#5B21B6]' },
  none: { label: 'Нет подписки', className: 'bg-[#F3F4F6] text-[#4B5563]' },
};

function createEmptyExpertScores(): ExpertSkillScores {
  return {
    technique: null,
    musicality: null,
    plasticity: null,
    strength: null,
    expression: null,
    improvisation: null,
  };
}

function createBlankLessonDraft(): AdminLessonEntry {
  return {
    id: '',
    skillId: 'technique',
    internalLevel: 1,
    title: '',
    description: '',
    benefit: '',
    durationMinutes: 8,
    instruction: '',
    coverUrl: '',
    kinescopeVideoId: '',
    kinescopeEmbedUrl: '',
    publishStatus: 'draft',
    accessType: 'route',
    updatedAtIso: new Date().toISOString(),
  };
}

function formatDateShort(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
}

function resolvePreviewEmbedUrl(videoId?: string, embedUrl?: string): string {
  const cleanEmbed = (embedUrl || '').trim();
  if (cleanEmbed.startsWith('http://') || cleanEmbed.startsWith('https://')) return cleanEmbed;
  const cleanId = (videoId || '').trim();
  if (!cleanId) return '';
  if (cleanId.startsWith('http://') || cleanId.startsWith('https://')) return cleanId;
  return `https://kinescope.io/embed/${encodeURIComponent(cleanId)}`;
}

function formatCheckpointStatusRu(status?: string): { label: string; className: string } {
  switch (status) {
    case 'approved':
      return { label: 'Проверено', className: 'bg-[#E3F9E5] text-[#1E6B38]' };
    case 'submitted':
      return { label: 'Ждёт проверки', className: 'bg-[#FEF3C7] text-[#92400E]' };
    case 'in_review':
      return { label: 'На проверке', className: 'bg-[#FCE7F3] text-[#BE185D]' };
    case 'more_video_needed':
      return { label: 'Нужно ещё видео', className: 'bg-[#FEE2E2] text-[#991B1B]' };
    case 'revision_needed':
      return { label: 'На доработке', className: 'bg-[#FEE2E2] text-[#991B1B]' };
    default:
      return { label: 'Не сдано', className: 'bg-[#F3F4F6] text-[#6B7280]' };
  }
}

function formatSubscriptionEventRu(event?: string | null): string {
  switch (event) {
    case 'subscribed':
      return 'Первая оплата';
    case 'renewed':
      return 'Продление подписки';
    case 'payment_failed':
      return 'Ошибка списания';
    case 'autorenew_disabled':
      return 'Автопродление отключено';
    case 'expired':
      return 'Подписка завершена';
    case 'manual_access_granted':
      return 'Доступ выдан вручную';
    case 'manual_access_revoked':
      return 'Доступ отозван вручную';
    case 'checkout_created':
      return 'Создан счёт GetCourse';
    default:
      return '—';
  }
}

const ADJUSTMENT_REASON_CHIPS = [
  'По видео Точки А',
  'Усилить базу',
  'С учётом цели',
  'Запрос участницы',
];

export const CuratorDrawer: React.FC<CuratorDrawerProps> = ({
  open,
  displayMode = 'modal',
  initialMode = 'studio',
  allowStaffTabs = false,
  overrideStaffSession = null,
  onStaffSessionChange,
  onSwitchToStudentView,
  user,
  onboarding,
  route,
  supportPreference,
  initialScores,
  submissions,
  onClose,
  onCatalogUpdated,
  onSyncSubmission,
  onStartReview,
  onPublishExpertDiagnostic,
}) => {
  const isPage = displayMode === 'page';
  const autoStaffRole: StaffRole | null =
    user.staffRole && user.staffRole !== 'member' ? user.staffRole : null;
  const effectiveAutoRole: StaffRole | null = overrideStaffSession?.role ?? autoStaffRole;
  const [passcode, setPasscode] = useState('');
  const [authedCode, setAuthedCode] = useState(overrideStaffSession?.passcode ?? '');
  const [staffRole, setStaffRole] = useState<StaffRole | null>(
    effectiveAutoRole ?? (allowStaffTabs ? 'curator' : null)
  );
  const [previewLessonId, setPreviewLessonId] = useState<string | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<StudioTab>('reviews');
  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(false);
  const [metricsReport, setMetricsReport] = useState<ProductMetricsReport | null>(null);
  const [toast, setToast] = useState<{ text: string; tone: 'success' | 'error' } | null>(null);

  // Фильтры уроков
  const [lessonSearch, setLessonSearch] = useState('');
  const [lessonStatusFilter, setLessonStatusFilter] = useState<'all' | 'published' | 'draft' | 'bonus'>('all');
  const [lessonSkillFilter, setLessonSkillFilter] = useState<string>('all');
  const [editorLesson, setEditorLesson] = useState<AdminLessonEntry | null>(null);
  const [lessonSaving, setLessonSaving] = useState(false);
  const [videoUploading, setVideoUploading] = useState(false);
  const [videoUploadPct, setVideoUploadPct] = useState(0);
  const [videoUploadStage, setVideoUploadStage] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const videoFileInputRef = useRef<HTMLInputElement>(null);
  const [unassignedVideos, setUnassignedVideos] = useState<KinescopeUnassignedVideo[]>([]);
  const [unassignedLoading, setUnassignedLoading] = useState(false);
  const [unassignedError, setUnassignedError] = useState<string | null>(null);

  // Участницы
  const [memberSearch, setMemberSearch] = useState('');
  const [expandedMemberId, setExpandedMemberId] = useState<string | null>(null);
  const [memberManualDates, setMemberManualDates] = useState<Record<string, string>>({});
  const [memberChatEdits, setMemberChatEdits] = useState<Record<string, string>>({});
  const [memberClubChannelEdits, setMemberClubChannelEdits] = useState<Record<string, string>>({});
  const [quickGrantTgId, setQuickGrantTgId] = useState('');
  const [quickGrantName, setQuickGrantName] = useState('');
  const [quickGrantUntil, setQuickGrantUntil] = useState('2027-03-01');
  const [quickGrantSaving, setQuickGrantSaving] = useState(false);

  // Кураторы и чаты
  const [newCuratorName, setNewCuratorName] = useState('');
  const [newCuratorTgId, setNewCuratorTgId] = useState('');
  const [newCuratorLink, setNewCuratorLink] = useState('https://t.me/');
  const [curatorChatEdits, setCuratorChatEdits] = useState<Record<string, string>>({});
  const [curatorTgEdits, setCuratorTgEdits] = useState<Record<string, string>>({});
  const [clubChannelDraft, setClubChannelDraft] = useState('');
  const [clubChannelChatIdDraft, setClubChannelChatIdDraft] = useState('');
  const [autoManageChannelDraft, setAutoManageChannelDraft] = useState(true);
  const [autoDistributeDraft, setAutoDistributeDraft] = useState(true);
  const [newPoolTitle, setNewPoolTitle] = useState('');
  const [newPoolLink, setNewPoolLink] = useState('https://t.me/');

  // Роли команды (owner)
  const [roleTgId, setRoleTgId] = useState('');
  const [roleName, setRoleName] = useState('');
  const [roleSelect, setRoleSelect] = useState<StaffRole>('curator');

  // Проверка видео куратором (пошагово: список участниц -> карточка)
  const [curatorSearch, setCuratorSearch] = useState('');
  const [curatorFilter, setCuratorFilter] = useState<
    'all' | 'pending' | 'point_a' | 'point_b' | 'practice' | 'self_paced'
  >('all');
  const [selectedCuratorMemberId, setSelectedCuratorMemberId] = useState<string | null>(null);
  const [videoTab, setVideoTab] = useState<'point_a' | 'point_b' | 'practice'>('point_a');
  const [expertScores, setExpertScores] = useState<ExpertSkillScores>(() =>
    route?.expertDiagnosticScores ?? createEmptyExpertScores()
  );
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<'point_a' | 'point_b'>('point_a');
  const [showManualAdjust, setShowManualAdjust] = useState(false);
  const [manualPriorityOrder, setManualPriorityOrder] = useState<SkillId[]>(() =>
    route?.prioritySkills?.length === 6 ? [...route.prioritySkills] : SKILLS.map((s) => s.id)
  );
  const [manualLevelOverrides, setManualLevelOverrides] = useState<Partial<Record<SkillId, DifficultyLevel>>>({});
  const [selectedReasons, setSelectedReasons] = useState<string[]>([]);
  const [activeSubId, setActiveSubId] = useState<string | null>(null);
  const [refreshingVideoId, setRefreshingVideoId] = useState<string | null>(null);
  const [reuploadSubId, setReuploadSubId] = useState<string | null>(null);
  const [reuploadReason, setReuploadReason] = useState('');
  const [reuploadSending, setReuploadSending] = useState(false);
  const [curatorOverrideLevel, setCuratorOverrideLevel] = useState<DifficultyLevel | null>(null);
  const [testAccessSaving, setTestAccessSaving] = useState(false);
  const [testNotifType, setTestNotifType] = useState('welcome');
  const [testNotifTgId, setTestNotifTgId] = useState('');
  const [testNotifSending, setTestNotifSending] = useState(false);
  const [broadcastAudience, setBroadcastAudience] = useState<BroadcastAudience>('active');
  const [broadcastText, setBroadcastText] = useState('');
  const [broadcastIncludeBtn, setBroadcastIncludeBtn] = useState(true);
  const [broadcastRecipientCount, setBroadcastRecipientCount] = useState<number | null>(null);
  const [broadcastSending, setBroadcastSending] = useState(false);
  const [broadcastConfirmOpen, setBroadcastConfirmOpen] = useState(false);
  const [broadcastResult, setBroadcastResult] = useState<{
    totalRecipients: number;
    sentCount: number;
    failedCount: number;
    errorsSample?: string[];
  } | null>(null);

  const showToast = (text: string, tone: 'success' | 'error' = 'success') => {
    setToast({ text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  const loadUnassignedVideos = async (code: string) => {
    setUnassignedLoading(true);
    setUnassignedError(null);
    const res = await fetchUnassignedKinescopeVideosApi(code, user.telegramId);
    setUnassignedLoading(false);
    if (res.ok) {
      setUnassignedVideos(res.videos);
    } else {
      setUnassignedError(res.error || 'Не удалось получить видео из Kinescope.');
    }
  };

  const loadStaffData = async (code: string, role: StaffRole, q = '') => {
    setOverviewLoading(true);
    const ov = await fetchAdminOverviewApi(code, user.telegramId, q);
    setOverviewLoading(false);
    if (ov.ok) {
      setOverview(ov);
    }
    if (role === 'admin' || role === 'owner' || role === 'tech') {
      const mr = await fetchMetricsReport({ passcode: code, staffId: user.telegramId });
      if (mr.ok && mr.report) setMetricsReport(mr.report);
      void loadUnassignedVideos(code);
    }
  };

  // Авто-вход и свежее обновление данных при каждом открытии панели (включая вход по PIN)
  useEffect(() => {
    if (!open) return;
    if (overrideStaffSession) {
      setActiveStaffContext(overrideStaffSession.passcode, user.telegramId);
      if (authedCode !== overrideStaffSession.passcode) {
        setAuthedCode(overrideStaffSession.passcode);
      }
      if (staffRole !== overrideStaffSession.role) {
        setStaffRole(overrideStaffSession.role);
      }
      void loadStaffData(overrideStaffSession.passcode, overrideStaffSession.role, memberSearch);
      return;
    }
    const effectiveRole = autoStaffRole ?? staffRole;
    if (!effectiveRole) return;
    setActiveStaffContext(authedCode, user.telegramId);
    if (autoStaffRole && staffRole !== autoStaffRole) {
      setStaffRole(autoStaffRole);
    }
    void loadStaffData(authedCode, effectiveRole, memberSearch);
  }, [
    open,
    autoStaffRole,
    overrideStaffSession?.role,
    overrideStaffSession?.passcode,
    staffRole,
    authedCode,
    user.telegramId,
  ]);

  useEffect(() => {
    if (!open || !staffRole) return;
    const roleMeta =
      staffRole !== 'member' ? ROLE_WORKSPACE_META[staffRole] : undefined;
    if (initialMode === 'stats' && staffRole !== 'curator') {
      setTab('metrics');
    } else if (roleMeta) {
      setTab(roleMeta.defaultTab);
    } else {
      setTab('reviews');
    }
  }, [open, initialMode, staffRole]);

  useEffect(() => {
    if (overview?.chatSettings) {
      setClubChannelDraft(overview.chatSettings.clubChannelLink || '');
      setClubChannelChatIdDraft(overview.chatSettings.clubChannelChatId || '');
      setAutoManageChannelDraft(overview.chatSettings.autoManageChannelAccess !== false);
      setAutoDistributeDraft(Boolean(overview.chatSettings.autoDistributeEnabled));
    }
  }, [overview?.chatSettings]);

  const filteredLessons = useMemo(() => {
    const list = overview?.lessons ?? [];
    const q = lessonSearch.trim().toLowerCase();
    return list.filter((lesson) => {
      if (lessonStatusFilter === 'published' && lesson.publishStatus !== 'published') return false;
      if (lessonStatusFilter === 'draft' && lesson.publishStatus !== 'draft') return false;
      if (lessonStatusFilter === 'bonus' && lesson.accessType !== 'bonus') return false;
      if (lessonSkillFilter !== 'all' && lesson.skillId !== lessonSkillFilter) return false;
      if (!q) return true;
      return (
        lesson.title.toLowerCase().includes(q) ||
        lesson.description.toLowerCase().includes(q) ||
        lesson.id.toLowerCase().includes(q)
      );
    });
  }, [overview?.lessons, lessonSearch, lessonStatusFilter, lessonSkillFilter]);

  if (!open) return null;

  const isAdminOrOwner = staffRole === 'admin' || staffRole === 'owner' || staffRole === 'tech';
  const isOwner = staffRole === 'owner' || staffRole === 'tech';
  const isTech = staffRole === 'tech';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = passcode.trim();
    if (!code) return;
    setAuthLoading(true);
    setAuthError(null);
    const res = await staffLoginApi(code, user.telegramId);
    setAuthLoading(false);

    if (res.ok && res.actor) {
      setActiveStaffContext(code, user.telegramId);
      setAuthedCode(code);
      setStaffRole(res.actor.role);
      setPasscode('');
      onStaffSessionChange?.({ role: res.actor.role, passcode: code });
      await loadStaffData(code, res.actor.role);
      return;
    }

    setAuthError(res.error || 'Неверный код доступа.');
  };

  const handleLogoutStaff = () => {
    setActiveStaffContext('', '');
    setStaffRole(null);
    setAuthedCode('');
    setOverview(null);
    setMetricsReport(null);
    setEditorLesson(null);
    setSelectedCuratorMemberId(null);
    setConfirmDeleteId(null);
    setAuthError(null);
    onStaffSessionChange?.(null);
  };

  const handleSaveLesson = async (nextStatus?: 'draft' | 'published') => {
    if (!editorLesson || !staffRole) return;
    if (!editorLesson.title.trim()) {
      showToast('Укажите название урока перед сохранением.', 'error');
      return;
    }
    setLessonSaving(true);
    const payload: Partial<AdminLessonEntry> & { id?: string } = {
      ...editorLesson,
      id: editorLesson.id || undefined,
      title: editorLesson.title.trim(),
      description: editorLesson.description.trim(),
      benefit: editorLesson.benefit.trim(),
      instruction: editorLesson.instruction.trim(),
      coverUrl: editorLesson.coverUrl?.trim() || '',
      kinescopeVideoId: editorLesson.kinescopeVideoId?.trim() || '',
      kinescopeEmbedUrl: editorLesson.kinescopeEmbedUrl?.trim() || '',
      publishStatus: nextStatus ?? editorLesson.publishStatus,
    };
    const res = await upsertLessonApi(authedCode, payload, user.telegramId);
    setLessonSaving(false);
    if (!res.ok) {
      showToast(res.error || 'Не удалось сохранить урок.', 'error');
      return;
    }
    await loadStaffData(authedCode, staffRole || 'admin', memberSearch);
    onCatalogUpdated?.();
    if (res.lesson) {
      setEditorLesson(res.lesson);
    }
    if (nextStatus === 'published' && editorLesson.publishStatus !== 'published') {
      showToast('Урок опубликован и доступен участницам! Вы всегда можете отредактировать описание и видео.');
    } else if (nextStatus === 'draft' && editorLesson.publishStatus === 'published') {
      showToast('Урок переведён в черновики и скрыт от участниц.');
    } else {
      showToast(
        (nextStatus ?? editorLesson.publishStatus) === 'published'
          ? 'Изменения в опубликованном уроке сохранены!'
          : 'Черновик сохранён.'
      );
    }
  };

  const handleQuickTogglePublish = async (lesson: AdminLessonEntry) => {
    if (!staffRole) return;
    const nextStatus = lesson.publishStatus === 'published' ? 'draft' : 'published';
    const res = await upsertLessonApi(
      authedCode,
      {
        id: lesson.id,
        publishStatus: nextStatus,
      },
      user.telegramId
    );
    if (!res.ok) {
      showToast(res.error || 'Не удалось обновить статус.', 'error');
      return;
    }
    await loadStaffData(authedCode, staffRole || 'admin', memberSearch);
    onCatalogUpdated?.();
    showToast(
      nextStatus === 'published'
        ? `«${lesson.title}» опубликован.`
        : `«${lesson.title}» скрыт в черновики.`
    );
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!staffRole || !lessonId) return;
    const res = await deleteLessonApi(authedCode, lessonId, user.telegramId);
    setConfirmDeleteId(null);
    if (!res.ok) {
      showToast(res.error || 'Не удалось удалить урок.', 'error');
      return;
    }
    setEditorLesson(null);
    await loadStaffData(authedCode, staffRole || 'admin', memberSearch);
    onCatalogUpdated?.();
    showToast('Урок удалён.');
  };

  const handleUploadLessonVideo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editorLesson) return;
    setVideoUploading(true);
    setVideoUploadPct(5);
    setVideoUploadStage('Готовим загрузку в Kinescope...');
    const uploadRes = await uploadVideoToKinescope({
      file,
      title: editorLesson.title.trim() || file.name,
      description: editorLesson.description.trim(),
      onProgress: (pct, stage) => {
        setVideoUploadPct(pct);
        if (stage) setVideoUploadStage(stage);
      },
    });
    setVideoUploading(false);
    e.target.value = '';
    if (!uploadRes.ok) {
      showToast(uploadRes.error || 'Не удалось загрузить видео в Kinescope.', 'error');
      return;
    }
    setEditorLesson((prev) =>
      prev
        ? {
            ...prev,
            kinescopeVideoId: uploadRes.videoId || prev.kinescopeVideoId,
            kinescopeEmbedUrl: uploadRes.embedUrl || prev.kinescopeEmbedUrl,
            coverUrl: prev.coverUrl || uploadRes.posterUrl || '',
          }
        : prev
    );
    showToast('Видео загружено в Kinescope! Не забудьте нажать «Сохранить».');
  };

  const handlePublishScores = async (memberTgId: string) => {
    const hasManualOverride =
      showManualAdjust &&
      (Object.keys(manualLevelOverrides).length > 0 ||
        (route?.prioritySkills && manualPriorityOrder.join(',') !== route.prioritySkills.join(',')) ||
        selectedReasons.length > 0);
    const shouldSendOverride = Boolean(
      selectedCheckpoint === 'point_a' && (hasManualOverride || curatorOverrideLevel)
    );
    if (normTg(memberTgId) === normTg(user.telegramId)) {
      onPublishExpertDiagnostic?.(expertScores, {
        targetCheckpoint: selectedCheckpoint,
        overrideLevel: curatorOverrideLevel ?? undefined,
        ...(hasManualOverride
          ? {
              priorityOrder: manualPriorityOrder,
              levelOverrides: manualLevelOverrides,
              adjustmentReasons: selectedReasons.length > 0 ? selectedReasons : ['По видео Точки А'],
            }
          : {}),
      });
    }
    if (staffRole) {
      const apiRes = await publishDiagnosticApi(
        authedCode,
        {
          memberTelegramId: memberTgId,
          checkpoint: selectedCheckpoint,
          expertScores: expertScores as Record<string, number | null>,
          overrideLevel: curatorOverrideLevel ?? undefined,
          ...(shouldSendOverride
            ? {
                priorityOrder: manualPriorityOrder,
                levelOverrides: manualLevelOverrides as Record<string, 1 | 2 | 3>,
              }
            : {}),
        },
        user.telegramId
      );
      if (!apiRes.ok) {
        showToast(`Не удалось сохранить на сервере (${apiRes.error})`, 'error');
        return;
      }
      await loadStaffData(authedCode, staffRole, memberSearch);
    }
    showToast(
      selectedCheckpoint === 'point_a'
        ? 'Оценки, уровень и маршрут сохранены и отправлены ученице!'
        : 'Итоговые оценки Точки Б опубликованы.'
    );
  };

  const handleRequestReupload = async (sub: PracticeSubmission) => {
    setReuploadSending(true);
    const reason =
      reuploadReason.trim() || 'Пожалуйста, запиши и загрузи видео повторно.';
    const updated = await updateSubmissionOnServer({
      submissionId: sub.id,
      action: 'review',
      curatorName: user.firstName || 'Куратор клуба',
      decision: 'more_video_needed',
      feedback: reason,
    });
    setReuploadSending(false);
    setReuploadSubId(null);
    setReuploadReason('');
    if (updated) {
      onSyncSubmission?.(updated);
      if (staffRole) {
        await loadStaffData(authedCode, staffRole, memberSearch);
      }
      showToast('Отправлено на повторную загрузку — ученица получила уведомление.');
    } else {
      showToast('Не удалось отправить запрос на повторную загрузку.', 'error');
    }
  };

  const handleStartSubmissionReview = async (sub: PracticeSubmission) => {
    const updated = await updateSubmissionOnServer({
      submissionId: sub.id,
      action: 'start_review',
      curatorName: user.firstName || 'Куратор клуба',
    });
    if (normTg(sub.memberTelegramId) === normTg(user.telegramId)) {
      onStartReview?.(sub.id);
    }
    if (updated) {
      onSyncSubmission?.(updated);
      if (staffRole) {
        await loadStaffData(authedCode, staffRole, memberSearch);
      }
      showToast('Видео взято в проверку.');
    } else {
      showToast('Не удалось обновить статус проверки.', 'error');
    }
  };

  const handleApproveSubmission = async (sub: PracticeSubmission) => {
    const updated = await updateSubmissionOnServer({
      submissionId: sub.id,
      action: 'review',
      curatorName: user.firstName || 'Куратор клуба',
      decision: 'approved',
      feedback: 'Видео принято куратором.',
    });
    if (updated) {
      onSyncSubmission?.(updated);
      if (staffRole) {
        await loadStaffData(authedCode, staffRole, memberSearch);
      }
      showToast('Видео зачтено — ученица получила уведомление.');
    } else {
      showToast('Не удалось зачесть видео.', 'error');
    }
  };

  const handleRefreshVideo = async (sub: PracticeSubmission) => {
    if (!sub.kinescopeVideoId) return;
    setRefreshingVideoId(sub.id);
    const updated = await updateSubmissionOnServer({
      submissionId: sub.id,
      action: 'refresh_video',
      videoId: sub.kinescopeVideoId,
    });
    setRefreshingVideoId(null);
    if (updated && onSyncSubmission) onSyncSubmission(updated);
  };

  const totalLessons = overview?.lessons?.length ?? 0;
  const publishedCount = (overview?.lessons ?? []).filter((l) => l.publishStatus === 'published').length;
  const draftCount = totalLessons - publishedCount;
  const bonusCount = (overview?.lessons ?? []).filter((l) => l.accessType === 'bonus').length;

  const totalMembers = overview?.members?.length ?? 0;
  const activeMembersCount = (overview?.members ?? []).filter(
    (m) => m.subscription?.status === 'active'
  ).length;
  const unmatchedCount = overview?.unmatchedPayments?.filter((p) => !p.resolved).length ?? 0;

  const pendingSubs = submissions.filter(
    (s) => s.type === 'diagnostic' || s.type === 'point_b' || s.type === 'practice'
  );
  const pendingVideosCount = (overview?.submissions ?? pendingSubs).filter(
    (s) => s.status === 'submitted' || s.status === 'in_review'
  ).length;
  const activeSub = pendingSubs.find((s) => s.id === activeSubId) ?? pendingSubs[0] ?? null;

  const roleWorkspace =
    staffRole && staffRole !== 'member' ? ROLE_WORKSPACE_META[staffRole] : null;

  const navTabs: Array<{ id: StudioTab; label: string; count?: number; icon: typeof Film }> =
    staffRole === 'tech'
      ? [
          { id: 'tech', label: 'Система и бот', icon: Server },
          { id: 'broadcast', label: 'Рассылка', icon: Megaphone },
          { id: 'members', label: 'Участницы и доступы', count: totalMembers || undefined, icon: Users },
          { id: 'roles', label: 'Команда', count: overview?.staff?.length || undefined, icon: Shield },
          { id: 'curators', label: 'Кураторы и чаты', count: overview?.curators?.length || undefined, icon: UserCheck },
          { id: 'lessons', label: 'Уроки', count: totalLessons || undefined, icon: Video },
          { id: 'reviews', label: 'Проверка видео', count: pendingVideosCount || undefined, icon: Film },
          { id: 'metrics', label: 'Метрики', icon: BarChart3 },
        ]
      : staffRole === 'owner'
      ? [
          { id: 'metrics', label: 'Метрики', icon: BarChart3 },
          { id: 'broadcast', label: 'Рассылка', icon: Megaphone },
          { id: 'members', label: 'Участницы', count: totalMembers || undefined, icon: Users },
          { id: 'lessons', label: 'Уроки', count: totalLessons || undefined, icon: Video },
          { id: 'curators', label: 'Кураторы и чаты', count: overview?.curators?.length || undefined, icon: UserCheck },
          { id: 'reviews', label: 'Проверка видео', count: pendingVideosCount || undefined, icon: Film },
          { id: 'roles', label: 'Команда', count: overview?.staff?.length || undefined, icon: Shield },
        ]
      : staffRole === 'admin'
      ? [
          { id: 'members', label: 'Участницы', count: totalMembers || undefined, icon: Users },
          { id: 'broadcast', label: 'Рассылка', icon: Megaphone },
          { id: 'lessons', label: 'Уроки', count: totalLessons || undefined, icon: Video },
          { id: 'curators', label: 'Кураторы и чаты', count: overview?.curators?.length || undefined, icon: UserCheck },
          { id: 'reviews', label: 'Проверка видео', count: pendingVideosCount || undefined, icon: Film },
          { id: 'metrics', label: 'Метрики', icon: BarChart3 },
        ]
      : [
          { id: 'reviews', label: 'Проверка видео', count: pendingVideosCount || undefined, icon: Film },
          { id: 'lessons', label: 'Каталог уроков', count: publishedCount || undefined, icon: Video },
        ];

  const previewUrl = editorLesson
    ? resolvePreviewEmbedUrl(editorLesson.kinescopeVideoId, editorLesson.kinescopeEmbedUrl)
    : '';

  return (
    <div
      className={
        isPage
          ? 'flex min-h-[100dvh] flex-col bg-[#F7F4F6] text-[#111111]'
          : 'fixed inset-0 z-50 flex items-end justify-center bg-[#111111]/65 backdrop-blur-xs sm:items-center sm:p-4'
      }
      style={
        isPage
          ? undefined
          : {
              paddingTop: 'calc(var(--hhc-top-inset, env(safe-area-inset-top, 0px)) + 12px)',
            }
      }
    >
      <div
        className={
          isPage
            ? 'flex min-h-[100dvh] w-full flex-1 flex-col bg-[#F7F4F6] text-[#111111]'
            : 'flex h-full max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-t-[28px] bg-[#F7F4F6] text-[#111111] shadow-2xl sm:h-[90dvh] sm:max-h-[90dvh] sm:rounded-[28px]'
        }
      >
        {/* Header */}
        <header
          className={
            isPage
              ? 'sticky top-0 z-30 shrink-0 border-b border-[#E5DEE2] bg-white/95 backdrop-blur-md'
              : 'flex shrink-0 items-center justify-between gap-3 border-b border-[#E5DEE2] bg-white px-5 py-3.5 sm:px-6'
          }
          style={
            isPage
              ? { paddingTop: 'var(--hhc-top-inset, env(safe-area-inset-top, 0px))' }
              : undefined
          }
        >
          <div
            className={
              isPage
                ? 'mx-auto flex w-full max-w-5xl items-center justify-between gap-2.5 px-4 py-3 sm:px-6'
                : 'flex w-full items-center justify-between gap-3'
            }
          >
            <div className="flex min-w-0 items-center gap-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl ${
                  roleWorkspace?.iconClass ?? 'bg-[#111111] text-[#FF8DC7]'
                }`}
              >
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate font-display text-[20px] leading-none uppercase text-[#111111] sm:text-[22px]">
                  {roleWorkspace?.title ?? 'Вход для команды'}
                </h2>
                <div className="mt-1 flex min-w-0 items-center gap-2 text-xs text-[#6F686C]">
                  {staffRole && roleWorkspace ? (
                    <>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${roleWorkspace.badgeClass}`}
                      >
                        {ROLE_LABELS[staffRole]}
                      </span>
                      <span className="hidden truncate sm:inline">{roleWorkspace.subtitle}</span>
                    </>
                  ) : (
                    <span>Куратор · Администратор · Владелец · Тех. спец.</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {staffRole && isPage && (
                <button
                  type="button"
                  onClick={() => void loadStaffData(authedCode, staffRole, memberSearch)}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E5DEE2] bg-[#FAF8F6] text-[#5E575B] transition-colors hover:border-[#111111] hover:text-[#111111]"
                  aria-label="Обновить данные"
                  title="Обновить данные"
                >
                  <RefreshCw className={`h-4 w-4 ${overviewLoading ? 'animate-spin' : ''}`} />
                </button>
              )}
              {staffRole && onSwitchToStudentView && (
                <button
                  type="button"
                  onClick={onSwitchToStudentView}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-[11px] font-bold text-[#111111] transition-colors hover:border-[#E91E78] hover:text-[#E91E78] sm:px-3.5 sm:text-xs"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0" />
                  <span className="whitespace-nowrap sm:hidden">Ученица</span>
                  <span className="hidden whitespace-nowrap sm:inline">Глазами ученицы</span>
                </button>
              )}
              {staffRole && (!isPage || Boolean(overrideStaffSession)) && (
                <button
                  type="button"
                  onClick={handleLogoutStaff}
                  className={`${
                    isPage ? 'inline-flex h-9 w-9 justify-center px-0 sm:w-auto sm:px-3' : 'hidden sm:inline-flex min-h-[36px] px-3'
                  } items-center gap-1.5 rounded-full border border-[#E5DEE2] bg-white text-xs font-bold text-[#5E575B] transition-colors hover:border-[#111111] hover:text-[#111111]`}
                  aria-label="Сменить роль"
                  title="Сменить роль"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Сменить роль</span>
                </button>
              )}
              {!isPage && (
                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-[#F7F4F6] text-[#111111] transition-colors hover:bg-[#E5DEE2]"
                  aria-label="Закрыть панель"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Unauthenticated Screen */}
        {!staffRole ? (
          <div className="flex-1 overflow-y-auto p-5 sm:p-8">
            <div className="mx-auto max-w-md space-y-5">
              <form
                onSubmit={handleLogin}
                className="space-y-4 rounded-[24px] border border-[#E5DEE2] bg-white p-6 shadow-sm"
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#FCD6E7] text-[#E91E78]">
                    <Lock className="h-4.5 w-4.5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[#111111]">Вход по коду доступа</h3>
                    <p className="text-xs text-[#6F686C]">Интерфейс подстроится под вашу роль</p>
                  </div>
                </div>

                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Введите код"
                  autoFocus
                  className="min-h-[48px] w-full rounded-2xl border border-[#DDD5D9] bg-[#FAF8F6] px-4 text-center text-lg font-extrabold tracking-[0.25em] text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
                />

                {authError && (
                  <p className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-xs font-bold text-[#991B1B]">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authLoading}
                  className="min-h-[48px] w-full rounded-full bg-[#111111] text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:opacity-50"
                >
                  {authLoading ? 'Проверяем код...' : 'Войти в панель'}
                </button>

                <div className="grid grid-cols-3 gap-2 border-t border-[#F0EAED] pt-3 text-center text-[11px] text-[#6F686C]">
                  <div className="rounded-xl bg-[#F7F4F6] p-2">
                    <p className="font-bold text-[#111111]">Куратор</p>
                    <p>Проверка видео</p>
                  </div>
                  <div className="rounded-xl bg-[#F7F4F6] p-2">
                    <p className="font-bold text-[#111111]">Админ</p>
                    <p>Уроки и база</p>
                  </div>
                  <div className="rounded-xl bg-[#F7F4F6] p-2">
                    <p className="font-bold text-[#111111]">Владелец</p>
                    <p>Всё + роли</p>
                  </div>
                </div>
              </form>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[#E5DEE2] bg-white px-5 py-4 text-xs">
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-[#111111]">Вы участница клуба?</p>
                  <p className="mt-0.5 text-[#6F686C]">
                    Напишите куратору напрямую в Telegram.
                  </p>
                </div>
                <a
                  href={user.curatorChatLink || 'https://t.me/kkulakova_bot'}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#E91E78] px-4 font-bold text-white"
                >
                  <span>Открыть чат</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Navigation Tabs */}
            <nav
              className={
                isPage
                  ? 'shrink-0 border-b border-[#E5DEE2] bg-white'
                  : 'shrink-0 overflow-x-auto border-b border-[#E5DEE2] bg-white px-4 py-2 sm:px-6'
              }
            >
              <div
                className={
                  isPage
                    ? navTabs.length === 2
                      ? 'mx-auto grid w-full max-w-5xl grid-cols-2 gap-2 px-4 py-2 sm:px-6'
                      : 'mx-auto w-full max-w-5xl overflow-x-auto px-4 py-2 sm:px-6'
                    : 'flex min-w-max items-center gap-1.5'
                }
              >
                {navTabs.length === 2 && isPage ? (
                  navTabs.map((item) => {
                    const Icon = item.icon;
                    const active = tab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setTab(item.id);
                          setEditorLesson(null);
                          setConfirmDeleteId(null);
                          if (staffRole) {
                            void loadStaffData(authedCode, staffRole, memberSearch);
                          }
                        }}
                        className={`inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full px-3 text-xs font-bold transition-colors ${
                          active
                            ? 'bg-[#111111] text-white'
                            : 'bg-[#F7F4F6] text-[#5E575B] hover:bg-[#EAE3E6] hover:text-[#111111]'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{item.label}</span>
                        {item.count !== undefined && (
                          <span
                            className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                              active ? 'bg-white/20 text-white' : 'bg-white text-[#5E575B]'
                            }`}
                          >
                            {item.count}
                          </span>
                        )}
                      </button>
                    );
                  })
                ) : (
                  <div className={isPage ? 'flex min-w-max items-center gap-1.5' : 'contents'}>
                    {navTabs.map((item) => {
                      const Icon = item.icon;
                      const active = tab === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setTab(item.id);
                            setEditorLesson(null);
                            setConfirmDeleteId(null);
                            if (staffRole) {
                              void loadStaffData(authedCode, staffRole, memberSearch);
                            }
                          }}
                          className={`inline-flex min-h-[38px] items-center gap-2 rounded-full px-4 text-xs font-bold whitespace-nowrap transition-colors ${
                            active
                              ? 'bg-[#111111] text-white'
                              : 'text-[#5E575B] hover:bg-[#F7F4F6] hover:text-[#111111]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{item.label}</span>
                          {item.count !== undefined && (
                            <span
                              className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold tabular-nums ${
                                active ? 'bg-white/20 text-white' : 'bg-[#F0EAED] text-[#5E575B]'
                              }`}
                            >
                              {item.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </nav>

            {/* Toast Notification */}
            {toast && (
              <div
                className={`${
                  isPage ? 'mx-auto w-full max-w-5xl px-4 pt-3 sm:px-6' : 'mx-4 mt-3 sm:mx-6'
                }`}
              >
                <div
                  className={`flex items-center justify-between gap-2 rounded-2xl px-4 py-2.5 text-xs font-bold ${
                    toast.tone === 'error'
                      ? 'bg-[#FEE2E2] text-[#991B1B]'
                      : 'bg-[#E3F9E5] text-[#1E6B38]'
                  }`}
                >
                  <span>{toast.text}</span>
                  <button type="button" onClick={() => setToast(null)}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Main Content */}
            <div
              className={
                isPage
                  ? 'mx-auto w-full max-w-5xl flex-1 px-4 py-4 sm:px-6 sm:py-6'
                  : 'flex-1 overflow-y-auto p-4 pb-safe sm:p-6'
              }
              style={
                isPage
                  ? {
                      paddingBottom:
                        'max(28px, var(--hhc-bottom-inset, env(safe-area-inset-bottom, 0px)))',
                    }
                  : undefined
              }
            >
              {/* ============ TAB: КАТАЛОГ УРОКОВ (ТОЛЬКО ПРОСМОТР ДЛЯ КУРАТОРА) ============ */}
              {tab === 'lessons' && staffRole === 'curator' && (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-base font-extrabold text-[#111111]">
                      Каталог уроков (просмотр)
                    </h3>
                    <p className="text-xs text-[#6F686C]">
                      Опубликованные уроки клуба, чтобы удобно ориентироваться при разборе видео учениц.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 rounded-2xl border border-[#E5DEE2] bg-white p-3">
                    <div className="relative min-w-[200px] flex-1">
                      <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6F686C]" />
                      <input
                        type="text"
                        value={lessonSearch}
                        onChange={(e) => setLessonSearch(e.target.value)}
                        placeholder="Поиск по названию или описанию..."
                        className="min-h-[40px] w-full rounded-xl border border-[#E5DEE2] bg-[#FAF8F6] pl-10 pr-3 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <select
                      value={lessonSkillFilter}
                      onChange={(e) => setLessonSkillFilter(e.target.value)}
                      className="min-h-[40px] rounded-xl border border-[#E5DEE2] bg-[#FAF8F6] px-3 text-xs font-semibold text-[#111111]"
                    >
                      <option value="all">Все навыки</option>
                      {SKILLS.map((sk) => (
                        <option key={sk.id} value={sk.id}>
                          {sk.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {overviewLoading ? (
                    <p className="rounded-2xl bg-white p-6 text-center text-xs text-[#6F686C]">
                      Загружаем каталог уроков...
                    </p>
                  ) : (() => {
                    const curatorLessons = filteredLessons.filter(
                      (l) => l.publishStatus === 'published'
                    );
                    if (curatorLessons.length === 0) {
                      return (
                        <p className="rounded-2xl bg-white p-6 text-center text-xs text-[#6F686C]">
                          Опубликованных уроков по выбранным фильтрам пока нет.
                        </p>
                      );
                    }
                    return (
                      <div className="space-y-3">
                        {curatorLessons.map((lesson) => {
                          const embed = resolvePreviewEmbedUrl(
                            lesson.kinescopeVideoId,
                            lesson.kinescopeEmbedUrl
                          );
                          const isPreviewOpen = previewLessonId === lesson.id;
                          const skillName =
                            SKILL_MAP[lesson.skillId as SkillId]?.shortName || lesson.skillId;
                          return (
                            <div
                              key={lesson.id}
                              className="space-y-3 rounded-[20px] border border-[#E5DEE2] bg-white p-4"
                            >
                              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                <div className="min-w-0 flex-1 space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="inline-flex rounded-full bg-[#F3EFF1] px-2.5 py-0.5 text-[10.5px] font-bold text-[#3E393C]">
                                      {skillName} · {LEVEL_LABELS[lesson.internalLevel] || lesson.internalLevel}
                                    </span>
                                    <span className="inline-flex rounded-full bg-[#FCD6E7]/55 px-2.5 py-0.5 text-[10.5px] font-bold text-[#B8135C]">
                                      {lesson.accessType === 'choreography'
                                        ? 'Хореография месяца'
                                        : lesson.accessType === 'bonus'
                                        ? 'Бонус'
                                        : 'Маршрут'}
                                    </span>
                                    <span className="text-[11px] font-semibold text-[#6F686C]">
                                      {lesson.durationMinutes} мин
                                    </span>
                                  </div>
                                  <h4 className="text-sm font-extrabold text-[#111111]">
                                    {lesson.title}
                                  </h4>
                                  {lesson.description && (
                                    <p className="whitespace-pre-line text-xs leading-relaxed text-[#6F686C]">
                                      {lesson.description}
                                    </p>
                                  )}
                                </div>

                                {embed && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setPreviewLessonId(isPreviewOpen ? null : lesson.id)
                                    }
                                    className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#111111] px-4 text-xs font-bold text-white transition-colors hover:bg-[#E91E78]"
                                  >
                                    <Video className="h-3.5 w-3.5" />
                                    <span>{isPreviewOpen ? 'Скрыть видео' : 'Посмотреть видео'}</span>
                                  </button>
                                )}
                              </div>

                              {isPreviewOpen && embed && (
                                <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
                                  <iframe
                                    src={embed}
                                    title={lesson.title}
                                    allow="autoplay; fullscreen; picture-in-picture"
                                    allowFullScreen
                                    className="h-full w-full"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}
              {/* ============ TAB: УРОКИ И ВИДЕО (LIST + FULL EDITOR) ============ */}
              {tab === 'lessons' && isAdminOrOwner && (
                editorLesson ? (
                  /* --- FULL-VIEW LESSON EDITOR (ДО И ПОСЛЕ ПУБЛИКАЦИИ) --- */
                  <div className="space-y-4 pb-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditorLesson(null);
                          setConfirmDeleteId(null);
                        }}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#111111] shadow-xs hover:bg-[#EAE3E6]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Все уроки</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
                            editorLesson.publishStatus === 'published'
                              ? 'bg-[#E3F9E5] text-[#1E6B38]'
                              : 'bg-[#FEF3C7] text-[#92400E]'
                          }`}
                        >
                          {editorLesson.publishStatus === 'published' ? (
                            <>
                              <Eye className="h-3.5 w-3.5" />
                              <span>Опубликован</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>Черновик</span>
                            </>
                          )}
                        </span>
                      </div>
                    </div>

                    {/* Clear Status Hint */}
                    <div
                      className={`rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                        editorLesson.publishStatus === 'published'
                          ? 'border border-[#BBF7D0] bg-[#F0FDF4] text-[#166534]'
                          : 'border border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]'
                      }`}
                    >
                      {editorLesson.publishStatus === 'published' ? (
                        <>
                          <strong>Урок уже виден участницам.</strong> Вы можете в любой момент
                          изменить описание, видео, пользу или инструкцию — правки сразу появятся в
                          приложении.
                        </>
                      ) : (
                        <>
                          <strong>Черновик скрыт от участниц.</strong> Спокойно загрузите видео,
                          заполните описание и нажмите «Опубликовать урок», когда всё будет готово.
                        </>
                      )}
                    </div>

                    {/* Section 1: Видео урока */}
                    <section className="space-y-3 rounded-[22px] border border-[#E5DEE2] bg-white p-4 sm:p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h3 className="text-sm font-extrabold text-[#111111]">1. Видео урока</h3>
                          <p className="text-xs text-[#6F686C]">
                            Загрузите файл напрямую в Kinescope или вставьте готовый ID / ссылку
                          </p>
                        </div>

                        <button
                          type="button"
                          disabled={videoUploading}
                          onClick={() => videoFileInputRef.current?.click()}
                          className="inline-flex min-h-[38px] items-center gap-2 rounded-full bg-[#111111] px-4 text-xs font-bold text-white transition-colors hover:bg-[#E91E78] disabled:opacity-50"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>{videoUploading ? `Загрузка ${videoUploadPct}%` : 'Загрузить видеофайл'}</span>
                        </button>
                        <input
                          ref={videoFileInputRef}
                          type="file"
                          accept="video/*"
                          className="hidden"
                          onChange={(e) => void handleUploadLessonVideo(e)}
                        />
                      </div>

                      {videoUploading && (
                        <div className="space-y-1.5 rounded-xl bg-[#FCD6E7]/45 p-3">
                          <div className="flex items-center justify-between text-xs font-bold text-[#111111]">
                            <span>{videoUploadStage}</span>
                            <span className="tabular-nums text-[#E91E78]">{videoUploadPct}%</span>
                          </div>
                          <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                            <div
                              className="h-full rounded-full bg-[#E91E78] transition-all duration-200"
                              style={{ width: `${videoUploadPct}%` }}
                            />
                          </div>
                        </div>
                      )}

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="space-y-1 text-xs">
                          <span className="font-bold text-[#3E393C]">ID видео в Kinescope</span>
                          <input
                            type="text"
                            value={editorLesson.kinescopeVideoId || ''}
                            onChange={(e) =>
                              setEditorLesson({ ...editorLesson, kinescopeVideoId: e.target.value })
                            }
                            placeholder="Например: 6c188475-761a-48e4-..."
                            className="min-h-[42px] w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                          />
                        </label>
                        <label className="space-y-1 text-xs">
                          <span className="font-bold text-[#3E393C]">Или ссылка на плеер (embed)</span>
                          <input
                            type="url"
                            value={editorLesson.kinescopeEmbedUrl || ''}
                            onChange={(e) =>
                              setEditorLesson({ ...editorLesson, kinescopeEmbedUrl: e.target.value })
                            }
                            placeholder="https://kinescope.io/embed/..."
                            className="min-h-[42px] w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                          />
                        </label>
                      </div>

                      {previewUrl ? (
                        <div className="overflow-hidden rounded-2xl border border-[#E5DEE2] bg-black">
                          <div className="aspect-video w-full">
                            <iframe
                              src={previewUrl}
                              title={editorLesson.title || 'Предпросмотр видео'}
                              allow="autoplay; fullscreen; picture-in-picture"
                              allowFullScreen
                              className="h-full w-full"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D3CACE] bg-[#FAF8F6] px-4 py-8 text-center text-xs text-[#6F686C]">
                          <Film className="mb-2 h-6 w-6 text-[#9B9397]" />
                          <p className="font-semibold text-[#3E393C]">Видео ещё не прикреплено</p>
                          <p className="mt-0.5">Загрузите ролик или вставьте ID из Kinescope выше</p>
                        </div>
                      )}
                    </section>

                    {/* Section 2: Название и описание к видео */}
                    <section className="space-y-3.5 rounded-[22px] border border-[#E5DEE2] bg-white p-4 sm:p-5">
                      <div>
                        <h3 className="text-sm font-extrabold text-[#111111]">
                          2. Название и описание к видео
                        </h3>
                        <p className="text-xs text-[#6F686C]">
                          Эти тексты видят участницы в каталоге и под видеоуроком
                        </p>
                      </div>

                      <label className="block space-y-1 text-xs">
                        <span className="font-bold text-[#3E393C]">Название урока *</span>
                        <input
                          type="text"
                          value={editorLesson.title}
                          onChange={(e) => setEditorLesson({ ...editorLesson, title: e.target.value })}
                          placeholder="Например: Ось, стопа и уверенный шаг на каблуках"
                          className="min-h-[44px] w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 text-sm font-semibold text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
                        />
                      </label>

                      <label className="block space-y-1 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-[#3E393C]">
                            Описание к видео (видно под плеером)
                          </span>
                          <span className="text-[11px] tabular-nums text-[#6F686C]">
                            {editorLesson.description.length} симв.
                          </span>
                        </div>
                        <textarea
                          rows={4}
                          value={editorLesson.description}
                          onChange={(e) =>
                            setEditorLesson({ ...editorLesson, description: e.target.value })
                          }
                          placeholder="Расскажите, что разбирается в видео, на что обратить внимание, какая высота каблука подойдёт и таймкоды при необходимости..."
                          className="w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 py-2.5 text-xs leading-relaxed text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
                        />
                      </label>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block space-y-1 text-xs">
                          <span className="font-bold text-[#3E393C]">Польза / короткий подзаголовок</span>
                          <textarea
                            rows={2}
                            value={editorLesson.benefit}
                            onChange={(e) =>
                              setEditorLesson({ ...editorLesson, benefit: e.target.value })
                            }
                            placeholder="Какой результат получит участница после урока?"
                            className="w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 py-2 text-xs leading-relaxed focus:border-[#E91E78] focus:bg-white focus:outline-none"
                          />
                        </label>
                        <label className="block space-y-1 text-xs">
                          <span className="font-bold text-[#3E393C]">Инструкция к практике</span>
                          <textarea
                            rows={2}
                            value={editorLesson.instruction}
                            onChange={(e) =>
                              setEditorLesson({ ...editorLesson, instruction: e.target.value })
                            }
                            placeholder="Что повторить и снять для куратора?"
                            className="w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 py-2 text-xs leading-relaxed focus:border-[#E91E78] focus:bg-white focus:outline-none"
                          />
                        </label>
                      </div>
                    </section>

                    {/* Section 3: Навык, уровень и формат */}
                    <section className="space-y-4 rounded-[22px] border border-[#E5DEE2] bg-white p-4 sm:p-5">
                      <h3 className="text-sm font-extrabold text-[#111111]">
                        3. Навык, уровень и формат
                      </h3>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <label className="block space-y-1 text-xs">
                          <span className="font-bold text-[#3E393C]">Навык</span>
                          <select
                            value={editorLesson.skillId}
                            onChange={(e) =>
                              setEditorLesson({ ...editorLesson, skillId: e.target.value })
                            }
                            className="min-h-[42px] w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs font-semibold focus:border-[#E91E78] focus:bg-white focus:outline-none"
                          >
                            {SKILLS.map((sk) => (
                              <option key={sk.id} value={sk.id}>
                                {sk.name}
                              </option>
                            ))}
                          </select>
                        </label>

                        <label className="block space-y-1 text-xs">
                          <span className="font-bold text-[#3E393C]">Длительность (минут)</span>
                          <input
                            type="number"
                            min={1}
                            max={120}
                            value={editorLesson.durationMinutes}
                            onChange={(e) =>
                              setEditorLesson({
                                ...editorLesson,
                                durationMinutes: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="min-h-[42px] w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 text-xs font-semibold focus:border-[#E91E78] focus:bg-white focus:outline-none"
                          />
                        </label>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <span className="font-bold text-[#3E393C]">
                          Внутренний уровень сложности (скрыт от участниц)
                        </span>
                        <div className="grid grid-cols-3 gap-2">
                          {([1, 2, 3] as const).map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setEditorLesson({ ...editorLesson, internalLevel: lvl })}
                              className={`min-h-[40px] rounded-xl border text-xs font-bold transition-colors ${
                                editorLesson.internalLevel === lvl
                                  ? 'border-[#111111] bg-[#111111] text-white'
                                  : 'border-[#E5DEE2] bg-[#FAF8F6] text-[#5E575B] hover:border-[#111111]'
                              }`}
                            >
                              {lvl} · {LEVEL_LABELS[lvl]}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <span className="font-bold text-[#3E393C]">Где показывается урок</span>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                          <button
                            type="button"
                            onClick={() => setEditorLesson({ ...editorLesson, accessType: 'route' })}
                            className={`rounded-xl border p-3 text-left transition-colors ${
                              editorLesson.accessType === 'route'
                                ? 'border-[#E91E78] bg-[#FCD6E7]/35'
                                : 'border-[#E5DEE2] bg-[#FAF8F6]'
                            }`}
                          >
                            <p className="text-xs font-extrabold text-[#111111]">Основной маршрут</p>
                            <p className="mt-0.5 text-[11px] text-[#6F686C]">
                              Назначается алгоритмом по неделям
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditorLesson({ ...editorLesson, accessType: 'choreography' })
                            }
                            className={`rounded-xl border p-3 text-left transition-colors ${
                              editorLesson.accessType === 'choreography'
                                ? 'border-[#E91E78] bg-[#FCD6E7]/35'
                                : 'border-[#E5DEE2] bg-[#FAF8F6]'
                            }`}
                          >
                            <p className="text-xs font-extrabold text-[#111111]">
                              Хореография месяца
                            </p>
                            <p className="mt-0.5 text-[11px] text-[#6F686C]">
                              Появляется на главной (скрыто, если пусто)
                            </p>
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditorLesson({ ...editorLesson, accessType: 'bonus' })}
                            className={`rounded-xl border p-3 text-left transition-colors ${
                              editorLesson.accessType === 'bonus'
                                ? 'border-[#E91E78] bg-[#FCD6E7]/35'
                                : 'border-[#E5DEE2] bg-[#FAF8F6]'
                            }`}
                          >
                            <p className="text-xs font-extrabold text-[#111111]">Бонусный материал</p>
                            <p className="mt-0.5 text-[11px] text-[#6F686C]">
                              Учитывается отдельно в метриках
                            </p>
                          </button>
                        </div>
                      </div>

                      <label className="block space-y-1 text-xs">
                        <span className="font-bold text-[#3E393C]">Ссылка на обложку (необязательно)</span>
                        <input
                          type="url"
                          value={editorLesson.coverUrl || ''}
                          onChange={(e) =>
                            setEditorLesson({ ...editorLesson, coverUrl: e.target.value })
                          }
                          placeholder="https://..."
                          className="min-h-[40px] w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                        />
                      </label>
                    </section>

                    {/* Action Bar */}
                    <div className="sticky bottom-0 flex flex-wrap items-center justify-between gap-2 rounded-[22px] border border-[#E5DEE2] bg-white/95 p-3 shadow-lg backdrop-blur-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        {editorLesson.id && (
                          confirmDeleteId === editorLesson.id ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleDeleteLesson(editorLesson.id)}
                                className="min-h-[40px] rounded-full bg-[#D94343] px-3.5 text-xs font-bold text-white"
                              >
                                Точно удалить
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[40px] rounded-full border border-[#E5DEE2] px-3 text-xs font-bold text-[#6F686C]"
                              >
                                Отмена
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(editorLesson.id)}
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#FEE2E2] bg-[#FEF2F2] px-3.5 text-xs font-bold text-[#B91C1C]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Удалить</span>
                            </button>
                          )
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {editorLesson.publishStatus === 'published' ? (
                          <>
                            <button
                              type="button"
                              disabled={lessonSaving}
                              onClick={() => void handleSaveLesson('draft')}
                              className="min-h-[42px] rounded-full border border-[#E5DEE2] bg-white px-4 text-xs font-bold text-[#5E575B] hover:border-[#111111] hover:text-[#111111] disabled:opacity-50"
                            >
                              Снять в черновик
                            </button>
                            <button
                              type="button"
                              disabled={lessonSaving}
                              onClick={() => void handleSaveLesson('published')}
                              className="min-h-[42px] rounded-full bg-[#E91E78] px-5 text-xs font-extrabold text-white shadow-sm hover:bg-[#c91666] disabled:opacity-50"
                            >
                              {lessonSaving ? 'Сохраняем...' : 'Сохранить изменения'}
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              disabled={lessonSaving}
                              onClick={() => void handleSaveLesson('draft')}
                              className="min-h-[42px] rounded-full border border-[#E5DEE2] bg-white px-4 text-xs font-bold text-[#111111] hover:border-[#111111] disabled:opacity-50"
                            >
                              Сохранить черновик
                            </button>
                            <button
                              type="button"
                              disabled={lessonSaving}
                              onClick={() => void handleSaveLesson('published')}
                              className="min-h-[42px] rounded-full bg-[#E91E78] px-5 text-xs font-extrabold text-white shadow-sm hover:bg-[#c91666] disabled:opacity-50"
                            >
                              {lessonSaving ? 'Публикуем...' : 'Опубликовать урок'}
                            </button>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  /* --- LESSONS LIST VIEW --- */
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="text-base font-extrabold text-[#111111]">
                          Каталог уроков и видео
                        </h3>
                        <p className="text-xs text-[#6F686C]">
                          Уроки и материалы клуба. Добавляйте видео, редактируйте описание до и
                          после публикации.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setEditorLesson(createBlankLessonDraft())}
                        className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#E91E78] px-5 text-xs font-extrabold text-white shadow-sm transition-colors hover:bg-[#c91666]"
                      >
                        <Plus className="h-4 w-4" />
                        <span>Добавить урок</span>
                      </button>
                    </div>

                    {/* Нераспределённые видео из Kinescope */}
                    <section className="rounded-[22px] border border-[#E5DEE2] bg-white p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <h4 className="text-sm font-extrabold text-[#111111]">
                              Нераспределённые видео из Kinescope
                            </h4>
                            <span className="rounded-full bg-[#FCD6E7] px-2 py-0.5 text-[10.5px] font-extrabold text-[#B8135C] tabular-nums">
                              {unassignedVideos.length}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11.5px] text-[#6F686C]">
                            Если загрузили урок напрямую в Kinescope — он появится здесь. Нажмите
                            «Оформить как урок», заполните данные и опубликуйте.
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={unassignedLoading}
                          onClick={() => void loadUnassignedVideos(authedCode)}
                          className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-full border border-[#E5DEE2] bg-[#FAF8F6] px-3.5 text-xs font-bold text-[#111111] hover:border-[#E91E78] disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3.5 w-3.5 ${unassignedLoading ? 'animate-spin' : ''}`}
                          />
                          <span>Проверить Kinescope</span>
                        </button>
                      </div>

                      {unassignedError ? (
                        <p className="rounded-xl bg-[#FEE2E2] px-3 py-2 text-xs font-semibold text-[#991B1B]">
                          {unassignedError}
                        </p>
                      ) : unassignedLoading && unassignedVideos.length === 0 ? (
                        <p className="text-xs text-[#6F686C]">Проверяем видео в Kinescope...</p>
                      ) : unassignedVideos.length === 0 ? (
                        <p className="rounded-xl bg-[#FAF8F6] px-3.5 py-2.5 text-xs text-[#6F686C]">
                          Новых нераспределённых видео в Kinescope сейчас нет.
                        </p>
                      ) : (
                        <div className="space-y-2">
                          {unassignedVideos.map((v) => {
                            const mins = v.durationSeconds
                              ? Math.max(1, Math.round(v.durationSeconds / 60))
                              : 8;
                            return (
                              <div
                                key={v.videoId}
                                className="flex flex-col gap-3 rounded-2xl border border-[#EAE3E6] bg-[#FAF8F6] p-3 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="flex min-w-0 items-center gap-3">
                                  {v.posterUrl ? (
                                    <img
                                      src={v.posterUrl}
                                      alt=""
                                      className="h-14 w-24 shrink-0 rounded-xl object-cover bg-[#111111]"
                                    />
                                  ) : (
                                    <div className="flex h-14 w-24 shrink-0 items-center justify-center rounded-xl bg-[#111111] text-white/70">
                                      <Video className="h-5 w-5" />
                                    </div>
                                  )}
                                  <div className="min-w-0 space-y-1">
                                    <p className="truncate text-xs font-extrabold text-[#111111]">
                                      {v.title}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                                      <span
                                        className={`rounded-full px-2 py-0.5 font-bold ${
                                          v.status === 'done'
                                            ? 'bg-[#E3F9E5] text-[#1E6B38]'
                                            : 'bg-[#FEF3C7] text-[#92400E]'
                                        }`}
                                      >
                                        {v.status === 'done' ? 'Готово' : 'Обработка'}
                                      </span>
                                      <span className="font-semibold text-[#6F686C]">
                                        {mins} мин
                                      </span>
                                    </div>
                                  </div>
                                </div>

                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditorLesson({
                                      ...createBlankLessonDraft(),
                                      title: v.title === 'Без названия' ? '' : v.title,
                                      description: v.description || '',
                                      durationMinutes: mins,
                                      coverUrl: v.posterUrl || '',
                                      kinescopeVideoId: v.videoId,
                                      kinescopeEmbedUrl: v.embedUrl,
                                      publishStatus: 'draft',
                                    })
                                  }
                                  className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#111111] px-4 text-xs font-bold text-white hover:bg-[#E91E78]"
                                >
                                  <span>Оформить как урок →</span>
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>

                    {/* Quick Counters */}
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                      <div className="rounded-2xl border border-[#E5DEE2] bg-white px-3.5 py-2.5">
                        <p className="text-[11px] text-[#6F686C]">Всего</p>
                        <p className="text-xl font-extrabold text-[#111111] tabular-nums">{totalLessons}</p>
                      </div>
                      <div className="rounded-2xl border border-[#E5DEE2] bg-white px-3.5 py-2.5">
                        <p className="text-[11px] text-[#6F686C]">Опубликованы</p>
                        <p className="text-xl font-extrabold text-[#1E6B38] tabular-nums">{publishedCount}</p>
                      </div>
                      <div className="rounded-2xl border border-[#E5DEE2] bg-white px-3.5 py-2.5">
                        <p className="text-[11px] text-[#6F686C]">Черновики</p>
                        <p className="text-xl font-extrabold text-[#92400E] tabular-nums">{draftCount}</p>
                      </div>
                      <div className="rounded-2xl border border-[#E5DEE2] bg-white px-3.5 py-2.5">
                        <p className="text-[11px] text-[#6F686C]">Бонусы</p>
                        <p className="text-xl font-extrabold text-[#E91E78] tabular-nums">{bonusCount}</p>
                      </div>
                    </div>

                    {/* Search & Filters */}
                    <div className="space-y-2.5 rounded-2xl border border-[#E5DEE2] bg-white p-3">
                      <div className="flex flex-wrap gap-2">
                        <div className="relative min-w-[200px] flex-1">
                          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6F686C]" />
                          <input
                            type="text"
                            value={lessonSearch}
                            onChange={(e) => setLessonSearch(e.target.value)}
                            placeholder="Поиск по названию или описанию..."
                            className="min-h-[40px] w-full rounded-xl border border-[#E5DEE2] bg-[#FAF8F6] pl-10 pr-3 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <select
                          value={lessonSkillFilter}
                          onChange={(e) => setLessonSkillFilter(e.target.value)}
                          className="min-h-[40px] rounded-xl border border-[#E5DEE2] bg-[#FAF8F6] px-3 text-xs font-semibold text-[#111111]"
                        >
                          <option value="all">Все навыки</option>
                          {SKILLS.map((sk) => (
                            <option key={sk.id} value={sk.id}>
                              {sk.name}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { id: 'all' as const, label: 'Все' },
                          { id: 'published' as const, label: 'Опубликованы' },
                          { id: 'draft' as const, label: 'Черновики' },
                          { id: 'bonus' as const, label: 'Бонусы' },
                        ].map((chip) => (
                          <button
                            key={chip.id}
                            type="button"
                            onClick={() => setLessonStatusFilter(chip.id)}
                            className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                              lessonStatusFilter === chip.id
                                ? 'bg-[#111111] text-white'
                                : 'bg-[#F7F4F6] text-[#5E575B] hover:bg-[#EAE3E6]'
                            }`}
                          >
                            {chip.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {overviewLoading ? (
                      <p className="rounded-2xl bg-white p-6 text-center text-xs text-[#6F686C]">
                        Загружаем список уроков...
                      </p>
                    ) : filteredLessons.length === 0 ? (
                      <p className="rounded-2xl bg-white p-6 text-center text-xs text-[#6F686C]">
                        {totalLessons === 0
                          ? 'Уроков пока нет. Нажмите «Добавить урок», чтобы загрузить первое занятие.'
                          : 'По этим фильтрам уроки не найдены.'}
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {filteredLessons.map((lesson) => {
                          const hasVideo = Boolean(
                            (lesson.kinescopeVideoId || '').trim() ||
                              (lesson.kinescopeEmbedUrl || '').trim()
                          );
                          const skillName =
                            SKILL_MAP[lesson.skillId as SkillId]?.shortName || lesson.skillId;
                          return (
                            <div
                              key={lesson.id}
                              className="flex flex-col gap-3 rounded-[20px] border border-[#E5DEE2] bg-white p-4 transition-colors hover:border-[#D4C7CE] sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0 flex-1 space-y-1.5">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                      lesson.publishStatus === 'published'
                                        ? 'bg-[#E3F9E5] text-[#1E6B38]'
                                        : 'bg-[#FEF3C7] text-[#92400E]'
                                    }`}
                                  >
                                    {lesson.publishStatus === 'published' ? 'Опубликован' : 'Черновик'}
                                  </span>
                                  <span className="inline-flex rounded-full bg-[#F3EFF1] px-2.5 py-0.5 text-[10.5px] font-bold text-[#3E393C]">
                                    {skillName} · {LEVEL_LABELS[lesson.internalLevel] || lesson.internalLevel}
                                  </span>
                                  <span className="inline-flex rounded-full bg-[#FCD6E7]/55 px-2.5 py-0.5 text-[10.5px] font-bold text-[#B8135C]">
                                    {lesson.accessType === 'choreography'
                                      ? 'Хореография месяца'
                                      : lesson.accessType === 'bonus'
                                      ? 'Бонус'
                                      : 'Маршрут'}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                      hasVideo
                                        ? 'bg-[#E0F2FE] text-[#0369A1]'
                                        : 'bg-[#F3F4F6] text-[#6B7280]'
                                    }`}
                                  >
                                    <Video className="h-3 w-3" />
                                    {hasVideo ? 'Видео есть' : 'Нет видео'}
                                  </span>
                                  <span className="text-[11px] font-semibold text-[#6F686C]">
                                    {lesson.durationMinutes} мин
                                  </span>
                                </div>

                                <h4 className="text-sm font-extrabold text-[#111111]">
                                  {lesson.title}
                                </h4>

                                <p className="line-clamp-2 text-xs leading-relaxed text-[#6F686C]">
                                  {lesson.description || 'Описание к видео ещё не заполнено.'}
                                </p>
                              </div>

                              <div className="flex shrink-0 flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => void handleQuickTogglePublish(lesson)}
                                  className="min-h-[38px] rounded-full border border-[#E5DEE2] bg-white px-3.5 text-xs font-bold text-[#5E575B] transition-colors hover:border-[#111111] hover:text-[#111111]"
                                >
                                  {lesson.publishStatus === 'published'
                                    ? 'В черновик'
                                    : 'Опубликовать'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditorLesson(lesson)}
                                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#111111] px-4 text-xs font-bold text-white transition-colors hover:bg-[#E91E78]"
                                >
                                  <Pencil className="h-3.5 w-3.5" />
                                  <span>Редактировать</span>
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )
              )}

              {/* ============ TAB: УЧАСТНИЦЫ ============ */}
              {tab === 'members' && isAdminOrOwner && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-2xl border border-[#E5DEE2] bg-white p-3.5">
                      <p className="text-[11px] text-[#6F686C]">Всего участниц</p>
                      <p className="text-2xl font-extrabold tabular-nums">{totalMembers}</p>
                    </div>
                    <div className="rounded-2xl border border-[#E5DEE2] bg-white p-3.5">
                      <p className="text-[11px] text-[#6F686C]">Активный доступ</p>
                      <p className="text-2xl font-extrabold text-[#1E6B38] tabular-nums">
                        {activeMembersCount}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-[#E5DEE2] bg-white p-3.5">
                      <p className="text-[11px] text-[#6F686C]">Без привязки оплаты</p>
                      <p
                        className={`text-2xl font-extrabold tabular-nums ${
                          unmatchedCount > 0 ? 'text-[#B91C1C]' : 'text-[#111111]'
                        }`}
                      >
                        {unmatchedCount}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-[22px] border border-[#E5DEE2] bg-white p-4 space-y-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#111111]">
                        Выдать доступ вручную по Telegram ID
                      </h3>
                      <p className="mt-0.5 text-[11.5px] text-[#6F686C]">
                        Сразу открывает приложение, уроки и Точку Б без оплаты и ожидания 4 / 11 января.
                      </p>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[1.2fr_1fr_1fr_auto]">
                      <input
                        type="text"
                        value={quickGrantTgId}
                        onChange={(e) => setQuickGrantTgId(e.target.value)}
                        placeholder="Telegram ID (напр. 123456789)"
                        className="min-h-[40px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={quickGrantName}
                        onChange={(e) => setQuickGrantName(e.target.value)}
                        placeholder="Имя (необязательно)"
                        className="min-h-[40px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                      />
                      <input
                        type="date"
                        value={quickGrantUntil}
                        onChange={(e) => setQuickGrantUntil(e.target.value)}
                        className="min-h-[40px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={quickGrantSaving}
                        onClick={async () => {
                          if (!staffRole || !quickGrantTgId.trim()) {
                            showToast('Введите Telegram ID.', 'error');
                            return;
                          }
                          setQuickGrantSaving(true);
                          const res = await grantOrRevokeManualAccessApi(
                            authedCode,
                            {
                              memberTelegramId: quickGrantTgId.trim(),
                              name: quickGrantName.trim() || undefined,
                              mode: 'grant',
                              untilIso: `${quickGrantUntil}T23:59:59+03:00`,
                            },
                            user.telegramId
                          );
                          setQuickGrantSaving(false);
                          if (res.ok) {
                            setQuickGrantTgId('');
                            setQuickGrantName('');
                            await loadStaffData(authedCode, staffRole, memberSearch);
                            showToast(`Полный доступ выдан до ${quickGrantUntil}.`);
                          } else {
                            showToast(res.error || 'Не удалось выдать доступ.', 'error');
                          }
                        }}
                        className="min-h-[40px] rounded-full bg-[#1E6B38] px-4 text-xs font-extrabold text-white transition-colors hover:bg-[#16522a] disabled:opacity-50"
                      >
                        {quickGrantSaving ? 'Сохраняем...' : 'Выдать доступ'}
                      </button>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6F686C]" />
                      <input
                        type="text"
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && staffRole) {
                            void loadStaffData(authedCode, staffRole, memberSearch);
                          }
                        }}
                        placeholder="Поиск по имени, email или Telegram ID"
                        className="min-h-[42px] w-full rounded-full border border-[#E5DEE2] bg-white pl-10 pr-4 text-xs focus:border-[#E91E78] focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        staffRole && void loadStaffData(authedCode, staffRole, memberSearch)
                      }
                      className="min-h-[42px] rounded-full bg-[#111111] px-5 text-xs font-bold text-white"
                    >
                      Найти
                    </button>
                  </div>

                  {(overview?.unmatchedPayments?.length ?? 0) > 0 && (
                    <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-xs">
                      <p className="font-extrabold text-[#991B1B]">
                        Несопоставленные платежи GetCourse ({overview!.unmatchedPayments.length})
                      </p>
                      <div className="mt-2 space-y-1">
                        {overview!.unmatchedPayments.map((p) => (
                          <p key={p.id} className="text-[#7F1D1D]">
                            {p.email || 'без email'} · Заказ {p.orderId || '—'} ·{' '}
                            {p.resolved ? 'связан' : 'ждёт привязки в Telegram'}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Журнал входящих вебхуков GetCourse (только тех. специалист) */}
                  {isTech && (
                  <div className="rounded-2xl border border-[#E5DEE2] bg-white p-4 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-extrabold text-[#111111]">
                        Журнал вебхуков GetCourse ({overview?.webhookLogs?.length ?? 0})
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          staffRole &&
                          void loadStaffData(authedCode, staffRole, memberSearch)
                        }
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E91E78] hover:underline"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Обновить</span>
                      </button>
                    </div>
                    {(overview?.webhookLogs?.length ?? 0) === 0 ? (
                      <p className="mt-2 text-[#6F686C]">
                        Вебхуки от GetCourse ещё не поступали — проверьте запуск процесса в GetCourse.
                      </p>
                    ) : (
                      <div className="mt-2 max-h-56 space-y-1.5 overflow-y-auto">
                        {(overview?.webhookLogs ?? []).map((log) => (
                          <div
                            key={log.id}
                            className="rounded-xl border border-[#F0EAED] bg-[#FAF8F6] px-3 py-2 text-[11px]"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                    log.ok
                                      ? 'bg-[#E3F9E5] text-[#1E6B38]'
                                      : 'bg-[#FEE2E2] text-[#991B1B]'
                                  }`}
                                >
                                  {log.statusCode}
                                </span>
                                <span className="font-bold text-[#111111]">
                                  {log.event || 'без event'}
                                </span>
                                {log.duplicate && (
                                  <span className="rounded-full bg-[#FEF3C7] px-2 py-0.5 text-[10px] font-bold text-[#92400E]">
                                    повтор
                                  </span>
                                )}
                              </div>
                              <span className="text-[10.5px] text-[#6F686C]">
                                {new Date(log.receivedAtIso).toLocaleString('ru-RU', {
                                  day: '2-digit',
                                  month: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            </div>
                            <p className="mt-1 break-all text-[#3E393C]">
                              email: <strong>{log.rawEmail || '—'}</strong> · order:{' '}
                              <strong>{log.rawOrderId || '—'}</strong> · tg:{' '}
                              <strong>{log.rawTelegramId || '—'}</strong> →{' '}
                              {log.linkedTelegramId ? (
                                <strong className="text-[#1E6B38]">
                                  связан ({log.linkedTelegramId})
                                </strong>
                              ) : (
                                <span className="text-[#B91C1C]">не связан</span>
                              )}
                            </p>
                            {log.error && (
                              <p className="mt-0.5 font-semibold text-[#991B1B]">{log.error}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                  )}

                  {(overview?.members?.length ?? 0) === 0 ? (
                    <div className="rounded-2xl border border-[#E5DEE2] bg-white p-8 text-center text-xs text-[#6F686C]">
                      Список участниц пока пуст. Как только участница пройдёт онбординг, она появится
                      здесь.
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {(overview?.members ?? []).map((m: StaffMemberWithSub) => {
                        const isOpen = expandedMemberId === m.telegramId;
                        const subStatus = SUB_STATUS_LABELS[m.subscription?.status || 'none'] ?? SUB_STATUS_LABELS.none;
                        const manualDate = memberManualDates[m.telegramId] || '2027-04-01';
                        const pointAChip = formatCheckpointStatusRu(m.pointAStatus);
                        const pointBChip = formatCheckpointStatusRu(m.pointBStatus);
                        const chatLinkVal = memberChatEdits[m.telegramId] ?? m.curatorChatLink ?? '';
                        const clubLinkVal =
                          memberClubChannelEdits[m.telegramId] ??
                          m.clubChannelLink ??
                          overview?.chatSettings?.clubChannelLink ??
                          '';
                        return (
                          <div
                            key={m.telegramId}
                            className="overflow-hidden rounded-[20px] border border-[#E5DEE2] bg-white"
                          >
                            <button
                              type="button"
                              onClick={() => setExpandedMemberId(isOpen ? null : m.telegramId)}
                              className="flex w-full flex-wrap items-center justify-between gap-2 p-4 text-left hover:bg-[#FAF8F6]"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-sm font-extrabold text-[#111111]">
                                    {m.name}
                                  </span>
                                  {m.supportPreference === 'self_paced' && (
                                    <span className="rounded-full bg-[#EDE9FE] px-2.5 py-0.5 text-[10px] font-bold text-[#6D28D9]">
                                      В своём ритме
                                    </span>
                                  )}
                                  <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${subStatus.className}`}>
                                    {subStatus.label}
                                  </span>
                                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${pointAChip.className}`}>
                                    А: {pointAChip.label}
                                  </span>
                                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${pointBChip.className}`}>
                                    Б: {pointBChip.label}
                                  </span>
                                </div>
                                <p className="mt-1 text-xs text-[#6F686C]">
                                  {m.telegramId} {m.email ? `· ${m.email}` : ''} · Куратор:{' '}
                                  <strong className="text-[#3E393C]">
                                    {m.assignedCuratorName || 'не назначен'}
                                  </strong>
                                </p>
                              </div>
                              <ChevronDown
                                className={`h-4 w-4 shrink-0 text-[#6F686C] transition-transform ${
                                  isOpen ? 'rotate-180' : ''
                                }`}
                              />
                            </button>

                            {isOpen && (
                              <div className="space-y-4 border-t border-[#F0EAED] bg-[#FAF8F6]/70 p-4 text-xs">
                                {/* Анкета участницы (ADM-01) */}
                                <div className="rounded-xl border border-[#E5DEE2] bg-white p-3 space-y-2">
                                  <p className="font-bold text-[#111111]">Анкета и формат</p>
                                  <p className="text-[#3E393C]">
                                    Цель: <strong>{m.goalLabel || 'не указана'}</strong> · Направление:{' '}
                                    <strong>{m.directionId ? (DIRECTIONS.find((d) => d.id === m.directionId)?.title || m.directionId) : '—'}</strong> ·
                                    Формат: <strong>{m.supportPreference === 'self_paced' ? 'В своём ритме' : m.supportPreference === 'support' ? 'С поддержкой куратора' : '—'}</strong>
                                  </p>
                                  {m.initialScores && (
                                    <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
                                      {SKILLS.map((sk) => (
                                        <div key={sk.id} className="rounded-lg bg-[#FAF8F6] px-2 py-1 text-center">
                                          <p className="truncate text-[10px] text-[#6F686C]">{sk.shortName}</p>
                                          <p className="font-extrabold text-[#111111]">{m.initialScores?.[sk.id] ?? '—'}</p>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                {/* Платежи и 3 даты подписки (без данных карт, ADM-01) */}
                                <div className="grid gap-2 sm:grid-cols-4">
                                  <div className="rounded-xl bg-white p-3">
                                    <p className="text-[11px] text-[#6F686C]">Оплачено до</p>
                                    <p className="mt-0.5 font-bold text-[#111111]">
                                      {formatDateShort(m.subscription?.paidUntilIso)}
                                    </p>
                                  </div>
                                  <div className="rounded-xl bg-white p-3">
                                    <p className="text-[11px] text-[#6F686C]">Фактический доступ до</p>
                                    <p className="mt-0.5 font-bold text-[#111111]">
                                      {formatDateShort(m.subscription?.accessUntilIso)}
                                    </p>
                                  </div>
                                  <div className="rounded-xl bg-white p-3">
                                    <p className="text-[11px] text-[#6F686C]">Автопродление</p>
                                    <p className="mt-0.5 font-bold text-[#111111]">
                                      {m.subscription?.autoRenewStatus === 'enabled'
                                        ? 'Включено'
                                        : m.subscription?.autoRenewStatus === 'disabled'
                                        ? 'Отключено'
                                        : 'Неизвестно'}
                                    </p>
                                  </div>
                                  <div className="rounded-xl bg-white p-3">
                                    <p className="text-[11px] text-[#6F686C]">Заказ / событие</p>
                                    <p className="mt-0.5 truncate font-bold text-[#111111]">
                                      {m.subscription?.orderId ? `№${m.subscription.orderId} · ` : ''}
                                      {formatSubscriptionEventRu(m.subscription?.lastEvent)}
                                    </p>
                                    {m.subscription?.lastPaymentFailedAtIso && (
                                      <p className="mt-0.5 text-[10px] font-bold text-[#B91C1C]">
                                        Сбой: {formatDateShort(m.subscription.lastPaymentFailedAtIso)}
                                      </p>
                                    )}
                                  </div>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                  <div className="rounded-xl border border-[#E5DEE2] bg-white p-3 space-y-2">
                                    <p className="font-bold text-[#111111]">Куратор и ссылка на TG-чат</p>
                                    <select
                                      value={m.assignedCuratorId || ''}
                                      onChange={async (e) => {
                                        const nextCurId = e.target.value;
                                        if (!staffRole || !nextCurId) return;
                                        const res = await assignCuratorApi(
                                          authedCode,
                                          {
                                            memberTelegramId: m.telegramId,
                                            curatorId: nextCurId,
                                            curatorChatLink: chatLinkVal || undefined,
                                          },
                                          user.telegramId
                                        );
                                        if (res.ok) {
                                          await loadStaffData(authedCode, staffRole, memberSearch);
                                          showToast('Куратор назначен вручную — прежний потерял доступ.');
                                        } else {
                                          showToast(res.error || 'Не удалось назначить куратора.', 'error');
                                        }
                                      }}
                                      className="min-h-[38px] w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs font-semibold"
                                    >
                                      <option value="">— Выберите куратора —</option>
                                      {(overview?.curators ?? []).map((c) => (
                                        <option key={c.id} value={c.id}>
                                          {c.name}
                                        </option>
                                      ))}
                                    </select>
                                    <div className="space-y-1.5">
                                      <p className="text-[11px] font-semibold text-[#6F686C]">
                                        Чат с куратором (вручную)
                                      </p>
                                      <div className="flex gap-1.5">
                                        <input
                                          type="url"
                                          value={chatLinkVal}
                                          onChange={(e) =>
                                            setMemberChatEdits((prev) => ({
                                              ...prev,
                                              [m.telegramId]: e.target.value,
                                            }))
                                          }
                                          placeholder="https://t.me/..."
                                          className="min-h-[36px] flex-1 rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-2.5 text-[11px]"
                                        />
                                      </div>
                                      <p className="pt-1 text-[11px] font-semibold text-[#6F686C]">
                                        Канал клуба (вручную)
                                      </p>
                                      <div className="flex gap-1.5">
                                        <input
                                          type="url"
                                          value={clubLinkVal}
                                          onChange={(e) =>
                                            setMemberClubChannelEdits((prev) => ({
                                              ...prev,
                                              [m.telegramId]: e.target.value,
                                            }))
                                          }
                                          placeholder="https://t.me/..."
                                          className="min-h-[36px] flex-1 rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-2.5 text-[11px]"
                                        />
                                        <button
                                          type="button"
                                          onClick={async () => {
                                            if (!staffRole) return;
                                            const res = await assignMemberChatLinksApi(
                                              authedCode,
                                              {
                                                memberTelegramId: m.telegramId,
                                                curatorChatLink: chatLinkVal.trim() || undefined,
                                                clubChannelLink: clubLinkVal.trim() || undefined,
                                              },
                                              user.telegramId
                                            );
                                            if (res.ok) {
                                              await loadStaffData(authedCode, staffRole, memberSearch);
                                              showToast('Ссылки на чаты участницы сохранены.');
                                            } else {
                                              showToast(res.error || 'Не удалось сохранить ссылки.', 'error');
                                            }
                                          }}
                                          className="min-h-[36px] rounded-xl bg-[#111111] px-3 text-[11px] font-bold text-white"
                                        >
                                          Сохранить
                                        </button>
                                      </div>
                                    </div>
                                  </div>

                                  <div className="rounded-xl border border-[#E5DEE2] bg-white p-3 space-y-2">
                                    <p className="font-bold text-[#111111]">
                                      Ручной доступ (не влияет на оплаты GetCourse)
                                    </p>
                                    <input
                                      type="date"
                                      value={manualDate}
                                      onChange={(e) =>
                                        setMemberManualDates((prev) => ({
                                          ...prev,
                                          [m.telegramId]: e.target.value,
                                        }))
                                      }
                                      className="min-h-[38px] w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs"
                                    />
                                    <div className="flex gap-2">
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          if (!staffRole) return;
                                          const res = await grantOrRevokeManualAccessApi(
                                            authedCode,
                                            {
                                              memberTelegramId: m.telegramId,
                                              mode: 'grant',
                                              untilIso: `${manualDate}T23:59:59+03:00`,
                                            },
                                            user.telegramId
                                          );
                                          if (res.ok) {
                                            await loadStaffData(authedCode, staffRole, memberSearch);
                                            showToast(`Доступ для ${m.name} выдан до ${manualDate}.`);
                                          } else {
                                            showToast(res.error || 'Ошибка.', 'error');
                                          }
                                        }}
                                        className="min-h-[36px] flex-1 rounded-full bg-[#1E6B38] px-3 text-[11px] font-bold text-white"
                                      >
                                        Выдать / продлить
                                      </button>
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          if (!staffRole) return;
                                          const res = await grantOrRevokeManualAccessApi(
                                            authedCode,
                                            {
                                              memberTelegramId: m.telegramId,
                                              mode: 'revoke',
                                            },
                                            user.telegramId
                                          );
                                          if (res.ok) {
                                            await loadStaffData(authedCode, staffRole, memberSearch);
                                            showToast(`Доступ для ${m.name} отозван.`);
                                          } else {
                                            showToast(res.error || 'Ошибка.', 'error');
                                          }
                                        }}
                                        className="min-h-[36px] rounded-full bg-[#B91C1C] px-3.5 text-[11px] font-bold text-white"
                                      >
                                        Отозвать
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ============ TAB: КУРАТОРЫ И ЧАТЫ ============ */}
              {tab === 'curators' && isAdminOrOwner && (
                <div className="space-y-4">
                  {/* Управление ссылками на чаты и автораспределение */}
                  <div className="rounded-[22px] border border-[#E5DEE2] bg-white p-4 space-y-3 sm:p-5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-extrabold text-[#111111]">
                          Управление ссылками на чаты
                        </h3>
                        <p className="mt-0.5 text-xs text-[#6F686C]">
                          В профиле участницы отображаются 2 ссылки: чат с куратором и канал клуба.
                        </p>
                      </div>
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#FAF8F6] px-3 py-1.5 text-[11px] font-bold text-[#111111]">
                        <input
                          type="checkbox"
                          checked={autoDistributeDraft}
                          onChange={async (e) => {
                            const checked = e.target.checked;
                            setAutoDistributeDraft(checked);
                            if (!staffRole) return;
                            const res = await updateChatSettingsApi(
                              authedCode,
                              {
                                autoDistributeEnabled: checked,
                              },
                              user.telegramId
                            );
                            if (res.ok) {
                              await loadStaffData(authedCode, staffRole, memberSearch);
                              showToast(
                                checked
                                  ? 'Автораспределение новых участниц включено.'
                                  : 'Автораспределение выключено.'
                              );
                            }
                          }}
                          className="accent-[#E91E78]"
                        />
                        <span>Автораспределение</span>
                      </label>
                    </div>

                    <div className="space-y-2.5">
                      <label className="text-[11px] font-bold text-[#6F686C]">
                        Ссылка на канал клуба (для всех по умолчанию)
                      </label>
                      <input
                        type="url"
                        value={clubChannelDraft}
                        onChange={(e) => setClubChannelDraft(e.target.value)}
                        placeholder="https://t.me/..."
                        className="min-h-[40px] w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                      />

                      {isTech && (
                        <div className="space-y-2 rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="text-[11px] font-bold text-[#111111]">
                              Автодобавление и автоудаление в закрытом канале (chat_id)
                            </label>
                            <label className="inline-flex cursor-pointer items-center gap-1.5 text-[11px] font-bold text-[#111111]">
                              <input
                                type="checkbox"
                                checked={autoManageChannelDraft}
                                onChange={(e) => setAutoManageChannelDraft(e.target.checked)}
                                className="accent-[#E91E78]"
                              />
                              <span>Включено</span>
                            </label>
                          </div>
                          <input
                            type="text"
                            value={clubChannelChatIdDraft}
                            onChange={(e) => setClubChannelChatIdDraft(e.target.value)}
                            placeholder="Например: -1001234567890"
                            className="min-h-[38px] w-full rounded-xl border border-[#DDD5D9] bg-white px-3 text-xs focus:border-[#E91E78] focus:outline-none"
                          />
                          <p className="text-[10.5px] leading-relaxed text-[#6F686C]">
                            Добавьте бота администратором закрытого канала с правами «Приглашать
                            пользователей» и «Блокировать пользователей». При оплате бот выдаст
                            одноразовую ссылку, а при окончании подписки автоматически удалит
                            участницу (без вечного бана).
                          </p>
                        </div>
                      )}

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!staffRole || !clubChannelDraft.trim()) return;
                            const res = await updateChatSettingsApi(
                              authedCode,
                              {
                                clubChannelLink: clubChannelDraft.trim(),
                                autoDistributeEnabled: autoDistributeDraft,
                                ...(isTech
                                  ? {
                                      clubChannelChatId: clubChannelChatIdDraft.trim(),
                                      autoManageChannelAccess: autoManageChannelDraft,
                                    }
                                  : {}),
                              },
                              user.telegramId
                            );
                            if (res.ok) {
                              await loadStaffData(authedCode, staffRole, memberSearch);
                              showToast('Настройки канала клуба сохранены.');
                            } else {
                              showToast(res.error || 'Не удалось сохранить настройки.', 'error');
                            }
                          }}
                          className="min-h-[40px] rounded-full bg-[#111111] px-5 text-xs font-bold text-white hover:bg-[#E91E78]"
                        >
                          Сохранить канал
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2 border-t border-[#F0EAED] pt-3">
                      <p className="text-[11px] font-bold text-[#6F686C]">
                        Пул чатов для автоматического распределения ({overview?.chatSettings?.curatorChatPool?.length ?? 0})
                      </p>
                      <div className="space-y-1.5">
                        {(overview?.chatSettings?.curatorChatPool ?? []).map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-bold text-[#111111]">{item.title}</p>
                              <p className="truncate text-[11px] text-[#6F686C]">{item.link}</p>
                            </div>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!staffRole) return;
                                const nextPool = (overview?.chatSettings?.curatorChatPool ?? []).filter(
                                  (p) => p.id !== item.id
                                );
                                const res = await updateChatSettingsApi(
                                  authedCode,
                                  {
                                    curatorChatPool: nextPool,
                                  },
                                  user.telegramId
                                );
                                if (res.ok) {
                                  await loadStaffData(authedCode, staffRole, memberSearch);
                                  showToast('Чат удалён из пула.');
                                }
                              }}
                              className="rounded-full p-1.5 text-[#6F686C] hover:bg-white hover:text-[#B91C1C]"
                              aria-label="Удалить чат из пула"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]">
                        <input
                          type="text"
                          value={newPoolTitle}
                          onChange={(e) => setNewPoolTitle(e.target.value)}
                          placeholder="Название чата"
                          className="min-h-[38px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs"
                        />
                        <input
                          type="url"
                          value={newPoolLink}
                          onChange={(e) => setNewPoolLink(e.target.value)}
                          placeholder="https://t.me/..."
                          className="min-h-[38px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!staffRole || !newPoolTitle.trim() || !newPoolLink.trim()) {
                              showToast('Заполните название и ссылку чата.', 'error');
                              return;
                            }
                            const nextPool = [
                              ...(overview?.chatSettings?.curatorChatPool ?? []),
                              {
                                id: `chat_${Date.now()}`,
                                title: newPoolTitle.trim(),
                                link: newPoolLink.trim(),
                              },
                            ];
                            const res = await updateChatSettingsApi(
                              authedCode,
                              {
                                curatorChatPool: nextPool,
                              },
                              user.telegramId
                            );
                            if (res.ok) {
                              setNewPoolTitle('');
                              setNewPoolLink('https://t.me/');
                              await loadStaffData(authedCode, staffRole, memberSearch);
                              showToast('Чат добавлен в пул распределения.');
                            }
                          }}
                          className="inline-flex min-h-[38px] items-center justify-center gap-1 rounded-full bg-[#FCD6E7] px-4 text-xs font-bold text-[#111111] hover:bg-[#E91E78] hover:text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>В пул</span>
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={async () => {
                            if (!staffRole) return;
                            const res = await autoDistributeChatsApi(
                              authedCode,
                              false,
                              user.telegramId
                            );
                            if (res.ok) {
                              await loadStaffData(authedCode, staffRole, memberSearch);
                              showToast(
                                `Распределено участниц по чатам: ${res.updatedCount ?? 0}.`
                              );
                            } else {
                              showToast(res.error || 'Не удалось распределить участниц.', 'error');
                            }
                          }}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#E91E78] px-4 text-xs font-bold text-white hover:bg-[#c91666]"
                        >
                          <RefreshCw className="h-3.5 w-3.5" />
                          <span>Распределить всех по чатам автоматически</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-[22px] border border-[#E5DEE2] bg-white p-4 space-y-3 sm:p-5">
                    <h3 className="text-sm font-extrabold text-[#111111]">Добавить куратора</h3>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={newCuratorName}
                        onChange={(e) => setNewCuratorName(e.target.value)}
                        placeholder="Имя и фамилия"
                        className="min-h-[42px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                      />
                      <input
                        type="text"
                        value={newCuratorTgId}
                        onChange={(e) => setNewCuratorTgId(e.target.value)}
                        placeholder="Telegram ID или @username"
                        className="min-h-[42px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                      />
                      <input
                        type="url"
                        value={newCuratorLink}
                        onChange={(e) => setNewCuratorLink(e.target.value)}
                        placeholder="Ссылка на общий Telegram-чат"
                        className="min-h-[42px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!staffRole || !newCuratorName.trim()) {
                          showToast('Введите имя куратора.', 'error');
                          return;
                        }
                        const res = await addCuratorApi(
                          authedCode,
                          {
                            name: newCuratorName,
                            telegramId: newCuratorTgId.trim() || undefined,
                            telegramChatLink: newCuratorLink,
                          },
                          user.telegramId
                        );
                        if (res.ok) {
                          setNewCuratorName('');
                          setNewCuratorTgId('');
                          setNewCuratorLink('https://t.me/');
                          await loadStaffData(authedCode, staffRole, memberSearch);
                          showToast('Куратор добавлен и синхронизирован с командой.');
                        } else {
                          showToast(res.error || 'Не удалось добавить куратора.', 'error');
                        }
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#111111] px-5 text-xs font-bold text-white hover:bg-[#E91E78]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Добавить куратора</span>
                    </button>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {(overview?.workload ?? []).map((w) => {
                      const editedLink = curatorChatEdits[w.curatorId] ?? w.telegramChatLink;
                      const editedTg =
                        curatorTgEdits[w.curatorId] ?? w.telegramId ?? w.username ?? '';
                      return (
                        <div
                          key={w.curatorId}
                          className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <h4 className="truncate text-sm font-extrabold text-[#111111]">
                                {w.name}
                              </h4>
                              <p className="truncate text-[11px] text-[#6F686C]">
                                {w.telegramId || w.username || 'Telegram ID не указан'}
                              </p>
                            </div>
                            <a
                              href={w.telegramChatLink}
                              target="_blank"
                              rel="noreferrer"
                              className="shrink-0 text-xs font-bold text-[#E91E78] hover:underline"
                            >
                              Открыть чат ↗
                            </a>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-center text-xs">
                            <div className="rounded-xl bg-[#FAF8F6] p-2">
                              <p className="text-[10px] text-[#6F686C]">Участниц</p>
                              <p className="text-base font-extrabold">{w.assignedMembersCount}</p>
                            </div>
                            <div className="rounded-xl bg-[#FAF8F6] p-2">
                              <p className="text-[10px] text-[#6F686C]">Очередь</p>
                              <p className="text-base font-extrabold text-[#E91E78]">{w.pendingQueueCount}</p>
                            </div>
                            <div className="rounded-xl bg-[#FAF8F6] p-2">
                              <p className="text-[10px] text-[#6F686C]">Точка А</p>
                              <p className="text-base font-extrabold">{w.pendingPointACount}</p>
                            </div>
                          </div>
                          <div className="space-y-1.5 pt-1">
                            <input
                              type="text"
                              value={editedTg}
                              onChange={(e) =>
                                setCuratorTgEdits((prev) => ({
                                  ...prev,
                                  [w.curatorId]: e.target.value,
                                }))
                              }
                              placeholder="Telegram ID или @username"
                              className="min-h-[34px] w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-2.5 text-[11px]"
                            />
                            <div className="flex gap-1.5">
                              <input
                                type="url"
                                value={editedLink}
                                onChange={(e) =>
                                  setCuratorChatEdits((prev) => ({
                                    ...prev,
                                    [w.curatorId]: e.target.value,
                                  }))
                                }
                                placeholder="https://t.me/..."
                                className="min-h-[34px] flex-1 rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-2.5 text-[11px]"
                              />
                              <button
                                type="button"
                                onClick={async () => {
                                  if (!staffRole) return;
                                  const res = await addCuratorApi(
                                    authedCode,
                                    {
                                      id: w.curatorId,
                                      name: w.name,
                                      telegramId: editedTg.trim() || w.telegramId || undefined,
                                      telegramChatLink: editedLink.trim(),
                                    },
                                    user.telegramId
                                  );
                                  if (res.ok) {
                                    await loadStaffData(authedCode, staffRole, memberSearch);
                                    showToast(`Данные куратора ${w.name} обновлены.`);
                                  } else {
                                    showToast(res.error || 'Не удалось обновить куратора.', 'error');
                                  }
                                }}
                                className="min-h-[34px] rounded-xl bg-[#111111] px-3 text-[11px] font-bold text-white"
                              >
                                Сохранить
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* ============ TAB: ПАНЕЛЬ КУРАТОРА (2-ШАГОВЫЙ СЦЕНАРИЙ) ============ */}
              {tab === 'reviews' && (() => {
                const curatorMembersList: StaffMemberWithSub[] = overview?.members ?? [];
                const allServerSubs = overview?.submissions ?? [];
                const getMemberSubs = (m: StaffMemberWithSub) =>
                  allServerSubs.filter((s) => normTg(s.memberTelegramId) === normTg(m.telegramId));
                const isPendingSub = (s: PracticeSubmission) =>
                  s.status === 'submitted' || s.status === 'in_review';

                const waitACount = curatorMembersList.filter(
                  (m) =>
                    m.pointAStatus === 'submitted' ||
                    m.pointAStatus === 'in_review' ||
                    getMemberSubs(m).some((s) => s.type === 'diagnostic' && isPendingSub(s))
                ).length;
                const waitBCount = curatorMembersList.filter(
                  (m) =>
                    m.pointBStatus === 'submitted' ||
                    m.pointBStatus === 'in_review' ||
                    getMemberSubs(m).some((s) => s.type === 'point_b' && isPendingSub(s))
                ).length;
                const waitPracticeCount = curatorMembersList.filter((m) =>
                  getMemberSubs(m).some(
                    (s) => (s.type === 'practice' || s.type === 'checkpoint') && isPendingSub(s)
                  )
                ).length;

                const filteredCuratorMembers = curatorMembersList.filter((m) => {
                  const q = curatorSearch.trim().toLowerCase();
                  if (q && !m.name.toLowerCase().includes(q) && !(m.username || '').toLowerCase().includes(q)) {
                    return false;
                  }
                  const mSubs = getMemberSubs(m);
                  if (curatorFilter === 'pending') {
                    return (
                      m.pointAStatus === 'submitted' ||
                      m.pointAStatus === 'in_review' ||
                      m.pointBStatus === 'submitted' ||
                      m.pointBStatus === 'in_review' ||
                      mSubs.some(isPendingSub)
                    );
                  }
                  if (curatorFilter === 'point_a') {
                    return (
                      m.pointAStatus === 'submitted' ||
                      m.pointAStatus === 'in_review' ||
                      mSubs.some((s) => s.type === 'diagnostic' && isPendingSub(s))
                    );
                  }
                  if (curatorFilter === 'point_b') {
                    return (
                      m.pointBStatus === 'submitted' ||
                      m.pointBStatus === 'in_review' ||
                      mSubs.some((s) => s.type === 'point_b' && isPendingSub(s))
                    );
                  }
                  if (curatorFilter === 'practice') {
                    return mSubs.some((s) => s.type === 'practice' || s.type === 'checkpoint');
                  }
                  if (curatorFilter === 'self_paced') {
                    return m.supportPreference === 'self_paced';
                  }
                  return true;
                });

                const selectedMember = selectedCuratorMemberId
                  ? curatorMembersList.find((m) => m.telegramId === selectedCuratorMemberId) ?? null
                  : null;

                if (!selectedMember) {
                  // --- ШАГ 1: СПИСОК МОИХ УЧАСТНИЦ И ОЧЕРЕДЬ ---
                  return (
                    <div className="space-y-4">
                      <div>
                        <h3 className="text-base font-extrabold text-[#111111]">
                          Мои участницы и очередь проверок
                        </h3>
                        <p className="text-xs text-[#6F686C]">
                          Выберите участницу, чтобы посмотреть видео Точки А / Б и практик, а также
                          выставить оценки по 6 навыкам. Текстовое общение проходит в Telegram.
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        <div className="rounded-2xl border border-[#E5DEE2] bg-white p-3.5">
                          <p className="text-[11px] text-[#6F686C]">Моих участниц</p>
                          <p className="text-2xl font-extrabold text-[#111111] tabular-nums">
                            {curatorMembersList.length}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#FDE68A] bg-[#FFFBEB] p-3.5">
                          <p className="text-[11px] text-[#92400E]">Ждут Точку А</p>
                          <p className="text-2xl font-extrabold text-[#92400E] tabular-nums">
                            {waitACount}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#FBCFE8] bg-[#FDF2F8] p-3.5">
                          <p className="text-[11px] text-[#9D174D]">Ждут Точку Б</p>
                          <p className="text-2xl font-extrabold text-[#BE185D] tabular-nums">
                            {waitBCount}
                          </p>
                        </div>
                        <div className="rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] p-3.5">
                          <p className="text-[11px] text-[#1D4ED8]">Уроки / практики</p>
                          <p className="text-2xl font-extrabold text-[#1D4ED8] tabular-nums">
                            {waitPracticeCount}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2.5 rounded-2xl border border-[#E5DEE2] bg-white p-3">
                        <div className="relative">
                          <Search className="absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#6F686C]" />
                          <input
                            type="text"
                            value={curatorSearch}
                            onChange={(e) => setCuratorSearch(e.target.value)}
                            placeholder="Найти участницу по имени или @username..."
                            className="min-h-[40px] w-full rounded-xl border border-[#E5DEE2] bg-[#FAF8F6] pl-10 pr-3 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[
                            { id: 'all' as const, label: 'Все' },
                            { id: 'pending' as const, label: 'Ждут проверку' },
                            { id: 'point_a' as const, label: 'Точка А' },
                            { id: 'point_b' as const, label: 'Точка Б' },
                            { id: 'practice' as const, label: 'Практики' },
                            { id: 'self_paced' as const, label: 'В своём ритме' },
                          ].map((f) => (
                            <button
                              key={f.id}
                              type="button"
                              onClick={() => setCuratorFilter(f.id)}
                              className={`rounded-full px-3 py-1 text-[11px] font-bold transition-colors ${
                                curatorFilter === f.id
                                  ? 'bg-[#111111] text-white'
                                  : 'bg-[#F7F4F6] text-[#5E575B] hover:bg-[#EAE3E6]'
                              }`}
                            >
                              {f.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {filteredCuratorMembers.length === 0 ? (
                        <div className="rounded-2xl bg-white p-6 text-center text-xs text-[#6F686C] space-y-1.5">
                          <p>По выбранному фильтру участниц не найдено.</p>
                          <p className="text-[11px] text-[#8E868B]">
                            Ваш Telegram: <strong>{user.telegramId}</strong>
                            {user.username ? ` (${user.username})` : ''}. Если учениц ещё нет,
                            попросите администратора назначить их в разделе «Админка → Участницы».
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          {filteredCuratorMembers.map((m) => {
                            const chipA = formatCheckpointStatusRu(m.pointAStatus);
                            const chipB = formatCheckpointStatusRu(m.pointBStatus);
                            const mSubs = getMemberSubs(m);
                            const mDiagCount = mSubs.filter((s) => s.type === 'diagnostic').length;
                            const mPracticeSubs = mSubs.filter(
                              (s) => s.type === 'practice' || s.type === 'checkpoint'
                            );
                            const mPendingPractice = mPracticeSubs.filter(isPendingSub).length;
                            const mPendingA = mSubs.some(
                              (s) => s.type === 'diagnostic' && isPendingSub(s)
                            );
                            const mPendingB = mSubs.some(
                              (s) => s.type === 'point_b' && isPendingSub(s)
                            );
                            return (
                              <button
                                key={m.telegramId}
                                type="button"
                                onClick={() => {
                                  setSelectedCuratorMemberId(m.telegramId);
                                  setCuratorOverrideLevel(resolveMemberEffectiveLevel(m));
                                  setExpertScores(
                                    (m.expertScores as ExpertSkillScores) ?? createEmptyExpertScores()
                                  );
                                  if (m.priorityOrder && m.priorityOrder.length === 6) {
                                    setManualPriorityOrder(m.priorityOrder as SkillId[]);
                                  }
                                  if (m.levelOverrides) {
                                    setManualLevelOverrides(m.levelOverrides as Partial<Record<SkillId, DifficultyLevel>>);
                                  }
                                  const nextVideoTab: 'point_a' | 'point_b' | 'practice' =
                                    mPendingA
                                      ? 'point_a'
                                      : mPendingB
                                      ? 'point_b'
                                      : mPendingPractice > 0
                                      ? 'practice'
                                      : mDiagCount > 0
                                      ? 'point_a'
                                      : mPracticeSubs.length > 0
                                      ? 'practice'
                                      : mSubs.some((s) => s.type === 'point_b')
                                      ? 'point_b'
                                      : m.pointBStatus === 'submitted' || m.pointBStatus === 'in_review'
                                      ? 'point_b'
                                      : 'point_a';
                                  setVideoTab(nextVideoTab);
                                  setSelectedCheckpoint(
                                    nextVideoTab === 'point_b' ? 'point_b' : 'point_a'
                                  );
                                }}
                                className="flex w-full flex-col gap-3 rounded-[20px] border border-[#E5DEE2] bg-white p-4 text-left transition-colors hover:border-[#E91E78] sm:flex-row sm:items-center sm:justify-between"
                              >
                                <div className="min-w-0 space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-sm font-extrabold text-[#111111]">
                                      {m.name}
                                    </span>
                                    {(() => {
                                      const effLvl = resolveMemberEffectiveLevel(m);
                                      if (!effLvl) return null;
                                      return (
                                        <span className="rounded-full bg-[#111111] px-2.5 py-0.5 text-[10px] font-bold text-white">
                                          Ур. {effLvl} · {LEVEL_LABELS[effLvl]}
                                          {m.overrideLevel ? ' (куратор)' : ''}
                                        </span>
                                      );
                                    })()}
                                    {/* Бейдж показывается ТОЛЬКО для формата «В своём ритме» (ONB-16) */}
                                    {m.supportPreference === 'self_paced' && (
                                      <span className="rounded-full bg-[#EDE9FE] px-2.5 py-0.5 text-[10px] font-bold text-[#6D28D9]">
                                        В своём ритме
                                      </span>
                                    )}
                                    <span
                                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                        m.routeStatus === 'curator_confirmed'
                                          ? 'bg-[#E3F9E5] text-[#1E6B38]'
                                          : 'bg-[#F3F4F6] text-[#4B5563]'
                                      }`}
                                    >
                                      {m.routeStatus === 'curator_confirmed'
                                        ? 'Маршрут подтверждён'
                                        : 'Предварительный маршрут'}
                                    </span>
                                  </div>
                                  <p className="truncate text-xs text-[#6F686C]">
                                    {m.goalLabel ? `Цель: ${m.goalLabel}` : m.username || m.telegramId}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${chipA.className}`}>
                                      Точка А: {chipA.label}
                                    </span>
                                    <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${chipB.className}`}>
                                      Точка Б: {chipB.label}
                                    </span>
                                    {mPracticeSubs.length > 0 && (
                                      <span
                                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                                          mPendingPractice > 0
                                            ? 'bg-[#FEF3C7] text-[#92400E]'
                                            : 'bg-[#F3F4F6] text-[#4B5563]'
                                        }`}
                                      >
                                        Практики:{' '}
                                        {mPendingPractice > 0
                                          ? `${mPendingPractice} на проверке`
                                          : mPracticeSubs.length}
                                      </span>
                                    )}
                                    {mDiagCount > 0 &&
                                      (m.pointAStatus === 'not_submitted' || !m.pointAStatus) && (
                                        <span className="rounded-full bg-[#FEF3C7] px-2.5 py-0.5 text-[10.5px] font-bold text-[#92400E]">
                                          Видео загружено: {mSubs.length}
                                        </span>
                                      )}
                                  </div>
                                </div>
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#111111] px-4 py-2 text-xs font-bold text-white">
                                  <span>Открыть карточку</span>
                                  <ChevronRight className="h-3.5 w-3.5" />
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                }

                // --- ШАГ 2: КАРТОЧКА УЧАСТНИЦЫ ---
                const selectedMemberNormTg = normTg(selectedMember.telegramId);
                const allVisibleSubs = [
                  ...(overview?.submissions ?? []).filter(
                    (s) => normTg(s.memberTelegramId) === selectedMemberNormTg
                  ),
                  ...(selectedMemberNormTg === normTg(user.telegramId) ? submissions : []),
                ].filter((s, idx, arr) => arr.findIndex((x) => x.id === s.id) === idx);

                const countPointA = allVisibleSubs.filter((s) => s.type === 'diagnostic').length;
                const countPointB = allVisibleSubs.filter((s) => s.type === 'point_b').length;
                const countPractice = allVisibleSubs.filter(
                  (s) => s.type === 'practice' || s.type === 'checkpoint'
                ).length;

                const subsByTab = allVisibleSubs.filter((s) =>
                  videoTab === 'point_a'
                    ? s.type === 'diagnostic'
                    : videoTab === 'point_b'
                    ? s.type === 'point_b'
                    : s.type === 'practice' || s.type === 'checkpoint'
                );

                const memberScores = selectedMember.initialScores ?? initialScores;
                const memberDirection = selectedMember.directionId
                  ? DIRECTIONS.find((d) => d.id === selectedMember.directionId)?.title
                  : null;

                const movePriority = (idx: number, dir: -1 | 1) => {
                  const targetIdx = idx + dir;
                  if (targetIdx < 0 || targetIdx >= manualPriorityOrder.length) return;
                  const next = [...manualPriorityOrder];
                  [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
                  setManualPriorityOrder(next);
                };

                return (
                  <div className="space-y-4 pb-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedCuratorMemberId(null)}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-bold text-[#111111] shadow-xs hover:bg-[#EAE3E6]"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" />
                        <span>Все мои участницы</span>
                      </button>

                      <a
                        href={selectedMember.curatorChatLink || user.curatorChatLink || 'https://t.me/kkulakova_bot'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#E91E78] px-4 text-xs font-bold text-white"
                      >
                        <span>Написать в Telegram</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>

                    {/* Шапка карточки */}
                    <div className="rounded-[22px] border border-[#E5DEE2] bg-white p-4 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-extrabold text-[#111111]">
                          {selectedMember.name}
                        </h3>
                        {(() => {
                          const effLvl = resolveMemberEffectiveLevel(selectedMember);
                          if (!effLvl) return null;
                          return (
                            <span className="rounded-full bg-[#111111] px-2.5 py-0.5 text-[10.5px] font-bold text-white">
                              Уровень: {effLvl} · {LEVEL_LABELS[effLvl]}
                              {selectedMember.overrideLevel ? ' · изменён куратором' : ''}
                            </span>
                          );
                        })()}
                        {selectedMember.supportPreference === 'self_paced' && (
                          <span className="rounded-full bg-[#EDE9FE] px-2.5 py-0.5 text-[10.5px] font-bold text-[#6D28D9]">
                            В своём ритме
                          </span>
                        )}
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${
                            selectedMember.routeStatus === 'curator_confirmed'
                              ? 'bg-[#E3F9E5] text-[#1E6B38]'
                              : 'bg-[#FEF3C7] text-[#92400E]'
                          }`}
                        >
                          {selectedMember.routeStatus === 'curator_confirmed'
                            ? 'Маршрут подтверждён'
                            : 'Ждёт подтверждения Точки А'}
                        </span>
                      </div>
                      <p className="text-xs text-[#6F686C]">
                        {selectedMember.username || selectedMember.telegramId}
                        {memberDirection ? ` · Направление: ${memberDirection}` : ''}
                        {selectedMember.goalLabel ? ` · Цель: ${selectedMember.goalLabel}` : ''}
                      </p>
                      {memberScores && (
                        <div className="grid grid-cols-3 gap-1.5 pt-1 sm:grid-cols-6">
                          {SKILLS.map((sk) => (
                            <div key={sk.id} className="rounded-xl bg-[#FAF8F6] px-2 py-1.5 text-center">
                              <p className="truncate text-[10px] text-[#6F686C]">{sk.shortName}</p>
                              <p className="text-xs font-extrabold text-[#111111]">
                                {memberScores[sk.id] ?? '—'}/10
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Блок 1: Видео контрольных точек */}
                    <section className="space-y-3 rounded-[22px] border border-[#E5DEE2] bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-sm font-extrabold text-[#111111]">1. Видео участницы</h4>
                        <div className="flex gap-1 rounded-full bg-[#F7F4F6] p-1 text-[11px] font-bold">
                          {[
                            { id: 'point_a' as const, label: `Точка А (${countPointA})` },
                            { id: 'point_b' as const, label: `Точка Б (${countPointB})` },
                            { id: 'practice' as const, label: `Практики (${countPractice})` },
                          ].map((vt) => (
                            <button
                              key={vt.id}
                              type="button"
                              onClick={() => {
                                setVideoTab(vt.id);
                                if (vt.id === 'point_a' || vt.id === 'point_b') {
                                  setSelectedCheckpoint(vt.id);
                                }
                              }}
                              className={`rounded-full px-3 py-1 ${
                                videoTab === vt.id ? 'bg-[#111111] text-white' : 'text-[#6F686C]'
                              }`}
                            >
                              {vt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {subsByTab.length > 0 ? (
                        <div className="space-y-4">
                          {subsByTab.map((sub, subIdx) => (
                            <div
                              key={sub.id}
                              className="space-y-2.5 rounded-2xl border border-[#EAE3E6] bg-[#FAF8F6]/70 p-3.5"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="font-bold text-[#111111]">
                                  {subsByTab.length > 1 ? `${subIdx + 1}. ` : ''}
                                  {sub.videoTitle}
                                </span>
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold ${formatCheckpointStatusRu(sub.status).className}`}
                                >
                                  {formatCheckpointStatusRu(sub.status).label}
                                </span>
                              </div>

                              {sub.kinescopeEmbedUrl ? (
                                <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
                                  <iframe
                                    src={sub.kinescopeEmbedUrl}
                                    title={sub.videoTitle}
                                    allow="autoplay; fullscreen; picture-in-picture"
                                    allowFullScreen
                                    className="h-full w-full"
                                  />
                                </div>
                              ) : (
                                <p className="rounded-xl bg-white px-3.5 py-3 text-xs text-[#6F686C]">
                                  Ссылка или локальный файл: {sub.videoUrl || '—'}
                                </p>
                              )}

                              <div className="flex flex-wrap gap-2">
                                {sub.kinescopeVideoId && (
                                  <button
                                    type="button"
                                    onClick={() => void handleRefreshVideo(sub)}
                                    disabled={refreshingVideoId === sub.id}
                                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#E5DEE2] bg-white px-3.5 text-xs font-bold text-[#111111]"
                                  >
                                    <RefreshCw
                                      className={`h-3.5 w-3.5 ${
                                        refreshingVideoId === sub.id ? 'animate-spin' : ''
                                      }`}
                                    />
                                    <span>Обновить плеер</span>
                                  </button>
                                )}
                                {sub.status === 'submitted' && (
                                  <button
                                    type="button"
                                    onClick={() => void handleStartSubmissionReview(sub)}
                                    className="min-h-[36px] rounded-full bg-white px-3.5 text-xs font-bold text-[#111111] border border-[#E5DEE2]"
                                  >
                                    Взять в проверку
                                  </button>
                                )}
                                {sub.status !== 'approved' && (
                                  <button
                                    type="button"
                                    onClick={() => void handleApproveSubmission(sub)}
                                    className="min-h-[36px] rounded-full bg-[#1E6B38] px-3.5 text-xs font-bold text-white hover:bg-[#16522B]"
                                  >
                                    Зачесть видео
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => {
                                    setReuploadSubId(reuploadSubId === sub.id ? null : sub.id);
                                    setReuploadReason('');
                                  }}
                                  className="min-h-[36px] rounded-full border border-[#D94343]/40 bg-[#FEE2E2]/60 px-3.5 text-xs font-bold text-[#991B1B] hover:bg-[#FEE2E2]"
                                >
                                  Отправить на повторную загрузку
                                </button>
                              </div>

                              {reuploadSubId === sub.id && (
                                <div className="space-y-2 rounded-xl border border-[#D94343]/30 bg-white p-3">
                                  <textarea
                                    rows={2}
                                    value={reuploadReason}
                                    onChange={(e) => setReuploadReason(e.target.value)}
                                    placeholder="Комментарий ученице (необязательно), например: сними ближе и со светом"
                                    className="w-full rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 py-2 text-xs focus:border-[#E91E78] focus:bg-white focus:outline-none"
                                  />
                                  <div className="flex gap-2">
                                    <button
                                      type="button"
                                      disabled={reuploadSending}
                                      onClick={() => void handleRequestReupload(sub)}
                                      className="min-h-[36px] rounded-full bg-[#D94343] px-4 text-xs font-bold text-white disabled:opacity-50"
                                    >
                                      {reuploadSending ? 'Отправляем...' : 'Подтвердить запрос'}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setReuploadSubId(null)}
                                      className="min-h-[36px] rounded-full border border-[#E5DEE2] bg-white px-4 text-xs font-bold text-[#6F686C]"
                                    >
                                      Отмена
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="rounded-xl border border-dashed border-[#D8CED3] bg-[#FAF8F6] p-5 text-center text-xs text-[#6F686C]">
                          Участница ещё не загрузила видео для этого раздела.
                        </div>
                      )}
                    </section>

                    {/* Блок 2: Пошаговая оценка 6 навыков */}
                    <section className="space-y-3 rounded-[22px] border border-[#E5DEE2] bg-white p-4 sm:p-5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm font-extrabold text-[#111111]">
                            2. Оценка 6 навыков ({selectedCheckpoint === 'point_a' ? 'Точка А' : 'Точка Б'})
                          </h4>
                          <p className="mt-0.5 text-xs leading-relaxed text-[#6F686C]">
                            Оцените видимые навыки от 1 до 10. Остальные оставьте «Не оценено» —
                            система <strong>не подставляет 0</strong>. Текстовый разбор отправьте в Telegram.
                          </p>
                        </div>
                        <div className="flex gap-1 rounded-full bg-[#F7F4F6] p-1 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => setSelectedCheckpoint('point_a')}
                            className={`rounded-full px-3 py-1 ${
                              selectedCheckpoint === 'point_a' ? 'bg-[#111111] text-white' : 'text-[#6F686C]'
                            }`}
                          >
                            Точка А
                          </button>
                          <button
                            type="button"
                            onClick={() => setSelectedCheckpoint('point_b')}
                            className={`rounded-full px-3 py-1 ${
                              selectedCheckpoint === 'point_b' ? 'bg-[#E91E78] text-white' : 'text-[#6F686C]'
                            }`}
                          >
                            Точка Б
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        {SKILLS.map((skill) => {
                          const val = expertScores[skill.id];
                          const selfVal = memberScores?.[skill.id];
                          return (
                            <div
                              key={skill.id}
                              className="flex items-center justify-between gap-2 rounded-xl border border-[#E5DEE2] bg-[#FAF8F6] px-3.5 py-2.5 text-xs"
                            >
                              <div className="min-w-0">
                                <p className="truncate font-bold text-[#111111]">{skill.name}</p>
                                {selfVal !== undefined && (
                                  <p className="text-[11px] text-[#6F686C]">
                                    Самооценка: {selfVal}
                                    {typeof val === 'number' && (
                                      <span className="ml-1.5 font-bold text-[#E91E78]">
                                        ({val - selfVal >= 0 ? `+${val - selfVal}` : val - selfVal})
                                      </span>
                                    )}
                                  </p>
                                )}
                              </div>
                              <select
                                value={val === null || val === undefined ? '' : String(val)}
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  setExpertScores((prev) => ({
                                    ...prev,
                                    [skill.id]: raw === '' ? null : Number(raw),
                                  }));
                                }}
                                className="min-h-[36px] rounded-lg border border-[#DDD5D9] bg-white px-2.5 text-xs font-bold"
                              >
                                <option value="">Не оценено</option>
                                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                                  <option key={n} value={n}>
                                    {n} / 10
                                  </option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>

                      {/* Уровень ученицы (куратор может сменить и пересчитать маршрут — #23) */}
                      {selectedCheckpoint === 'point_a' && (
                        <div className="rounded-xl border border-[#E5DEE2] bg-[#FAF8F6] p-3 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-[#111111]">
                              Уровень ученицы (при сохранении маршрут пересчитается)
                            </p>
                            {curatorOverrideLevel && (
                              <span className="text-[10.5px] font-bold text-[#E91E78]">
                                Выбран: {LEVEL_LABELS[curatorOverrideLevel]}
                              </span>
                            )}
                          </div>
                          <div className="grid grid-cols-3 gap-1.5">
                            {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() =>
                                  setCuratorOverrideLevel((prev) => (prev === lvl ? null : lvl))
                                }
                                className={`min-h-[36px] rounded-full text-xs font-bold transition-colors ${
                                  curatorOverrideLevel === lvl
                                    ? 'bg-[#111111] text-white'
                                    : 'border border-[#DDD5D9] bg-white text-[#5E575B] hover:border-[#111111]'
                                }`}
                              >
                                {lvl} · {LEVEL_LABELS[lvl]}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Опциональная ручная корректировка маршрута (только для Точки А, учитывается в метрике 17) */}
                      {selectedCheckpoint === 'point_a' && (
                        <div className="overflow-hidden rounded-xl border border-[#E5DEE2]">
                          <button
                            type="button"
                            onClick={() => setShowManualAdjust((v) => !v)}
                            className="flex w-full items-center justify-between bg-[#FAF8F6] px-3.5 py-2.5 text-left text-xs font-bold text-[#111111]"
                          >
                            <span>Скорректировать приоритеты или сложность вручную (необязательно)</span>
                            <ChevronDown
                              className={`h-4 w-4 text-[#6F686C] transition-transform ${
                                showManualAdjust ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {showManualAdjust && (
                            <div className="space-y-3 border-t border-[#E5DEE2] bg-white p-3.5 text-xs">
                              <p className="text-[11px] text-[#6F686C]">
                                При сохранении правок система пересчитает маршрут и учтёт изменение в
                                метрике 17 («Корректировки маршрута»).
                              </p>
                              <div className="space-y-1.5">
                                {manualPriorityOrder.map((skillId, idx) => (
                                  <div
                                    key={skillId}
                                    className="flex items-center justify-between gap-2 rounded-lg bg-[#FAF8F6] px-3 py-1.5"
                                  >
                                    <span className="font-bold text-[#111111]">
                                      {idx + 1}. {SKILL_MAP[skillId].name}
                                    </span>
                                    <div className="flex items-center gap-1.5">
                                      <select
                                        value={manualLevelOverrides[skillId] ?? ''}
                                        onChange={(e) => {
                                          const v = e.target.value;
                                          setManualLevelOverrides((prev) => {
                                            const next = { ...prev };
                                            if (!v) delete next[skillId];
                                            else next[skillId] = Number(v) as DifficultyLevel;
                                            return next;
                                          });
                                        }}
                                        className="rounded-lg border border-[#DDD5D9] bg-white px-2 py-1 text-[11px]"
                                      >
                                        <option value="">Авто ур.</option>
                                        <option value="1">Ур. 1</option>
                                        <option value="2">Ур. 2</option>
                                        <option value="3">Ур. 3</option>
                                      </select>
                                      <button
                                        type="button"
                                        disabled={idx === 0}
                                        onClick={() => movePriority(idx, -1)}
                                        className="rounded-lg bg-white p-1 text-[#111111] disabled:opacity-30"
                                        aria-label="Выше"
                                      >
                                        <ArrowUp className="h-3.5 w-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        disabled={idx === manualPriorityOrder.length - 1}
                                        onClick={() => movePriority(idx, 1)}
                                        className="rounded-lg bg-white p-1 text-[#111111] disabled:opacity-30"
                                        aria-label="Ниже"
                                      >
                                        <ArrowDown className="h-3.5 w-3.5" />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {ADJUSTMENT_REASON_CHIPS.map((reason) => {
                                  const active = selectedReasons.includes(reason);
                                  return (
                                    <button
                                      key={reason}
                                      type="button"
                                      onClick={() =>
                                        setSelectedReasons((prev) =>
                                          prev.includes(reason)
                                            ? prev.filter((r) => r !== reason)
                                            : [...prev, reason]
                                        )
                                      }
                                      className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                                        active
                                          ? 'bg-[#E91E78] text-white'
                                          : 'bg-[#F3EFF1] text-[#5E575B]'
                                      }`}
                                    >
                                      {reason}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {selectedCheckpoint === 'point_b' && (
                        <p className="rounded-xl bg-[#FDF2F8] px-3 py-2 text-[11px] font-semibold text-[#9D174D]">
                          Точка Б фиксирует итоговый результат месяца и не запускает новый месяц
                          автоматически.
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => void handlePublishScores(selectedMember.telegramId)}
                        className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] text-xs font-extrabold text-white shadow-sm hover:bg-[#c91666]"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        <span>Сохранить и опубликовать результат</span>
                      </button>
                    </section>
                  </div>
                );
              })()}

              {/* ============ TAB: МЕТРИКИ (ПРОДУКТОВЫЕ ИЗ EXCEL) ============ */}
              {tab === 'metrics' && isAdminOrOwner && (
                <div className="space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-extrabold text-[#111111]">
                        Продуктовые метрики клуба
                      </h3>
                      <p className="text-xs text-[#6F686C]">
                        Только продуктовые показатели (5 блоков, 3 ключевые метрики) · без маркетинга и продаж
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        staffRole &&
                        void downloadMetricsCsv({ passcode: authedCode, staffId: user.telegramId })
                      }
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#111111] px-4 text-xs font-bold text-white hover:bg-[#E91E78]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Скачать CSV</span>
                    </button>
                  </div>

                  {!metricsReport ? (
                    <p className="rounded-2xl bg-white p-6 text-center text-[#6F686C]">
                      Загрузка метрик с сервера...
                    </p>
                  ) : (
                    <>
                      {/* 3 КЛЮЧЕВЫЕ ПРОДУКТОВЫЕ МЕТРИКИ */}
                      <section className="grid gap-2.5 sm:grid-cols-3">
                        <div className="rounded-[20px] border border-[#1E6B38]/25 bg-[#E3F9E5] p-4">
                          <p className="text-[10px] font-extrabold tracking-wide text-[#1E6B38] uppercase">
                            Ключевая · Активация
                          </p>
                          <p className="mt-1 text-xs font-bold text-[#111111]">
                            В первую неделю (цель 80–90%)
                          </p>
                          <p className="mt-1 text-2xl font-extrabold text-[#1E6B38] tabular-nums">
                            {metricsReport.block1Activation.m1FirstWeekActivationPct ?? '—'}%
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#1E6B38]/80">
                            {metricsReport.block1Activation.m1Numerator} /{' '}
                            {metricsReport.block1Activation.m1Denominator} чел.
                          </p>
                        </div>

                        <div className="rounded-[20px] border border-[#E91E78]/25 bg-[#FCD6E7]/55 p-4">
                          <p className="text-[10px] font-extrabold tracking-wide text-[#B8135C] uppercase">
                            Ключевая · Результат
                          </p>
                          <p className="mt-1 text-xs font-bold text-[#111111]">
                            Подтверждённый рост (А → Б)
                          </p>
                          <p className="mt-1 text-2xl font-extrabold text-[#E91E78] tabular-nums">
                            {metricsReport.block3ResultMethodology.m17ConfirmedGrowthPct ?? '—'}%
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#9D174D]">
                            {metricsReport.block3ResultMethodology.m17ConfirmedGrowthCount} /{' '}
                            {metricsReport.block3ResultMethodology.m17CompletedMonthTotal} уч.
                          </p>
                        </div>

                        <div className="rounded-[20px] border border-[#3730A3]/25 bg-[#E0E7FF]/75 p-4">
                          <p className="text-[10px] font-extrabold tracking-wide text-[#3730A3] uppercase">
                            Ключевая · Кураторство
                          </p>
                          <p className="mt-1 text-xs font-bold text-[#111111]">
                            Соблюдение регламента (≤ 48 ч)
                          </p>
                          <p className="mt-1 text-2xl font-extrabold text-[#3730A3] tabular-nums">
                            {metricsReport.block4CuratorSupport.m18SlaCompliancePct ?? '—'}%
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#3730A3]/80">
                            {metricsReport.block4CuratorSupport.m18OnTimeCount} /{' '}
                            {metricsReport.block4CuratorSupport.m18DueCount} проверок
                          </p>
                        </div>
                      </section>

                      <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2.5">
                        <h4 className="font-extrabold text-[#111111]">1. Активация</h4>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Первый вход после оплаты</p>
                            <p className="text-xl font-extrabold">
                              {metricsReport.block1Activation.m2FirstLoginPct ?? '—'}%
                            </p>
                            <p className="text-[10.5px] text-[#6F686C]">
                              {metricsReport.block1Activation.m2Count} чел.
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Начало онбординга</p>
                            <p className="text-xl font-extrabold">
                              {metricsReport.block1Activation.m3OnboardingStartedPct ?? '—'}%
                            </p>
                            <p className="text-[10.5px] text-[#6F686C]">
                              {metricsReport.block1Activation.m3Count} чел.
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Завершение онбординга</p>
                            <p className="text-xl font-extrabold">
                              {metricsReport.block1Activation.m4OnboardingCompletedPct ?? '—'}%
                            </p>
                            <p className="text-[10.5px] text-[#6F686C]">
                              {metricsReport.block1Activation.m4Count} чел.
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Сдача диагностики А</p>
                            <p className="text-xl font-extrabold">
                              {metricsReport.block1Activation.m5DiagnosticASubmittedPct ?? '—'}%
                            </p>
                            <p className="text-[10.5px] text-[#6F686C]">
                              {metricsReport.block1Activation.m5Count} чел.
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">
                              Завершение А (ждут: {metricsReport.block1Activation.m6PendingCount})
                            </p>
                            <p className="text-xl font-extrabold">
                              {metricsReport.block1Activation.m6DiagnosticACompletedPct ?? '—'}%
                            </p>
                            <p className="text-[10.5px] text-[#6F686C]">
                              Готово: {metricsReport.block1Activation.m6Count}
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Оплативших / в базе</p>
                            <p className="text-xl font-extrabold">
                              {metricsReport.totals.paidUsers} / {metricsReport.totals.membersCount}
                            </p>
                          </div>
                        </div>
                        <p className="pt-1 text-[11px] font-bold text-[#6F686C]">
                          Отвал по шагам анкеты (1–10)
                        </p>
                        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-5">
                          {metricsReport.block1Activation.m7OnboardingStepDropoff.map((st) => (
                            <div key={st.step} className="rounded-xl bg-[#FAF8F6] p-2 text-center">
                              <p className="text-[10px] font-bold text-[#6F686C]">Шаг {st.step}</p>
                              <p className="font-extrabold">{st.dropoffPercent ?? '—'}%</p>
                            </div>
                          ))}
                        </div>
                      </section>

                      <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2.5">
                        <h4 className="font-extrabold text-[#111111]">
                          2. Активность и контент
                        </h4>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Начали смотреть урок</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block2ActivityContent.m9StartedLessonRoutePct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Досматриваемость</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block2ActivityContent.m10AvgWatchCompletionPct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Завершили просмотр (≥90%)</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block2ActivityContent.m11FinishedWatch90Pct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Отметили пройденным</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block2ActivityContent.m12MarkedLessonDonePct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Повторные просмотры</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block2ActivityContent.m13RepeatViewsPct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Прогресс месяца (из 6)</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block2ActivityContent.m14AvgMonthProgressOf6Pct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Сдача Точки Б</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block2ActivityContent.m15PointBSubmittedPct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-3">
                            <p className="text-[11px] text-[#6F686C]">Завершили месяц</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block2ActivityContent.m16MonthCompletedPct ?? '—'}%
                            </p>
                          </div>
                        </div>
                      </section>

                      {/* Блок 3: Результат и методология */}
                      <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h4 className="font-extrabold text-[#111111]">
                            3. Результат и методология
                          </h4>
                          <span className="rounded-full bg-[#FAF8F6] px-3 py-1 text-[11px] font-bold text-[#5E575B]">
                            Корректировки маршрута:{' '}
                            <strong className="text-[#E91E78]">
                              {metricsReport.block3ResultMethodology.m17RouteAdjustmentPct ?? '—'}%
                            </strong>{' '}
                            ({metricsReport.block3ResultMethodology.m17AdjustedCount}/
                            {metricsReport.block3ResultMethodology.m17ReviewedCount})
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-6">
                          {metricsReport.block3ResultMethodology.m17SkillDeltas.map((d) => {
                            const label =
                              SKILL_MAP[d.skillId as SkillId]?.shortName || d.skillId;
                            const valText =
                              d.avgDelta === null
                                ? '—'
                                : d.avgDelta > 0
                                ? `+${d.avgDelta}`
                                : String(d.avgDelta);
                            return (
                              <div
                                key={d.skillId}
                                className="rounded-xl bg-[#FAF8F6] p-2.5 text-center"
                              >
                                <p className="truncate text-[10.5px] font-bold text-[#6F686C]">
                                  {label}
                                </p>
                                <p
                                  className={`mt-0.5 text-base font-extrabold tabular-nums ${
                                    d.avgDelta !== null && d.avgDelta > 0
                                      ? 'text-[#1E6B38]'
                                      : d.avgDelta !== null && d.avgDelta < 0
                                      ? 'text-[#B91C1C]'
                                      : 'text-[#111111]'
                                  }`}
                                >
                                  {valText}
                                </p>
                                <p className="text-[9.5px] text-[#8E868B]">
                                  пар: {d.ratedPairs}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </section>

                      {/* Блок 4 и Блок 5 */}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2">
                          <h4 className="font-extrabold text-[#111111]">
                            4. Кураторское сопровождение
                          </h4>
                          <p>
                            Соблюдение регламента (SLA 48ч):{' '}
                            <strong className="text-[#3730A3]">
                              {metricsReport.block4CuratorSupport.m18SlaCompliancePct ?? '—'}%
                            </strong>
                          </p>
                          <p>
                            Полнота сопровождения:{' '}
                            <strong>{metricsReport.block4CuratorSupport.m19SupportCompletenessPct ?? '—'}%</strong>
                          </p>
                          <p>
                            Время первого ответа (средн. / мед.):{' '}
                            <strong>
                              {metricsReport.block4CuratorSupport.m20FirstResponseMeanHours ?? '—'}ч /{' '}
                              {metricsReport.block4CuratorSupport.m20FirstResponseMedianHours ?? '—'}ч
                            </strong>
                          </p>
                          <div className="space-y-1 border-t border-[#F0EAED] pt-2">
                            <p className="text-[11px] font-bold text-[#6F686C]">
                              Запросы ОС: {metricsReport.block4CuratorSupport.m20FeedbackRequestsClosed}/
                              {metricsReport.block4CuratorSupport.m20FeedbackRequestsTotal} (
                              {metricsReport.block4CuratorSupport.m20FeedbackRequestsClosedPct ?? '—'}%)
                            </p>
                            {metricsReport.block4CuratorSupport.m20FeedbackRequestsByType.length > 0 && (
                              <div className="flex flex-wrap gap-1.5">
                                {metricsReport.block4CuratorSupport.m20FeedbackRequestsByType.map((ft) => (
                                  <span
                                    key={ft.type}
                                    className="rounded-full bg-[#FAF8F6] px-2.5 py-0.5 text-[10.5px] font-bold text-[#3E393C]"
                                  >
                                    {ft.label}: {ft.closed}/{ft.total}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </section>

                        <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2">
                          <h4 className="font-extrabold text-[#111111]">5. Качество продукта</h4>
                          <p>
                            Еженедельная ОС (отклик):{' '}
                            <strong>{metricsReport.block5ProductQuality.m21SurveyResponseRatePct ?? '—'}%</strong>
                          </p>
                          <p>
                            Ясность:{' '}
                            <strong>{metricsReport.block5ProductQuality.m21ClarityMean ?? '—'}</strong> · Польза:{' '}
                            <strong>{metricsReport.block5ProductQuality.m21UsefulnessMean ?? '—'}</strong>
                          </p>
                          <p>
                            Уникальные сбои:{' '}
                            <strong
                              className={
                                metricsReport.block5ProductQuality.m22UniqueErrorsCount > 0
                                  ? 'text-[#B91C1C]'
                                  : 'text-[#1E6B38]'
                              }
                            >
                              {metricsReport.block5ProductQuality.m22UniqueErrorsCount}
                            </strong>
                          </p>
                          {metricsReport.block5ProductQuality.m22ErrorRatesByAction.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                              {metricsReport.block5ProductQuality.m22ErrorRatesByAction.map((er) => (
                                <span
                                  key={er.action}
                                  className="rounded-full bg-[#FEE2E2]/70 px-2.5 py-0.5 text-[10.5px] font-bold text-[#991B1B]"
                                >
                                  {er.action}: {er.failurePercent ?? '—'}%
                                </span>
                              ))}
                            </div>
                          )}
                        </section>
                      </div>

                      {/* Последнее действие и нагрузка кураторов */}
                      <div className="grid gap-3 sm:grid-cols-2">
                        <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2">
                          <h4 className="font-extrabold text-[#111111]">
                            Последнее действие участниц
                          </h4>
                          {metricsReport.block2ActivityContent.m8LastActions.length === 0 ? (
                            <p className="text-[#6F686C]">Нет данных об активности.</p>
                          ) : (
                            <div className="max-h-48 space-y-1.5 overflow-y-auto">
                              {metricsReport.block2ActivityContent.m8LastActions.map((row) => (
                                <div key={row.telegramId} className="rounded-xl bg-[#FAF8F6] px-3 py-2 text-[11px]">
                                  <p className="font-bold text-[#111111]">{row.name}</p>
                                  <p className="text-[#6F686C]">
                                    Вход: {row.lastLoginAt ? formatDateShort(row.lastLoginAt) : '—'} · Обучение:{' '}
                                    {row.lastLearningActionAt === 'не начинала'
                                      ? 'не начинала'
                                      : formatDateShort(row.lastLearningActionAt)}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </section>

                        <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2">
                          <h4 className="font-extrabold text-[#111111]">
                            Нагрузка и очередь кураторов
                          </h4>
                          {metricsReport.block4CuratorSupport.m18CuratorWorkload.length === 0 ? (
                            <p className="text-[#6F686C]">Нет данных по кураторам.</p>
                          ) : (
                            <div className="space-y-1.5">
                              {metricsReport.block4CuratorSupport.m18CuratorWorkload.map((c) => (
                                <div key={c.curatorId} className="rounded-xl bg-[#FAF8F6] px-3 py-2 text-[11px]">
                                  <p className="font-bold text-[#111111]">{c.name}</p>
                                  <p className="text-[#6F686C]">
                                    Участниц: {c.assignedMembers} · Работ: {c.incomingWorks} · Очередь: {c.openQueue} (А: {c.pendingPointA})
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </section>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* ============ TAB: КОМАНДА (ТОЛЬКО ВЛАДЕЛЕЦ) ============ */}
              {tab === 'roles' && isOwner && (
                <div className="space-y-4">
                  <div className="rounded-[22px] border border-[#E5DEE2] bg-white p-4 space-y-3 sm:p-5">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#111111]">
                        Выдача и отзыв ролей команды
                      </h3>
                      <p className="text-xs text-[#6F686C]">
                        Доступно только владельцу клуба. Администраторы и кураторы не видят этот
                        раздел.
                      </p>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        value={roleTgId}
                        onChange={(e) => setRoleTgId(e.target.value)}
                        placeholder="Telegram ID или @username"
                        className="min-h-[42px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 text-xs"
                      />
                      <input
                        type="text"
                        value={roleName}
                        onChange={(e) => setRoleName(e.target.value)}
                        placeholder="Имя сотрудника"
                        className="min-h-[42px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3.5 text-xs"
                      />
                      <select
                        value={roleSelect}
                        onChange={(e) => setRoleSelect(e.target.value as StaffRole)}
                        className="min-h-[42px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs font-semibold"
                      >
                        <option value="curator">Куратор</option>
                        <option value="admin">Администратор</option>
                        <option value="tech">Тех. специалист</option>
                        <option value="owner">Владелец</option>
                        <option value="member">Отозвать роль</option>
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        if (!staffRole || !roleTgId.trim()) {
                          showToast('Введите Telegram ID сотрудника.', 'error');
                          return;
                        }
                        const res = await setStaffRoleApi(
                          authedCode,
                          {
                            telegramId: roleTgId.trim(),
                            name: roleName.trim() || 'Сотрудник',
                            role: roleSelect,
                          },
                          user.telegramId
                        );
                        if (res.ok) {
                          setRoleTgId('');
                          setRoleName('');
                          await loadStaffData(authedCode, staffRole, memberSearch);
                          showToast('Роль сотрудника обновлена.');
                        } else {
                          showToast(res.error || 'Недостаточно прав.', 'error');
                        }
                      }}
                      className="min-h-[40px] rounded-full bg-[#111111] px-5 text-xs font-bold text-white hover:bg-[#E91E78]"
                    >
                      Сохранить роль
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(overview?.staff ?? []).map((st) => (
                      <div
                        key={st.telegramId}
                        className="flex items-center justify-between rounded-[18px] border border-[#E5DEE2] bg-white px-4 py-3 text-xs"
                      >
                        <div>
                          <p className="font-extrabold text-[#111111]">{st.name}</p>
                          <p className="text-[#6F686C]">{st.telegramId}</p>
                        </div>
                        <span className="rounded-full bg-[#FCD6E7] px-3 py-1 text-[11px] font-bold text-[#B8135C]">
                          {ROLE_LABELS[st.role]}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ============ TAB: ТЕХ. КАБИНЕТ (ТОЛЬКО TECH) ============ */}
              {tab === 'tech' && isTech && (
                <div className="space-y-4 text-xs">
                  {/* 1. Временный тестовый доступ для участниц (#22) */}
                  <section className="rounded-[22px] border border-[#E91E78]/35 bg-[#FDF2F8] p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="text-[10.5px] font-extrabold tracking-wide text-[#BE185D] uppercase">
                          Временный переключатель для теста
                        </p>
                        <h3 className="mt-0.5 text-sm font-extrabold text-[#111111]">
                          Тестовый доступ для участниц (открыть всё)
                        </h3>
                        <p className="mt-1 text-[11.5px] text-[#5E575B]">
                          Когда включено, обходятся блокировки 4/11 января, подтверждения маршрута и
                          недели 4 (Точка Б). Выключите перед официальным запуском!
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={testAccessSaving}
                        onClick={async () => {
                          const nextVal = !overview?.appSettings?.studentTestAccessEnabled;
                          setTestAccessSaving(true);
                          const res = await updateAppSettingsApi(
                            authedCode,
                            { studentTestAccessEnabled: nextVal },
                            user.telegramId
                          );
                          setTestAccessSaving(false);
                          if (res.ok && staffRole) {
                            await loadStaffData(authedCode, staffRole, memberSearch);
                            showToast(
                              nextVal
                                ? 'Тестовый доступ для участниц ВКЛЮЧЁН.'
                                : 'Тестовый доступ для участниц ВЫКЛЮЧЕН.'
                            );
                          } else {
                            showToast(res.error || 'Не удалось переключить режим.', 'error');
                          }
                        }}
                        className={`min-h-[42px] shrink-0 rounded-full px-5 text-xs font-extrabold transition-colors disabled:opacity-50 ${
                          overview?.appSettings?.studentTestAccessEnabled
                            ? 'bg-[#E91E78] text-white'
                            : 'bg-[#111111] text-white'
                        }`}
                      >
                        {overview?.appSettings?.studentTestAccessEnabled ? 'ВКЛ · выключить' : 'ВЫКЛ · включить'}
                      </button>
                    </div>
                  </section>

                  {/* 1.5. Telegram-бот уведомлений (/start и плановые напоминания) */}
                  <section className="rounded-[22px] border border-[#E5DEE2] bg-white p-4 space-y-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#111111]">
                        Telegram-бот уведомлений (1–9)
                      </h3>
                      <p className="mt-0.5 text-[11.5px] text-[#6F686C]">
                        Нажмите один раз «Подключить /start вебхук», чтобы бот отправлял приветствие
                        при запуске. Напоминания (Точка Б, 3 дня до списания, окончание подписки)
                        проверяются автоматически раз в час.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await setupTelegramWebhookApi(
                            authedCode,
                            window.location.origin,
                            user.telegramId
                          );
                          if (res.ok) {
                            showToast(`Вебхук /start подключён: ${res.webhookUrl}`);
                          } else {
                            showToast(res.error || 'Не удалось подключить вебхук.', 'error');
                          }
                        }}
                        className="min-h-[40px] rounded-full bg-[#111111] px-4 text-xs font-bold text-white hover:bg-[#E91E78]"
                      >
                        Подключить /start вебхук бота
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const res = await runScheduledNotificationsApi(
                            authedCode,
                            user.telegramId
                          );
                          if (res.ok && res.summary && staffRole) {
                            await loadStaffData(authedCode, staffRole, memberSearch);
                            showToast(
                              `Готово: Точка Б (${res.summary.pointBDueSent}), 3 дня (${res.summary.upcomingAutochargeSent}), истекла (${res.summary.accessEndedSent})`
                            );
                          } else {
                            showToast(res.error || 'Не удалось запустить проверку.', 'error');
                          }
                        }}
                        className="min-h-[40px] rounded-full border border-[#E5DEE2] bg-[#FAF8F6] px-4 text-xs font-bold text-[#111111] hover:border-[#E91E78]"
                      >
                        Проверить плановые уведомления сейчас
                      </button>
                    </div>

                    <div className="space-y-2 border-t border-[#F0EAED] pt-3">
                      <p className="text-[11px] font-bold text-[#6F686C]">
                        Тестовая отправка любого шаблона (1–9)
                      </p>
                      <div className="grid gap-2 sm:grid-cols-[1.3fr_1fr_auto]">
                        <select
                          value={testNotifType}
                          onChange={(e) => setTestNotifType(e.target.value)}
                          className="min-h-[38px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs font-semibold"
                        >
                          <option value="welcome">1 · Приветственное сообщение</option>
                          <option value="payment_confirmed">2 · Успешная оплата</option>
                          <option value="point_a_uploaded_member">3 · Диагностика отправлена</option>
                          <option value="route_confirmed">4 · Персональный маршрут готов</option>
                          <option value="video_reupload_requested">4.1 · Перезагрузить видео</option>
                          <option value="point_b_due">5 · Пора загрузить точку Б</option>
                          <option value="upcoming_autocharge">6 · Предстоящее автосписание</option>
                          <option value="autorenew_disabled">7 · Автопродление отключено</option>
                          <option value="renewal_confirmed">8 · Подписка продлена</option>
                          <option value="access_ended">9 · Подписка завершилась</option>
                        </select>
                        <input
                          type="text"
                          value={testNotifTgId}
                          onChange={(e) => setTestNotifTgId(e.target.value)}
                          placeholder={`Telegram ID (по ум. ${user.telegramId})`}
                          className="min-h-[38px] rounded-xl border border-[#DDD5D9] bg-[#FAF8F6] px-3 text-xs"
                        />
                        <button
                          type="button"
                          disabled={testNotifSending}
                          onClick={async () => {
                            setTestNotifSending(true);
                            const res = await sendTestNotificationApi(
                              authedCode,
                              {
                                eventType: testNotifType,
                                telegramId: testNotifTgId.trim() || user.telegramId,
                                memberName: user.firstName,
                              },
                              user.telegramId
                            );
                            setTestNotifSending(false);
                            if (staffRole) {
                              await loadStaffData(authedCode, staffRole, memberSearch);
                            }
                            if (res.ok) {
                              showToast('Тестовое уведомление отправлено в Telegram!');
                            } else {
                              showToast(
                                `Не отправлено (${res.status || 'ошибка'}): ${res.error || 'проверьте лог ниже'}`,
                                'error'
                              );
                            }
                          }}
                          className="min-h-[38px] rounded-full bg-[#E91E78] px-4 text-xs font-bold text-white disabled:opacity-50"
                        >
                          {testNotifSending ? 'Шлём...' : 'Отправить тест'}
                        </button>
                      </div>
                    </div>
                  </section>

                  {/* 2. Система, БД и переменные окружения (только булевы флаги, без секретов!) */}
                  {overview?.techDiagnostics ? (
                    <>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2">
                          <h4 className="font-extrabold text-[#111111]">Сервер и база данных</h4>
                          <div className="flex justify-between">
                            <span className="text-[#6F686C]">Хранилище</span>
                            <strong
                              className={
                                overview.techDiagnostics.storageBackend === 'postgres'
                                  ? 'text-[#1E6B38]'
                                  : 'text-[#92400E]'
                              }
                            >
                              {overview.techDiagnostics.storageBackend === 'postgres'
                                ? 'PostgreSQL'
                                : 'Локальный JSON'}
                            </strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#6F686C]">Node.js</span>
                            <strong>{overview.techDiagnostics.nodeVersion}</strong>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-[#6F686C]">Время сервера</span>
                            <strong>{formatDateShort(overview.techDiagnostics.serverTimeIso)}</strong>
                          </div>
                        </section>

                        <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-1.5">
                          <h4 className="font-extrabold text-[#111111]">Готовность ENV-переменных</h4>
                          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                            {[
                              ['DATABASE_URL', overview.techDiagnostics.envFlags.databaseUrl],
                              ['TELEGRAM_BOT_TOKEN', overview.techDiagnostics.envFlags.telegramBotToken],
                              ['GETCOURSE_API_KEY', overview.techDiagnostics.envFlags.getcourseApiKey],
                              ['GC_WEBHOOK_SECRET', overview.techDiagnostics.envFlags.getcourseWebhookSecret],
                              ['KINESCOPE_TOKEN', overview.techDiagnostics.envFlags.kinescopeApiToken],
                              ['SUB_GATE', overview.techDiagnostics.envFlags.enforceSubscription],
                              ['COHORT_LOCK', overview.techDiagnostics.envFlags.enforceCohortStart],
                              ['TEST_ACCESS_ENV', overview.techDiagnostics.envFlags.studentTestAccessEnv],
                            ].map(([label, ok]) => (
                              <div
                                key={label as string}
                                className={`flex items-center justify-between rounded-lg px-2 py-1 font-bold ${
                                  ok ? 'bg-[#E3F9E5] text-[#1E6B38]' : 'bg-[#F3F4F6] text-[#6B7280]'
                                }`}
                              >
                                <span className="truncate">{label as string}</span>
                                <span>{ok ? 'OK' : '—'}</span>
                              </div>
                            ))}
                          </div>
                        </section>
                      </div>

                      {/* 3. Счётчики */}
                      <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {[
                          ['Участниц', overview.techDiagnostics.counts.members],
                          ['Кураторов', overview.techDiagnostics.counts.curators],
                          ['Уроков опубл.', overview.techDiagnostics.counts.lessonsPublished],
                          ['Черновиков', overview.techDiagnostics.counts.lessonsDraft],
                          ['Видео всего', overview.techDiagnostics.counts.submissionsTotal],
                          ['Ждут проверки', overview.techDiagnostics.counts.submissionsPending],
                          ['Актив. подписок', overview.techDiagnostics.counts.subscriptionsActive],
                          ['Ошибок бота', overview.techDiagnostics.counts.notificationsFailed],
                          ['Ошибок (M22)', overview.techDiagnostics.counts.errorEvents],
                          ['Непривяз. оплат', overview.techDiagnostics.counts.unmatchedPayments],
                          ['Увед. отправлено', overview.techDiagnostics.counts.notificationsSent],
                          ['Подписок всего', overview.techDiagnostics.counts.subscriptionsTotal],
                        ].map(([label, value]) => (
                          <div key={label as string} className="rounded-2xl border border-[#E5DEE2] bg-white p-3">
                            <p className="text-[10.5px] text-[#6F686C]">{label as string}</p>
                            <p className="mt-0.5 text-lg font-extrabold text-[#111111] tabular-nums">
                              {value as number}
                            </p>
                          </div>
                        ))}
                      </section>

                      {/* 4. Лог вебхуков GetCourse */}
                      <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2">
                        <h4 className="font-extrabold text-[#111111]">
                          Лог вебхуков GetCourse ({overview.webhookLogs?.length ?? 0})
                        </h4>
                        {(overview.webhookLogs ?? []).length === 0 ? (
                          <p className="text-[#6F686C]">Запросов от GetCourse пока не зафиксировано.</p>
                        ) : (
                          <div className="max-h-52 space-y-1.5 overflow-y-auto">
                            {(overview.webhookLogs ?? []).map((log) => (
                              <div key={log.id} className="rounded-xl bg-[#FAF8F6] px-3 py-2 text-[11px]">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-bold text-[#111111]">
                                    {log.event || 'event'} · HTTP {log.statusCode}
                                    {log.duplicate ? ' (дубль)' : ''}
                                  </span>
                                  <span className="text-[#6F686C]">{log.receivedAtIso.slice(0, 19).replace('T', ' ')}</span>
                                </div>
                                <p className="mt-0.5 text-[#5E575B]">
                                  email: {log.rawEmail || '—'} · order: {log.rawOrderId || '—'} · tg: {log.linkedTelegramId || log.rawTelegramId || '—'}
                                </p>
                                {log.error && <p className="mt-0.5 font-bold text-[#B91C1C]">{log.error}</p>}
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      {/* 5. Лог уведомлений Telegram-бота */}
                      <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2">
                        <h4 className="font-extrabold text-[#111111]">
                          Лог уведомлений Telegram-бота ({overview.techDiagnostics.recentNotifications.length})
                        </h4>
                        {overview.techDiagnostics.recentNotifications.length === 0 ? (
                          <p className="text-[#6F686C]">Уведомлений пока нет.</p>
                        ) : (
                          <div className="max-h-52 space-y-1.5 overflow-y-auto">
                            {overview.techDiagnostics.recentNotifications.map((n) => (
                              <div key={n.id} className="rounded-xl bg-[#FAF8F6] px-3 py-2 text-[11px]">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-bold text-[#111111]">
                                    {n.eventType} → {n.telegramId}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                      n.status === 'sent'
                                        ? 'bg-[#E3F9E5] text-[#1E6B38]'
                                        : n.status === 'failed'
                                        ? 'bg-[#FEE2E2] text-[#991B1B]'
                                        : 'bg-[#F3F4F6] text-[#4B5563]'
                                    }`}
                                  >
                                    {n.status}
                                  </span>
                                </div>
                                <p className="mt-0.5 line-clamp-1 text-[#6F686C]">{n.text}</p>
                                {n.error && (
                                  <p className="mt-0.5 font-bold text-[#B91C1C]">
                                    Ошибка Telegram: {n.error}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </section>

                      {/* 6. Журнал технических ошибок (Metric 22) */}
                      <section className="rounded-[20px] border border-[#E5DEE2] bg-white p-4 space-y-2">
                        <h4 className="font-extrabold text-[#111111]">
                          Последние технические ошибки ({overview.techDiagnostics.recentErrors.length})
                        </h4>
                        {overview.techDiagnostics.recentErrors.length === 0 ? (
                          <p className="text-[#1E6B38] font-semibold">Технических ошибок не зафиксировано.</p>
                        ) : (
                          <div className="max-h-48 space-y-1.5 overflow-y-auto">
                            {overview.techDiagnostics.recentErrors.map((ev, i) => (
                              <div key={ev.id || i} className="rounded-xl bg-[#FEE2E2]/40 px-3 py-2 text-[11px]">
                                <p className="font-bold text-[#991B1B]">
                                  {ev.timestampIso?.slice(0, 19).replace('T', ' ') || '—'} · {ev.telegramId || 'anon'}
                                </p>
                                <p className="mt-0.5 text-[#5E575B]">
                                  {JSON.stringify(ev.payload || {})}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </section>
                    </>
                  ) : (
                    <p className="rounded-2xl bg-white p-6 text-center text-[#6F686C]">
                      Загружаем диагностику...
                    </p>
                  )}
                </div>
              )}

              {/* ============ TAB: РАССЫЛКА В TELEGRAM-БОТ (admin / owner / tech) ============ */}
              {tab === 'broadcast' && (staffRole === 'admin' || staffRole === 'owner' || staffRole === 'tech') && (
                <div className="space-y-4 pb-6">
                  <div className="rounded-[22px] border border-[#E5DEE2] bg-white p-4 sm:p-5 space-y-4">
                    <div>
                      <h3 className="text-base font-extrabold text-[#111111]">
                        Рассылка в Telegram-бот
                      </h3>
                      <p className="mt-1 text-xs text-[#6F686C]">
                        Сообщение придёт от имени @high_heels_club_app тем, кто хотя бы раз запускал бота (/start). Переносы строк и эмодзи сохраняются.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <span className="text-xs font-bold text-[#3E393C]">Кому отправить</span>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {(
                          [
                            { id: 'active', label: 'Активные подписчицы' },
                            { id: 'all', label: 'Все участницы' },
                            { id: 'waiting_point_a', label: 'Ждём Точку А' },
                            { id: 'test_self', label: 'Тест себе' },
                          ] as Array<{ id: BroadcastAudience; label: string }>
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={async () => {
                              setBroadcastAudience(opt.id);
                              setBroadcastConfirmOpen(false);
                              setBroadcastResult(null);
                              const preview = await broadcastMessageApi(
                                authedCode,
                                { text: '', audience: opt.id, dryRun: true },
                                user.telegramId
                              );
                              if (preview.ok) {
                                setBroadcastRecipientCount(preview.totalRecipients ?? 0);
                              }
                            }}
                            className={`min-h-[40px] rounded-xl border px-3 text-xs font-bold transition-colors ${
                              broadcastAudience === opt.id
                                ? 'border-[#E91E78] bg-[#FCD6E7]/45 text-[#111111]'
                                : 'border-[#E5DEE2] bg-[#FAF8F6] text-[#5E575B] hover:border-[#111111]'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <p className="text-[11px] font-semibold text-[#6F686C]">
                        {broadcastRecipientCount === null
                          ? 'Выберите сегмент выше или нажмите «Посчитать получателей».'
                          : `Получателей с Telegram ID: ${broadcastRecipientCount}`}
                      </p>
                    </div>

                    <label className="block space-y-1.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#3E393C]">Текст сообщения</span>
                        <span className="tabular-nums text-[#6F686C]">
                          {broadcastText.length} / 4000
                        </span>
                      </div>
                      <textarea
                        rows={7}
                        maxLength={4000}
                        value={broadcastText}
                        onChange={(e) => {
                          setBroadcastText(e.target.value);
                          setBroadcastConfirmOpen(false);
                        }}
                        placeholder={'Приветик! 🩷\n\nНапиши здесь текст рассылки — переносы строк и абзацы сохранятся точно так, как ты их введёшь.'}
                        className="w-full rounded-2xl border border-[#DDD5D9] bg-[#FAF8F6] p-3.5 text-sm leading-relaxed text-[#111111] placeholder:text-[#9A9095] focus:border-[#E91E78] focus:bg-white focus:outline-none"
                      />
                    </label>

                    <label className="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#111111]">
                      <input
                        type="checkbox"
                        checked={broadcastIncludeBtn}
                        onChange={(e) => setBroadcastIncludeBtn(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#E91E78]"
                      />
                      <span>Добавить кнопку «Открыть клуб 💋» под сообщением</span>
                    </label>

                    {broadcastConfirmOpen && broadcastAudience !== 'test_self' && (
                      <div className="rounded-2xl border border-[#E91E78]/40 bg-[#FCD6E7]/40 p-3.5 text-xs">
                        <p className="font-extrabold text-[#111111]">
                          Подтвердите отправку рассылки
                          {broadcastRecipientCount !== null
                            ? ` (${broadcastRecipientCount} чел.)`
                            : ''}
                          . Отменить после отправки нельзя.
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={broadcastSending}
                            onClick={async () => {
                              setBroadcastSending(true);
                              setBroadcastConfirmOpen(false);
                              const res = await broadcastMessageApi(
                                authedCode,
                                {
                                  text: broadcastText.trim(),
                                  audience: broadcastAudience,
                                  includeClubButton: broadcastIncludeBtn,
                                },
                                user.telegramId
                              );
                              setBroadcastSending(false);
                              if (res.ok) {
                                setBroadcastResult({
                                  totalRecipients: res.totalRecipients ?? 0,
                                  sentCount: res.sentCount ?? 0,
                                  failedCount: res.failedCount ?? 0,
                                  errorsSample: res.errorsSample,
                                });
                                showToast(
                                  `Рассылка завершена: отправлено ${res.sentCount ?? 0} из ${res.totalRecipients ?? 0}.`
                                );
                              } else {
                                showToast(res.error || 'Ошибка рассылки.', 'error');
                              }
                            }}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#E91E78] px-4 font-bold text-white hover:bg-[#111111] disabled:opacity-50"
                          >
                            <Send className="h-3.5 w-3.5" />
                            <span>Да, отправить сейчас</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setBroadcastConfirmOpen(false)}
                            className="min-h-[38px] rounded-full border border-[#DDD5D9] bg-white px-4 font-bold text-[#5E575B]"
                          >
                            Отмена
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={broadcastSending || !broadcastText.trim()}
                        onClick={async () => {
                          setBroadcastSending(true);
                          const res = await broadcastMessageApi(
                            authedCode,
                            {
                              text: broadcastText.trim(),
                              audience: 'test_self',
                              includeClubButton: broadcastIncludeBtn,
                            },
                            user.telegramId
                          );
                          setBroadcastSending(false);
                          if (res.ok && (res.sentCount ?? 0) > 0) {
                            showToast('Тестовое сообщение отправлено тебе в Telegram.');
                          } else {
                            showToast(
                              res.error ||
                                (res.errorsSample && res.errorsSample[0]) ||
                                'Не удалось отправить тест.',
                              'error'
                            );
                          }
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#111111] bg-white px-4 text-xs font-bold text-[#111111] hover:bg-[#FAF8F6] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Отправить тест себе</span>
                      </button>

                      <button
                        type="button"
                        disabled={broadcastSending || !broadcastText.trim()}
                        onClick={async () => {
                          if (broadcastAudience === 'test_self') {
                            setBroadcastSending(true);
                            const res = await broadcastMessageApi(
                              authedCode,
                              {
                                text: broadcastText.trim(),
                                audience: 'test_self',
                                includeClubButton: broadcastIncludeBtn,
                              },
                              user.telegramId
                            );
                            setBroadcastSending(false);
                            if (res.ok) {
                              setBroadcastResult({
                                totalRecipients: res.totalRecipients ?? 0,
                                sentCount: res.sentCount ?? 0,
                                failedCount: res.failedCount ?? 0,
                                errorsSample: res.errorsSample,
                              });
                              showToast('Тест отправлен.');
                            } else {
                              showToast(res.error || 'Ошибка отправки.', 'error');
                            }
                            return;
                          }
                          const preview = await broadcastMessageApi(
                            authedCode,
                            { text: '', audience: broadcastAudience, dryRun: true },
                            user.telegramId
                          );
                          if (preview.ok) {
                            setBroadcastRecipientCount(preview.totalRecipients ?? 0);
                          }
                          setBroadcastConfirmOpen(true);
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#E91E78] px-5 text-xs font-extrabold text-white hover:bg-[#111111] disabled:opacity-50"
                      >
                        <Megaphone className="h-3.5 w-3.5" />
                        <span>
                          {broadcastSending ? 'Отправляем...' : 'Отправить рассылку'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={async () => {
                          const preview = await broadcastMessageApi(
                            authedCode,
                            { text: '', audience: broadcastAudience, dryRun: true },
                            user.telegramId
                          );
                          if (preview.ok) {
                            setBroadcastRecipientCount(preview.totalRecipients ?? 0);
                            showToast(`Получателей в выбранном сегменте: ${preview.totalRecipients ?? 0}`);
                          } else {
                            showToast(preview.error || 'Не удалось посчитать.', 'error');
                          }
                        }}
                        className="inline-flex min-h-[42px] items-center rounded-full border border-[#E5DEE2] bg-[#FAF8F6] px-4 text-xs font-bold text-[#5E575B] hover:border-[#111111]"
                      >
                        Посчитать получателей
                      </button>
                    </div>

                    {broadcastResult && (
                      <div className="rounded-2xl border border-[#E5DEE2] bg-[#FAF8F6] p-3.5 text-xs space-y-1">
                        <p className="font-extrabold text-[#111111]">
                          Результат: отправлено {broadcastResult.sentCount} из{' '}
                          {broadcastResult.totalRecipients} · ошибок: {broadcastResult.failedCount}
                        </p>
                        {broadcastResult.errorsSample && broadcastResult.errorsSample.length > 0 && (
                          <div className="text-[11px] text-[#B91C1C] space-y-0.5">
                            {broadcastResult.errorsSample.map((e, i) => (
                              <p key={i}>• {e}</p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
