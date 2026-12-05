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
import {
  ChromeY2KStar,
  GlossyBlackDrop,
  OrganicScreenShell,
  OrganicStepHeader,
  OrganicSvgDefs,
} from './OrganicDesignKit';

const SKILL_ICONS: Record<SkillId, React.ComponentType<{ className?: string }>> = {
  technique: Footprints,
  musicality: Music,
  plasticity: Waves,
  strength: Flame,
  expression: Sparkles,
  improvisation: Wand2,
};

const SKILL_ORGANIC_RADII = [
  '28px 16px 28px 18px',
  '16px 28px 18px 28px',
  '26px 20px 16px 28px',
  '18px 28px 26px 16px',
  '28px 16px 24px 20px',
  '16px 26px 20px 28px',
];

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
 * ШАГ 3: «ОЦЕНИ СВОЙ УРОВЕНЬ» (3/7)
 * Композиция: чёрный скульптурный купол сверху-слева, вертикальный розовый metaball-хребет
 * вдоль правого края с живым слиянием сфер, вытянутая органическая фото-маска танцовщицы,
 * и 6 тактильных жидких капсул-измерителей (0–10), наполняющихся Hot Pink волной.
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
    <OrganicScreenShell backgroundStyle="radial-gradient(circle at 15% 60%, #F7F0F2 0%, #F5DDE7 56%, #EBC7D9 100%)">
      {/* ==================== FULL-SCREEN ORGANIC METABALL CANVAS ==================== */}
      <svg
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <OrganicSvgDefs prefix="hhc-s3">
          {/* Вытянутая асимметричная маска танцовщицы в верхнем правом углу */}
          <clipPath id="hhc-s3-dancer">
            <path d="M 334 52 C 398 44, 456 96, 454 184 C 452 266, 398 336, 336 322 C 282 310, 266 244, 276 168 C 284 102, 298 56, 334 52 Z" />
          </clipPath>
        </OrganicSvgDefs>

        {/* LAYER 1: Вертикальный правый розовый хребет */}
        <g>
          <path
            transform="translate(0, 10)"
            d="M 278 -50
               L 510 -50
               L 510 990
               L 322 990
               C 356 896, 396 814, 378 724
               C 360 636, 326 576, 358 486
               C 386 406, 336 336, 286 254
               C 242 182, 244 64, 278 -50 Z"
            fill="#8C0D4A"
            opacity="0.18"
          />
          <path
            d="M 278 -50
               L 510 -50
               L 510 990
               L 322 990
               C 356 896, 396 814, 378 724
               C 360 636, 326 576, 358 486
               C 386 406, 336 336, 286 254
               C 242 182, 244 64, 278 -50 Z"
            fill="url(#hhc-s3-hot-pink-3d)"
          />
          <circle cx="352" cy="414" r="46" fill="#F72585" />
          <circle cx="372" cy="696" r="52" fill="#F72585" />
          <path
            d="M 284 166 C 304 230, 350 286, 366 364"
            fill="none"
            stroke="rgba(247,240,242,0.4)"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        </g>

        {/* LAYER 2: Верхний левый чёрный купол + нижний чёрный фундамент */}
        <path
          d="M -60 -50
             L 326 -50
             C 304 24, 272 108, 224 164
             C 172 224, 64 236, -60 218 Z"
          fill="url(#hhc-s3-black-gloss)"
        />
        <path
          d="M -60 778
             C 48 746, 174 794, 284 824
             C 374 848, 444 832, 510 804
             L 510 990 L -60 990 Z"
          fill="url(#hhc-s3-black-gloss)"
        />

        {/* LAYER 3: Органическая фото-маска танцовщицы справа сверху */}
        <g>
          <path
            d="M 334 52 C 398 44, 456 96, 454 184 C 452 266, 398 336, 336 322 C 282 310, 266 244, 276 168 C 284 102, 298 56, 334 52 Z"
            fill="#080808"
          />
          <g clipPath="url(#hhc-s3-dancer)">
            <image
              href="/assets/onboarding/dancer_back_bw.jpg"
              x="264"
              y="46"
              width="200"
              height="286"
              preserveAspectRatio="xMidYMin slice"
            />
          </g>
          <path
            d="M 334 52 C 398 44, 456 96, 454 184 C 452 266, 398 336, 336 322 C 282 310, 266 244, 276 168 C 284 102, 298 56, 334 52 Z"
            fill="none"
            stroke="#F7F0F2"
            strokeWidth="2.2"
            opacity="0.72"
          />
        </g>

        {/* LAYER 4: Хромированные акценты */}
        <ChromeY2KStar prefix="hhc-s3" x={262} y={136} scale={0.78} baseRotate={-12} />
        <GlossyBlackDrop prefix="hhc-s3" x={392} y={846} scale={0.62} rotate={12} />
      </svg>

      {/* ==================== TOP BAR ==================== */}
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        logoTone="light"
        counterTone="light"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      {/* ==================== EDITORIAL TITLE (ON DARK CANOPY) ==================== */}
      <div className="relative z-20 px-5 pt-2.5 pb-1.5">
        <div className="max-w-[248px]">
          <h1 className="font-display text-[36px] leading-[0.86] tracking-[-0.015em] uppercase text-[#F7F0F2] sm:text-[40px]">
            ОЦЕНИ СВОЙ
            <br />
            <span className="text-[#F72585]">УРОВЕНЬ</span>
          </h1>
          <p className="mt-1.5 rounded-2xl bg-[#080808]/82 px-3 py-2 text-[11.5px] font-semibold leading-snug text-[#F7F0F2]">
            Нам важно понять, на каком этапе твоего танцевального пути ты находишься. Оцени каждый
            навык максимально честно.
          </p>
        </div>

        {/* Компактная шкала-легенда 0 / 5 / 10 + прогресс */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-full border border-[#080808]/12 bg-[#F7F0F2]/96 px-3.5 py-1.5 text-[10.5px] font-bold text-[#080808] shadow-xs">
          <span>
            <strong className="font-mono text-[#F72585]">0</strong> нет опыта ·{' '}
            <strong className="font-mono text-[#F72585]">5</strong> база ·{' '}
            <strong className="font-mono text-[#F72585]">10</strong> профи
          </span>
          <span className="font-mono font-extrabold text-[#F72585] tabular-nums">
            {ratedCount}/6
          </span>
        </div>

        {initialScoresOverride && ratedCount === 0 && onApplyOverride && (
          <button
            type="button"
            onClick={onApplyOverride}
            className="mt-1.5 text-[11px] font-extrabold text-[#080808] underline decoration-[#F72585] decoration-2 underline-offset-4"
          >
            Подставить оценки из предыдущей анкеты
          </button>
        )}
      </div>

      {/* ==================== 6 SCULPTED LIQUID SKILL METERS ==================== */}
      <div className="relative z-20 flex-1 space-y-2.5 overflow-y-auto overscroll-y-contain px-5 py-2">
        {SKILLS.map((skill, idx) => {
          const Icon = SKILL_ICONS[skill.id];
          const val = draftScores[skill.id];
          const isRated = val !== null;
          const sliderValue = val ?? 0;
          const fillPercent = isRated ? Math.max(4, (sliderValue / 10) * 100) : 0;
          const organicRadius = SKILL_ORGANIC_RADII[idx % SKILL_ORGANIC_RADII.length];

          return (
            <motion.div
              key={skill.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: idx * 0.04 }}
              style={{ borderRadius: organicRadius }}
              className={`relative overflow-hidden border-2 px-3.5 py-2.5 transition-colors ${
                isRated
                  ? 'border-[#080808] bg-[#080808]/92 text-[#F7F0F2] shadow-[0_8px_22px_rgba(8,8,8,0.22)]'
                  : 'border-[#080808]/14 bg-[#F7F0F2]/94 text-[#080808] shadow-[0_4px_14px_rgba(8,8,8,0.06)]'
              }`}
            >
              {/* Живая жидкая розовая волна-заполнение внутри капсулы пропорционально оценке */}
              {isRated && (
                <motion.div
                  className="pointer-events-none absolute inset-y-0 left-0 w-full opacity-24"
                  initial={false}
                  animate={{ scaleX: fillPercent / 100 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 26 }}
                  style={{
                    transformOrigin: 'left center',
                    background:
                      'linear-gradient(90deg, rgba(247,37,133,0.95) 0%, rgba(255,90,166,0.75) 85%, rgba(247,37,133,0) 100%)',
                  }}
                />
              )}

              <div className="relative z-10">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-colors ${
                        isRated
                          ? 'bg-[#F72585] text-[#F7F0F2] shadow-[0_0_12px_rgba(247,37,133,0.6)]'
                          : 'bg-[#080808] text-[#F7F0F2]'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-extrabold leading-tight">
                        {skill.name}
                      </p>
                      <p
                        className={`text-[10.5px] font-semibold ${
                          isRated ? 'text-[#F5DDE7]/80' : 'text-[#080808]/55'
                        }`}
                      >
                        {getSkillScoreDescriptor(val)}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-baseline gap-0.5">
                    <span
                      className={`font-display text-[22px] leading-none tabular-nums ${
                        isRated ? 'text-[#F72585]' : 'text-[#080808]/35'
                      }`}
                    >
                      {isRated ? val : '—'}
                    </span>
                    <span
                      className={`font-mono text-[10px] font-bold ${
                        isRated ? 'text-[#F5DDE7]/65' : 'text-[#080808]/40'
                      }`}
                    >
                      /10
                    </span>
                  </div>
                </div>

                {/* Интерактивный ползунок + быстрые точки 0 / 5 / 10 */}
                <div className="mt-2 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onRateSkill(skill.id, 0)}
                    className={`font-mono text-[10px] font-extrabold transition-colors ${
                      isRated
                        ? 'text-[#F5DDE7]/70 hover:text-[#F72585]'
                        : 'text-[#080808]/50 hover:text-[#F72585]'
                    }`}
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
                    className={`font-mono text-[10px] font-extrabold transition-colors ${
                      isRated
                        ? 'text-[#F5DDE7]/70 hover:text-[#F72585]'
                        : 'text-[#080808]/50 hover:text-[#F72585]'
                    }`}
                  >
                    5
                  </button>
                  <button
                    type="button"
                    onClick={() => onRateSkill(skill.id, 10)}
                    className={`font-mono text-[10px] font-extrabold transition-colors ${
                      isRated
                        ? 'text-[#F5DDE7]/70 hover:text-[#F72585]'
                        : 'text-[#080808]/50 hover:text-[#F72585]'
                    }`}
                  >
                    10
                  </button>
                </div>
              </div>
            </motion.div>
          );
        })}

        {evalError && (
          <div className="rounded-2xl border border-[#F72585] bg-[#080808] px-3.5 py-2.5 text-xs font-bold text-[#F5DDE7]">
            {evalError}
          </div>
        )}
      </div>

      {/* ==================== BOTTOM CTA ON BLACK WAVE ==================== */}
      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          disabled={!allSixRated || evaluatingLevel}
          onClick={onEvaluate}
          whileTap={allSixRated ? { scale: 0.98 } : undefined}
          className={`font-display flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full px-6 text-[20px] tracking-[0.02em] uppercase transition-all ${
            allSixRated
              ? 'bg-[#F72585] text-[#080808] shadow-[0_10px_28px_rgba(247,37,133,0.46)] hover:opacity-95'
              : 'cursor-not-allowed border border-[#F7F0F2]/20 bg-[#F7F0F2]/12 text-[#F5DDE7]/75'
          }`}
        >
          {evaluatingLevel ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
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
