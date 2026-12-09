import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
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
 * ШАГ 3 (3/8): Качества танца и желаемые ощущения (ONB-05 & ONB-06, до 3 вариантов в каждом блоке + свой текст)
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

      <div className="relative z-10 flex-1 overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2 space-y-5">
        <div>
          <h1 className="font-display text-[30px] leading-[0.94] uppercase text-[#111111] sm:text-[34px]">
            КАЧЕСТВА И <span className="text-[#E91E78]">ОЩУЩЕНИЯ</span>
          </h1>
          <p className="mt-1 text-xs font-medium text-[#6F686C]">
            Выбери до 3 вариантов в каждом блоке или добавь свой ориентир.
          </p>
        </div>

        {/* Блок 1: Желаемые качества танца (ONB-05) */}
        <section className="hhc-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-[#111111] uppercase">
              Качества танца
            </p>
            <span className="font-mono text-[11px] font-bold text-[#E91E78]">
              {selectedQualities.length}/3
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {DANCE_QUALITIES_OPTIONS.map((q) => {
              const selected = selectedQualities.includes(q);
              const limitReached = !selected && selectedQualities.length >= 3;
              return (
                <button
                  key={q}
                  type="button"
                  disabled={limitReached}
                  onClick={() => onToggleQuality(q)}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                    selected
                      ? 'border-[#E91E78] bg-[#FCD6E7] text-[#111111]'
                      : limitReached
                      ? 'border-[#EAE3E6] bg-[#FAF8F6] text-[#6F686C]/45 cursor-not-allowed'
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
            className="min-h-[40px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3 text-xs text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
          />
        </section>

        {/* Блок 2: Желаемые ощущения (ONB-06) */}
        <section className="hhc-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-extrabold text-[#111111] uppercase">
              Ощущения в танце
            </p>
            <span className="font-mono text-[11px] font-bold text-[#E91E78]">
              {selectedFeelings.length}/3
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {DANCE_FEELINGS_OPTIONS.map((f) => {
              const selected = selectedFeelings.includes(f);
              const limitReached = !selected && selectedFeelings.length >= 3;
              return (
                <button
                  key={f}
                  type="button"
                  disabled={limitReached}
                  onClick={() => onToggleFeeling(f)}
                  className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                    selected
                      ? 'border-[#E91E78] bg-[#FCD6E7] text-[#111111]'
                      : limitReached
                      ? 'border-[#EAE3E6] bg-[#FAF8F6] text-[#6F686C]/45 cursor-not-allowed'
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
            className="min-h-[40px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3 text-xs text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
          />
        </section>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={!canProceed}
          onClick={onNext}
          whileTap={canProceed ? { scale: 0.98 } : undefined}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>{canProceed ? 'Продолжить' : 'Выбери качества и ощущения'}</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
