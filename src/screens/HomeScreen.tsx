import React from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  ListChecks,
  MessageCircle,
  Play,
  Users,
} from 'lucide-react';
import { PrintStar, StickerPill, StickerVariant } from '../components/EditorialAccents';
import { CLUB_EVENTS } from '../data/clubContent';
import { DIRECTIONS, LESSON_MAP, SKILL_MAP } from '../data/lessons';
import { MemberState, TabId } from '../types/club';

interface HomeScreenProps {
  state: MemberState;
  hasDraft?: boolean;
  onNavigate: (tab: TabId, subSection?: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenCurator: (mode?: 'chat' | 'studio' | 'stats') => void;
  onOpenOnboarding?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  state,
  hasDraft = false,
  onNavigate,
  onOpenLesson,
  onOpenCurator,
  onOpenOnboarding,
}) => {
  const { user, onboarding, route, submissions } = state;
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

  const directionTitle = onboarding
    ? DIRECTIONS.find((d) => d.id === onboarding.directionId)?.title ?? 'Твоё направление'
    : null;

  const currentWeekNum = route ? Math.min(4, Math.max(1, route.currentWeek)) : 1;
  const weekProgressPercent = route
    ? Math.min(100, Math.max(12, Math.round((currentWeekNum / 4) * 100)))
    : 0;

  const tasksSubtitle = !hasRoute
    ? 'Практика и рост'
    : revisionSub
    ? 'Есть разбор куратора'
    : pendingCount > 0
    ? `На проверке: ${pendingCount}`
    : `Зачтено: ${approvedCount}`;

  /* ---------- Следующий шаг (после анкеты) ---------- */
  let stepLabel = 'План недели';
  let stepTitle = 'По 2 урока каждый понедельник';
  let stepMeta = 'Открыть неделю';
  let stepIsLesson = false;
  let onStep = () => onNavigate('route');

  if (revisionSub) {
    stepLabel = 'Разбор куратора';
    stepTitle = revisionLesson ? revisionLesson.title : 'Комментарий по видео';
    stepMeta = 'Посмотри замечания и обнови видео';
    onStep = () =>
      revisionSub.lessonId ? onOpenLesson(revisionSub.lessonId) : onNavigate('route');
  } else if (currentWeekPlan?.isCheckpointWeek) {
    stepLabel = 'Контрольное задание';
    stepTitle = currentWeekPlan.checkpointTitle || 'Итоговое видео месяца';
    stepMeta = 'Куратор оценит прогресс';
  } else if (primaryLesson) {
    stepLabel = `Урок · ${SKILL_MAP[primaryLesson.skillId].shortName}`;
    stepTitle = primaryLesson.title;
    stepMeta = `${primaryLesson.durationMinutes} мин`;
    stepIsLesson = true;
    onStep = () => onOpenLesson(primaryLesson.id);
  }

  const diagnosticTitle = !diagnosticSub
    ? 'Отправь видео Точки А'
    : diagnosticSub.status === 'approved'
    ? 'Точка А подтверждена'
    : diagnosticSub.status === 'revision_needed' || diagnosticSub.status === 'more_video_needed'
    ? 'Дополни видео Точки А'
    : 'Точка А на проверке';
  const diagnosticSubtitle = !diagnosticSub
    ? 'Куратор проверит танец и уточнит маршрут'
    : diagnosticSub.status === 'approved'
    ? 'Сверка прогресса на контрольной неделе 4'
    : 'Пока ждёшь разбор, базовые уроки открыты';

  const nextEvents = CLUB_EVENTS.slice(0, 2);

  const clubSections: {
    title: string;
    subtitle: string;
    icon: typeof Play;
    iconBg: string;
    fillIcon: boolean;
    badge?: { text: string; variant: StickerVariant };
    onClick: () => void;
  }[] = [
    {
      title: 'Уроки',
      subtitle: 'Техника, хореография',
      icon: Play,
      iconBg: 'bg-[#FCD6E7] text-[#E91E78]',
      fillIcon: true,
      badge: { text: 'NEW', variant: 'lime' },
      onClick: () => onNavigate('lessons'),
    },
    {
      title: 'Задания',
      subtitle: tasksSubtitle,
      icon: ListChecks,
      iconBg: 'bg-[#E91E78] text-white',
      fillIcon: false,
      badge:
        revisionSub || pendingCount > 0
          ? { text: revisionSub ? 'РАЗБОР' : `${pendingCount}`, variant: 'pink' }
          : undefined,
      onClick: () => onNavigate('route'),
    },
    {
      title: 'Куратор',
      subtitle: 'Разбор твоих видео',
      icon: MessageCircle,
      iconBg: 'bg-[#EDE4FA] text-[#7C3AED]',
      fillIcon: false,
      onClick: () => onOpenCurator('chat'),
    },
    {
      title: 'Комьюнити',
      subtitle: 'Чат, события, записи',
      icon: Users,
      iconBg: 'bg-[#DDF868] text-[#111111]',
      fillIcon: false,
      onClick: () => onNavigate('club'),
    },
  ];

  return (
    <div className="space-y-6 pb-8 md:grid md:grid-cols-12 md:items-start md:gap-6 md:space-y-0">
      <div className="space-y-5 md:col-span-7">
        {/* 1. ГЕРОЙ: ч/б фото + розовый курсивный логотип */}
        <section className="overflow-hidden rounded-[22px] bg-[#111111] text-white">
          <div className="relative min-h-[246px] sm:min-h-[300px]">
            <img
              src="/assets/club/hero_dancer.jpg"
              alt=""
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[76%_14%] grayscale contrast-[1.12]"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(90deg, #111111 0%, rgba(17,17,17,0.85) 38%, rgba(17,17,17,0.2) 62%, rgba(17,17,17,0) 85%)',
              }}
            />
            <PrintStar
              variant="steel-six"
              className="pointer-events-none absolute top-3.5 right-5 h-7 w-7 -rotate-[20deg] drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]"
            />
            <PrintStar
              variant="leopard-starburst-pink"
              className="pointer-events-none absolute right-3 bottom-3 h-16 w-16 rotate-[14deg] drop-shadow-[0_4px_14px_rgba(233,30,120,0.45)]"
            />

            <div className="relative z-10 flex min-h-[246px] flex-col justify-center p-5 sm:min-h-[300px] sm:p-7">
              <h1 className="font-display pb-1 text-[52px] leading-[0.86] uppercase text-[#E91E78] sm:text-[64px]">
                High
                <br />
                Heels
                <br />
                Club
              </h1>
            </div>
          </div>
        </section>

        {/* 2. РОЗОВАЯ ИЗОЛЕНТА: динамический статус пути участницы (HOME-01, HOME-02) */}
        {!hasRoute ? (
          <button
            type="button"
            onClick={onOpenOnboarding}
            className="hhc-tape relative block w-full -rotate-[1.2deg] px-4 py-4 text-left transition-transform duration-100 ease-out active:scale-[0.98] sm:px-5 sm:py-5"
          >
            <PrintStar
              variant="steel-six"
              className="pointer-events-none absolute top-1.5 right-2.5 h-6 w-6 rotate-[24deg] drop-shadow-[0_0_6px_rgba(255,255,255,0.9)]"
            />
            <div className="flex items-center gap-3.5">
              <PrintStar
                variant="zebra-pink"
                className="pointer-events-none h-14 w-14 shrink-0 -rotate-[14deg] drop-shadow-[0_0_10px_rgba(255,255,255,0.95)]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-extrabold tracking-[0.06em] text-[#111111]/75 uppercase">
                  {hasDraft ? 'Анкета не завершена' : 'Твой первый шаг'}
                </p>
                <h2 className="font-display mt-0.5 pb-1 text-[32px] leading-[0.9] uppercase text-[#111111] sm:text-[38px]">
                  {hasDraft ? 'Продолжи анкету' : 'Начни свой путь'}
                </h2>
                <p className="mt-0.5 text-xs font-semibold text-[#111111]/80">
                  {hasDraft
                    ? 'Продолжи с сохранённого шага анкеты'
                    : 'ответь на вопросы, и мы подберём маршрут под твои цели'}
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white">
                <ArrowRight className="h-5 w-5" />
              </span>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onNavigate('route')}
            className="hhc-tape relative block w-full -rotate-[1.2deg] px-4 py-4 text-left transition-transform duration-100 ease-out active:scale-[0.98] sm:px-5 sm:py-5"
          >
            <PrintStar
              variant="steel-six"
              className="pointer-events-none absolute top-1.5 right-2.5 h-6 w-6 rotate-[24deg] drop-shadow-[0_0_6px_rgba(255,255,255,0.9)]"
            />
            <div className="flex items-center gap-3.5">
              <PrintStar
                variant="zebra-pink"
                className="pointer-events-none h-14 w-14 shrink-0 -rotate-[14deg] drop-shadow-[0_0_10px_rgba(255,255,255,0.95)]"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[11px] font-extrabold tracking-[0.06em] text-[#111111]/75 uppercase">
                  Твой путь · {directionTitle}
                </p>
                <h2 className="font-display mt-0.5 pb-1 text-[32px] leading-[0.9] uppercase text-[#111111] sm:text-[38px]">
                  {!diagnosticSub ? (
                    <>
                      Зафиксируй
                      <br />
                      точку А
                    </>
                  ) : diagnosticSub.status === 'more_video_needed' ? (
                    <>
                      Нужно ещё
                      <br />
                      видео
                    </>
                  ) : (diagnosticSub.status === 'submitted' ||
                      diagnosticSub.status === 'in_review') &&
                    route!.isPreliminary ? (
                    <>
                      Точка А
                      <br />
                      на проверке
                    </>
                  ) : currentWeekPlan?.isCheckpointWeek ? (
                    <>
                      Неделя {currentWeekNum} из 4
                      <br />
                      контроль
                    </>
                  ) : (
                    <>
                      Неделя {currentWeekNum}
                      <br />
                      из 4
                    </>
                  )}
                </h2>
                {(!diagnosticSub ||
                  diagnosticSub.status === 'more_video_needed' ||
                  ((diagnosticSub.status === 'submitted' ||
                    diagnosticSub.status === 'in_review') &&
                    route!.isPreliminary)) && (
                  <p className="mt-0.5 text-xs font-semibold text-[#111111]/80">
                    {!diagnosticSub
                      ? 'Ожидается видео точки А · предварительный план готов'
                      : diagnosticSub.status === 'more_video_needed'
                      ? 'Загрузи дополнительное видео для куратора'
                      : 'Проверяется куратором · предварительный маршрут открыт'}
                  </p>
                )}
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#111111] text-white">
                <ArrowRight className="h-5 w-5" />
              </span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#111111]/15">
              <div
                className="h-full rounded-full bg-[#111111]"
                style={{ width: `${weekProgressPercent}%` }}
              />
            </div>
          </button>
        )}

        {/* 3. СЛЕДУЮЩИЙ ШАГ (после анкеты) */}
        {hasRoute && (
          <section>
            <h2 className="font-display text-[24px] leading-none uppercase text-[#111111]">
              Следующий шаг
            </h2>
            <div className="mt-3 divide-y divide-[#EAE3E6] overflow-hidden rounded-[16px] border border-[#EAE3E6] bg-white">
              <button
                type="button"
                onClick={onStep}
                className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors active:bg-[#FAF8F6]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#111111] text-[#111111]">
                  {stepIsLesson ? (
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#E91E78]">{stepLabel}</span>
                    {stepIsLesson && (
                      <StickerPill variant="lime" size="xs">
                        NEW
                      </StickerPill>
                    )}
                  </span>
                  <span className="block truncate text-[14px] font-extrabold text-[#111111]">
                    {stepTitle}
                  </span>
                  <span className="block text-[12px] text-[#6F686C]">{stepMeta}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#111111]" />
              </button>

              {!revisionSub && !currentWeekPlan?.isCheckpointWeek && secondaryLesson && (
                <button
                  type="button"
                  onClick={() => onOpenLesson(secondaryLesson.id)}
                  className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors active:bg-[#FAF8F6]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EAE3E6] text-[#6F686C]">
                    <Play className="ml-0.5 h-4 w-4" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-[#111111]">
                      {secondaryLesson.title}
                    </span>
                    <span className="block text-[12px] text-[#6F686C]">
                      {secondaryLesson.durationMinutes} мин · второй урок недели
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigate('route')}
                className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors active:bg-[#FAF8F6] ${
                  !diagnosticSub ? 'bg-[#FCD6E7]/45' : ''
                }`}
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#111111] text-[11px] font-extrabold text-white">
                  A
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="truncate text-[14px] font-bold text-[#111111]">
                      {diagnosticTitle}
                    </span>
                    {!diagnosticSub && (
                      <StickerPill variant="pink" size="xs">
                        ТОЧКА А
                      </StickerPill>
                    )}
                  </span>
                  <span className="block truncate text-[12px] text-[#6F686C]">
                    {diagnosticSubtitle}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
              </button>
            </div>
          </section>
        )}
      </div>

      <div className="space-y-6 md:col-span-5">
        {/* 4. ВНУТРИ КЛУБА */}
        <section>
          <h2 className="font-display text-[24px] leading-none uppercase text-[#111111]">
            Внутри клуба
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2.5">
            {clubSections.map(({ title, subtitle, icon: Icon, iconBg, fillIcon, badge, onClick }) => (
              <button
                key={title}
                type="button"
                onClick={onClick}
                className="relative flex items-start gap-2.5 rounded-[16px] border border-[#111111]/15 bg-white px-3 py-3 text-left transition-transform duration-100 ease-out active:scale-[0.97]"
              >
                {badge && (
                  <StickerPill
                    variant={badge.variant}
                    size="xs"
                    className="absolute -top-2 right-2.5"
                  >
                    {badge.text}
                  </StickerPill>
                )}
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] ${iconBg}`}
                >
                  <Icon
                    className="h-[17px] w-[17px]"
                    strokeWidth={1.9}
                    fill={fillIcon ? 'currentColor' : 'none'}
                  />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-extrabold leading-tight text-[#111111]">
                    {title}
                  </span>
                  <span className="mt-0.5 block text-[11.5px] leading-snug text-[#6F686C]">
                    {subtitle}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* 5. БЛИЖАЙШИЕ СОБЫТИЯ */}
        {nextEvents.length > 0 && (
          <section>
            <button
              type="button"
              onClick={() => onNavigate('club', 'events')}
              className="hhc-tape flex w-full rotate-[0.8deg] items-center justify-between px-4 py-2 text-left transition-transform duration-100 ease-out active:scale-[0.98]"
            >
              <span className="font-display pb-0.5 text-[22px] leading-none uppercase text-[#111111]">
                Ближайшие события
              </span>
              <ArrowRight className="h-5 w-5 text-[#111111]" />
            </button>

            <div className="mt-3 divide-y divide-[#EAE3E6] overflow-hidden rounded-[16px] border border-[#EAE3E6] bg-white">
              {nextEvents.map((event, idx) => (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => onNavigate('club', 'events')}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors active:bg-[#FAF8F6]"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] ${
                      idx % 2 === 0
                        ? 'bg-[#FCD6E7]/85 text-[#E91E78]'
                        : 'bg-[#EDE4FA] text-[#7C3AED]'
                    }`}
                  >
                    <Calendar className="h-[17px] w-[17px]" strokeWidth={1.85} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-[#111111]">
                      {event.title}
                    </span>
                    <span className="block truncate text-[12px] text-[#6F686C]">
                      {event.dayNumber} {event.monthShort?.toLowerCase()}, {event.time} · запись в клубе
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#111111]" />
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
