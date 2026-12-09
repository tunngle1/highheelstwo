import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface WelcomeOrganicStepProps {
  firstName: string;
  cycleNumber: number;
  canCancel?: boolean;
  onCancel?: () => void;
  onStart: () => void;
}

/**
 * ШАГ 0: Чистая обложка входа в определение личного вектора
 */
export const WelcomeOrganicStep: React.FC<WelcomeOrganicStepProps> = ({
  firstName,
  cycleNumber,
  canCancel,
  onCancel,
  onStart,
}) => {
  return (
    <OrganicScreenShell tone="dark">
      <img
        src="/assets/onboarding/welcome_sunglasses.jpg"
        alt="High Heels Club"
        className="pointer-events-none absolute top-0 right-0 h-[66%] w-full object-cover object-top grayscale contrast-125 opacity-80"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(17,17,17,0.4) 0%, rgba(17,17,17,0.2) 34%, rgba(17,17,17,0.92) 60%, #111111 100%)',
        }}
      />

      <OrganicStepHeader
        logoTone="light"
        counterTone="light"
        showBack={false}
        canCancel={canCancel}
        onCancel={onCancel}
      />

      <div className="relative z-20 mt-auto px-5 pt-4 pb-6 pb-safe">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="inline-flex rounded-full bg-[#E91E78] px-3 py-1 font-mono text-[10px] font-bold tracking-[0.1em] text-white uppercase">
            ЦИКЛ #{cycleNumber} · {firstName} · 12 НЕДЕЛЬ
          </span>

          <h1 className="font-display mt-3.5 text-[42px] leading-[0.9] uppercase text-white sm:text-[48px]">
            ТВОЙ ЛИЧНЫЙ
            <br />
            <span className="text-[#FCD6E7]">ВЕКТОР.</span>
          </h1>

          <p className="mt-3 max-w-[330px] text-xs font-medium leading-relaxed text-white/80 sm:text-sm">
            За 2 минуты выберем твою роль в танце, релевантные цели и оценим 6 навыков для
            маршрута с куратором.
          </p>
        </motion.div>

        <div className="mt-6 space-y-2.5">
          <motion.button
            type="button"
            onClick={onStart}
            whileTap={{ scale: 0.98 }}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 text-sm font-extrabold text-white shadow-[0_10px_24px_rgba(233,30,120,0.35)] transition-colors hover:bg-[#c91666]"
          >
            <span>Определить вектор</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>

          {canCancel && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="flex min-h-[38px] w-full items-center justify-center text-xs font-bold text-white/65 underline underline-offset-4 hover:text-white"
            >
              Вернуться на главную
            </button>
          )}
        </div>
      </div>
    </OrganicScreenShell>
  );
};
