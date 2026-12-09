import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { DIRECTION_12W_GOALS } from '../../data/lessons';
import { DifficultyLevel, DirectionId } from '../../types/club';
import { DANCER_LEVELS } from '../../engine/levelEngine';
import { hapticSelection } from '../../utils/haptics';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface Goal12WeeksOrganicStepProps {
  directionId: DirectionId;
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
 * ШАГ 5 (5/7): «ТВОЯ ЦЕЛЬ НА 12 НЕДЕЛЬ» — цели и критерии результата под выбранное направление
 */
export const Goal12WeeksOrganicStep: React.FC<Goal12WeeksOrganicStepProps> = ({
  directionId,
  activeLevel,
  goal12Weeks,
  stepIndexLabel,
  canCancel,
  onChangeGoal,
  onBack,
  onNext,
  onCancel,
}) => {
  const roleGoals = DIRECTION_12W_GOALS[directionId] ?? DIRECTION_12W_GOALS.artist;

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={5}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        <div>
          <span className="inline-flex rounded-full bg-[#FCD6E7] px-3 py-1 font-mono text-[10px] font-bold tracking-wide text-[#111111] uppercase">
            12 недель · Ур. {activeLevel} ({DANCER_LEVELS[activeLevel].label})
          </span>
          <h1 className="font-display mt-2.5 text-[30px] leading-[0.94] uppercase text-[#111111] sm:text-[34px]">
            ТВОЯ ЦЕЛЬ НА <span className="text-[#E91E78]">12 НЕДЕЛЬ</span>
          </h1>
          <p className="mt-1.5 text-xs font-medium text-[#6F686C]">
            Выбери ориентир с критерием результата или напиши свою формулировку.
          </p>
        </div>

        <div className="mt-4 hhc-card p-4 shadow-club-card space-y-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-[#111111] uppercase">
                Твоя цель цикла
              </span>
              <span className="font-mono text-[10.5px] font-bold text-[#E91E78]">3 блока × 4 нед.</span>
            </div>
            <textarea
              rows={2}
              value={goal12Weeks}
              onChange={(e) => onChangeGoal(e.target.value)}
              placeholder="Напиши свою главную цель на 12 недель..."
              className="mt-2 w-full rounded-2xl border border-[#EAE3E6] bg-[#FAF8F6] p-3 text-xs font-semibold leading-relaxed text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="space-y-2 pt-1">
            <p className="text-[11px] font-bold tracking-wider text-[#6F686C] uppercase">
              Цели направления и критерии результата:
            </p>
            {roleGoals.map((item) => {
              const active = goal12Weeks === item.title;
              return (
                <button
                  key={item.title}
                  type="button"
                  onClick={() => {
                    hapticSelection();
                    onChangeGoal(item.title);
                  }}
                  className={`flex w-full items-start justify-between gap-2.5 rounded-2xl border p-3 text-left transition-colors ${
                    active
                      ? 'border-[#E91E78]/45 bg-[#FCD6E7] text-[#111111]'
                      : 'border-[#EAE3E6] bg-[#FAF8F6] text-[#111111] hover:border-[#111111]/25'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-extrabold leading-snug">{item.title}</p>
                    <p className="mt-1 text-[11px] leading-snug text-[#111111]/70">
                      Критерий: {item.criterion}
                    </p>
                  </div>
                  <span
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                      active
                        ? 'border-[#E91E78] bg-[#E91E78] text-white'
                        : 'border-[#111111]/20 bg-white text-transparent'
                    }`}
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                </button>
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
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78]"
        >
          <span>Продолжить</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
