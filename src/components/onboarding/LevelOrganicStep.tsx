import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, SlidersHorizontal } from 'lucide-react';
import { DANCER_LEVELS, type LevelEvaluationResult } from '../../engine/levelEngine';
import { DifficultyLevel } from '../../types/club';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

const LEVEL_VISUALS: Record<
  DifficultyLevel,
  { image: string; motto: string }
> = {
  1: {
    image: '/assets/onboarding/dir_strength.jpg',
    motto: 'База · Опора · Уверенность',
  },
  2: {
    image: '/assets/onboarding/pink_heels_stage.jpg',
    motto: 'Динамика · Пластика · Стиль',
  },
  3: {
    image: '/assets/onboarding/dir_expression.jpg',
    motto: 'Сцена · Подача · Мастерство',
  },
};

interface LevelOrganicStepProps {
  evaluation: LevelEvaluationResult;
  levelViewMode: 'result' | 'choose' | 'confirm';
  pendingManualLevel: DifficultyLevel | null;
  scaleMarkerPercent: number;
  stepIndexLabel: string;
  canCancel?: boolean;
  onConfirmCalculated: () => void;
  onOpenChoose: () => void;
  onPickManualLevel: (lvl: DifficultyLevel) => void;
  onConfirmManualLevel: () => void;
  onBackToResult: () => void;
  onBackToChoose: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

/**
 * ШАГ 4 (4/7): «ПРЕДВАРИТЕЛЬНЫЙ УРОВЕНЬ»
 */
export const LevelOrganicStep: React.FC<LevelOrganicStepProps> = ({
  evaluation,
  levelViewMode,
  pendingManualLevel,
  scaleMarkerPercent,
  stepIndexLabel,
  canCancel,
  onConfirmCalculated,
  onOpenChoose,
  onPickManualLevel,
  onConfirmManualLevel,
  onBackToResult,
  onBackToChoose,
  onBack,
  onCancel,
}) => {
  const showcaseLevel: DifficultyLevel =
    levelViewMode === 'confirm' && pendingManualLevel
      ? pendingManualLevel
      : evaluation.calculated_level;
  const showcaseVisual = LEVEL_VISUALS[showcaseLevel];

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={5}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex-1 overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        <AnimatePresence mode="wait">
          {levelViewMode === 'result' && (
            <motion.div
              key="result"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="space-y-4"
            >
              <div>
                <span className="inline-flex rounded-full bg-[#FCD6E7] px-3 py-1 font-mono text-[10px] font-bold tracking-wide text-[#111111] uppercase">
                  Уровень {evaluation.calculated_level} из 3 · Предварительно
                </span>
                <h1 className="font-display mt-2.5 text-[32px] leading-[0.94] uppercase text-[#111111] sm:text-[36px]">
                  ТВОЙ УРОВЕНЬ —{' '}
                  <span className="text-[#E91E78]">
                    {DANCER_LEVELS[evaluation.calculated_level].name}
                  </span>
                </h1>
                <p className="mt-1 text-xs font-semibold text-[#6F686C]">
                  {showcaseVisual.motto} · уточняется куратором после Точки А
                </p>
              </div>

              <div className="rounded-[20px] bg-[#111111] p-4 text-white shadow-club-card">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-white/75">
                    Средний ориентир по анкете
                  </span>
                  <span className="font-display-upright text-2xl leading-none text-white tabular-nums">
                    {evaluation.average_skill_score.toFixed(2)}
                    <span className="font-mono text-xs text-white/55"> / 10</span>
                  </span>
                </div>

                <div className="relative mt-3.5">
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className={`h-full border-r border-[#111111] ${
                        evaluation.calculated_level === 1 ? 'bg-[#E91E78]' : 'bg-white/25'
                      }`}
                      style={{ width: '40%' }}
                    />
                    <div
                      className={`h-full border-r border-[#111111] ${
                        evaluation.calculated_level === 2 ? 'bg-[#E91E78]' : 'bg-white/25'
                      }`}
                      style={{ width: '40%' }}
                    />
                    <div
                      className={`h-full ${
                        evaluation.calculated_level === 3 ? 'bg-[#E91E78]' : 'bg-white/25'
                      }`}
                      style={{ width: '20%' }}
                    />
                  </div>
                  <div
                    className="absolute -top-1 h-5 w-2.5 -translate-x-1/2 rounded-full border-2 border-[#111111] bg-white"
                    style={{ left: `${scaleMarkerPercent}%` }}
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-2 grid grid-cols-10 text-[10px] font-bold">
                  <div className="col-span-4 text-left">
                    <p
                      className={
                        evaluation.calculated_level === 1 ? 'text-[#FCD6E7]' : 'text-white/55'
                      }
                    >
                      Новичок
                    </p>
                    <p className="font-mono text-[9.5px] text-white/40">0–3.99</p>
                  </div>
                  <div className="col-span-4 text-center">
                    <p
                      className={
                        evaluation.calculated_level === 2 ? 'text-[#FCD6E7]' : 'text-white/55'
                      }
                    >
                      Средний
                    </p>
                    <p className="font-mono text-[9.5px] text-white/40">4–7.99</p>
                  </div>
                  <div className="col-span-2 text-right">
                    <p
                      className={
                        evaluation.calculated_level === 3 ? 'text-[#FCD6E7]' : 'text-white/55'
                      }
                    >
                      Профи
                    </p>
                    <p className="font-mono text-[9.5px] text-white/40">8–10</p>
                  </div>
                </div>
              </div>

              <div className="hhc-card p-4 text-[#111111] shadow-club-card">
                <p className="text-[13px] font-bold leading-relaxed">
                  {DANCER_LEVELS[evaluation.calculated_level].description}
                </p>
                <ul className="mt-3 space-y-2 border-t border-[#EAE3E6] pt-3 text-xs">
                  {DANCER_LEVELS[evaluation.calculated_level].routeFocusBullets.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#E91E78] text-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                      <span className="font-semibold leading-snug text-[#111111]">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          )}

          {levelViewMode === 'choose' && (
            <motion.div
              key="choose"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="space-y-3"
            >
              <div>
                <span className="inline-flex rounded-full bg-[#FCD6E7] px-3 py-1 font-mono text-[10px] font-bold tracking-wide text-[#111111] uppercase">
                  Ручной выбор уровня
                </span>
                <h1 className="font-display mt-2 text-[30px] leading-[0.94] uppercase text-[#111111]">
                  ВЫБЕРИ СВОЙ <span className="text-[#E91E78]">УРОВЕНЬ</span>
                </h1>
              </div>

              <div className="space-y-2.5 pt-1">
                {([1, 2, 3] as DifficultyLevel[]).map((lvl) => {
                  const info = DANCER_LEVELS[lvl];
                  const vis = LEVEL_VISUALS[lvl];
                  const isAuto = lvl === evaluation.calculated_level;

                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => onPickManualLevel(lvl)}
                      className={`flex w-full items-center gap-3 rounded-[20px] border p-2.5 text-left transition-colors ${
                        isAuto
                          ? 'border-[#E91E78]/45 bg-[#FCD6E7] shadow-club-card'
                          : 'border-[#EAE3E6] bg-white hover:border-[#111111]/25'
                      }`}
                    >
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-[14px] bg-[#111111]">
                        <img
                          src={vis.image}
                          alt={info.name}
                          className="h-full w-full object-cover object-top grayscale contrast-115"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold text-[#6F686C]">
                            УР. {lvl} · {info.rangeLabel}
                          </span>
                          {isAuto && (
                            <span className="rounded-full bg-[#E91E78] px-2 py-0.5 font-mono text-[9px] font-bold text-white uppercase">
                              Ориентир
                            </span>
                          )}
                        </div>
                        <p className="font-display mt-0.5 text-xl leading-none uppercase text-[#111111]">
                          {info.name}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#6F686C]">
                          {info.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {levelViewMode === 'confirm' && pendingManualLevel && (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="pt-4"
            >
              <div className="rounded-[24px] bg-[#111111] p-5 text-white shadow-club-floating">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E91E78] text-white">
                  <SlidersHorizontal className="h-5 w-5" />
                </div>
                <h2 className="font-display mt-4 text-3xl leading-[0.96] uppercase text-white">
                  ВЫБРАН УРОВЕНЬ{' '}
                  <span className="text-[#FCD6E7]">
                    {DANCER_LEVELS[pendingManualLevel].name}
                  </span>
                </h2>
                <p className="mt-2.5 text-xs font-medium leading-relaxed text-white/80">
                  {DANCER_LEVELS[pendingManualLevel].description}
                </p>
                <div className="mt-4 rounded-2xl border border-white/12 bg-white/8 p-3.5 text-xs text-white/90">
                  <p className="font-bold text-[#FCD6E7]">Как это работает:</p>
                  <p className="mt-1 leading-relaxed text-white/80">
                    Куратор группы «{DANCER_LEVELS[pendingManualLevel].label}» проверит твоё видео
                    Точки А и при необходимости поможет скорректировать уровень.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        {levelViewMode === 'result' && (
          <div className="space-y-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onConfirmCalculated}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78]"
            >
              <span>Да, это мой уровень</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
            <button
              type="button"
              onClick={onOpenChoose}
              className="flex min-h-[42px] w-full items-center justify-center rounded-full border border-[#EAE3E6] bg-white px-6 text-xs font-bold text-[#111111] hover:border-[#E91E78] hover:text-[#E91E78]"
            >
              Хочу изменить уровень
            </button>
          </div>
        )}

        {levelViewMode === 'choose' && (
          <button
            type="button"
            onClick={onBackToResult}
            className="flex min-h-[48px] w-full items-center justify-center rounded-full border border-[#EAE3E6] bg-white px-6 text-xs font-bold text-[#111111]"
          >
            Вернуться к результату
          </button>
        )}

        {levelViewMode === 'confirm' && pendingManualLevel && (
          <div className="space-y-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onConfirmManualLevel}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white hover:bg-[#E91E78]"
            >
              <span>Подтвердить</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
            <button
              type="button"
              onClick={onBackToChoose}
              className="flex min-h-[42px] w-full items-center justify-center rounded-full border border-[#EAE3E6] bg-white px-6 text-xs font-bold text-[#111111]"
            >
              Вернуться к выбору
            </button>
          </div>
        )}
      </div>
    </OrganicScreenShell>
  );
};
