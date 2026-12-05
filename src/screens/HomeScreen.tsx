import React from 'react';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Compass,
  Film,
  MessageCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import { CLUB_EVENTS } from '../data/clubContent';
import { DIRECTIONS, KRISTINA_LESSONS, LESSON_MAP, SKILL_MAP } from '../data/lessons';
import { DANCER_LEVELS } from '../engine/levelEngine';
import { MemberState, TabId } from '../types/club';

interface HomeScreenProps {
  state: MemberState;
  onNavigate: (tab: TabId, subSection?: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenCurator: (mode?: 'chat' | 'studio') => void;
  onOpenOnboarding?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  state,
  onNavigate,
  onOpenLesson,
  onOpenCurator,
  onOpenOnboarding,
}) => {
  const { user, onboarding, route, submissions, watchedLessonIds, confirmedScores } = state;
  if (!user) return null;

  const hasRoute = Boolean(onboarding && route);
  const currentWeekPlan = route
    ? route.weeks.find((w) => w.weekNumber === route.currentWeek) ?? route.weeks[0]
    : null;
  const primaryLesson = currentWeekPlan ? LESSON_MAP[currentWeekPlan.assignedLessonIds[0]] : null;

  const diagnosticSub = submissions.find((s) => s.type === 'diagnostic');
  const revisionSub = submissions.find((s) => s.status === 'revision_needed');
  const pendingCount = submissions.filter(
    (s) => s.status === 'in_review' || s.status === 'submitted'
  ).length;
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;

  const totalSkillGain = onboarding
    ? Object.keys(confirmedScores).reduce((sum, key) => {
        const k = key as keyof typeof confirmedScores;
        return sum + Math.max(0, (confirmedScores[k] ?? 0) - (onboarding.initialScores[k] ?? 0));
      }, 0)
    : 0;

  const activeDirectionTitle = onboarding
    ? DIRECTIONS.find((d) => d.id === onboarding.directionId)?.title ?? 'Персональный вектор'
    : null;

  const nextEvent = CLUB_EVENTS[0];

  const handleHeroCta = () => {
    if (!hasRoute) {
      onOpenOnboarding?.();
      return;
    }
    if (revisionSub?.lessonId) {
      onOpenLesson(revisionSub.lessonId);
      return;
    }
    if (primaryLesson) {
      onOpenLesson(primaryLesson.id);
      return;
    }
    onNavigate('schedule', 'route');
  };

  const practiceSubtitle = !hasRoute
    ? 'Станут доступны после выбора вектора'
    : revisionSub
    ? 'Есть правка куратора — пересдать'
    : pendingCount > 0
    ? `На проверке у куратора: ${pendingCount}`
    : !diagnosticSub
    ? 'Отправь стартовое видео (1–1,5 мин)'
    : `Зачтено практик: ${approvedCount}`;

  return (
    <div className="space-y-5 pb-10 sm:space-y-6">
      {/* 1. COLLECTED EDITORIAL HERO (Single focal photo, clear hierarchy) */}
      <section className="relative overflow-hidden rounded-[24px] bg-[#100F11] text-white shadow-club-floating">
        <img
          src="/assets/club/hero_dancer.jpg"
          alt="High Heels Club"
          className="pointer-events-none absolute top-0 right-0 h-full w-[58%] object-cover object-[center_18%] opacity-85 sm:w-[50%]"
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #100F11 0%, #100F11 40%, rgba(16,15,17,0.82) 62%, rgba(16,15,17,0.18) 100%)',
          }}
        />

        <div className="relative z-10 flex min-h-[264px] flex-col justify-between px-5 py-6 sm:min-h-[320px] sm:px-8 sm:py-8">
          <p className="font-mono text-[10.5px] font-semibold tracking-[0.14em] text-[#F2B6CC] uppercase">
            НАБОР #1 · {user.cohortNumber}/{user.cohortTotal}
          </p>

          <div className="my-auto max-w-[248px] py-4 sm:max-w-[380px]">
            <h1 className="font-display text-[32px] leading-[0.94] tracking-[-0.025em] uppercase text-white sm:text-[48px]">
              HIGH HEELS
              <br />
              <span className="text-[#F2B6CC]">CLUB</span>
            </h1>
            <p className="mt-2.5 text-[13px] font-medium leading-snug text-white/80 sm:text-[15px]">
              Твоя техника, пластика и уверенность на каблуках в одном пространстве.
            </p>
          </div>

          <div>
            <button
              type="button"
              onClick={handleHeroCta}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#D62868] px-5 text-xs font-extrabold tracking-[0.04em] text-white uppercase transition-colors hover:bg-[#b81f57] active:scale-[0.98]"
            >
              <span>
                {!hasRoute
                  ? 'Определить мой вектор'
                  : revisionSub
                  ? 'Открыть разбор куратора'
                  : `Продолжить неделю ${route!.currentWeek}`}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 2. PERSONAL VECTOR / ONBOARDING INVITATION BLOCK */}
      {!hasRoute ? (
        <section className="editorial-paper-grid rounded-[24px] border border-[#100F11]/12 bg-[#F2B6CC]/55 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="max-w-lg">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#100F11] px-3 py-1 text-[10.5px] font-bold tracking-wider text-[#F2B6CC] uppercase">
                <Sparkles className="h-3 w-3" />
                <span>Персональный путь · 12 недель</span>
              </div>
              <h2 className="font-display mt-3 text-[22px] leading-[1.06] uppercase text-[#100F11] sm:text-[26px]">
                Определи свой личный вектор
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#100F11]/80 sm:text-sm">
                Выбери, кем хочешь стать в танце, отметь цели и оцени 6 навыков — мы подберём
                уроки под твой уровень, а куратор уточнит маршрут после диагностики.
              </p>
            </div>

            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#100F11] px-6 text-xs font-extrabold tracking-wide text-white uppercase transition-colors hover:bg-[#D62868] active:scale-[0.98]"
              >
                <span>Сформировать путь</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="editorial-paper-grid rounded-[24px] border border-[#100F11]/12 bg-[#F2B6CC]/38 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="font-mono text-[10.5px] font-bold tracking-wider text-[#D62868] uppercase">
                ТВОЙ ВЕКТОР · УР. {route!.baseLevel} ({DANCER_LEVELS[route!.baseLevel].label})
              </p>
              <h2 className="font-display mt-1 text-xl uppercase text-[#100F11] sm:text-2xl">
                {activeDirectionTitle}
              </h2>
              {currentWeekPlan && (
                <p className="mt-1 text-xs font-medium text-[#100F11]/75">
                  Неделя {route!.currentWeek} из 12 · Фокус:{' '}
                  <strong>{SKILL_MAP[currentWeekPlan.focusSkillId].name}</strong>
                </p>
              )}
            </div>

            <div className="flex items-center gap-4 rounded-2xl bg-white/85 px-4 py-2.5 text-xs">
              <div>
                <p className="font-display text-lg text-[#100F11] tabular-nums">
                  {watchedLessonIds.length}
                  <span className="font-sans text-xs font-normal text-[#6E6A6D]">
                    /{KRISTINA_LESSONS.length}
                  </span>
                </p>
                <p className="text-[10.5px] text-[#6E6A6D]">Уроков</p>
              </div>
              <div className="h-7 w-px bg-[#E6E1E3]" />
              <div>
                <p className="font-display text-lg text-[#D62868] tabular-nums">
                  {approvedCount}
                  <span className="ml-1 font-sans text-[11px] font-bold text-[#3D8B68]">
                    +{totalSkillGain}
                  </span>
                </p>
                <p className="text-[10.5px] text-[#6E6A6D]">Зачтено</p>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate('schedule', 'route')}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#100F11] px-5 text-xs font-extrabold tracking-wide text-white uppercase transition-colors hover:bg-[#D62868]"
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Открыть маршрут</span>
            </button>
            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-[#100F11]/25 bg-white/85 px-4 text-xs font-bold text-[#100F11] transition-colors hover:border-[#D62868] hover:text-[#D62868]"
              >
                <span>Обновить вектор</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* 3. CLUB ECOSYSTEM 2x2 GRID (Pure typography + icons, zero photo clutter) */}
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[18px] uppercase text-[#100F11] sm:text-[22px]">
            РАЗДЕЛЫ КЛУБА
          </h2>
          <span className="text-xs font-medium text-[#6E6A6D]">Всё в одном месте</span>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('schedule', 'lessons')}
            className="flex flex-col justify-between rounded-[20px] border border-[#E6E1E3] bg-white p-4 text-left shadow-club-card transition-colors hover:border-[#D62868]/60 active:scale-[0.99]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F5F4] text-[#100F11]">
              <BookOpen className="h-4 w-4" />
            </span>
            <div className="mt-4">
              <p className="text-sm font-extrabold text-[#100F11]">Уроки</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[#6E6A6D]">
                {hasRoute ? '18 классов · 6 уроков/мес' : '6 базовых уроков уже открыто'}
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              if (revisionSub?.lessonId) onOpenLesson(revisionSub.lessonId);
              else onNavigate('schedule', 'route');
            }}
            className="flex flex-col justify-between rounded-[20px] border border-[#E6E1E3] bg-white p-4 text-left shadow-club-card transition-colors hover:border-[#D62868]/60 active:scale-[0.99]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F2B6CC]/45 text-[#D62868]">
              <Film className="h-4 w-4" />
            </span>
            <div className="mt-4">
              <p className="text-sm font-extrabold text-[#100F11]">Задания и разбор</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[#6E6A6D]">{practiceSubtitle}</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('schedule', 'events')}
            className="flex flex-col justify-between rounded-[20px] border border-[#E6E1E3] bg-white p-4 text-left shadow-club-card transition-colors hover:border-[#D62868]/60 active:scale-[0.99]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F5F4] text-[#100F11]">
              <Calendar className="h-4 w-4" />
            </span>
            <div className="mt-4">
              <p className="text-sm font-extrabold text-[#100F11]">События и записи</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[#6E6A6D]">
                Встречи набора, эфиры и подкасты
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('community')}
            className="flex flex-col justify-between rounded-[20px] border border-[#E6E1E3] bg-white p-4 text-left shadow-club-card transition-colors hover:border-[#D62868]/60 active:scale-[0.99]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F5F4] text-[#100F11]">
              <Users className="h-4 w-4" />
            </span>
            <div className="mt-4">
              <p className="text-sm font-extrabold text-[#100F11]">Комьюнити</p>
              <p className="mt-0.5 text-[11.5px] leading-snug text-[#6E6A6D]">
                Чат набора и поддержка куратора
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* 4. COMPACT UPCOMING EVENT & CURATOR BRIDGE */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[18px] uppercase text-[#100F11] sm:text-[22px]">
            БЛИЖАЙШЕЕ В КЛУБЕ
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('schedule', 'events')}
            className="text-xs font-bold text-[#100F11] underline underline-offset-4 hover:text-[#D62868]"
          >
            Все события →
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('schedule', 'events')}
          className="flex w-full items-center gap-3.5 rounded-[20px] border border-[#E6E1E3] bg-white p-3.5 text-left shadow-club-card transition-colors hover:border-[#D62868]/60"
        >
          <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#100F11] text-white">
            <span className="text-[9px] font-bold text-[#F2B6CC] uppercase">{nextEvent.dayShort}</span>
            <span className="font-mono text-sm font-bold leading-none tabular-nums">
              {nextEvent.dayNumber}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-[#100F11]">{nextEvent.title}</p>
            <p className="mt-0.5 truncate text-xs text-[#6E6A6D]">
              {nextEvent.dateLabel}, {nextEvent.time} · запись в клубе
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#D62868] text-white">
            <ArrowRight className="h-4 w-4" />
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenCurator('chat')}
          className="flex min-h-[52px] w-full items-center justify-between rounded-[20px] border border-[#E6E1E3] bg-[#F7F5F4] px-4 py-3 text-left transition-colors hover:border-[#100F11]/40"
        >
          <div className="flex items-center gap-3 min-w-0">
            <MessageCircle className="h-4 w-4 shrink-0 text-[#D62868]" />
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#100F11]">
                Чат с куратором ({user.curatorName})
              </p>
              <p className="truncate text-[11px] text-[#6E6A6D]">
                Вопросы по урокам, каблукам и видео-разборам
              </p>
            </div>
          </div>
          <span className="text-xs font-bold text-[#D62868] shrink-0">Открыть</span>
        </button>
      </section>
    </div>
  );
};
