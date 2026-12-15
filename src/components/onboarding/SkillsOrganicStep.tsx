import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowDown, Check, Loader2 } from 'lucide-react';
import { SKILLS } from '../../data/lessons';
import { SkillId } from '../../types/club';
import { PrintStar } from '../EditorialAccents';
import { SkillEmblem } from '../SkillEmblem';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

function getSkillScoreDescriptor(val: number | null): string {
  if (val === null) return 'Потяни ползунок от 0 до 10';
  if (val === 0) return '0 — совсем нет опыта';
  if (val <= 3) return `${val} — база (начальный этап)`;
  if (val <= 6) return `${val} — уверенный уровень`;
  if (val === 10) return '10 — максимальная уверенность';
  return `${val} — продвинутый уровень`;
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
 * ШАГ 4 (4/8): «ОЦЕНИ 6 НАВЫКОВ» — строгая 2-шрифтовая типографика и автоскролл к пропущенному навыку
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
  const skillRefs = useRef<Partial<Record<SkillId, HTMLDivElement | null>>>({});
  const [interactedFirst, setInteractedFirst] = useState(false);

  const scrollToNextUnrated = () => {
    const nextSkill = SKILLS.find((s) => draftScores[s.id] === null);
    if (nextSkill) {
      skillRefs.current[nextSkill.id]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={6}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 px-5 pt-3 pb-1.5">
        <div className="flex items-start justify-between gap-2.5">
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-[28px] leading-[0.94] uppercase text-[#111111] sm:text-[32px]">
              ОПРЕДЕЛИМ ТВОЮ <span className="text-[#E91E78]">ТЕКУЩУЮ ТОЧКУ</span>
            </h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-[10.5px] font-extrabold tabular-nums ${
                allSixRated
                  ? 'bg-[#2F855A]/15 text-[#2F855A]'
                  : 'bg-[#FCD6E7] text-[#E91E78]'
              }`}
            >
              {allSixRated ? 'Готово 6/6' : `${ratedCount}/6`}
            </span>
            <div className="flex shrink-0 items-start">
              <PrintStar
                variant="bw-leopard-pink"
                className="pointer-events-none h-11 w-11 shrink-0 rotate-[19deg] drop-shadow-[0_2px_6px_rgba(17,17,17,0.16)]"
              />
              <PrintStar
                variant="leopard-pink"
                className="pointer-events-none -ml-2 mt-4 h-5 w-5 shrink-0 -rotate-[25deg] drop-shadow-[0_2px_5px_rgba(17,17,17,0.18)]"
              />
            </div>
          </div>
        </div>
        <p className="mt-1 text-xs font-medium leading-snug text-[#6F686C]">
          Оцени каждый из 6 навыков от 0 до 10. Не нужно сравнивать себя с другими танцорами — нам
          важно понять, с чего начинается твой путь.
        </p>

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

      <div className="relative z-10 flex-1 space-y-2 overflow-y-auto overscroll-y-contain px-5 py-2">
        {SKILLS.map((skill, idx) => {
          const val = draftScores[skill.id];
          const isRated = val !== null;
          const showSpringDemo = idx === 0 && !isRated && !interactedFirst;
          const sliderValue = val ?? 0;

          return (
            <div
              key={skill.id}
              ref={(el) => {
                skillRefs.current[skill.id] = el;
              }}
              className={`rounded-[18px] px-3.5 py-2 transition-colors ${
                isRated
                  ? 'border border-[#E91E78] bg-[#FCD6E7]/45 text-[#111111] shadow-club-card'
                  : showSpringDemo
                  ? 'border border-[#E91E78]/55 bg-white text-[#111111] shadow-club-card'
                  : 'border border-dashed border-[#D6CBD0] bg-white text-[#111111]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] transition-colors ${
                      isRated
                        ? 'bg-[#E91E78] text-white'
                        : 'border border-[#EAE3E6] bg-[#FAF8F6] text-[#111111]'
                    }`}
                  >
                    <SkillEmblem skillId={skill.id} className="h-5 w-5" />
                    {isRated && (
                      <span className="absolute -right-1 -bottom-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-[#111111] text-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-extrabold leading-tight">
                      {skill.name}
                    </p>
                    <p
                      className={`text-[11px] ${
                        idx === 0 && !isRated
                          ? 'font-bold text-[#E91E78]'
                          : 'font-medium text-[#6F686C]'
                      }`}
                    >
                      {getSkillScoreDescriptor(val)}
                    </p>
                  </div>
                </div>

                {isRated ? (
                  <div className="flex shrink-0 items-baseline gap-0.5 tabular-nums">
                    <span className="text-[19px] font-extrabold leading-none text-[#E91E78]">
                      {val}
                    </span>
                    <span className="text-[11px] font-bold text-[#6F686C]">/10</span>
                  </div>
                ) : (
                  <span className="shrink-0 rounded-full border border-[#EAE3E6] bg-[#FAF8F6] px-2.5 py-1 text-[10.5px] font-bold text-[#6F686C] whitespace-nowrap">
                    Не оценено
                  </span>
                )}
              </div>

              <div className="mt-1 flex min-h-[38px] items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (idx === 0) setInteractedFirst(true);
                    onRateSkill(skill.id, 0);
                  }}
                  className="text-[11px] font-bold text-[#6F686C] tabular-nums hover:text-[#E91E78]"
                >
                  0
                </button>
                <div className="relative flex flex-1 items-center">
                  {showSpringDemo && (
                    <div className="pointer-events-none absolute inset-0 flex items-center">
                      <div className="h-[6px] w-full overflow-hidden rounded-full bg-[#EAE3E6]">
                        <div className="hhc-spring-fill h-full rounded-full bg-[#E91E78]" />
                      </div>
                      <div className="pointer-events-none absolute inset-y-0 right-[13px] left-[13px]">
                        <span className="hhc-spring-thumb absolute top-1/2 h-[26px] w-[26px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-[#E91E78] bg-[#111111] shadow-[0_0_0_4px_rgba(233,30,120,0.2)]" />
                      </div>
                    </div>
                  )}
                  <input
                    type="range"
                    min={0}
                    max={10}
                    step={1}
                    value={sliderValue}
                    onPointerDown={() => {
                      if (idx === 0) setInteractedFirst(true);
                    }}
                    onTouchStart={() => {
                      if (idx === 0) setInteractedFirst(true);
                    }}
                    onChange={(e) => {
                      if (idx === 0) setInteractedFirst(true);
                      onRateSkill(skill.id, Number(e.target.value));
                    }}
                    onPointerUp={(e) =>
                      onRateSkill(skill.id, Number((e.target as HTMLInputElement).value))
                    }
                    style={{
                      background: isRated
                        ? `linear-gradient(to right, #E91E78 0%, #E91E78 ${sliderValue * 10}%, #EAE3E6 ${sliderValue * 10}%, #EAE3E6 100%)`
                        : '#EAE3E6',
                    }}
                    className={`club-slider relative z-10 w-full ${
                      showSpringDemo ? 'opacity-0' : ''
                    }`}
                    aria-label={`Оценка навыка ${skill.name} от 0 до 10`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (idx === 0) setInteractedFirst(true);
                    onRateSkill(skill.id, 5);
                  }}
                  className="text-[11px] font-bold text-[#6F686C] tabular-nums hover:text-[#E91E78]"
                >
                  5
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (idx === 0) setInteractedFirst(true);
                    onRateSkill(skill.id, 10);
                  }}
                  className="text-[11px] font-bold text-[#6F686C] tabular-nums hover:text-[#E91E78]"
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
          disabled={evaluatingLevel}
          onClick={() => {
            if (allSixRated) {
              onEvaluate();
            } else {
              scrollToNextUnrated();
            }
          }}
          whileTap={{ scale: 0.98 }}
          className={`flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-extrabold transition-colors ${
            allSixRated
              ? 'bg-[#111111] text-white hover:bg-[#E91E78]'
              : 'border border-[#E91E78]/35 bg-[#FCD6E7]/55 text-[#111111] hover:bg-[#FCD6E7]'
          }`}
        >
          {evaluatingLevel ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Собираем маршрут...</span>
            </>
          ) : allSixRated ? (
            <span>Посмотреть свой маршрут →</span>
          ) : (
            <>
              <span>Оцени ещё {6 - ratedCount} · показать</span>
              <ArrowDown className="h-4 w-4 text-[#E91E78]" />
            </>
          )}
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
