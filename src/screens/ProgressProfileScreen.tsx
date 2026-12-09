import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  History,
  MessageCircle,
  RefreshCw,
  Sparkles,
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

type ProfilePanel = 'skills' | 'answers' | 'history';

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
  onChangeMemberLevel,
  onStartOnboarding,
}) => {
  const [openPanel, setOpenPanel] = useState<ProfilePanel | null>(null);
  const [showCycleLevelPicker, setShowCycleLevelPicker] = useState(false);
  const [cycleLevelBusy, setCycleLevelBusy] = useState(false);

  const togglePanel = (panel: ProfilePanel) =>
    setOpenPanel((prev) => (prev === panel ? null : panel));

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
  const tariffShort = user.tariffLabel.split('·')[0].trim();

  // Compact empty state before onboarding
  if (!onboarding || !route) {
    return (
      <div className="space-y-4 pb-8">
        <section className="rounded-[20px] border border-[#E2DADD] bg-white p-4">
          <div className="flex items-center gap-3.5">
            <UserAvatar
              photoUrl={user.photoUrl}
              firstName={user.firstName}
              fallbackMode="image"
              className="h-16 w-16 shrink-0 ring-2 ring-[#E91E78]"
            />
            <div className="min-w-0 flex-1">
              <h1 className="font-display truncate text-[26px] leading-none uppercase text-[#111111]">
                {user.firstName} {user.lastName}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-[#FCD6E7] px-2.5 py-0.5 text-[11px] font-bold text-[#111111]">
                  Участница · {tariffShort}
                </span>
                <span className="text-[11px] text-[#6F686C]">{user.username}</span>
              </div>
            </div>
          </div>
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
  const directionTitle =
    DIRECTIONS.find((d) => d.id === onboarding.directionId)?.title ?? 'Направление';
  const statusLabel =
    DANCE_STATUS_OPTIONS.find((s) => s.id === onboarding.danceStatus)?.label ?? 'Участница';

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

  return (
    <div className="space-y-4 pb-8">
      {/* 1. COMPACT HORIZONTAL PROFILE HERO */}
      <section className="rounded-[20px] border border-[#E2DADD] bg-white p-4">
        <div className="flex items-center gap-3.5">
          <div className="relative h-16 w-16 shrink-0">
            <UserAvatar
              photoUrl={user.photoUrl}
              firstName={user.firstName}
              fallbackMode="image"
              className="h-16 w-16 ring-2 ring-[#E91E78]"
            />
            <span className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#E91E78] text-[9.5px] font-extrabold text-white ring-2 ring-white tabular-nums">
              У{assessment.selected_level}
            </span>
          </div>

          <div className="min-w-0 flex-1">
            <h1 className="font-display truncate text-[26px] leading-none uppercase text-[#111111]">
              {user.firstName} {user.lastName}
            </h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[#FCD6E7] px-2.5 py-0.5 text-[11px] font-bold text-[#111111]">
                Участница · {tariffShort}
              </span>
              <span className="text-[11px] font-medium text-[#6F686C]">
                до {user.subscriptionValidUntil}
              </span>
            </div>
            <p className="mt-1 truncate text-[11.5px] text-[#6F686C]">
              {user.username} · Куратор: {user.curatorName}
            </p>
          </div>
        </div>

        <div className="mt-3.5 grid grid-cols-3 divide-x divide-[#EAE3E6] rounded-[14px] border border-[#EAE3E6] bg-[#FAF8F6] py-2.5 text-center">
          <div className="px-2">
            <p className="text-[19px] font-extrabold leading-none text-[#111111] tabular-nums">
              {watchedLessonIds.length}
            </p>
            <p className="mt-1 text-[10.5px] font-semibold text-[#6F686C]">уроков</p>
          </div>
          <div className="px-2">
            <p className="text-[19px] font-extrabold leading-none text-[#E91E78] tabular-nums">
              {avgWatchPercent}%
            </p>
            <p className="mt-1 text-[10.5px] font-semibold text-[#6F686C]">досмотр</p>
          </div>
          <div className="px-2">
            <p className="text-[19px] font-extrabold leading-none text-[#111111] tabular-nums">
              {approvedSubmissions.length}
            </p>
            <p className="mt-1 text-[10.5px] font-semibold text-[#6F686C]">зачтено</p>
          </div>
        </div>
      </section>

      {/* 2. UNIFIED ACCORDION & MENU («Мой клуб») */}
      <section className="divide-y divide-[#EAE3E6] overflow-hidden rounded-[20px] border border-[#E2DADD] bg-white">
        {/* Row 1: Карта 6 навыков */}
        <div>
          <button
            type="button"
            onClick={() => togglePanel('skills')}
            aria-expanded={openPanel === 'skills'}
            className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#FCD6E7]/85 text-[#E91E78]">
                <Activity className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                  Карта 6 навыков
                </span>
                <span className="block truncate text-[11px] text-[#6F686C]">
                  Точка А → текущий прогресс {route.pointBScores ? '→ Б' : ''}
                </span>
              </span>
            </span>

            <span className="flex shrink-0 items-center gap-2">
              <span className="rounded-full bg-[#2F855A]/15 px-2.5 py-0.5 text-[11px] font-extrabold text-[#2F855A] tabular-nums">
                {totalDelta >= 0 ? `+${totalDelta}` : totalDelta}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#6F686C] transition-transform duration-200 ${
                  openPanel === 'skills' ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {openPanel === 'skills' && (
            <div className="space-y-4 border-t border-[#EAE3E6] bg-[#FAF8F6]/70 px-4 py-4">
              <div className="flex justify-center">
                <SkillRadar
                  startScores={onboarding.initialScores}
                  currentScores={confirmedScores}
                  size={195}
                />
              </div>

              <div className="space-y-2">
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
                      <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-[#EAE3E6]">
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

              <p className="text-[11px] text-[#6F686C]">
                Прогресс виден только тебе и куратору, отдельно от просмотров уроков.
              </p>
            </div>
          )}
        </div>

        {/* Row 2: Мои цели и анкета (HOME-06) */}
        <div>
          <button
            type="button"
            onClick={() => togglePanel('answers')}
            aria-expanded={openPanel === 'answers'}
            className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#E91E78] text-white">
                <Sparkles className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                  Мои цели и анкета
                </span>
                <span className="block truncate text-[11px] text-[#6F686C]">{directionTitle}</span>
              </span>
            </span>

            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#6F686C] transition-transform duration-200 ${
                openPanel === 'answers' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openPanel === 'answers' && (
            <div className="space-y-3 border-t border-[#EAE3E6] bg-[#FAF8F6]/70 px-4 py-4 text-xs">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-[#EAE3E6] bg-white p-3">
                  <span className="text-[11px] text-[#6F686C]">Статус и направление</span>
                  <p className="mt-0.5 font-bold text-[#111111]">
                    {statusLabel} · {directionTitle}
                  </p>
                </div>
                <div className="rounded-xl border border-[#EAE3E6] bg-white p-3">
                  <span className="text-[11px] text-[#6F686C]">Цель на 12 недель</span>
                  <p className="mt-0.5 font-bold text-[#111111]">{onboarding.goal12Weeks}</p>
                </div>
              </div>

              {onboarding.selectedGoals.length > 0 && (
                <div>
                  <span className="font-bold text-[#6F686C]">Достижения: </span>
                  <span className="text-[#111111]">{onboarding.selectedGoals.join(' · ')}</span>
                </div>
              )}

              {((onboarding.selectedQualities?.length ?? 0) > 0 ||
                (onboarding.selectedFeelings?.length ?? 0) > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  {[...(onboarding.selectedQualities ?? []), ...(onboarding.selectedFeelings ?? [])].map(
                    (tag) => (
                      <span
                        key={tag}
                        className="rounded-full bg-[#FCD6E7]/75 px-2.5 py-0.5 text-[11px] font-bold text-[#111111]"
                      >
                        {tag}
                      </span>
                    )
                  )}
                </div>
              )}

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-[#6F686C]">
                  Заполнено {onboarding.completedAt}
                </span>
                {onStartOnboarding && (
                  <button
                    type="button"
                    onClick={onStartOnboarding}
                    className="rounded-full bg-[#111111] px-4 py-2 text-[11px] font-bold text-white transition-colors hover:bg-[#E91E78]"
                  >
                    Изменить анкету
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Row 3: Чат с куратором */}
        <button
          type="button"
          onClick={() => onOpenCurator('chat')}
          className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#EDE4FA] text-[#7C3AED]">
              <MessageCircle className="h-4 w-4" strokeWidth={1.9} />
            </span>
            <span className="min-w-0">
              <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                Чат с куратором
              </span>
              <span className="block truncate text-[11px] text-[#6F686C]">{user.curatorName}</span>
            </span>
          </span>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
        </button>

        {/* Row 4: История проверок и цикл */}
        <div>
          <button
            type="button"
            onClick={() => togglePanel('history')}
            aria-expanded={openPanel === 'history'}
            className="flex min-h-[54px] w-full items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors hover:bg-[#FAF8F6]"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[#DDF868] text-[#111111]">
                <History className="h-4 w-4" strokeWidth={1.9} />
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13px] font-extrabold text-[#111111]">
                  История проверок
                </span>
                <span className="block truncate text-[11px] text-[#6F686C] tabular-nums">
                  {submissions.length} работ
                </span>
              </span>
            </span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-[#6F686C] transition-transform duration-200 ${
                openPanel === 'history' ? 'rotate-180' : ''
              }`}
            />
          </button>

          {openPanel === 'history' && (
            <div className="space-y-4 border-t border-[#EAE3E6] bg-[#FAF8F6]/70 px-4 py-4 text-xs">
              {completedCycles.length > 0 && (
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#111111]">Уровень сложности</span>
                  <button
                    type="button"
                    onClick={() => setShowCycleLevelPicker((v) => !v)}
                    className="font-bold text-[#E91E78]"
                  >
                    {showCycleLevelPicker ? 'Скрыть' : 'Сменить уровень'}
                  </button>
                </div>
              )}

              {showCycleLevelPicker && (
                <div className="grid grid-cols-3 gap-2">
                  {([1, 2, 3] as DifficultyLevel[]).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      disabled={cycleLevelBusy}
                      onClick={() => handlePostCycleLevelUpdate(lvl)}
                      className={`min-h-[38px] rounded-xl text-[11px] font-bold ${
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
                    <div
                      key={entry.id}
                      className="rounded-xl border border-[#EAE3E6] bg-white p-3"
                    >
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

              {submissions.length > 0 ? (
                <div className="space-y-2">
                  {submissions.map((sub) => {
                    const st = getStatusLabel(sub.status);
                    const lesson = sub.lessonId ? LESSON_MAP[sub.lessonId] : null;
                    return (
                      <div
                        key={sub.id}
                        className="rounded-xl border border-[#EAE3E6] bg-white p-3"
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
              ) : (
                <p className="text-[#6F686C]">Отправленных видео пока нет.</p>
              )}

              {completedCycles.length > 0 && (
                <div className="space-y-1 border-t border-[#EAE3E6] pt-3">
                  <p className="font-bold text-[#111111]">Архив циклов</p>
                  {completedCycles.map((arc) => (
                    <div
                      key={arc.cycleNumber}
                      className="flex items-center gap-2 text-[#111111]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#2F855A]" />
                      <span>
                        Цикл #{arc.cycleNumber}: {arc.goal12Weeks}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
