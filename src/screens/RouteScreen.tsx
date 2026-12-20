import React, { useState } from 'react';
import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  Film,
  Lock,
  Send,
  Upload,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { uploadVideoToKinescope } from '../api/videoUploadApi';
import { submitWeeklySurvey } from '../api/metricsApi';
import { PrintStar, StickerPill, WeekCardSwooshStar } from '../components/EditorialAccents';
import { getStatusLabel } from '../components/LessonDetailModal';
import { LESSON_MAP, SKILL_MAP } from '../data/lessons';
import { getBaseStarterLessons } from '../engine/routeEngine';
import { Lesson, MemberState, SkillId } from '../types/club';
import {
  MAX_DIAGNOSTIC_VIDEO_SECONDS,
  MAX_HOMEWORK_VIDEO_SECONDS,
  validateVideoFileDuration,
} from '../utils/videoValidation';

interface RouteScreenProps {
  state: MemberState;
  catalogLessons?: Lesson[];
  onOpenLesson: (lessonId: string) => void;
  onSelectCurrentWeek: (week: number) => void;
  onSubmitDiagnostic: (params: {
    type: 'diagnostic' | 'checkpoint' | 'point_b';
    disciplineId?: SkillId;
    weekNumber?: number;
    videoTitle: string;
    videoSourceType: 'file' | 'link' | 'demo';
    videoUrl?: string;
    kinescopeVideoId?: string;
    kinescopeEmbedUrl?: string;
    kinescopePlayUrl?: string;
    kinescopeStatus?: string;
    posterUrl?: string;
    durationLabel?: string;
    memberComment: string;
  }) => void;
  onOpenCuratorStudio: () => void;
  onStartOnboarding?: () => void;
}

export const RouteScreen: React.FC<RouteScreenProps> = ({
  state,
  catalogLessons,
  onOpenLesson,
  onSubmitDiagnostic,
  onStartOnboarding,
}) => {
  const { route, onboarding, submissions, watchedLessonIds, confirmedScores, user } = state;
  const findLesson = (id: string) =>
    (catalogLessons && catalogLessons.length > 0
      ? catalogLessons.find((l) => l.id === id)
      : undefined) ?? LESSON_MAP[id];
  const isPreLaunch = Boolean(user?.isPreLaunch);
  const lessonsStartLabel = user?.lessonsStartLabel || user?.cohortStartLabel || '11 января';
  const isRouteConfirmed = Boolean(
    route && route.methodologyStatus === 'curator_confirmed' && !route.isPreliminary
  );
  const canOpenLessons = !isPreLaunch && isRouteConfirmed;
  const [selectedWeek, setSelectedWeek] = useState<number>(
    Math.min(4, Math.max(1, route?.currentWeek ?? 1))
  );
  const [showDiagForm, setShowDiagForm] = useState(false);
  const [diagMode, setDiagMode] = useState<'diagnostic' | 'point_b' | 'checkpoint'>('diagnostic');
  const [diagFile, setDiagFile] = useState<File | null>(null);
  const [diagFileName, setDiagFileName] = useState('');
  const [diagDurationLabel, setDiagDurationLabel] = useState<string | undefined>(undefined);
  const [diagVideoError, setDiagVideoError] = useState<string | null>(null);
  const [diagPreviewUrl, setDiagPreviewUrl] = useState<string | undefined>(undefined);
  const [diagUploading, setDiagUploading] = useState(false);
  const [diagUploadProgress, setDiagUploadProgress] = useState(0);
  const [diagUploadStage, setDiagUploadStage] = useState('');
  const [diagUploadError, setDiagUploadError] = useState<string | null>(null);
  const [diagLink, setDiagLink] = useState('');
  const [diagComment, setDiagComment] = useState('');
  const [diagExpanded, setDiagExpanded] = useState<boolean>(
    () => submissions.some((s) => s.type === 'diagnostic' && s.status === 'more_video_needed')
  );
  const [diagReqOpen, setDiagReqOpen] = useState(false);
  const [surveyDismissed, setSurveyDismissed] = useState(false);
  const [surveySent, setSurveySent] = useState(false);
  const [surveyClarity, setSurveyClarity] = useState(5);
  const [surveyUsefulness, setSurveyUsefulness] = useState(5);
  const [surveyDifficulty, setSurveyDifficulty] = useState<'too_easy' | 'just_right' | 'too_hard'>('just_right');
  const [surveySupport, setSurveySupport] = useState<'not_enough' | 'just_right' | 'too_much'>('just_right');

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
          <PrintStar
            variant="steel-six"
            className="pointer-events-none absolute top-2.5 right-3.5 h-11 w-11 -rotate-6 drop-shadow-[0_4px_10px_rgba(17,17,17,0.28)]"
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
              Как откроются уроки
            </h3>
            <p className="mt-0.5 text-xs text-[#6F686C]">
              После анкеты и проверки видео Точки А куратором уроки станут доступны{' '}
              <strong>{lessonsStartLabel}</strong>. Ниже — примеры тем клуба:
            </p>
          </div>
          <div className="divide-y divide-[#EAE3E6]">
            {baseStarterLessons.map((lesson) => {
              const live = findLesson(lesson.id) ?? lesson;
              return (
                <div
                  key={lesson.id}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left opacity-80 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#111111] sm:text-sm">
                      {live.issueCode} · {live.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#6F686C]">
                      {SKILL_MAP[live.skillId].shortName} · {live.durationMinutes} мин
                    </p>
                  </div>
                  <Lock className="h-4 w-4 shrink-0 text-[#E91E78]" />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    );
  }

  const weekPlan = route.weeks.find((w) => w.weekNumber === selectedWeek) ?? route.weeks[0];
  const isFutureWeek = weekPlan.weekNumber > route.currentWeek || !canOpenLessons;

  const diagnosticSubmissions = submissions.filter((s) => s.type === 'diagnostic');
  const latestDiag = diagnosticSubmissions[0];
  const diagStatus = getStatusLabel(latestDiag?.status ?? 'not_submitted');
  const pointBSub = submissions.find((s) => s.type === 'point_b');
  const checkpointSub = submissions.find(
    (s) => s.type === 'checkpoint' && s.weekNumber === weekPlan.weekNumber
  );
  const isPreliminaryRoute = route.isPreliminary ?? latestDiag?.status !== 'approved';

  const currentWeekNum = Math.min(4, Math.max(1, route.currentWeek));

  const openVideoForm = (mode: 'diagnostic' | 'point_b' | 'checkpoint') => {
    setDiagMode(mode);
    setDiagExpanded(true);
    setShowDiagForm(true);
  };

  const finalizeDiagSubmission = (kinescopeMeta?: {
    videoId?: string;
    embedUrl?: string;
    playUrl?: string;
    status?: string;
    posterUrl?: string;
  }) => {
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
      videoUrl: kinescopeMeta?.playUrl || kinescopeMeta?.embedUrl || diagPreviewUrl || diagLink || undefined,
      kinescopeVideoId: kinescopeMeta?.videoId,
      kinescopeEmbedUrl: kinescopeMeta?.embedUrl,
      kinescopePlayUrl: kinescopeMeta?.playUrl,
      kinescopeStatus: kinescopeMeta?.status,
      posterUrl: kinescopeMeta?.posterUrl,
      durationLabel: diagDurationLabel,
      memberComment:
        diagComment.trim() ||
        'Отправляю актуальное видео танца для проверки куратором.',
    });
    setShowDiagForm(false);
    setDiagFile(null);
    setDiagFileName('');
    setDiagDurationLabel(undefined);
    setDiagVideoError(null);
    setDiagUploadError(null);
    setDiagUploadProgress(0);
    setDiagUploadStage('');
    setDiagPreviewUrl(undefined);
    setDiagLink('');
    setDiagComment('');
  };

  const handleDiagSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (diagUploading) return;
    setDiagUploadError(null);

    if (diagFile) {
      setDiagUploading(true);
      setDiagUploadProgress(2);
      setDiagUploadStage('Загружаем видео в Kinescope...');
      const modeTitle =
        diagMode === 'point_b'
          ? 'Точка Б'
          : diagMode === 'checkpoint'
          ? `Контроль Нед.${weekPlan.weekNumber}`
          : 'Точка А';
      const uploadRes = await uploadVideoToKinescope({
        file: diagFile,
        title: `${user?.firstName || 'Участница'} · ${modeTitle} · ${diagFile.name}`,
        description: diagComment.trim(),
        onProgress: (pct, stage) => {
          setDiagUploadProgress(pct);
          if (stage) setDiagUploadStage(stage);
        },
      });
      setDiagUploading(false);
      if (!uploadRes.ok) {
        setDiagUploadError(uploadRes.error || 'Не удалось загрузить видео в Kinescope.');
        return;
      }
      finalizeDiagSubmission({
        videoId: uploadRes.videoId,
        embedUrl: uploadRes.embedUrl,
        playUrl: uploadRes.playUrl,
        status: uploadRes.status,
        posterUrl: uploadRes.posterUrl,
      });
      return;
    }

    finalizeDiagSubmission();
  };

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
            variant="leopard-pink"
            className="pointer-events-none absolute right-2 -bottom-2 z-10 h-24 w-24 rotate-[8deg] drop-shadow-[0_6px_16px_rgba(233,30,120,0.35)] sm:right-3 sm:-bottom-2.5 sm:h-28 sm:w-28"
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

      {/* 2. VISUAL 4-WEEK MONTHLY CALENDAR */}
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
        <div className="relative mt-3 overflow-hidden rounded-[18px] border border-[#E2DADD] bg-white p-4 sm:p-5">
          <WeekCardSwooshStar className="pointer-events-none absolute top-3 right-3 z-0 sm:top-3.5 sm:right-4" />
          <div className="relative z-10 pr-24 sm:pr-32">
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
                  {isPreLaunch
                    ? `Уроки откроются ${lessonsStartLabel} (старт оплаченного месяца)`
                    : !isRouteConfirmed
                    ? 'Уроки откроются после проверки видео Точки А куратором'
                    : `Материалы откроются по календарю (${weekPlan.unlockDateLabel})`}
                </p>
                <p className="mt-0.5">
                  {isPreLaunch
                    ? `Оплаченный месяц начнётся только с ${lessonsStartLabel}, а сейчас ты уже можешь посмотреть всю программу и загрузить видео Точки А.`
                    : !isRouteConfirmed
                    ? 'Сдай стартовое видео Точки А ниже — куратор подтвердит маршрут и откроет первую неделю.'
                    : 'Будущие недели видны заранее, чтобы видеть всю программу целиком, а открываются они по понедельникам.'}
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
                const lesson = findLesson(lessonId);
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

                {!canOpenLessons && (
                  <div className="flex items-start gap-2.5 rounded-[16px] border border-[#E91E78]/25 bg-[#FCD6E7]/35 p-3.5 text-xs text-[#111111]">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#E91E78]" />
                    <p className="leading-relaxed">
                      {isPreLaunch
                        ? `Сейчас открыт ранний доступ: можно загрузить видео Точки А. Основные уроки откроются ${lessonsStartLabel} после подтверждения маршрута куратором.`
                        : 'Основные уроки откроются сразу после того, как куратор проверит видео Точки А и подтвердит твой персональный маршрут.'}
                    </p>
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
                      <span className="text-[11px] font-bold text-[#E91E78]">
                        {diagMode === 'diagnostic' ? 'До 1,5 мин (90 сек)' : 'До 120 сек'}
                      </span>
                    </div>

                    {diagMode === 'diagnostic' && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold text-[#6F686C]">
                          Пожалуйста, ознакомься с требованиями к видео перед загрузкой
                        </p>
                        <div className="overflow-hidden rounded-xl border border-[#EAE3E6] bg-white">
                          <button
                            type="button"
                            onClick={() => setDiagReqOpen((open) => !open)}
                            aria-expanded={diagReqOpen}
                            className="flex w-full items-center justify-between px-3 py-2 text-left text-xs font-extrabold text-[#111111]"
                          >
                            <span>Требования к видео</span>
                            <ChevronDown
                              className={`h-3.5 w-3.5 text-[#E91E78] transition-transform ${
                                diagReqOpen ? 'rotate-180' : ''
                              }`}
                            />
                          </button>
                          {diagReqOpen && (
                            <p className="border-t border-[#EAE3E6] px-3 py-2.5 text-xs leading-relaxed text-[#3E393C]">
                              Пришли видео до 1,5 минут, в котором ты покажешь себя и в хореографии,
                              и в импровизации. Так мы сможем лучше понять, где ты сейчас в танце и
                              над чем нам предстоит поработать вместе.
                            </p>
                          )}
                        </div>
                      </div>
                    )}

                    <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#111111]/30 bg-white px-4 py-3.5 text-center transition-colors hover:border-[#E91E78]">
                      <Upload className="h-4 w-4 text-[#E91E78]" />
                      <span className="mt-1 text-xs font-bold text-[#111111]">
                        {diagFileName
                          ? `${diagFileName}${diagDurationLabel ? ` (${diagDurationLabel})` : ''}`
                          : diagMode === 'diagnostic'
                          ? 'Выбрать видеофайл (до 1,5 мин / 90 сек)'
                          : 'Выбрать видеофайл (до 90–120 сек)'}
                      </span>
                      <input
                        type="file"
                        accept="video/*"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          setDiagVideoError(null);
                          setDiagUploadError(null);
                          const maxSec =
                            diagMode === 'diagnostic'
                              ? MAX_DIAGNOSTIC_VIDEO_SECONDS
                              : MAX_HOMEWORK_VIDEO_SECONDS;
                          const check = await validateVideoFileDuration(file, maxSec);
                          if (!check.valid) {
                            setDiagVideoError(check.error || `Видео длиннее ${maxSec} секунд.`);
                            setDiagFile(null);
                            setDiagFileName('');
                            setDiagDurationLabel(undefined);
                            setDiagPreviewUrl(undefined);
                            return;
                          }
                          setDiagFile(file);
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
                    {diagUploading && (
                      <div className="space-y-1.5 rounded-xl border border-[#E91E78]/30 bg-[#FCD6E7]/40 p-3">
                        <div className="flex items-center justify-between text-[11px] font-bold text-[#111111]">
                          <span>{diagUploadStage || 'Загружаем в Kinescope...'}</span>
                          <span className="tabular-nums text-[#E91E78]">{diagUploadProgress}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                          <div
                            className="h-full rounded-full bg-[#E91E78] transition-all duration-200"
                            style={{ width: `${diagUploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}

                    {diagUploadError && (
                      <div className="space-y-2 rounded-xl bg-[#D94343]/10 px-3 py-2.5 text-xs text-[#D94343]">
                        <p className="font-bold">{diagUploadError}</p>
                        <button
                          type="button"
                          onClick={() => finalizeDiagSubmission()}
                          className="text-[11px] font-extrabold text-[#111111] underline underline-offset-2"
                        >
                          Отправить локально без Kinescope →
                        </button>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={diagUploading}
                        className="flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full bg-[#E91E78] text-xs font-bold text-white uppercase hover:bg-[#c91666] disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        <span>{diagUploading ? `Загрузка ${diagUploadProgress}%` : 'Отправить куратору'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={diagUploading}
                        onClick={() => setShowDiagForm(false)}
                        className="min-h-[42px] rounded-full border border-[#EAE3E6] bg-white px-4 text-xs font-bold text-[#6F686C] disabled:opacity-50"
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

      {/* 5. COMPACT WEEKLY FEEDBACK SURVEY (Метрика 21) */}
      {!surveyDismissed && (
        <section className="rounded-[18px] border border-[#E2DADD] bg-white p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-xs font-extrabold text-[#111111] uppercase">
                Еженедельная обратная связь · Неделя {currentWeekNum}
              </h3>
              <p className="mt-0.5 text-[11px] text-[#6F686C]">
                30 секунд, чтобы делать клуб ещё удобнее
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSurveyDismissed(true)}
              aria-label="Скрыть еженедельный опрос"
              className="min-h-[36px] rounded-full px-2.5 text-[11px] font-bold text-[#6F686C] hover:text-[#111111]"
            >
              Скрыть
            </button>
          </div>

          {surveySent ? (
            <p className="mt-3 rounded-xl bg-[#DDF868]/45 px-3 py-2 text-xs font-bold text-[#111111]">
              Спасибо! Твой ответ сохранён и учтён в аналитике клуба.
            </p>
          ) : (
            <div className="mt-3 space-y-2.5 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#111111]">Ясность уроков</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSurveyClarity(n)}
                      className={`h-7 w-7 rounded-full text-[11px] font-bold ${
                        surveyClarity === n
                          ? 'bg-[#E91E78] text-white'
                          : 'bg-[#FAF8F6] text-[#6F686C]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#111111]">Полезность</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setSurveyUsefulness(n)}
                      className={`h-7 w-7 rounded-full text-[11px] font-bold ${
                        surveyUsefulness === n
                          ? 'bg-[#111111] text-white'
                          : 'bg-[#FAF8F6] text-[#6F686C]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={surveyDifficulty}
                  onChange={(e) => setSurveyDifficulty(e.target.value as 'too_easy' | 'just_right' | 'too_hard')}
                  className="rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-2.5 py-2 text-[11px] font-semibold text-[#111111]"
                >
                  <option value="too_easy">Слишком легко</option>
                  <option value="just_right">Сложность в самый раз</option>
                  <option value="too_hard">Слишком сложно</option>
                </select>
                <select
                  value={surveySupport}
                  onChange={(e) => setSurveySupport(e.target.value as 'not_enough' | 'just_right' | 'too_much')}
                  className="rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-2.5 py-2 text-[11px] font-semibold text-[#111111]"
                >
                  <option value="not_enough">Мало поддержки</option>
                  <option value="just_right">Поддержки достаточно</option>
                  <option value="too_much">Много напоминаний</option>
                </select>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await submitWeeklySurvey({
                    telegramId: user?.telegramId || 'anon',
                    weekNumber: currentWeekNum,
                    clarity: surveyClarity,
                    usefulness: surveyUsefulness,
                    difficulty: surveyDifficulty,
                    support: surveySupport,
                  });
                  setSurveySent(true);
                }}
                className="min-h-[38px] w-full rounded-full bg-[#111111] px-4 text-xs font-extrabold text-white uppercase hover:bg-[#E91E78]"
              >
                Отправить оценку недели
              </button>
            </div>
          )}
        </section>
      )}

      {/* Transparent modular methodology notice (Override 4) */}
      <p className="text-center text-[11px] leading-relaxed text-[#6F686C]">
        Предварительный план носит ориентировочный характер и уточняется куратором по видео Точки А.
      </p>
    </div>
  );
};
