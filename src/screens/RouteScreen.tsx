import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronRight,
  Film,
  Send,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import { getStatusLabel } from '../components/LessonDetailModal';
import { LESSON_MAP, SKILL_MAP } from '../data/lessons';
import { DANCER_LEVELS } from '../engine/levelEngine';
import { getBaseStarterLessons } from '../engine/routeEngine';
import { MemberState } from '../types/club';

interface RouteScreenProps {
  state: MemberState;
  onOpenLesson: (lessonId: string) => void;
  onSelectCurrentWeek: (week: number) => void;
  onSubmitDiagnostic: (params: {
    type: 'diagnostic';
    videoTitle: string;
    videoSourceType: 'file' | 'link' | 'demo';
    videoUrl?: string;
    memberComment: string;
  }) => void;
  onOpenCuratorStudio: () => void;
  onStartOnboarding?: () => void;
}

export const RouteScreen: React.FC<RouteScreenProps> = ({
  state,
  onOpenLesson,
  onSelectCurrentWeek,
  onSubmitDiagnostic,
  onOpenCuratorStudio,
  onStartOnboarding,
}) => {
  const { route, onboarding, submissions, watchedLessonIds } = state;
  const [selectedWeek, setSelectedWeek] = useState<number>(route?.currentWeek ?? 1);
  const [showDiagForm, setShowDiagForm] = useState(false);
  const [diagFileName, setDiagFileName] = useState('');
  const [diagPreviewUrl, setDiagPreviewUrl] = useState<string | undefined>(undefined);
  const [diagLink, setDiagLink] = useState('');
  const [diagComment, setDiagComment] = useState('');

  const baseStarterLessons = getBaseStarterLessons();

  if (!route || !onboarding) {
    return (
      <div className="space-y-6 pb-8">
        <div>
          <p className="text-xs font-semibold text-[#6E6A6D]">
            Личный 12-недельный путь · 6 уроков в месяц
          </p>
          <h1 className="font-display mt-1 text-2xl uppercase text-[#100F11] sm:text-3xl">
            ПЕРСОНАЛЬНЫЙ МАРШРУТ
          </h1>
        </div>

        <section className="editorial-paper-grid rounded-[24px] border border-[#100F11]/12 bg-[#F2B6CC]/55 p-5 sm:p-6">
          <p className="font-mono text-[11px] font-bold tracking-wider text-[#D62868] uppercase">
            ШАГ 1 · ЛИЧНЫЙ ВЕКТОР
          </p>
          <h2 className="font-display mt-1.5 text-xl uppercase text-[#100F11] sm:text-2xl">
            МАРШРУТ ЕЩЁ НЕ СФОРМИРОВАН
          </h2>
          <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#100F11]/80 sm:text-sm">
            Выбери, кем хочешь стать в танце, отметь цели и оцени 6 навыков — алгоритм соберёт
            программу на 12 недель, а куратор уточнит её после диагностики.
          </p>
          {onStartOnboarding && (
            <button
              type="button"
              onClick={onStartOnboarding}
              className="mt-4 inline-flex min-h-[46px] items-center justify-center rounded-full bg-[#100F11] px-6 text-xs font-extrabold tracking-wide text-white uppercase transition-colors hover:bg-[#D62868]"
            >
              Определить личный вектор →
            </button>
          )}
        </section>

        <section className="rounded-[20px] border border-[#E6E1E3] bg-white p-5">
          <p className="text-sm font-bold text-[#100F11]">
            Стартовый пул базовых уроков (открыт уже сейчас)
          </p>
          <p className="mt-1 text-xs text-[#6E6A6D]">
            Пока ты формируешь маршрут, можно сразу начать с базовых классов Level 1:
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {baseStarterLessons.map((lesson) => (
              <button
                key={lesson.id}
                type="button"
                onClick={() => onOpenLesson(lesson.id)}
                className="flex items-center justify-between gap-2 rounded-xl border border-[#E6E1E3] bg-[#F7F5F4] px-3.5 py-2.5 text-left transition-colors hover:border-[#D62868]"
              >
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#100F11]">
                    {lesson.issueCode} · {lesson.title}
                  </p>
                  <p className="text-[11px] text-[#6E6A6D]">
                    {SKILL_MAP[lesson.skillId].shortName} · {lesson.durationMinutes} мин
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#D62868]" />
              </button>
            ))}
          </div>
        </section>
      </div>
    );
  }

  const weekPlan = route.weeks.find((w) => w.weekNumber === selectedWeek) ?? route.weeks[0];
  const diagnosticSubmissions = submissions.filter((s) => s.type === 'diagnostic');
  const latestDiag = diagnosticSubmissions[0];
  const diagStatus = getStatusLabel(latestDiag?.status ?? 'not_submitted');
  const isPreliminaryRoute = route.isPreliminary ?? latestDiag?.status !== 'approved';

  const handleDiagSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitDiagnostic({
      type: 'diagnostic',
      videoTitle: diagFileName || (diagLink ? 'Стартовая диагностика (ссылка)' : 'Стартовое видео-диагностика'),
      videoSourceType: diagFileName ? 'file' : diagLink ? 'link' : 'demo',
      videoUrl: diagPreviewUrl || diagLink || undefined,
      memberComment: diagComment.trim() || 'Отправляю стартовое видео для диагностики и настройки маршрута.',
    });
    setShowDiagForm(false);
    setDiagFileName('');
    setDiagPreviewUrl(undefined);
    setDiagLink('');
    setDiagComment('');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Screen Heading */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#777174]">
            Цикл #{route.cycleNumber} · Ориентир: 6 уроков / мес (18 за 12 нед.) ·{' '}
            {route.startedAt} — {route.targetEndDate}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl uppercase text-[#111111] sm:text-4xl">
              ПЕРСОНАЛЬНЫЙ МАРШРУТ
            </h1>
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                isPreliminaryRoute
                  ? 'bg-[#F4A6C8]/35 text-[#111111]'
                  : 'bg-[#3D8B68]/15 text-[#3D8B68]'
              }`}
            >
              {isPreliminaryRoute
                ? 'Предварительный (по самооценке)'
                : 'Подтверждён куратором по видео'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenCuratorStudio}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 self-start rounded-full border border-[#111111] bg-white px-4 text-xs font-bold text-[#111111] whitespace-nowrap transition-colors hover:bg-[#111111] hover:text-white"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Корректировка куратора (демо)</span>
        </button>
      </div>

      {/* Active Dancer Level & Gap Compensation Summary */}
      {onboarding.levelAssessment && (
        <section className="rounded-[20px] bg-[#111111] p-5 text-white shadow-club-card">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold tracking-[0.12em] text-[#F4A6C8] uppercase">
                БАЗОВЫЙ УРОВЕНЬ МАРШРУТА · ШКАЛА {DANCER_LEVELS[route.baseLevel].rangeLabel}
              </p>
              <h2 className="font-display mt-1 text-2xl uppercase">
                УРОВЕНЬ {route.baseLevel} — {DANCER_LEVELS[route.baseLevel].name}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-white/75">
                {DANCER_LEVELS[route.baseLevel].description}
              </p>
            </div>
            <div className="rounded-2xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-right">
              <p className="text-[10px] font-semibold text-white/65 uppercase">Ср. балл анкеты</p>
              <p className="font-display text-2xl text-[#F20A83] tabular-nums">
                {onboarding.levelAssessment.average_skill_score.toFixed(2)}
                <span className="text-xs text-white/60">/10</span>
              </p>
              {onboarding.levelAssessment.level_was_changed && (
                <p className="mt-0.5 text-[10px] text-[#F4A6C8]">
                  Авторасчёт: {DANCER_LEVELS[onboarding.levelAssessment.calculated_level].label}
                </p>
              )}
            </div>
          </div>

          {route.gapCompensatedSkills.length > 0 && (
            <div className="mt-3.5 rounded-xl border border-[#F20A83]/40 bg-[#F20A83]/12 px-3.5 py-2.5 text-xs text-white/90">
              <span className="font-bold text-[#F4A6C8]">Компенсация пробелов в маршруте: </span>
              <span>
                повышен приоритет и добавлены закрывающие уроки для навыков —{' '}
                {route.gapCompensatedSkills
                  .map(
                    (id) =>
                      `${SKILL_MAP[id].name} (Ур. ${route.recommendedLevels[id]})`
                  )
                  .join(', ')}
                .
              </span>
            </div>
          )}
        </section>
      )}

      {/* Diagnostic video card */}
      <section className="rounded-[20px] border border-[#E7DFE2] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Film className="h-4 w-4 text-[#F20A83]" />
            <h2 className="text-sm font-bold text-[#111111]">Стартовая видео-диагностика</h2>
          </div>
          <span className={`text-xs font-bold ${diagStatus.colorClass}`}>{diagStatus.text}</span>
        </div>

        {isPreliminaryRoute && (
          <div className="mt-3 rounded-2xl border border-[#F20A83]/25 bg-[#FAF2F5] p-3.5 text-xs">
            <p className="font-bold text-[#111111]">
              Стартовый пул базовых уроков (доступно пока ждёшь диагностику)
            </p>
            <p className="mt-0.5 text-[#777174]">
              Куратор посмотрит видео и скорректирует план, а базовые уроки Level 1 открыты уже
              сейчас:
            </p>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {baseStarterLessons.map((lesson) => (
                <button
                  key={lesson.id}
                  type="button"
                  onClick={() => onOpenLesson(lesson.id)}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#E7DFE2] bg-white px-3 py-2 text-left transition-colors hover:border-[#F20A83]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold text-[#111111]">
                      {lesson.issueCode} · {lesson.title}
                    </p>
                    <p className="text-[10px] text-[#777174]">
                      {SKILL_MAP[lesson.skillId].shortName} · {lesson.durationMinutes} мин
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-[#F20A83]" />
                </button>
              ))}
            </div>
          </div>
        )}

        {latestDiag ? (
          <div className="mt-3 space-y-2.5 text-xs">
            <p className="text-[#777174]">
              {latestDiag.videoTitle} · Отправлено: {latestDiag.submittedAt}
            </p>
            {latestDiag.curatorFeedback && (
              <div className="rounded-xl bg-[#F7F3F2] p-3.5">
                <p className="font-bold text-[#111111]">
                  Заключение куратора ({latestDiag.curatorName}):
                </p>
                <p className="mt-1 leading-relaxed text-[#777174]">{latestDiag.curatorFeedback}</p>
              </div>
            )}
            {latestDiag.status === 'revision_needed' && (
              <button
                type="button"
                onClick={() => setShowDiagForm(true)}
                className="min-h-[42px] rounded-full bg-[#F20A83] px-5 text-xs font-bold text-white uppercase"
              >
                Отправить повторную диагностику
              </button>
            )}
          </div>
        ) : (
          <div className="mt-2.5">
            <p className="text-xs leading-relaxed text-[#777174]">
              Ты выбрала отправить стартовое видео позже. Загрузи 1–1,5 минуты танца, когда будешь
              готова — куратор оценит фактические навыки и при необходимости скорректирует маршрут.
            </p>
            {!showDiagForm && (
              <button
                type="button"
                onClick={() => setShowDiagForm(true)}
                className="mt-3 min-h-[44px] rounded-full bg-[#F20A83] px-5 text-xs font-extrabold tracking-wide text-white uppercase hover:bg-[#d80774]"
              >
                Загрузить стартовое видео
              </button>
            )}
          </div>
        )}

        {showDiagForm && (
          <form onSubmit={handleDiagSubmit} className="mt-4 space-y-3 rounded-2xl bg-[#F7F3F2] p-4">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#777174]/40 bg-white px-4 py-4 text-center hover:border-[#F20A83]">
              <Upload className="h-5 w-5 text-[#F20A83]" />
              <span className="mt-1 text-xs font-bold text-[#111111]">
                {diagFileName || 'Выбрать видеофайл (MP4 / MOV)'}
              </span>
              <input
                type="file"
                accept="video/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setDiagFileName(file.name);
                  setDiagPreviewUrl(URL.createObjectURL(file));
                }}
                className="hidden"
              />
            </label>
            <input
              type="url"
              value={diagLink}
              onChange={(e) => setDiagLink(e.target.value)}
              placeholder="Или ссылка на видео (Telegram / облако)"
              className="min-h-[44px] w-full rounded-xl border border-[#E7DFE2] bg-white px-3.5 text-xs text-[#111111]"
            />
            <textarea
              rows={2}
              value={diagComment}
              onChange={(e) => setDiagComment(e.target.value)}
              placeholder="Комментарий куратору..."
              className="w-full rounded-xl border border-[#E7DFE2] bg-white p-3 text-xs text-[#111111]"
            />
            <div className="flex items-center gap-2">
              <button
                type="submit"
                className="flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-full bg-[#111111] text-xs font-bold text-white uppercase hover:bg-[#F20A83]"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Отправить куратору</span>
              </button>
              <button
                type="button"
                onClick={() => setShowDiagForm(false)}
                className="min-h-[44px] rounded-full border border-[#E7DFE2] bg-white px-4 text-xs font-bold text-[#777174]"
              >
                Отмена
              </button>
            </div>
          </form>
        )}
      </section>

      {/* Priority skills ranking & difficulty levels */}
      <section className="rounded-[20px] border border-[#E7DFE2] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#111111]">
            Приоритетные навыки и подобранный уровень сложности
          </h2>
          {route.curatorOverride && (
            <span className="text-xs font-bold text-[#F20A83]">
              Скорректировано куратором · {route.curatorOverride.updatedAt}
            </span>
          )}
        </div>

        {route.curatorOverride && (
          <p className="mt-2 text-xs leading-relaxed text-[#777174]">
            Комментарий куратора ({route.curatorOverride.curatorName}): «
            {route.curatorOverride.note}»
          </p>
        )}

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {route.prioritySkills.map((skillId, idx) => {
            const skill = SKILL_MAP[skillId];
            const lvl = route.recommendedLevels[skillId];
            const isTop3 = idx < 3;
            return (
              <div
                key={skillId}
                className={`rounded-2xl border p-3.5 ${
                  isTop3 ? 'border-[#111111] bg-[#111111] text-white' : 'border-[#E7DFE2] bg-[#F7F3F2] text-[#111111]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className={isTop3 ? 'text-[#F4A6C8]' : 'text-[#777174]'}>
                    Приоритет 0{idx + 1}
                  </span>
                  <span className="font-bold">Ур. {lvl}</span>
                </div>
                <p className="mt-1.5 text-sm font-bold">{skill.name}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 12-Week Horizontal Selector */}
      <section>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#111111]">Программа на 12 недель</h2>
          <span className="text-xs text-[#777174]">
            Активная неделя: <strong className="text-[#111111]">{route.currentWeek}</strong>
          </span>
        </div>

        <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
          {route.weeks.map((week) => {
            const isSelected = week.weekNumber === selectedWeek;
            const isCurrent = week.weekNumber === route.currentWeek;
            const isPast = week.weekNumber < route.currentWeek;
            return (
              <button
                key={week.weekNumber}
                type="button"
                onClick={() => setSelectedWeek(week.weekNumber)}
                className={`flex min-h-[60px] min-w-[66px] shrink-0 flex-col items-center justify-center rounded-2xl border px-3 transition-colors ${
                  isSelected
                    ? 'border-[#F20A83] bg-[#F20A83] text-white'
                    : isCurrent
                    ? 'border-[#111111] bg-[#111111] text-white'
                    : isPast
                    ? 'border-[#E7DFE2] bg-white text-[#111111]'
                    : 'border-[#E7DFE2] bg-white/70 text-[#777174] hover:border-[#111111]/40'
                }`}
              >
                <span className="text-[10px] font-semibold opacity-80">НЕД</span>
                <span className="font-display text-base tabular-nums">{week.weekNumber}</span>
              </button>
            );
          })}
        </div>

        {/* Selected Week Detailed Card */}
        <div className="mt-4 rounded-[24px] border border-[#E7DFE2] bg-white p-5 shadow-club-card sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-bold text-[#F20A83]">
                Неделя {weekPlan.weekNumber} из 12 · Фаза «{weekPlan.phase}»
              </p>
              <h3 className="font-display mt-1 text-xl uppercase text-[#111111]">
                {SKILL_MAP[weekPlan.focusSkillId].name} +{' '}
                {SKILL_MAP[weekPlan.secondarySkillId].shortName}
              </h3>
            </div>
            {weekPlan.weekNumber !== route.currentWeek && (
              <button
                type="button"
                onClick={() => onSelectCurrentWeek(weekPlan.weekNumber)}
                className="min-h-[38px] rounded-full border border-[#E7DFE2] px-3.5 text-xs font-semibold text-[#777174] hover:border-[#111111] hover:text-[#111111]"
              >
                Сделать текущей неделей
              </button>
            )}
          </div>

          <p className="mt-2.5 text-sm leading-relaxed text-[#777174]">{weekPlan.weeklyMission}</p>

          {/* Assigned lessons for this week */}
          <div className="mt-5">
            <p className="text-xs font-bold tracking-wider text-[#777174] uppercase">
              Назначенные уроки недели ({weekPlan.assignedLessonIds.length})
            </p>
            <div className="mt-3 space-y-2.5">
              {weekPlan.assignedLessonIds.map((lessonId) => {
                const lesson = LESSON_MAP[lessonId];
                if (!lesson) return null;
                const watched = watchedLessonIds.includes(lesson.id);
                const latestSub = submissions.find(
                  (s) => s.type === 'practice' && s.lessonId === lesson.id
                );
                const st = getStatusLabel(latestSub?.status ?? 'not_submitted');

                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onOpenLesson(lesson.id)}
                    className="flex w-full items-center justify-between gap-3 rounded-2xl border border-[#E7DFE2] bg-[#F7F3F2] p-4 text-left transition-colors hover:border-[#F20A83]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs text-[#777174]">
                        {lesson.issueCode} · {lesson.levelLabel} · {lesson.durationMinutes} мин
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-[#111111]">{lesson.title}</p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                        <span
                          className={
                            watched ? 'font-semibold text-[#3D8B68]' : 'text-[#777174]'
                          }
                        >
                          {watched ? '✓ Урок просмотрен' : 'Не просмотрен'}
                        </span>
                        <span aria-hidden="true" className="text-[#E7DFE2]">
                          ·
                        </span>
                        <span className={`font-semibold ${st.colorClass}`}>{st.text}</span>
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 shrink-0 text-[#777174]" />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Criteria checklist */}
          <div className="mt-5 border-t border-[#E7DFE2] pt-4">
            <p className="text-xs font-bold tracking-wider text-[#777174] uppercase">
              Критерии выполнения недели
            </p>
            <ul className="mt-2.5 space-y-2">
              {weekPlan.criteria.map((c, i) => {
                const weekApproved = weekPlan.assignedLessonIds.some((lid) =>
                  submissions.some(
                    (s) => s.lessonId === lid && s.status === 'approved'
                  )
                );
                return (
                  <li key={`${c}-${i}`} className="flex items-start gap-2.5 text-xs text-[#111111]">
                    {weekApproved ? (
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#3D8B68]" />
                    ) : (
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#777174]" />
                    )}
                    <span>{c}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
};
