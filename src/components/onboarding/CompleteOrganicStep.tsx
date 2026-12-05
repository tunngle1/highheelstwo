import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, Loader2 } from 'lucide-react';
import { SKILLS } from '../../data/lessons';
import { DifficultyLevel, SkillId } from '../../types/club';
import { DANCER_LEVELS, type LevelEvaluationResult } from '../../engine/levelEngine';
import {
  ChromeY2KStar,
  GlossyBlackDrop,
  OrganicScreenShell,
  OrganicStepHeader,
  OrganicSvgDefs,
} from './OrganicDesignKit';

interface CompleteOrganicStepProps {
  evaluation: LevelEvaluationResult;
  activeLevel: DifficultyLevel;
  previewPriorities: SkillId[];
  videoDeferred: boolean;
  savingAssessment: boolean;
  stepIndexLabel: string;
  canCancel?: boolean;
  onFinish: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

/**
 * ШАГ 7: «ТЫ В КЛУБЕ!» — ФИНАЛЬНЫЙ ЭКРАН (7/7)
 * Композиция: обложка fashion-кампании — светлый молочно-розовый фон, пересечённый
 * грандиозной диагональной лентой из переплетённых Hot Pink и Deep Black metaball-форм,
 * крупный центральный органический фото-портал танцовщицы, двойные хромированные звёзды
 * и встроенный манифест готового 12-недельного маршрута.
 */
export const CompleteOrganicStep: React.FC<CompleteOrganicStepProps> = ({
  evaluation,
  activeLevel,
  previewPriorities,
  videoDeferred,
  savingAssessment,
  stepIndexLabel,
  canCancel,
  onFinish,
  onBack,
  onCancel,
}) => {
  const topPriorityLabels = previewPriorities
    .slice(0, 3)
    .map((id) => SKILLS.find((s) => s.id === id)?.shortName)
    .filter(Boolean)
    .join(' → ');

  return (
    <OrganicScreenShell backgroundStyle="radial-gradient(circle at 50% 24%, #F7F0F2 0%, #F5DDE7 58%, #EAC2D7 100%)">
      {/* ==================== FULL-SCREEN ORGANIC METABALL FINALE CANVAS ==================== */}
      <motion.svg
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35 }}
      >
        <OrganicSvgDefs prefix="hhc-f7">
          {/* Центральная гигантская органическая couture-маска танцовщицы */}
          <clipPath id="hhc-f7-cover-dancer">
            <path d="M 192 214 C 288 194, 384 248, 392 356 C 400 456, 326 534, 214 530 C 106 526, 38 456, 48 354 C 56 268, 114 230, 192 214 Z" />
          </clipPath>
        </OrganicSvgDefs>

        {/* LAYER 1: Сквозная диагональная розовая лента через весь экран */}
        <g>
          <path
            transform="translate(0, 10)"
            d="M -70 258
               C 24 196, 126 168, 224 148
               C 314 130, 386 64, 434 -50
               L 510 -50
               L 510 388
               C 444 452, 378 518, 286 558
               C 188 602, 74 568, -70 508 Z"
            fill="#8C0D4A"
            opacity="0.18"
          />
          <path
            d="M -70 258
               C 24 196, 126 168, 224 148
               C 314 130, 386 64, 434 -50
               L 510 -50
               L 510 388
               C 444 452, 378 518, 286 558
               C 188 602, 74 568, -70 508 Z"
            fill="url(#hhc-f7-hot-pink-3d)"
          />
          <circle cx="356" cy="192" r="54" fill="#F72585" />
          <circle cx="78" cy="506" r="58" fill="#F72585" />
          <path
            d="M 28 242 C 118 194, 208 176, 286 154"
            fill="none"
            stroke="rgba(247,240,242,0.48)"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
        </g>

        {/* LAYER 2: Верхний правый чёрный угол (под 7/7) + нижняя монументальная чёрная сцена */}
        <path
          d="M 294 -50
             C 276 14, 294 74, 340 94
             C 386 114, 444 92, 510 112
             L 510 -50 Z"
          fill="url(#hhc-f7-black-gloss)"
        />
        <path
          d="M -70 564
             C 48 532, 168 560, 274 584
             C 364 604, 444 590, 510 554
             L 510 990 L -70 990 Z"
          fill="url(#hhc-f7-black-gloss)"
        />

        {/* LAYER 3: Главная фотография финала в органической маске со светящейся окантовкой */}
        <motion.g
          initial={{ scale: 0.92, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{
            opacity: { duration: 0.4 },
            scale: { type: 'spring', stiffness: 220, damping: 20 },
          }}
          style={{ transformOrigin: '218px 372px' }}
        >
          {/* Тёмная подложка под фото */}
          <path
            d="M 192 214 C 288 194, 384 248, 392 356 C 400 456, 326 534, 214 530 C 106 526, 38 456, 48 354 C 56 268, 114 230, 192 214 Z"
            fill="#080808"
          />
          <g clipPath="url(#hhc-f7-cover-dancer)">
            <image
              href="/assets/onboarding/polaroid_dancer.jpg"
              x="40"
              y="198"
              width="358"
              height="344"
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
          <path
            d="M 192 214 C 288 194, 384 248, 392 356 C 400 456, 326 534, 214 530 C 106 526, 38 456, 48 354 C 56 268, 114 230, 192 214 Z"
            fill="none"
            stroke="#F72585"
            strokeWidth="10"
            strokeOpacity="0.32"
          />
          <path
            d="M 192 214 C 288 194, 384 248, 392 356 C 400 456, 326 534, 214 530 C 106 526, 38 456, 48 354 C 56 268, 114 230, 192 214 Z"
            fill="none"
            stroke="#F7F0F2"
            strokeWidth="4"
          />
        </motion.g>

        {/* LAYER 4: Двойные 3D-хромированные звёзды и чёрная глянцевая капля */}
        <ChromeY2KStar prefix="hhc-f7" x={356} y={240} scale={1.12} baseRotate={-10} />
        <ChromeY2KStar prefix="hhc-f7" x={66} y={482} scale={0.78} baseRotate={16} />
        <GlossyBlackDrop prefix="hhc-f7" x={392} y={486} scale={0.65} rotate={-14} />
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

      {/* ==================== EDITORIAL FINALE HEADER ==================== */}
      <div className="relative z-20 px-5 pt-2">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.42 }}
          className="max-w-[290px]"
        >
          <h1 className="font-display text-[46px] leading-[0.85] tracking-[-0.02em] uppercase text-[#080808] sm:text-[52px]">
            ТЫ В КЛУБЕ!
          </h1>
          <p className="mt-1.5 text-[13.5px] font-extrabold leading-snug text-[#080808]/90">
            Твой предварительный маршрут на 12 недель готов (6 уроков/мес).
          </p>
        </motion.div>
      </div>

      {/* Свободное пространство, полностью открывающее центральную фото-скульптуру */}
      <div className="pointer-events-none flex-1" />

      {/* ==================== EMBEDDED ROUTE SUMMARY ON BLACK WAVE ==================== */}
      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          style={{ borderRadius: '30px 18px 30px 18px' }}
          className="mb-4 border border-[#F7F0F2]/18 bg-[#080808]/94 p-4 text-[#F7F0F2] shadow-[0_12px_30px_rgba(8,8,8,0.5)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F72585] text-[#F7F0F2]">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              <span className="font-display text-[19px] leading-none uppercase text-[#F7F0F2]">
                УР. {activeLevel} — {DANCER_LEVELS[activeLevel].name}
              </span>
            </div>
            <span className="font-mono text-sm font-extrabold text-[#F72585] tabular-nums">
              {evaluation.average_skill_score.toFixed(2)}/10
            </span>
          </div>

          {activeLevel !== evaluation.calculated_level && (
            <p className="mt-1.5 text-[11px] font-semibold text-[#F5DDE7]/75">
              Изменено вручную (авторасчёт: Ур. {evaluation.calculated_level} —{' '}
              {DANCER_LEVELS[evaluation.calculated_level].label})
            </p>
          )}

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#F7F0F2]/12 pt-2.5 text-[11.5px]">
            <span className="font-extrabold text-[#F72585]">Приоритеты: {topPriorityLabels}</span>
          </div>

          <p className="mt-1.5 text-[11px] font-medium text-[#F5DDE7]/75">
            {videoDeferred
              ? 'Базовые уроки уже открыты! Стартовое видео для диагностики можно загрузить позже в разделе «Маршрут».'
              : 'Стартовое видео передано куратору на диагностику. Пока ждёшь разбор, уже открыты базовые уроки.'}
          </p>
        </motion.div>

        <motion.button
          type="button"
          disabled={savingAssessment}
          onClick={onFinish}
          whileTap={{ scale: 0.98 }}
          className="font-display flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#F72585] px-6 text-[21px] tracking-[0.02em] uppercase text-[#080808] shadow-[0_10px_30px_rgba(247,37,133,0.5)] hover:opacity-95 disabled:opacity-60"
        >
          {savingAssessment ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>СОХРАНЯЕМ ПРОФИЛЬ...</span>
            </>
          ) : (
            <>
              <span>ПЕРЕЙТИ К ПРОГРАММЕ</span>
              <ArrowRight className="h-5 w-5" strokeWidth={2.6} />
            </>
          )}
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
