import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { GOAL_12_WEEKS_TEMPLATES } from '../../data/lessons';
import { DifficultyLevel } from '../../types/club';
import { DANCER_LEVELS } from '../../engine/levelEngine';
import { hapticSelection } from '../../utils/haptics';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface Goal12WeeksOrganicStepProps {
  activeLevel: DifficultyLevel;
  goal12Weeks: string;
  stepIndexLabel: string;
  canCancel?: boolean;
  onChangeGoal: (value: string) => void;
  onBack: () => void;
  onNext: () => void;
  onCancel?: () => void;
}

/**
 * ШАГ 5 (5/7): «ТВОЯ ЦЕЛЬ НА 12 НЕДЕЛЬ» — чистый wish-board редактор цели цикла
 */
export const Goal12WeeksOrganicStep: React.FC<Goal12WeeksOrganicStepProps> = ({
  activeLevel,
  goal12Weeks,
  stepIndexLabel,
  canCancel,
  onChangeGoal,
  onBack,
  onNext,
  onCancel,
}) => {
  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        logoTone="dark"
        counterTone="dark"
        progressPercent={71}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        <div>
          <span className="inline-flex rounded-full bg-[#F2B6CC]/60 px-3 py-1 font-mono text-[10.5px] font-bold tracking-wide text-[#100F11] uppercase">
            12 недель · Ур. {activeLevel} ({DANCER_LEVELS[activeLevel].label})
          </span>
          <h1 className="font-display mt-2.5 text-[26px] leading-[1.02] tracking-[-0.025em] uppercase text-[#100F11] sm:text-[30px]">
            ТВОЯ ЦЕЛЬ НА <span className="text-[#D62868]">12 НЕДЕЛЬ</span>
          </h1>
          <p className="mt-1.5 text-xs font-medium text-[#6E6A6D]">
            Зафиксируй главный результат цикла или выбери готовый ориентир.
          </p>
        </div>

        <div className="mt-4 rounded-[22px] border border-[#E6E1E3] bg-white p-4 shadow-club-card">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-extrabold tracking-wide text-[#100F11] uppercase">
              Главный результат цикла
            </span>
            <span className="font-mono text-[11px] font-bold text-[#D62868]">12W</span>
          </div>

          <textarea
            rows={3}
            value={goal12Weeks}
            onChange={(e) => onChangeGoal(e.target.value)}
            placeholder="Напиши свою главную цель на 12 недель..."
            className="mt-2.5 w-full rounded-2xl border border-[#E6E1E3] bg-[#F7F5F4] p-3 text-xs font-semibold leading-relaxed text-[#100F11] placeholder:text-[#6E6A6D]/70 focus:border-[#D62868] focus:bg-white focus:outline-none"
          />

          <p className="mt-3.5 text-[11px] font-bold tracking-wider text-[#6E6A6D] uppercase">
            Готовые ориентиры:
          </p>

          <div className="mt-2 space-y-2">
            {GOAL_12_WEEKS_TEMPLATES.map((tpl) => {
              const active = goal12Weeks === tpl;
              return (
                <motion.button
                  key={tpl}
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => {
                    hapticSelection();
                    onChangeGoal(tpl);
                  }}
                  className={`flex min-h-[46px] w-full items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-xs font-bold transition-colors ${
                    active
                      ? 'border-[#100F11] bg-[#100F11] text-white'
                      : 'border-[#E6E1E3] bg-[#F7F5F4] text-[#100F11] hover:border-[#100F11]/35'
                  }`}
                >
                  <span className="leading-snug">{tpl}</span>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      active
                        ? 'bg-[#D62868] text-white'
                        : 'border border-[#100F11]/20 bg-white'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" strokeWidth={3} />}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          onClick={onNext}
          whileTap={{ scale: 0.98 }}
          className="font-display flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#D62868] px-6 text-[15px] tracking-[0.02em] uppercase text-white shadow-[0_10px_24px_rgba(214,40,104,0.3)] transition-colors hover:bg-[#b81f57]"
        >
          <span>ДАЛЕЕ</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
