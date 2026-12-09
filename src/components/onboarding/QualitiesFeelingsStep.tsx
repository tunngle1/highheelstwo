import React, { useRef } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, ArrowRight, Check } from 'lucide-react';
import { DANCE_FEELINGS_OPTIONS, DANCE_QUALITIES_OPTIONS } from '../../data/lessons';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface QualitiesFeelingsStepProps {
  selectedQualities: string[];
  customQuality: string;
  selectedFeelings: string[];
  customFeeling: string;
  stepIndexLabel: string;
  canCancel?: boolean;
  onToggleQuality: (item: string) => void;
  onChangeCustomQuality: (val: string) => void;
  onToggleFeeling: (item: string) => void;
  onChangeCustomFeeling: (val: string) => void;
  onBack: () => void;
  onNext: () => void;
  onCancel?: () => void;
}

/**
 * ШАГ 3 (3/8): Качества танца и желаемые ощущения с явной навигацией к второму блоку
 */
export const QualitiesFeelingsStep: React.FC<QualitiesFeelingsStepProps> = ({
  selectedQualities,
  customQuality,
  selectedFeelings,
  customFeeling,
  stepIndexLabel,
  canCancel,
  onToggleQuality,
  onChangeCustomQuality,
  onToggleFeeling,
  onChangeCustomFeeling,
  onBack,
  onNext,
  onCancel,
}) => {
  const qualitiesRef = useRef<HTMLElement>(null);
  const feelingsRef = useRef<HTMLElement>(null);

  const hasQuality = selectedQualities.length > 0 || customQuality.trim().length > 0;
  const hasFeeling = selectedFeelings.length > 0 || customFeeling.trim().length > 0;
  const canProceed = hasQuality && hasFeeling;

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

      {/* Заголовок и закреплённый индикатор 2 блоков */}
      <div className="relative z-10 px-5 pt-3 pb-2">
        <h1 className="font-display text-[30px] leading-[0.94] uppercase text-[#111111] sm:text-[34px]">
          КАЧЕСТВА И <span className="text-[#E91E78]">ОЩУЩЕНИЯ</span>
        </h1>
        <p className="mt-1 text-xs font-medium text-[#6F686C]">
          Выбери до 3 вариантов в каждом из двух блоков ниже.
        </p>

        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => qualitiesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className={`flex items-center justify-between gap-2 rounded-[14px] border px-3 py-2 text-left text-xs font-bold transition-colors ${
              hasQuality
                ? 'border-[#2F855A]/35 bg-[#2F855A]/10 text-[#111111]'
                : 'border-[#E91E78]/45 bg-[#FCD6E7]/50 text-[#111111]'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              {hasQuality && <Check className="h-3.5 w-3.5 shrink-0 text-[#2F855A]" strokeWidth={3} />}
              <span className="truncate">1. Качества</span>
            </span>
            <span className="shrink-0 font-extrabold text-[#E91E78] tabular-nums">
              {selectedQualities.length}/3
            </span>
          </button>

          <button
            type="button"
            onClick={() => feelingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className={`flex items-center justify-between gap-2 rounded-[14px] border px-3 py-2 text-left text-xs font-bold transition-colors ${
              hasFeeling
                ? 'border-[#2F855A]/35 bg-[#2F855A]/10 text-[#111111]'
                : hasQuality
                ? 'border-[#E91E78] bg-[#FCD6E7]/70 text-[#111111]'
                : 'border-[#EAE3E6] bg-white text-[#6F686C]'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate">
              {hasFeeling && <Check className="h-3.5 w-3.5 shrink-0 text-[#2F855A]" strokeWidth={3} />}
              <span className="truncate">2. Ощущения</span>
            </span>
            <span className="shrink-0 font-extrabold text-[#E91E78] tabular-nums">
              {selectedFeelings.length}/3
            </span>
          </button>
        </div>
      </div>

      <div className="relative flex-1 overflow-hidden">
        <div className="h-full space-y-3.5 overflow-y-auto overscroll-y-contain px-5 pt-1 pb-6">
          {/* Блок 1: Желаемые качества танца (ONB-05) */}
          <section ref={qualitiesRef} className="hhc-card space-y-2.5 p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-[#111111] uppercase">
                1. Качества танца
              </p>
              <span className="text-xs font-extrabold text-[#E91E78] tabular-nums">
                {selectedQualities.length}/3
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DANCE_QUALITIES_OPTIONS.map((q) => {
                const selected = selectedQualities.includes(q);
                const limitReached = !selected && selectedQualities.length >= 3;
                return (
                  <button
                    key={q}
                    type="button"
                    disabled={limitReached}
                    onClick={() => onToggleQuality(q)}
                    className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                      selected
                        ? 'border-[#E91E78] bg-[#FCD6E7] text-[#111111]'
                        : limitReached
                        ? 'cursor-not-allowed border-[#EAE3E6] bg-[#FAF8F6] text-[#6F686C]/45'
                        : 'border-[#EAE3E6] bg-[#FAF8F6] text-[#111111] hover:border-[#111111]/30'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3 text-[#E91E78]" strokeWidth={3} />}
                    <span>{q}</span>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={customQuality}
              onChange={(e) => onChangeCustomQuality(e.target.value)}
              placeholder="Своё качество танца (необязательно)..."
              className="min-h-[38px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3 text-xs text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
            />
          </section>

          {/* Блок 2: Желаемые ощущения (ONB-06) */}
          <section ref={feelingsRef} className="hhc-card space-y-2.5 p-3.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-extrabold text-[#111111] uppercase">
                2. Ощущения в танце
              </p>
              <span className="text-xs font-extrabold text-[#E91E78] tabular-nums">
                {selectedFeelings.length}/3
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {DANCE_FEELINGS_OPTIONS.map((f) => {
                const selected = selectedFeelings.includes(f);
                const limitReached = !selected && selectedFeelings.length >= 3;
                return (
                  <button
                    key={f}
                    type="button"
                    disabled={limitReached}
                    onClick={() => onToggleFeeling(f)}
                    className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] font-bold transition-colors ${
                      selected
                        ? 'border-[#E91E78] bg-[#FCD6E7] text-[#111111]'
                        : limitReached
                        ? 'cursor-not-allowed border-[#EAE3E6] bg-[#FAF8F6] text-[#6F686C]/45'
                        : 'border-[#EAE3E6] bg-[#FAF8F6] text-[#111111] hover:border-[#111111]/30'
                    }`}
                  >
                    {selected && <Check className="h-3 w-3 text-[#E91E78]" strokeWidth={3} />}
                    <span>{f}</span>
                  </button>
                );
              })}
            </div>

            <input
              type="text"
              value={customFeeling}
              onChange={(e) => onChangeCustomFeeling(e.target.value)}
              placeholder="Своё ощущение (необязательно)..."
              className="min-h-[38px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3 text-xs text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
            />
          </section>
        </div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-6 bg-gradient-to-t from-[#FAF8F6] to-transparent"
        />
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        {canProceed ? (
          <motion.button
            type="button"
            onClick={onNext}
            whileTap={{ scale: 0.98 }}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78]"
          >
            <span>Продолжить</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        ) : hasQuality && !hasFeeling ? (
          <motion.button
            type="button"
            onClick={() => feelingsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            whileTap={{ scale: 0.98 }}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#c91666]"
          >
            <span>Перейти к ощущениям</span>
            <ArrowDown className="h-4 w-4" />
          </motion.button>
        ) : (
          <button
            type="button"
            onClick={() => qualitiesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-[#EAE3E6] bg-white px-6 text-sm font-extrabold text-[#6F686C]"
          >
            <span>Выбери качества танца (1 из 2)</span>
          </button>
        )}
      </div>
    </OrganicScreenShell>
  );
};
