import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { ONBOARDING_GOALS } from '../../data/lessons';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface GoalsOrganicStepProps {
  selectedGoals: string[];
  availableGoals?: string[];
  customGoalText: string;
  directionTitle?: string;
  stepIndexLabel: string;
  canCancel?: boolean;
  onToggleGoal: (goal: string) => void;
  onChangeCustomGoal: (value: string) => void;
  onBack: () => void;
  onNext: () => void;
  onCancel?: () => void;
}

/**
 * ШАГ 2 (2/8): «ТВОИ ЦЕЛИ» — цели зависят от выбранного направления + свой вариант (ONB-04)
 */
export const GoalsOrganicStep: React.FC<GoalsOrganicStepProps> = ({
  selectedGoals,
  availableGoals,
  customGoalText,
  directionTitle,
  stepIndexLabel,
  canCancel,
  onToggleGoal,
  onChangeCustomGoal,
  onBack,
  onNext,
  onCancel,
}) => {
  const goalsList = availableGoals && availableGoals.length > 0 ? availableGoals : ONBOARDING_GOALS;
  const totalCount = selectedGoals.length + (customGoalText.trim() ? 1 : 0);

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={2}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        <div>
          {directionTitle && (
            <span className="inline-flex rounded-full bg-[#FCD6E7] px-3 py-1 font-mono text-[10px] font-bold tracking-wide text-[#111111] uppercase">
              Направление: {directionTitle}
            </span>
          )}
          <h1 className="font-display mt-2.5 text-[32px] leading-[0.94] uppercase text-[#111111] sm:text-[36px]">
            ТВОИ <span className="text-[#E91E78]">ЦЕЛИ</span>
          </h1>
          <p className="mt-1.5 text-xs font-medium text-[#6F686C]">
            Отметь важные достижения для направления ({totalCount}).
          </p>
        </div>

        <div className="my-auto space-y-2.5 py-4">
          {goalsList.map((goal) => {
            const selected = selectedGoals.includes(goal);

            return (
              <motion.button
                key={goal}
                type="button"
                onClick={() => onToggleGoal(goal)}
                whileTap={{ scale: 0.985 }}
                className={`flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[18px] border px-4 py-3 text-left transition-colors ${
                  selected
                    ? 'border-[#E91E78]/45 bg-[#FCD6E7] text-[#111111] shadow-club-card'
                    : 'border-[#EAE3E6] bg-white text-[#111111] hover:border-[#111111]/25'
                }`}
                aria-pressed={selected}
              >
                <span className="text-xs font-extrabold leading-snug sm:text-sm">{goal}</span>

                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    selected
                      ? 'border-[#E91E78] bg-[#E91E78] text-white'
                      : 'border-[#111111]/25 bg-white text-transparent'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                </span>
              </motion.button>
            );
          })}

          <div className="pt-1">
            <input
              type="text"
              value={customGoalText}
              onChange={(e) => onChangeCustomGoal(e.target.value)}
              placeholder="Свой вариант достижения (необязательно)..."
              className="min-h-[44px] w-full rounded-[16px] border border-[#EAE3E6] bg-white px-4 text-xs font-semibold text-[#111111] placeholder:text-[#6F686C]/70 focus:border-[#E91E78] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={totalCount === 0}
          onClick={onNext}
          whileTap={totalCount > 0 ? { scale: 0.98 } : undefined}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>{totalCount > 0 ? 'Продолжить' : 'Выбери хотя бы 1 цель'}</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
