import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { ONBOARDING_GOALS } from '../../data/lessons';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface GoalsOrganicStepProps {
  selectedGoals: string[];
  availableGoals?: string[];
  directionTitle?: string;
  stepIndexLabel: string;
  canCancel?: boolean;
  onToggleGoal: (goal: string) => void;
  onBack: () => void;
  onNext: () => void;
  onCancel?: () => void;
}

/**
 * ШАГ 2 (2/7): «ТВОИ ЦЕЛИ» — цели, адаптированные под выбранный архетип
 */
export const GoalsOrganicStep: React.FC<GoalsOrganicStepProps> = ({
  selectedGoals,
  availableGoals,
  directionTitle,
  stepIndexLabel,
  canCancel,
  onToggleGoal,
  onBack,
  onNext,
  onCancel,
}) => {
  const goalsList = availableGoals && availableGoals.length > 0 ? availableGoals : ONBOARDING_GOALS;

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        logoTone="dark"
        counterTone="dark"
        progressPercent={28}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        <div>
          {directionTitle && (
            <span className="inline-flex rounded-full bg-[#F2B6CC]/60 px-3 py-1 font-mono text-[10.5px] font-bold tracking-wide text-[#100F11] uppercase">
              Вектор: {directionTitle}
            </span>
          )}
          <h1 className="font-display mt-2.5 text-[28px] leading-[1.0] tracking-[-0.025em] uppercase text-[#100F11] sm:text-[32px]">
            ТВОИ <span className="text-[#D62868]">ЦЕЛИ</span>
          </h1>
          <p className="mt-1.5 text-xs font-semibold text-[#6E6A6D] sm:text-sm">
            Отметь от 1 до 4 приоритетов — под них выстроим акценты программы.
            {selectedGoals.length > 0 && (
              <span className="ml-1.5 font-mono font-bold text-[#D62868] tabular-nums">
                · {selectedGoals.length}
              </span>
            )}
          </p>
        </div>

        <div className="my-auto space-y-2.5 py-4">
          {goalsList.map((goal, idx) => {
            const selected = selectedGoals.includes(goal);

            return (
              <motion.button
                key={goal}
                type="button"
                onClick={() => onToggleGoal(goal)}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22, delay: idx * 0.03 }}
                whileTap={{ scale: 0.985 }}
                className={`group flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[18px] border px-4 py-3 text-left transition-colors ${
                  selected
                    ? 'border-[#100F11] bg-[#100F11] text-white shadow-club-card'
                    : 'border-[#E6E1E3] bg-white text-[#100F11] hover:border-[#100F11]/35'
                }`}
                aria-pressed={selected}
              >
                <span className="text-[13.5px] font-bold leading-snug">{goal}</span>

                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                    selected
                      ? 'bg-[#D62868] text-white'
                      : 'bg-[#F7F5F4] text-[#6E6A6D] group-hover:bg-[#E6E1E3]'
                  }`}
                >
                  {selected ? (
                    <Check className="h-4 w-4" strokeWidth={3} />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.2} />
                  )}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          onClick={onNext}
          whileTap={{ scale: 0.98 }}
          className="font-display flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#D62868] px-6 text-[15px] tracking-[0.02em] uppercase text-white shadow-[0_10px_24px_rgba(214,40,104,0.3)] transition-colors hover:bg-[#b81f57]"
        >
          <span>ДАЛЕЕ</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
