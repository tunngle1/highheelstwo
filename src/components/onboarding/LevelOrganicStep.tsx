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
 * ШАГ 4 (4/7): «ТВОЙ УРОВЕНЬ» — результат авторасчёта и возможность выбрать уровень вручную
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
        logoTone="dark"
        counterTone="dark"
        progressPercent={57}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex-1 overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        <AnimatePresence mode="wait">
          {/* ---------- MODE 1: АВТОМАТИЧЕСКИЙ РЕЗУЛЬТАТ ---------- */}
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
                <span className="inline-flex rounded-full bg-[#F2B6CC]/60 px-3 py-1 font-mono text-[10.5px] font-bold tracking-wide text-[#100F11] uppercase">
                  Уровень {evaluation.calculated_level} из 3 · Авторасчёт
                </span>
                <h1 className="font-display mt-2.5 text-[26px] leading-[1.02] tracking-[-0.025em] uppercase text-[#100F11] sm:text-[30px]">
                  ТВОЙ УРОВЕНЬ —{' '}
                  <span className="text-[#D62868]">
                    {DANCER_LEVELS[evaluation.calculated_level].name}
                  </span>
                </h1>
                <p className="mt-1 text-xs font-semibold text-[#6E6A6D]">
                  {showcaseVisual.motto}
                </p>
              </div>

              {/* Шкала среднего балла */}
              <div className="rounded-[20px] bg-[#100F11] p-4 text-white shadow-club-card">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-semibold text-white/75">
                    Средний балл по 6 навыкам
                  </span>
                  <span className="font-display text-2xl leading-none text-white tabular-nums">
                    {evaluation.average_skill_score.toFixed(2)}
                    <span className="font-mono text-xs text-white/55"> / 10</span>
                  </span>
                </div>

                <div className="relative mt-3.5">
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/15">
                    <div
                      className={`h-full border-r border-[#100F11] ${
                        evaluation.calculated_level === 1 ? 'bg-[#D62868]' : 'bg-white/25'
                      }`}
                      style={{ width: '40%' }}
                    />
                    <div
                      className={`h-full border-r border-[#100F11] ${
                        evaluation.calculated_level === 2 ? 'bg-[#D62868]' : 'bg-white/25'
                      }`}
                      style={{ width: '40%' }}
                    />
                    <div
                      className={`h-full ${
                        evaluation.calculated_level === 3 ? 'bg-[#D62868]' : 'bg-white/25'
                      }`}
                      style={{ width: '20%' }}
                    />
                  </div>
                  <div
                    className="absolute -top-1 h-5 w-2.5 -translate-x-1/2 rounded-full border-2 border-[#100F11] bg-white"
                    style={{ left: `${scaleMarkerPercent}%` }}
                    aria-hidden="true"
                  />
                </div>

                <div className="mt-2 grid grid-cols-10 text-[10px] font-bold">
                  <div className="col-span-4 text-left">
                    <p
                      className={
                        evaluation.calculated_level === 1 ? 'text-[#F2B6CC]' : 'text-white/55'
                      }
                    >
                      Новичок
                    </p>
                    <p className="font-mono text-[9.5px] text-white/40">0–3.99</p>
                  </div>
                  <div className="col-span-4 text-center">
                    <p
                      className={
                        evaluation.calculated_level === 2 ? 'text-[#F2B6CC]' : 'text-white/55'
                      }
                    >
                      Средний
                    </p>
                    <p className="font-mono text-[9.5px] text-white/40">4–7.99</p>
                  </div>
                  <div className="col-span-2 text-right">
                    <p
                      className={
                        evaluation.calculated_level === 3 ? 'text-[#F2B6CC]' : 'text-white/55'
                      }
                    >
                      Профи
                    </p>
                    <p className="font-mono text-[9.5px] text-white/40">8–10</p>
                  </div>
                </div>
              </div>

              {/* Описание уровня и фокус маршрута */}
              <div className="rounded-[20px] border border-[#E6E1E3] bg-white p-4 text-[#100F11] shadow-club-card">
                <p className="text-[13px] font-bold leading-relaxed">
                  {DANCER_LEVELS[evaluation.calculated_level].description}
                </p>
                <ul className="mt-3 space-y-2 border-t border-[#E6E1E3] pt-3 text-xs">
                  {DANCER_LEVELS[evaluation.calculated_level].routeFocusBullets.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#D62868] text-white">
                        <Check className="h-2.5 w-2.5" strokeWidth={3} />
                      </span>
                      <span className="font-semibold leading-snug text-[#100F11]">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <p className="pt-0.5 text-center text-xs font-bold text-[#6E6A6D]">
                Согласна со своим уровнем?
              </p>
            </motion.div>
          )}

          {/* ---------- MODE 2: РУЧНОЙ ВЫБОР УРОВНЯ ---------- */}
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
                <span className="inline-flex rounded-full bg-[#F2B6CC]/60 px-3 py-1 font-mono text-[10.5px] font-bold tracking-wide text-[#100F11] uppercase">
                  Ручной выбор уровня
                </span>
                <h1 className="font-display mt-2 text-[26px] leading-[1.02] uppercase text-[#100F11]">
                  ВЫБЕРИ СВОЙ <span className="text-[#D62868]">УРОВЕНЬ</span>
                </h1>
                <p className="mt-1 text-xs font-medium leading-snug text-[#6E6A6D]">
                  Результат алгоритма сохранится для куратора, а программа сразу подстроится под
                  твой выбор.
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                {([1, 2, 3] as DifficultyLevel[]).map((lvl) => {
                  const info = DANCER_LEVELS[lvl];
                  const vis = LEVEL_VISUALS[lvl];
                  const isAuto = lvl === evaluation.calculated_level;

                  return (
                    <motion.button
                      key={lvl}
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={() => onPickManualLevel(lvl)}
                      className={`group flex w-full items-center gap-3.5 rounded-[20px] border-2 bg-white p-3 text-left transition-colors ${
                        isAuto
                          ? 'border-[#D62868] shadow-club-card'
                          : 'border-[#E6E1E3] hover:border-[#100F11]/35'
                      }`}
                    >
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-[#100F11]">
                        <img
                          src={vis.image}
                          alt={info.name}
                          className="h-full w-full object-cover object-top"
                        />
                        <span className="font-mono absolute bottom-1 left-1.5 rounded bg-black/65 px-1 text-[10px] font-bold text-white">
                          0{lvl}
                        </span>
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[10px] font-bold text-[#6E6A6D]">
                            УР. {lvl} · {info.rangeLabel}
                          </span>
                          {isAuto && (
                            <span className="rounded-full bg-[#F2B6CC]/65 px-2 py-0.5 font-mono text-[9.5px] font-bold text-[#D62868] uppercase">
                              По расчёту
                            </span>
                          )}
                        </div>
                        <p className="font-display mt-0.5 text-[18px] leading-tight uppercase text-[#100F11]">
                          {info.name}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-[#6E6A6D]">
                          {info.description}
                        </p>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {/* ---------- MODE 3: ПОДТВЕРЖДЕНИЕ РУЧНОГО ВЫБОРА ---------- */}
          {levelViewMode === 'confirm' && pendingManualLevel && (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="pt-4"
            >
              <div className="rounded-[24px] bg-[#100F11] p-5 text-white shadow-club-floating">
                <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D62868] text-white">
                  <SlidersHorizontal className="h-5 w-5" />
                </div>
                <h2 className="font-display mt-4 text-[22px] leading-[1.06] uppercase text-white">
                  ВЫБРАН УРОВЕНЬ{' '}
                  <span className="text-[#F2B6CC]">
                    {DANCER_LEVELS[pendingManualLevel].name}
                  </span>
                </h2>
                <p className="mt-2.5 text-xs font-medium leading-relaxed text-white/80">
                  {DANCER_LEVELS[pendingManualLevel].description}
                </p>
                <div className="mt-4 rounded-2xl border border-white/12 bg-white/8 p-3.5 text-xs text-white/90">
                  <p className="font-bold text-[#F2B6CC]">Как это повлияет на маршрут:</p>
                  <p className="mt-1 leading-relaxed text-white/80">
                    12-недельная программа построится от уровня{' '}
                    <strong className="text-white">
                      {DANCER_LEVELS[pendingManualLevel].label} (Ур. {pendingManualLevel})
                    </strong>
                    , а авторасчёт ({DANCER_LEVELS[evaluation.calculated_level].label}) останется
                    для куратора отдельно.
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Actions */}
      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        {levelViewMode === 'result' && (
          <div className="space-y-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onConfirmCalculated}
              className="font-display flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#D62868] px-6 text-[14px] tracking-[0.02em] uppercase text-white shadow-[0_10px_24px_rgba(214,40,104,0.3)] hover:bg-[#b81f57]"
            >
              <span>ДА, ЭТО МОЙ УРОВЕНЬ</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </motion.button>
            <button
              type="button"
              onClick={onOpenChoose}
              className="flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#E6E1E3] bg-white px-6 text-xs font-bold text-[#100F11] transition-colors hover:border-[#D62868] hover:text-[#D62868]"
            >
              Хочу изменить уровень
            </button>
          </div>
        )}

        {levelViewMode === 'choose' && (
          <button
            type="button"
            onClick={onBackToResult}
            className="flex min-h-[48px] w-full items-center justify-center rounded-full border border-[#E6E1E3] bg-white px-6 text-xs font-bold text-[#100F11] hover:border-[#100F11]"
          >
            Вернуться к моему результату
          </button>
        )}

        {levelViewMode === 'confirm' && pendingManualLevel && (
          <div className="space-y-2">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={onConfirmManualLevel}
              className="font-display flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#D62868] px-6 text-[14px] tracking-[0.02em] uppercase text-white shadow-[0_10px_24px_rgba(214,40,104,0.3)] hover:bg-[#b81f57]"
            >
              <span>ПОДТВЕРДИТЬ</span>
              <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
            </motion.button>
            <button
              type="button"
              onClick={onBackToChoose}
              className="flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#E6E1E3] bg-white px-6 text-xs font-bold text-[#100F11] hover:border-[#100F11]"
            >
              Вернуться к выбору
            </button>
          </div>
        )}
      </div>
    </OrganicScreenShell>
  );
};
