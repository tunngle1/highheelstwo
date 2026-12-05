import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Sparkles, X } from 'lucide-react';
import { DIRECTIONS } from '../data/lessons';
import { DirectionId } from '../types/club';
import { hapticSelection } from '../utils/haptics';
import { OrganicScreenShell, OrganicStepHeader } from './onboarding/OrganicDesignKit';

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

interface ArchetypeCardMeta {
  id: DirectionId;
  image: string;
  shortTag: string;
}

const ARCHETYPE_CARDS: ArchetypeCardMeta[] = [
  {
    id: 'stage_choreo',
    image: '/assets/onboarding/dir_technique.jpg',
    shortTag: 'Сцена и камера',
  },
  {
    id: 'freestyle_freedom',
    image: '/assets/onboarding/dir_expression.jpg',
    shortTag: 'Импровизация',
  },
  {
    id: 'sensual_flow',
    image: '/assets/onboarding/dir_plasticity.jpg',
    shortTag: 'Пластика и партер',
  },
  {
    id: 'heels_base',
    image: '/assets/onboarding/dir_strength.jpg',
    shortTag: 'Опора с нуля',
  },
];

/**
 * ШАГ 1 (1/7): «КЕМ ТЫ ХОЧЕШЬ СТАТЬ?» — Выбор архетипа / направления развития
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
        logoTone="dark"
        counterTone="dark"
        progressPercent={14}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        <div>
          <h1 className="font-display text-[25px] leading-[1.02] tracking-[-0.025em] uppercase text-[#100F11] sm:text-[28px]">
            КЕМ ТЫ ХОЧЕШЬ
            <br />
            <span className="text-[#D62868]">СТАТЬ?</span>
          </h1>
          <p className="mt-1.5 text-xs font-semibold text-[#6E6A6D] sm:text-sm">
            Выбери одно или несколько направлений — под них откроются цели на следующем шаге.
          </p>
        </div>

        {/* Чистая сетка 2x2 карточек архетипов */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          {ARCHETYPE_CARDS.map((card) => {
            const dir = DIRECTIONS.find((d) => d.id === card.id);
            if (!dir) return null;
            const isSelected = selectedDirections.includes(card.id);

            return (
              <motion.button
                key={card.id}
                type="button"
                whileTap={{ scale: 0.98 }}
                onClick={() => onToggleDirection(card.id)}
                aria-pressed={isSelected}
                className={`group flex flex-col overflow-hidden rounded-[20px] border-2 bg-white text-left transition-colors ${
                  isSelected
                    ? 'border-[#D62868] shadow-[0_8px_22px_rgba(214,40,104,0.16)]'
                    : 'border-[#E6E1E3] hover:border-[#100F11]/30'
                }`}
              >
                <div className="relative h-24 w-full overflow-hidden bg-[#100F11] sm:h-28">
                  <img
                    src={card.image}
                    alt={dir.title}
                    className="h-full w-full object-cover object-top transition-transform duration-300 group-hover:scale-105"
                  />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(180deg, rgba(16,15,17,0.05) 0%, rgba(16,15,17,0.55) 100%)',
                    }}
                  />
                  <span
                    className={`absolute top-2.5 right-2.5 flex h-6 w-6 items-center justify-center rounded-full transition-colors ${
                      isSelected
                        ? 'bg-[#D62868] text-white'
                        : 'border border-white/60 bg-black/35 text-transparent'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  </span>
                  <span className="absolute bottom-2 left-2.5 rounded-full bg-black/55 px-2 py-0.5 font-mono text-[9.5px] font-semibold text-white">
                    {card.shortTag}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between p-3">
                  <p className="text-[13px] font-extrabold leading-tight text-[#100F11]">
                    {dir.title}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[10.5px] leading-snug text-[#6E6A6D]">
                    {dir.subtitle}
                  </p>
                </div>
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
          className={`mt-3.5 flex min-h-[48px] w-full items-center justify-between gap-3 rounded-[18px] border px-4 py-2.5 text-left text-xs font-bold transition-colors ${
            hasCustomPath
              ? 'border-[#D62868] bg-[#F2B6CC]/35 text-[#100F11]'
              : 'border-[#E6E1E3] bg-white text-[#100F11] hover:border-[#100F11]/35'
          }`}
        >
          <span className="flex items-center gap-2 min-w-0">
            <Sparkles className="h-4 w-4 shrink-0 text-[#D62868]" />
            <span className="truncate">
              {hasCustomPath ? `Свой запрос: ${customPathNote}` : 'Или описать свой путь'}
            </span>
          </span>
          <ArrowRight className="h-4 w-4 shrink-0 text-[#6E6A6D]" />
        </button>
      </div>

      {/* Bottom CTA */}
      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={totalSelectedCount === 0}
          onClick={onNext}
          whileTap={{ scale: 0.98 }}
          className="font-display flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#100F11] px-6 text-[15px] tracking-[0.02em] uppercase text-white transition-colors hover:bg-[#D62868] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>ДАЛЕЕ</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
        </motion.button>
      </div>

      {/* ==================== CUSTOM PATH SHEET («СВОЙ ПУТЬ») ==================== */}
      <AnimatePresence>
        {showCustomPathSheet && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex items-end bg-[#100F11]/70"
            role="dialog"
            aria-modal="true"
            aria-label="Свой путь развития"
          >
            <motion.div
              initial={{ y: 120 }}
              animate={{ y: 0 }}
              exit={{ y: 120 }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className="max-h-[85dvh] w-full overflow-y-auto overscroll-y-contain rounded-t-[28px] bg-white p-5 pb-safe text-[#100F11] shadow-club-floating"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-mono text-[10.5px] font-bold tracking-wider text-[#D62868] uppercase">
                    Персональный вектор
                  </p>
                  <h2 className="font-display mt-0.5 text-lg uppercase text-[#100F11]">
                    СВОЙ ПУТЬ В КЛУБЕ
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setShowCustomPathSheet(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F7F5F4] text-[#100F11] hover:bg-[#E6E1E3]"
                  aria-label="Закрыть окно"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-[#6E6A6D]">
                Отметь несколько направлений или напиши свой личный запрос для куратора — мы учтём
                его в 12-недельной программе.
              </p>

              <div className="mt-3.5 space-y-2">
                {DIRECTIONS.map((dir) => {
                  const isSel = selectedDirections.includes(dir.id);
                  return (
                    <button
                      key={dir.id}
                      type="button"
                      onClick={() => onToggleDirection(dir.id)}
                      className={`flex min-h-[48px] w-full items-center justify-between gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-colors ${
                        isSel
                          ? 'border-[#D62868] bg-[#F2B6CC]/30 text-[#100F11]'
                          : 'border-[#E6E1E3] bg-[#F7F5F4] text-[#100F11] hover:border-[#100F11]/30'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold">{dir.title}</p>
                        <p className="mt-0.5 text-[11px] leading-snug text-[#6E6A6D]">
                          {dir.subtitle}
                        </p>
                      </div>
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                          isSel ? 'bg-[#D62868] text-white' : 'border border-[#100F11]/25 bg-white'
                        }`}
                      >
                        {isSel && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {onChangeCustomPathNote && (
                <div className="mt-3.5">
                  <label className="text-[11px] font-bold text-[#100F11]">
                    Свой запрос (необязательно):
                  </label>
                  <input
                    type="text"
                    value={customPathNote}
                    onChange={(e) => onChangeCustomPathNote(e.target.value)}
                    placeholder="Например: хочу сочетать технику на шпильках и свободный фристайл"
                    className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E6E1E3] bg-[#F7F5F4] px-3.5 text-xs text-[#100F11] placeholder:text-[#6E6A6D]/70 focus:border-[#D62868] focus:outline-none"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowCustomPathSheet(false)}
                className="font-display mt-4 flex min-h-[50px] w-full items-center justify-center rounded-full bg-[#100F11] text-sm uppercase text-white hover:bg-[#D62868]"
              >
                СОХРАНИТЬ ВЫБОР
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </OrganicScreenShell>
  );
};
