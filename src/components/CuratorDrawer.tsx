import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Shield,
  Users,
  X,
} from 'lucide-react';
import type {
  AdminLessonEntry,
  StaffRole,
} from '../../api/_adminStore.d.ts';
import type { ProductMetricsReport } from '../../api/_metricsStore.d.ts';
import {
  addCuratorApi,
  assignCuratorApi,
  fetchAdminOverviewApi,
  grantOrRevokeManualAccessApi,
  publishDiagnosticApi,
  setStaffRoleApi,
  staffLoginApi,
  upsertLessonApi,
  type AdminOverviewResponse,
} from '../api/adminApi';
import { downloadMetricsCsv, fetchMetricsReport } from '../api/metricsApi';
import { updateSubmissionOnServer } from '../api/videoUploadApi';
import { SKILLS } from '../data/lessons';
import type {
  CuratorMessage,
  DancerLevelAssessment,
  DifficultyLevel,
  ExpertSkillScores,
  LessonWatchMetric,
  LevelChangeHistoryEntry,
  LevelChangeSource,
  PersonalRoute,
  PracticeSubmission,
  SkillId,
  SupportPreference,
  TelegramUserProfile,
} from '../types/club';

interface CuratorDrawerProps {
  open: boolean;
  initialMode?: 'chat' | 'studio' | 'stats';
  allowStaffTabs?: boolean;
  user: TelegramUserProfile;
  route: PersonalRoute | null;
  supportPreference?: SupportPreference;
  levelAssessment?: DancerLevelAssessment | null;
  initialScores?: Record<SkillId, number>;
  watchedLessonIds?: string[];
  lessonWatchMetrics?: Record<string, LessonWatchMetric>;
  messages?: CuratorMessage[];
  submissions: PracticeSubmission[];
  onClose: () => void;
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

type DrawerTab = 'curator' | 'admin' | 'metrics';
type AdminSubTab = 'members' | 'curators' | 'lessons' | 'roles';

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

export const CuratorDrawer: React.FC<CuratorDrawerProps> = ({
  open,
  initialMode = 'studio',
  allowStaffTabs = false,
  user,
  route,
  supportPreference,
  initialScores,
  submissions,
  onClose,
  onSyncSubmission,
  onStartReview,
  onPublishExpertDiagnostic,
}) => {
  const [passcode, setPasscode] = useState('');
  const [authedCode, setAuthedCode] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole | null>(allowStaffTabs ? 'curator' : null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  const [tab, setTab] = useState<DrawerTab>(initialMode === 'stats' ? 'metrics' : 'curator');
  const [adminSubTab, setAdminSubTab] = useState<AdminSubTab>('members');

  const [overview, setOverview] = useState<AdminOverviewResponse | null>(null);
  const [metricsReport, setMetricsReport] = useState<ProductMetricsReport | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Экспертные оценки куратора (null = «Не оценено», НИКОГДА не подменяется 0!)
  const [expertScores, setExpertScores] = useState<ExpertSkillScores>(() =>
    route?.expertDiagnosticScores ?? createEmptyExpertScores()
  );
  const [selectedCheckpoint, setSelectedCheckpoint] = useState<'point_a' | 'point_b'>('point_a');
  const [activeSubId, setActiveSubId] = useState<string | null>(null);
  const [refreshingVideoId, setRefreshingVideoId] = useState<string | null>(null);

  // Админка: формы
  const [manualUntilDate, setManualUntilDate] = useState('2027-04-01');
  const [newCuratorName, setNewCuratorName] = useState('');
  const [newCuratorLink, setNewCuratorLink] = useState('https://t.me/');
  const [roleTgId, setRoleTgId] = useState('');
  const [roleName, setRoleName] = useState('');
  const [roleSelect, setRoleSelect] = useState<StaffRole>('curator');
  const [editingLesson, setEditingLesson] = useState<AdminLessonEntry | null>(null);

  useEffect(() => {
    if (!open) return;
    if (initialMode === 'stats' && (staffRole === 'admin' || staffRole === 'owner')) {
      setTab('metrics');
    } else {
      setTab('curator');
    }
  }, [open, initialMode, staffRole]);

  const loadStaffData = async (code: string, role: StaffRole, q = '') => {
    const ov = await fetchAdminOverviewApi(code, undefined, q);
    if (ov.ok) setOverview(ov);
    if (role === 'admin' || role === 'owner') {
      const mr = await fetchMetricsReport({ passcode: code });
      if (mr.ok && mr.report) setMetricsReport(mr.report);
    }
  };

  if (!open) return null;

  const isAdminOrOwner = staffRole === 'admin' || staffRole === 'owner';
  const isOwner = staffRole === 'owner';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = passcode.trim();
    if (!code) return;
    setAuthLoading(true);
    setAuthError(null);
    const res = await staffLoginApi(code);
    setAuthLoading(false);

    if (res.ok && res.actor) {
      setAuthedCode(code);
      setStaffRole(res.actor.role);
      await loadStaffData(code, res.actor.role);
      return;
    }

    // Локальный fallback, если API офлайн (демо-режим)
    if (code === '111111') {
      setAuthedCode(code);
      setStaffRole('curator');
      return;
    }
    if (code === '222222') {
      setAuthedCode(code);
      setStaffRole('admin');
      return;
    }
    if (code === '999999') {
      setAuthedCode(code);
      setStaffRole('owner');
      return;
    }
    setAuthError(res.error || 'Неверный код доступа сотрудника.');
  };

  const handlePublishScores = async (memberTgId: string) => {
    setNotice(null);
    onPublishExpertDiagnostic?.(expertScores, {
      targetCheckpoint: selectedCheckpoint,
    });
    if (authedCode) {
      const apiRes = await publishDiagnosticApi(authedCode, {
        memberTelegramId: memberTgId,
        checkpoint: selectedCheckpoint,
        expertScores: expertScores as Record<string, number | null>,
      });
      if (!apiRes.ok) {
        setNotice(`Локально сохранено (${apiRes.error})`);
        return;
      }
      await loadStaffData(authedCode, staffRole || 'curator', searchQuery);
    }
    setNotice(
      selectedCheckpoint === 'point_a'
        ? 'Оценки Точки А сохранены и опубликованы — маршрут пересчитан.'
        : 'Итоговые оценки Точки Б сохранены и опубликованы.'
    );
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
    if (updated && onSyncSubmission) {
      onSyncSubmission(updated);
    }
  };

  const pendingSubs = submissions.filter(
    (s) => s.type === 'diagnostic' || s.type === 'point_b' || s.type === 'practice'
  );
  const activeSub = pendingSubs.find((s) => s.id === activeSubId) ?? pendingSubs[0] ?? null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-xs sm:items-center sm:p-4">
      <div className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[26px] bg-[#FAF8F6] text-[#111111] shadow-2xl sm:rounded-[26px]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EAE3E6] bg-white px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="font-display text-[22px] leading-none uppercase text-[#111111]">
              {staffRole ? 'Панель команды' : 'Вход для команды'}
            </h2>
            <p className="mt-1 text-[11px] font-semibold text-[#6F686C]">
              {staffRole === 'owner'
                ? 'Роль: Владелец (полный доступ)'
                : staffRole === 'admin'
                ? 'Роль: Администратор'
                : staffRole === 'curator'
                ? 'Роль: Куратор'
                : 'Куратор · Администратор · Владелец'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F6] text-[#111111] hover:bg-[#EAE3E6]"
            aria-label="Закрыть панель"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* Unauthenticated: direct member Telegram link + staff login */}
        {!staffRole ? (
          <div className="space-y-4 overflow-y-auto p-5">
            <div className="rounded-[18px] border border-[#EAE3E6] bg-white p-4 text-xs">
              <p className="font-extrabold text-[#111111]">Общение с куратором проходит в Telegram</p>
              <p className="mt-1 leading-relaxed text-[#6F686C]">
                Внутри приложения нет отдельного чата — текстовые разборы и вопросы обсуждаются
                напрямую с твоим куратором в Telegram.
              </p>
              <a
                href={user.curatorChatLink || 'https://t.me/highheelsclub_support'}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#E91E78] px-4 text-xs font-extrabold text-white"
              >
                <span>Открыть чат в Telegram</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>

            <form
              onSubmit={handleLogin}
              className="space-y-3 rounded-[18px] border border-[#E2DADD] bg-white p-4"
            >
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#111111]">
                <Lock className="h-4 w-4 text-[#E91E78]" />
                <span>Код доступа сотрудника</span>
              </div>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Введите код доступа"
                className="min-h-[44px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-sm font-bold tracking-widest text-[#111111] focus:border-[#E91E78] focus:outline-none"
              />
              {authError && (
                <p className="text-xs font-bold text-[#D94343]">{authError}</p>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="min-h-[44px] w-full rounded-full bg-[#111111] text-xs font-extrabold text-white uppercase hover:bg-[#E91E78] disabled:opacity-50"
              >
                {authLoading ? 'Проверяем...' : 'Войти в кабинет'}
              </button>
            </form>
          </div>
        ) : (
          <>
            {/* Top Role Tabs */}
            <div className="flex gap-1.5 border-b border-[#EAE3E6] bg-white px-4 py-2">
              <button
                type="button"
                onClick={() => setTab('curator')}
                className={`min-h-[36px] flex-1 rounded-full px-3 text-[11px] font-extrabold uppercase ${
                  tab === 'curator'
                    ? 'bg-[#111111] text-white'
                    : 'bg-[#FAF8F6] text-[#6F686C]'
                }`}
              >
                Куратор
              </button>
              {isAdminOrOwner && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('admin');
                      if (authedCode && staffRole) void loadStaffData(authedCode, staffRole, searchQuery);
                    }}
                    className={`min-h-[36px] flex-1 rounded-full px-3 text-[11px] font-extrabold uppercase ${
                      tab === 'admin'
                        ? 'bg-[#111111] text-white'
                        : 'bg-[#FAF8F6] text-[#6F686C]'
                    }`}
                  >
                    Админка
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('metrics');
                      if (authedCode && staffRole) void loadStaffData(authedCode, staffRole, searchQuery);
                    }}
                    className={`min-h-[36px] flex-1 rounded-full px-3 text-[11px] font-extrabold uppercase ${
                      tab === 'metrics'
                        ? 'bg-[#E91E78] text-white'
                        : 'bg-[#FAF8F6] text-[#6F686C]'
                    }`}
                  >
                    Метрики (22)
                  </button>
                </>
              )}
            </div>

            {notice && (
              <div className="mx-4 mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#DDF868]/60 px-3 py-2 text-xs font-bold text-[#111111]">
                <span>{notice}</span>
                <button type="button" onClick={() => setNotice(null)}>
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex-1 space-y-4 overflow-y-auto p-4">
              {/* TAB 1: CURATOR */}
              {tab === 'curator' && (
                <div className="space-y-4">
                  {/* Member card with optional «В своём ритме» badge (ONB-16) */}
                  <div className="rounded-[18px] border border-[#E2DADD] bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-extrabold text-[#111111]">
                          {user.firstName} {user.lastName}
                        </p>
                        {supportPreference === 'self_paced' && (
                          <span className="inline-flex items-center rounded-full bg-[#EDE4FA] px-2.5 py-0.5 text-[10px] font-extrabold text-[#7C3AED] uppercase">
                            В своём ритме
                          </span>
                        )}
                      </div>
                      <a
                        href={user.curatorChatLink || 'https://t.me/highheelsclub_support'}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#E91E78] px-3 py-1.5 text-[11px] font-extrabold text-white"
                      >
                        <span>Чат в Telegram</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>

                    <p className="mt-1.5 text-[11px] text-[#6F686C]">
                      {user.username} · Статус маршрута:{' '}
                      <strong className="text-[#111111]">
                        {route?.methodologyStatus === 'curator_confirmed'
                          ? 'Подтверждён куратором'
                          : 'Предварительный (ждёт Точку А)'}
                      </strong>
                    </p>
                  </div>

                  {/* Assigned members from server queue */}
                  {overview && overview.members.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-extrabold text-[#6F686C] uppercase">
                        Закреплённые участницы ({overview.members.length})
                      </p>
                      <div className="grid gap-2">
                        {overview.members.map((m) => (
                          <div
                            key={m.telegramId}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE3E6] bg-white px-3 py-2.5 text-xs"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-bold text-[#111111]">{m.name}</span>
                              {m.supportPreference === 'self_paced' && (
                                <span className="rounded-full bg-[#EDE4FA] px-2 py-0.5 text-[10px] font-extrabold text-[#7C3AED] uppercase">
                                  В своём ритме
                                </span>
                              )}
                              <span className="text-[11px] text-[#6F686C]">
                                A: {m.pointAStatus} · B: {m.pointBStatus}
                              </span>
                            </div>
                            <a
                              href={m.curatorChatLink || user.curatorChatLink}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[11px] font-bold text-[#E91E78] underline"
                            >
                              TG чат ↗
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Video review */}
                  {activeSub ? (
                    <div className="space-y-3 rounded-[18px] border border-[#E2DADD] bg-white p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 text-xs font-extrabold text-[#111111]">
                          <Film className="h-4 w-4 text-[#E91E78]" />
                          <span>{activeSub.videoTitle}</span>
                        </div>
                        {pendingSubs.length > 1 && (
                          <select
                            value={activeSub.id}
                            onChange={(e) => setActiveSubId(e.target.value)}
                            className="rounded-lg border border-[#EAE3E6] bg-[#FAF8F6] px-2 py-1 text-[11px] font-semibold"
                          >
                            {pendingSubs.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.type}: {s.videoTitle.slice(0, 24)}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      {activeSub.kinescopeEmbedUrl ? (
                        <div className="aspect-video w-full overflow-hidden rounded-xl bg-black">
                          <iframe
                            src={activeSub.kinescopeEmbedUrl}
                            title={activeSub.videoTitle}
                            allow="autoplay; fullscreen; picture-in-picture"
                            allowFullScreen
                            className="h-full w-full"
                          />
                        </div>
                      ) : (
                        <p className="rounded-xl bg-[#FAF8F6] px-3 py-2 text-xs text-[#6F686C]">
                          Видео загружено локально или по ссылке: {activeSub.videoUrl || '—'}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        {activeSub.kinescopeVideoId && (
                          <button
                            type="button"
                            onClick={() => void handleRefreshVideo(activeSub)}
                            disabled={refreshingVideoId === activeSub.id}
                            className="inline-flex items-center gap-1 rounded-full border border-[#E2DADD] px-3 py-1.5 text-[11px] font-bold text-[#111111]"
                          >
                            <RefreshCw className={`h-3 w-3 ${refreshingVideoId === activeSub.id ? 'animate-spin' : ''}`} />
                            <span>Обновить статус Kinescope</span>
                          </button>
                        )}
                        {onStartReview && activeSub.status === 'submitted' && (
                          <button
                            type="button"
                            onClick={() => onStartReview(activeSub.id)}
                            className="rounded-full bg-[#FAF8F6] px-3 py-1.5 text-[11px] font-bold text-[#111111]"
                          >
                            Взять в проверку
                          </button>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-[18px] border border-[#EAE3E6] bg-white p-4 text-center text-xs text-[#6F686C]">
                      Новых видео на проверку пока нет. Выставить оценки можно ниже.
                    </div>
                  )}

                  {/* 6-skill Expert Scoring — NO mandatory text feedback, explicit null «Не оценено» */}
                  <div className="space-y-3 rounded-[18px] border border-[#E2DADD] bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold text-[#111111] uppercase">
                        Экспертная оценка 6 навыков
                      </h3>
                      <div className="flex gap-1 rounded-full bg-[#FAF8F6] p-0.5 text-[11px] font-bold">
                        <button
                          type="button"
                          onClick={() => setSelectedCheckpoint('point_a')}
                          className={`rounded-full px-3 py-1 ${
                            selectedCheckpoint === 'point_a'
                              ? 'bg-[#111111] text-white'
                              : 'text-[#6F686C]'
                          }`}
                        >
                          Точка А
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedCheckpoint('point_b')}
                          className={`rounded-full px-3 py-1 ${
                            selectedCheckpoint === 'point_b'
                              ? 'bg-[#E91E78] text-white'
                              : 'text-[#6F686C]'
                          }`}
                        >
                          Точка Б
                        </button>
                      </div>
                    </div>

                    <p className="text-[11px] text-[#6F686C]">
                      Неоценённые навыки сохраняются как «Не оценено» и НИКОГДА не подменяются 0.
                      Текстовые комментарии необязательны — обсуждение идёт в Telegram.
                    </p>

                    <div className="space-y-2.5">
                      {SKILLS.map((skill) => {
                        const val = expertScores[skill.id];
                        const selfVal = initialScores?.[skill.id];
                        return (
                          <div
                            key={skill.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3 py-2 text-xs"
                          >
                            <div>
                              <span className="font-bold text-[#111111]">{skill.name}</span>
                              {selfVal !== undefined && (
                                <span className="ml-2 text-[10.5px] text-[#6F686C]">
                                  самооценка: {selfVal}
                                </span>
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
                              className="rounded-lg border border-[#EAE3E6] bg-white px-2.5 py-1 text-xs font-bold text-[#111111]"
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

                    <button
                      type="button"
                      onClick={() => void handlePublishScores(user.telegramId)}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] text-xs font-extrabold text-white uppercase hover:bg-[#c91666]"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Сохранить и опубликовать результат</span>
                    </button>
                  </div>
                </div>
              )}

              {/* TAB 2: ADMIN & OWNER */}
              {tab === 'admin' && isAdminOrOwner && (
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'members' as const, label: 'Участницы', icon: Users },
                      { id: 'curators' as const, label: 'Кураторы', icon: Users },
                      { id: 'lessons' as const, label: 'Уроки (18+)', icon: Film },
                      ...(isOwner ? [{ id: 'roles' as const, label: 'Роли команды', icon: Shield }] : []),
                    ].map((st) => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => setAdminSubTab(st.id)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold ${
                          adminSubTab === st.id
                            ? 'bg-[#111111] text-white'
                            : 'border border-[#E2DADD] bg-white text-[#6F686C]'
                        }`}
                      >
                        <st.icon className="h-3 w-3" />
                        <span>{st.label}</span>
                      </button>
                    ))}
                  </div>

                  {adminSubTab === 'members' && (
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <Search className="absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#6F686C]" />
                          <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Поиск по имени, email или Telegram ID"
                            className="min-h-[38px] w-full rounded-full border border-[#EAE3E6] bg-white pl-9 pr-3 text-xs"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => authedCode && staffRole && void loadStaffData(authedCode, staffRole, searchQuery)}
                          className="rounded-full bg-[#111111] px-4 text-xs font-bold text-white"
                        >
                          Найти
                        </button>
                      </div>

                      <div className="rounded-xl border border-[#EAE3E6] bg-white p-3 text-xs">
                        <p className="font-bold text-[#111111]">Ручная выдача / отзыв доступа (ADM-02)</p>
                        <p className="mt-0.5 text-[11px] text-[#6F686C]">
                          Не означает оплату и не отменяет автосписания в GetCourse.
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <input
                            type="date"
                            value={manualUntilDate}
                            onChange={(e) => setManualUntilDate(e.target.value)}
                            className="rounded-lg border border-[#EAE3E6] px-2 py-1 text-xs"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              if (!authedCode) return;
                              const res = await grantOrRevokeManualAccessApi(authedCode, {
                                memberTelegramId: user.telegramId,
                                mode: 'grant',
                                untilIso: `${manualUntilDate}T23:59:59+03:00`,
                              });
                              setNotice(res.ok ? `Доступ выдан до ${manualUntilDate}` : res.error || 'Ошибка');
                            }}
                            className="rounded-full bg-[#2F855A] px-3 py-1.5 text-[11px] font-bold text-white"
                          >
                            Выдать/продлить
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!authedCode) return;
                              const res = await grantOrRevokeManualAccessApi(authedCode, {
                                memberTelegramId: user.telegramId,
                                mode: 'revoke',
                              });
                              setNotice(res.ok ? 'Доступ отозван' : res.error || 'Ошибка');
                            }}
                            className="rounded-full bg-[#D94343] px-3 py-1.5 text-[11px] font-bold text-white"
                          >
                            Отозвать
                          </button>
                        </div>
                      </div>

                      {(overview?.members ?? []).map((m) => (
                        <div
                          key={m.telegramId}
                          className="rounded-xl border border-[#EAE3E6] bg-white p-3 text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-extrabold text-[#111111]">
                              {m.name} ({m.telegramId})
                            </span>
                            <span className="font-bold text-[#E91E78]">
                              {m.subscription?.status || 'none'}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#6F686C]">
                            Куратор: {m.assignedCuratorName || '—'} · A: {m.pointAStatus} · B: {m.pointBStatus} ·
                            Автопродление: {m.subscription?.autoRenewStatus || 'unknown'}
                          </p>
                          {(overview?.curators?.length ?? 0) > 0 && (
                            <select
                              value={m.assignedCuratorId || ''}
                              onChange={async (e) => {
                                if (!authedCode) return;
                                await assignCuratorApi(authedCode, {
                                  memberTelegramId: m.telegramId,
                                  curatorId: e.target.value,
                                });
                                await loadStaffData(authedCode, staffRole!, searchQuery);
                                setNotice('Куратор перераспределён — доступ прежнего закрыт.');
                              }}
                              className="mt-1 rounded-lg border border-[#EAE3E6] bg-[#FAF8F6] px-2 py-1 text-[11px]"
                            >
                              {overview?.curators.map((c) => (
                                <option key={c.id} value={c.id}>
                                  Передать: {c.name}
                                </option>
                              ))}
                            </select>
                          )}
                        </div>
                      ))}

                      {(overview?.unmatchedPayments?.length ?? 0) > 0 && (
                        <div className="rounded-xl border border-[#D94343]/30 bg-[#D94343]/5 p-3 text-xs">
                          <p className="font-extrabold text-[#D94343]">
                            Несопоставленные платежи GetCourse ({overview!.unmatchedPayments.length})
                          </p>
                          {overview!.unmatchedPayments.map((p) => (
                            <p key={p.id} className="mt-1 text-[11px] text-[#111111]">
                              {p.email || 'без email'} · Заказ {p.orderId || '—'} · {p.resolved ? 'связан' : 'ждёт привязки'}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {adminSubTab === 'curators' && (
                    <div className="space-y-3">
                      <div className="rounded-xl border border-[#EAE3E6] bg-white p-3 space-y-2 text-xs">
                        <p className="font-extrabold text-[#111111]">Добавить куратора</p>
                        <input
                          type="text"
                          value={newCuratorName}
                          onChange={(e) => setNewCuratorName(e.target.value)}
                          placeholder="Имя куратора"
                          className="min-h-[36px] w-full rounded-lg border border-[#EAE3E6] px-3"
                        />
                        <input
                          type="url"
                          value={newCuratorLink}
                          onChange={(e) => setNewCuratorLink(e.target.value)}
                          placeholder="Ссылка на Telegram чат"
                          className="min-h-[36px] w-full rounded-lg border border-[#EAE3E6] px-3"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            if (!authedCode || !newCuratorName.trim()) return;
                            const res = await addCuratorApi(authedCode, {
                              name: newCuratorName,
                              telegramChatLink: newCuratorLink,
                            });
                            if (res.ok) {
                              setNewCuratorName('');
                              await loadStaffData(authedCode, staffRole!, searchQuery);
                              setNotice('Куратор добавлен.');
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-full bg-[#111111] px-4 py-1.5 text-[11px] font-bold text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Добавить</span>
                        </button>
                      </div>

                      {(overview?.workload ?? []).map((w) => (
                        <div
                          key={w.curatorId}
                          className="rounded-xl border border-[#EAE3E6] bg-white p-3 text-xs"
                        >
                          <p className="font-extrabold text-[#111111]">{w.name}</p>
                          <p className="mt-1 text-[11px] text-[#6F686C]">
                            Участниц: {w.assignedMembersCount} · Входящие: {w.incomingWorksCount} ·
                            Очередь: {w.pendingQueueCount} (Точка А: {w.pendingPointACount})
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {adminSubTab === 'lessons' && (
                    <div className="space-y-3 text-xs">
                      <p className="text-[11px] text-[#6F686C]">
                        Управление каталогом 18 базовых уроков (6 навыков × 3 уровня) и бонусами.
                      </p>
                      {(overview?.lessons ?? []).map((lesson) => (
                        <div
                          key={lesson.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE3E6] bg-white p-3"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[#111111]">{lesson.title}</p>
                            <p className="text-[10.5px] text-[#6F686C]">
                              {lesson.skillId} · ур. {lesson.internalLevel} · {lesson.accessType} ·{' '}
                              <span className={lesson.publishStatus === 'published' ? 'text-[#2F855A]' : 'text-[#E91E78]'}>
                                {lesson.publishStatus}
                              </span>
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setEditingLesson(lesson)}
                            className="rounded-full border border-[#E2DADD] px-3 py-1 text-[11px] font-bold"
                          >
                            Редактировать
                          </button>
                        </div>
                      ))}

                      {editingLesson && (
                        <div className="space-y-2 rounded-xl border-2 border-[#E91E78] bg-white p-3.5">
                          <p className="font-extrabold text-[#111111]">Урок: {editingLesson.id}</p>
                          <input
                            type="text"
                            value={editingLesson.title}
                            onChange={(e) => setEditingLesson({ ...editingLesson, title: e.target.value })}
                            placeholder="Название"
                            className="w-full rounded-lg border border-[#EAE3E6] px-2.5 py-1.5"
                          />
                          <input
                            type="text"
                            value={editingLesson.kinescopeVideoId || ''}
                            onChange={(e) =>
                              setEditingLesson({ ...editingLesson, kinescopeVideoId: e.target.value })
                            }
                            placeholder="Kinescope video ID"
                            className="w-full rounded-lg border border-[#EAE3E6] px-2.5 py-1.5"
                          />
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={editingLesson.publishStatus}
                              onChange={(e) =>
                                setEditingLesson({
                                  ...editingLesson,
                                  publishStatus: e.target.value as 'draft' | 'published',
                                })
                              }
                              className="rounded-lg border border-[#EAE3E6] px-2 py-1.5"
                            >
                              <option value="published">published</option>
                              <option value="draft">draft</option>
                            </select>
                            <select
                              value={editingLesson.accessType}
                              onChange={(e) =>
                                setEditingLesson({
                                  ...editingLesson,
                                  accessType: e.target.value as 'route' | 'bonus',
                                })
                              }
                              className="rounded-lg border border-[#EAE3E6] px-2 py-1.5"
                            >
                              <option value="route">route</option>
                              <option value="bonus">bonus</option>
                            </select>
                          </div>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={async () => {
                                if (!authedCode) return;
                                await upsertLessonApi(authedCode, editingLesson);
                                setEditingLesson(null);
                                await loadStaffData(authedCode, staffRole!, searchQuery);
                                setNotice('Урок сохранён.');
                              }}
                              className="flex-1 rounded-full bg-[#E91E78] py-1.5 font-bold text-white"
                            >
                              Сохранить
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingLesson(null)}
                              className="rounded-full border border-[#EAE3E6] px-4 py-1.5"
                            >
                              Отмена
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {adminSubTab === 'roles' && isOwner && (
                    <div className="space-y-3 text-xs">
                      <div className="rounded-xl border border-[#EAE3E6] bg-white p-3 space-y-2">
                        <p className="font-extrabold text-[#111111]">
                          Управление ролями команды (только владелец, ADM-10)
                        </p>
                        <input
                          type="text"
                          value={roleTgId}
                          onChange={(e) => setRoleTgId(e.target.value)}
                          placeholder="Telegram ID"
                          className="w-full rounded-lg border border-[#EAE3E6] px-3 py-1.5"
                        />
                        <input
                          type="text"
                          value={roleName}
                          onChange={(e) => setRoleName(e.target.value)}
                          placeholder="Имя сотрудника"
                          className="w-full rounded-lg border border-[#EAE3E6] px-3 py-1.5"
                        />
                        <select
                          value={roleSelect}
                          onChange={(e) => setRoleSelect(e.target.value as StaffRole)}
                          className="w-full rounded-lg border border-[#EAE3E6] px-3 py-1.5"
                        >
                          <option value="curator">curator</option>
                          <option value="admin">admin</option>
                          <option value="member">Отозвать роль (member)</option>
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!authedCode || !roleTgId.trim()) return;
                            const res = await setStaffRoleApi(authedCode, {
                              telegramId: roleTgId.trim(),
                              name: roleName.trim() || 'Сотрудник',
                              role: roleSelect,
                            });
                            if (res.ok) {
                              setRoleTgId('');
                              setRoleName('');
                              await loadStaffData(authedCode, staffRole!, searchQuery);
                              setNotice('Роль обновлена.');
                            } else {
                              setNotice(res.error || 'Ошибка');
                            }
                          }}
                          className="w-full rounded-full bg-[#111111] py-2 font-bold text-white"
                        >
                          Применить роль
                        </button>
                      </div>

                      {(overview?.staff ?? []).map((st) => (
                        <div
                          key={st.telegramId}
                          className="flex items-center justify-between rounded-xl border border-[#EAE3E6] bg-white px-3 py-2"
                        >
                          <span className="font-bold text-[#111111]">
                            {st.name} ({st.telegramId})
                          </span>
                          <span className="rounded-full bg-[#FCD6E7] px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase text-[#E91E78]">
                            {st.role}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: 22 METRICS DASHBOARD */}
              {tab === 'metrics' && isAdminOrOwner && (
                <div className="space-y-4 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-[#E91E78]" />
                      <h3 className="font-display text-[20px] uppercase text-[#111111]">
                        Продуктовые метрики · 22 показателя
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => authedCode && void downloadMetricsCsv({ passcode: authedCode })}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#111111] px-3.5 py-1.5 text-[11px] font-bold text-white hover:bg-[#E91E78]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>Экспорт CSV</span>
                    </button>
                  </div>

                  {!metricsReport ? (
                    <p className="rounded-xl bg-white p-4 text-[#6F686C]">
                      Загрузка данных метрик с сервера...
                    </p>
                  ) : (
                    <>
                      {/* Блок 1 */}
                      <section className="rounded-[18px] border border-[#E2DADD] bg-white p-4 space-y-2">
                        <h4 className="font-extrabold text-[#111111] uppercase">
                          1. Активация (метрики 1–7)
                        </h4>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                          <div className="rounded-xl bg-[#FCD6E7]/45 p-2.5">
                            <p className="text-[10px] font-bold text-[#6F686C]">1. В 1-ю неделю (цель 80–90%)</p>
                            <p className="text-lg font-extrabold text-[#E91E78]">
                              {metricsReport.block1Activation.m1FirstWeekActivationPct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] font-bold text-[#6F686C]">2. Первый вход</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block1Activation.m2FirstLoginPct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] font-bold text-[#6F686C]">3. Начало онбординга</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block1Activation.m3OnboardingStartedPct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] font-bold text-[#6F686C]">4. Ответы сохранены</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block1Activation.m4OnboardingCompletedPct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] font-bold text-[#6F686C]">5. Сдача Точки А</p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block1Activation.m5DiagnosticASubmittedPct ?? '—'}%
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] font-bold text-[#6F686C]">
                              6. Завершение А (ждут: {metricsReport.block1Activation.m6PendingCount})
                            </p>
                            <p className="text-lg font-extrabold">
                              {metricsReport.block1Activation.m6DiagnosticACompletedPct ?? '—'}%
                            </p>
                          </div>
                        </div>
                        <div className="pt-1">
                          <p className="text-[10.5px] font-bold text-[#6F686C]">7. Отвал по шагам 1–9:</p>
                          <div className="mt-1 grid grid-cols-3 gap-1 sm:grid-cols-9">
                            {metricsReport.block1Activation.m7OnboardingStepDropoff.map((st) => (
                              <div key={st.step} className="rounded-lg bg-[#FAF8F6] p-1.5 text-center">
                                <p className="text-[10px] font-bold text-[#6F686C]">Ш{st.step}</p>
                                <p className="text-[11px] font-extrabold">{st.dropoffPercent ?? '—'}%</p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </section>

                      {/* Блок 2 */}
                      <section className="rounded-[18px] border border-[#E2DADD] bg-white p-4 space-y-2">
                        <h4 className="font-extrabold text-[#111111] uppercase">
                          2. Активность и контент (метрики 8–16)
                        </h4>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] text-[#6F686C]">9. Начали урок (бон: {metricsReport.block2ActivityContent.m9BonusStartersCount})</p>
                            <p className="text-base font-extrabold">{metricsReport.block2ActivityContent.m9StartedLessonRoutePct ?? '—'}%</p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] text-[#6F686C]">10. Досматриваемость</p>
                            <p className="text-base font-extrabold">{metricsReport.block2ActivityContent.m10AvgWatchCompletionPct ?? '—'}%</p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] text-[#6F686C]">11. Досмотр ≥90%</p>
                            <p className="text-base font-extrabold">{metricsReport.block2ActivityContent.m11FinishedWatch90Pct ?? '—'}%</p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] text-[#6F686C]">12. Отметили пройденным</p>
                            <p className="text-base font-extrabold">{metricsReport.block2ActivityContent.m12MarkedLessonDonePct ?? '—'}%</p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] text-[#6F686C]">13. Повторные (&gt;1 сесс.)</p>
                            <p className="text-base font-extrabold">{metricsReport.block2ActivityContent.m13RepeatViewsPct ?? '—'}%</p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] text-[#6F686C]">14. Прогресс /6 (/откр.)</p>
                            <p className="text-base font-extrabold">
                              {metricsReport.block2ActivityContent.m14AvgMonthProgressOf6Pct ?? '—'}% ({metricsReport.block2ActivityContent.m14AvgMonthProgressOfOpenPct ?? '—'}%)
                            </p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] text-[#6F686C]">15. Сдача Точки Б</p>
                            <p className="text-base font-extrabold">{metricsReport.block2ActivityContent.m15PointBSubmittedPct ?? '—'}%</p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] text-[#6F686C]">16. Завершили месяц</p>
                            <p className="text-base font-extrabold">{metricsReport.block2ActivityContent.m16MonthCompletedPct ?? '—'}%</p>
                          </div>
                        </div>
                      </section>

                      {/* Блок 3 */}
                      <section className="rounded-[18px] border border-[#E2DADD] bg-white p-4">
                        <h4 className="font-extrabold text-[#111111] uppercase">
                          3. Результат и методология (метрика 17)
                        </h4>
                        <p className="mt-1.5">
                          Корректировки маршрута при первом разборе:{' '}
                          <strong className="text-[#E91E78]">
                            {metricsReport.block3ResultMethodology.m17RouteAdjustmentPct ?? '—'}%
                          </strong>{' '}
                          ({metricsReport.block3ResultMethodology.m17AdjustedCount}/
                          {metricsReport.block3ResultMethodology.m17ReviewedCount})
                        </p>
                      </section>

                      {/* Блок 4 */}
                      <section className="rounded-[18px] border border-[#E2DADD] bg-white p-4 space-y-2">
                        <h4 className="font-extrabold text-[#111111] uppercase">
                          4. Кураторское сопровождение (метрики 18–20)
                        </h4>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] text-[#6F686C]">19. Полнота (SLA 48ч)</p>
                            <p className="text-base font-extrabold">{metricsReport.block4CuratorSupport.m19SupportCompletenessPct ?? '—'}%</p>
                          </div>
                          <div className="rounded-xl bg-[#FAF8F6] p-2.5">
                            <p className="text-[10px] text-[#6F686C]">20. Первый ответ (ср. / мед.)</p>
                            <p className="text-base font-extrabold">
                              {metricsReport.block4CuratorSupport.m20FirstResponseMeanHours ?? '—'}ч /{' '}
                              {metricsReport.block4CuratorSupport.m20FirstResponseMedianHours ?? '—'}ч
                            </p>
                          </div>
                        </div>
                        {metricsReport.block4CuratorSupport.m18CuratorWorkload.map((c) => (
                          <p key={c.curatorId} className="text-[11px] text-[#3E393C]">
                            18. <strong>{c.name}</strong>: уч. {c.assignedMembers}, очередь {c.openQueue} (А: {c.pendingPointA})
                          </p>
                        ))}
                      </section>

                      {/* Блок 5 */}
                      <section className="rounded-[18px] border border-[#E2DADD] bg-white p-4 space-y-1.5">
                        <h4 className="font-extrabold text-[#111111] uppercase">
                          5. Качество продукта (метрики 21–22)
                        </h4>
                        <p>
                          21. Еженедельная ОС: отклик{' '}
                          <strong>{metricsReport.block5ProductQuality.m21SurveyResponseRatePct ?? '—'}%</strong> ·
                          ясность <strong>{metricsReport.block5ProductQuality.m21ClarityMean ?? '—'}</strong> ·
                          польза <strong>{metricsReport.block5ProductQuality.m21UsefulnessMean ?? '—'}</strong>
                        </p>
                        <p>
                          22. Уникальные сбои ключевых действий:{' '}
                          <strong>{metricsReport.block5ProductQuality.m22UniqueErrorsCount}</strong>
                        </p>
                      </section>
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
