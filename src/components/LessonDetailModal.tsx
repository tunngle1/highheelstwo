import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ExternalLink,
  Film,
  Pause,
  Play,
  RefreshCw,
  Send,
  Upload,
} from 'lucide-react';
import { trackMetricEvent } from '../api/metricsApi';
import { uploadVideoToKinescope } from '../api/videoUploadApi';
import { getLessonCoverImage, SKILL_MAP } from '../data/lessons';
import { PrintStar, StickerPill } from './EditorialAccents';
import {
  Lesson,
  LessonWatchMetric,
  PracticeSubmission,
  SubmissionStatus,
} from '../types/club';
import { validateVideoFileDuration } from '../utils/videoValidation';

interface LessonDetailModalProps {
  lesson: Lesson | null;
  memberTelegramId?: string;
  assignedWeeks: number[];
  isFirstRouteLesson?: boolean;
  isWatched: boolean;
  watchMetric?: LessonWatchMetric;
  isSaved: boolean;
  submissions: PracticeSubmission[];
  onClose: () => void;
  onToggleWatched: (lessonId: string) => void;
  onRecordWatchProgress: (
    lessonId: string,
    watchPercent: number,
    deltaSeconds?: number,
    incrementOpen?: boolean
  ) => void;
  onToggleSaved: (lessonId: string) => void;
  onSubmitPractice: (params: {
    type: 'practice';
    lessonId: string;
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
}

export function getStatusLabel(status: SubmissionStatus): { text: string; colorClass: string } {
  switch (status) {
    case 'approved':
      return { text: 'Зачтено куратором', colorClass: 'text-[#2F855A]' };
    case 'more_video_needed':
      return { text: 'Нужно ещё видео', colorClass: 'text-[#D94343]' };
    case 'revision_needed':
      return { text: 'На доработке', colorClass: 'text-[#D94343]' };
    case 'in_review':
      return { text: 'На проверке у куратора', colorClass: 'text-[#E91E78]' };
    case 'submitted':
      return { text: 'Ожидает проверки', colorClass: 'text-[#111111]' };
    default:
      return { text: 'Практика не отправлена', colorClass: 'text-[#6F686C]' };
  }
}

export const LessonDetailModal: React.FC<LessonDetailModalProps> = ({
  lesson,
  memberTelegramId,
  assignedWeeks,
  isFirstRouteLesson = false,
  isWatched,
  watchMetric,
  isSaved,
  submissions,
  onClose,
  onToggleWatched,
  onRecordWatchProgress,
  onToggleSaved,
  onSubmitPractice,
}) => {
  const [modalTab, setModalTab] = useState<'lesson' | 'task'>('lesson');
  const [isPlaying, setIsPlaying] = useState(false);
  const [progressPct, setProgressPct] = useState(14);
  const [showSubmitForm, setShowSubmitForm] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState('');
  const [durationLabel, setDurationLabel] = useState<string | undefined>(undefined);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | undefined>(undefined);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState('');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [videoLink, setVideoLink] = useState('');
  const [comment, setComment] = useState('');
  const [playback, setPlayback] = useState<{
    loading: boolean;
    hasVideo: boolean;
    embedUrl?: string;
    status?: string;
    durationSeconds?: number;
    title?: string;
  }>({ loading: false, hasVideo: false });

  useEffect(() => {
    if (!lesson) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [lesson]);

  useEffect(() => {
    if (!lesson) {
      setPlayback({ loading: false, hasVideo: false });
      return;
    }

    const controller = new AbortController();
    setPlayback({ loading: true, hasVideo: false });

    const query = isFirstRouteLesson ? '&slot=first' : '';
    fetch(`/api/playback?lessonId=${encodeURIComponent(lesson.id)}${query}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error(`HTTP ${res.status}`);
        }
        return (await res.json()) as {
          hasVideo?: boolean;
          embedUrl?: string;
          status?: string;
          durationSeconds?: number;
          title?: string;
        };
      })
      .then((data) => {
        const hasValidVideo = Boolean(data?.hasVideo && data?.embedUrl);
        setPlayback({
          loading: false,
          hasVideo: hasValidVideo,
          embedUrl: data?.embedUrl,
          status: data?.status,
          durationSeconds: data?.durationSeconds,
          title: data?.title,
        });
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setPlayback({ loading: false, hasVideo: false });
      });

    return () => controller.abort();
  }, [lesson?.id, isFirstRouteLesson]);

  const watchSessionIdRef = useRef<string>(`ws_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  const lastSegmentEndRef = useRef<number>(0);

  useEffect(() => {
    if (!lesson) return;
    setModalTab('lesson');
    setIsPlaying(false);
    const initialPct = Math.max(10, watchMetric?.maxWatchPercent ?? 10);
    setProgressPct(initialPct);
    setShowSubmitForm(false);
    setFileName('');
    setDurationLabel(undefined);
    setVideoError(null);
    setVideoPreviewUrl(undefined);
    setVideoLink('');
    setComment('');
    watchSessionIdRef.current = `ws_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    lastSegmentEndRef.current = 0;
    onRecordWatchProgress(lesson.id, initialPct, 0, true);
    trackMetricEvent('lesson_video_started', memberTelegramId || 'anon', {
      lessonId: lesson.id,
      accessType: assignedWeeks.length > 0 ? 'route' : 'bonus',
      durationSec: Math.round((playback.durationSeconds || lesson.durationMinutes * 60)),
      sessionId: watchSessionIdRef.current,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson?.id]);

  // Отслеживание реальных уникальных сегментов просмотра из Kinescope iframe postMessage
  useEffect(() => {
    if (!lesson || !playback.hasVideo) return;
    const handleMessage = (event: MessageEvent) => {
      if (!event.origin.includes('kinescope.io')) return;
      const data = typeof event.data === 'object' && event.data !== null ? (event.data as Record<string, unknown>) : null;
      if (!data) return;
      const curTime = Number(data.currentTime ?? (data.data as Record<string, unknown> | undefined)?.currentTime);
      const dur = Number(
        data.duration ??
          (data.data as Record<string, unknown> | undefined)?.duration ??
          playback.durationSeconds ??
          lesson.durationMinutes * 60
      );
      if (Number.isFinite(curTime) && curTime > lastSegmentEndRef.current && dur > 0) {
        const startSec = lastSegmentEndRef.current;
        const endSec = curTime;
        // Фиксируем только реальный просмотр (перемотка > 15 сек не засчитывается как просмотренный сегмент)
        if (endSec - startSec <= 15) {
          trackMetricEvent('lesson_video_segment', memberTelegramId || 'anon', {
            lessonId: lesson.id,
            accessType: assignedWeeks.length > 0 ? 'route' : 'bonus',
            startSec: Math.floor(startSec),
            endSec: Math.ceil(endSec),
            durationSec: Math.round(dur),
            sessionId: watchSessionIdRef.current,
          });
          onRecordWatchProgress(lesson.id, Math.min(100, (endSec / dur) * 100), endSec - startSec, false);
        }
        lastSegmentEndRef.current = endSec;
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [lesson, playback.hasVideo, playback.durationSeconds, assignedWeeks.length, onRecordWatchProgress]);

  useEffect(() => {
    if (!isPlaying || !lesson || playback.hasVideo) return;
    const totalSec = Math.max(60, lesson.durationMinutes * 60);
    const timer = window.setInterval(() => {
      setProgressPct((prev) => {
        const next = prev >= 100 ? 100 : Math.min(100, prev + 2.5);
        if (next >= 100) setIsPlaying(false);
        const startSec = (prev / 100) * totalSec;
        const endSec = (next / 100) * totalSec;
        trackMetricEvent('lesson_video_segment', memberTelegramId || 'anon', {
          lessonId: lesson.id,
          accessType: assignedWeeks.length > 0 ? 'route' : 'bonus',
          startSec: Math.floor(startSec),
          endSec: Math.ceil(endSec),
          durationSec: totalSec,
          sessionId: watchSessionIdRef.current,
        });
        onRecordWatchProgress(lesson.id, next, 2, false);
        return next;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, lesson, playback.hasVideo, assignedWeeks.length, onRecordWatchProgress]);

  if (!lesson) return null;

  const skill = SKILL_MAP[lesson.skillId];
  const lessonSubmissions = submissions.filter(
    (s) => s.type === 'practice' && s.lessonId === lesson.id
  );
  const latestSubmission = lessonSubmissions[0];
  const latestStatus = getStatusLabel(latestSubmission?.status ?? 'not_submitted');
  const trackedWatchPct = watchMetric?.maxWatchPercent ?? Math.round(progressPct);

  const elapsedMin = Math.floor((progressPct / 100) * lesson.durationMinutes);
  const elapsedSec = Math.floor((((progressPct / 100) * lesson.durationMinutes) % 1) * 60);
  const timeString = `${elapsedMin}:${String(elapsedSec).padStart(2, '0')} / ${lesson.durationMinutes}:00`;

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setVideoError(null);
    setUploadError(null);
    const check = await validateVideoFileDuration(file);
    if (!check.valid) {
      setVideoError(check.error || 'Видео превышает допустимую длительность (до 120 сек).');
      setSelectedFile(null);
      setFileName('');
      setDurationLabel(undefined);
      setVideoPreviewUrl(undefined);
      return;
    }
    setSelectedFile(file);
    setFileName(file.name);
    setDurationLabel(check.durationLabel);
    setVideoPreviewUrl(URL.createObjectURL(file));
  };

  const finalizePracticeSubmit = (kinescopeMeta?: {
    videoId?: string;
    embedUrl?: string;
    playUrl?: string;
    status?: string;
    posterUrl?: string;
  }) => {
    onSubmitPractice({
      type: 'practice',
      lessonId: lesson.id,
      weekNumber: assignedWeeks[0],
      videoTitle:
        fileName ||
        (videoLink
          ? `Практика ${lesson.issueCode} (ссылка)`
          : `Практика ${lesson.issueCode} — ${lesson.title.slice(0, 28)}`),
      videoSourceType: fileName ? 'file' : videoLink ? 'link' : 'demo',
      videoUrl: kinescopeMeta?.playUrl || kinescopeMeta?.embedUrl || videoPreviewUrl || videoLink || undefined,
      kinescopeVideoId: kinescopeMeta?.videoId,
      kinescopeEmbedUrl: kinescopeMeta?.embedUrl,
      kinescopePlayUrl: kinescopeMeta?.playUrl,
      kinescopeStatus: kinescopeMeta?.status,
      posterUrl: kinescopeMeta?.posterUrl,
      durationLabel,
      memberComment:
        comment.trim() || 'Отправляю видео практического задания на проверку куратору.',
    });
    setShowSubmitForm(false);
    setSelectedFile(null);
    setFileName('');
    setDurationLabel(undefined);
    setVideoError(null);
    setUploadError(null);
    setUploadProgress(0);
    setUploadStage('');
    setVideoPreviewUrl(undefined);
    setVideoLink('');
    setComment('');
  };

  const handlePracticeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (uploading) return;
    setUploadError(null);

    if (selectedFile) {
      setUploading(true);
      setUploadProgress(2);
      setUploadStage('Загружаем видео в Kinescope...');
      const uploadRes = await uploadVideoToKinescope({
        file: selectedFile,
        title: `Практика ${lesson.issueCode} · ${lesson.title.slice(0, 32)} · ${selectedFile.name}`,
        description: comment.trim(),
        onProgress: (pct, stage) => {
          setUploadProgress(pct);
          if (stage) setUploadStage(stage);
        },
      });
      setUploading(false);
      if (!uploadRes.ok) {
        setUploadError(uploadRes.error || 'Не удалось загрузить видео в Kinescope.');
        return;
      }
      finalizePracticeSubmit({
        videoId: uploadRes.videoId,
        embedUrl: uploadRes.embedUrl,
        playUrl: uploadRes.playUrl,
        status: uploadRes.status,
        posterUrl: uploadRes.posterUrl,
      });
      return;
    }

    finalizePracticeSubmit();
  };

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#111111]/60 backdrop-blur-xs sm:items-center sm:p-4"
      style={{
        paddingTop: 'calc(var(--hhc-top-inset, env(safe-area-inset-top, 0px)) + 12px)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label={lesson.title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-full w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] bg-[#FAF8F6] shadow-club-floating sm:max-h-[90dvh] sm:rounded-[28px]"
      >
        {/* Top Bar matching Screen 4 in References */}
        <div className="flex items-center justify-between border-b border-[#EAE3E6] bg-white px-4 py-3">
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F6] text-[#111111] transition-colors hover:bg-[#EAE3E6]"
            aria-label="Назад к урокам"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <span className="text-[13px] font-extrabold tracking-[0.06em] text-[#111111] uppercase">
            УРОК
          </span>

          <button
            type="button"
            onClick={() => onToggleSaved(lesson.id)}
            className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
              isSaved
                ? 'bg-[#E91E78] text-white'
                : 'bg-[#FAF8F6] text-[#111111] hover:bg-[#EAE3E6]'
            }`}
            aria-label={isSaved ? 'Убрать из избранного' : 'Сохранить урок'}
          >
            <Bookmark className="h-4 w-4" fill={isSaved ? 'currentColor' : 'none'} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-4 py-4 pb-safe">
          {/* 16:9 Video Player (Real Kinescope embed or preview cover) */}
          <div className="overflow-hidden rounded-[18px] bg-[#111111] text-white">
            {playback.hasVideo && playback.embedUrl ? (
              <>
                <div className="relative aspect-video w-full bg-black">
                  <iframe
                    src={playback.embedUrl}
                    title={lesson.title}
                    referrerPolicy="strict-origin-when-cross-origin"
                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media; gyroscope; accelerometer; clipboard-write; screen-wake-lock;"
                    allowFullScreen
                    className="h-full w-full border-0"
                  />
                </div>
                {playback.status === 'processing' && (
                  <div className="bg-[#111111] px-3.5 py-2 text-[11px] font-semibold text-[#FCD6E7]">
                    Видео обрабатывается в Kinescope...
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="relative aspect-video w-full">
                  <img
                    src={getLessonCoverImage(lesson)}
                    alt={lesson.title}
                    className="h-full w-full object-cover object-top grayscale contrast-125 opacity-80"
                  />
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/25" />

                  <span
                    aria-hidden
                    className="font-display pointer-events-none absolute top-3 left-3.5 text-[26px] leading-[0.86] uppercase text-[#E91E78]/90"
                  >
                    DANCE
                  </span>

                  {!isWatched && assignedWeeks.length > 0 ? (
                    <StickerPill
                      variant="lime"
                      tilt="right"
                      className="pointer-events-none absolute top-3 right-3 z-20"
                    >
                      NEW
                    </StickerPill>
                  ) : (
                    <StickerPill
                      variant="pink"
                      tilt="right"
                      size="xs"
                      className="pointer-events-none absolute top-3 right-3 z-20"
                    >
                      HD
                    </StickerPill>
                  )}

                  {playback.loading && isFirstRouteLesson ? (
                    <div className="absolute inset-0 z-10 flex items-center justify-center">
                      <span className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/70 px-4 py-2 text-xs font-bold text-white backdrop-blur-xs">
                        <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#E91E78]" />
                        Загружаем плеер...
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setIsPlaying((p) => !p)}
                      className="absolute inset-0 z-10 flex items-center justify-center"
                      aria-label={isPlaying ? 'Пауза' : 'Воспроизвести урок'}
                    >
                      <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/85 bg-black/45 text-white backdrop-blur-xs transition-transform active:scale-95">
                        {isPlaying ? <Pause className="h-6 w-6" /> : <Play className="ml-0.5 h-6 w-6" />}
                      </span>
                    </button>
                  )}

                  <span className="absolute bottom-2.5 left-3 z-20 rounded bg-black/65 px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                    {timeString}
                  </span>
                </div>

                <div className="bg-[#111111] px-3.5 py-2.5">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className="h-full rounded-full bg-[#E91E78] transition-all duration-300"
                      style={{ width: `${Math.min(100, progressPct)}%` }}
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Blush-Pink Issue Pill + Display Title */}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <StickerPill variant="pink" size="xs">
                {lesson.issueCode}
              </StickerPill>
              <span className="text-[11px] font-bold text-[#6F686C] uppercase">
                {skill.shortName} · {lesson.durationMinutes} мин
              </span>
            </div>
            <h1 className="font-display mt-2 pb-0.5 text-[30px] leading-[0.94] uppercase text-[#111111] sm:text-[34px]">
              {lesson.title}
            </h1>
            {lesson.subtitle.trim() && (
              <p className="mt-1.5 text-xs leading-relaxed text-[#6F686C] sm:text-sm">
                {lesson.subtitle}
              </p>
            )}
          </div>

          {/* Switcher: Урок | Задание (вкладка «Задание» показывается только если заполнено задание или критерии) */}
          {(lesson.practiceTask.trim() || lesson.criteria.length > 0) && (
            <div className="grid grid-cols-2 gap-1.5 rounded-full border border-[#E2DADD] bg-white p-1">
              {(
                [
                  { id: 'lesson', label: 'Урок' },
                  { id: 'task', label: 'Задание' },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setModalTab(t.id)}
                  className={`min-h-[38px] rounded-full text-xs font-extrabold transition-colors ${
                    modalTab === t.id
                      ? 'bg-[#111111] text-white'
                      : 'text-[#6F686C] hover:text-[#111111]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {/* TAB 1: УРОК */}
          {(modalTab === 'lesson' || (!lesson.practiceTask.trim() && lesson.criteria.length === 0)) && (
            <div className="space-y-3.5">
              {lesson.description.trim() && (
                <div className="rounded-[18px] border border-[#E2DADD] bg-white p-4">
                  <p className="font-display text-lg uppercase text-[#111111]">ОПИСАНИЕ УРОКА</p>
                  <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#6F686C] sm:text-sm">
                    {lesson.description}
                  </p>
                </div>
              )}

              {/* Watch-through metric + Independent Manual Completion Mark (DATA-03) */}
              <div className="flex flex-col gap-3 rounded-[18px] border border-[#E2DADD] bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11px] font-extrabold text-[#E91E78] uppercase tabular-nums">
                    Просмотрено: {trackedWatchPct}%
                  </p>
                  <p className="mt-0.5 text-xs text-[#6F686C]">
                    {isWatched
                      ? 'Урок отмечен тобой как просмотренный'
                      : 'Отметка ставится отдельно от счётчика просмотра'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleWatched(lesson.id)}
                  className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold whitespace-nowrap transition-colors ${
                    isWatched
                      ? 'bg-[#2F855A] text-white'
                      : 'border border-[#111111] text-[#111111] hover:bg-[#111111] hover:text-white'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>{isWatched ? 'Просмотрено' : 'Отметить'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: ЗАДАНИЕ (Torn Pink Tape + Square Checklist matching Screen 4) */}
          {modalTab === 'task' && (lesson.practiceTask.trim() || lesson.criteria.length > 0) && (
            <div className="space-y-4">
              <div className="relative rounded-[20px] border border-[#E91E78]/20 bg-[#FCD6E7]/45 p-4 sm:p-5">
                <PrintStar
                  variant="steel-six"
                  className="pointer-events-none absolute top-2.5 right-3 h-10 w-10 -rotate-12 drop-shadow-[0_4px_8px_rgba(17,17,17,0.26)]"
                />

                <div className="flex flex-wrap items-center justify-between gap-2 pr-8">
                  <div className="hhc-tape inline-block -rotate-[1deg] px-3.5 py-1.5">
                    <span className="font-display block pb-0.5 text-[22px] leading-none uppercase text-[#111111]">
                      ДОМАШНЕЕ ЗАДАНИЕ
                    </span>
                  </div>
                  <StickerPill variant="ink" size="xs" tilt="right">
                    ДО 2 МИН
                  </StickerPill>
                </div>

                <p className={`mt-2.5 text-xs font-extrabold ${latestStatus.colorClass}`}>
                  {latestStatus.text}
                </p>

                <p className="mt-1.5 whitespace-pre-line text-xs font-semibold leading-relaxed text-[#111111]/85">
                  {lesson.practiceTask}
                </p>

                <ul className="mt-3 space-y-2 border-t border-[#111111]/10 pt-3">
                  {lesson.criteria.map((item) => (
                    <li key={item} className="flex items-start gap-2.5 text-xs font-bold text-[#111111]">
                      <span
                        aria-hidden
                        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-[4px] border-[1.5px] border-[#111111] bg-white/70"
                      />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {!showSubmitForm ? (
                <button
                  type="button"
                  onClick={() => setShowSubmitForm(true)}
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-xs font-extrabold tracking-wide text-white uppercase transition-colors hover:bg-[#E91E78]"
                >
                  {latestSubmission?.status === 'revision_needed' ? (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      <span>Отправить повторную попытку</span>
                    </>
                  ) : (
                    <>
                      <Film className="h-4 w-4" />
                      <span>Отправить видео</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              ) : (
                <form
                  onSubmit={handlePracticeSubmit}
                  className="space-y-3 rounded-[18px] border border-[#E2DADD] bg-white p-4"
                >
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-extrabold text-[#111111]">
                      Отправка видео (Попытка #{lessonSubmissions.length + 1})
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowSubmitForm(false)}
                      className="text-xs font-semibold text-[#6F686C]"
                    >
                      Отмена
                    </button>
                  </div>

                  <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#111111]/30 bg-[#FAF8F6] px-4 py-4 text-center hover:border-[#E91E78]">
                    <Upload className="h-4 w-4 text-[#E91E78]" />
                    <span className="mt-1 text-xs font-bold text-[#111111]">
                      {fileName
                        ? `${fileName}${durationLabel ? ` (${durationLabel})` : ''}`
                        : 'Загрузить видео с телефона'}
                    </span>
                    <span className="text-[11px] text-[#6F686C]">MP4 / MOV · до 90–120 сек</span>
                    <input type="file" accept="video/*" onChange={handleFilePick} className="hidden" />
                  </label>

                  {videoError && (
                    <p className="rounded-xl bg-[#D94343]/10 px-3 py-2 text-xs font-bold text-[#D94343]">
                      {videoError}
                    </p>
                  )}

                  {videoPreviewUrl && (
                    <video
                      src={videoPreviewUrl}
                      controls
                      className="max-h-36 w-full rounded-xl bg-black object-contain"
                    />
                  )}

                  <input
                    type="url"
                    value={videoLink}
                    onChange={(e) => setVideoLink(e.target.value)}
                    placeholder="Или ссылка на видео (Telegram / облако)"
                    className="min-h-[42px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-xs text-[#111111]"
                  />

                  <textarea
                    rows={2}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Комментарий куратору..."
                    className="w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] p-3 text-xs text-[#111111]"
                  />

                  {uploading && (
                    <div className="space-y-1.5 rounded-xl border border-[#E91E78]/30 bg-[#FCD6E7]/40 p-3">
                      <div className="flex items-center justify-between text-[11px] font-bold text-[#111111]">
                        <span>{uploadStage || 'Загружаем в Kinescope...'}</span>
                        <span className="tabular-nums text-[#E91E78]">{uploadProgress}%</span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                        <div
                          className="h-full rounded-full bg-[#E91E78] transition-all duration-200"
                          style={{ width: `${uploadProgress}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {uploadError && (
                    <div className="space-y-2 rounded-xl bg-[#D94343]/10 px-3 py-2.5 text-xs text-[#D94343]">
                      <p className="font-bold">{uploadError}</p>
                      <button
                        type="button"
                        onClick={() => finalizePracticeSubmit()}
                        className="text-[11px] font-extrabold text-[#111111] underline underline-offset-2"
                      >
                        Отправить локально без Kinescope →
                      </button>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={uploading}
                    className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] text-xs font-extrabold text-white uppercase hover:bg-[#c91666] disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>{uploading ? `Загрузка ${uploadProgress}%` : 'Отправить куратору'}</span>
                  </button>
                </form>
              )}

              {lessonSubmissions.length > 0 && (
                <div className="space-y-2.5">
                  <p className="text-xs font-extrabold text-[#111111]">
                    История попыток и разборы ({lessonSubmissions.length})
                  </p>
                  {lessonSubmissions.map((sub) => {
                    const st = getStatusLabel(sub.status);
                    return (
                      <div
                        key={sub.id}
                        className="rounded-[18px] border border-[#E2DADD] bg-white p-3.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#111111]">
                            Попытка #{sub.attemptNumber} · {sub.submittedAt}
                          </span>
                          <span className={`font-bold ${st.colorClass}`}>{st.text}</span>
                        </div>
                        {(sub.kinescopePlayUrl || sub.kinescopeEmbedUrl) && (
                          <a
                            href={sub.kinescopePlayUrl || sub.kinescopeEmbedUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-bold text-[#E91E78] underline underline-offset-2"
                          >
                            <span>Видео в Kinescope</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                        {sub.curatorStructuredFeedback ? (
                          <div className="mt-2.5 space-y-1.5 rounded-xl bg-[#FAF8F6] p-3">
                            <p>
                              <strong className="text-[#2F855A]">Что получилось:</strong>{' '}
                              {sub.curatorStructuredFeedback.whatWorked}
                            </p>
                            <p>
                              <strong className="text-[#E91E78]">Что улучшить:</strong>{' '}
                              {sub.curatorStructuredFeedback.whatToImprove}
                            </p>
                            <p>
                              <strong className="text-[#111111]">Следующий шаг:</strong>{' '}
                              {sub.curatorStructuredFeedback.nextStep}
                            </p>
                          </div>
                        ) : (
                          sub.curatorFeedback && (
                            <p className="mt-2 rounded-xl bg-[#FAF8F6] p-2.5 text-[#6F686C]">
                              {sub.curatorFeedback}
                            </p>
                          )
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
