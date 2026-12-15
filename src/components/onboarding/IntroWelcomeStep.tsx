import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { PrintStar } from '../EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface IntroWelcomeStepProps {
  cycleNumber?: number;
  canCancel?: boolean;
  onCancel?: () => void;
  onStart: () => void;
}

/**
 * ЭКРАН 1 (1/8): Приветствие («БУДЕМ РАСТИ ВМЕСТЕ?»)
 */
export const IntroWelcomeStep: React.FC<IntroWelcomeStepProps> = ({
  canCancel,
  onCancel,
  onStart,
}) => {
  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel="1/8"
        stepNumber={1}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        showBack={false}
        canCancel={canCancel}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col justify-between overflow-y-auto overscroll-y-contain px-5 pt-3 pb-3 space-y-4">
        {/* Компактный editorial-баннер */}
        <div className="relative h-44 shrink-0 overflow-hidden rounded-[22px] bg-[#111111] shadow-club-card sm:h-48">
          <img
            src="/assets/onboarding/welcome_sunglasses.jpg"
            alt="High Heels Club"
            className="h-full w-full object-cover object-[center_20%] grayscale contrast-125 opacity-85"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(17,17,17,0.18) 0%, rgba(17,17,17,0.72) 100%)',
            }}
          />
          <PrintStar
            variant="leopard-starburst-pink"
            className="pointer-events-none absolute top-2.5 right-2.5 h-14 w-14 -rotate-[14deg] drop-shadow-[0_4px_12px_rgba(233,30,120,0.4)]"
          />
          <PrintStar
            variant="steel-six"
            className="pointer-events-none absolute right-4 bottom-3 h-6 w-6 rotate-[24deg] drop-shadow-[0_0_8px_rgba(255,255,255,0.45)]"
          />
          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="font-display text-[28px] leading-[0.88] uppercase text-white">
              HIGH HEELS <span className="text-[#FCD6E7]">CLUB</span>
            </p>
          </div>
        </div>

        {/* Основной заголовок и 3 абзаца по ТЗ */}
        <div className="my-auto space-y-3">
          <h1 className="font-display text-[36px] leading-[0.9] uppercase text-[#111111] sm:text-[40px]">
            БУДЕМ РАСТИ <span className="text-[#E91E78]">ВМЕСТЕ?</span>
          </h1>

          <div className="space-y-2.5 text-[13.5px] font-medium leading-relaxed text-[#111111]/85 sm:text-sm">
            <p>
              У каждой из нас свой путь в танцах, свои амбиции и точки роста.
            </p>
            <p>
              Давай определим, к чему ты хочешь прийти и что тебе нужно для этого прокачать.
            </p>
            <p>
              На основе твоих ответов мы подберём персональный маршрут уроков, а куратор поможет
              тебе двигаться к цели и отслеживать свой прогресс.
            </p>
          </div>
        </div>
      </div>

      <div className="relative z-20 space-y-2 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          onClick={onStart}
          whileTap={{ scale: 0.98 }}
          className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78]"
        >
          <span>Начать свой путь</span>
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
