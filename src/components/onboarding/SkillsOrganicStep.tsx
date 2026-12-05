import React from 'react';
import { motion } from 'motion/react';
import {
  Flame,
  Footprints,
  Loader2,
  Music,
  Sparkles,
  Wand2,
  Waves,
} from 'lucide-react';
import { SKILLS } from '../../data/lessons';
import { SkillId } from '../../types/club';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

const SKILL_ICONS: Record<SkillId, React.ComponentType<{ className?: string }>> = {
  technique: Footprints,
  musicality: Music,
  plasticity: Waves,
  strength: Flame,
  expression: Sparkles,
  improvisation: Wand2,
};

function getSkillScoreDescriptor(val: number | null): string {
  if (val === null) return 'Проведи по шкале от 0 до 10';
  if (val === 0) return '0 — совсем нет опыта';
  if (val <= 3) return `${val} — начальный уровень`;
  if (val === 5) return '5 — уверенная база';
  if (val <= 7) return `${val} — уверенный средний`;
  if (val === 10) return '10 — максимальная уверенность';
  return `${val} — продвинутый навык`;
}

interface SkillsOrganicStepProps {
  draftScores: Record<SkillId, number | null>;
  initialScoresOverride?: Record<SkillId, number>;
  ratedCount: number;
  allSixRated: boolean;
  evaluatingLevel: boolean;
  evalError: string | null;
  stepIndexLabel: string;
  canCancel?: boolean;
  onRateSkill: (skillId: SkillId, value: number) => void;
  onApplyOverride?: () => void;
  onEvaluate: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

/**
 * ШАГ 3 (3/7): «ОЦЕНИ 6 НАВЫКОВ» — чистые шкалы самооценки 0–10
 */
export const SkillsOrganicStep: React.FC<SkillsOrganicStepProps> = ({
  draftScores,
  initialScoresOverride,
  ratedCount,
  allSixRated,
  evaluatingLevel,
  evalError,
  stepIndexLabel,
  canCancel,
  onRateSkill,
  onApplyOverride,
  onEvaluate,
  onBack,
  onCancel,
}) => {
  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        logoTone="dark"
        counterTone="dark"
        progressPercent={43}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 px-5 pt-3.5 pb-2">
        <h1 className="font-display text-[24px] leading-[1.02] tracking-[-0.025em] uppercase text-[#100F11] sm:text-[28px]">
          ОЦЕНИ <span className="text-[#D62868]">6 НАВЫКОВ</span>
        </h1>
        <p className="mt-1 text-xs font-medium leading-snug text-[#6E6A6D]">
          Это предварительная самооценка. После старта куратор уточнит её по видео-диагностике.
        </p>

        {/* Легенда шкалы + прогресс 0/6 */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-full border border-[#E6E1E3] bg-white px-3.5 py-1.5 text-[10.5px] font-bold text-[#100F11]">
          <span>
            <strong className="font-mono text-[#D62868]">0</strong> нет опыта ·{' '}
            <strong className="font-mono text-[#D62868]">5</strong> база ·{' '}
            <strong className="font-mono text-[#D62868]">10</strong> профи
          </span>
          <span className="font-mono font-extrabold text-[#D62868] tabular-nums">
            {ratedCount}/6
          </span>
        </div>

        {initialScoresOverride && ratedCount === 0 && onApplyOverride && (
          <button
            type="button"
            onClick={onApplyOverride}
            className="mt-2 text-[11px] font-bold text-[#100F11] underline decoration-[#D62868] decoration-2 underline-offset-4"
          >
            Подставить оценки из предыдущей анкеты
          </button>
        )}
      </div>

      {/* 6 карточек навыков */}
      <div className="relative z-10 flex-1 space-y-2.5 overflow-y-auto overscroll-y-contain px-5 py-2">
        {SKILLS.map((skill, idx) => {
          const Icon = SKILL_ICONS[skill.id];
          const val = draftScores[skill.id];
          const isRated = val !== null;
          const sliderValue = val ?? 0;
          const fillPercent = isRated ? Math.max(4, (sliderValue / 10) * 100) : 0;

          return (
            <motion.div
              key={skill.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22, delay: idx * 0.03 }}
              className={`relative overflow-hidden rounded-[18px] border px-3.5 py-2.5 transition-colors ${
                isRated
                  ? 'border-[#100F11] bg-white text-[#100F11] shadow-club-card'
                  : 'border-[#E6E1E3] bg-white/90 text-[#100F11]'
              }`}
            >
              {/* Мягкое GPU-заполнение внутри карточки пропорционально оценке */}
              {isRated && (
                <motion.div
                  className="pointer-events-none absolute inset-y-0 left-0 w-full opacity-25"
                  initial={false}
                  animate={{ scaleX: fillPercent / 100 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                  style={{
                    transformOrigin: 'left center',
                    background:
                      'linear-gradient(90deg, rgba(242,182,204,0.85) 0%, rgba(214,40,104,0.22) 100%)',
                  }}
                />
              )}

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isRated ? 'bg-[#D62868] text-white' : 'bg-[#F7F5F4] text-[#100F11]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-extrabold leading-tight">
                        {skill.name}
                      </p>
                      <p className="text-[10.5px] font-medium text-[#6E6A6D]">
                        {getSkillScoreDescriptor(val)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-baseline gap-0.5">
                    <span
                      className={`font-display text-[20px] leading-none tabular-nums ${
                        isRated ? 'text-[#D62868]' : 'text-[#6E6A6D]/45'
                      }`}
                    >
                      {isRated ? val : '—'}
                    </span>
                    <span className="font-mono text-[10px] font-bold text-[#6E6A6D]">/10</span>
                  </div>
                </div>

                {/* Ползунок + быстрые кнопки 0 / 5 / 10 */}
                <div className="mt-2 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onRateSkill(skill.id, 0)}
                    className="font-mono text-[10.5px] font-bold text-[#6E6A6D] hover:text-[#D62868]"
                  >
                    0
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={sliderValue}
                    onChange={(e) => onRateSkill(skill.id, Number(e.target.value))}
                    onPointerUp={(e) =>
                      onRateSkill(skill.id, Number((e.target as HTMLInputElement).value))
                    }
                    className="club-slider flex-1"
                    aria-label={`Оценка навыка ${skill.name} от 0 до 10`}
                  />
                  <button
                    type="button"
                    onClick={() => onRateSkill(skill.id, 5)}
                    className="font-mono text-[10.5px] font-bold text-[#6E6A6D] hover:text-[#D62868]"
                  >
                    5
                  </button>
                  <button
                    type="button"
                    onClick={() => onRateSkill(skill.id, 10)}
                    className="font-mono text-[10.5px] font-bold text-[#6E6A6D] hover:text-[#D62868]"
                  >
                    10
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}

        {evalError && (
          <div className="rounded-2xl border border-[#D62868] bg-[#100F11] px-3.5 py-2.5 text-xs font-bold text-[#F2B6CC]">
            {evalError}
          </div>
        )}
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={!allSixRated || evaluatingLevel}
          onClick={onEvaluate}
          whileTap={allSixRated ? { scale: 0.98 } : undefined}
          className={`font-display flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full px-6 text-[14px] tracking-[0.02em] uppercase transition-colors ${
            allSixRated
              ? 'bg-[#D62868] text-white shadow-[0_10px_24px_rgba(214,40,104,0.3)] hover:bg-[#b81f57]'
              : 'cursor-not-allowed border border-[#E6E1E3] bg-white text-[#6E6A6D]'
          }`}
        >
          {evaluatingLevel ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>РАССЧИТЫВАЕМ...</span>
            </>
          ) : allSixRated ? (
            <span>ОПРЕДЕЛИТЬ МОЙ УРОВЕНЬ</span>
          ) : (
            <span>ОЦЕНИ ВСЕ 6 НАВЫКОВ ({ratedCount}/6)</span>
          )}
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
