import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Compass,
  Crown,
  History,
  LogOut,
  MessageCircle,
  RefreshCw,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { patchMemberLevelOnServer } from '../api/levelApi';
import { SparkleGlint } from '../components/EditorialAccents';
import { getStatusLabel } from '../components/LessonDetailModal';
import { SkillRadar } from '../components/SkillRadar';
import { UserAvatar } from '../components/UserAvatar';
import {
  DANCE_STATUS_OPTIONS,
  DIRECTIONS,
  LESSON_MAP,
  SKILLS,
} from '../data/lessons';
import { DANCER_LEVELS } from '../engine/levelEngine';
import {
  DancerLevelAssessment,
  DifficultyLevel,
  LevelChangeHistoryEntry,
  LevelChangeSource,
  MemberState,
  SubscriptionStatus,
} from '../types/club';

interface ProgressProfileScreenProps {
  state: MemberState;
  onOpenLesson: (lessonId: string) => void;
  onOpenCurator: (mode?: 'chat' | 'studio' | 'stats') => void;
  onSetSubscriptionStatus: (status: SubscriptionStatus) => void;
  onChangeMemberLevel: (params: {
    newLevel: DifficultyLevel;
    source: LevelChangeSource;
    reason: string;
    changedBy: string;
    changedByRole: 'member' | 'curator' | 'admin';
    serverAssessment?: DancerLevelAssessment;
    serverHistory?: LevelChangeHistoryEntry[];
  }) => void;
  onFinishCycle: () => void;
  onStartOnboarding?: () => void;
  onResetOnboardingPreview?: () => void;
  onLogout: () => void;
}

const SOURCE_LABELS: Record<LevelChangeSource, string> = {
  onboarding_override: 'Выбор при онбординге',
  video_diagnostic: 'После видео-диагностики',
  curator_recommendation: 'Рекомендация куратора',
  cycle_completed: 'Завершение 12-недельного цикла',
  admin_manual: 'Ручная корректировка администратора',
};

function formatIsoRu(iso: string): string {
  try {
    return new Date(iso).toLocaleString('ru-RU', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export const ProgressProfileScreen: React.FC<ProgressProfileScreenProps> = ({
  state,
  onOpenLesson,
  onOpenCurator,
  onSetSubscriptionStatus,
  onChangeMemberLevel,
  onFinishCycle,
  onStartOnboarding,
  onResetOnboardingPreview,
  onLogout,
}) => {
  const [confirmCycleModal, setConfirmCycleModal] = useState(false);
  const [showCycleLevelPicker, setShowCycleLevelPicker] = useState(false);
  const [cycleLevelBusy, setCycleLevelBusy] = useState(false);

  const {
    user,
    onboarding,
    route,
    confirmedScores,
    levelHistory,
    watchedLessonIds,
    lessonWatchMetrics,
    submissions,
    completedCycles,
  } = state;
  if (!user) return null;

  const watchMetricValues = Object.values(lessonWatchMetrics);
  const avgWatchPercent =
    watchMetricValues.length > 0
      ? Math.round(
          watchMetricValues.reduce((s, m) => s + m.maxWatchPercent, 0) / watchMetricValues.length
        )
      : 0;
  const approvedSubmissions = submissions.filter((s) => s.status === 'approved');

  // Empty state before onboarding
  if (!onboarding || !route) {
    return (
      <div className="space-y-5 pb-8">
        <section className="rounded-[22px] border border-[#E2DADD] bg-white p-6 text-center">
          <div className="relative mx-auto h-24 w-24">
            <UserAvatar
              photoUrl={user.photoUrl}
              firstName={user.firstName}
              fallbackMode="image"
              className="h-24 w-24 ring-2 ring-[#E91E78]"
            />
          </div>
          <h1 className="font-display mt-3 text-[30px] leading-none uppercase text-[#111111]">
            {user.firstName} {user.lastName}
          </h1>
          <p className="mt-1 text-xs text-[#6F686C]">{user.username}</p>
          <span className="mt-2.5 inline-block rounded-full bg-[#FCD6E7] px-3.5 py-1 text-[11px] font-bold text-[#111111]">
            Участница клуба · {user.tariffLabel.split('·')[0].trim()}
          </span>
        </section>

        <section className="hhc-tape relative -rotate-[1deg] px-5 pt-4 pb-5">
          <SparkleGlint
            variant="pink"
            className="pointer-events-none absolute top-3 right-5 h-6 w-6"
          />
          <p className="text-[11px] font-extrabold tracking-[0.06em] text-[#111111]/75 uppercase">
            Твой прогресс и карта навыков
          </p>
          <h2 className="font-display mt-1 pb-0.5 text-[28px] leading-[0.94] uppercase text-[#111111]">
            НАСТРОЙ СВОЮ ПРОГРАММУ
          </h2>
          <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#111111]/85">
            После анкеты здесь появятся твой уровень, радар из 6 навыков и прогресс Точка А → Точка Б.
          </p>
          {onStartOnboarding && (
            <button
              type="button"
              onClick={onStartOnboarding}
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#111111] px-5 text-xs font-extrabold text-white uppercase transition-colors hover:bg-[#E91E78]"
            >
              Пройти анкету →
            </button>
          )}
        </section>
      </div>
    );
  }

  const assessment = onboarding.levelAssessment;

  const handlePostCycleLevelUpdate = async (newLevel: DifficultyLevel) => {
    setCycleLevelBusy(true);
    const reason = `Переход на уровень «${DANCER_LEVELS[newLevel].label}» по итогам 12-недельного цикла`;
    try {
      const patched = await patchMemberLevelOnServer({
        telegramId: user.telegramId,
        displayName: user.firstName,
        new_level: newLevel,
        source: 'cycle_completed',
        reason,
        useCuratorToken: false,
      });
      onChangeMemberLevel({
        newLevel,
        source: 'cycle_completed',
        reason,
        changedBy: user.firstName,
        changedByRole: 'member',
        serverAssessment: patched.record.assessment,
        serverHistory: patched.record.level_history,
      });
    } catch {
      onChangeMemberLevel({
        newLevel,
        source: 'cycle_completed',
        reason,
        changedBy: user.firstName,
        changedByRole: 'member',
      });
    } finally {
      setCycleLevelBusy(false);
      setShowCycleLevelPicker(false);
    }
  };

  const avgStart =
    SKILLS.reduce((acc, s) => acc + (onboarding.initialScores[s.id] ?? 0), 0) / SKILLS.length;
  const avgConfirmed =
    SKILLS.reduce((acc, s) => acc + (confirmedScores[s.id] ?? 0), 0) / SKILLS.length;
  const totalDelta = +(avgConfirmed - avgStart).toFixed(1);

  const achievements = [
    {
      id: 'first-move',
      label: 'FIRST MOVE',
      unlocked: watchedLessonIds.length >= 1 || Boolean(onboarding),
      tileClass: 'bg-[#F2EFF3] text-[#111111]',
      icon: Star,
      fillIcon: true,
    },
    {
      id: 'main-character',
      label: 'MAIN CHARACTER',
      unlocked: submissions.length >= 1,
      tileClass: 'bg-[#FCD6E7] text-[#E91E78]',
      icon: Crown,
      fillIcon: false,
    },
    {
      id: 'in-rhythm',
      label: 'В РИТМЕ',
      unlocked: route.currentWeek >= 2 || watchedLessonIds.length >= 2,
      tileClass: 'bg-[#DDF868] text-[#111111]',
      icon: Zap,
      fillIcon: false,
    },
  ];
  const unlockedAchievementsCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="space-y-5 pb-8">
      {/* 1. CLEAN PROFILE HERO (matches Reference #4) */}
      <section className="rounded-[22px] border border-[#E2DADD] bg-white p-5 text-center sm:p-6">
        <div className="relative mx-auto h-24 w-24">
          <UserAvatar
            photoUrl={user.photoUrl}
            firstName={user.firstName}
            fallbackMode="image"
            className="h-24 w-24 ring-2 ring-[#E91E78]"
          />
          <span className="absolute -right-1 -bottom-1 flex h-7 w-7 items-center justify-center rounded-full bg-[#E91E78] text-[10px] font-extrabold text-white ring-2 ring-white tabular-nums">
            У{assessment.selected_level}
          </span>
        </div>

        <h1 className="font-display mt-3 text-[30px] leading-none uppercase text-[#111111]">
          {user.firstName} {user.lastName}
        </h1>
        <div className="mt-2 flex justify-center">
          <span className="rounded-full bg-[#FCD6E7] px-3.5 py-1 text-[11px] font-bold text-[#111111]">
            Участница клуба · {user.tariffLabel.split('·')[0].trim()}
          </span>
        </div>
        <p className="mt-2 text-xs text-[#6F686C]">
          {user.username} · Куратор: {user.curatorName} · до {user.subscriptionValidUntil}
        </p>

        {/* 3-Column Horizontal Stat Strip */}
        <div className="mt-5 grid grid-cols-3 divide-x divide-[#EAE3E6] rounded-[16px] border border-[#EAE3E6] bg-[#FAF8F6] py-3">
          <div className="px-2">
            <p className="text-[22px] font-extrabold leading-none text-[#111111] tabular-nums">
              {watchedLessonIds.length}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[#6F686C]">уроков отм.</p>
          </div>
          <div className="px-2">
            <p className="text-[22px] font-extrabold leading-none text-[#E91E78] tabular-nums">
              {avgWatchPercent}%
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[#6F686C]">досмотр</p>
          </div>
          <div className="px-2">
            <p className="text-[22px] font-extrabold leading-none text-[#111111] tabular-nums">
              {approvedSubmissions.length}
            </p>
            <p className="mt-1 text-[11px] font-semibold text-[#6F686C]">зачтено</p>
          </div>
        </div>
      </section>

      {/* 1.5 ДОСТИЖЕНИЯ (3 цветные плитки, как в макете) */}
      <section>
        <div className="flex items-baseline justify-between px-0.5">
          <h2 className="font-display text-[22px] leading-none uppercase text-[#111111]">
            Достижения
          </h2>
          <span className="text-xs font-bold text-[#6F686C] tabular-nums">
            {unlockedAchievementsCount} из 3
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-3 gap-2.5">
          {achievements.map(({ id, label, unlocked, tileClass, icon: Icon, fillIcon }) => (
            <div
              key={id}
              className={`rounded-[18px] border border-[#E2DADD] bg-white px-2 py-3.5 text-center ${
                unlocked ? '' : 'opacity-45 grayscale'
              }`}
            >
              <span
                className={`mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] ${tileClass}`}
              >
                <Icon
                  className="h-5 w-5"
                  strokeWidth={1.9}
                  fill={fillIcon ? 'currentColor' : 'none'}
                />
              </span>
              <p className="mt-2.5 text-[10.5px] font-extrabold leading-tight tracking-[0.02em] text-[#111111] uppercase">
                {label}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 2. POINT A -> POINT B SKILL RADAR */}
      <section className="rounded-[20px] border border-[#E2DADD] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold text-[#E91E78] uppercase">
              Точка А → Текущий прогресс {route.pointBScores ? '→ Точка Б' : ''}
            </p>
            <h2 className="font-display mt-0.5 text-2xl uppercase text-[#111111]">
              КАРТА 6 НАВЫКОВ
            </h2>
          </div>
          <span className="rounded-full bg-[#2F855A]/15 px-3 py-1 text-xs font-extrabold text-[#2F855A] tabular-nums">
            {totalDelta >= 0 ? `+${totalDelta}` : totalDelta} ср. балл
          </span>
        </div>

        <p className="mt-1 text-xs text-[#6F686C]">
          Твой прогресс виден только тебе и куратору. Отдельно от просмотров уроков.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
          <div className="flex justify-center lg:col-span-5">
            <SkillRadar
              startScores={onboarding.initialScores}
              currentScores={confirmedScores}
              size={230}
            />
          </div>

          <div className="space-y-2.5 lg:col-span-7">
            {SKILLS.map((skill) => {
              const startVal = onboarding.initialScores[skill.id] ?? 0;
              const nowVal = confirmedScores[skill.id] ?? 0;
              const diff = nowVal - startVal;
              return (
                <div key={skill.id} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#111111]">{skill.name}</span>
                    <span className="tabular-nums">
                      <span className="text-[#6F686C]">{startVal}</span>
                      <span className="mx-1 text-[#EAE3E6]">→</span>
                      <strong className="text-[#111111]">{nowVal}/10</strong>
                      {diff > 0 && (
                        <span className="ml-1.5 font-bold text-[#2F855A]">+{diff}</span>
                      )}
                    </span>
                  </div>
                  <div className="relative h-2 w-full overflow-hidden rounded-full bg-[#EAE3E6]">
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-[#111111]/20"
                      style={{ width: `${startVal * 10}%` }}
                    />
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-[#E91E78] transition-all"
                      style={{ width: `${nowVal * 10}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 2.5 SAVED ONBOARDING ANSWERS CARD (HOME-06) */}
      <section className="space-y-3 rounded-[20px] border border-[#E2DADD] bg-white p-5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold text-[#E91E78] uppercase">
              Сохранённая анкета · {onboarding.completedAt}
            </p>
            <h2 className="font-display mt-0.5 text-2xl uppercase text-[#111111]">
              МОИ ЦЕЛИ И АНКЕТА
            </h2>
          </div>
          {onStartOnboarding && (
            <button
              type="button"
              onClick={onStartOnboarding}
              className="rounded-full border border-[#E2DADD] px-3 py-1.5 text-xs font-bold text-[#111111] hover:border-[#E91E78]"
            >
              Изменить
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
          <div className="rounded-xl bg-[#FAF8F6] p-3">
            <span className="text-[#6F686C]">Статус и направление</span>
            <p className="mt-0.5 font-bold text-[#111111]">
              {DANCE_STATUS_OPTIONS.find((s) => s.id === onboarding.danceStatus)?.label ?? 'Участница'}{' '}
              · {DIRECTIONS.find((d) => d.id === onboarding.directionId)?.title ?? 'Направление'}
            </p>
          </div>
          <div className="rounded-xl bg-[#FAF8F6] p-3">
            <span className="text-[#6F686C]">Цель на 12 недель</span>
            <p className="mt-0.5 font-bold text-[#111111]">{onboarding.goal12Weeks}</p>
          </div>
        </div>

        {onboarding.selectedGoals.length > 0 && (
          <div className="text-xs">
            <span className="font-bold text-[#6F686C]">Достижения: </span>
            <span className="text-[#111111]">{onboarding.selectedGoals.join(' · ')}</span>
          </div>
        )}

        {((onboarding.selectedQualities?.length ?? 0) > 0 ||
          (onboarding.selectedFeelings?.length ?? 0) > 0) && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {[...(onboarding.selectedQualities ?? []), ...(onboarding.selectedFeelings ?? [])].map(
              (tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[#FCD6E7]/65 px-2.5 py-0.5 text-[11px] font-bold text-[#111111]"
                >
                  {tag}
                </span>
              )
            )}
          </div>
        )}
      </section>

      {/* 3. CLEAN PROFILE MENU ROWS (с цветными квадратными бейджами) */}
      <section className="divide-y divide-[#EAE3E6] overflow-hidden rounded-[20px] border border-[#E2DADD] bg-white">
        {onStartOnboarding && (
          <button
            type="button"
            onClick={onStartOnboarding}
            className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-xs font-bold text-[#111111] hover:bg-[#FAF8F6] sm:text-sm"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FCD6E7]/85 text-[#E91E78]">
                <Sparkles className="h-4 w-4" strokeWidth={1.85} />
              </span>
              <span>Моя анкета и цели</span>
            </span>
            <ChevronRight className="h-4 w-4 text-[#6F686C]" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onOpenCurator('chat')}
          className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-xs font-bold text-[#111111] hover:bg-[#FAF8F6] sm:text-sm"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#EDE4FA] text-[#7C3AED]">
              <MessageCircle className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <span>Чат с куратором ({user.curatorName})</span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#6F686C]" />
        </button>

        <button
          type="button"
          onClick={() => onOpenCurator('studio')}
          className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-xs font-bold text-[#111111] hover:bg-[#FAF8F6] sm:text-sm"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#DDF868]/85 text-[#111111]">
              <SlidersHorizontal className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <span>Кабинет куратора (проверки и Точка А/Б)</span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#6F686C]" />
        </button>

        <button
          type="button"
          onClick={() => onOpenCurator('stats')}
          className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-xs font-bold text-[#111111] hover:bg-[#FAF8F6] sm:text-sm"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FFE4DC] text-[#E54836]">
              <BarChart3 className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <span>Аналитика, досматриваемость и SLA (PM)</span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#6F686C]" />
        </button>

        {onResetOnboardingPreview && (
          <button
            type="button"
            onClick={onResetOnboardingPreview}
            className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-xs font-bold text-[#6F686C] hover:bg-[#FAF8F6]"
          >
            <span className="flex items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FAF8F6] text-[#6F686C]">
                <Compass className="h-4 w-4" strokeWidth={1.85} />
              </span>
              <span>Посмотреть клуб до настройки (демо)</span>
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={() => onSetSubscriptionStatus('expired')}
          className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-xs font-bold text-[#6F686C] hover:bg-[#FAF8F6]"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FAF8F6] text-[#6F686C]">
              <ShieldAlert className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <span>Проверить экран закрытого доступа (демо)</span>
          </span>
          <ChevronRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onLogout}
          className="flex min-h-[54px] w-full items-center justify-between px-4 text-left text-xs font-bold text-[#D94343] hover:bg-[#FAF8F6]"
        >
          <span className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#D94343]/12 text-[#D94343]">
              <LogOut className="h-4 w-4" strokeWidth={1.85} />
            </span>
            <span>Сменить Telegram-аккаунт</span>
          </span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </section>

      {/* 4. LEVEL HISTORY & SUBMISSIONS ARCHIVE */}
      <section className="space-y-4 rounded-[20px] border border-[#E2DADD] bg-white p-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#E91E78]" strokeWidth={1.75} />
            <h3 className="text-sm font-extrabold text-[#111111]">
              История проверок ({submissions.length}) и уровня ({levelHistory.length})
            </h3>
          </div>
          {completedCycles.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCycleLevelPicker((v) => !v)}
              className="text-xs font-bold text-[#E91E78]"
            >
              Сменить уровень
            </button>
          )}
        </div>

        {showCycleLevelPicker && (
          <div className="grid grid-cols-3 gap-2 rounded-2xl bg-[#FAF8F6] p-3">
            {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                disabled={cycleLevelBusy}
                onClick={() => handlePostCycleLevelUpdate(lvl)}
                className={`min-h-[40px] rounded-xl text-xs font-bold ${
                  assessment.selected_level === lvl
                    ? 'bg-[#111111] text-white'
                    : 'border border-[#EAE3E6] bg-white text-[#111111]'
                }`}
              >
                Ур. {lvl} · {DANCER_LEVELS[lvl].label}
              </button>
            ))}
          </div>
        )}

        {levelHistory.length > 0 && (
          <div className="space-y-2">
            {levelHistory.map((entry) => (
              <div key={entry.id} className="rounded-xl bg-[#FAF8F6] p-3 text-xs">
                <div className="flex justify-between font-bold text-[#111111]">
                  <span>
                    Ур. {entry.previous_level} → Ур. {entry.new_level}
                  </span>
                  <span className="text-[#E91E78]">{SOURCE_LABELS[entry.source]}</span>
                </div>
                <p className="mt-0.5 text-[#6F686C]">
                  {entry.reason} · {formatIsoRu(entry.changed_at)}
                </p>
              </div>
            ))}
          </div>
        )}

        {submissions.length > 0 && (
          <div className="space-y-2">
            {submissions.map((sub) => {
              const st = getStatusLabel(sub.status);
              const lesson = sub.lessonId ? LESSON_MAP[sub.lessonId] : null;
              return (
                <div
                  key={sub.id}
                  className="rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] p-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-bold text-[#111111]">{sub.videoTitle}</span>
                    <span className={`shrink-0 font-bold ${st.colorClass}`}>{st.text}</span>
                  </div>
                  {sub.curatorFeedback && (
                    <p className="mt-1 line-clamp-2 text-[#6F686C]">{sub.curatorFeedback}</p>
                  )}
                  {sub.status === 'revision_needed' && lesson && (
                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson.id)}
                      className="mt-2 inline-flex items-center gap-1 rounded-full bg-[#E91E78] px-3 py-1 text-[11px] font-bold text-white"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Пересдать</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 5. CYCLE COMPLETION */}
      <section className="rounded-[20px] border border-[#E2DADD] bg-white p-5">
        <div className="flex items-start gap-3">
          <Award className="mt-0.5 h-5 w-5 shrink-0 text-[#E91E78]" strokeWidth={1.75} />
          <div className="flex-1">
            <h3 className="text-sm font-extrabold text-[#111111]">
              Завершение цикла #{route.cycleNumber} и новая цель
            </h3>
            <p className="mt-1 text-xs text-[#6F686C]">
              Итоги цикла сохранятся в архив, а ты сможешь поставить новую цель на следующие 12
              недель.
            </p>
            {!confirmCycleModal ? (
              <button
                type="button"
                onClick={() => setConfirmCycleModal(true)}
                className="mt-3 min-h-[40px] rounded-full border border-[#111111] px-4 text-xs font-bold text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
              >
                Завершить цикл #{route.cycleNumber}
              </button>
            ) : (
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmCycleModal(false);
                    onFinishCycle();
                  }}
                  className="min-h-[40px] rounded-full bg-[#E91E78] px-4 text-xs font-bold text-white"
                >
                  Подтвердить завершение
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCycleModal(false)}
                  className="min-h-[40px] rounded-full bg-[#FAF8F6] px-4 text-xs font-bold text-[#6F686C]"
                >
                  Отмена
                </button>
              </div>
            )}

            {completedCycles.length > 0 && (
              <div className="mt-3 space-y-1.5 border-t border-[#EAE3E6] pt-3">
                {completedCycles.map((arc) => (
                  <div key={arc.cycleNumber} className="flex items-center gap-2 text-xs text-[#111111]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2F855A]" />
                    <span>
                      Цикл #{arc.cycleNumber}: {arc.goal12Weeks}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
