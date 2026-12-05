import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check } from 'lucide-react';
import { ONBOARDING_GOALS } from '../../data/lessons';
import {
  ChromeY2KStar,
  GlossyBlackDrop,
  OrganicScreenShell,
  OrganicStepHeader,
  OrganicSvgDefs,
} from './OrganicDesignKit';

interface GoalsOrganicStepProps {
  selectedGoals: string[];
  availableGoals?: string[];
  directionTitle?: string;
  stepIndexLabel: string;
  canCancel?: boolean;
  onToggleGoal: (goal: string) => void;
  onBack: () => void;
  onNext: () => void;
  onCancel?: () => void;
}

/**
 * Асимметричные органические формы и ритм сдвигов для каждой цели,
 * чтобы варианты были частью скульптурной композиции, а не одинаковой сеткой.
 */
const GOAL_ORGANIC_STYLES = [
  { radius: '34px 16px 38px 20px', alignClass: 'mr-7', rotate: -0.9 },
  { radius: '18px 36px 20px 34px', alignClass: 'ml-6', rotate: 0.8 },
  { radius: '32px 24px 16px 36px', alignClass: 'mr-4', rotate: -0.6 },
  { radius: '22px 34px 36px 16px', alignClass: 'ml-7', rotate: 1.0 },
  { radius: '36px 18px 28px 22px', alignClass: 'mr-5', rotate: -0.7 },
];

/**
 * ШАГ 2: «ТВОИ ЦЕЛИ» (2/7)
 * Композиция: инвертированный баланс относительно Шага 1 —
 * розовая metaball-волна стекает слева сверху, глянцевый чёрный S-поток
 * обнимает правый нижний край, два фото-портала (диско-шар сверху справа
 * и ч/б шпильки снизу слева) и асимметричные живые капсулы целей.
 */
export const GoalsOrganicStep: React.FC<GoalsOrganicStepProps> = ({
  selectedGoals,
  availableGoals,
  directionTitle,
  stepIndexLabel,
  canCancel,
  onToggleGoal,
  onBack,
  onNext,
  onCancel,
}) => {
  const goalsList = availableGoals && availableGoals.length > 0 ? availableGoals : ONBOARDING_GOALS;
  const [isMorphingOut, setIsMorphingOut] = useState(false);
  const proceedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (proceedTimerRef.current !== null) {
        window.clearTimeout(proceedTimerRef.current);
      }
    };
  }, []);

  const handleProceed = () => {
    if (isMorphingOut) return;
    setIsMorphingOut(true);
    proceedTimerRef.current = window.setTimeout(() => onNext(), 200);
  };

  return (
    <OrganicScreenShell backgroundStyle="radial-gradient(circle at 80% 18%, #F7F0F2 0%, #F5DDE7 58%, #EFCADD 100%)">
      {/* ==================== FULL-SCREEN ORGANIC METABALL CANVAS ==================== */}
      <motion.svg
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35 }}
      >
        <OrganicSvgDefs prefix="hhc-g2">
          {/* Органическая маска диско-шара (верхний правый край) */}
          <clipPath id="hhc-g2-disco">
            <path d="M 332 48 C 400 32, 462 78, 466 154 C 470 228, 412 292, 344 282 C 280 272, 250 218, 260 150 C 268 94, 288 58, 332 48 Z" />
          </clipPath>

          {/* Органическая маска каблуков (нижний левый угол) */}
          <clipPath id="hhc-g2-legs">
            <path d="M 48 646 C 122 630, 190 676, 186 748 C 182 816, 114 856, 38 846 C -26 838, -50 778, -32 714 C -18 666, 8 654, 48 646 Z" />
          </clipPath>
        </OrganicSvgDefs>

        {/* LAYER 1: Верхняя левая и центральная Hot Pink волна */}
        <motion.g
          animate={isMorphingOut ? { scale: 1.24, x: 30 } : { scale: 1, x: 0 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: '140px 260px' }}
        >
          <path
            transform="translate(0, 10)"
            d="M -70 -50
               L 246 -50
               C 214 14, 206 76, 166 116
               C 118 164, 52 162, 22 222
               C -6 280, 32 344, 58 408
               C 86 476, 46 558, -70 598 Z"
            fill="#8C0D4A"
            opacity="0.18"
          />
          <path
            d="M -70 -50
               L 246 -50
               C 214 14, 206 76, 166 116
               C 118 164, 52 162, 22 222
               C -6 280, 32 344, 58 408
               C 86 476, 46 558, -70 598 Z"
            fill="url(#hhc-g2-hot-pink-3d)"
          />

          <circle cx="144" cy="108" r="44" fill="#F72585" />
          <ellipse cx="36" cy="392" rx="42" ry="58" fill="#F72585" />
          <circle cx="388" cy="542" r="58" fill="#F72585" />

          {/* Глянцевые 3D-блики */}
          <path
            d="M 192 22 C 176 68, 150 104, 106 128"
            fill="none"
            stroke="rgba(247,240,242,0.44)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <ellipse
            cx="32"
            cy="374"
            rx="22"
            ry="44"
            fill="url(#hhc-g2-pink-sheen)"
            transform="rotate(-14 32 374)"
          />
        </motion.g>

        {/* LAYER 2: Глубокие чёрные скульптурные волны */}
        <motion.g
          animate={isMorphingOut ? { scale: 1.22, y: 20 } : { scale: 1, y: 0 }}
          transition={{ duration: 0.38 }}
          style={{ transformOrigin: '320px 640px' }}
        >
          {/* Верхний левый чёрный глянцевый угол под логотипом */}
          <path
            d="M -60 -50 L 182 -50 C 166 18, 134 72, 74 96 C 22 116, -18 112, -60 132 Z"
            fill="url(#hhc-g2-black-gloss)"
          />

          {/* Правая и нижняя чёрная S-волна */}
          <path
            d="M 510 584
               C 410 578, 336 626, 286 692
               C 238 756, 178 812, 76 826
               C 10 834, -26 854, -60 894
               L -60 990 L 510 990 Z"
            fill="url(#hhc-g2-black-gloss)"
          />
        </motion.g>

        {/* LAYER 3: Органическая фото-маска — Диско-шар */}
        <g>
          <path
            d="M 326 42 C 398 26, 468 74, 472 154 C 476 232, 414 298, 342 288 C 274 278, 242 220, 254 148 C 262 90, 282 52, 326 42 Z"
            fill="#080808"
          />
          <g clipPath="url(#hhc-g2-disco)">
            <image
              href="/assets/onboarding/disco_ball.jpg"
              x="248"
              y="36"
              width="228"
              height="256"
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
          <path
            d="M 332 48 C 400 32, 462 78, 466 154 C 470 228, 412 292, 344 282 C 280 272, 250 218, 260 150 C 268 94, 288 58, 332 48 Z"
            fill="none"
            stroke="#F72585"
            strokeWidth="2.5"
            opacity="0.78"
          />
        </g>

        {/* LAYER 4: Органическая фото-маска — ч/б шпильки внизу слева */}
        <g>
          <g clipPath="url(#hhc-g2-legs)">
            <image
              href="/assets/onboarding/legs_bw.jpg"
              x="-44"
              y="634"
              width="244"
              height="226"
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
          <path
            d="M 48 646 C 122 630, 190 676, 186 748 C 182 816, 114 856, 38 846 C -26 838, -50 778, -32 714 C -18 666, 8 654, 48 646 Z"
            fill="none"
            stroke="rgba(247,240,242,0.55)"
            strokeWidth="2"
          />
        </g>

        {/* LAYER 5: Хромированные звёзды и чёрная капля */}
        <ChromeY2KStar prefix="hhc-g2" x={256} y={248} scale={0.86} baseRotate={10} />
        <ChromeY2KStar prefix="hhc-g2" x={358} y={726} scale={0.76} baseRotate={-12} />
        <GlossyBlackDrop prefix="hhc-g2" x={198} y={66} scale={0.62} rotate={20} />
      </motion.svg>

      {/* ==================== TOP BAR ==================== */}
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        logoTone="light"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      {/* ==================== HEADLINE & SCULPTED INTERACTIVE GOALS ==================== */}
      <div className="relative z-20 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        <motion.div
          className="max-w-[238px]"
          initial={{ opacity: 0, y: 12 }}
          animate={isMorphingOut ? { opacity: 0, y: -12 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <h1 className="font-display text-[44px] leading-[0.86] tracking-[-0.015em] uppercase text-[#080808] sm:text-[48px]">
            ТВОИ
            <br />
            ЦЕЛИ
          </h1>
          <p className="mt-2 text-[14px] font-bold leading-snug text-[#080808]">
            <span>
              {directionTitle
                ? `Цели под «${directionTitle}»:`
                : 'Что для тебя важно в этом сезоне?'}
            </span>
            {selectedGoals.length > 0 && (
              <span className="ml-2 inline-flex items-center rounded-full bg-[#080808] px-2 py-0.5 font-mono text-[11px] font-extrabold text-[#F7F0F2] tabular-nums">
                · {selectedGoals.length}
              </span>
            )}
          </p>
        </motion.div>

        {/* Асимметричные органические капсулы выбора целей, вплетённые в композицию */}
        <div className="my-auto space-y-2.5 py-4">
          {goalsList.map((goal, idx) => {
            const selected = selectedGoals.includes(goal);
            const shape = GOAL_ORGANIC_STYLES[idx % GOAL_ORGANIC_STYLES.length];

            return (
              <motion.button
                key={goal}
                type="button"
                onClick={() => onToggleGoal(goal)}
                initial={{ opacity: 0, x: idx % 2 === 0 ? -18 : 18 }}
                animate={
                  isMorphingOut
                    ? { opacity: 0, scale: 0.94 }
                    : {
                        opacity: 1,
                        x: 0,
                        scale: selected ? 1.025 : 1,
                        rotate: selected ? 0 : shape.rotate,
                      }
                }
                whileTap={{ scale: 0.97 }}
                transition={{ type: 'spring', stiffness: 320, damping: 24, delay: idx * 0.04 }}
                style={{ borderRadius: shape.radius }}
                className={`group flex min-h-[54px] w-[calc(100%-24px)] items-center justify-between gap-3 border-2 px-4 py-3 text-left transition-colors ${shape.alignClass} ${
                  selected
                    ? 'border-[#F7F0F2] bg-[#F72585] text-[#F7F0F2] shadow-[0_10px_26px_rgba(247,37,133,0.42)]'
                    : 'border-[#080808]/12 bg-[#F7F0F2]/96 text-[#080808] shadow-[0_6px_18px_rgba(8,8,8,0.08)] hover:border-[#080808]/35'
                }`}
                aria-pressed={selected}
              >
                <span className="text-[13.5px] font-extrabold leading-snug">{goal}</span>

                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors ${
                    selected
                      ? 'bg-[#F7F0F2] text-[#F72585]'
                      : 'bg-[#080808]/8 text-[#080808]/70 group-hover:bg-[#080808]/15'
                  }`}
                >
                  {selected ? (
                    <Check className="h-4 w-4" strokeWidth={3} />
                  ) : (
                    <ArrowRight className="h-3.5 w-3.5" strokeWidth={2.4} />
                  )}
                </span>
              </motion.button>
            );
          })}
        </div>

        {/* Подпись на нижней чёрной волне рядом с фото-каплей шпилек */}
        <div className="mt-auto flex justify-end pb-1">
          <p className="max-w-[200px] text-right text-[11px] font-bold leading-snug text-[#F5DDE7]/90">
            Выбери от 1 до 4 целей — под них мы настроим акценты в программе
          </p>
        </div>
      </div>

      {/* ==================== BOTTOM CTA ==================== */}
      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          onClick={handleProceed}
          whileTap={{ scale: 0.98 }}
          className="font-display flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#F72585] px-6 text-[22px] tracking-[0.02em] uppercase text-[#080808] shadow-[0_10px_28px_rgba(247,37,133,0.45)] transition-opacity hover:opacity-95"
        >
          <span>ДАЛЕЕ</span>
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
