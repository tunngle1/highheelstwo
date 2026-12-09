import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { DANCE_STATUS_OPTIONS } from '../../data/lessons';
import { DanceStatus } from '../../types/club';
import { hapticSelection } from '../../utils/haptics';
import { StickerPill } from '../EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

const STATUS_EMOJI: Record<DanceStatus, string> = {
  beginner: '🌱',
  continuing: '🔥',
  teacher: '👑',
};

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
 * ШАГ 0 (ONB-02): Приветствие, имя и статус в едином светлом стиле онбординга (#FAF8F6 + #FCD6E7 + #111111)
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
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel="Старт"
        stepNumber={0}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        showBack={false}
        canCancel={canCancel}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-3 pb-2 space-y-4">
        {/* Компактная Ч/Б обложка в едином стиле */}
        <div className="relative h-28 shrink-0 overflow-hidden rounded-[20px] bg-[#111111] shadow-club-card sm:h-32">
          <img
            src="/assets/onboarding/welcome_sunglasses.jpg"
            alt="High Heels Club"
            className="h-full w-full object-cover object-[center_22%] grayscale contrast-125 opacity-80"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(90deg, rgba(17,17,17,0.88) 0%, rgba(17,17,17,0.45) 60%, rgba(17,17,17,0.15) 100%)',
            }}
          />
          <div className="absolute inset-y-0 left-0 flex flex-col justify-center px-4">
            <StickerPill variant="lime" size="xs" tilt="left" className="w-fit">
              ✨ ЦИКЛ #{cycleNumber} · 12 НЕДЕЛЬ
            </StickerPill>
            <p className="font-display mt-2 text-[28px] leading-[0.9] uppercase text-white">
              HIGH HEELS <span className="text-[#FCD6E7]">CLUB</span>
            </p>
          </div>
        </div>

        <div>
          <h1 className="font-display text-[32px] leading-[0.92] uppercase text-[#111111] sm:text-[36px]">
            НАСТРОЙ СВОЮ <span className="text-[#E91E78]">ПРОГРАММУ</span>
          </h1>
          <p className="mt-1 text-xs font-medium text-[#6F686C]">
            Познакомимся, чтобы подобрать цели и уроки под твой уровень.
          </p>
        </div>

        {/* Имя в аккуратной белой карточке */}
        <div className="hhc-card p-3.5 shadow-club-card">
          <label className="text-[11px] font-extrabold tracking-wide text-[#6F686C] uppercase">
            Как к тебе обращаться? *
          </label>
          <input
            type="text"
            value={memberName}
            onChange={(e) => onChangeName(e.target.value)}
            placeholder="Введи имя (например, Кристина)"
            className="mt-1.5 min-h-[44px] w-full rounded-xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-sm font-bold text-[#111111] placeholder:text-[#6F686C]/60 focus:border-[#E91E78] focus:bg-white focus:outline-none"
          />
        </div>

        {/* Статус в танцах — ровные вертикальные карточки без наложения текста */}
        <div className="space-y-2">
          <p className="text-[11px] font-extrabold tracking-wide text-[#6F686C] uppercase">
            Твой текущий статус в танцах *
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
                      {STATUS_EMOJI[opt.id]} {opt.label}
                    </p>
                    <p className="mt-1 text-[11.5px] leading-snug text-[#111111]/75">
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

      {/* Bottom Sticky CTA matching Steps 1–7 */}
      <div className="relative z-20 space-y-2 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={!canProceed}
          onClick={onStart}
          whileTap={canProceed ? { scale: 0.98 } : undefined}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>{canProceed ? 'Продолжить' : 'Укажи имя и статус'}</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>

        {canCancel && onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="flex min-h-[34px] w-full items-center justify-center text-xs font-bold text-[#6F686C] underline underline-offset-4 hover:text-[#111111]"
          >
            Вернуться на главную
          </button>
        )}
      </div>
    </OrganicScreenShell>
  );
};
