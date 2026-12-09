import React from 'react';
import { ArrowRight, ChevronRight, Play } from 'lucide-react';
import { CLUB_EVENTS } from '../data/clubContent';
import { DIRECTIONS, LESSON_MAP, SKILL_MAP, getLessonCoverImage } from '../data/lessons';
import { MemberState, TabId } from '../types/club';

interface HomeScreenProps {
  state: MemberState;
  onNavigate: (tab: TabId, subSection?: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenCurator: (mode?: 'chat' | 'studio' | 'stats') => void;
  onOpenOnboarding?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  state,
  onNavigate,
  onOpenLesson,
  onOpenCurator,
  onOpenOnboarding,
}) => {
  const { user, onboarding, route, submissions, watchedLessonIds } = state;
  if (!user) return null;

  const hasRoute = Boolean(onboarding && route);
  const currentWeekPlan = route
    ? route.weeks.find((w) => w.weekNumber === route.currentWeek) ?? route.weeks[0]
    : null;

  const primaryLesson =
    currentWeekPlan && !currentWeekPlan.isCheckpointWeek && currentWeekPlan.assignedLessonIds[0]
      ? LESSON_MAP[currentWeekPlan.assignedLessonIds[0]] ?? null
      : null;

  const secondaryLesson =
    currentWeekPlan && !currentWeekPlan.isCheckpointWeek && currentWeekPlan.assignedLessonIds[1]
      ? LESSON_MAP[currentWeekPlan.assignedLessonIds[1]] ?? null
      : null;

  const diagnosticSub = submissions.find((s) => s.type === 'diagnostic');
  const revisionSub = submissions.find(
    (s) => s.status === 'revision_needed' || s.status === 'more_video_needed'
  );
  const revisionLesson = revisionSub?.lessonId ? LESSON_MAP[revisionSub.lessonId] ?? null : null;

  const pendingCount = submissions.filter(
    (s) => s.status === 'in_review' || s.status === 'submitted'
  ).length;
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;

  const activeDirectionTitle = onboarding
    ? DIRECTIONS.find((d) => d.id === onboarding.directionId)?.title ?? 'Личный вектор'
    : null;

  const nextEvent = CLUB_EVENTS[0];
  const curatorInitials =
    user.curatorName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'К';

  const weekProgressPercent = route
    ? Math.min(100, Math.max(8, Math.round((route.currentWeek / 12) * 100)))
    : 0;

  const upcomingEventSection = nextEvent ? (
    <section>
      <div className="flex items-baseline justify-between">
        <h2 className="text-[15px] font-bold tracking-[-0.01em] text-[#111111]">
          Ближайшее событие
        </h2>
        <button
          type="button"
          onClick={() => onNavigate('club', 'events')}
          className="text-[13px] font-semibold text-[#6F686C] transition-colors hover:text-[#111111]"
        >
          Все
        </button>
      </div>

      <button
        type="button"
        onClick={() => onNavigate('club', 'events')}
        className="mt-2.5 flex w-full items-center gap-3.5 rounded-[20px] border border-[#EAE3E6] bg-white p-3.5 text-left transition-colors hover:border-[#111111]/25 active:bg-[#FAF8F6]"
      >
        <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-[14px] border border-[#EAE3E6] bg-[#FAF8F6]">
          <span className="text-[10px] font-bold uppercase tracking-[0.04em] text-[#E91E78]">
            {nextEvent.monthShort || 'ДЕК'}
          </span>
          <span className="mt-0.5 text-[17px] font-extrabold leading-none text-[#111111] tabular-nums">
            {nextEvent.dayNumber}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <p className="line-clamp-2 text-[14px] font-bold leading-snug text-[#111111]">
            {nextEvent.title}
          </p>
          <p className="mt-0.5 truncate text-[12px] text-[#6F686C]">
            {nextEvent.dateLabel}, {nextEvent.time} · запись в клубе
          </p>
        </div>

        <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
      </button>
    </section>
  ) : null;

  if (!hasRoute) {
    return (
      <div className="pb-8 md:grid md:grid-cols-12 md:items-start md:gap-6">
        <section className="md:col-span-7">
          <div className="relative flex min-h-[340px] flex-col justify-between overflow-hidden rounded-[24px] bg-[#111111] p-5 text-white shadow-club-floating sm:min-h-[380px] sm:p-7">
            <img
              src="/assets/club/hero_dancer.jpg"
              alt="High Heels Club"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_20%] grayscale contrast-[1.12]"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(17,17,17,0.18) 0%, rgba(17,17,17,0.38) 42%, rgba(17,17,17,0.92) 80%, #111111 100%)',
              }}
            />

            <p className="relative z-10 text-[12px] font-semibold text-white/80">
              Набор #1 · старт {user.launchDateLabel}
            </p>

            <div className="relative z-10 mt-auto pt-16">
              <h1 className="font-display pb-0.5 text-[36px] leading-[0.98] uppercase text-white sm:text-[46px]">
                ОПРЕДЕЛИ СВОЙ ВЕКТОР
              </h1>
              <p className="mt-2 max-w-[310px] text-[13.5px] leading-snug text-white/80">
                Выбери роль в танце и цели — куратор настроит программу на 12 недель.
              </p>

              {onOpenOnboarding && (
                <button
                  type="button"
                  onClick={onOpenOnboarding}
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 py-3.5 text-[14px] font-bold text-white transition-transform duration-100 ease-out hover:bg-[#d4186b] active:scale-[0.98] sm:w-auto"
                >
                  <span>Собрать маршрут</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        </section>

        <div className="mt-5 space-y-5 md:col-span-5 md:mt-0">
          <section>
            <div className="flex items-baseline justify-between">
              <h2 className="text-[15px] font-bold tracking-[-0.01em] text-[#111111]">
                Что внутри
              </h2>
              <span className="text-[12px] font-medium text-[#6F686C]">
                {user.tariffLabel.split('·')[0].trim()}
              </span>
            </div>

            <div className="mt-2.5 divide-y divide-[#EAE3E6]/80 overflow-hidden rounded-[20px] border border-[#EAE3E6] bg-white">
              <button
                type="button"
                onClick={() => onNavigate('lessons')}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#FAF8F6]/70 active:bg-[#FAF8F6]"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#111111]">Уроки по понедельникам</p>
                  <p className="mt-0.5 text-[12px] text-[#6F686C]">
                    По 2 урока в неделю, хорео и рутины
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
              </button>

              <button
                type="button"
                onClick={() => onOpenCurator('chat')}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#FAF8F6]/70 active:bg-[#FAF8F6]"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#111111]">Личный куратор</p>
                  <p className="mt-0.5 truncate text-[12px] text-[#6F686C]">
                    {user.curatorName} · разбор видео до 24 ч
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('club')}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#FAF8F6]/70 active:bg-[#FAF8F6]"
              >
                <div className="min-w-0">
                  <p className="text-[14px] font-bold text-[#111111]">Комьюнити и записи</p>
                  <p className="mt-0.5 text-[12px] text-[#6F686C]">
                    Лента набора, эфиры в записи и чат
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
              </button>
            </div>
          </section>

          {upcomingEventSection}
        </div>
      </div>
    );
  }

  let focusImage = '/assets/club/hero_dancer.jpg';
  let focusLabel = 'Персональный маршрут';
  let focusLabelClass = 'text-white/80';
  let focusTitle = 'Перейти к плану недели';
  let focusSubtitle = 'По 2 урока каждый понедельник';
  let focusCta = 'Открыть маршрут';
  let focusIsLesson = false;
  let onFocusAction = () => onNavigate('route');

  if (revisionSub) {
    focusImage = revisionLesson ? getLessonCoverImage(revisionLesson) : '/assets/club/hero_dancer.jpg';
    focusLabel = 'Есть разбор куратора';
    focusLabelClass = 'text-[#FCD6E7]';
    focusTitle = revisionLesson ? revisionLesson.title : 'Комментарий по диагностике';
    focusSubtitle = 'Посмотри замечания куратора и обнови видео';
    focusCta = 'Открыть разбор';
    onFocusAction = () => {
      if (revisionSub.lessonId) {
        onOpenLesson(revisionSub.lessonId);
      } else {
        onNavigate('route');
      }
    };
  } else if (currentWeekPlan?.isCheckpointWeek) {
    focusImage = '/assets/club/hero_dancer.jpg';
    focusLabel = 'Контрольная неделя';
    focusLabelClass = 'text-[#FCD6E7]';
    focusTitle = currentWeekPlan.checkpointTitle || 'Контрольное задание месяца';
    focusSubtitle = 'Запиши итоговое видео — куратор оценит прогресс';
    focusCta = 'Открыть задание';
    onFocusAction = () => onNavigate('route');
  } else if (primaryLesson) {
    focusImage = getLessonCoverImage(primaryLesson);
    focusLabel = `Следующий урок · ${SKILL_MAP[primaryLesson.skillId].shortName}`;
    focusTitle = primaryLesson.title;
    focusSubtitle = `${primaryLesson.durationMinutes} мин · ${
      currentWeekPlan?.unlockDateLabel ?? 'Открыт в понедельник'
    }`;
    focusCta = 'Открыть урок';
    focusIsLesson = true;
    onFocusAction = () => onOpenLesson(primaryLesson.id);
  }

  const diagnosticTitle = !diagnosticSub
    ? 'Диагностика Точки А'
    : diagnosticSub.status === 'approved'
    ? 'Точка А подтверждена'
    : diagnosticSub.status === 'revision_needed' || diagnosticSub.status === 'more_video_needed'
    ? 'Нужно дополнить видео Точки А'
    : 'Точка А на проверке у куратора';

  const diagnosticSubtitle = !diagnosticSub
    ? 'Загрузи короткое видео, чтобы куратор уточнил маршрут'
    : diagnosticSub.status === 'approved'
    ? 'Маршрут настроен · контрольная сверка на 4-й и 12-й неделе'
    : 'Пока ждёшь разбор, базовые уроки уже открыты';

  const curatorStatusText = revisionSub
    ? 'Есть разбор видео'
    : pendingCount > 0
    ? `На проверке: ${pendingCount}`
    : 'Чат и разбор видео';

  return (
    <div className="pb-8 md:grid md:grid-cols-12 md:items-start md:gap-6">
      <div className="space-y-4 md:col-span-7">
        {/* Direct-on-canvas Editorial Status Header */}
        <section className="pt-1">
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-[#6F686C]">
                {activeDirectionTitle} · Уровень {route!.baseLevel}
              </p>
              <h1 className="font-display mt-0.5 pb-0.5 text-[32px] leading-[1.0] uppercase text-[#111111] sm:text-[38px]">
                {currentWeekPlan?.isCheckpointWeek
                  ? `НЕДЕЛЯ ${route!.currentWeek} · КОНТРОЛЬ`
                  : `НЕДЕЛЯ ${route!.currentWeek} ИЗ 12`}
              </h1>
            </div>

            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="shrink-0 pb-1 text-[13px] font-semibold text-[#6F686C] transition-colors hover:text-[#111111] active:opacity-70"
              >
                Изменить
              </button>
            )}
          </div>

          <div className="mt-2.5 flex items-center gap-3">
            <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#EAE3E6]">
              <div
                className="h-full rounded-full bg-[#E91E78] transition-all duration-300"
                style={{ width: `${weekProgressPercent}%` }}
              />
            </div>
            <span className="whitespace-nowrap text-[12px] font-medium text-[#6F686C] tabular-nums">
              {watchedLessonIds.length} ур. · {approvedCount} зачт.
            </span>
          </div>
        </section>

        {/* Primary Focus Card */}
        <section className="overflow-hidden rounded-[24px] bg-[#111111] text-white shadow-club-floating">
          <div className="relative flex min-h-[250px] flex-col justify-between p-5 sm:min-h-[280px] sm:p-6">
            <img
              src={focusImage}
              alt={focusTitle}
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_20%] grayscale contrast-[1.12]"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(17,17,17,0.22) 0%, rgba(17,17,17,0.5) 45%, rgba(17,17,17,0.94) 84%, #111111 100%)',
              }}
            />

            <p className={`relative z-10 text-[12px] font-semibold ${focusLabelClass}`}>
              {focusLabel}
            </p>

            <div className="relative z-10 mt-auto pt-10">
              <h2 className="text-[20px] font-extrabold leading-snug text-white sm:text-[22px]">
                {focusTitle}
              </h2>
              <p className="mt-1 text-[13px] leading-snug text-white/75">{focusSubtitle}</p>

              <button
                type="button"
                onClick={onFocusAction}
                className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-5 py-3 text-[14px] font-bold text-white transition-transform duration-100 ease-out hover:bg-[#d4186b] active:scale-[0.98] sm:w-auto"
              >
                {focusIsLesson ? (
                  <Play className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
                <span>{focusCta}</span>
              </button>
            </div>
          </div>
        </section>

        {/* Secondary Lesson of the Week */}
        {!revisionSub && !currentWeekPlan?.isCheckpointWeek && secondaryLesson && (
          <button
            type="button"
            onClick={() => onOpenLesson(secondaryLesson.id)}
            className="flex w-full items-center justify-between gap-3 rounded-[18px] border border-[#EAE3E6] bg-white px-4 py-3 text-left transition-colors hover:border-[#111111]/25 active:bg-[#FAF8F6]"
          >
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-[#6F686C]">
                Второй урок недели · {secondaryLesson.durationMinutes} мин
              </p>
              <p className="mt-0.5 truncate text-[14px] font-bold text-[#111111]">
                {secondaryLesson.title}
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
          </button>
        )}

        {/* Diagnostic Point A -> Point B Strip */}
        <button
          type="button"
          onClick={() => onNavigate('route')}
          className={`flex w-full items-center justify-between gap-3 rounded-[18px] border px-4 py-3.5 text-left transition-colors active:opacity-85 ${
            !diagnosticSub
              ? 'border-[#E91E78]/20 bg-[#FCD6E7]/50'
              : 'border-[#EAE3E6] bg-white hover:border-[#111111]/25'
          }`}
        >
          <div className="min-w-0">
            <p className="truncate text-[13.5px] font-bold text-[#111111]">{diagnosticTitle}</p>
            <p className="mt-0.5 truncate text-[12px] text-[#6F686C]">{diagnosticSubtitle}</p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
        </button>
      </div>

      <div className="mt-5 space-y-5 md:col-span-5 md:mt-0">
        {/* Curator Direct Row */}
        <section>
          <h2 className="text-[15px] font-bold tracking-[-0.01em] text-[#111111]">Куратор</h2>
          <button
            type="button"
            onClick={() => onOpenCurator('chat')}
            className="mt-2.5 flex w-full items-center justify-between gap-3 rounded-[20px] border border-[#EAE3E6] bg-white px-4 py-3.5 text-left transition-colors hover:border-[#111111]/25 active:bg-[#FAF8F6]"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[13px] font-bold text-white">
                {curatorInitials}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[14px] font-bold text-[#111111]">{user.curatorName}</p>
                <p className="mt-0.5 truncate text-[12px] text-[#6F686C]">{curatorStatusText}</p>
              </div>
            </div>

            <span className="shrink-0 rounded-full border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 py-1.5 text-[12px] font-bold text-[#111111]">
              Написать
            </span>
          </button>
        </section>

        {upcomingEventSection}
      </div>
    </div>
  );
};
