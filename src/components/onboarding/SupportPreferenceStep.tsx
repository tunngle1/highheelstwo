import { motion } from 'motion/react';
import { ArrowRight, Check, HeartHandshake, Sparkles } from 'lucide-react';
import type { SupportPreference } from '../../types/club';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface SupportPreferenceStepProps {
  value: SupportPreference | null;
  stepIndexLabel?: string;
  canCancel?: boolean;
  onChange: (value: SupportPreference) => void;
  onNext: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

const OPTIONS: Array<{
  id: SupportPreference;
  title: string;
  description: string;
  icon: typeof HeartHandshake;
}> = [
  {
    id: 'support',
    title: 'Мне нужна поддержка',
    description:
      'Мне нужна поддержка — хочу, чтобы куратор был на связи, напоминал о занятиях и помогал не терять мотивацию.',
    icon: HeartHandshake,
  },
  {
    id: 'self_paced',
    title: 'В своём ритме',
    description:
      'Мне комфортнее двигаться в своём ритме — буду обращаться за помощью, когда она понадобится.',
    icon: Sparkles,
  },
];

export function SupportPreferenceStep({
  value,
  stepIndexLabel = '7/9',
  canCancel = false,
  onChange,
  onNext,
  onBack,
  onCancel,
}: SupportPreferenceStepProps) {
  return (
    <OrganicScreenShell tone="dark">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={7}
        totalSteps={9}
        logoTone="light"
        counterTone="light"
        showBack
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col justify-center overflow-y-auto px-5 py-4 space-y-5">
        <div className="space-y-2 text-left">
          <h2 className="font-display text-[32px] font-bold leading-[1.06] uppercase tracking-[-0.01em] text-white">
            Как тебе комфортнее двигаться к своей цели?
          </h2>
          <p className="text-[13px] leading-relaxed text-white/70">
            Выбери один вариант — это поможет куратору лучше понимать удобный для тебя формат общения.
          </p>
        </div>

        <div className="space-y-3">
          {OPTIONS.map((option) => {
            const isSelected = value === option.id;
            const Icon = option.icon;
            return (
              <motion.button
                key={option.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => onChange(option.id)}
                className={`w-full rounded-[22px] border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-[#E91E78] bg-[#E91E78]/20 shadow-[0_0_24px_rgba(233,30,120,0.22)]'
                    : 'border-white/15 bg-white/[0.06] hover:border-white/30 hover:bg-white/[0.09]'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      isSelected ? 'bg-[#E91E78] text-white' : 'bg-white/12 text-white/80'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-[13.5px] leading-relaxed text-white/95">
                      {option.description}
                    </p>
                  </div>
                  <div
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      isSelected
                        ? 'border-[#E91E78] bg-[#E91E78] text-white'
                        : 'border-white/30 bg-transparent'
                    }`}
                  >
                    {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={!value}
          whileTap={{ scale: 0.98 }}
          onClick={onNext}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#c91666] disabled:opacity-40"
        >
          <span>Посмотреть маршрут</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
}
