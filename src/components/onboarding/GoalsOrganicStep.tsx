import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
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
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={4}
        totalSteps={8}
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
          <div className="mt-2 flex items-center justify-between gap-2">
            <h1 className="font-display text-[32px] leading-[0.94] uppercase text-[#111111] sm:text-[36px]">
              К ЧЕМУ <span className="text-[#E91E78]">БУДЕМ ИДТИ?</span>
            </h1>
            <div className="flex shrink-0 items-center gap-2">
              <span className="text-xs font-extrabold text-[#E91E78] tabular-nums">
                {selectedGoalIds.length}/3
              </span>
              <div className="flex shrink-0 items-start">
                <PrintStar
                  variant="leopard-starburst-center"
                  className="pointer-events-none h-11 w-11 shrink-0 -rotate-[20deg] drop-shadow-[0_2px_6px_rgba(17,17,17,0.16)]"
                />
                <PrintStar
                  variant="zebra-starburst"
                  className="pointer-events-none -ml-2 mt-4 h-5 w-5 shrink-0 rotate-[30deg] drop-shadow-[0_2px_5px_rgba(17,17,17,0.18)]"
                />
              </div>
            </div>
          </div>
          <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#6F686C]">
            Какие цели для тебя важнее всего в ближайшие 1–3 месяца? Выбери до трёх целей и выдели
            основную.
          </p>
        </div>

        <div className="mt-3.5 space-y-2 pb-2">
          {orderedGoals.map((goal) => {
            const isSelected = selectedGoalIds.includes(goal.id);
            const isPrimary = isSelected && primaryGoalId === goal.id && goal.isRoutable;
            const orderNumber = isSelected ? orderedSelectedIds.indexOf(goal.id) + 1 : null;
            const isDisabled = !isSelected && limitReached;

            return (
              <div
                key={goal.id}
                className={`rounded-[18px] border px-4 py-3 transition-colors ${
                  isSelected
                    ? 'border-[#E91E78]/45 bg-[#FCD6E7] text-[#111111] shadow-club-card'
                    : isDisabled
                    ? 'border-[#EAE3E6] bg-white/60 text-[#6F686C]/55'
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
                  whileTap={isDisabled ? undefined : { scale: 0.985 }}
                  className="flex w-full items-center justify-between gap-3 text-left disabled:cursor-not-allowed"
                  aria-pressed={isSelected}
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <span className="block text-xs font-extrabold leading-snug sm:text-sm">
                      {goal.label}
                    </span>
                    {isSelected && orderNumber !== null && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <StickerPill variant={isPrimary ? 'hot' : 'pink'} size="xs">
                          {isPrimary ? `${orderNumber} · ОСНОВНАЯ` : `${orderNumber}`}
                        </StickerPill>
                      </div>
                    )}
                  </div>

                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected
                        ? 'border-[#E91E78] bg-[#E91E78] text-white'
                        : 'border-[#111111]/25 bg-white text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                </motion.button>

                {isSelected && goal.isRoutable && !isPrimary && (
                  <div className="mt-2 flex justify-end border-t border-[#111111]/10 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        hapticSelection();
                        onMakePrimaryGoal(goal.id);
                      }}
                      className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                    >
                      Сделать основной
                    </button>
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
