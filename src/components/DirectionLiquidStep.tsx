import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { DIRECTIONS } from '../data/lessons';
import { DirectionId } from '../types/club';
import { hapticSelection } from '../utils/haptics';
import { PrintStar, StickerPill } from './EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './onboarding/OrganicDesignKit';

interface DirectionLiquidStepProps {
  selectedDirections: DirectionId[];
  stepIndexLabel: string;
  canCancel?: boolean;
  onToggleDirection: (id: DirectionId) => void;
  onMakePrimary: (id: DirectionId) => void;
  onBack: () => void;
  onNext: () => void;
  onCancel?: () => void;
}

/**
 * ЭКРАН 3 (3/8): «КЕМ ТЫ ХОЧЕШЬ СТАТЬ В ТАНЦАХ?» (ONB-03)
 * Ровно 5 направлений, максимум 2, одно основное и при желании одно дополнительное.
 */
export const DirectionLiquidStep: React.FC<DirectionLiquidStepProps> = ({
  selectedDirections,
  stepIndexLabel,
  canCancel,
  onToggleDirection,
  onMakePrimary,
  onBack,
  onNext,
  onCancel,
}) => {
  const limitReached = selectedDirections.length >= 2;

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={3}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-3.5 pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h1 className="font-display text-[30px] leading-[0.92] uppercase text-[#111111] sm:text-[34px]">
              КЕМ ТЫ ХОЧЕШЬ
              <br />
              <span className="text-[#E91E78]">СТАТЬ В ТАНЦАХ?</span>
            </h1>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#6F686C]">
              Давай немного помечтаем! Представь себя в танцевальном комьюнити через 1–3 года.
              Выбери до двух направлений ({selectedDirections.length}/2).
            </p>
          </div>
          <div className="flex shrink-0 items-start">
            <PrintStar
              variant="zebra-pink-center"
              className="pointer-events-none h-12 w-12 shrink-0 rotate-[16deg] drop-shadow-[0_2px_6px_rgba(17,17,17,0.16)]"
            />
            <PrintStar
              variant="steel-six"
              className="pointer-events-none -mt-1 -ml-2 h-5 w-5 shrink-0 -rotate-[24deg] drop-shadow-[0_2px_5px_rgba(17,17,17,0.18)]"
            />
          </div>
        </div>

        {/* 5 направлений: одно основное, одно дополнительное */}
        <div className="mt-3.5 space-y-2.5">
          {DIRECTIONS.map((dir) => {
            const idx = selectedDirections.indexOf(dir.id);
            const isSelected = idx !== -1;
            const isPrimary = idx === 0;
            const isDisabled = !isSelected && limitReached;

            return (
              <div
                key={dir.id}
                className={`rounded-[20px] border p-2.5 transition-colors ${
                  isSelected
                    ? 'border-[#E91E78]/50 bg-[#FCD6E7] shadow-club-card'
                    : isDisabled
                    ? 'border-[#EAE3E6] bg-white/60 opacity-55'
                    : 'border-[#EAE3E6] bg-white hover:border-[#111111]/25'
                }`}
              >
                <motion.button
                  type="button"
                  disabled={isDisabled}
                  whileTap={isDisabled ? undefined : { scale: 0.985 }}
                  onClick={() => onToggleDirection(dir.id)}
                  aria-pressed={isSelected}
                  className="flex w-full items-center gap-3 text-left disabled:cursor-not-allowed"
                >
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-[#111111]">
                    <img
                      src={dir.image}
                      alt={dir.title}
                      className="h-full w-full object-cover object-top grayscale contrast-115"
                    />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-sm font-extrabold leading-tight text-[#111111]">
                        {dir.title}
                      </p>
                      {isSelected && (
                        <StickerPill variant={isPrimary ? 'hot' : 'pink'} size="xs">
                          {isPrimary ? 'ОСНОВНОЕ' : 'ДОП.'}
                        </StickerPill>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-[#111111]/75">
                      {dir.subtitle}
                    </p>
                  </div>

                  <span
                    className={`mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected
                        ? 'border-[#E91E78] bg-[#E91E78] text-white'
                        : 'border-[#111111]/25 bg-white text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                </motion.button>

                {isSelected && !isPrimary && (
                  <div className="mt-2 flex justify-end border-t border-[#111111]/10 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        hapticSelection();
                        onMakePrimary(dir.id);
                      }}
                      className="rounded-full bg-white/90 px-3 py-1 text-[11px] font-extrabold text-[#111111] transition-colors hover:bg-[#111111] hover:text-white"
                    >
                      Сделать основным
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={selectedDirections.length === 0}
          onClick={onNext}
          whileTap={selectedDirections.length > 0 ? { scale: 0.98 } : undefined}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>
            {selectedDirections.length > 0 ? 'Продолжить' : 'Выбери 1–2 направления'}
          </span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
