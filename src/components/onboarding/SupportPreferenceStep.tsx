import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import type { SupportPreference } from '../../types/club';
import { PrintStar } from '../EditorialAccents';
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
  iconSrc: string;
}> = [
  {
    id: 'support',
    title: 'Мне нужна поддержка',
    description:
      'Хочу, чтобы куратор был на связи, напоминал о занятиях и помогал не терять мотивацию.',
    iconSrc: '/assets/chrome/support_heart.png',
  },
  {
    id: 'self_paced',
    title: 'В своём ритме',
    description:
      'Мне комфортнее двигаться самостоятельно — буду обращаться за помощью, когда она понадобится.',
    iconSrc: '/assets/chrome/star_chrome_burst.png',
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
    <OrganicScreenShell tone="light">
      <PrintStar
        variant="chrome-orbit"
        className="pointer-events-none absolute -right-10 bottom-24 z-0 h-40 w-40 rotate-[14deg] opacity-[0.2]"
      />
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={7}
        totalSteps={9}
        logoTone="dark"
        counterTone="dark"
        showBack
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col justify-center overflow-y-auto overscroll-y-contain px-5 py-4 space-y-5">
        <div className="space-y-2 text-left">
          <h2 className="font-display text-[30px] leading-[0.94] uppercase text-[#111111] sm:text-[34px]">
            КАК ТЕБЕ КОМФОРТНЕЕ
            <br />
            <span className="text-[#E91E78]">ДВИГАТЬСЯ К ЦЕЛИ?</span>
          </h2>
          <p className="text-[13px] font-medium leading-relaxed text-[#6F686C]">
            Выбери один вариант — это поможет куратору лучше понимать удобный для тебя формат общения.
          </p>
        </div>

        <div className="space-y-3">
          {OPTIONS.map((option) => {
            const isSelected = value === option.id;
            return (
              <motion.button
                key={option.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => onChange(option.id)}
                className={`w-full rounded-[22px] border p-4 text-left transition-all ${
                  isSelected
                    ? 'border-[#111111]/25 bg-white shadow-club-floating ring-2 ring-[#E91E78]/25'
                    : 'border-[#EAE3E6] bg-white shadow-club-card hover:border-[#111111]/20'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <img
                    src={option.iconSrc}
                    alt=""
                    aria-hidden="true"
                    draggable={false}
                    className={`h-12 w-12 shrink-0 object-contain select-none transition-all duration-200 ${
                      isSelected
                        ? 'scale-105 opacity-100 drop-shadow-[0_4px_10px_rgba(17,17,17,0.16)]'
                        : 'opacity-85'
                    }`}
                  />
                  <div className="min-w-0 flex-1 pt-0.5">
                    <p className="text-[14px] font-extrabold leading-tight text-[#111111]">
                      {option.title}
                    </p>
                    <p className="mt-1 text-[12.5px] font-medium leading-relaxed text-[#6F686C]">
                      {option.description}
                    </p>
                  </div>
                  <div
                    className={`mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isSelected
                        ? 'border-[#111111] bg-[#111111] text-white'
                        : 'border-[#D6CBD0] bg-[#FAF8F6]'
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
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
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:opacity-40"
        >
          <span>Посмотреть маршрут</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
}
