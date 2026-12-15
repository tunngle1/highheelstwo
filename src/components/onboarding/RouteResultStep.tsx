import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { DIRECTIONS, getLessonCoverImage, LESSON_MAP, SKILL_MAP } from '../../data/lessons';
import { PersonalRoute } from '../../types/club';
import { PrintStar, StickerPill } from '../EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface RouteResultStepProps {
  memberName?: string;
  directionId: string;
  secondaryDirectionTitle?: string;
  primaryGoalLabel: string;
  previewRoute: PersonalRoute;
  stepIndexLabel: string;
  canCancel?: boolean;
  onFixPointA: () => void;
  onDeferToClub: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

/**
 * ЭКРАН 7 (7/8): Единый экран результата после самооценки (ONB-07, ONB-12, ROUTE-02)
 * Персональный разбор от Кристины + визуальный 4-недельный план с акцентом на навыки и уроки.
 */
export const RouteResultStep: React.FC<RouteResultStepProps> = ({
  memberName,
  directionId,
  secondaryDirectionTitle,
  primaryGoalLabel,
  previewRoute,
  stepIndexLabel,
  canCancel,
  onFixPointA,
  onDeferToClub,
  onBack,
  onCancel,
}) => {
  const [planExpanded, setPlanExpanded] = useState(true);

  const primaryDirTitle =
    DIRECTIONS.find((d) => d.id === directionId)?.title ?? 'Артист';

  const strongSkillNames = (previewRoute.strongestSkills ?? [])
    .slice(0, 2)
    .map((id) => SKILL_MAP[id].name.toLowerCase());

  const focusSkillNames = previewRoute.prioritySkills
    .slice(0, 2)
    .map((id) => SKILL_MAP[id].name.toLowerCase());

  const cleanName = memberName?.trim();
  const strongPhrase =
    strongSkillNames.length > 0 ? strongSkillNames.join(' и ') : 'базовая координация';
  const focusPhrase =
    focusSkillNames.length > 0 ? focusSkillNames.join(' и ') : 'техника и подача';

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={7}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex-1 space-y-3 overflow-y-auto overscroll-y-contain px-5 pt-3 pb-3">
        {/* Заголовок с розовой лентой и звездой */}
        <div className="hhc-tape relative -rotate-[0.7deg] p-4 sm:p-5">
          <PrintStar
            variant="zebra-pink"
            className="pointer-events-none absolute top-1.5 right-2 h-14 w-14 rotate-[15deg] drop-shadow-[0_0_10px_rgba(255,255,255,0.92)]"
          />
          <PrintStar
            variant="steel-six"
            className="pointer-events-none absolute right-12 bottom-2 h-6 w-6 -rotate-[22deg] drop-shadow-[0_0_6px_rgba(255,255,255,0.92)]"
          />
          <div className="pr-14">
            <StickerPill variant="pink" size="xs">
              Предварительный маршрут
            </StickerPill>
            <h1 className="font-display mt-2 text-[32px] leading-[0.92] uppercase text-[#111111]">
              ТВОЙ МАРШРУТ ГОТОВ!
            </h1>
            <p className="mt-1.5 text-xs font-semibold leading-snug text-[#111111]/80">
              Собрала программу на месяц под твой текущий уровень и запрос.
            </p>
          </div>
        </div>

        {/* Личное обращение Кристины с объяснением результата */}
        <div className="hhc-card p-3.5 shadow-club-card">
          <div className="flex items-center gap-3">
            <img
              src="/assets/club/avatar.jpg"
              alt="Кристина Кулакова"
              className="h-10 w-10 shrink-0 rounded-full object-cover ring-2 ring-[#FCD6E7]"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-extrabold text-[#111111]">
                Кристина Кулакова
              </p>
              <p className="text-[11px] font-semibold text-[#E91E78]">
                Разбор твоей анкеты и вектора
              </p>
            </div>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-[#111111]/90">
            {cleanName ? `${cleanName}, я` : 'Я'} посмотрела твою самооценку и цель. У тебя уже
            хорошая опора в направлении{' '}
            <strong className="font-extrabold">«{primaryDirTitle}»</strong> — сильнее всего
            проявлены <strong className="font-extrabold">{strongPhrase}</strong>.
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[#111111]/90">
            Чтобы увереннее прийти к цели{' '}
            <span className="font-semibold text-[#111111]">«{primaryGoalLabel}»</span>, в этом
            месяце делаем главный акцент на{' '}
            <strong className="font-extrabold text-[#E91E78]">{focusPhrase}</strong> — уроки
            откроются по два в понедельник от приоритета к закреплению. Покажи мне короткое
            видео в следующем шаге, чтобы я уточнила детали прямо по твоему движению.
          </p>
        </div>

        {/* Компактное резюме без лишнего текста */}
        <div className="hhc-card grid grid-cols-2 gap-2.5 p-3.5 text-xs shadow-club-card">
          <div>
            <span className="text-[10px] font-bold tracking-wide text-[#6F686C] uppercase">
              Направление
            </span>
            <p className="mt-0.5 font-extrabold text-[#111111]">
              {primaryDirTitle}
              {secondaryDirectionTitle ? (
                <span className="font-semibold text-[#6F686C]"> + {secondaryDirectionTitle}</span>
              ) : null}
            </p>
          </div>
          <div>
            <span className="text-[10px] font-bold tracking-wide text-[#E91E78] uppercase">
              Главный фокус
            </span>
            <p className="mt-0.5 font-extrabold text-[#111111]">{focusSkillNames.join(' · ')}</p>
          </div>
        </div>

        {/* Визуальный ПЛАН НА МЕСЯЦ в стиле карточек с фото слева */}
        <div className="overflow-hidden rounded-[18px] border border-[#EAE3E6] bg-white shadow-club-card">
          <button
            type="button"
            aria-expanded={planExpanded}
            onClick={() => setPlanExpanded((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#FAF8F6]"
          >
            <div className="min-w-0">
              <h2 className="font-display text-[20px] leading-none uppercase text-[#111111]">
                ТВОЙ ПЛАН НА МЕСЯЦ
              </h2>
              <p className="mt-0.5 text-[11px] font-medium text-[#6F686C]">
                6 уроков по 2 в ПН · контроль на 4-й неделе
              </p>
            </div>
            <span className="flex shrink-0 items-center gap-1.5">
              <span className="rounded-full bg-[#FCD6E7] px-2.5 py-1 text-[11px] font-extrabold text-[#111111]">
                {planExpanded ? 'Свернуть' : 'Показать'}
              </span>
              <ChevronDown
                className={`h-4 w-4 text-[#111111] transition-transform duration-200 ${
                  planExpanded ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          <AnimatePresence initial={false}>
            {planExpanded && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.22 }}
                className="overflow-hidden border-t border-[#EAE3E6]"
              >
                <div className="space-y-2 bg-[#FAF8F6]/70 p-3">
                  {previewRoute.weeks.map((week) => {
                    const lessonA = week.assignedLessonIds[0]
                      ? LESSON_MAP[week.assignedLessonIds[0]]
                      : null;
                    const lessonB = week.assignedLessonIds[1]
                      ? LESSON_MAP[week.assignedLessonIds[1]]
                      : null;

                    if (week.isCheckpointWeek) {
                      return (
                        <div
                          key={week.weekNumber}
                          className="flex items-center gap-3 rounded-[16px] border border-[#E91E78]/35 bg-[#FCD6E7]/45 p-2.5"
                        >
                          <div className="h-14 w-14 shrink-0 overflow-hidden rounded-[12px] bg-[#111111]">
                            <img
                              src="/assets/onboarding/legs_bw.jpg"
                              alt="Точка Б"
                              className="h-full w-full object-cover object-center grayscale contrast-115"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10.5px] font-extrabold text-[#E91E78] uppercase">
                                НЕД {week.weekNumber} · {week.unlockDateLabel}
                              </span>
                              <StickerPill variant="pink" size="xs">
                                Контроль
                              </StickerPill>
                            </div>
                            <p className="mt-1 truncate text-xs font-extrabold text-[#111111]">
                              Точка Б · Сравнение прогресса
                            </p>
                          </div>
                        </div>
                      );
                    }

                    const levelA = previewRoute.recommendedLevels[week.focusSkillId] ?? 1;
                    const levelB = previewRoute.recommendedLevels[week.secondarySkillId] ?? 1;

                    return (
                      <div
                        key={week.weekNumber}
                        className="flex items-center gap-3 rounded-[16px] border border-[#EAE3E6] bg-white p-2.5"
                      >
                        <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[12px] bg-[#111111]">
                          <img
                            src={
                              lessonA
                                ? getLessonCoverImage(lessonA)
                                : '/assets/onboarding/dir_technique.jpg'
                            }
                            alt=""
                            className="h-full w-full object-cover object-top grayscale contrast-115"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-extrabold text-[#E91E78] uppercase">
                              НЕД {week.weekNumber} · {week.unlockDateLabel}
                            </span>
                          </div>

                          <div className="mt-1 flex flex-wrap gap-1">
                            <span className="rounded-full bg-[#FCD6E7]/75 px-2 py-0.5 text-[10px] font-extrabold text-[#111111]">
                              {SKILL_MAP[week.focusSkillId].shortName} · Ур. {levelA}
                            </span>
                            <span className="rounded-full bg-[#FAF8F6] px-2 py-0.5 text-[10px] font-bold text-[#6F686C] ring-1 ring-[#EAE3E6]">
                              {SKILL_MAP[week.secondarySkillId].shortName} · Ур. {levelB}
                            </span>
                          </div>

                          <div className="mt-1 space-y-0.5 text-[11px] font-bold leading-snug text-[#111111]">
                            {lessonA && <p className="truncate">• {lessonA.title}</p>}
                            {lessonB && <p className="truncate">• {lessonB.title}</p>}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="relative z-20 space-y-2 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          onClick={onFixPointA}
          whileTap={{ scale: 0.98 }}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78]"
        >
          <span>Зафиксировать точку А</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>

        <button
          type="button"
          onClick={onDeferToClub}
          className="flex min-h-[36px] w-full items-center justify-center text-xs font-bold text-[#6F686C] underline underline-offset-4 hover:text-[#111111]"
        >
          Отправлю видео позже — перейти к маршруту
        </button>
      </div>
    </OrganicScreenShell>
  );
};
