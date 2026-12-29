import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Clock, Lock, Play } from 'lucide-react';
import { EmptyStateStar, OrbitStar, StickerPill } from '../components/EditorialAccents';
import { getStatusLabel } from '../components/LessonDetailModal';
import {
  CHOREO_AND_ROUTINES,
  getLessonCoverImage,
  SKILL_MAP,
} from '../data/lessons';
import { getAssignedLessonWeekMap, resolveCatalogLesson } from '../engine/routeEngine';
import { Lesson, MemberState } from '../types/club';

interface LessonsScreenProps {
  state: MemberState;
  catalogLessons?: Lesson[];
  onOpenLesson: (lessonId: string) => void;
  onToggleSaved: (lessonId: string) => void;
}

/**
 * Упрощённая плоская библиотека видео (референс R02 «Моя библиотека»):
 * 3 вкладки верхнего уровня («Все уроки» | «Избранное» | «Пройденное») без вложенной иерархии.
 */
export const LessonsScreen: React.FC<LessonsScreenProps> = ({
  state,
  catalogLessons,
  onOpenLesson,
  onToggleSaved,
}) => {
  const allLessons = catalogLessons ?? [];
  const [scope, setScope] = useState<'all' | 'saved' | 'completed'>('all');

  const assignedMap = useMemo(() => getAssignedLessonWeekMap(state.route), [state.route]);
  const assignedIds = useMemo(() => Object.keys(assignedMap), [assignedMap]);
  const currentWeek = Math.min(4, Math.max(1, state.route?.currentWeek ?? 1));
  const isFullAccess = Boolean(
    (state.user?.staffRole && state.user.staffRole !== 'member') ||
      state.user?.studentTestAccessEnabled ||
      state.user?.manualAccessGranted
  );
  const isPreLaunch = isFullAccess ? false : Boolean(state.user?.isPreLaunch);
  const isRouteConfirmed = Boolean(
    state.route &&
      state.route.methodologyStatus === 'curator_confirmed' &&
      !state.route.isPreliminary
  );
  const lessonsStartLabel =
    state.user?.lessonsStartLabel || state.user?.cohortStartLabel || '11 января';

  // ROUTE-06–07: Основные уроки открываются после 11 января и подтверждения маршрута (либо в режиме команды/теста)
  const isLessonUnlocked = (lessonId: string, level: number) => {
    if (isFullAccess) return true;
    if (isPreLaunch) return false;
    if (!isRouteConfirmed) return false;
    const weeks = assignedMap[lessonId] ?? [];
    if (weeks.length === 0) return level === 1;
    return weeks.some((w) => w <= currentWeek);
  };

  const getUnlockLabel = (lessonId: string) => {
    if (isPreLaunch) return `Откроется ${lessonsStartLabel}`;
    if (!isRouteConfirmed) return 'Ждём проверки Точки А';
    const weeks = assignedMap[lessonId] ?? [];
    const futureWeekNum = weeks.find((w) => w > currentWeek);
    if (!futureWeekNum || !state.route) return 'Закрыто до ПН';
    const wp = state.route.weeks.find((w) => w.weekNumber === futureWeekNum);
    return wp ? `Откроется ${wp.unlockDateLabel}` : `Неделя ${futureWeekNum}`;
  };

  // Все уроки программы сгруппированы по неделям / датам открытия
  const weekGroups = useMemo(() => {
    if (allLessons.length === 0) return [];
    if (!state.route) {
      return [
        {
          key: 'catalog',
          label: 'Уроки клуба',
          lessons: allLessons,
        },
      ];
    }

    const usedIds = new Set<string>();
    const studyWeeks = state.route.weeks.filter((w) => !w.isCheckpointWeek && w.assignedLessonIds.length > 0);
    const groups = studyWeeks
      .map((wp) => {
        const lessons = wp.assignedLessonIds
          .map((id) => resolveCatalogLesson(id, allLessons))
          .filter((l): l is Lesson => {
            if (!l) return false;
            usedIds.add(l.id);
            return true;
          });
        return {
          key: `w-${wp.weekNumber}`,
          label: `Неделя ${wp.weekNumber} · ${wp.unlockDateLabel}`,
          lessons,
        };
      })
      .filter((g) => g.lessons.length > 0);

    const extras = allLessons.filter((l) => !usedIds.has(l.id));
    if (extras.length > 0) {
      groups.push({
        key: 'extras',
        label: 'Дополнительные материалы',
        lessons: extras,
      });
    }
    return groups;
  }, [state.route, allLessons]);

  const savedLessons = useMemo(
    () => allLessons.filter((l) => state.savedLessonIds.includes(l.id)),
    [allLessons, state.savedLessonIds]
  );

  const completedLessons = useMemo(
    () =>
      allLessons.filter(
        (l) =>
          state.watchedLessonIds.includes(l.id) &&
          (assignedIds.includes(l.id) || (l.level === 1 && state.route?.isPreliminary !== false))
      ),
    [allLessons, state.watchedLessonIds, assignedIds, state.route?.isPreliminary]
  );

  const renderLessonRow = (lesson: Lesson, weekNumber?: number) => {
    const unlocked = isLessonUnlocked(lesson.id, lesson.level);
    const isWatched = state.watchedLessonIds.includes(lesson.id);
    const isSaved = state.savedLessonIds.includes(lesson.id);
    const watchPct = state.lessonWatchMetrics[lesson.id]?.maxWatchPercent ?? (isWatched ? 100 : 0);
    const latestSub = state.submissions.find(
      (s) => s.type === 'practice' && s.lessonId === lesson.id
    );
    const status = getStatusLabel(latestSub?.status ?? 'not_submitted');
    const unlockLabel = getUnlockLabel(lesson.id);
    const isNew = unlocked && !isWatched && (weekNumber === currentWeek || (!state.route && lesson.level === 1));

    return (
      <div
        key={lesson.id}
        className={`flex items-stretch gap-3 rounded-[18px] border border-[#E2DADD] bg-white p-2.5 shadow-club-card ${
          unlocked ? '' : 'opacity-75'
        }`}
      >
        {/* Left: Cover thumbnail */}
        <button
          type="button"
          disabled={!unlocked}
          onClick={() => unlocked && onOpenLesson(lesson.id)}
          className="relative h-[82px] w-28 shrink-0 overflow-hidden rounded-[14px] bg-[#111111] text-left disabled:cursor-not-allowed sm:h-24 sm:w-36"
        >
          <img
            src={getLessonCoverImage(lesson)}
            alt={lesson.title}
            className={`h-full w-full object-cover object-top ${
              unlocked ? '' : 'grayscale opacity-45'
            }`}
          />

          {unlocked ? (
            <span className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-xs">
              <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
            </span>
          ) : (
            <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 text-white">
              <Lock className="h-4 w-4 text-[#FCD6E7]" />
            </span>
          )}

          {isNew ? (
            <StickerPill variant="lime" size="xs" className="absolute top-1.5 left-1.5">
              NEW
            </StickerPill>
          ) : unlocked && isWatched ? (
            <StickerPill variant="pink" size="xs" className="absolute top-1.5 left-1.5">
              ✓ ГОТОВО
            </StickerPill>
          ) : !unlocked ? (
            <StickerPill variant="ink" size="xs" className="absolute top-1.5 left-1.5">
              СКОРО
            </StickerPill>
          ) : null}
        </button>

        {/* Right: Category, Title, Status */}
        <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
          <div className="flex items-start justify-between gap-2">
            <button
              type="button"
              disabled={!unlocked}
              onClick={() => unlocked && onOpenLesson(lesson.id)}
              className="min-w-0 flex-1 text-left"
            >
              <p className="text-[10.5px] font-bold text-[#6F686C] uppercase">
                {SKILL_MAP[lesson.skillId].shortName} · {lesson.durationMinutes} мин
              </p>
              <h3 className="mt-0.5 line-clamp-2 text-xs font-extrabold leading-snug text-[#111111] sm:text-sm">
                {lesson.title}
              </h3>
            </button>

            {unlocked && (
              <button
                type="button"
                onClick={() => onToggleSaved(lesson.id)}
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                  isSaved
                    ? 'bg-[#E91E78] text-white'
                    : 'bg-[#FAF8F6] text-[#6F686C] hover:text-[#111111]'
                }`}
                aria-label={isSaved ? 'Убрать из избранного' : 'Сохранить урок'}
              >
                <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
              </button>
            )}
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 text-[10.5px]">
            {unlocked ? (
              <>
                <span className="font-semibold text-[#6F686C] tabular-nums">
                  Просмотрено {watchPct}%
                </span>
                <span className="text-[#EAE3E6]">·</span>
                {isWatched ? (
                  <span className="inline-flex items-center gap-0.5 font-bold text-[#2F855A]">
                    <Check className="h-3 w-3" />
                    <span>Пройден</span>
                  </span>
                ) : (
                  <span className={`truncate font-semibold ${status.colorClass}`}>{status.text}</span>
                )}
              </>
            ) : (
              <span className="font-bold text-[#6F686C]">{unlockLabel}</span>
            )}
          </div>
        </div>
      </div>
    );
  };

  const isShowingEmptyState =
    (scope === 'saved' && savedLessons.length === 0) ||
    (scope === 'completed' && completedLessons.length === 0);

  return (
    <div className="space-y-4 pb-8 sm:space-y-5">
      <div className="flex items-center justify-between gap-3 py-1">
        <div className="min-w-0">
          <h1 className="font-display text-[32px] leading-none uppercase text-[#111111] sm:text-[38px]">
            УРОКИ И РУТИНЫ
          </h1>
          <p className="mt-1 text-xs font-medium text-[#6F686C]">
            Доступные уроки программы, избранное и пройденные занятия
          </p>
        </div>
        {!isShowingEmptyState && (
          <OrbitStar
            variant="chrome-burst"
            orbitStyle="swirl"
            className="shrink-0"
            starClassName="h-14 w-14 -rotate-[6deg] sm:h-[68px] sm:w-[68px]"
          />
        )}
      </div>

      {/* Статус доступа к урокам (ROUTE-06–07) */}
      {(isPreLaunch || !isRouteConfirmed) && (
        <div className="flex items-start gap-2.5 rounded-[16px] border border-[#E91E78]/30 bg-[#FCD6E7]/35 px-4 py-3 text-xs text-[#111111]">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#E91E78]" />
          <p className="leading-relaxed">
            {isPreLaunch ? (
              isRouteConfirmed ? (
                <>
                  Куратор уже подтвердил твой маршрут! Основные уроки откроются{' '}
                  <strong>{lessonsStartLabel}</strong>.
                </>
              ) : (
                <>
                  Сейчас открыт ранний доступ: пройди онбординг и сдай видео Точки А. Основные
                  уроки откроются <strong>{lessonsStartLabel}</strong>.
                </>
              )
            ) : (
              <>
                Уроки откроются сразу после того, как куратор проверит видео{' '}
                <strong>Точки А</strong> и подтвердит твой персональный маршрут.
              </>
            )}
          </p>
        </div>
      )}

      {/* Single flat 3-tab bar (R02) */}
      <div className="grid grid-cols-3 gap-1 rounded-full border border-[#E2DADD] bg-white p-1">
        <button
          type="button"
          onClick={() => setScope('all')}
          className={`min-h-[40px] rounded-full px-1.5 text-[11px] font-bold whitespace-nowrap transition-colors sm:text-xs ${
            scope === 'all' ? 'bg-[#111111] text-white' : 'text-[#6F686C] hover:text-[#111111]'
          }`}
        >
          Все уроки
        </button>
        <button
          type="button"
          onClick={() => setScope('saved')}
          className={`min-h-[40px] rounded-full px-1.5 text-[11px] font-bold whitespace-nowrap transition-colors sm:text-xs ${
            scope === 'saved' ? 'bg-[#111111] text-white' : 'text-[#6F686C] hover:text-[#111111]'
          }`}
        >
          Избранное {savedLessons.length}
        </button>
        <button
          type="button"
          onClick={() => setScope('completed')}
          className={`min-h-[40px] rounded-full px-1.5 text-[11px] font-bold whitespace-nowrap transition-colors sm:text-xs ${
            scope === 'completed' ? 'bg-[#111111] text-white' : 'text-[#6F686C] hover:text-[#111111]'
          }`}
        >
          Пройденное {completedLessons.length}
        </button>
      </div>

      {/* TAB 1: ВСЕ УРОКИ (хронология недель + дополнительные материалы) */}
      {scope === 'all' && (
        allLessons.length === 0 && CHOREO_AND_ROUTINES.length === 0 ? (
          <div className="rounded-[20px] border border-[#E2DADD] bg-white px-6 py-8 text-center sm:py-10">
            <EmptyStateStar variant="leopard-pink" size="lg" />
            <p className="mt-3 text-sm font-extrabold text-[#111111]">
              Уроки появятся скоро
            </p>
            <p className="mt-1 text-xs text-[#6F686C]">
              Команда клуба загрузит программу к старту потока.
            </p>
          </div>
        ) : (
        <div className="space-y-5">
          {weekGroups.map((group) => (
            <section key={group.key} className="space-y-2.5">
              <div className="flex items-center gap-2 px-0.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#E91E78]" />
                <p className="text-xs font-extrabold tracking-wide text-[#111111] uppercase">
                  {group.label}
                </p>
              </div>
              <div className="space-y-2.5">
                {group.lessons.map((lesson) =>
                  renderLessonRow(lesson, assignedMap[lesson.id]?.[0])
                )}
              </div>
            </section>
          ))}

          {/* Отдельные хореографии и рутины плоским списком */}
          {CHOREO_AND_ROUTINES.length > 0 && (
          <section className="space-y-2.5 pt-1">
            <div className="flex items-center gap-2 px-0.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#111111]" />
              <p className="text-xs font-extrabold tracking-wide text-[#111111] uppercase">
                Хореографии и рутины
              </p>
            </div>
            <div className="space-y-2.5">
              {CHOREO_AND_ROUTINES.map((item, idx) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={isPreLaunch}
                  onClick={() => !isPreLaunch && item.lessonId && onOpenLesson(item.lessonId)}
                  className={`flex w-full items-stretch gap-3 rounded-[18px] border border-[#E2DADD] bg-white p-2.5 text-left shadow-club-card transition-colors ${
                    isPreLaunch ? 'cursor-not-allowed opacity-75' : 'hover:border-[#E91E78]'
                  }`}
                >
                  <div className="relative h-[82px] w-28 shrink-0 overflow-hidden rounded-[14px] bg-[#111111] sm:h-24 sm:w-36">
                    <img
                      src={item.image}
                      alt={item.title}
                      className={`h-full w-full object-cover object-top ${
                        isPreLaunch ? 'grayscale opacity-45' : ''
                      }`}
                    />
                    {isPreLaunch ? (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-white">
                        <Lock className="h-4 w-4 text-[#FCD6E7]" />
                      </span>
                    ) : (
                      <span className="absolute right-2 bottom-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/65 text-white">
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                      </span>
                    )}
                    {idx === 0 && (
                      <StickerPill variant="lime" size="xs" className="absolute top-1.5 left-1.5">
                        NEW
                      </StickerPill>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col justify-between py-0.5">
                    <div>
                      <p className="text-[10.5px] font-bold text-[#6F686C] uppercase">
                        {item.kind === 'choreo' ? 'CHOREO' : 'РУТИНА'} · {item.bpm}
                      </p>
                      <h3 className="mt-0.5 line-clamp-2 text-xs font-extrabold leading-snug text-[#111111] sm:text-sm">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[#6F686C]">
                        {item.subtitle}
                      </p>
                    </div>
                    <span className="mt-1 inline-flex items-center gap-1 text-[10.5px] font-semibold text-[#6F686C] tabular-nums">
                      <Clock className="h-3 w-3 text-[#E91E78]" />
                      {item.durationMinutes} мин
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </section>
          )}
        </div>
        )
      )}

      {/* TAB 2: ИЗБРАННОЕ */}
      {scope === 'saved' &&
        (savedLessons.length === 0 ? (
          <div className="rounded-[20px] border border-[#E2DADD] bg-white px-6 py-8 text-center sm:py-10">
            <EmptyStateStar variant="leopard-pink" size="lg" />
            <p className="mt-3 text-sm font-extrabold text-[#111111]">
              В избранном пока нет уроков
            </p>
            <p className="mt-1 text-xs text-[#6F686C]">
              Нажми значок закладки на нужном уроке, чтобы быстро возвращаться к нему.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {savedLessons.map((lesson) => renderLessonRow(lesson, assignedMap[lesson.id]?.[0]))}
          </div>
        ))}

      {/* TAB 3: ПРОЙДЕННОЕ */}
      {scope === 'completed' &&
        (completedLessons.length === 0 ? (
          <div className="rounded-[20px] border border-[#E2DADD] bg-white px-6 py-8 text-center sm:py-10">
            <EmptyStateStar variant="zebra-pink" size="lg" />
            <p className="mt-3 text-sm font-extrabold text-[#111111]">
              Пройденных уроков пока нет
            </p>
            <p className="mt-1 text-xs text-[#6F686C]">
              Отмечай просмотренные уроки внутри карточки занятия — они соберутся здесь.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {completedLessons.map((lesson) =>
              renderLessonRow(lesson, assignedMap[lesson.id]?.[0])
            )}
          </div>
        ))}
    </div>
  );
};
