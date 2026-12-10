import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { DIRECTIONS, LESSON_MAP, SKILL_MAP } from '../../data/lessons';
import { PersonalRoute } from '../../types/club';
import { StickerPill } from '../EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface RouteResultStepProps {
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
 * Показывает направление, основную цель, сильные стороны, фокус и 4-недельный план без общего уровня.
 */
export const RouteResultStep: React.FC<RouteResultStepProps> = ({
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
  const [planExpanded, setPlanExpanded] = useState(false);

  const primaryDirTitle =
    DIRECTIONS.find((d) => d.id === directionId)?.title ?? 'Артист';

  const strongSkillNames = (previewRoute.strongestSkills ?? [])
    .slice(0, 2)
    .map((id) => SKILL_MAP[id].name.toLowerCase());

  const focusSkillNames = previewRoute.prioritySkills
    .slice(0, 2)
    .map((id) => SKILL_MAP[id].name.toLowerCase());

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

      <div className="relative z-10 flex-1 space-y-3.5 overflow-y-auto overscroll-y-contain px-5 pt-3 pb-3">
        {/* Заголовок с розовой лентой */}
        <div className="hhc-tape relative -rotate-[0.7deg] p-4 sm:p-5">
          <StickerPill variant="pink" size="xs">
            Предварительный маршрут
          </StickerPill>
          <h1 className="font-display mt-2 text-[32px] leading-[0.92] uppercase text-[#111111]">
            ТВОЙ МАРШРУТ ГОТОВ!
          </h1>
          <p className="mt-1.5 text-xs font-semibold leading-relaxed text-[#111111]/80">
            Теперь мы знаем, к чему идём и над чем будем работать в ближайший месяц.
          </p>
        </div>

        {/* Резюме без общего уровня */}
        <div className="hhc-card space-y-2.5 p-4 text-xs shadow-club-card">
          <div>
            <span className="text-[10.5px] font-bold tracking-wide text-[#6F686C] uppercase">
              Твоё направление
            </span>
            <p className="mt-0.5 text-sm font-extrabold text-[#111111] uppercase">
              {primaryDirTitle}
              {secondaryDirectionTitle ? (
                <span className="font-bold text-[#6F686C] normal-case">
                  {' '}
                  + {secondaryDirectionTitle}
                </span>
              ) : null}
            </p>
          </div>

          <div className="border-t border-[#EAE3E6] pt-2">
            <span className="text-[10.5px] font-bold tracking-wide text-[#6F686C] uppercase">
              К чему мы идём
            </span>
            <p className="mt-0.5 font-bold leading-snug text-[#111111]">{primaryGoalLabel}</p>
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-[#EAE3E6] pt-2 sm:grid-cols-2">
            <div>
              <span className="text-[10.5px] font-bold tracking-wide text-[#6F686C] uppercase">
                Твои сильные стороны
              </span>
              <p className="mt-0.5 font-bold text-[#111111]">
                {strongSkillNames.join(' · ') || 'определяются по анкете'}
              </p>
            </div>
            <div>
              <span className="text-[10.5px] font-bold tracking-wide text-[#E91E78] uppercase">
                На чём сфокусируемся
              </span>
              <p className="mt-0.5 font-bold text-[#111111]">
                {focusSkillNames.join(' · ')}
              </p>
            </div>
          </div>
        </div>

        {/* Сворачиваемый ПЛАН НА МЕСЯЦ (4 недели, 6 уникальных дисциплин) */}
        <div className="overflow-hidden rounded-[18px] border border-[#EAE3E6] bg-white shadow-club-card">
          <button
            type="button"
            aria-expanded={planExpanded}
            onClick={() => setPlanExpanded((v) => !v)}
            className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#FAF8F6]"
          >
            <div className="min-w-0">
              <h2 className="font-display text-[20px] leading-none uppercase text-[#111111]">
                ТВОЙ ПЛАН НА МЕСЯЦ
              </h2>
              <p className="mt-1 text-[11px] font-medium text-[#6F686C]">
                4 недели · 6 уроков · по 2 в понедельник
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
                <div className="space-y-2 bg-[#FAF8F6]/70 p-3.5">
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
                          className="rounded-[16px] border border-[#E91E78]/35 bg-[#FCD6E7]/45 p-3.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-extrabold text-[#E91E78] uppercase">
                              НЕДЕЛЯ {week.weekNumber}
                            </span>
                            <span className="text-[11px] font-bold text-[#6F686C]">
                              {week.unlockDateLabel}
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-extrabold text-[#111111]">
                            Смотрим твой прогресс
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#111111]/75">
                            Контрольная неделя: сравнение Точки А и Точки Б, обратная связь от
                            куратора.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={week.weekNumber}
                        className="rounded-[16px] border border-[#EAE3E6] bg-white p-3.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold text-[#E91E78] uppercase">
                            НЕДЕЛЯ {week.weekNumber} · {SKILL_MAP[week.focusSkillId].shortName} +{' '}
                            {SKILL_MAP[week.secondarySkillId].shortName}
                          </span>
                          <span className="text-[11px] font-bold text-[#6F686C]">
                            {week.unlockDateLabel}
                          </span>
                        </div>

                        <div className="mt-2 space-y-1.5">
                          {[lessonA, lessonB].map(
                            (les) =>
                              les && (
                                <div
                                  key={les.id}
                                  className="rounded-xl bg-[#FAF8F6] px-2.5 py-2 text-[11px]"
                                >
                                  <p className="font-extrabold text-[#111111]">
                                    {SKILL_MAP[les.skillId].name}: {les.title}
                                  </p>
                                  <p className="mt-0.5 line-clamp-1 text-[#6F686C]">
                                    {les.subtitle}
                                  </p>
                                </div>
                              )
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <p className="rounded-[14px] border border-[#EAE3E6] bg-white px-3.5 py-2.5 text-xs leading-relaxed text-[#6F686C]">
          Осталось познакомить куратора с твоим танцем, чтобы он проверил маршрут и дал свои
          рекомендации.
        </p>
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
