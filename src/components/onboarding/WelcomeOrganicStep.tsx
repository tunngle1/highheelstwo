import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { DANCE_STATUS_OPTIONS } from '../../data/lessons';
import { DanceStatus } from '../../types/club';
import { hapticSelection } from '../../utils/haptics';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface WelcomeOrganicStepProps {
  memberName: string;
  danceStatus: DanceStatus | null;
  cycleNumber: number;
  canCancel?: boolean;
  onChangeName: (name: string) => void;
  onSelectStatus: (status: DanceStatus) => void;
  onCancel?: () => void;
  onStart: () => void;
}

/**
 * ШАГ 0 (ONB-02): Обложка + обязательные имя и текущий статус в танцах
 */
export const WelcomeOrganicStep: React.FC<WelcomeOrganicStepProps> = ({
  memberName,
  danceStatus,
  cycleNumber,
  canCancel,
  onChangeName,
  onSelectStatus,
  onCancel,
  onStart,
}) => {
  const canProceed = memberName.trim().length > 0 && danceStatus !== null;

  return (
    <OrganicScreenShell tone="dark">
      <img
        src="/assets/onboarding/welcome_sunglasses.jpg"
        alt="High Heels Club"
        className="pointer-events-none absolute top-0 right-0 h-[56%] w-full object-cover object-top grayscale contrast-125 opacity-75"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(17,17,17,0.35) 0%, rgba(17,17,17,0.22) 26%, rgba(17,17,17,0.94) 50%, #111111 100%)',
        }}
      />

      <OrganicStepHeader
        logoTone="light"
        counterTone="light"
        showBack={false}
        canCancel={canCancel}
        onCancel={onCancel}
      />

      <div className="relative z-20 mt-auto overflow-y-auto px-5 pt-4 pb-6 pb-safe">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28 }}
        >
          <span className="inline-flex rounded-full bg-[#E91E78] px-3 py-1 font-mono text-[10px] font-bold tracking-[0.1em] text-white uppercase">
            ЦИКЛ #{cycleNumber} · 12 НЕДЕЛЬ
          </span>

          <h1 className="font-display mt-3 text-[38px] leading-[0.9] uppercase text-white sm:text-[44px]">
            ТВОЙ ЛИЧНЫЙ
            <br />
            <span className="text-[#FCD6E7]">ВЕКТОР.</span>
          </h1>

          {/* ONB-02: Имя и текущий статус */}
          <div className="mt-4 space-y-3 rounded-[22px] border border-white/12 bg-white/8 p-4 backdrop-blur-xs">
            <div>
              <label className="font-mono text-[10px] font-bold tracking-wider text-[#FCD6E7] uppercase">
                Как к тебе обращаться? *
              </label>
              <input
                type="text"
                value={memberName}
                onChange={(e) => onChangeName(e.target.value)}
                placeholder="Твоё имя"
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/20 bg-black/50 px-3.5 text-sm font-bold text-white placeholder:text-white/45 focus:border-[#E91E78] focus:outline-none"
              />
            </div>

            <div>
              <p className="font-mono text-[10px] font-bold tracking-wider text-[#FCD6E7] uppercase">
                Твой статус в танцах *
              </p>
              <div className="mt-1.5 grid grid-cols-1 gap-1.5">
                {DANCE_STATUS_OPTIONS.map((opt) => {
                  const selected = danceStatus === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        hapticSelection();
                        onSelectStatus(opt.id);
                      }}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors ${
                        selected
                          ? 'border-[#E91E78] bg-[#E91E78] text-white'
                          : 'border-white/15 bg-black/35 text-white/90 hover:border-white/35'
                      }`}
                    >
                      <span className="text-xs font-extrabold">{opt.label}</span>
                      <span
                        className={`text-[10.5px] ${
                          selected ? 'text-white/90' : 'text-white/55'
                        }`}
                      >
                        {opt.subtitle.split(',')[0]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </motion.div>

        <div className="mt-4 space-y-2">
          <motion.button
            type="button"
            disabled={!canProceed}
            onClick={onStart}
            whileTap={canProceed ? { scale: 0.98 } : undefined}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(233,30,120,0.35)] transition-colors hover:bg-[#c91666] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <span>{canProceed ? 'Определить вектор' : 'Укажи имя и статус'}</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>

          {canCancel && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex min-h-[36px] w-full items-center justify-center text-xs font-bold text-white/65 underline underline-offset-4 hover:text-white"
            >
              Вернуться на главную
            </button>
          )}
        </div>
      </div>
    </OrganicScreenShell>
  );
};
