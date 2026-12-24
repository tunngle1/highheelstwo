import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { DANCE_STATUS_OPTIONS } from '../../data/lessons';
import { DanceStatus } from '../../types/club';
import { hapticSelection } from '../../utils/haptics';
import { PrintStar } from '../EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface WelcomeNameStepProps {
  memberName: string;
  canCancel?: boolean;
  onChangeName: (name: string) => void;
  onBack: () => void;
  onCancel?: () => void;
  onNext: () => void;
}

/**
 * ЭКРАН 2 (2/10): Знакомство — имя участницы
 */
export const WelcomeNameStep: React.FC<WelcomeNameStepProps> = ({
  memberName,
  canCancel,
  onChangeName,
  onBack,
  onCancel,
  onNext,
}) => {
  const canProceed = memberName.trim().length > 0;

  return (
    <OrganicScreenShell tone="light">
      <PrintStar
        variant="zebra-starburst"
        className="pointer-events-none absolute top-14 -right-14 z-0 h-52 w-52 rotate-[18deg] opacity-[0.16]"
      />
      <OrganicStepHeader
        stepIndexLabel="2/10"
        stepNumber={2}
        totalSteps={10}
        logoTone="dark"
        counterTone="dark"
        showBack={true}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col justify-center overflow-y-auto overscroll-y-contain px-5 py-4 space-y-5">
        <div>
          <h1 className="font-display text-[36px] leading-[0.92] uppercase text-[#111111] sm:text-[40px]">
            ДАВАЙ <span className="text-[#E91E78]">ЗНАКОМИТЬСЯ!</span>
          </h1>
          <p className="mt-2 text-[13.5px] font-medium leading-relaxed text-[#6F686C]">
            Напиши, как к тебе обращаться в клубе и в обратной связи от куратора.
          </p>
        </div>

        {/* Имя */}
        <div className="hhc-card p-4 shadow-club-card">
          <label
            htmlFor="onboarding-member-name"
            className="text-[11px] font-extrabold tracking-wide text-[#6F686C] uppercase"
          >
            Как к тебе обращаться? *
          </label>
          <input
            id="onboarding-member-name"
            type="text"
            value={memberName}
            onChange={(e) => onChangeName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canProceed) {
                onNext();
              }
            }}
            placeholder="Твоё имя"
            autoComplete="given-name"
            className="mt-2 min-h-[48px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-4 text-[15px] font-bold text-[#111111] placeholder:text-[#6F686C]/60 focus:border-[#E91E78] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="relative z-20 space-y-2 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={!canProceed}
          onClick={onNext}
          whileTap={canProceed ? { scale: 0.98 } : undefined}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>{canProceed ? 'Продолжить' : 'Укажи имя'}</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};

interface DanceStatusStepProps {
  danceStatus: DanceStatus | null;
  canCancel?: boolean;
  onSelectStatus: (status: DanceStatus) => void;
  onBack: () => void;
  onCancel?: () => void;
  onNext: () => void;
}

/**
 * ЭКРАН 3 (3/10): Статус в танцах (4 варианта, один ответ)
 */
export const DanceStatusStep: React.FC<DanceStatusStepProps> = ({
  danceStatus,
  canCancel,
  onSelectStatus,
  onBack,
  onCancel,
  onNext,
}) => {
  const canProceed = danceStatus !== null;

  return (
    <OrganicScreenShell tone="light">
      <PrintStar
        variant="zebra-starburst"
        className="pointer-events-none absolute top-10 -right-12 z-0 h-44 w-44 rotate-[20deg] opacity-[0.12]"
      />
      <OrganicStepHeader
        stepIndexLabel="3/10"
        stepNumber={3}
        totalSteps={10}
        logoTone="dark"
        counterTone="dark"
        showBack={true}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2 space-y-4">
        <div>
          <h1 className="font-display text-[32px] leading-[0.92] uppercase text-[#111111] sm:text-[36px]">
            КТО ТЫ <span className="text-[#E91E78]">СЕЙЧАС?</span>
          </h1>
          <p className="mt-1.5 text-xs font-medium leading-relaxed text-[#6F686C]">
            Выбери твой текущий этап в танцах.
          </p>
        </div>

        <div className="space-y-2.5">
          {DANCE_STATUS_OPTIONS.map((opt) => {
            const selected = danceStatus === opt.id;
            return (
              <motion.button
                key={opt.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => {
                  hapticSelection();
                  onSelectStatus(opt.id);
                }}
                aria-pressed={selected}
                className={`flex w-full items-center justify-between gap-3 rounded-[18px] border px-4 py-3.5 text-left transition-colors ${
                  selected
                    ? 'border-[#E91E78]/45 bg-[#FCD6E7] shadow-club-card'
                    : 'border-[#EAE3E6] bg-white hover:border-[#111111]/25'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold leading-tight text-[#111111]">
                    {opt.label}
                  </p>
                  <p className="mt-0.5 text-[11.5px] leading-snug text-[#111111]/75">
                    {opt.subtitle}
                  </p>
                </div>

                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    selected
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
      </div>

      <div className="relative z-20 space-y-2 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={!canProceed}
          onClick={onNext}
          whileTap={canProceed ? { scale: 0.98 } : undefined}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>{canProceed ? 'Продолжить' : 'Выбери статус'}</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
