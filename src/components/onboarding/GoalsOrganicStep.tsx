import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { CLUB_GOALS } from '../../data/lessons';
import { DirectionId } from '../../types/club';
import { hapticSelection } from '../../utils/haptics';
import { PrintStar, StickerPill } from '../EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface GoalsOrganicStepProps {
  selectedGoalIds: string[];
  primaryGoalId: string | null;
  selectedDirections: DirectionId[];
  directionTitle?: string;
  stepIndexLabel: string;
  canCancel?: boolean;
  onToggleGoal: (goalId: string) => void;
  onMakePrimaryGoal: (goalId: string) => void;
  onBack: () => void;
  onNext: () => void;
  onCancel?: () => void;
}

/**
 * ЭКРАН 4 (4/8): «К ЧЕМУ БУДЕМ ИДТИ?» (ONB-04, ONB-09, ONB-10 [И])
 * До 3 целей из 9, одна основная маршрутная. Без произвольного ввода текста.
 */
export const GoalsOrganicStep: React.FC<GoalsOrganicStepProps> = ({
  selectedGoalIds,
  primaryGoalId,
  selectedDirections,
  directionTitle,
  stepIndexLabel,
  canCancel,
  onToggleGoal,
  onMakePrimaryGoal,
  onBack,
  onNext,
  onCancel,
}) => {
  const orderedGoals = React.useMemo(() => {
    if (selectedDirections.length === 0) return CLUB_GOALS;
    const matched = CLUB_GOALS.filter((g) =>
      selectedDirections.some((dir) => g.recommendedDirections.includes(dir))
    );
    const rest = CLUB_GOALS.filter(
      (g) => !selectedDirections.some((dir) => g.recommendedDirections.includes(dir))
    );
    return [...matched, ...rest];
  }, [selectedDirections]);

  const limitReached = selectedGoalIds.length >= 3;
  const hasValidPrimary = Boolean(
    primaryGoalId &&
      selectedGoalIds.includes(primaryGoalId) &&
      CLUB_GOALS.find((g) => g.id === primaryGoalId)?.isRoutable
  );
  const orderedSelectedIds = React.useMemo(() => {
    if (!primaryGoalId || !selectedGoalIds.includes(primaryGoalId)) return selectedGoalIds;
    return [primaryGoalId, ...selectedGoalIds.filter((id) => id !== primaryGoalId)];
  }, [selectedGoalIds, primaryGoalId]);
  const canProceed = selectedGoalIds.length > 0 && hasValidPrimary;

  return (
    <OrganicScreenShell tone="light">
      <PrintStar
        variant="leopard-starburst-center"
        className="pointer-events-none absolute bottom-20 -left-12 z-0 h-44 w-44 -rotate-[18deg] opacity-[0.15]"
      />
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={5}
        totalSteps={10}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-3.5 pb-2">
        <div>
          {directionTitle && (
            <StickerPill variant="pink" size="xs">
              {directionTitle}
            </StickerPill>
          )}
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <h1 className="font-display text-[32px] leading-[0.94] uppercase text-[#111111] sm:text-[36px]">
              К ЧЕМУ <span className="text-[#E91E78]">БУДЕМ ИДТИ?</span>
            </h1>
            <span className="shrink-0 text-xs font-extrabold text-[#E91E78] tabular-nums">
              {selectedGoalIds.length}/3
            </span>
          </div>
          <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#6F686C]">
            Какие цели для тебя важнее всего в ближайшие 1–3 месяца? Выбери до трёх целей и выдели
            основную.
          </p>
        </div>

        <div className="mt-3.5 grid grid-cols-2 auto-rows-fr gap-2 pb-2">
          {orderedGoals.map((goal) => {
            const isSelected = selectedGoalIds.includes(goal.id);
            const isPrimary = isSelected && primaryGoalId === goal.id && goal.isRoutable;
            const orderNumber = isSelected ? orderedSelectedIds.indexOf(goal.id) + 1 : null;
            const isDisabled = !isSelected && limitReached;

            return (
              <div
                key={goal.id}
                className={`flex h-full flex-col rounded-[16px] border px-3 py-2.5 transition-colors ${
                  isSelected
                    ? 'border-[#E91E78]/50 bg-[#FCD6E7] text-[#111111] shadow-club-card'
                    : isDisabled
                    ? 'border-[#EAE3E6] bg-white/60 text-[#6F686C]/50'
                    : 'border-[#EAE3E6] bg-white text-[#111111] hover:border-[#111111]/25'
                }`}
              >
                <motion.button
                  type="button"
                  disabled={isDisabled}
                  onClick={() => {
                    hapticSelection();
                    onToggleGoal(goal.id);
                  }}
                  whileTap={isDisabled ? undefined : { scale: 0.98 }}
                  className={`flex flex-1 flex-col text-left disabled:cursor-not-allowed ${
                    isSelected ? 'justify-start' : 'justify-center'
                  }`}
                  aria-pressed={isSelected}
                >
                  <span className="block text-[12px] font-extrabold leading-snug">
                    {goal.label}
                  </span>
                </motion.button>

                {isSelected && (
                  <div className="mt-2 flex shrink-0 items-center justify-between gap-1">
                    {orderNumber !== null ? (
                      <StickerPill variant={isPrimary ? 'hot' : 'pink'} size="xs">
                        {isPrimary ? `${orderNumber} · ОСНОВНАЯ` : `${orderNumber}`}
                      </StickerPill>
                    ) : (
                      <span />
                    )}

                    {goal.isRoutable && !isPrimary && (
                      <button
                        type="button"
                        onClick={() => {
                          hapticSelection();
                          onMakePrimaryGoal(goal.id);
                        }}
                        className="rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-extrabold text-[#111111] transition-colors hover:bg-[#111111] hover:text-white whitespace-nowrap"
                      >
                        Основная
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {selectedGoalIds.length > 0 && !hasValidPrimary && (
          <div className="mt-2 rounded-2xl bg-[#111111] px-3.5 py-2.5 text-xs font-bold text-[#FCD6E7]">
            Для расчёта маршрута выбери хотя бы одну танцевальную цель как основную.
          </div>
        )}
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={!canProceed}
          onClick={onNext}
          whileTap={canProceed ? { scale: 0.98 } : undefined}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>
            {canProceed
              ? 'Продолжить'
              : selectedGoalIds.length === 0
              ? 'Выбери до 3 целей'
              : 'Выдели основную цель'}
          </span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
