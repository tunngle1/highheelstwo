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
 * ШАГ 3 (3/7): «ОЦЕНИ 6 НАВЫКОВ» — чистая самооценка (отдельно от экспертной оценки Точки А)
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
        stepNumber={4}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 px-5 pt-3.5 pb-2">
        <h1 className="font-display text-[30px] leading-[0.94] uppercase text-[#111111] sm:text-[34px]">
          ОЦЕНИ <span className="text-[#E91E78]">6 НАВЫКОВ</span>
        </h1>
        <p className="mt-1 text-xs font-medium leading-snug text-[#6F686C]">
          Твоя стартовая самооценка. После диагностики Точки А куратор уточнит программу.
        </p>

        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-full border border-[#EAE3E6] bg-white px-3.5 py-1.5 text-[10.5px] font-bold text-[#111111]">
          <span>
            <strong className="font-mono text-[#E91E78]">0</strong> нет опыта ·{' '}
            <strong className="font-mono text-[#E91E78]">5</strong> база ·{' '}
            <strong className="font-mono text-[#E91E78]">10</strong> профи
          </span>
          <span className="font-mono font-extrabold text-[#E91E78] tabular-nums">
            {ratedCount}/6
          </span>
        </div>

        {initialScoresOverride && ratedCount === 0 && onApplyOverride && (
          <button
            type="button"
            onClick={onApplyOverride}
            className="mt-2 text-[11px] font-bold text-[#111111] underline decoration-[#E91E78] decoration-2 underline-offset-4"
          >
            Подставить оценки из прошлой анкеты
          </button>
        )}
      </div>

      <div className="relative z-10 flex-1 space-y-2.5 overflow-y-auto overscroll-y-contain px-5 py-2">
        {SKILLS.map((skill) => {
          const Icon = SKILL_ICONS[skill.id];
          const val = draftScores[skill.id];
          const isRated = val !== null;
          const sliderValue = val ?? 0;

          return (
            <div
              key={skill.id}
              className={`rounded-[18px] border px-3.5 py-2.5 transition-colors ${
                isRated
                  ? 'border-[#E91E78]/45 bg-[#FCD6E7]/35 text-[#111111]'
                  : 'border-[#EAE3E6] bg-white text-[#111111]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                      isRated ? 'bg-[#E91E78] text-white' : 'bg-[#FAF8F6] text-[#111111]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-extrabold leading-tight">
                      {skill.name}
                    </p>
                    <p className="text-[10.5px] font-medium text-[#6F686C]">
                      {getSkillScoreDescriptor(val)}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-baseline gap-0.5">
                  <span
                    className={`font-display-upright text-[20px] leading-none tabular-nums ${
                      isRated ? 'text-[#E91E78]' : 'text-[#6F686C]/45'
                    }`}
                  >
                    {isRated ? val : '—'}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-[#6F686C]">/10</span>
                </div>
              </div>

              <div className="mt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onRateSkill(skill.id, 0)}
                  className="font-mono text-[10.5px] font-bold text-[#6F686C] hover:text-[#E91E78]"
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
                  className="font-mono text-[10.5px] font-bold text-[#6F686C] hover:text-[#E91E78]"
                >
                  5
                </button>
                <button
                  type="button"
                  onClick={() => onRateSkill(skill.id, 10)}
                  className="font-mono text-[10.5px] font-bold text-[#6F686C] hover:text-[#E91E78]"
                >
                  10
                </button>
              </div>
            </div>
          );
        })}

        {evalError && (
          <div className="rounded-2xl bg-[#111111] px-3.5 py-2.5 text-xs font-bold text-[#FCD6E7]">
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
          className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-extrabold transition-colors ${
            allSixRated
              ? 'bg-[#111111] text-white hover:bg-[#E91E78]'
              : 'cursor-not-allowed border border-[#EAE3E6] bg-white text-[#6F686C]'
          }`}
        >
          {evaluatingLevel ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Определяем ориентир...</span>
            </>
          ) : allSixRated ? (
            <span>Продолжить →</span>
          ) : (
            <span>Оцени все 6 навыков ({ratedCount}/6)</span>
          )}
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
