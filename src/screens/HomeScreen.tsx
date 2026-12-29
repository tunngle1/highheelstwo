import React from 'react';
import {
  ArrowRight,
  Calendar,
  ChevronRight,
  Lock,
  MessageCircle,
  Play,
  Users,
} from 'lucide-react';
import { PrintStar, StickerPill, StickerVariant } from '../components/EditorialAccents';
import { DIRECTIONS, SKILL_MAP } from '../data/lessons';
import { resolveCatalogLesson } from '../engine/routeEngine';
import { Lesson, MemberState, TabId } from '../types/club';

interface HomeScreenProps {
  state: MemberState;
  catalogLessons?: Lesson[];
  hasDraft?: boolean;
  onNavigate: (tab: TabId, subSection?: string) => void;
  onOpenLesson: (lessonId: string) => void;
  onOpenCurator: (mode?: 'chat' | 'studio' | 'stats') => void;
  onOpenOnboarding?: () => void;
  onOpenPointAUpload?: () => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  state,
  catalogLessons,
  hasDraft = false,
  onNavigate,
  onOpenLesson,
  onOpenOnboarding,
  onOpenPointAUpload,
}) => {
  const { user, onboarding, route, submissions } = state;
  if (!user) return null;

  const findLesson = (id?: string) => {
    if (!id) return null;
    return resolveCatalogLesson(id, catalogLessons);
  };

  const isFullAccess = Boolean(
    (user.staffRole && user.staffRole !== 'member') ||
      user.studentTestAccessEnabled ||
      user.manualAccessGranted
  );
  const hasRoute = Boolean(onboarding && route);
  const isPreLaunch = isFullAccess ? false : Boolean(user.isPreLaunch);
  const lessonsStartLabel = user.lessonsStartLabel || user.cohortStartLabel || '11 января';
  const isRouteConfirmed = Boolean(
    route && route.methodologyStatus === 'curator_confirmed' && !route.isPreliminary
  );
  const canOpenLessons = isFullAccess || (!isPreLaunch && isRouteConfirmed);
  const canOpenChoreography = isFullAccess || !isPreLaunch;
  const choreographyLessons = (catalogLessons || []).filter(
    (l) => l.accessType === 'choreography'
  );

  const currentWeekPlan = route
    ? route.weeks.find((w) => w.weekNumber === route.currentWeek) ?? route.weeks[0]
    : null;

  const primaryLesson =
    currentWeekPlan && !currentWeekPlan.isCheckpointWeek && currentWeekPlan.assignedLessonIds[0]
      ? findLesson(currentWeekPlan.assignedLessonIds[0])
      : null;
  const secondaryLesson =
    currentWeekPlan && !currentWeekPlan.isCheckpointWeek && currentWeekPlan.assignedLessonIds[1]
      ? findLesson(currentWeekPlan.assignedLessonIds[1])
      : null;

  const diagnosticSub = submissions.find((s) => s.type === 'diagnostic');
  const revisionSub = submissions.find(
    (s) => s.status === 'revision_needed' || s.status === 'more_video_needed'
  );
  const revisionLesson = revisionSub?.lessonId ? findLesson(revisionSub.lessonId) : null;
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
      canOpenLessons && revisionSub.lessonId
        ? onOpenLesson(revisionSub.lessonId)
        : onNavigate('route');
  } else if (currentWeekPlan?.isCheckpointWeek) {
    stepLabel = 'Контрольное задание';
    stepTitle = currentWeekPlan.checkpointTitle || 'Итоговое видео месяца';
    stepMeta = 'Куратор оценит прогресс';
  } else if (primaryLesson) {
    stepLabel = `Урок · ${SKILL_MAP[primaryLesson.skillId].shortName}`;
    stepTitle = primaryLesson.title;
    stepMeta = canOpenLessons
      ? `${primaryLesson.durationMinutes} мин`
      : isPreLaunch
      ? `Откроется ${lessonsStartLabel}`
      : 'Откроется после проверки Точки А';
    stepIsLesson = true;
    onStep = () => (canOpenLessons ? onOpenLesson(primaryLesson.id) : onNavigate('route'));
  } else if (currentWeekPlan && !currentWeekPlan.isCheckpointWeek) {
    stepLabel = `Неделя ${currentWeekPlan.weekNumber}`;
    stepTitle = `${SKILL_MAP[currentWeekPlan.focusSkillId].name} и ${SKILL_MAP[currentWeekPlan.secondarySkillId].name}`;
    stepMeta = isPreLaunch
      ? `Откроется ${lessonsStartLabel}`
      : 'Уроки появятся после публикации в клубе';
    onStep = () => onNavigate('route');
  }

  const diagnosticTitle = !diagnosticSub
    ? 'Отправь видео Точки А'
    : diagnosticSub.status === 'approved'
    ? 'Точка А подтверждена'
    : diagnosticSub.status === 'revision_needed' || diagnosticSub.status === 'more_video_needed'
    ? 'Дополни видео Точки А'
    : 'Точка А на проверке';
  const diagnosticSubtitle = !diagnosticSub
    ? 'Куратор проверит танец и подтвердит маршрут'
    : diagnosticSub.status === 'approved'
    ? 'Сверка прогресса на контрольной неделе 4'
    : 'Куратор проверит видео и подтвердит доступ к урокам';

  const needsPointAUpload =
    !diagnosticSub ||
    diagnosticSub.status === 'more_video_needed' ||
    diagnosticSub.status === 'revision_needed';
  const openPointA = () => {
    if (needsPointAUpload && onOpenPointAUpload) {
      onOpenPointAUpload();
      return;
    }
    onNavigate('route');
  };

  const pointBSub = submissions.find((s) => s.type === 'point_b');
  const nextMilestone = !hasRoute
    ? {
        title: hasDraft ? 'Заверши анкету' : 'Старт онбординга',
        subtitle: hasDraft
          ? 'Продолжи с сохранённого шага анкеты'
          : 'Расскажи о своих целях в танце и оцени навыки',
        badge: 'Старт',
        onClick: () => (onOpenOnboarding ? onOpenOnboarding() : onNavigate('route')),
      }
    : needsPointAUpload
    ? {
        title: !diagnosticSub ? 'Загрузка точки А' : 'Повторная загрузка точки А',
        subtitle: !diagnosticSub
          ? 'Отправь 2 коротких видео, чтобы куратор определил маршрут'
          : 'Куратор попросила загрузить видео точки А повторно',
        badge: 'Точка А',
        onClick: openPointA,
      }
    : isPreLaunch || !isRouteConfirmed
    ? {
        title: 'Старт маршрута',
        subtitle: isPreLaunch
          ? `${lessonsStartLabel} · открытие уроков и старт месяца`
          : 'После проверки точки А куратор подтвердит твой маршрут',
        badge: isPreLaunch ? lessonsStartLabel : 'Ожидание',
        onClick: () => onNavigate('route'),
      }
    : currentWeekNum >= 4 && pointBSub?.status !== 'approved'
    ? {
        title: 'Загрузка точки Б',
        subtitle: 'Контрольная неделя 4 · сравни свой прогресс с точкой А',
        badge: 'Точка Б',
        onClick: () => onNavigate('route'),
      }
    : {
        title:
          currentWeekNum < 3
            ? `Старт недели ${currentWeekNum + 1}`
            : 'Загрузка точки Б · Неделя 4',
        subtitle:
          currentWeekNum < 3
            ? 'Понедельник · откроются 2 новых урока по твоему маршруту'
            : 'Контрольная неделя · зафиксируй прогресс с точкой А',
        badge: currentWeekNum < 3 ? `Неделя ${currentWeekNum + 1}` : 'Точка Б',
        onClick: () => onNavigate('route'),
      };

  const clubSections: {
    title: string;
    subtitle: string;
    icon: typeof MessageCircle;
    iconBg: string;
    fillIcon: boolean;
    badge?: { text: string; variant: StickerVariant };
    onClick: () => void;
  }[] = [
    {
      title: 'Куратор',
      subtitle: 'Чат в Telegram',
      icon: MessageCircle,
      iconBg: 'bg-[#EDE4FA] text-[#7C3AED]',
      fillIcon: false,
      onClick: () => {
        const url = user.curatorChatLink || 'https://t.me/kkulakova_bot';
        const tg = window.Telegram?.WebApp;
        if (url.startsWith('https://t.me/') && typeof tg?.openTelegramLink === 'function') {
          tg.openTelegramLink(url);
        } else if (typeof tg?.openLink === 'function') {
          tg.openLink(url);
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      },
    },
    {
      title: 'Канал клуба',
      subtitle: 'Комьюнити в Telegram',
      icon: Users,
      iconBg: 'bg-[#DDF868] text-[#111111]',
      fillIcon: false,
      onClick: () => {
        const url = user.communityChatLink || 'https://t.me/+TysMDnO3WbozOGMy';
        const tg = window.Telegram?.WebApp;
        if (url.startsWith('https://t.me/') && typeof tg?.openTelegramLink === 'function') {
          tg.openTelegramLink(url);
        } else if (typeof tg?.openLink === 'function') {
          tg.openLink(url);
        } else {
          window.open(url, '_blank', 'noopener,noreferrer');
        }
      },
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
              variant="chrome-burst"
              className="pointer-events-none absolute top-3.5 right-4 h-10 w-10 -rotate-12 drop-shadow-[0_4px_12px_rgba(255,255,255,0.28)]"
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
            <div className="flex items-center gap-3.5">
              <PrintStar
                variant="chrome-orbit"
                className="pointer-events-none h-14 w-14 shrink-0 -rotate-[10deg] drop-shadow-[0_4px_10px_rgba(17,17,17,0.18)]"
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
            onClick={() => (needsPointAUpload ? openPointA() : onNavigate('route'))}
            className="hhc-tape relative block w-full -rotate-[1.2deg] px-4 py-4 text-left transition-transform duration-100 ease-out active:scale-[0.98] sm:px-5 sm:py-5"
          >
            <div className="flex items-center gap-3.5">
              <PrintStar
                variant="chrome-orbit"
                className="pointer-events-none h-14 w-14 shrink-0 -rotate-[10deg] drop-shadow-[0_4px_10px_rgba(17,17,17,0.18)]"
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
                    canOpenLessons ? (
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    ) : (
                      <Lock className="h-4 w-4 text-[#E91E78]" />
                    )
                  ) : (
                    <ArrowRight className="h-4 w-4" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold text-[#E91E78]">{stepLabel}</span>
                    {stepIsLesson && canOpenLessons && (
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
                  onClick={() =>
                    canOpenLessons ? onOpenLesson(secondaryLesson.id) : onNavigate('route')
                  }
                  className="flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors active:bg-[#FAF8F6]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#EAE3E6] text-[#6F686C]">
                    {canOpenLessons ? (
                      <Play className="ml-0.5 h-4 w-4" />
                    ) : (
                      <Lock className="h-3.5 w-3.5 text-[#E91E78]" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-[#111111]">
                      {secondaryLesson.title}
                    </span>
                    <span className="block text-[12px] text-[#6F686C]">
                      {canOpenLessons
                        ? `${secondaryLesson.durationMinutes} мин · второй урок недели`
                        : isPreLaunch
                        ? `Откроется ${lessonsStartLabel}`
                        : 'Откроется после проверки Точки А'}
                    </span>
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
                </button>
              )}

              <button
                type="button"
                onClick={openPointA}
                className={`flex w-full items-center gap-3.5 px-4 py-3 text-left transition-colors active:bg-[#FAF8F6] ${
                  needsPointAUpload ? 'bg-[#FCD6E7]/45' : ''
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
        {/* 3.5. ХОРЕОГРАФИЯ МЕСЯЦА (показывается ТОЛЬКО если загружено хотя бы 1 видео) */}
        {choreographyLessons.length > 0 && (
          <section>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[24px] leading-none uppercase text-[#111111]">
                Хореография месяца
              </h2>
              {choreographyLessons.length > 1 && (
                <StickerPill variant="pink" size="xs">
                  {choreographyLessons.length} видео
                </StickerPill>
              )}
            </div>
            <div className="mt-3 divide-y divide-[#EAE3E6] overflow-hidden rounded-[16px] border border-[#E91E78]/25 bg-white">
              {choreographyLessons.map((lesson, idx) => (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() =>
                    canOpenChoreography ? onOpenLesson(lesson.id) : onNavigate('route')
                  }
                  className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors active:bg-[#FAF8F6]"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FCD6E7] text-[#E91E78]">
                    {canOpenChoreography ? (
                      <Play className="ml-0.5 h-4 w-4 fill-current" />
                    ) : (
                      <Lock className="h-4 w-4" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="text-[11px] font-bold text-[#E91E78]">
                        {choreographyLessons.length > 1
                          ? `Хорео ${idx + 1} из ${choreographyLessons.length}`
                          : 'Хорео месяца'}
                      </span>
                      <StickerPill variant="lime" size="xs">
                        {lesson.durationMinutes} мин
                      </StickerPill>
                    </span>
                    <span className="block truncate text-[14px] font-extrabold text-[#111111]">
                      {lesson.title}
                    </span>
                    {lesson.subtitle ? (
                      <span className="block truncate text-[12px] text-[#6F686C]">
                        {lesson.subtitle}
                      </span>
                    ) : !canOpenChoreography ? (
                      <span className="block text-[12px] text-[#6F686C]">
                        Откроется {lessonsStartLabel}
                      </span>
                    ) : null}
                  </span>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#111111]" />
                </button>
              ))}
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

        {/* 5. БЛИЖАЙШЕЕ СОБЫТИЕ (динамическое для участницы) */}
        <section>
          <button
            type="button"
            onClick={nextMilestone.onClick}
            className="hhc-tape flex w-full rotate-[0.8deg] items-center justify-between px-4 py-2 text-left transition-transform duration-100 ease-out active:scale-[0.98]"
          >
            <span className="font-display pb-0.5 text-[22px] leading-none uppercase text-[#111111]">
              Ближайшее событие
            </span>
            <ArrowRight className="h-5 w-5 text-[#111111]" />
          </button>

          <div className="mt-3 overflow-hidden rounded-[16px] border border-[#EAE3E6] bg-white">
            <button
              type="button"
              onClick={nextMilestone.onClick}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left transition-colors active:bg-[#FAF8F6]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#FCD6E7]/85 text-[#E91E78]">
                <Calendar className="h-[18px] w-[18px]" strokeWidth={1.85} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className="truncate text-[14px] font-extrabold text-[#111111]">
                    {nextMilestone.title}
                  </span>
                  <StickerPill variant="pink" size="xs">
                    {nextMilestone.badge}
                  </StickerPill>
                </span>
                <span className="mt-0.5 block text-[12px] leading-snug text-[#6F686C]">
                  {nextMilestone.subtitle}
                </span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#111111]" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
