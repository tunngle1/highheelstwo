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
 * ШАГ 7 (7/7): «ТЫ В КЛУБЕ!» — финальная сводка предварительного маршрута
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
        logoTone="dark"
        counterTone="dark"
        progressPercent={100}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col justify-between overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        {/* Blush zine карточка финала */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="rounded-[24px] border border-[#100F11]/12 bg-[#F2B6CC]/55 p-5"
        >
          <span className="inline-flex rounded-full bg-[#100F11] px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-[#F2B6CC] uppercase">
            Маршрут сформирован · 6 уроков / мес
          </span>
          <h1 className="font-display mt-3 text-[28px] leading-[0.98] tracking-[-0.025em] uppercase text-[#100F11] sm:text-[32px]">
            ТЫ В КЛУБЕ!
          </h1>
          <p className="mt-2 text-xs font-semibold leading-relaxed text-[#100F11]/85 sm:text-sm">
            Твой предварительный маршрут на 12 недель готов, а уроки уже назначены в программу.
          </p>
        </motion.div>

        {/* Тёмная карточка итогов */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.06 }}
          className="my-auto rounded-[24px] bg-[#100F11] p-5 text-white shadow-club-floating"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#D62868] text-white">
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              <span className="font-display text-[17px] leading-none uppercase text-white">
                УР. {activeLevel} — {DANCER_LEVELS[activeLevel].name}
              </span>
            </div>
            <span className="font-mono text-sm font-bold text-[#F2B6CC] tabular-nums">
              {evaluation.average_skill_score.toFixed(2)}/10
            </span>
          </div>

          {activeLevel !== evaluation.calculated_level && (
            <p className="mt-2 text-[11px] font-medium text-white/70">
              Изменено вручную (авторасчёт: Ур. {evaluation.calculated_level} —{' '}
              {DANCER_LEVELS[evaluation.calculated_level].label})
            </p>
          )}

          <div className="mt-3.5 border-t border-white/12 pt-3.5 text-xs">
            <p className="font-mono text-[10px] font-bold tracking-wider text-white/55 uppercase">
              Главные приоритеты
            </p>
            <p className="mt-1 font-bold text-[#F2B6CC]">{topPriorityLabels}</p>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-white/75">
            {videoDeferred
              ? 'Базовые уроки уже открыты! Стартовое видео для диагностики можно загрузить позже в разделе «Маршрут».'
              : 'Стартовое видео передано куратору на диагностику. Пока ждёшь разбор, уже открыты базовые уроки.'}
          </p>
        </motion.div>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={savingAssessment}
          onClick={onFinish}
          whileTap={{ scale: 0.98 }}
          className="font-display flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#D62868] px-6 text-[14px] tracking-[0.02em] uppercase text-white shadow-[0_10px_24px_rgba(214,40,104,0.3)] hover:bg-[#b81f57] disabled:opacity-60"
        >
          {savingAssessment ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>СОХРАНЯЕМ ПРОФИЛЬ...</span>
            </>
          ) : (
            <>
              <span>ПЕРЕЙТИ К ПРОГРАММЕ</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </>
          )}
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
