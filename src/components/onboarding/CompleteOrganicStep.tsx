import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { SKILLS } from '../../data/lessons';
import { DifficultyLevel, SkillId } from '../../types/club';
import { DANCER_LEVELS, type LevelEvaluationResult } from '../../engine/levelEngine';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface CompleteOrganicStepProps {
  evaluation: LevelEvaluationResult;
  activeLevel: DifficultyLevel;
  previewPriorities: SkillId[];
  videoDeferred: boolean;
  savingAssessment: boolean;
  stepIndexLabel: string;
  canCancel?: boolean;
  onFinish: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

/**
 * ШАГ 7 (7/7): «ТЫ В КЛУБЕ!» — итоговая карточка предварительного маршрута
 */
export const CompleteOrganicStep: React.FC<CompleteOrganicStepProps> = ({
  evaluation,
  activeLevel,
  previewPriorities,
  videoDeferred,
  savingAssessment,
  stepIndexLabel,
  canCancel,
  onFinish,
  onBack,
  onCancel,
}) => {
  const topPriorityLabels = previewPriorities
    .slice(0, 3)
    .map((id) => SKILLS.find((s) => s.id === id)?.shortName)
    .filter(Boolean)
    .join(' → ');

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={8}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col justify-between overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        <div className="hhc-tape -rotate-[0.8deg] p-5">
          <span className="inline-flex rounded-full bg-[#111111] px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-[#FCD6E7] uppercase">
            Схема 3+1 · 2 урока в понедельник
          </span>
          <h1 className="font-display mt-3 text-[34px] leading-[0.94] uppercase text-[#111111]">
            ТЫ В КЛУБЕ!
          </h1>
          <p className="mt-2 text-xs font-semibold leading-relaxed text-[#111111]/85 sm:text-sm">
            Твоя предварительная программа готова: 3 недели по 2 урока в понедельник и 4-я
            контрольная неделя.
          </p>
        </div>

        <div className="my-auto rounded-[24px] bg-[#111111] p-5 text-white shadow-club-floating">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E91E78] text-white">
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              <span className="font-display text-xl leading-none uppercase text-white">
                УР. {activeLevel} — {DANCER_LEVELS[activeLevel].name}
              </span>
            </div>
            <span className="font-mono text-sm font-bold text-[#FCD6E7] tabular-nums">
              {evaluation.average_skill_score.toFixed(2)}/10
            </span>
          </div>

          <div className="mt-3.5 border-t border-white/12 pt-3.5 text-xs">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
              Ориентиры (уточнит куратор по Точке А)
            </p>
            <p className="mt-1 font-bold text-[#FCD6E7]">{topPriorityLabels}</p>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-white/75">
            {videoDeferred
              ? 'Базовые уроки уже открыты! Видео Точки А можно сдать позже в разделе «Мой путь».'
              : 'Видео Точки А передано куратору. Пока ждёшь разбор — базовые уроки уже доступны.'}
          </p>
        </div>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={savingAssessment}
          onClick={onFinish}
          whileTap={{ scale: 0.98 }}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(233,30,120,0.3)] hover:bg-[#c91666] disabled:opacity-60"
        >
          {savingAssessment ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Сохраняем профиль...</span>
            </>
          ) : (
            <>
              <span>Перейти к программе</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
