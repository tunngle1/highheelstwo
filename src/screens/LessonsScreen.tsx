import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Clock, Lock, Play, Search, Sparkles } from 'lucide-react';
import { StickerPill } from '../components/EditorialAccents';
import { getStatusLabel } from '../components/LessonDetailModal';
import {
  CHOREO_AND_ROUTINES,
  getLessonCoverImage,
  KRISTINA_LESSONS,
  SKILL_MAP,
  SKILLS,
} from '../data/lessons';
import { getAssignedLessonWeekMap } from '../engine/routeEngine';
import { MemberState, SkillId } from '../types/club';

interface LessonsScreenProps {
  state: MemberState;
  onOpenLesson: (lessonId: string) => void;
  onToggleSaved: (lessonId: string) => void;
}

export const LessonsScreen: React.FC<LessonsScreenProps> = ({
  state,
  onOpenLesson,
  onToggleSaved,
}) => {
  const [scope, setScope] = useState<'route' | 'choreo' | 'saved'>('route');
  const [skillFilter, setSkillFilter] = useState<SkillId | 'all'>('all');
  const [query, setQuery] = useState('');

  const assignedMap = useMemo(() => getAssignedLessonWeekMap(state.route), [state.route]);
  const assignedIds = useMemo(() => Object.keys(assignedMap), [assignedMap]);
  const currentWeek = state.route?.currentWeek ?? 1;

  const isLessonUnlocked = (lessonId: string, level: number) => {
    if (level === 1 && (!state.route || state.route.isPreliminary)) return true;
    const weeks = assignedMap[lessonId] ?? [];
    if (weeks.length === 0) return level === 1;
    return weeks.some((w) => w <= currentWeek);
  };

  const getUnlockLabel = (lessonId: string) => {
    const weeks = assignedMap[lessonId] ?? [];
    const futureWeekNum = weeks.find((w) => w > currentWeek);
    if (!futureWeekNum || !state.route) return 'Закрыто до ПН';
    const wp = state.route.weeks.find((w) => w.weekNumber === futureWeekNum);
    return wp ? `Откроется ${wp.unlockDateLabel}` : `Неделя ${futureWeekNum}`;
  };

  const filteredLessons = useMemo(() => {
    const pool =
      scope === 'saved'
        ? KRISTINA_LESSONS.filter((l) => state.savedLessonIds.includes(l.id))
        : KRISTINA_LESSONS.filter(
            (l) => assignedIds.includes(l.id) || (l.level === 1 && state.route?.isPreliminary !== false)
          );

    return pool.filter((lesson) => {
      if (skillFilter !== 'all' && lesson.skillId !== skillFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${lesson.title} ${lesson.subtitle} ${SKILL_MAP[lesson.skillId].name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scope, assignedIds, state.savedLessonIds, state.route?.isPreliminary, skillFilter, query]);

  const filteredChoreos = useMemo(() => {
    if (!query.trim()) return CHOREO_AND_ROUTINES;
    const q = query.trim().toLowerCase();
    return CHOREO_AND_ROUTINES.filter((item) =>
      `${item.title} ${item.subtitle} ${item.description}`.toLowerCase().includes(q)
    );
  }, [query]);

  return (
    <div className="space-y-4 pb-8 sm:space-y-5">
      <div>
        <p className="text-[10.5px] font-extrabold tracking-[0.14em] text-[#6F686C] uppercase">
          LEARN · MOVE · REPEAT ✨
        </p>
        <h1 className="font-display mt-1 text-[32px] leading-none uppercase text-[#111111] sm:text-[38px]">
          УРОКИ И РУТИНЫ
        </h1>
        <p className="mt-1 text-xs font-medium text-[#6F686C]">
          По 2 урока каждый понедельник · хорео и рутины 👠
        </p>
      </div>

      {/* Scope segmented pill switch */}
      <div className="grid grid-cols-3 gap-1 rounded-full border border-[#E2DADD] bg-white p-1">
        <button
          type="button"
          onClick={() => setScope('route')}
          className={`min-h-[40px] rounded-full px-1.5 text-[11px] font-bold whitespace-nowrap transition-colors sm:px-2 sm:text-xs ${
            scope === 'route' ? 'bg-[#111111] text-white' : 'text-[#6F686C] hover:text-[#111111]'
          }`}
        >
          ✨ Программа
        </button>
        <button
          type="button"
          onClick={() => setScope('choreo')}
          className={`min-h-[40px] rounded-full px-1.5 text-[11px] font-bold whitespace-nowrap transition-colors sm:px-2 sm:text-xs ${
            scope === 'choreo' ? 'bg-[#111111] text-white' : 'text-[#6F686C] hover:text-[#111111]'
          }`}
        >
          🔥 Хорео
        </button>
        <button
          type="button"
          onClick={() => setScope('saved')}
          className={`min-h-[40px] rounded-full px-1.5 text-[11px] font-bold whitespace-nowrap transition-colors sm:px-2 sm:text-xs ${
            scope === 'saved' ? 'bg-[#111111] text-white' : 'text-[#6F686C] hover:text-[#111111]'
          }`}
        >
          🔖 Избранное ({state.savedLessonIds.length})
        </button>
      </div>

      {/* Search + Skill Pills */}
      <div className="space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6F686C]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск урока, хореографии или рутины..."
            className="min-h-[44px] w-full rounded-full border border-[#E2DADD] bg-white pr-4 pl-10 text-xs font-medium text-[#111111] focus:border-[#E91E78] focus:outline-none"
          />
        </div>

        {scope !== 'choreo' && (
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSkillFilter('all')}
              className={`min-h-[34px] shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors ${
                skillFilter === 'all'
                  ? 'border border-[#111111] bg-[#111111] text-white'
                  : 'border border-[#111111]/25 bg-white text-[#111111]'
              }`}
            >
              Все
            </button>
            {SKILLS.map((sk) => (
              <button
                key={sk.id}
                type="button"
                onClick={() => setSkillFilter(sk.id)}
                className={`min-h-[34px] shrink-0 rounded-full px-3.5 text-xs font-bold transition-colors ${
                  skillFilter === sk.id
                    ? 'border border-[#111111] bg-[#E91E78] text-white'
                    : 'border border-[#111111]/25 bg-white text-[#111111]'
                }`}
              >
                {sk.shortName}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* ==================== CHOREOGRAPHIES & ROUTINES ==================== */}
      {scope === 'choreo' ? (
        <div className="space-y-3">
          <div className="rounded-[16px] border border-[#E2DADD] bg-white px-4 py-3 text-xs text-[#6F686C]">
            Отдельные хореографии и технические рутины первого набора без старой перегруженной библиотеки.
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {filteredChoreos.map((item, idx) => (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden rounded-[18px] border border-[#111111]/20 bg-white shadow-club-card"
              >
                <button
                  type="button"
                  onClick={() => item.lessonId && onOpenLesson(item.lessonId)}
                  className="relative h-36 w-full overflow-hidden bg-[#111111] text-left active:scale-[0.985] sm:h-40"
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    className="h-full w-full object-cover object-top"
                  />
                  {idx === 0 ? (
                    <StickerPill variant="lime" tilt="left" className="absolute top-2.5 left-2.5">
                      NEW
                    </StickerPill>
                  ) : (
                    <StickerPill
                      variant={item.kind === 'choreo' ? 'hot' : 'lilac'}
                      className="absolute top-2.5 left-2.5"
                    >
                      {item.kind === 'choreo' ? '🔥 CHOREO' : '✨ РУТИНА'}
                    </StickerPill>
                  )}
                </button>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <p className="text-[10.5px] font-bold text-[#6F686C] uppercase">
                      {item.kind === 'choreo' ? 'CHOREO' : 'РУТИНА'} · {item.levelLabel}
                    </p>
                    <h3 className="mt-1 text-xs font-extrabold leading-snug text-[#111111] sm:text-sm">
                      {item.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[11px] text-[#6F686C]">{item.subtitle}</p>
                  </div>

                  <div className="mt-3 flex items-center justify-between border-t border-[#EAE3E6] pt-2 text-[11px]">
                    <span className="flex items-center gap-1 text-[#6F686C] tabular-nums">
                      <Clock className="h-3 w-3" />
                      {item.durationMinutes} мин
                    </span>
                    {item.lessonId && (
                      <button
                        type="button"
                        onClick={() => onOpenLesson(item.lessonId!)}
                        className="inline-flex items-center gap-1 font-bold text-[#E91E78]"
                      >
                        <Play className="h-3 w-3 fill-current" />
                        <span>Открыть</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      ) : filteredLessons.length === 0 ? (
        <div className="rounded-[18px] border border-[#E2DADD] bg-white p-8 text-center">
          <Sparkles className="mx-auto h-6 w-6 text-[#E91E78]" strokeWidth={1.5} />
          <p className="mt-2 text-sm font-bold text-[#111111]">
            {scope === 'saved' ? 'В избранном пока нет уроков' : 'Уроки по фильтрам не найдены'}
          </p>
          <p className="mt-1 text-xs text-[#6F686C]">
            Отмечай уроки закладкой или посмотри отдельные хореографии и рутины.
          </p>
        </div>
      ) : (
        /* ==================== ASSIGNED PROGRAM LESSONS ==================== */
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {filteredLessons.map((lesson, idx) => {
            const unlocked = isLessonUnlocked(lesson.id, lesson.level);
            const weeks = assignedMap[lesson.id] ?? [];
            const isWatched = state.watchedLessonIds.includes(lesson.id);
            const isSaved = state.savedLessonIds.includes(lesson.id);
            const watchPct = state.lessonWatchMetrics[lesson.id]?.maxWatchPercent ?? (isWatched ? 100 : 0);
            const latestSub = state.submissions.find(
              (s) => s.type === 'practice' && s.lessonId === lesson.id
            );
            const status = getStatusLabel(latestSub?.status ?? 'not_submitted');
            const unlockLabel = getUnlockLabel(lesson.id);
            const isNewLesson =
              unlocked && (weeks.includes(currentWeek) || (weeks.length === 0 && idx < 2)) && !isWatched;

            return (
              <article
                key={lesson.id}
                className={`flex flex-col overflow-hidden rounded-[18px] bg-white ${
                  unlocked
                    ? 'border border-[#111111]/20 shadow-club-card'
                    : 'border border-[#E2DADD] opacity-75'
                }`}
              >
                <div className="relative h-36 w-full overflow-hidden bg-[#111111] sm:h-40">
                  <button
                    type="button"
                    disabled={!unlocked}
                    onClick={() => unlocked && onOpenLesson(lesson.id)}
                    className="block h-full w-full text-left disabled:cursor-not-allowed"
                  >
                    <img
                      src={getLessonCoverImage(lesson)}
                      alt={lesson.title}
                      className={`h-full w-full object-cover object-top ${
                        unlocked ? '' : 'grayscale contrast-115 opacity-45'
                      }`}
                    />
                    {isNewLesson ? (
                      <StickerPill variant="lime" tilt="left" className="absolute top-2.5 left-2.5">
                        NEW
                      </StickerPill>
                    ) : unlocked && isWatched ? (
                      <StickerPill variant="pink" className="absolute top-2.5 left-2.5">
                        ✓ ГОТОВО
                      </StickerPill>
                    ) : unlocked && weeks.length > 0 ? (
                      <StickerPill variant="hot" className="absolute top-2.5 left-2.5">
                        НЕД {weeks[0]}
                      </StickerPill>
                    ) : unlocked ? (
                      <StickerPill variant="pink" className="absolute top-2.5 left-2.5">
                        👠 БАЗА
                      </StickerPill>
                    ) : (
                      <StickerPill variant="ink" className="absolute top-2.5 left-2.5">
                        🔒 СКОРО
                      </StickerPill>
                    )}

                    {!unlocked && (
                      <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/35 px-2 text-center text-white">
                        <Lock className="h-5 w-5 text-[#FCD6E7]" />
                        <span className="mt-1 text-[10px] font-bold">{unlockLabel}</span>
                      </span>
                    )}
                  </button>

                  {unlocked && (
                    <button
                      type="button"
                      onClick={() => onToggleSaved(lesson.id)}
                      className={`absolute top-2.5 right-2.5 z-20 flex h-7 w-7 items-center justify-center rounded-full transition-colors ${
                        isSaved
                          ? 'bg-[#E91E78] text-white'
                          : 'bg-black/55 text-white hover:bg-[#111111]'
                      }`}
                      aria-label={isSaved ? 'Убрать из избранного' : 'Сохранить урок'}
                    >
                      <Bookmark className="h-3.5 w-3.5" fill={isSaved ? 'currentColor' : 'none'} />
                    </button>
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <div>
                    <p className="text-[10.5px] font-bold text-[#6F686C] uppercase">
                      {SKILL_MAP[lesson.skillId].shortName} · {lesson.durationMinutes} мин
                    </p>
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && onOpenLesson(lesson.id)}
                      className="mt-1 block text-left text-xs font-extrabold leading-snug text-[#111111] hover:text-[#E91E78] disabled:hover:text-[#111111] sm:text-sm"
                    >
                      {lesson.title}
                    </button>
                  </div>

                  <div className="mt-2.5 space-y-1.5 border-t border-[#EAE3E6] pt-2 text-[10.5px]">
                    {/* Watch-through bar (DATA-03) */}
                    <div>
                      <div className="flex items-center justify-between text-[#6F686C] tabular-nums">
                        <span>Досмотр: {watchPct}%</span>
                        {isWatched && (
                          <span className="inline-flex items-center gap-0.5 font-bold text-[#2F855A]">
                            <Check className="h-3 w-3" />
                            <span>Отм.</span>
                          </span>
                        )}
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-[#EAE3E6]">
                        <div
                          className="h-full rounded-full bg-[#E91E78]"
                          style={{ width: `${watchPct}%` }}
                        />
                      </div>
                    </div>

                    <p className={`truncate font-semibold ${status.colorClass}`}>{status.text}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
