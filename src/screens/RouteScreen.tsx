import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Film,
  Lock,
  Play,
  Send,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PrintStar, SparkleGlint, StickerPill } from '../components/EditorialAccents';
import { getStatusLabel } from '../components/LessonDetailModal';
import { DIRECTIONS, LESSON_MAP, SKILL_MAP } from '../data/lessons';
import { getBaseStarterLessons } from '../engine/routeEngine';
import { MemberState, SkillId } from '../types/club';
import { validateVideoFileDuration } from '../utils/videoValidation';

interface RouteScreenProps {
  state: MemberState;
  onOpenLesson: (lessonId: string) => void;
  onSelectCurrentWeek: (week: number) => void;
  onSubmitDiagnostic: (params: {
    type: 'diagnostic' | 'checkpoint' | 'point_b';
    disciplineId?: SkillId;
    weekNumber?: number;
    videoTitle: string;
    videoSourceType: 'file' | 'link' | 'demo';
    videoUrl?: string;
    durationLabel?: string;
    memberComment: string;
  }) => void;
  onOpenCuratorStudio: () => void;
  onStartOnboarding?: () => void;
}

export const RouteScreen: React.FC<RouteScreenProps> = ({
  state,
  onOpenLesson,
  onSubmitDiagnostic,
  onStartOnboarding,
}) => {
  const { route, onboarding, submissions, watchedLessonIds, confirmedScores } = state;
  const [selectedWeek, setSelectedWeek] = useState<number>(
    Math.min(4, Math.max(1, route?.currentWeek ?? 1))
  );
  const [showDiagForm, setShowDiagForm] = useState(false);
  const [diagMode, setDiagMode] = useState<'diagnostic' | 'point_b' | 'checkpoint'>('diagnostic');
  const [diagFileName, setDiagFileName] = useState('');
  const [diagDurationLabel, setDiagDurationLabel] = useState<string | undefined>(undefined);
  const [diagVideoError, setDiagVideoError] = useState<string | null>(null);
  const [diagPreviewUrl, setDiagPreviewUrl] = useState<string | undefined>(undefined);
  const [diagLink, setDiagLink] = useState('');
  const [diagComment, setDiagComment] = useState('');
  const [diagExpanded, setDiagExpanded] = useState<boolean>(
    () => submissions.some((s) => s.type === 'diagnostic' && s.status === 'more_video_needed')
  );
  const [detailsExpanded, setDetailsExpanded] = useState<boolean>(false);

  const baseStarterLessons = getBaseStarterLessons();

  if (!route || !onboarding) {
    return (
      <div className="space-y-5 pb-8">
        <div>
          <h1 className="font-display text-[32px] leading-none uppercase text-[#111111] sm:text-[38px]">
            МОЙ ПУТЬ
          </h1>
          <p className="mt-1 text-xs font-medium text-[#6F686C]">
            По 2 урока каждый понедельник · 4-я неделя — контрольное задание
          </p>
        </div>

        <div className="hhc-tape relative -rotate-[1deg] px-5 pt-4 pb-5">
          <SparkleGlint
            variant="pink"
            className="pointer-events-none absolute top-3 right-5 h-6 w-6"
          />
          <p className="text-[11px] font-extrabold tracking-[0.06em] text-[#111111]/75 uppercase">
            Твоя точка старта
          </p>
          <h2 className="font-display mt-1 pb-0.5 text-[28px] leading-[0.94] uppercase text-[#111111] sm:text-[34px]">
            ПРОГРАММА ЕЩЁ НЕ СОБРАНА
          </h2>
          <p className="mt-2 max-w-xl text-xs font-semibold leading-relaxed text-[#111111]/85 sm:text-sm">
            Выбери направление в танце, отметь цели и оцени 6 навыков — мы соберём персональный
            маршрут на месяц (по 2 урока в понедельник + контрольная неделя), а куратор уточнит
            его после видео Точки А.
          </p>
          {onStartOnboarding && (
            <button
              type="button"
              onClick={onStartOnboarding}
              className="mt-4 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-xs font-extrabold tracking-wide text-white uppercase transition-colors hover:bg-[#E91E78] active:scale-[0.98]"
            >
              <span>Настроить программу</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>

        <section className="rounded-[18px] border border-[#E2DADD] bg-white">
          <div className="border-b border-[#EAE3E6] px-4 py-3.5 sm:px-5">
            <h3 className="text-sm font-extrabold text-[#111111]">
              Базовые уроки открыты сразу
            </h3>
            <p className="mt-0.5 text-xs text-[#6F686C]">
              Пока ты настраиваешь программу и ждёшь разбор куратора, базовые классы уже доступны:
            </p>
          </div>
          <div className="divide-y divide-[#EAE3E6]">
            {baseStarterLessons.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onOpenLesson(lesson.id)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAF8F6] active:bg-[#FAF8F6] sm:px-5"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#111111] sm:text-sm">
                    {lesson.issueCode} · {lesson.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-[#6F686C]">
                    {SKILL_MAP[lesson.skillId].shortName} · {lesson.durationMinutes} мин
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#E91E78]" />
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const weekPlan = route.weeks.find((w) => w.weekNumber === selectedWeek) ?? route.weeks[0];
  const isFutureWeek = weekPlan.weekNumber > route.currentWeek;

  const diagnosticSubmissions = submissions.filter((s) => s.type === 'diagnostic');
  const latestDiag = diagnosticSubmissions[0];
  const diagStatus = getStatusLabel(latestDiag?.status ?? 'not_submitted');
  const pointBSub = submissions.find((s) => s.type === 'point_b');
  const checkpointSub = submissions.find(
    (s) => s.type === 'checkpoint' && s.weekNumber === weekPlan.weekNumber
  );
  const isPreliminaryRoute = route.isPreliminary ?? latestDiag?.status !== 'approved';

  const currentWeekNum = Math.min(4, Math.max(1, route.currentWeek));
  const currentWeekPlan =
    route.weeks.find((w) => w.weekNumber === currentWeekNum) ?? route.weeks[0];
  const allAssignedLessonIds = route.weeks.flatMap((w) => w.assignedLessonIds);
  const totalMonthLessons = Math.max(allAssignedLessonIds.length, 6);
  const completedMonthLessons = allAssignedLessonIds.filter((id) =>
    watchedLessonIds.includes(id)
  ).length;
  const monthProgressPct = Math.round((completedMonthLessons / totalMonthLessons) * 100);
  const nextUnwatchedId = !currentWeekPlan.isCheckpointWeek
    ? currentWeekPlan.assignedLessonIds.find((id) => !watchedLessonIds.includes(id)) ??
      currentWeekPlan.assignedLessonIds[0]
    : undefined;
  const nextLesson = nextUnwatchedId ? LESSON_MAP[nextUnwatchedId] : null;

  const primaryDirTitle =
    DIRECTIONS.find((d) => d.id === onboarding.directionId)?.title ?? 'Направление';
  const secondaryDirTitle = onboarding.secondaryDirectionId
    ? DIRECTIONS.find((d) => d.id === onboarding.secondaryDirectionId)?.title
    : null;
  const strongSkillNames = (route.strongestSkills ?? [])
    .slice(0, 2)
    .map((id) => SKILL_MAP[id].name.toLowerCase());
  const focusSkillNames = route.prioritySkills
    .slice(0, 2)
    .map((id) => SKILL_MAP[id].name.toLowerCase());

  const openVideoForm = (mode: 'diagnostic' | 'point_b' | 'checkpoint') => {
    setDiagMode(mode);
    setDiagExpanded(true);
    setShowDiagForm(true);
  };

  const handleDiagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultTitle =
      diagMode === 'point_b'
        ? 'Точка Б · Контрольное видео месяца'
        : diagMode === 'checkpoint'
        ? `Контрольное задание · Неделя ${weekPlan.weekNumber}`
        : 'Точка А · Стартовое видео танца';

    onSubmitDiagnostic({
      type: diagMode,
      weekNumber: diagMode === 'checkpoint' ? weekPlan.weekNumber : undefined,
      videoTitle: diagFileName || (diagLink ? `${defaultTitle} (ссылка)` : defaultTitle),
      videoSourceType: diagFileName ? 'file' : diagLink ? 'link' : 'demo',
      videoUrl: diagPreviewUrl || diagLink || undefined,
      durationLabel: diagDurationLabel,
      memberComment:
        diagComment.trim() ||
        'Отправляю актуальное видео танца для проверки куратором.',
    });
    setShowDiagForm(false);
    setDiagFileName('');
    setDiagDurationLabel(undefined);
    setDiagVideoError(null);
    setDiagPreviewUrl(undefined);
    setDiagLink('');
    setDiagComment('');
  };

  const timelineSteps = [
    {
      title: 'Диагностика (Точка А)',
      sub: latestDiag ? diagStatus.text : 'Отправь актуальное видео танца с недавней тренировки',
      done: latestDiag?.status === 'approved',
      active: !latestDiag || latestDiag.status === 'in_review' || latestDiag.status === 'revision_needed',
    },
    {
      title: 'Недели 1–3 · По 2 урока в понедельник',
      sub: '6 уникальных дисциплин месяца в свободном порядке внутри недели',
      done: currentWeekNum > 3,
      active: currentWeekNum <= 3,
    },
    {
      title: 'Обратная связь и корректировка',
      sub: route.curatorOverride
        ? `Маршрут подтверждён · ${route.curatorOverride.curatorName}`
        : 'Куратор уточняет приоритеты и сложность после Точки А',
      done: Boolean(route.curatorOverride),
      active: false,
    },
    {
      title: 'Неделя 4 · Смотрим твой прогресс (Точка Б)',
      sub: pointBSub ? getStatusLabel(pointBSub.status).text : 'Сравнение с Точкой А и результат месяца',
      done: pointBSub?.status === 'approved',
      active: currentWeekNum === 4,
    },
  ];

  return (
    <div className="space-y-5 pb-8">
      {/* 1. B&W HEELS HERO WITH TILTED PINK TAPE («ТВОЙ ПУТЬ») */}
      <section className="overflow-hidden rounded-[22px] bg-[#111111] text-white">
        <div className="relative h-40 sm:h-48">
          <img
            src="/assets/onboarding/legs_bw.jpg"
            alt="Твой путь"
            className="h-full w-full object-cover object-center grayscale contrast-[1.15] opacity-75"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(17,17,17,0.18) 0%, rgba(17,17,17,0.88) 100%)',
            }}
          />
          <PrintStar
            variant="zebra-pink"
            className="pointer-events-none absolute top-3 right-3.5 h-11 w-11 rotate-6"
          />

          <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-6">
            <div className="hhc-tape inline-block -rotate-[1.8deg] px-4 py-1.5">
              <span className="font-display block pb-0.5 text-[28px] leading-none uppercase text-[#111111] sm:text-[32px]">
                ТВОЙ ПУТЬ
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. GOAL, STRENGTHS/FOCUS, PROGRESS BAR & TIMELINE STEPPER */}
      <section className="space-y-4 rounded-[18px] border border-[#E2DADD] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold tracking-[0.04em] text-[#6F686C] uppercase">
              Направление · {primaryDirTitle}
              {secondaryDirTitle ? ` + ${secondaryDirTitle}` : ''}
            </p>
            <h1 className="mt-1 text-base font-extrabold leading-snug text-[#111111] sm:text-lg">
              {onboarding.primaryGoal || onboarding.goal12Weeks}
            </h1>
          </div>
          {isPreliminaryRoute ? (
            <StickerPill variant="pink" size="xs">
              Предварительный
            </StickerPill>
          ) : (
            <span className="shrink-0 rounded-full border border-[#2F855A]/30 bg-[#2F855A]/12 px-2.5 py-1 text-[10.5px] font-extrabold text-[#2F855A] uppercase">
              Подтверждён
            </span>
          )}
        </div>

        {(strongSkillNames.length > 0 || focusSkillNames.length > 0) && (
          <div className="grid grid-cols-1 gap-2 rounded-[14px] bg-[#FAF8F6] p-3 text-xs sm:grid-cols-2">
            <div>
              <p className="text-[10.5px] font-bold text-[#6F686C] uppercase">
                Сильные стороны по анкете
              </p>
              <p className="mt-0.5 font-bold text-[#111111]">{strongSkillNames.join(' · ')}</p>
            </div>
            <div>
              <p className="text-[10.5px] font-bold text-[#E91E78] uppercase">
                На чём сфокусируемся
              </p>
              <p className="mt-0.5 font-bold text-[#111111]">{focusSkillNames.join(' · ')}</p>
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-[#111111]">
              Пройдено {completedMonthLessons} из {totalMonthLessons} уроков
            </span>
            <span className="text-[#E91E78] tabular-nums">
              Неделя {currentWeekNum} из 4
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#EAE3E6]">
            <div
              className="h-full rounded-full bg-[#E91E78] transition-all duration-300"
              style={{ width: `${monthProgressPct}%` }}
            />
          </div>
        </div>

        {/* Highlighted Next Action Card */}
        <div className="rounded-[16px] border border-[#E2DADD] bg-[#FAF8F6] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-[17px] leading-none uppercase text-[#111111]">
              Ближайшее действие
            </p>
            {nextLesson && (
              <StickerPill variant="lime" size="xs">
                NEW
              </StickerPill>
            )}
          </div>
          {nextLesson ? (
            <button
              type="button"
              onClick={() => onOpenLesson(nextLesson.id)}
              className="group mt-2.5 flex w-full items-center justify-between gap-3 text-left"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FCD6E7] text-[#E91E78] transition-colors group-hover:bg-[#E91E78] group-hover:text-white">
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-[#111111]">
                    Урок: {nextLesson.title}
                  </p>
                  <p className="text-xs text-[#6F686C]">
                    {nextLesson.durationMinutes} мин · открыт {currentWeekPlan.unlockDateLabel}
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#111111] transition-transform group-hover:translate-x-0.5 group-hover:text-[#E91E78]" />
            </button>
          ) : (
            <div className="mt-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-[#111111]">
                  {currentWeekPlan.checkpointTitle || 'Контрольное задание недели'}
                </p>
                <p className="text-xs text-[#6F686C]">
                  Сдача до пятницы ({currentWeekPlan.unlockDateLabel})
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  openVideoForm(currentWeekPlan.weekNumber === 12 ? 'point_b' : 'checkpoint')
                }
                className="shrink-0 rounded-full bg-[#111111] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[#E91E78]"
              >
                Сдать →
              </button>
            </div>
          )}
        </div>

      </section>

      {/* 3. VISUAL 4-WEEK MONTHLY CALENDAR */}
      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-[24px] leading-none uppercase text-[#111111]">
              КАЛЕНДАРЬ ЗАНЯТИЙ
            </h2>
            <p className="mt-1 text-[11px] text-[#6F686C]">
              1–3 нед.: по 2 урока в понедельник · 4-я нед.: контроль и Точка Б
            </p>
          </div>
          <span className="text-xs font-bold text-[#E91E78]">
            {route.methodologyStatus === 'curator_confirmed'
              ? 'Подтверждено куратором'
              : 'Предварительный маршрут'}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-4 gap-2">
          {route.weeks.map((week) => {
            const isSelected = week.weekNumber === selectedWeek;
            const isCurrent = week.weekNumber === currentWeekNum;
            const locked = week.weekNumber > currentWeekNum;
            const doneCount = week.assignedLessonIds.filter((id) =>
              watchedLessonIds.includes(id)
            ).length;
            const weekPointBDone = week.isCheckpointWeek && pointBSub?.status === 'approved';
            return (
              <button
                key={week.weekNumber}
                type="button"
                onClick={() => setSelectedWeek(week.weekNumber)}
                className={`flex min-h-[76px] flex-col items-center justify-between rounded-[16px] border px-2 py-2 transition-colors ${
                  isSelected
                    ? 'border-[#E91E78] bg-[#E91E78] text-white'
                    : isCurrent
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : week.isCheckpointWeek
                    ? 'border-[#E91E78]/40 bg-[#FCD6E7]/55 text-[#111111]'
                    : locked
                    ? 'border-[#E2DADD] bg-white/65 text-[#6F686C]'
                    : 'border-[#E2DADD] bg-white text-[#111111]'
                }`}
              >
                <span className="text-[9.5px] font-bold uppercase opacity-85">
                  {week.isCheckpointWeek ? 'ТОЧКА Б' : `НЕД ${week.weekNumber}`}
                </span>
                <span className="font-display text-lg leading-none tabular-nums">
                  {week.isCheckpointWeek ? 'W4' : week.unlockDateLabel.replace('Пн ', '')}
                </span>
                {locked ? (
                  <Lock className="h-3 w-3 opacity-70" />
                ) : week.isCheckpointWeek ? (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9px] font-bold ${
                      isSelected || isCurrent
                        ? 'bg-white/20 text-white'
                        : weekPointBDone
                        ? 'bg-[#2F855A]/15 text-[#2F855A]'
                        : 'bg-[#E91E78]/15 text-[#E91E78]'
                    }`}
                  >
                    {weekPointBDone ? 'Сдано' : 'Финал'}
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    {[0, 1].map((slotIdx) => {
                      const lessonDone = slotIdx < doneCount;
                      return (
                        <span
                          key={slotIdx}
                          className={`h-2 w-2 rounded-full border ${
                            lessonDone
                              ? isSelected || isCurrent
                                ? 'border-white bg-white'
                                : 'border-[#E91E78] bg-[#E91E78]'
                              : isSelected || isCurrent
                              ? 'border-white/55 bg-transparent'
                              : 'border-[#C9BFC4] bg-transparent'
                          }`}
                        />
                      );
                    })}
                    <span className="ml-0.5 text-[9.5px] font-bold tabular-nums opacity-85">
                      {doneCount}/2
                    </span>
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Selected Week Detailed Card */}
        <div className="mt-3 rounded-[18px] border border-[#E2DADD] bg-white p-4 sm:p-5">
          <div>
            <p className="text-[11px] font-bold text-[#E91E78] uppercase">
              Неделя {weekPlan.weekNumber} из 4 · {weekPlan.unlockDateLabel}
            </p>
            <h3 className="font-display mt-1 text-2xl uppercase text-[#111111]">
              {weekPlan.isCheckpointWeek
                ? weekPlan.checkpointTitle
                : `${SKILL_MAP[weekPlan.focusSkillId].name} + ${SKILL_MAP[weekPlan.secondarySkillId].shortName}`}
            </h3>
          </div>

          <p className="mt-2 text-xs leading-relaxed text-[#6F686C] sm:text-sm">
            {weekPlan.weeklyMission}
          </p>

          {isFutureWeek ? (
            <div className="mt-4 flex items-center gap-3 rounded-[16px] border border-[#EAE3E6] bg-[#FAF8F6] p-4 text-xs text-[#6F686C]">
              <Lock className="h-5 w-5 shrink-0 text-[#E91E78]" />
              <div>
                <p className="font-bold text-[#111111]">
                  Материалы откроются по календарю ({weekPlan.unlockDateLabel})
                </p>
                <p className="mt-0.5">
                  Будущие недели видны заранее, чтобы видеть всю программу целиком, а открываются
                  они по понедельникам.
                </p>
              </div>
            </div>
          ) : weekPlan.isCheckpointWeek ? (
            <div className="mt-4 space-y-3 rounded-[16px] bg-[#FCD6E7]/55 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold text-[#111111] uppercase">
                  Контрольная неделя · Новые уроки не выдаются
                </span>
                {checkpointSub && (
                  <span className={`text-xs font-bold ${getStatusLabel(checkpointSub.status).colorClass}`}>
                    {getStatusLabel(checkpointSub.status).text}
                  </span>
                )}
              </div>
              <p className="text-xs text-[#111111]/85">
                Закрепи 6 уроков блока и запиши контрольное видео до пятницы ({weekPlan.unlockDateLabel}).
              </p>
              <button
                type="button"
                onClick={() => openVideoForm(weekPlan.weekNumber === 12 ? 'point_b' : 'checkpoint')}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#111111] px-5 text-xs font-extrabold text-white uppercase hover:bg-[#E91E78]"
              >
                <CalendarClock className="h-4 w-4" />
                <span>
                  {weekPlan.weekNumber === 12
                    ? 'Сдать финальное видео Точки Б →'
                    : 'Отправить контрольное видео →'}
                </span>
              </button>
            </div>
          ) : (
            <div className="mt-4 space-y-2.5">
              <p className="text-[11px] font-bold tracking-wider text-[#6F686C] uppercase">
                Открыто в понедельник ({weekPlan.unlockDateLabel}) · {weekPlan.assignedLessonIds.length} урока
              </p>
              {weekPlan.assignedLessonIds.map((lessonId, idx) => {
                const lesson = LESSON_MAP[lessonId];
                if (!lesson) return null;
                const watched = watchedLessonIds.includes(lesson.id);
                const latestSub = submissions.find(
                  (s) => s.type === 'practice' && s.lessonId === lesson.id
                );
                const st = getStatusLabel(latestSub?.status ?? 'not_submitted');

                return (
                  <button
                    key={`${lesson.id}-${idx}`}
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-[16px] border border-[#E2DADD] bg-[#FAF8F6] p-3.5 text-left transition-colors hover:border-[#E91E78]"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-[11px] font-bold text-[#E91E78]">
                          УРОК 0{idx + 1} · {lesson.issueCode} · {lesson.durationMinutes} мин
                        </p>
                        {weekPlan.weekNumber === route.currentWeek && !watched && (
                          <StickerPill variant="lime" size="xs">
                            NEW
                          </StickerPill>
                        )}
                      </div>
                      <p className="mt-0.5 text-sm font-extrabold text-[#111111]">{lesson.title}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 text-[11px]">
                        <span className={watched ? 'font-bold text-[#2F855A]' : 'text-[#6F686C]'}>
                          {watched ? '✓ Отмечен просмотренным' : 'К изучению'}
                        </span>
                        <span className="text-[#EAE3E6]">·</span>
                        <span className={`font-semibold ${st.colorClass}`}>{st.text}</span>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-[#6F686C]" />
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 4. COLLAPSIBLE: POINT A & POINT B DIAGNOSTIC */}
      <section className="overflow-hidden rounded-[18px] border border-[#E2DADD] bg-white">
        <button
          type="button"
          onClick={() => setDiagExpanded((prev) => !prev)}
          aria-expanded={diagExpanded || showDiagForm}
          className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-[#FAF8F6] sm:px-5"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <Film className="h-4 w-4 shrink-0 text-[#E91E78]" strokeWidth={1.75} />
            <div className="min-w-0">
              <h2 className="font-display text-[20px] leading-none uppercase text-[#111111]">
                Точка А · Проверка и Точка Б
              </h2>
              <p className={`mt-1 text-xs font-bold ${diagStatus.colorClass}`}>
                {diagStatus.text}
              </p>
            </div>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#6F686C] transition-transform duration-200 ${
              diagExpanded || showDiagForm ? 'rotate-180 text-[#E91E78]' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {(diagExpanded || showDiagForm) && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="space-y-3.5 border-t border-[#EAE3E6] p-4 sm:p-5">
                <p className="text-xs leading-relaxed text-[#6F686C]">
                  Поделись актуальным видео своего танца с недавней тренировки (своё или чужое
                  хорео; импровизация — по желанию). Куратор оценит Точку А и при необходимости
                  скорректирует маршрут, а в конце месяца сравнит прогресс по Точке Б.
                </p>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openVideoForm('diagnostic')}
                    className="min-h-[42px] flex-1 rounded-full bg-[#111111] px-4 text-xs font-extrabold text-white uppercase transition-colors hover:bg-[#E91E78]"
                  >
                    {latestDiag ? 'Отправить дубль Точки А' : 'Сдать видео Точки А'}
                  </button>
                  <button
                    type="button"
                    onClick={() => openVideoForm('point_b')}
                    className="min-h-[42px] flex-1 rounded-full border border-[#111111] bg-white px-4 text-xs font-extrabold text-[#111111] uppercase transition-colors hover:bg-[#111111] hover:text-white"
                  >
                    {pointBSub ? 'Обновить видео Точки Б' : 'Сдать финал Точки Б'}
                  </button>
                </div>

                {route.curatorDiagnosticScores && (
                  <div className="rounded-[16px] border border-[#EAE3E6] bg-[#FAF8F6] p-3.5 text-xs">
                    <p className="font-bold text-[#111111]">
                      Оценка куратора: Точка А{' '}
                      {route.pointBScores ? '→ Точка Б' : '(стартовый замер)'}
                    </p>
                    <div className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-6">
                      {(Object.keys(SKILL_MAP) as SkillId[]).map((skId) => {
                        const ptA =
                          route.curatorDiagnosticScores?.[skId] ?? confirmedScores[skId] ?? 0;
                        const ptB = route.pointBScores?.[skId];
                        return (
                          <div
                            key={skId}
                            className="rounded-xl border border-[#EAE3E6] bg-white p-2 text-center"
                          >
                            <p className="truncate text-[10px] font-semibold text-[#6F686C]">
                              {SKILL_MAP[skId].shortName}
                            </p>
                            <p className="mt-0.5 text-xs font-extrabold text-[#111111] tabular-nums">
                              {ptA}
                              {ptB !== undefined && (
                                <span className="text-[#E91E78]"> → {ptB}</span>
                              )}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isPreliminaryRoute && (
                  <div className="rounded-[16px] border border-[#E91E78]/25 bg-[#FCD6E7]/35 p-3.5 text-xs">
                    <p className="font-bold text-[#111111]">
                      Базовые уроки открыты уже сейчас (в ожидании диагностики Точки А):
                    </p>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {baseStarterLessons.slice(0, 4).map((lesson) => (
                        <button
                          key={lesson.id}
                          type="button"
                          onClick={() => onOpenLesson(lesson.id)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-[#E2DADD] bg-white px-3 py-2 text-left transition-colors hover:border-[#E91E78]"
                        >
                          <span className="truncate text-[11px] font-bold text-[#111111]">
                            {lesson.issueCode} · {lesson.title}
                          </span>
                          <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#E91E78]" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {latestDiag?.status === 'more_video_needed' && (
                  <div className="rounded-[16px] border border-[#D94343]/35 bg-[#D94343]/10 p-3.5 text-xs">
                    <p className="font-extrabold text-[#D94343]">
                      Куратор запросила дополнительное видео по Точке А
                    </p>
                    {latestDiag.curatorFeedback && (
                      <p className="mt-1 text-[#111111]/85">{latestDiag.curatorFeedback}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => openVideoForm('diagnostic')}
                      className="mt-2.5 min-h-[38px] rounded-full bg-[#D94343] px-4 text-xs font-bold text-white"
                    >
                      Отправить дополнительное видео →
                    </button>
                  </div>
                )}

                {showDiagForm && (
                  <form
                    onSubmit={handleDiagSubmit}
                    className="space-y-3 rounded-[16px] border border-[#E2DADD] bg-[#FAF8F6] p-4"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold text-[#111111]">
                        {diagMode === 'point_b'
                          ? 'Финальная диагностика · Точка Б'
                          : diagMode === 'checkpoint'
                          ? `Контрольное задание · Неделя ${weekPlan.weekNumber}`
                          : 'Стартовая диагностика · Точка А'}
                      </p>
                      <span className="text-[11px] font-bold text-[#E91E78]">До 120 сек</span>
                    </div>

                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#111111]/30 bg-white px-4 py-3.5 text-center transition-colors hover:border-[#E91E78]">
                      <Upload className="h-4 w-4 text-[#E91E78]" />
                      <span className="mt-1 text-xs font-bold text-[#111111]">
                        {diagFileName
                          ? `${diagFileName}${diagDurationLabel ? ` (${diagDurationLabel})` : ''}`
                          : 'Выбрать видеофайл (до 90–120 сек)'}
                      </span>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setDiagVideoError(null);
                          const check = await validateVideoFileDuration(file);
                          if (!check.valid) {
                            setDiagVideoError(check.error || 'Видео длиннее 120 секунд.');
                            setDiagFileName('');
                            setDiagDurationLabel(undefined);
                            setDiagPreviewUrl(undefined);
                            return;
                          }
                          setDiagFileName(file.name);
                          setDiagDurationLabel(check.durationLabel);
                          setDiagPreviewUrl(URL.createObjectURL(file));
                        }}
                        className="hidden"
                      />
                    </label>

                    {diagVideoError && (
                      <p className="rounded-xl bg-[#D94343]/10 px-3 py-2 text-xs font-bold text-[#D94343]">
                        {diagVideoError}
                      </p>
                    )}

                    <input
                      type="url"
                      value={diagLink}
                      onChange={(e) => setDiagLink(e.target.value)}
                      placeholder="Или ссылка на видео (Telegram / облако)"
                      className="min-h-[42px] w-full rounded-xl border border-[#EAE3E6] bg-white px-3.5 text-xs text-[#111111]"
                    />
                    <textarea
                      rows={2}
                      value={diagComment}
                      onChange={(e) => setDiagComment(e.target.value)}
                      placeholder="Комментарий куратору..."
                      className="w-full rounded-xl border border-[#EAE3E6] bg-white p-3 text-xs text-[#111111]"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-[#E91E78] text-xs font-bold text-white uppercase hover:bg-[#c91666]"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>Отправить куратору</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowDiagForm(false)}
                        className="min-h-[42px] rounded-full border border-[#EAE3E6] bg-white px-4 text-xs font-bold text-[#6F686C]"
                      >
                        Отмена
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* 5. COLLAPSIBLE: MONTH STAGES & WEEKLY CRITERIA */}
      <section className="overflow-hidden rounded-[18px] border border-[#E2DADD] bg-white">
        <button
          type="button"
          onClick={() => setDetailsExpanded((prev) => !prev)}
          aria-expanded={detailsExpanded}
          className="flex w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-[#FAF8F6] sm:px-5"
        >
          <div className="min-w-0">
            <h2 className="font-display text-[20px] leading-none uppercase text-[#111111]">
              Этапы месяца и критерии недели
            </h2>
            <p className="mt-1 text-xs text-[#6F686C]">
              4 этапа программы · {weekPlan.criteria.length} критерия недели {weekPlan.weekNumber}
            </p>
          </div>
          <ChevronDown
            className={`h-4 w-4 shrink-0 text-[#6F686C] transition-transform duration-200 ${
              detailsExpanded ? 'rotate-180 text-[#E91E78]' : ''
            }`}
          />
        </button>

        <AnimatePresence initial={false}>
          {detailsExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div className="space-y-4 border-t border-[#EAE3E6] p-4 sm:p-5">
                <div className="space-y-3">
                  {timelineSteps.map((st, idx) => (
                    <div key={st.title} className="relative flex items-start gap-3">
                      {idx < timelineSteps.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="absolute top-6 bottom-[-14px] left-[9px] w-[1.5px] bg-[#EAE3E6]"
                        />
                      )}
                      <span
                        className={`relative z-10 mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                          st.done
                            ? 'border-[#E91E78] bg-[#E91E78] text-white'
                            : st.active
                            ? 'border-[#E91E78] bg-[#FCD6E7] text-[#E91E78]'
                            : 'border-[#E2DADD] bg-white text-transparent'
                        }`}
                      >
                        {st.done ? (
                          <Check className="h-3 w-3" strokeWidth={3} />
                        ) : (
                          <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-[#111111]">{st.title}</p>
                        <p className="text-[11px] text-[#6F686C]">{st.sub}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-[#EAE3E6] pt-3.5">
                  <p className="text-[11px] font-bold tracking-wider text-[#6F686C] uppercase">
                    Критерии недели {weekPlan.weekNumber}
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {weekPlan.criteria.map((c, i) => (
                      <li key={`${c}-${i}`} className="flex items-start gap-2 text-xs text-[#111111]">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E91E78]" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      {/* Transparent modular methodology notice (Override 4) */}
      <p className="text-center text-[11px] leading-relaxed text-[#6F686C]">
        Предварительный план носит ориентировочный характер и уточняется куратором по видео Точки А.
      </p>
    </div>
  );
};
