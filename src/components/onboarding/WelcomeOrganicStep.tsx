import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { DANCE_STATUS_OPTIONS } from '../../data/lessons';
import { DanceStatus } from '../../types/club';
import { hapticSelection } from '../../utils/haptics';
import { PrintStar } from '../EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface WelcomeOrganicStepProps {
  memberName: string;
  danceStatus: DanceStatus | null;
  canCancel?: boolean;
  onChangeName: (name: string) => void;
  onSelectStatus: (status: DanceStatus) => void;
  onBack: () => void;
  onCancel?: () => void;
  onNext: () => void;
}

/**
 * ЭКРАН 2 (2/8): Знакомство — имя и статус в танцах (4 варианта, один ответ) (ONB-02)
 */
export const WelcomeOrganicStep: React.FC<WelcomeOrganicStepProps> = ({
  memberName,
  danceStatus,
  canCancel,
  onChangeName,
  onSelectStatus,
  onBack,
  onCancel,
  onNext,
}) => {
  const canProceed = memberName.trim().length > 0 && danceStatus !== null;

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel="2/8"
        stepNumber={2}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        showBack={true}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2 space-y-4">
        <div className="flex items-start justify-between gap-2.5">
          <div>
            <h1 className="font-display text-[32px] leading-[0.92] uppercase text-[#111111] sm:text-[36px]">
              ДАВАЙ <span className="text-[#E91E78]">ЗНАКОМИТЬСЯ!</span>
            </h1>
            <p className="mt-1 text-xs font-medium text-[#6F686C]">
              Укажи имя и твой текущий этап в танцах.
            </p>
          </div>
          <div className="flex shrink-0 items-start">
            <PrintStar
              variant="zebra-pink"
              className="pointer-events-none h-12 w-12 shrink-0 -rotate-[16deg] drop-shadow-[0_2px_6px_rgba(17,17,17,0.16)]"
            />
            <PrintStar
              variant="leopard-starburst-center"
              className="pointer-events-none -ml-2 mt-5 h-5 w-5 shrink-0 rotate-[28deg] drop-shadow-[0_2px_5px_rgba(17,17,17,0.18)]"
            />
          </div>
        </div>

        {/* Имя */}
        <div className="hhc-card p-3.5 shadow-club-card">
          <label className="text-[11px] font-extrabold tracking-wide text-[#6F686C] uppercase">
            Как к тебе обращаться? *
          </label>
          <input
            type="text"
            value={memberName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder="Твоё имя"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-sm font-bold text-[#111111] placeholder:text-[#6F686C]/60 focus:border-[#E91E78] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Кто ты сейчас? (4 статуса, 1 вариант ответа) */}
        <div className="space-y-2">
          <p className="text-[11px] font-extrabold tracking-wide text-[#6F686C] uppercase">
            Кто ты сейчас? *
          </p>

          <div className="space-y-2">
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
                  className={`flex w-full items-center justify-between gap-3 rounded-[18px] border px-4 py-3 text-left transition-colors ${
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
      </div>

      <div className="relative z-20 space-y-2 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={!canProceed}
          onClick={onNext}
          whileTap={canProceed ? { scale: 0.98 } : undefined}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>{canProceed ? 'Продолжить' : 'Укажи имя и статус'}</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
