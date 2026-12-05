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
 * ШАГ 0: Обложка входа в личный вектор — чистый editorial dark noir с одним фокусным портретом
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
      {/* Один фокусный портрет без лишних стикеров и пятен */}
      <img
        src="/assets/onboarding/welcome_sunglasses.jpg"
        alt="High Heels Club"
        className="pointer-events-none absolute top-0 right-0 h-[68%] w-full object-cover object-top opacity-80"
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,15,17,0.45) 0%, rgba(16,15,17,0.22) 34%, rgba(16,15,17,0.92) 60%, #100F11 100%)',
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
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        >
          <span className="inline-flex rounded-full bg-white/12 px-3 py-1 font-mono text-[10.5px] font-bold tracking-[0.1em] text-[#F2B6CC] uppercase">
            ЦИКЛ #{cycleNumber} · {firstName} · 12 НЕДЕЛЬ
          </span>

          <h1 className="font-display mt-3.5 text-[34px] leading-[0.96] tracking-[-0.025em] uppercase text-white sm:text-[40px]">
            ТВОЙ ЛИЧНЫЙ
            <br />
            <span className="text-[#F2B6CC]">ВЕКТОР.</span>
          </h1>

          <p className="mt-3 max-w-[340px] text-sm font-medium leading-relaxed text-white/80">
            За 2 минуты определим, кем ты хочешь стать в танце, оценим 6 навыков и соберём
            персональный маршрут на 12 недель.
          </p>
        </motion.div>

        <div className="mt-6 space-y-2.5">
          <motion.button
            type="button"
            onClick={onStart}
            whileTap={{ scale: 0.98 }}
            className="font-display flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#D62868] px-6 text-[15px] tracking-[0.02em] uppercase text-white shadow-[0_10px_28px_rgba(214,40,104,0.38)] transition-colors hover:bg-[#b81f57]"
          >
            <span>НАЧАТЬ</span>
            <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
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
