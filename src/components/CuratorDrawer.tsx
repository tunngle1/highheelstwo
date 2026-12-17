import React, { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BarChart3,
  CheckCircle2,
  Download,
  ExternalLink,
  KeyRound,
  Lock,
  MessageCircle,
  RefreshCw,
  Send,
  SlidersHorizontal,
  Video,
  X,
} from 'lucide-react';
import {
  fetchSubmissionsFromServer,
  updateSubmissionOnServer,
} from '../api/videoUploadApi';
import {
  checkCuratorAuthStatus,
  clearCuratorSession,
  getCuratorAuthInfo,
  loginCurator,
  patchMemberLevelOnServer,
  saveMemberAssessmentOnServer,
  setupCuratorPasscode,
} from '../api/levelApi';
import {
  CURATORS_BY_LEVEL,
  CURATOR_MEMBER_QUEUE_DEMO,
  DEMO_LESSON_RETENTION_STATS,
} from '../data/clubContent';
import { SKILL_MAP, SKILLS } from '../data/lessons';
import { DANCER_LEVELS } from '../engine/levelEngine';
import {
  CuratorMessage,
  CuratorStructuredFeedback,
  DancerLevelAssessment,
  DifficultyLevel,
  LessonWatchMetric,
  LevelChangeHistoryEntry,
  LevelChangeSource,
  PersonalRoute,
  PracticeSubmission,
  SkillId,
  TelegramUserProfile,
} from '../types/club';
import { EmptyStateStar } from './EditorialAccents';
import { getStatusLabel } from './LessonDetailModal';

interface CuratorDrawerProps {
  open: boolean;
  initialMode?: 'chat' | 'studio' | 'stats';
  allowStaffTabs?: boolean;
  user: TelegramUserProfile;
  route: PersonalRoute | null;
  levelAssessment: DancerLevelAssessment | null;
  initialScores?: Record<SkillId, number>;
  watchedLessonIds?: string[];
  lessonWatchMetrics?: Record<string, LessonWatchMetric>;
  messages: CuratorMessage[];
  submissions: PracticeSubmission[];
  onClose: () => void;
  onSyncSubmission?: (submission: PracticeSubmission) => void;
  onSendMessage: (text: string) => void;
  onStartReview: (submissionId: string) => void;
  onReviewSubmission: (params: {
    submissionId: string;
    decision: 'approved' | 'revision_needed' | 'more_video_needed';
    feedback: string;
    structuredFeedback?: CuratorStructuredFeedback;
    timecodeNote?: string;
  }) => void;
  onUpdateRoute: (params: {
    priorityOrder: SkillId[];
    levelOverrides: Partial<Record<SkillId, DifficultyLevel>>;
    diagnosticScores?: Record<SkillId, number>;
    pointBScores?: Record<SkillId, number>;
    note: string;
  }) => void;
  onChangeMemberLevel: (params: {
    newLevel: DifficultyLevel;
    source: LevelChangeSource;
    reason: string;
    changedBy: string;
    changedByRole: 'member' | 'curator' | 'admin';
    serverAssessment?: DancerLevelAssessment;
    serverHistory?: LevelChangeHistoryEntry[];
  }) => void;
}

export const CuratorDrawer: React.FC<CuratorDrawerProps> = ({
  open,
  initialMode = 'chat',
  allowStaffTabs = false,
  user,
  route,
  levelAssessment,
  initialScores,
  watchedLessonIds = [],
  lessonWatchMetrics = {},
  messages,
  submissions,
  onClose,
  onSyncSubmission,
  onSendMessage,
  onStartReview,
  onReviewSubmission,
  onUpdateRoute,
  onChangeMemberLevel,
}) => {
  const [mode, setMode] = useState<'chat' | 'studio' | 'stats'>(initialMode);
  const [draft, setDraft] = useState('');
  const [studioUnlocked, setStudioUnlocked] = useState<boolean>(() => {
    if (allowStaffTabs) return true;
    try {
      return sessionStorage.getItem('hhc_curator_pin_unlocked') === '1';
    } catch {
      return false;
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [pinBusy, setPinBusy] = useState(false);
  const [remoteSubmissions, setRemoteSubmissions] = useState<PracticeSubmission[]>([]);
  const [queueLoading, setQueueLoading] = useState(false);
  const [refreshingVideoId, setRefreshingVideoId] = useState<string | null>(null);

  const [diagnosticScores, setDiagnosticScores] = useState<Record<SkillId, number>>(
    () =>
      route?.curatorDiagnosticScores ??
      initialScores ?? {
        technique: 5,
        musicality: 5,
        plasticity: 5,
        strength: 5,
        expression: 5,
        improvisation: 5,
      }
  );
  const [pointBScores, setPointBScores] = useState<Record<SkillId, number>>(
    () =>
      route?.pointBScores ?? {
        technique: Math.min(10, (diagnosticScores.technique ?? 5) + 1),
        musicality: Math.min(10, (diagnosticScores.musicality ?? 5) + 1),
        plasticity: Math.min(10, (diagnosticScores.plasticity ?? 5) + 1),
        strength: Math.min(10, (diagnosticScores.strength ?? 5) + 1),
        expression: Math.min(10, (diagnosticScores.expression ?? 5) + 1),
        improvisation: Math.min(10, (diagnosticScores.improvisation ?? 5) + 1),
      }
  );
  const [includePointB, setIncludePointB] = useState(Boolean(route?.pointBScores));

  const [priorityOrder, setPriorityOrder] = useState<SkillId[]>(
    route?.prioritySkills ?? [
      'technique',
      'musicality',
      'strength',
      'plasticity',
      'expression',
      'improvisation',
    ]
  );
  const [levelOverrides, setLevelOverrides] = useState<Record<SkillId, DifficultyLevel>>(
    route?.recommendedLevels ?? {
      technique: 1,
      musicality: 2,
      strength: 1,
      plasticity: 2,
      expression: 2,
      improvisation: 1,
    }
  );
  const [overrideNote, setOverrideNote] = useState(
    'Скорректировали приоритеты после проверки видео Точки А: усиливаем технику и музыкальные акценты.'
  );
  const [savedNotice, setSavedNotice] = useState(false);

  const [curatorStatus, setCuratorStatus] = useState<{
    configured: boolean;
    managedByEnv: boolean;
  } | null>(null);
  const [authInfo, setAuthInfo] = useState(() => getCuratorAuthInfo());
  const [passcodeInput, setPasscodeInput] = useState('');
  const [loginRole, setLoginRole] = useState<'curator' | 'admin'>('curator');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [targetMemberLevel, setTargetMemberLevel] = useState<DifficultyLevel>(
    levelAssessment?.selected_level ?? route?.baseLevel ?? 2
  );
  const [levelChangeSource, setLevelChangeSource] = useState<LevelChangeSource>('video_diagnostic');
  const [levelChangeReason, setLevelChangeReason] = useState(
    'По итогам проверки видео-диагностики и техники исполнения.'
  );
  const [levelBusy, setLevelBusy] = useState(false);
  const [levelStatusMessage, setLevelStatusMessage] = useState<string | null>(null);
  const [levelError, setLevelError] = useState<string | null>(null);

  // Structured review state per submission (FB-03: whatWorked, whatToImprove, nextStep)
  const [structuredFbMap, setStructuredFbMap] = useState<
    Record<string, CuratorStructuredFeedback>
  >({});

  useEffect(() => {
    setMode(allowStaffTabs || initialMode === 'studio' ? initialMode : 'chat');
    if (allowStaffTabs) setStudioUnlocked(true);
  }, [allowStaffTabs, initialMode, open]);

  useEffect(() => {
    if (route) {
      setPriorityOrder(route.prioritySkills);
      setLevelOverrides(route.recommendedLevels);
      if (route.curatorDiagnosticScores) {
        setDiagnosticScores(route.curatorDiagnosticScores);
      } else if (initialScores) {
        setDiagnosticScores(initialScores);
      }
      if (route.pointBScores) {
        setPointBScores(route.pointBScores);
        setIncludePointB(true);
      }
    }
  }, [route, initialScores]);

  useEffect(() => {
    if (levelAssessment) {
      setTargetMemberLevel(levelAssessment.selected_level);
    }
  }, [levelAssessment]);

  const loadCuratorQueue = async () => {
    setQueueLoading(true);
    const list = await fetchSubmissionsFromServer({ scope: 'curator' });
    setQueueLoading(false);
    if (list) {
      setRemoteSubmissions(list);
      list.forEach((item) => {
        if (submissions.some((localSub) => localSub.id === item.id)) {
          onSyncSubmission?.(item);
        }
      });
    }
  };

  useEffect(() => {
    if (!open || mode !== 'studio') return;
    let cancelled = false;
    checkCuratorAuthStatus().then((st) => {
      if (!cancelled) setCuratorStatus(st);
    });
    setAuthInfo(getCuratorAuthInfo());
    if (studioUnlocked || allowStaffTabs) {
      void fetchSubmissionsFromServer({ scope: 'curator' }).then((list) => {
        if (!cancelled && list) setRemoteSubmissions(list);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [open, mode, studioUnlocked, allowStaffTabs]);

  if (!open) return null;

  const mergedSubmissionsMap = new Map<string, PracticeSubmission>();
  submissions.forEach((s) => mergedSubmissionsMap.set(s.id, s));
  remoteSubmissions.forEach((rs) => {
    const local = mergedSubmissionsMap.get(rs.id);
    mergedSubmissionsMap.set(rs.id, {
      ...local,
      ...rs,
      videoUrl: rs.kinescopePlayUrl || rs.kinescopeEmbedUrl || rs.videoUrl || local?.videoUrl,
    });
  });
  const allQueueSubmissions = Array.from(mergedSubmissionsMap.values());

  const pendingSubmissions = allQueueSubmissions.filter(
    (s) =>
      s.status === 'in_review' ||
      s.status === 'submitted' ||
      s.status === 'revision_needed' ||
      s.status === 'more_video_needed'
  );
  const reviewedSubmissions = allQueueSubmissions.filter((s) => s.status === 'approved');

  const movePriority = (index: number, direction: -1 | 1) => {
    const nextIdx = index + direction;
    if (nextIdx < 0 || nextIdx >= priorityOrder.length) return;
    const copy = [...priorityOrder];
    const [item] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, item);
    setPriorityOrder(copy);
  };

  const handleSaveRouteAdjustment = () => {
    onUpdateRoute({
      priorityOrder,
      levelOverrides,
      diagnosticScores,
      pointBScores: includePointB ? pointBScores : undefined,
      note:
        overrideNote.trim() ||
        'Куратор обновила приоритеты и оценки после видео-диагностики.',
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const curatorsList = Object.values(CURATORS_BY_LEVEL);
  const livePendingDiagnostics = allQueueSubmissions.filter(
    (s) =>
      (s.type === 'diagnostic' || s.type === 'point_b') &&
      (s.status === 'in_review' || s.status === 'submitted')
  ).length;
  const livePendingPractices = allQueueSubmissions.filter(
    (s) =>
      (s.type === 'practice' || s.type === 'checkpoint') &&
      (s.status === 'in_review' || s.status === 'submitted')
  ).length;
  const liveUnreviewedCount = livePendingDiagnostics + livePendingPractices;
  const latestReviewedSub = allQueueSubmissions.find((s) => s.reviewedAt);

  const memberQueueRows = [
    {
      id: 'mq-current',
      memberName: `${user.firstName} ${user.lastName}`.trim(),
      handle: user.username,
      level: levelAssessment?.selected_level ?? route?.baseLevel ?? (1 as DifficultyLevel),
      curatorName: user.curatorName,
      lastFeedbackAt: latestReviewedSub?.reviewedAt ?? 'Ожидает разбора',
      unreviewedTasks: liveUnreviewedCount,
      diagnosticStatus: route?.isPreliminary
        ? livePendingDiagnostics > 0
          ? 'Ожидает Точку А'
          : 'Не отправлена'
        : route?.pointBScores
        ? 'Точка А + Б'
        : 'Точка А подтверждена',
    },
    ...CURATOR_MEMBER_QUEUE_DEMO,
  ];

  // Merge live lessonWatchMetrics into cohort retention table (DATA-03)
  const retentionRows = DEMO_LESSON_RETENTION_STATS.map((row) => {
    const live = lessonWatchMetrics[row.lessonId];
    const manualMarked = watchedLessonIds.includes(row.lessonId) ? 1 : 0;
    const avgPct = live
      ? Math.round((row.avgWatchPercent * row.uniqueViewers + live.maxWatchPercent) / (row.uniqueViewers + 1))
      : row.avgWatchPercent;
    return {
      ...row,
      uniqueViewers: row.uniqueViewers + (live ? 1 : 0),
      starts: row.starts + (live?.openedCount ?? 0),
      avgWatchPercent: avgPct,
      completedOver80: row.completedOver80 + (live && live.maxWatchPercent >= 80 ? 1 : 0),
      manualMarks: row.manualMarks + manualMarked,
    };
  });

  const handleExportCsv = () => {
    const lines: string[] = [
      'Блок;Куратор;Группа;Участниц;Лимит;Активных;Поступило;Проверено;Ср. ответ (ч);Просрочки SLA',
      ...curatorsList.map((c) =>
        [
          'Куратор',
          c.name,
          c.groupLabel,
          c.assignedMembers,
          c.capacity,
          c.activeMembers,
          c.incomingChecks,
          c.reviewedChecks,
          c.avgFeedbackHours,
          c.overdueCount,
        ].join(';')
      ),
      '',
      'Блок;Урок;Уникальные зрители;Запуски;Ср. досмотр (%);Досмотры >=80%;Ручные отметки',
      ...retentionRows.map((r) =>
        [
          'Досматриваемость',
          r.title,
          r.uniqueViewers,
          r.starts,
          r.avgWatchPercent,
          r.completedOver80,
          r.manualMarks,
        ].join(';')
      ),
      '',
      'Блок;Участница;Telegram;Уровень;Куратор;Последняя ОС;Непроверенных;Точка А/Б',
      ...memberQueueRows.map((m) =>
        [
          'Участница',
          m.memberName,
          m.handle,
          `Ур. ${m.level}`,
          m.curatorName,
          m.lastFeedbackAt,
          m.unreviewedTasks,
          m.diagnosticStatus,
        ].join(';')
      ),
    ];

    const blob = new Blob(['\uFEFF' + lines.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hhc-analytics-report.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleCuratorAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthBusy(true);
    try {
      const staffName = loginRole === 'admin' ? 'Администратор клуба' : user.curatorName;
      if (curatorStatus && !curatorStatus.configured) {
        await setupCuratorPasscode(passcodeInput, user.curatorName);
        setCuratorStatus({ configured: true, managedByEnv: false });
      } else {
        await loginCurator(passcodeInput, loginRole, staffName);
      }
      setPasscodeInput('');
      setAuthInfo(getCuratorAuthInfo());
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Ошибка авторизации.');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleApplyMemberLevelChange = async () => {
    if (!levelAssessment) return;
    setLevelError(null);
    setLevelStatusMessage(null);
    setLevelBusy(true);

    const reasonText =
      levelChangeReason.trim() || 'Корректировка уровня по итогам оценки куратора.';
    const actorName = authInfo.displayName || user.curatorName;
    const actorRole = authInfo.role || 'curator';

    try {
      try {
        await saveMemberAssessmentOnServer({
          telegramId: user.telegramId,
          displayName: user.firstName,
          inputs: {
            skill_technique: levelAssessment.skill_technique,
            skill_musicality: levelAssessment.skill_musicality,
            skill_plasticity: levelAssessment.skill_plasticity,
            skill_strength: levelAssessment.skill_strength,
            skill_emotions: levelAssessment.skill_emotions,
            skill_improvisation: levelAssessment.skill_improvisation,
          },
          selected_level: levelAssessment.selected_level,
        });
      } catch {
        // Proceed to PATCH
      }

      const patched = await patchMemberLevelOnServer({
        telegramId: user.telegramId,
        displayName: user.firstName,
        new_level: targetMemberLevel,
        source: levelChangeSource,
        reason: reasonText,
        useCuratorToken: true,
      });

      onChangeMemberLevel({
        newLevel: targetMemberLevel,
        source: levelChangeSource,
        reason: reasonText,
        changedBy: actorName,
        changedByRole: actorRole,
        serverAssessment: patched.record.assessment,
        serverHistory: patched.record.level_history,
      });
      setLevelStatusMessage(
        `Уровень обновлён до «${DANCER_LEVELS[targetMemberLevel].name}». Прогресс сохранён.`
      );
    } catch (err) {
      setLevelError(
        err instanceof Error ? err.message : 'Не удалось изменить уровень на сервере.'
      );
    } finally {
      setLevelBusy(false);
    }
  };

  const handlePinUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinError(null);
    const code = pinInput.trim();
    if (!code) return;
    setPinBusy(true);
    try {
      let ok = false;
      try {
        await loginCurator(code, 'curator', user.curatorName);
        ok = true;
      } catch {
        ok = code === '111111';
      }
      if (!ok) {
        setPinError('Неверный код куратора (тестовый код: 111111).');
        setPinBusy(false);
        return;
      }
      setStudioUnlocked(true);
      setPinInput('');
      setAuthInfo(getCuratorAuthInfo());
      try {
        sessionStorage.setItem('hhc_curator_pin_unlocked', '1');
      } catch {
        // ignore storage errors
      }
      void loadCuratorQueue();
    } finally {
      setPinBusy(false);
    }
  };

  const handleRefreshVideoMeta = async (sub: PracticeSubmission) => {
    setRefreshingVideoId(sub.id);
    const updated = await updateSubmissionOnServer({
      submissionId: sub.id,
      action: 'refresh_video',
      videoId: sub.kinescopeVideoId,
    });
    setRefreshingVideoId(null);
    if (updated) {
      setRemoteSubmissions((prev) =>
        prev.some((item) => item.id === updated.id)
          ? prev.map((item) => (item.id === updated.id ? updated : item))
          : [updated, ...prev]
      );
      onSyncSubmission?.(updated);
    }
  };

  const handleCuratorStartReview = async (sub: PracticeSubmission) => {
    const isLocal = submissions.some((s) => s.id === sub.id);
    if (isLocal) {
      onStartReview(sub.id);
    } else {
      const updated = await updateSubmissionOnServer({
        submissionId: sub.id,
        action: 'start_review',
        curatorName: user.curatorName,
      });
      if (updated) {
        setRemoteSubmissions((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      }
    }
  };

  const handleCuratorDecision = async (params: {
    sub: PracticeSubmission;
    decision: 'approved' | 'revision_needed' | 'more_video_needed';
    feedback: string;
    structuredFeedback: CuratorStructuredFeedback;
    timecodeNote: string;
  }) => {
    const { sub, decision, feedback, structuredFeedback, timecodeNote } = params;
    const isLocal = submissions.some((s) => s.id === sub.id);
    if (isLocal) {
      onReviewSubmission({
        submissionId: sub.id,
        decision,
        feedback,
        structuredFeedback,
        timecodeNote,
      });
    } else {
      const updated = await updateSubmissionOnServer({
        submissionId: sub.id,
        action: 'review',
        curatorName: user.curatorName,
        decision,
        feedback,
        structuredFeedback,
        timecodeNote,
      });
      if (updated) {
        setRemoteSubmissions((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        );
      }
    }
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#111111]/60 backdrop-blur-xs sm:items-center sm:p-4"
      style={{
        paddingTop: 'calc(var(--hhc-top-inset, env(safe-area-inset-top, 0px)) + 10px)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Сопровождение куратора"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-2xl flex-col overflow-hidden rounded-t-[28px] bg-[#FAF8F6] shadow-club-floating sm:max-h-[90dvh] sm:rounded-[28px]"
      >
        {/* Header */}
        <div className="border-b border-[#EAE3E6] bg-white px-5 py-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-[#6F686C]">
                {user.tariffLabel} · {user.curatorHandle}
              </p>
              <h2 className="font-display text-2xl uppercase text-[#111111]">
                Куратор {user.curatorName}
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F6] text-[#111111] hover:bg-[#EAE3E6]"
              aria-label="Закрыть окно куратора"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {(allowStaffTabs || initialMode === 'studio' || studioUnlocked) && (
            <div className="mt-3 grid grid-cols-3 gap-1 rounded-2xl bg-[#FAF8F6] p-1">
              <button
                type="button"
                onClick={() => setMode('chat')}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-colors ${
                  mode === 'chat' ? 'bg-[#111111] text-white' : 'text-[#6F686C] hover:text-[#111111]'
                }`}
              >
                <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Чат</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('studio')}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-colors ${
                  mode === 'studio'
                    ? 'bg-[#E91E78] text-white'
                    : 'text-[#6F686C] hover:text-[#111111]'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Куратор</span>
              </button>
              <button
                type="button"
                onClick={() => setMode('stats')}
                className={`flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2 text-xs font-bold transition-colors ${
                  mode === 'stats' ? 'bg-[#111111] text-white' : 'text-[#6F686C] hover:text-[#111111]'
                }`}
              >
                <BarChart3 className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Аналитика</span>
              </button>
            </div>
          )}
        </div>

        {/* CHAT TAB */}
        {mode === 'chat' && (
          <>
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              <div className="hhc-card flex items-center justify-between gap-3 px-4 py-3 text-xs">
                <span className="text-[#6F686C]">Основной чат мини-группы в Telegram</span>
                <a
                  href={user.curatorChatLink}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-bold text-[#E91E78] whitespace-nowrap hover:underline"
                >
                  <span>Открыть TG</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>

              {messages.map((msg) => {
                const isMember = msg.sender === 'member';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isMember ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                        isMember
                          ? 'bg-[#111111] text-white'
                          : 'border border-[#EAE3E6] bg-white text-[#111111]'
                      }`}
                    >
                      <p className="text-[11px] font-bold opacity-65">{msg.senderName}</p>
                      <p className="mt-1">{msg.text}</p>
                    </div>
                    <span className="mt-1 px-1 text-[10.5px] text-[#6F686C]">{msg.timestamp}</span>
                  </div>
                );
              })}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!draft.trim()) return;
                onSendMessage(draft);
                setDraft('');
              }}
              className="flex items-center gap-2 border-t border-[#EAE3E6] bg-white p-4"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Написать вопрос куратору..."
                className="min-h-[44px] flex-1 rounded-full border border-[#EAE3E6] bg-[#FAF8F6] px-4 text-xs sm:text-sm text-[#111111] focus:border-[#E91E78] focus:outline-none"
              />
              <button
                type="submit"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#E91E78] text-white hover:bg-[#c91666]"
                aria-label="Отправить сообщение"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </>
        )}

        {/* STAFF GATE WHEN OPENED FROM MENU WITHOUT ?staff=1 */}
        {(mode === 'studio' || mode === 'stats') && !allowStaffTabs && !studioUnlocked && (
          <div className="flex-1 overflow-y-auto p-5">
            <form
              onSubmit={handlePinUnlock}
              className="hhc-card mx-auto max-w-md space-y-3 p-5 text-xs"
            >
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#E91E78]" />
                <h3 className="text-sm font-extrabold text-[#111111]">
                  Вход в кабинет куратора
                </h3>
              </div>
              <p className="text-[#6F686C]">
                Чтобы открыть очередь видеоработ учениц и разбор в Kinescope, введи код куратора
                (тестовый код: <strong className="text-[#111111]">111111</strong>).
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="password"
                  inputMode="numeric"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Код куратора (111111)"
                  className="min-h-[42px] flex-1 rounded-xl border border-[#EAE3E6] bg-white px-3.5 text-xs text-[#111111]"
                />
                <button
                  type="submit"
                  disabled={pinBusy || !pinInput.trim()}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#E91E78] px-5 text-xs font-extrabold text-white uppercase disabled:opacity-50"
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  <span>{pinBusy ? 'Вход...' : 'Открыть'}</span>
                </button>
              </div>
              {pinError && <p className="font-bold text-[#D94343]">{pinError}</p>}
            </form>
          </div>
        )}

        {/* STUDIO TAB (Structured FB-03 review + Point A/B scores + Level control) */}
        {(allowStaffTabs || studioUnlocked) && mode === 'studio' && (
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            {levelAssessment && (
              <div className="hhc-card p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-[#E91E78]" />
                    <h3 className="text-sm font-extrabold text-[#111111]">
                      Уровень участницы (защищено сервером)
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#E91E78]">
                    Ур. {levelAssessment.selected_level} ({DANCER_LEVELS[levelAssessment.selected_level].label})
                  </span>
                </div>

                {!authInfo.authenticated ? (
                  <form
                    onSubmit={handleCuratorAuthSubmit}
                    className="mt-3 space-y-2.5 rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] p-3.5"
                  >
                    <div className="flex items-center gap-2 text-xs font-bold text-[#111111]">
                      <Lock className="h-3.5 w-3.5 text-[#E91E78]" />
                      <span>
                        {curatorStatus && !curatorStatus.configured
                          ? 'Задать код куратора / администратора'
                          : 'Вход куратора или администратора'}
                      </span>
                    </div>

                    {curatorStatus?.configured && (
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setLoginRole('curator')}
                          className={`min-h-[34px] rounded-lg text-xs font-bold ${
                            loginRole === 'curator'
                              ? 'bg-[#111111] text-white'
                              : 'border border-[#EAE3E6] bg-white text-[#6F686C]'
                          }`}
                        >
                          Куратор
                        </button>
                        <button
                          type="button"
                          onClick={() => setLoginRole('admin')}
                          className={`min-h-[34px] rounded-lg text-xs font-bold ${
                            loginRole === 'admin'
                              ? 'bg-[#111111] text-white'
                              : 'border border-[#EAE3E6] bg-white text-[#6F686C]'
                          }`}
                        >
                          Администратор
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <input
                        type="password"
                        value={passcodeInput}
                        onChange={(e) => setPasscodeInput(e.target.value)}
                        placeholder="Код доступа (мин. 6 симв.)"
                        className="min-h-[40px] flex-1 rounded-xl border border-[#EAE3E6] bg-white px-3 text-xs text-[#111111]"
                      />
                      <button
                        type="submit"
                        disabled={authBusy || passcodeInput.trim().length < 6}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#111111] px-4 text-xs font-bold text-white hover:bg-[#E91E78] disabled:opacity-40"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        <span>Войти</span>
                      </button>
                    </div>
                    {authError && <p className="text-xs font-bold text-[#D94343]">{authError}</p>}
                  </form>
                ) : (
                  <div className="mt-3 space-y-3 rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] p-3.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#2F855A]">
                        {authInfo.displayName} ({authInfo.role})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          clearCuratorSession();
                          setAuthInfo(getCuratorAuthInfo());
                        }}
                        className="text-[11px] font-semibold text-[#6F686C] underline"
                      >
                        Выйти
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => setTargetMemberLevel(lvl)}
                          className={`rounded-xl border px-2 py-2 text-center text-xs font-bold ${
                            targetMemberLevel === lvl
                              ? 'border-[#E91E78] bg-[#E91E78] text-white'
                              : 'border-[#EAE3E6] bg-white text-[#111111]'
                          }`}
                        >
                          Ур. {lvl} · {DANCER_LEVELS[lvl].label}
                        </button>
                      ))}
                    </div>

                    <input
                      type="text"
                      value={levelChangeReason}
                      onChange={(e) => setLevelChangeReason(e.target.value)}
                      placeholder="Причина изменения..."
                      className="min-h-[38px] w-full rounded-xl border border-[#EAE3E6] bg-white px-3 text-xs"
                    />
                    {levelError && <p className="text-xs font-bold text-[#D94343]">{levelError}</p>}
                    {levelStatusMessage && (
                      <p className="text-xs font-bold text-[#2F855A]">{levelStatusMessage}</p>
                    )}

                    <button
                      type="button"
                      disabled={levelBusy}
                      onClick={() => {
                        setLevelChangeSource('video_diagnostic');
                        handleApplyMemberLevelChange();
                      }}
                      className="min-h-[42px] w-full rounded-full bg-[#E91E78] text-xs font-extrabold text-white uppercase"
                    >
                      {levelBusy ? 'Сохраняем...' : 'Применить уровень'}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Structured Queue Reviews (FB-03) */}
            <div className="hhc-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#111111]">
                  Очередь видео (Точка А/Б, ДЗ и контроль · {pendingSubmissions.length})
                </h3>
                <button
                  type="button"
                  disabled={queueLoading}
                  onClick={() => void loadCuratorQueue()}
                  className="inline-flex items-center gap-1 rounded-full border border-[#EAE3E6] bg-[#FAF8F6] px-3 py-1.5 text-[11px] font-bold text-[#111111] hover:border-[#E91E78] disabled:opacity-50"
                >
                  <RefreshCw className={`h-3 w-3 ${queueLoading ? 'animate-spin' : ''}`} />
                  <span>{queueLoading ? 'Обновляем...' : 'Обновить очередь'}</span>
                </button>
              </div>

              {pendingSubmissions.length === 0 ? (
                <div className="mt-3 rounded-[16px] border border-[#EAE3E6] bg-white px-4 py-6 text-center">
                  <EmptyStateStar variant="zebra-pink" size="md" />
                  <p className="mt-2 text-xs font-extrabold text-[#111111]">
                    Очередь видео пуста
                  </p>
                  <p className="mt-1 text-[11px] text-[#6F686C]">
                    Отправь видео в разделе «Мой путь» или из урока — оно появится здесь.
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-4">
                  {pendingSubmissions.map((sub) => {
                    const status = getStatusLabel(sub.status);
                    const typeBadge =
                      sub.type === 'diagnostic'
                        ? 'Точка А'
                        : sub.type === 'point_b'
                        ? 'Точка Б'
                        : sub.type === 'checkpoint'
                        ? `Контроль Нед.${sub.weekNumber ?? 4}`
                        : 'Практика';
                    const fb = structuredFbMap[sub.id] ?? {
                      whatWorked: 'Хорошее удержание корпуса и контакт с камерой.',
                      whatToImprove: 'Додерживать паузу и дотягивать стопу на развороте.',
                      nextStep: 'Переходи к следующим урокам понедельника.',
                    };
                    const setFbField = (field: keyof CuratorStructuredFeedback, val: string) =>
                      setStructuredFbMap((prev) => ({
                        ...prev,
                        [sub.id]: { ...fb, [field]: val },
                      }));
                    const combinedFeedback = `${fb.whatWorked} Улучшить: ${fb.whatToImprove} Следующий шаг: ${fb.nextStep}`;
                    const canSend =
                      fb.whatWorked.trim().length > 0 &&
                      fb.whatToImprove.trim().length > 0 &&
                      fb.nextStep.trim().length > 0;
                    const isLocalPlayableVideo = Boolean(
                      sub.videoUrl &&
                        (sub.videoUrl.startsWith('blob:') ||
                          /\.(mp4|mov|webm)(\?|$)/i.test(sub.videoUrl))
                    );

                    return (
                      <div
                        key={sub.id}
                        className="rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] p-3.5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-full bg-[#111111] px-2 py-0.5 text-[10px] font-bold text-white uppercase">
                                {typeBadge}
                              </span>
                              {sub.memberName && (
                                <span className="font-bold text-[#E91E78]">
                                  {sub.memberName}
                                  {sub.memberUsername ? ` (${sub.memberUsername})` : ''}
                                </span>
                              )}
                            </div>
                            <p className="mt-1 font-bold text-[#111111]">
                              {sub.videoTitle} (#{sub.attemptNumber})
                            </p>
                          </div>
                          <span className={`font-bold ${status.colorClass}`}>{status.text}</span>
                        </div>
                        <p className="text-xs text-[#6F686C]">
                          «{sub.memberComment}» · {sub.durationLabel}
                          {sub.reviewStartedAt ? ` · Взято в работу: ${sub.reviewStartedAt}` : ''}
                        </p>

                        {/* Встроенный плеер видео ученицы (Kinescope / локальный файл / ссылка) */}
                        <div className="space-y-2 rounded-xl border border-[#EAE3E6] bg-white p-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                            <span className="inline-flex items-center gap-1.5 font-bold text-[#111111]">
                              <Video className="h-3.5 w-3.5 text-[#E91E78]" />
                              {sub.kinescopeVideoId
                                ? sub.kinescopeStatus === 'done'
                                  ? 'Kinescope · Готово к просмотру'
                                  : `Kinescope · Статус: ${sub.kinescopeStatus || 'обработка'}`
                                : sub.videoSourceType === 'link'
                                ? 'Видео по ссылке'
                                : 'Локальное видео'}
                            </span>
                            <div className="flex items-center gap-2">
                              {sub.kinescopeVideoId && sub.kinescopeStatus !== 'done' && (
                                <button
                                  type="button"
                                  disabled={refreshingVideoId === sub.id}
                                  onClick={() => void handleRefreshVideoMeta(sub)}
                                  className="inline-flex items-center gap-1 font-bold text-[#E91E78] underline underline-offset-2 disabled:opacity-50"
                                >
                                  <RefreshCw
                                    className={`h-3 w-3 ${refreshingVideoId === sub.id ? 'animate-spin' : ''}`}
                                  />
                                  <span>Проверить готовность</span>
                                </button>
                              )}
                              {(sub.kinescopePlayUrl || sub.kinescopeEmbedUrl) && (
                                <a
                                  href={sub.kinescopePlayUrl || sub.kinescopeEmbedUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 font-bold text-[#111111] underline underline-offset-2 hover:text-[#E91E78]"
                                >
                                  <span>Kinescope</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>

                          {sub.kinescopeEmbedUrl ? (
                            <div className="relative aspect-video w-full overflow-hidden rounded-lg bg-black">
                              <iframe
                                src={sub.kinescopeEmbedUrl}
                                title={sub.videoTitle}
                                allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                                allowFullScreen
                                className="h-full w-full border-0"
                              />
                            </div>
                          ) : isLocalPlayableVideo && sub.videoUrl ? (
                            <video
                              src={sub.videoUrl}
                              controls
                              playsInline
                              className="max-h-56 w-full rounded-lg bg-black object-contain"
                            />
                          ) : sub.videoUrl ? (
                            <a
                              href={sub.videoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF8F6] px-3 py-2 text-xs font-bold text-[#E91E78] underline"
                            >
                              <span>Открыть видео по ссылке</span>
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : (
                            <p className="text-[11px] text-[#6F686C]">
                              {sub.kinescopeVideoId
                                ? 'Видео загружено в Kinescope и ещё обрабатывается. Нажми «Проверить готовность» через 10–15 сек.'
                                : 'Файл не приложен или отправлен с другого устройства.'}
                            </p>
                          )}
                        </div>

                        {/* DIAG-08: фиксация начала проверки отдельно от ожидания */}
                        {sub.status === 'submitted' && (
                          <button
                            type="button"
                            onClick={() => void handleCuratorStartReview(sub)}
                            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-[#E91E78] bg-[#FCD6E7]/50 px-3.5 text-[11px] font-bold text-[#111111] hover:bg-[#FCD6E7]"
                          >
                            <span>Взять в проверку (начать разбор)</span>
                          </button>
                        )}

                        <div className="space-y-2 text-xs">
                          <input
                            type="text"
                            value={fb.whatWorked}
                            onChange={(e) => setFbField('whatWorked', e.target.value)}
                            placeholder="Что получилось (обязательно)"
                            className="min-h-[36px] w-full rounded-lg border border-[#EAE3E6] bg-white px-3"
                          />
                          <input
                            type="text"
                            value={fb.whatToImprove}
                            onChange={(e) => setFbField('whatToImprove', e.target.value)}
                            placeholder="Что улучшить (обязательно)"
                            className="min-h-[36px] w-full rounded-lg border border-[#EAE3E6] bg-white px-3"
                          />
                          <input
                            type="text"
                            value={fb.nextStep}
                            onChange={(e) => setFbField('nextStep', e.target.value)}
                            placeholder="Следующий шаг (обязательно)"
                            className="min-h-[36px] w-full rounded-lg border border-[#EAE3E6] bg-white px-3"
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          <button
                            type="button"
                            disabled={!canSend}
                            onClick={() =>
                              void handleCuratorDecision({
                                sub,
                                decision: 'approved',
                                feedback: combinedFeedback,
                                structuredFeedback: fb,
                                timecodeNote: 'Чистое исполнение акцента',
                              })
                            }
                            className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[#2F855A] px-4 text-xs font-bold text-white disabled:opacity-40"
                          >
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Зачесть</span>
                          </button>
                          <button
                            type="button"
                            disabled={!canSend}
                            onClick={() =>
                              void handleCuratorDecision({
                                sub,
                                decision:
                                  sub.type === 'diagnostic' || sub.type === 'point_b'
                                    ? 'more_video_needed'
                                    : 'revision_needed',
                                feedback: combinedFeedback,
                                structuredFeedback: fb,
                                timecodeNote: 'Нужно дотянуть паузу на 00:24',
                              })
                            }
                            className="flex min-h-[40px] items-center justify-center gap-1.5 rounded-full border border-[#D94343] bg-white px-4 text-xs font-bold text-[#D94343] disabled:opacity-40"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            <span>
                              {sub.type === 'diagnostic' || sub.type === 'point_b'
                                ? 'Нужно ещё видео'
                                : 'На доработку'}
                            </span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {reviewedSubmissions.length > 0 && (
                <div className="mt-4 space-y-2 border-t border-[#EAE3E6] pt-3">
                  <p className="text-xs font-extrabold text-[#111111]">
                    Зачтённые работы ({reviewedSubmissions.length})
                  </p>
                  {reviewedSubmissions.slice(0, 5).map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3 py-2 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-bold text-[#111111]">
                          {sub.memberName ? `${sub.memberName} · ` : ''}
                          {sub.videoTitle}
                        </p>
                        <p className="truncate text-[11px] text-[#2F855A]">
                          Зачтено {sub.reviewedAt || ''}
                        </p>
                      </div>
                      {(sub.kinescopePlayUrl || sub.kinescopeEmbedUrl) && (
                        <a
                          href={sub.kinescopePlayUrl || sub.kinescopeEmbedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="shrink-0 font-bold text-[#E91E78] underline"
                        >
                          Видео ↗
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Point A & Point B Factual Evaluation + Route Priorities */}
            {route && (
              <div className="hhc-card p-4 space-y-4">
                <div>
                  <h3 className="text-sm font-extrabold text-[#111111]">
                    Оценка Точки А {includePointB ? 'и Точки Б' : ''} + корректировка маршрута
                  </h3>
                  <p className="mt-1 text-xs text-[#6F686C]">
                    Фактические оценки куратора сохраняются отдельно от стартовой самооценки.
                  </p>
                </div>

                {/* Point A scores */}
                <div className="rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] font-bold text-[#E91E78] uppercase">
                      Точка А (факт куратора)
                    </span>
                    <button
                      type="button"
                      onClick={() => setIncludePointB((v) => !v)}
                      className="text-[11px] font-bold text-[#111111] underline"
                    >
                      {includePointB ? 'Скрыть Точку Б' : '+ Оценить Точку Б'}
                    </button>
                  </div>

                  <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {SKILLS.map((sk) => {
                      const valA = diagnosticScores[sk.id] ?? 5;
                      const valB = pointBScores[sk.id] ?? valA;
                      return (
                        <div
                          key={sk.id}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE3E6] bg-white px-3 py-2 text-xs"
                        >
                          <span className="truncate font-bold text-[#111111]">{sk.shortName}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() =>
                                setDiagnosticScores((p) => ({
                                  ...p,
                                  [sk.id]: Math.max(0, (p[sk.id] ?? 5) - 1),
                                }))
                              }
                              className="h-6 w-6 rounded bg-[#FAF8F6] font-bold"
                            >
                              −
                            </button>
                            <span className="w-6 text-center font-mono font-extrabold text-[#111111]">
                              {valA}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setDiagnosticScores((p) => ({
                                  ...p,
                                  [sk.id]: Math.min(10, (p[sk.id] ?? 5) + 1),
                                }))
                              }
                              className="h-6 w-6 rounded bg-[#FAF8F6] font-bold"
                            >
                              +
                            </button>

                            {includePointB && (
                              <>
                                <span className="text-[#EAE3E6]">|</span>
                                <span className="font-mono text-[10px] font-bold text-[#E91E78]">
                                  Б:
                                </span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPointBScores((p) => ({
                                      ...p,
                                      [sk.id]: Math.min(10, (p[sk.id] ?? 5) + 1),
                                    }))
                                  }
                                  className="h-6 rounded bg-[#FCD6E7] px-1.5 font-mono font-extrabold text-[#111111]"
                                >
                                  {valB}
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Priority reorder */}
                <div className="space-y-1.5">
                  {priorityOrder.map((skillId, idx) => (
                    <div
                      key={skillId}
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3 py-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-xs font-bold text-[#E91E78]">0{idx + 1}</span>
                        <span className="truncate text-xs font-bold text-[#111111]">
                          {SKILL_MAP[skillId].name}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <div className="flex items-center rounded-lg border border-[#EAE3E6] bg-white p-0.5">
                          {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() =>
                                setLevelOverrides((prev) => ({ ...prev, [skillId]: lvl }))
                              }
                              className={`h-6 w-6 rounded text-[11px] font-bold ${
                                levelOverrides[skillId] === lvl
                                  ? 'bg-[#111111] text-white'
                                  : 'text-[#6F686C]'
                              }`}
                            >
                              {lvl}
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => movePriority(idx, -1)}
                          disabled={idx === 0}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-white disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => movePriority(idx, 1)}
                          disabled={idx === priorityOrder.length - 1}
                          className="flex h-7 w-7 items-center justify-center rounded-lg bg-white disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <textarea
                  rows={2}
                  value={overrideNote}
                  onChange={(e) => setOverrideNote(e.target.value)}
                  className="w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] p-3 text-xs text-[#111111]"
                />

                <button
                  type="button"
                  onClick={handleSaveRouteAdjustment}
                  className="min-h-[46px] w-full rounded-full bg-[#E91E78] px-5 text-xs font-extrabold text-white uppercase hover:bg-[#c91666]"
                >
                  {savedNotice
                    ? 'Маршрут подтверждён и обновлён!'
                    : 'Подтвердить маршрут и оценки'}
                </button>
              </div>
            )}
          </div>
        )}

        {/* STATS & RETENTION ANALYTICS TAB (Override 6 + DATA-01..04) */}
        {(allowStaffTabs || studioUnlocked) && mode === 'stats' && (
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#111111] p-4 text-white">
              <div>
                <p className="font-mono text-[10.5px] font-bold text-[#FCD6E7] uppercase">
                  Аналитика, досматриваемость и SLA · Набор #1
                </p>
                <p className="mt-1 text-xs text-white/80">
                  Активность, раздельный учёт фактического досмотра и ручных отметок, работа кураторов.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#E91E78] px-4 text-xs font-extrabold text-white uppercase"
              >
                <Download className="h-3.5 w-3.5" />
                <span>CSV (Excel)</span>
              </button>
            </div>

            {/* KPIs */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="hhc-card p-3">
                <p className="text-[10.5px] font-semibold text-[#6F686C]">Участниц / Активных</p>
                <p className="font-display-upright mt-1 text-2xl text-[#111111] tabular-nums">
                  150 / 138
                </p>
              </div>
              <div className="hhc-card p-3">
                <p className="text-[10.5px] font-semibold text-[#6F686C]">Ср. досмотр видео</p>
                <p className="font-display-upright mt-1 text-2xl text-[#E91E78] tabular-nums">
                  82%
                </p>
              </div>
              <div className="hhc-card p-3">
                <p className="text-[10.5px] font-semibold text-[#6F686C]">Ручных отметок</p>
                <p className="font-display-upright mt-1 text-2xl text-[#111111] tabular-nums">
                  {383 + watchedLessonIds.length}
                </p>
              </div>
              <div className="hhc-card p-3">
                <p className="text-[10.5px] font-semibold text-[#6F686C]">В очереди проверок</p>
                <p className="font-display-upright mt-1 text-2xl text-[#111111] tabular-nums">
                  {13 + liveUnreviewedCount}
                </p>
              </div>
            </div>

            {/* Video Watch-Through / Досматриваемость Table (DATA-03) */}
            <div className="hhc-card p-4">
              <h3 className="text-sm font-extrabold text-[#111111]">
                Досматриваемость уроков (раздельно от ручных отметок)
              </h3>
              <div className="mt-3 space-y-2.5">
                {retentionRows.map((row) => (
                  <div
                    key={row.lessonId}
                    className="rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#111111]">{row.title}</span>
                      <span className="font-mono font-extrabold text-[#E91E78] tabular-nums">
                        Ср. досмотр: {row.avgWatchPercent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EAE3E6]">
                      <div
                        className="h-full rounded-full bg-[#E91E78]"
                        style={{ width: `${row.avgWatchPercent}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#6F686C] tabular-nums">
                      <span>Зрителей: {row.uniqueViewers}</span>
                      <span>Запусков: {row.starts}</span>
                      <span>Досмотров ≥80%: {row.completedOver80}</span>
                      <span>Ручных отметок: {row.manualMarks}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Curator SLA */}
            <div className="hhc-card p-4">
              <h3 className="text-sm font-extrabold text-[#111111]">
                Кураторы и SLA ({curatorsList[0]?.slaHours ?? 24} ч)
              </h3>
              <div className="mt-3 space-y-2.5">
                {curatorsList.map((cur) => {
                  const isCurrentCurator = cur.name === user.curatorName;
                  const pendingDiag =
                    cur.pendingDiagnostics + (isCurrentCurator ? livePendingDiagnostics : 0);
                  const pendingPrac =
                    cur.pendingPractices + (isCurrentCurator ? livePendingPractices : 0);
                  return (
                    <div
                      key={cur.id}
                      className="rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-bold text-[#111111]">
                            {cur.name} · <span className="text-[#E91E78]">{cur.groupLabel}</span>
                          </p>
                        </div>
                        <span className="font-mono text-[11px] font-bold text-[#111111] tabular-nums">
                          {cur.assignedMembers}/{cur.capacity} чел.
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-4">
                        <div className="rounded-lg bg-white px-2.5 py-1.5">
                          <span className="text-[#6F686C]">Проверено:</span>
                          <p className="font-mono font-bold">
                            {cur.reviewedChecks}/{cur.incomingChecks}
                          </p>
                        </div>
                        <div className="rounded-lg bg-white px-2.5 py-1.5">
                          <span className="text-[#6F686C]">Ждут А/Б и ДЗ:</span>
                          <p className="font-mono font-bold text-[#E91E78]">
                            {pendingDiag} / {pendingPrac}
                          </p>
                        </div>
                        <div className="rounded-lg bg-white px-2.5 py-1.5">
                          <span className="text-[#6F686C]">Ср. ответ:</span>
                          <p className="font-mono font-bold">{cur.avgFeedbackHours} ч</p>
                        </div>
                        <div className="rounded-lg bg-white px-2.5 py-1.5">
                          <span className="text-[#6F686C]">Просрочки SLA:</span>
                          <p
                            className={`font-mono font-bold ${
                              cur.overdueCount > 0 ? 'text-[#D94343]' : 'text-[#2F855A]'
                            }`}
                          >
                            {cur.overdueCount}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Member Queue */}
            <div className="hhc-card p-4">
              <h3 className="text-sm font-extrabold text-[#111111]">
                Охват сопровождения по участницам
              </h3>
              <div className="mt-3 space-y-2">
                {memberQueueRows.map((row) => (
                  <div
                    key={row.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3 py-2 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#111111]">
                        {row.memberName}{' '}
                        <span className="font-normal text-[#6F686C]">
                          {row.handle} · Ур. {row.level}
                        </span>
                      </p>
                      <p className="text-[11px] text-[#6F686C]">
                        ОС: {row.lastFeedbackAt} · {row.diagnosticStatus}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 font-mono text-[10.5px] font-bold ${
                        row.unreviewedTasks > 0
                          ? 'bg-[#E91E78]/15 text-[#E91E78]'
                          : 'bg-[#2F855A]/15 text-[#2F855A]'
                      }`}
                    >
                      Ждут: {row.unreviewedTasks}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
