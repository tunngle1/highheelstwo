import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight } from 'lucide-react';
import { DIRECTION_PORTRAITS, SKILL_MAP } from '../../data/lessons';
import { DirectionId, PersonalRoute } from '../../types/club';
import { PrintStar, StickerPill } from '../EditorialAccents';
import { SkillEmblem } from '../SkillEmblem';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface RouteResultStepProps {
  memberName?: string;
  directionId: DirectionId;
  secondaryDirectionTitle?: string;
  primaryGoalLabel: string;
  previewRoute: PersonalRoute;
  stepIndexLabel: string;
  canCancel?: boolean;
  onFixPointA: () => void;
  onDeferToClub?: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

/**
 * ЭКРАН 8 (8/9): Результат анкеты до просмотра Точки А куратором.
 * Показывает выбранное направление, персональный портрет, цель и 2 возможные точки роста.
 * Подробный план уроков на месяц и переход к урокам до просмотра Точки А скрыты.
 */
export const RouteResultStep: React.FC<RouteResultStepProps> = ({
  directionId,
  primaryGoalLabel,
  previewRoute,
  stepIndexLabel,
  canCancel,
  onFixPointA,
  onBack,
  onCancel,
}) => {
  const portrait = DIRECTION_PORTRAITS[directionId] ?? DIRECTION_PORTRAITS.artist;
  const growthSkills = previewRoute.prioritySkills.slice(0, 2);

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={9}
        totalSteps={10}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-y-contain px-5 pt-3 pb-4">
        {/* Заголовок */}
        <div className="hhc-tape relative shrink-0 -rotate-[0.6deg] p-4 sm:p-5">
          <PrintStar
            variant="chrome-orbit"
            className="pointer-events-none absolute top-1.5 right-2 h-14 w-14 rotate-[12deg] drop-shadow-[0_4px_10px_rgba(17,17,17,0.16)]"
          />
          <div className="pr-14">
            <h1 className="font-display text-[30px] leading-[0.94] uppercase text-[#111111] sm:text-[34px]">
              Твой маршрут почти готов
            </h1>
            <p className="mt-1.5 text-xs font-semibold leading-snug text-[#111111]/85">
              Ты рассказала нам о себе - и вот что мы узнали о тебе и твоём пути в танце ✨
            </p>
          </div>
        </div>

        {/* Персональный портрет */}
        <div className="hhc-card shrink-0 space-y-2 p-4 shadow-club-card">
          <div className="flex flex-wrap items-center gap-2">
            <StickerPill variant="pink" size="xs">
              Твой портрет
            </StickerPill>
          </div>
          <h2 className="font-display text-[26px] leading-[0.95] uppercase text-[#111111]">
            {portrait.title}
          </h2>
          <p className="text-[13px] font-extrabold leading-snug text-[#E91E78]">
            {portrait.subtitle}
          </p>
          <div className="space-y-2 pt-0.5">
            {portrait.paragraphs.map((paragraph, index) => (
              <p
                key={index}
                className="text-xs leading-relaxed text-[#3E393C] sm:text-[13px]"
              >
                {paragraph}
              </p>
            ))}
          </div>
        </div>

        {/* Выбранная цель */}
        <div className="hhc-card shrink-0 p-4 shadow-club-card">
          <span className="text-[10.5px] font-bold tracking-wide text-[#E91E78] uppercase">
            Твоя цель
          </span>
          <p className="mt-1 text-[13.5px] font-extrabold leading-snug text-[#111111]">
            {primaryGoalLabel}
          </p>
        </div>

        {/* Два навыка: «Твои возможные точки роста» */}
        <div className="hhc-card shrink-0 space-y-3 p-4 shadow-club-card">
          <h2 className="font-display text-[22px] leading-none uppercase text-[#111111]">
            Твои возможные точки роста
          </h2>

          <div className="grid grid-cols-2 gap-2.5">
            {growthSkills.map((skillId) => {
              const meta = SKILL_MAP[skillId];
              return (
                <div
                  key={skillId}
                  className="flex flex-col items-center gap-2 rounded-[16px] border border-[#EAE3E6] bg-[#FAF8F6] px-3 py-3 text-center"
                >
                  <SkillEmblem skillId={skillId} className="h-11 w-11" />
                  <p className="text-xs font-extrabold leading-tight text-[#111111]">
                    {meta.name}
                  </p>
                </div>
              );
            })}
          </div>

          <p className="text-xs leading-relaxed text-[#6F686C]">
            Мы определили их по твоим ответам. После просмотра точки А куратор поможет выбрать, на
            чём сосредоточиться в первую очередь.
          </p>
        </div>

        {/* Подводка к Точке А */}
        <p className="px-1 text-xs font-medium leading-relaxed text-[#3E393C]">
          Теперь покажи нам свой танец: загрузи два видео точки А. Куратор посмотрит их вместе с
          твоими ответами и поможет определить твой маршрут 💗
        </p>
      </div>

      <div className="relative z-20 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          onClick={onFixPointA}
          whileTap={{ scale: 0.98 }}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78]"
        >
          <span>Перейти к точке А</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
      </div>
    </OrganicScreenShell>
  );
};
