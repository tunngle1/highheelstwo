import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';
import { GOAL_12_WEEKS_TEMPLATES } from '../../data/lessons';
import { DifficultyLevel } from '../../types/club';
import { DANCER_LEVELS } from '../../engine/levelEngine';
import {
  ChromeY2KStar,
  GlossyBlackDrop,
  OrganicScreenShell,
  OrganicStepHeader,
  OrganicSvgDefs,
} from './OrganicDesignKit';
import { hapticSelection } from '../../utils/haptics';

const TEMPLATE_RADII = [
  '26px 14px 26px 14px',
  '14px 26px 14px 26px',
  '24px 18px 14px 24px',
  '16px 24px 24px 14px',
];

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
 * ШАГ 5: «ТВОЯ ЦЕЛЬ НА 12 НЕДЕЛЬ» (5/7)
 * Композиция: вертикальный каскад — расплавленная Hot Pink metaball-волна заливает весь верх
 * экрана и стекает вниз крупными каплями на молочно-розовую основу, в правый верхний сектор
 * встроена горизонтальная органическая маска сценических каблуков, а низ закреплён
 * глубокой чёрной диагональной волной.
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
    <OrganicScreenShell backgroundStyle="radial-gradient(circle at 30% 62%, #F7F0F2 0%, #F5DDE7 58%, #EFCADD 100%)">
      {/* ==================== FULL-SCREEN ORGANIC METABALL CANVAS ==================== */}
      <motion.svg
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35 }}
      >
        <OrganicSvgDefs prefix="hhc-g5">
          {/* Широкая органическая маска сценических шпилек (верхний правый фланг) */}
          <clipPath id="hhc-g5-heels">
            <path d="M 276 82 C 352 54, 444 74, 464 148 C 482 214, 426 286, 344 282 C 266 278, 224 232, 232 162 C 238 118, 250 92, 276 82 Z" />
          </clipPath>
        </OrganicSvgDefs>

        {/* LAYER 1: Верхний полный розовый поток, стекающий каплями вниз */}
        <motion.g
          animate={isMorphingOut ? { scale: 1.24, y: 20 } : { scale: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          style={{ transformOrigin: '215px 180px' }}
        >
          <path
            transform="translate(0, 10)"
            d="M -70 -60
               L 510 -60
               L 510 302
               C 442 344, 376 332, 326 286
               C 278 242, 228 244, 174 288
               C 122 330, 52 356, 8 310
               C -26 274, -46 274, -70 302 Z"
            fill="#8C0D4A"
            opacity="0.18"
          />
          <path
            d="M -70 -60
               L 510 -60
               L 510 302
               C 442 344, 376 332, 326 286
               C 278 242, 228 244, 174 288
               C 122 330, 52 356, 8 310
               C -26 274, -46 274, -70 302 Z"
            fill="url(#hhc-g5-hot-pink-3d)"
          />
          <circle cx="94" cy="318" r="42" fill="#F72585" />
          <circle cx="388" cy="316" r="48" fill="#F72585" />

          {/* Глянцевые блики */}
          <path
            d="M 24 276 C 72 308, 128 294, 168 264"
            fill="none"
            stroke="rgba(247,240,242,0.44)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <ellipse
            cx="154"
            cy="96"
            rx="72"
            ry="24"
            fill="url(#hhc-g5-pink-sheen)"
            transform="rotate(-12 154 96)"
          />
        </motion.g>

        {/* LAYER 2: Нижняя диагональная глянцевая чёрная волна */}
        <path
          d="M -70 726
             C 34 686, 134 714, 214 756
             C 304 802, 396 818, 510 778
             L 510 990 L -70 990 Z"
          fill="url(#hhc-g5-black-gloss)"
        />

        {/* LAYER 3: Фото-маска сценических каблуков в верхнем правом углу */}
        <g>
          <path
            d="M 276 82 C 352 54, 444 74, 464 148 C 482 214, 426 286, 344 282 C 266 278, 224 232, 232 162 C 238 118, 250 92, 276 82 Z"
            fill="#080808"
          />
          <g clipPath="url(#hhc-g5-heels)">
            <image
              href="/assets/onboarding/pink_heels_stage.jpg"
              x="224"
              y="62"
              width="250"
              height="232"
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
          <path
            d="M 276 82 C 352 54, 444 74, 464 148 C 482 214, 426 286, 344 282 C 266 278, 224 232, 232 162 C 238 118, 250 92, 276 82 Z"
            fill="none"
            stroke="#F7F0F2"
            strokeWidth="2.5"
            opacity="0.82"
          />
        </g>

        {/* LAYER 4: Хромированные звёзды и глянцевая чёрная капля */}
        <ChromeY2KStar prefix="hhc-g5" x={236} y={248} scale={0.86} baseRotate={12} />
        <ChromeY2KStar prefix="hhc-g5" x={374} y={770} scale={0.68} baseRotate={-14} />
        <GlossyBlackDrop prefix="hhc-g5" x={38} y={726} scale={0.65} rotate={-16} />
      </motion.svg>

      {/* ==================== TOP BAR ==================== */}
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        logoTone="dark"
        counterTone="light"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      {/* ==================== MAIN CONTENT ==================== */}
      <div className="relative z-20 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-3 pb-2">
        <motion.div
          className="max-w-[235px]"
          initial={{ opacity: 0, y: 10 }}
          animate={isMorphingOut ? { opacity: 0, y: -12 } : { opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          <p className="font-mono text-[10.5px] font-extrabold tracking-[0.12em] text-[#080808] uppercase">
            12 НЕДЕЛЬ · УР. {activeLevel} ({DANCER_LEVELS[activeLevel].label})
          </p>
          <h1 className="font-display mt-1 text-[38px] leading-[0.86] tracking-[-0.015em] uppercase text-[#F7F0F2] [text-shadow:0_2px_10px_rgba(8,8,8,0.28)] sm:text-[42px]">
            ТВОЯ ЦЕЛЬ
            <br />
            НА 12 НЕДЕЛЬ
          </h1>
        </motion.div>

        {/* Скульптурный редактор главной цели */}
        <div
          style={{ borderRadius: '30px 18px 32px 20px' }}
          className="mt-5 border-2 border-[#080808] bg-[#F7F0F2]/98 p-4 text-[#080808] shadow-[0_14px_32px_rgba(8,8,8,0.16)]"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="font-display text-[20px] uppercase text-[#080808]">
              ГЛАВНЫЙ РЕЗУЛЬТАТ ЦИКЛА
            </span>
            <span className="font-mono text-[11px] font-extrabold text-[#F72585]">12W</span>
          </div>

          <textarea
            rows={3}
            value={goal12Weeks}
            onChange={(e) => onChangeGoal(e.target.value)}
            placeholder="Напиши свою главную цель на 12 недель..."
            className="mt-2.5 w-full rounded-[20px] border-2 border-[#080808]/14 bg-white p-3 text-xs font-bold leading-relaxed text-[#080808] placeholder:text-[#080808]/40 focus:border-[#F72585] focus:outline-none"
          />

          <p className="mt-3 text-[11px] font-extrabold tracking-wide text-[#080808]/60 uppercase">
            Или выбери готовый ориентир:
          </p>

          <div className="mt-2 space-y-2">
            {GOAL_12_WEEKS_TEMPLATES.map((tpl, idx) => {
              const active = goal12Weeks === tpl;
              return (
                <motion.button
                  key={tpl}
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    hapticSelection();
                    onChangeGoal(tpl);
                  }}
                  style={{ borderRadius: TEMPLATE_RADII[idx % TEMPLATE_RADII.length] }}
                  className={`flex min-h-[44px] w-full items-center justify-between gap-2.5 border-2 px-3.5 py-2 text-left text-[11.5px] font-extrabold transition-colors ${
                    active
                      ? 'border-[#F7F0F2] bg-[#F72585] text-[#F7F0F2] shadow-[0_6px_18px_rgba(247,37,133,0.38)]'
                      : 'border-[#080808]/10 bg-[#F5DDE7]/55 text-[#080808] hover:border-[#080808]/35'
                  }`}
                >
                  <span className="leading-snug">{tpl}</span>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                      active
                        ? 'bg-[#F7F0F2] text-[#F72585]'
                        : 'border border-[#080808]/25 bg-white/70'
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

      {/* ==================== BOTTOM CTA ==================== */}
      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          onClick={handleProceed}
          whileTap={{ scale: 0.98 }}
          className="font-display flex min-h-[56px] w-full items-center justify-center rounded-full bg-[#F72585] px-6 text-[22px] tracking-[0.02em] uppercase text-[#080808] shadow-[0_10px_28px_rgba(247,37,133,0.46)] hover:opacity-95"
        >
          ДАЛЕЕ
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
