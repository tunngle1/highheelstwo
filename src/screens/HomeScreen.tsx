import React from 'react';
import {
  ArrowRight,
  Award,
  Calendar,
  Compass,
  MessageCircle,
  PlayCircle,
  Sparkles,
  Users,
} from 'lucide-react';
import { CLUB_EVENTS } from '../data/clubContent';
import { DIRECTIONS, LESSON_MAP, SKILL_MAP } from '../data/lessons';
import { DANCER_LEVELS } from '../engine/levelEngine';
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
      ? LESSON_MAP[currentWeekPlan.assignedLessonIds[0]]
      : null;

  const diagnosticSub = submissions.find((s) => s.type === 'diagnostic');
  const revisionSub = submissions.find((s) => s.status === 'revision_needed');
  const pendingCount = submissions.filter(
    (s) => s.status === 'in_review' || s.status === 'submitted'
  ).length;
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;

  const activeDirectionTitle = onboarding
    ? DIRECTIONS.find((d) => d.id === onboarding.directionId)?.title ?? 'Личный вектор'
    : null;

  const nextEvent = CLUB_EVENTS[0];

  const handleVectorBannerAction = () => {
    if (!hasRoute) {
      onOpenOnboarding?.();
      return;
    }
    if (revisionSub?.lessonId) {
      onOpenLesson(revisionSub.lessonId);
      return;
    }
    if (currentWeekPlan?.isCheckpointWeek || !diagnosticSub) {
      onNavigate('route');
      return;
    }
    if (primaryLesson) {
      onOpenLesson(primaryLesson.id);
      return;
    }
    onNavigate('route');
  };

  const practiceSubtitle = !hasRoute
    ? 'Точка А/Б и практика'
    : revisionSub
    ? 'Есть разбор куратора'
    : pendingCount > 0
    ? `На проверке: ${pendingCount}`
    : !diagnosticSub
    ? 'Загрузи видео Точки А'
    : `Зачтено: ${approvedCount}`;

  return (
    <div className="space-y-4 pb-8 sm:space-y-5">
      {/* 1. SUPERSTAR BACKSTAGE B&W HERO CARD (Strictly collected, single portrait) */}
      <section className="overflow-hidden rounded-[24px] bg-[#111111] text-white shadow-club-floating">
        <div className="relative min-h-[246px] sm:min-h-[280px]">
          <img
            src="/assets/club/hero_dancer.jpg"
            alt="High Heels Club"
            className="pointer-events-none absolute top-0 right-0 h-full w-[58%] object-cover object-[center_18%] grayscale contrast-125 sm:w-[50%]"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, #111111 0%, #111111 40%, rgba(17,17,17,0.8) 62%, rgba(17,17,17,0.16) 100%)',
            }}
          />

          <div className="relative z-10 flex min-h-[246px] flex-col justify-between px-5 py-5 sm:min-h-[280px] sm:px-7 sm:py-7">
            <p className="font-mono text-[10px] font-semibold tracking-[0.14em] text-[#FCD6E7] uppercase">
              НАБОР #1 · МЕСТО {user.cohortNumber}/{user.cohortTotal}
            </p>

            <div className="my-auto max-w-[235px] py-3 sm:max-w-[360px]">
              <h1 className="font-display text-[40px] leading-[0.88] uppercase text-[#E91E78] sm:text-[54px]">
                HIGH
                <br />
                HEELS
                <br />
                CLUB
              </h1>
              <p className="mt-3 text-[11.5px] font-bold tracking-[0.04em] leading-snug text-white/90 uppercase sm:text-xs">
                Танец. Развитие.
                <br />
                Сообщество. Выступления.
              </p>
            </div>
          </div>
        </div>

        {/* Crisp hot-pink bottom ticker bar */}
        <div className="flex items-center justify-between bg-[#E91E78] px-4 py-2 text-[10px] font-extrabold tracking-[0.1em] text-white uppercase">
          <span className="truncate">
            ★ ПН: 2 НОВЫХ УРОКА ★ НЕДЕЛЯ 4: КОНТРОЛЬНОЕ ЗАДАНИЕ ★ СТАРТ {user.launchDateLabel}
          </span>
        </div>
      </section>

      {/* 2. PROMINENT PINK TAPE VECTOR CTA BANNER */}
      {!hasRoute ? (
        <section className="pink-tape p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold tracking-[0.12em] text-[#111111]/75 uppercase">
                ТВОЯ ТОЧКА СТАРТА
              </p>
              <h2 className="font-display mt-1 text-[27px] leading-[0.94] uppercase text-[#111111] sm:text-[32px]">
                ОПРЕДЕЛИ СВОЙ ВЕКТОР
              </h2>
              <p className="mt-1.5 max-w-md text-xs font-semibold leading-snug text-[#111111]/80">
                Выбери роль в танце, цели и уровень — куратор настроит программу под тебя.
              </p>
            </div>

            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white shadow-club-card transition-transform hover:bg-[#E91E78] active:scale-95"
                aria-label="Определить личный вектор"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="pink-tape p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-bold tracking-[0.1em] text-[#E91E78] uppercase">
                ВЕКТОР · {activeDirectionTitle} · УР. {route!.baseLevel} ({DANCER_LEVELS[route!.baseLevel].label})
              </p>
              <h2 className="font-display mt-1 text-[25px] leading-[0.96] uppercase text-[#111111] sm:text-[30px]">
                {currentWeekPlan?.isCheckpointWeek
                  ? `НЕДЕЛЯ ${route!.currentWeek}: КОНТРОЛЬ`
                  : `НЕДЕЛЯ ${route!.currentWeek} ИЗ 12`}
              </h2>
              <p className="mt-1 text-xs font-semibold text-[#111111]/80">
                {currentWeekPlan
                  ? currentWeekPlan.isCheckpointWeek
                    ? currentWeekPlan.checkpointTitle
                    : `Фокус: ${SKILL_MAP[currentWeekPlan.focusSkillId].name} · ${currentWeekPlan.unlockDateLabel}`
                  : 'Персональный маршрут активен'}
              </p>
            </div>

            <button
              type="button"
              onClick={handleVectorBannerAction}
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white shadow-club-card transition-transform hover:bg-[#E91E78] active:scale-95"
              aria-label="Перейти к следующему шагу"
            >
              <ArrowRight className="h-5 w-5" />
            </button>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#111111]/10 pt-2.5 text-[11px] font-bold text-[#111111]/80">
            <span>
              Просмотрено уроков: {watchedLessonIds.length} · Зачтено работ: {approvedCount}
            </span>
            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="inline-flex items-center gap-1 text-[#111111] underline underline-offset-4 hover:text-[#E91E78]"
              >
                <Sparkles className="h-3 w-3" />
                <span>Обновить вектор</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* 3. CLEAN 2x2 ECOSYSTEM GRID («ВНУТРИ КЛУБА») */}
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[22px] uppercase text-[#111111] sm:text-[26px]">
            ВНУТРИ КЛУБА
          </h2>
          <span className="text-[11px] font-semibold text-[#6F686C]">{user.tariffLabel.split('·')[0]}</span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('lessons')}
            className="hhc-card flex flex-col justify-between p-4 text-left shadow-club-card transition-colors hover:border-[#E91E78]/50 active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FAF8F6] border border-[#EAE3E6] text-[#111111]">
                <PlayCircle className="h-4 w-4" />
              </span>
              <p className="text-sm font-extrabold text-[#111111]">Уроки</p>
            </div>
            <p className="mt-2.5 text-[11.5px] leading-snug text-[#6F686C]">
              По 2 урока в ПН, хорео и рутины
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('route')}
            className="hhc-card flex flex-col justify-between p-4 text-left shadow-club-card transition-colors hover:border-[#E91E78]/50 active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FCD6E7]/70 text-[#E91E78]">
                <Compass className="h-4 w-4" />
              </span>
              <p className="text-sm font-extrabold text-[#111111]">Задания</p>
            </div>
            <p className="mt-2.5 text-[11.5px] leading-snug text-[#6F686C]">{practiceSubtitle}</p>
          </button>

          <button
            type="button"
            onClick={() => onOpenCurator('chat')}
            className="hhc-card flex flex-col justify-between p-4 text-left shadow-club-card transition-colors hover:border-[#E91E78]/50 active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FAF8F6] border border-[#EAE3E6] text-[#111111]">
                <MessageCircle className="h-4 w-4" />
              </span>
              <p className="text-sm font-extrabold text-[#111111]">Куратор</p>
            </div>
            <p className="mt-2.5 truncate text-[11.5px] leading-snug text-[#6F686C]">
              {user.curatorName} · разбор видео
            </p>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('club')}
            className="hhc-card flex flex-col justify-between p-4 text-left shadow-club-card transition-colors hover:border-[#E91E78]/50 active:scale-[0.99]"
          >
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FAF8F6] border border-[#EAE3E6] text-[#111111]">
                <Users className="h-4 w-4" />
              </span>
              <p className="text-sm font-extrabold text-[#111111]">Комьюнити</p>
            </div>
            <p className="mt-2.5 text-[11.5px] leading-snug text-[#6F686C]">
              Лента, записи и чат набора
            </p>
          </button>
        </div>
      </section>

      {/* 4. UPCOMING EVENT CARD («БЛИЖАЙШЕЕ») */}
      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between">
          <h2 className="font-display text-[22px] uppercase text-[#111111] sm:text-[26px]">
            БЛИЖАЙШЕЕ
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('club', 'events')}
            className="text-xs font-bold text-[#111111] underline underline-offset-4 hover:text-[#E91E78]"
          >
            Все события →
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('club', 'events')}
          className="hhc-card flex w-full items-center gap-3.5 p-3.5 text-left shadow-club-card transition-colors hover:border-[#E91E78]/50"
        >
          <div className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-2xl bg-[#E91E78] text-white">
            <span className="text-[9px] font-bold uppercase opacity-90">
              {nextEvent.monthShort || 'ДЕК'}
            </span>
            <span className="font-mono text-sm font-bold leading-none tabular-nums">
              {nextEvent.dayNumber}
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold text-[#111111]">{nextEvent.title}</p>
            <p className="mt-0.5 truncate text-xs text-[#6F686C]">
              {nextEvent.dateLabel}, {nextEvent.time} · запись сохраним в клубе
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white">
            <ArrowRight className="h-4 w-4" />
          </span>
        </button>

        {hasRoute && (
          <button
            type="button"
            onClick={() => onNavigate('route')}
            className="hhc-card flex min-h-[50px] w-full items-center justify-between px-4 py-3 text-left transition-colors hover:border-[#E91E78]/50"
          >
            <div className="flex items-center gap-3 min-w-0">
              <Award className="h-4 w-4 shrink-0 text-[#E91E78]" />
              <div className="min-w-0">
                <p className="truncate text-xs font-bold text-[#111111]">
                  Диагностика по дисциплинам (Точка А → Точка Б)
                </p>
                <p className="truncate text-[11px] text-[#6F686C]">
                  {diagnosticSub
                    ? 'Точка А загружена · следи за ростом к 4-й и 12-й неделе'
                    : 'Отправь видеозадание Точки А для настройки маршрута'}
                </p>
              </div>
            </div>
            <Calendar className="h-4 w-4 shrink-0 text-[#6F686C]" />
          </button>
        )}
      </section>
    </div>
  );
};
