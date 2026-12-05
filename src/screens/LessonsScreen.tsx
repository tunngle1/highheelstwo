import React, { useMemo, useState } from 'react';
import { Bookmark, Check, Search } from 'lucide-react';
import { EditorialVisual } from '../components/EditorialVisual';
import { getStatusLabel } from '../components/LessonDetailModal';
import { KRISTINA_LESSONS, SKILL_MAP, SKILLS } from '../data/lessons';
import { getAssignedLessonWeekMap } from '../engine/routeEngine';
import { DifficultyLevel, MemberState, SkillId } from '../types/club';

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
  const [scope, setScope] = useState<'assigned' | 'library' | 'saved'>('assigned');
  const [skillFilter, setSkillFilter] = useState<SkillId | 'all'>('all');
  const [levelFilter, setLevelFilter] = useState<DifficultyLevel | 'all'>('all');
  const [query, setQuery] = useState('');

  const assignedMap = useMemo(() => getAssignedLessonWeekMap(state.route), [state.route]);
  const assignedIds = useMemo(() => Object.keys(assignedMap), [assignedMap]);

  const filteredLessons = useMemo(() => {
    return KRISTINA_LESSONS.filter((lesson) => {
      if (scope === 'assigned' && !assignedIds.includes(lesson.id)) return false;
      if (scope === 'saved' && !state.savedLessonIds.includes(lesson.id)) return false;
      if (skillFilter !== 'all' && lesson.skillId !== skillFilter) return false;
      if (levelFilter !== 'all' && lesson.level !== levelFilter) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${lesson.title} ${lesson.subtitle} ${SKILL_MAP[lesson.skillId].name}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [scope, assignedIds, state.savedLessonIds, skillFilter, levelFilter, query]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div>
        <p className="text-xs font-semibold text-[#777174]">
          Единая библиотека Кристины · 6 навыков × 3 уровня · Пополняется
        </p>
        <h1 className="font-display mt-1 text-2xl uppercase text-[#111111] sm:text-4xl">
          УРОКИ И БИБЛИОТЕКА
        </h1>
        {state.route?.isPreliminary && (
          <p className="mt-2 rounded-xl border border-[#F20A83]/25 bg-[#FAF2F5] px-3.5 py-2 text-xs font-semibold text-[#111111]">
            Пока куратор проверяет стартовую видео-диагностику, тебе полностью открыт пул базовых
            уроков (<span className="text-[#F20A83]">Level 1 · База</span>).
          </p>
        )}
      </div>

      {/* Scope segmented switch: Assigned Route vs Full Library vs Saved */}
      <div className="grid grid-cols-3 gap-1.5 rounded-2xl border border-[#E7DFE2] bg-white p-1.5">
        <button
          type="button"
          onClick={() => setScope('assigned')}
          className={`min-h-[44px] rounded-xl px-2 text-xs font-bold transition-colors whitespace-nowrap ${
            scope === 'assigned'
              ? 'bg-[#111111] text-white'
              : 'text-[#777174] hover:text-[#111111]'
          }`}
        >
          Мой маршрут ({assignedIds.length})
        </button>
        <button
          type="button"
          onClick={() => setScope('library')}
          className={`min-h-[44px] rounded-xl px-2 text-xs font-bold transition-colors whitespace-nowrap ${
            scope === 'library'
              ? 'bg-[#F20A83] text-white'
              : 'text-[#777174] hover:text-[#111111]'
          }`}
        >
          Вся библиотека (18)
        </button>
        <button
          type="button"
          onClick={() => setScope('saved')}
          className={`min-h-[44px] rounded-xl px-2 text-xs font-bold transition-colors whitespace-nowrap ${
            scope === 'saved'
              ? 'bg-[#111111] text-white'
              : 'text-[#777174] hover:text-[#111111]'
          }`}
        >
          Избранное ({state.savedLessonIds.length})
        </button>
      </div>

      {/* Search + Skill & Level Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#777174]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск урока по навыку или теме..."
            className="min-h-[46px] w-full rounded-full border border-[#E7DFE2] bg-white pr-4 pl-11 text-sm text-[#111111] focus:border-[#F20A83] focus:outline-none"
          />
        </div>

        {/* Skill interactive filter bar */}
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSkillFilter('all')}
            className={`min-h-[38px] shrink-0 rounded-full px-4 text-xs font-bold transition-colors ${
              skillFilter === 'all'
                ? 'bg-[#111111] text-white'
                : 'border border-[#E7DFE2] bg-white text-[#777174] hover:text-[#111111]'
            }`}
          >
            Все 6 навыков
          </button>
          {SKILLS.map((sk) => (
            <button
              key={sk.id}
              type="button"
              onClick={() => setSkillFilter(sk.id)}
              className={`min-h-[38px] shrink-0 rounded-full px-4 text-xs font-bold transition-colors ${
                skillFilter === sk.id
                  ? 'bg-[#F20A83] text-white'
                  : 'border border-[#E7DFE2] bg-white text-[#777174] hover:text-[#111111]'
              }`}
            >
              {sk.name}
            </button>
          ))}
        </div>

        {/* Level filter */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-[#777174]">Сложность:</span>
          {(['all', 1, 2, 3] as const).map((lvl) => (
            <button
              key={String(lvl)}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`min-h-[34px] rounded-lg px-3 text-xs font-bold transition-colors ${
                levelFilter === lvl
                  ? 'bg-[#F4A6C8] text-[#111111]'
                  : 'bg-white text-[#777174] border border-[#E7DFE2] hover:text-[#111111]'
              }`}
            >
              {lvl === 'all' ? 'Все уровни' : `Уровень ${lvl}`}
            </button>
          ))}
        </div>
      </div>

      {/* Lessons Grid */}
      {filteredLessons.length === 0 ? (
        <div className="rounded-[20px] border border-[#E7DFE2] bg-white p-8 text-center">
          <p className="text-sm font-bold text-[#111111]">Уроки по выбранным фильтрам не найдены</p>
          <p className="mt-1 text-xs text-[#777174]">
            Попробуй сбросить фильтр или переключиться на вкладку «Вся библиотека (18)».
          </p>
          <button
            type="button"
            onClick={() => {
              setSkillFilter('all');
              setLevelFilter('all');
              setQuery('');
              setScope('library');
            }}
            className="mt-4 min-h-[42px] rounded-full bg-[#111111] px-5 text-xs font-bold text-white"
          >
            Показать все 18 уроков
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredLessons.map((lesson) => {
            const skill = SKILL_MAP[lesson.skillId];
            const weeks = assignedMap[lesson.id] ?? [];
            const isWatched = state.watchedLessonIds.includes(lesson.id);
            const isSaved = state.savedLessonIds.includes(lesson.id);
            const latestSub = state.submissions.find(
              (s) => s.type === 'practice' && s.lessonId === lesson.id
            );
            const status = getStatusLabel(latestSub?.status ?? 'not_submitted');

            return (
              <article
                key={lesson.id}
                className="group flex flex-col overflow-hidden rounded-[20px] border border-[#E7DFE2] bg-white shadow-club-card transition-transform hover:-translate-y-0.5"
              >
                <div className="relative h-36">
                  <button
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="block h-full w-full text-left"
                  >
                    <EditorialVisual
                      theme={lesson.visualTheme}
                      code={lesson.issueCode}
                      sublabel={`${lesson.durationMinutes} мин`}
                      headline={skill.name}
                      variant="lesson"
                      className="h-full w-full"
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSaved(lesson.id)}
                    className={`absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full backdrop-blur-xs transition-colors ${
                      isSaved
                        ? 'bg-[#F20A83] text-white'
                        : 'bg-[#111111]/60 text-white hover:bg-[#111111]'
                    }`}
                    aria-label={isSaved ? 'Удалить из избранного' : 'Сохранить урок'}
                  >
                    <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
                  </button>
                </div>

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#777174]">
                      <span className="font-bold text-[#111111]">{lesson.levelLabel}</span>
                      {lesson.level === 1 && state.route?.isPreliminary && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="rounded-full bg-[#3D8B68]/15 px-2 py-0.5 text-[10px] font-bold text-[#3D8B68]">
                            Базовый пул
                          </span>
                        </>
                      )}
                      {weeks.length > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-bold text-[#F20A83]">
                            Неделя {weeks.join(', ')}
                          </span>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson.id)}
                      className="mt-1.5 block text-left text-base font-bold leading-snug text-[#111111] group-hover:text-[#F20A83]"
                    >
                      {lesson.title}
                    </button>
                    <p className="mt-1 text-xs text-[#777174] line-clamp-2">{lesson.subtitle}</p>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E7DFE2] pt-3 text-xs">
                    <div className="flex flex-col">
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          isWatched ? 'text-[#3D8B68]' : 'text-[#777174]'
                        }`}
                      >
                        {isWatched && <Check className="h-3.5 w-3.5" />}
                        {isWatched ? 'Просмотрен' : 'Не просмотрен'}
                      </span>
                      <span className={`text-[11px] font-semibold ${status.colorClass}`}>
                        {status.text}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenLesson(lesson.id)}
                      className="min-h-[38px] rounded-full bg-[#111111] px-4 text-xs font-bold text-white transition-colors hover:bg-[#F20A83]"
                    >
                      Открыть
                    </button>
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
