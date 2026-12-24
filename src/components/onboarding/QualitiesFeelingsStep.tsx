import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { CLUB_WISHES } from '../../data/lessons';
import { hapticSelection } from '../../utils/haptics';
import { PrintStar } from '../EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface QualitiesFeelingsStepProps {
  selectedWishes: string[];
  stepIndexLabel: string;
  canCancel?: boolean;
  onToggleWish: (wishId: string) => void;
  onBack: () => void;
  onNext: () => void;
  onCancel?: () => void;
}

/**
 * ЭКРАН 5 (5/8): «ЧТО ХОЧЕТСЯ ПРОКАЧАТЬ В СВОЁМ ТАНЦЕ?» (ONB-05, ONB-06 [И])
 * 11 желаемых навыков, выбор до 3 вариантов. Экран ощущений исключён.
 */
export const QualitiesFeelingsStep: React.FC<QualitiesFeelingsStepProps> = ({
  selectedWishes,
  stepIndexLabel,
  canCancel,
  onToggleWish,
  onBack,
  onNext,
  onCancel,
}) => {
  const canProceed = selectedWishes.length > 0;
  const limitReached = selectedWishes.length >= 3;

  return (
    <OrganicScreenShell tone="light">
      <PrintStar
        variant="steel-six"
        className="pointer-events-none absolute -right-14 top-14 z-0 h-56 w-56 rotate-[18deg] opacity-[0.22]"
      />
      <PrintStar
        variant="leopard-starburst-pink"
        className="pointer-events-none absolute -left-14 bottom-20 z-0 h-48 w-48 -rotate-[16deg] opacity-[0.14]"
      />
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={6}
        totalSteps={10}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-3.5 pb-2">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h1 className="font-display text-[30px] leading-[0.94] uppercase text-[#111111] sm:text-[34px]">
              ЧТО ХОЧЕТСЯ ПРОКАЧАТЬ
              <br />
              <span className="text-[#E91E78]">В СВОЁМ ТАНЦЕ?</span>
            </h1>
            <div className="flex shrink-0 items-center gap-2 pt-1">
              <span className="text-xs font-extrabold text-[#E91E78] tabular-nums">
                {selectedWishes.length}/3
              </span>
            </div>
          </div>
          <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#6F686C]">
            Выбери до трёх вариантов, которые сейчас для тебя наиболее актуальны.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 pb-4">
          {CLUB_WISHES.map((wish) => {
            const selected =
              selectedWishes.includes(wish.id) || selectedWishes.includes(wish.label);
            const isDisabled = !selected && limitReached;

            return (
              <motion.button
                key={wish.id}
                type="button"
                disabled={isDisabled}
                whileTap={isDisabled ? undefined : { scale: 0.98 }}
                onClick={() => {
                  hapticSelection();
                  onToggleWish(wish.id);
                }}
                aria-pressed={selected}
                className={`flex min-h-[64px] items-center rounded-[18px] border px-3.5 py-2.5 text-left text-[12px] font-extrabold leading-snug transition-colors ${
                  selected
                    ? 'border-[#E91E78]/50 bg-[#FCD6E7] text-[#111111] shadow-club-card'
                    : isDisabled
                    ? 'cursor-not-allowed border-[#EAE3E6] bg-white/60 text-[#6F686C]/50'
                    : 'border-[#EAE3E6] bg-white text-[#111111] hover:border-[#111111]/25'
                }`}
              >
                <span className="break-words">{wish.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={!canProceed}
          onClick={onNext}
          whileTap={canProceed ? { scale: 0.98 } : undefined}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>{canProceed ? 'Продолжить' : 'Выбери до 3 навыков'}</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
