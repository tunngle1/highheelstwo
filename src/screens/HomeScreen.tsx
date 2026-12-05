import React from 'react';
import {
  ArrowRight,
  Film,
  MessageCircle,
  Play,
  RefreshCw,
} from 'lucide-react';
import { KRISTINA_LESSONS, LESSON_MAP, SKILL_MAP } from '../data/lessons';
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
  if (!user || !onboarding || !route) return null;

  const currentWeekPlan =
    route.weeks.find((w) => w.weekNumber === route.currentWeek) ?? route.weeks[0];
  const primaryLesson = LESSON_MAP[currentWeekPlan.assignedLessonIds[0]];

  const revisionSub = submissions.find((s) => s.status === 'revision_needed');
  const diagnosticSub = submissions.find((s) => s.type === 'diagnostic');
  const approvedCount = submissions.filter((s) => s.status === 'approved').length;
  const totalSkillGain = Object.keys(confirmedScores).reduce((sum, key) => {
    const k = key as keyof typeof confirmedScores;
    return sum + Math.max(0, (confirmedScores[k] ?? 0) - (onboarding.initialScores[k] ?? 0));
  }, 0);

  const nextAction = revisionSub
    ? {
        kicker: 'Рекомендация куратора · Повторная попытка',
        title: revisionSub.lessonId
          ? LESSON_MAP[revisionSub.lessonId]?.title || 'Доработать практику'
          : 'Доработать стартовую диагностику',
        description: revisionSub.curatorFeedback || 'Куратор оставила комментарии по видео.',
        ctaLabel: 'Открыть разбор и пересдать',
        icon: RefreshCw,
        onClick: () => {
          if (revisionSub.lessonId) onOpenLesson(revisionSub.lessonId);
          else onNavigate('schedule', 'route');
        },
      }
    : !diagnosticSub
    ? {
        kicker: 'Шаг 0 · Стартовая диагностика',
        title: 'Отправь стартовое видео куратору',
        description:
          'Короткое видео (1–1,5 мин) поможет куратору оценить базу и уточнить 12-недельный маршрут. Пока ждёшь разбор — доступны базовые уроки.',
        ctaLabel: 'Загрузить стартовое видео',
        icon: Film,
        onClick: () => onNavigate('schedule', 'route'),
      }
    : {
        kicker: `Неделя ${route.currentWeek} из 12 · ${currentWeekPlan.phase}`,
        title: primaryLesson ? primaryLesson.title : currentWeekPlan.weeklyMission,
        description: currentWeekPlan.weeklyMission,
        ctaLabel: 'Перейти к уроку недели',
        icon: Play,
        onClick: () => {
          if (primaryLesson) onOpenLesson(primaryLesson.id);
          else onNavigate('schedule', 'route');
        },
      };

  const NextActionIcon = nextAction.icon;

  return (
    <div className="space-y-5 pb-8 sm:space-y-7">
      {/* 1. FULL-BLEED EDITORIAL HERO (exact match to reference screen) */}
      <section className="relative -mx-4 overflow-hidden bg-[#0D090B] text-white sm:mx-0 sm:rounded-[24px] sm:shadow-club-floating">
        {/* Background editorial dancer photo on the right */}
        <img
          src="/assets/club/hero_dancer.jpg"
          alt="Танцовщица High Heels в розовом сценическом свете"
          className="pointer-events-none absolute top-0 right-0 h-full w-[68%] object-cover object-[center_18%] sm:w-[58%] lg:w-[54%]"
        />
        {/* Seamless dark gradient scrim for crisp left typography legibility */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #0D090B 0%, #0D090B 34%, rgba(13,9,11,0.78) 52%, rgba(13,9,11,0.12) 76%, rgba(13,9,11,0) 100%)',
          }}
        />

        <div className="relative z-10 flex min-h-[348px] flex-col justify-center px-4 py-6 sm:min-h-[430px] sm:px-9 sm:py-10">
          <div className="max-w-[235px] sm:max-w-[360px]">
            <p className="text-[11px] font-bold tracking-[0.06em] text-white/95 uppercase sm:text-xs">
              WELCOME TO THE CLUB
            </p>

            <h1 className="font-display mt-1.5 text-[54px] leading-[0.86] uppercase text-white sm:text-[74px]">
              OWN YOUR
              <br />
              POWER.
            </h1>

            <p className="mt-3 text-[13.5px] font-bold leading-[1.24] text-white sm:mt-4 sm:text-[16px]">
              Танцуй смело.
              <br />
              Двигайся свободно.
              <br />
              Будь собой.
            </p>

            <div className="mt-5 flex max-w-[214px] flex-col gap-2.5 sm:mt-6 sm:max-w-[244px]">
              <button
                type="button"
                onClick={() => onNavigate('community')}
                className="flex min-h-[44px] w-full items-center justify-center rounded-full bg-[#F20A83] px-5 text-[12px] font-extrabold tracking-[0.04em] text-white uppercase shadow-[0_6px_20px_rgba(242,10,131,0.35)] transition-transform hover:bg-[#d80774] active:scale-[0.98] sm:min-h-[48px] sm:text-[13px]"
              >
                ВОЙТИ В КЛУБ
              </button>
              <button
                type="button"
                onClick={() => onNavigate('schedule', 'route')}
                className="flex min-h-[42px] w-full items-center justify-center rounded-full border border-white/85 bg-black/35 px-4 text-[11px] font-extrabold tracking-[0.04em] text-white uppercase backdrop-blur-xs transition-colors hover:bg-white hover:text-[#111111] active:scale-[0.98] sm:min-h-[46px] sm:text-[12px]"
              >
                СМОТРЕТЬ РАСПИСАНИЕ
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE CLUB EXPERIENCE (heading + hairline + 3 portrait photo cards) */}
      <section>
        <div className="flex items-center gap-3">
          <h2 className="font-display text-[25px] leading-none uppercase text-[#111111] whitespace-nowrap sm:text-[32px]">
            THE CLUB EXPERIENCE
          </h2>
          <div className="h-px flex-1 bg-[#D8CFD2]" aria-hidden="true" />
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-4 sm:gap-4">
          {[
            {
              title: 'КЛАССЫ',
              subtitle: 'Техника и хореография',
              image: '/assets/club/card_classes.jpg',
              alt: 'Занятие High Heels в студии',
              onClick: () => onNavigate('schedule', 'lessons'),
            },
            {
              title: 'ВДОХНОВЕНИЕ',
              subtitle: 'Образы, музыка и идеи',
              image: '/assets/club/card_explore.jpg',
              alt: 'Fashion moodboard: губы, диско-шар и шпильки',
              onClick: () => onNavigate('explore'),
            },
            {
              title: 'КОМЬЮНИТИ',
              subtitle: 'Свои люди и события',
              image: '/assets/club/card_community.jpg',
              alt: 'Сообщество участниц High Heels Club',
              onClick: () => onNavigate('community'),
            },
          ].map((card) => (
            <button
              key={card.title}
              type="button"
              onClick={card.onClick}
              className="group relative aspect-[3/3.65] overflow-hidden rounded-[14px] bg-[#111111] text-left shadow-club-card transition-transform active:scale-[0.98] sm:aspect-[4/4.3] sm:rounded-[18px]"
            >
              <img
                src={card.image}
                alt={card.alt}
                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(17,17,17,0) 42%, rgba(17,17,17,0.72) 76%, rgba(17,17,17,0.94) 100%)',
                }}
              />
              <div className="absolute right-2 bottom-2 left-2 z-10 sm:right-4 sm:bottom-3.5 sm:left-4">
                <p className="font-display text-[15px] leading-[0.96] uppercase text-white sm:text-[23px]">
                  {card.title}
                </p>
                <p className="mt-0.5 text-[9.5px] font-semibold leading-tight text-white/90 sm:mt-1 sm:text-xs">
                  {card.subtitle}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. UP NEXT (header + underlined action + horizontal event strip with hot-pink arrow circle) */}
      <section>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="font-display text-[25px] leading-none uppercase text-[#111111] sm:text-[32px]">
            UP NEXT
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('schedule', 'events')}
            className="text-xs font-bold text-[#111111] underline underline-offset-4 transition-colors hover:text-[#F20A83] sm:text-sm"
          >
            Все события →
          </button>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('schedule', 'events')}
          className="mt-2.5 flex w-full items-center gap-3 rounded-[16px] border border-[#E7DFE2] bg-[#FAF7F6] p-1.5 pr-3 text-left shadow-[0_3px_14px_rgba(17,17,17,0.05)] transition-colors hover:border-[#F20A83]/50 sm:mt-3 sm:gap-4 sm:rounded-[20px] sm:p-2 sm:pr-4"
        >
          <img
            src="/assets/club/upnext_heels.jpg"
            alt="Танцовщицы на каблуках в розовом свете"
            className="h-[66px] w-[104px] shrink-0 rounded-[12px] object-cover sm:h-[84px] sm:w-[144px] sm:rounded-[14px]"
          />
          <div className="min-w-0 flex-1">
            <p className="font-display truncate text-[17px] leading-tight text-[#111111] sm:text-[22px]">
              High Heels Choreo
            </p>
            <p className="mt-0.5 truncate text-[11px] font-semibold text-[#111111] sm:text-xs">
              20 декабря, 19:00{' '}
              <span className="font-medium text-[#777174]">• Старт набора · Эфир Кристины</span>
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F20A83] text-white transition-transform sm:h-11 sm:w-11">
            <ArrowRight className="h-4 w-4 sm:h-5 sm:w-5" />
          </span>
        </button>
      </section>

      {/* 4. HOT-PINK EDITORIAL QUOTE POSTER WITH METALLIC STAR */}
      <section className="relative flex min-h-[70px] items-center overflow-hidden rounded-[16px] bg-gradient-to-r from-[#F20A83] via-[#F2168A] to-[#F73799] px-4 py-3.5 sm:min-h-[90px] sm:rounded-[20px] sm:px-7">
        <img
          src="/assets/club/banner_star.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute top-0 right-0 h-full w-24 object-cover object-right sm:w-44"
        />
        <div
          className="pointer-events-none absolute top-0 right-0 h-full w-28 sm:w-48"
          style={{
            background: 'linear-gradient(90deg, #F4218E 0%, rgba(244,33,142,0) 42%)',
          }}
        />
        <p className="font-display relative z-10 pr-16 text-[20px] leading-none uppercase text-[#111111] sm:pr-36 sm:text-[34px]">
          BE ORIGINAL. BE ICONIC. BE LEGENDARY.
        </p>
      </section>

      {/* 5. BELOW THE FOLD: Personal 12-Week Route & Curator Next Action (full club depth) */}
      <section className="grid grid-cols-1 gap-4 pt-2 lg:grid-cols-12">
        <div className="rounded-[20px] border border-[#E7DFE2] bg-white p-5 shadow-club-card lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-bold text-[#F20A83]">{nextAction.kicker}</span>
            <span className="font-mono text-[#777174] tabular-nums">
              Набор #1 · {user.cohortNumber}/{user.cohortTotal}
            </span>
          </div>
          <h3 className="font-display mt-2 text-xl uppercase text-[#111111] sm:text-2xl">
            {nextAction.title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[#777174] sm:text-sm">
            {nextAction.description}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={nextAction.onClick}
              className="flex min-h-[44px] items-center gap-2 rounded-full bg-[#111111] px-5 text-xs font-extrabold tracking-wide text-white uppercase transition-colors hover:bg-[#F20A83]"
            >
              <NextActionIcon className="h-4 w-4" />
              <span>{nextAction.ctaLabel}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenCurator('chat')}
              className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#111111] px-4 text-xs font-bold text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
            >
              <MessageCircle className="h-3.5 w-3.5" />
              <span>Чат с куратором</span>
            </button>
            {onOpenOnboarding && (
              <button
                type="button"
                onClick={onOpenOnboarding}
                className="flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#F20A83] px-4 text-xs font-bold text-[#F20A83] transition-colors hover:bg-[#F20A83] hover:text-white"
              >
                <span>Пройти онбординг</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-[20px] border border-[#E7DFE2] bg-white p-5 shadow-club-card lg:col-span-5">
          <div>
            <div className="flex items-center justify-between text-xs text-[#777174]">
              <span className="font-bold text-[#111111]">
                Маршрут · Неделя {route.currentWeek} из 12
              </span>
              <span>Фокус: {SKILL_MAP[currentWeekPlan.focusSkillId].shortName}</span>
            </div>
            <p className="mt-2 text-xs font-semibold leading-snug text-[#111111]">
              Цель: {onboarding.goal12Weeks}
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#E7DFE2] pt-3.5">
            <div>
              <p className="font-display text-2xl text-[#111111] tabular-nums">
                {watchedLessonIds.length}
                <span className="text-sm font-sans font-normal text-[#777174]">
                  /{KRISTINA_LESSONS.length}
                </span>
              </p>
              <p className="text-[11px] text-[#777174]">Уроков просмотрено</p>
            </div>
            <div>
              <p className="font-display text-2xl text-[#F20A83] tabular-nums">
                {approvedCount}
                <span className="ml-1.5 font-sans text-xs font-bold text-[#3D8B68]">
                  +{totalSkillGain} б.
                </span>
              </p>
              <p className="text-[11px] text-[#777174]">Зачтено куратором</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
