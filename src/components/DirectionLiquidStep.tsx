import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { DIRECTIONS } from '../data/lessons';
import { DirectionId } from '../types/club';
import { hapticSelection } from '../utils/haptics';
import { SparkleGlint, StickerPill } from './EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './onboarding/OrganicDesignKit';

const DIRECTION_EMOJI: Record<DirectionId, string> = {
  artist: '🌟',
  freestyler: '⚡',
  teacher: '👑',
  choreographer: '🎬',
  soul_dance: '💃',
  organizer: '🪩',
};

interface DirectionLiquidStepProps {
  selectedDirections: DirectionId[];
  stepIndexLabel: string;
  canCancel?: boolean;
  onToggleDirection: (id: DirectionId) => void;
  onBack: () => void;
  onNext: () => void;
  onCancel?: () => void;
  customPathNote?: string;
  onChangeCustomPathNote?: (note: string) => void;
}

/**
 * ШАГ 1 (1/7): «КЕМ ТЫ ХОЧЕШЬ СТАТЬ В ТАНЦЕ?»
 * Вертикальный список чистых горизонтальных карточек с Ч/Б миниатюрами и нежно-розовым выделением
 */
export const DirectionLiquidStep: React.FC<DirectionLiquidStepProps> = ({
  selectedDirections,
  stepIndexLabel,
  canCancel,
  onToggleDirection,
  onBack,
  onNext,
  onCancel,
  customPathNote = '',
  onChangeCustomPathNote,
}) => {
  const [showCustomPathSheet, setShowCustomPathSheet] = useState(false);

  const hasCustomPath = customPathNote.trim().length > 0;
  const totalSelectedCount = selectedDirections.length + (hasCustomPath ? 1 : 0);

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={1}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        <div className="flex items-start justify-between gap-2">
          <div>
            <StickerPill variant="lime" size="xs" tilt="left" className="mb-2">
              ✨ ВЫБЕРИ СВОЁ
            </StickerPill>
            <h1 className="font-display text-[32px] leading-[0.92] uppercase text-[#111111] sm:text-[36px]">
              КЕМ ТЫ ХОЧЕШЬ
              <br />
              <span className="text-[#E91E78]">СТАТЬ В ТАНЦЕ?</span>
            </h1>
            <p className="mt-2 text-xs font-medium text-[#6F686C]">
              От выбора направления зависят цели и акценты на следующем шаге.
            </p>
          </div>
          <SparkleGlint
            variant="pink"
            className="mt-1 h-7 w-7 shrink-0"
          />
        </div>

        {/* Вертикальный список горизонтальных карточек архетипов из макетов */}
        <div className="mt-4 space-y-2.5">
          {DIRECTIONS.map((dir) => {
            const isSelected = selectedDirections.includes(dir.id);

            return (
              <motion.button
                key={dir.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => onToggleDirection(dir.id)}
                aria-pressed={isSelected}
                className={`flex w-full items-center gap-3 rounded-[20px] border p-2.5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#E91E78]/45 bg-[#FCD6E7] shadow-club-card'
                    : 'border-[#EAE3E6] bg-white hover:border-[#111111]/25'
                }`}
              >
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-[#111111]">
                  <img
                    src={dir.image}
                    alt={dir.title}
                    className="h-full w-full object-cover object-top grayscale contrast-115"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold leading-tight text-[#111111]">
                    {DIRECTION_EMOJI[dir.id]} {dir.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#111111]/75">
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
            );
          })}
        </div>

        {/* Свой путь / уточнение запроса */}
        <button
          type="button"
          onClick={() => {
            hapticSelection();
            setShowCustomPathSheet(true);
          }}
          className={`mt-3 flex min-h-[46px] w-full items-center justify-between gap-3 rounded-[18px] border px-4 py-2.5 text-left text-xs font-bold transition-colors ${
            hasCustomPath
              ? 'border-[#E91E78] bg-[#FCD6E7]/60 text-[#111111]'
              : 'border-[#EAE3E6] bg-white text-[#111111] hover:border-[#111111]/30'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 shrink-0 text-[#E91E78]" />
            <span className="truncate">
              {hasCustomPath ? `Свой запрос: ${customPathNote}` : 'Или описать свою цель'}
            </span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#6F686C]" />
        </button>
      </div>

      {/* Bottom CTA: full-width crisp black pill */}
      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={totalSelectedCount === 0}
          onClick={onNext}
          whileTap={{ scale: 0.98 }}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Продолжить</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>

      {/* Custom Path Sheet */}
      <AnimatePresence>
        {showCustomPathSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex items-end bg-[#111111]/65"
            role="dialog"
            aria-modal="true"
            aria-label="Своя цель в танце"
          >
            <motion.div
              initial={{ y: 120 }}
              animate={{ y: 0 }}
              exit={{ y: 120 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="max-h-[85dvh] w-full overflow-y-auto rounded-t-[28px] bg-white p-5 pb-safe text-[#111111] shadow-club-floating"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-extrabold tracking-wide text-[#E91E78] uppercase">
                    Своя цель
                  </p>
                  <h2 className="font-display mt-0.5 text-2xl uppercase text-[#111111]">
                    СВОЙ ЗАПРОС К КУРАТОРУ
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomPathSheet(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#FAF8F6] text-[#111111]"
                  aria-label="Закрыть окно"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {onChangeCustomPathNote && (
                <div className="mt-3.5">
                  <label className="text-xs font-bold text-[#111111]">
                    Опиши, к чему хочешь прийти в ближайшие 12 недель:
                  </label>
                  <textarea
                    rows={3}
                    value={customPathNote}
                    onChange={(e) => onChangeCustomPathNote(e.target.value)}
                    placeholder="Например: хочу совмещать сценическую хореографию и свободный фристайл на 10 см"
                    className="mt-2 w-full rounded-2xl border border-[#EAE3E6] bg-[#FAF8F6] p-3 text-xs text-[#111111] focus:border-[#E91E78] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowCustomPathSheet(false)}
                className="mt-4 flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#111111] text-xs font-extrabold uppercase text-white hover:bg-[#E91E78]"
              >
                Сохранить
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </OrganicScreenShell>
  );
};
