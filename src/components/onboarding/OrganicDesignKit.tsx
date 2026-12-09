import React from 'react';
import { ArrowLeft, X } from 'lucide-react';

/**
 * Единая чистая Superstar Backstage палитра HIGH HEELS CLUB
 */
export const ORGANIC_PALETTE = {
  hotPink: '#E91E78',
  deepBlack: '#111111',
  offWhite: '#FAF8F6',
  softPink: '#FCD6E7',
  border: '#EAE3E6',
  muted: '#6F686C',
} as const;

interface OrganicStepHeaderProps {
  stepIndexLabel?: string;
  stepNumber?: number; // 1..7
  totalSteps?: number; // 7
  logoTone: 'dark' | 'light';
  counterTone: 'dark' | 'light';
  showBack?: boolean;
  canCancel?: boolean;
  progressPercent?: number;
  onBack?: () => void;
  onCancel?: () => void;
}

/**
 * Верхний бар онбординга:
 * - Сегментированный 7-шаговый прогресс-бар в стиле макетов
 * - В обычном режиме / на ПК: кнопка назад + заголовок шага, счётчик X из 7 + закрытие
 * - В полноэкранном режиме Telegram: компактная пилюля строго по центру между кнопками Telegram
 */
export const OrganicStepHeader: React.FC<OrganicStepHeaderProps> = ({
  stepIndexLabel,
  stepNumber,
  totalSteps = 8,
  logoTone,
  counterTone,
  showBack = true,
  canCancel = false,
  progressPercent,
  onBack,
  onCancel,
}) => {
  const isLightLogo = logoTone === 'light';
  const isLightCounter = counterTone === 'light';

  const parsedStep =
    stepNumber ??
    (stepIndexLabel && stepIndexLabel.includes('/')
      ? Number(stepIndexLabel.split('/')[0]) || 0
      : 0);

  return (
    <div className="pointer-events-none relative z-20 px-5 pt-safe sm:pt-5">
      {/* Обычный режим / десктоп */}
      <div className="tg-non-fullscreen-only flex items-center justify-between gap-2">
        <div className="pointer-events-auto flex items-center gap-2.5 min-w-0">
          {showBack && onBack && (
            <button
              type="button"
              onClick={onBack}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors ${
                isLightLogo
                  ? 'bg-white/15 text-white hover:bg-white/25'
                  : 'bg-[#111111]/8 text-[#111111] hover:bg-[#111111]/15'
              }`}
              aria-label="Вернуться назад"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <span
            className={`font-display truncate text-[17px] leading-none uppercase sm:text-[19px] ${
              isLightLogo ? 'text-white' : 'text-[#111111]'
            }`}
          >
            HIGH HEELS CLUB
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {stepIndexLabel && (
            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                isLightCounter ? 'text-[#FCD6E7]' : 'text-[#6F686C]'
              }`}
            >
              {parsedStep > 0 ? `${parsedStep} из ${totalSteps}` : stepIndexLabel}
            </span>
          )}
          {canCancel && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                isLightCounter
                  ? 'bg-white/15 text-white hover:bg-white/25'
                  : 'bg-[#111111]/8 text-[#111111] hover:bg-[#111111]/15'
              }`}
              aria-label="Закрыть онбординг"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Полноэкранный режим Telegram: логотип и счётчик по центру между кнопками TG */}
      <div className="tg-fullscreen-only flex h-[38px] items-center justify-center px-[104px]">
        <div
          className={`pointer-events-auto inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 ${
            isLightLogo
              ? 'bg-white/15 text-white'
              : 'border border-[#EAE3E6] bg-white/95 text-[#111111]'
          }`}
        >
          <span className="font-display text-[13px] leading-none uppercase whitespace-nowrap">
            HIGH HEELS CLUB
          </span>
          {stepIndexLabel && (
            <span className="font-mono text-[11px] font-extrabold text-[#E91E78] tabular-nums">
              {stepIndexLabel}
            </span>
          )}
        </div>
      </div>

      {/* Сегментированный розовый прогресс-бар */}
      {(parsedStep > 0 || typeof progressPercent === 'number') && (
        <div
          className="mt-3 grid gap-1.5"
          style={{ gridTemplateColumns: `repeat(${totalSteps}, minmax(0, 1fr))` }}
        >
          {Array.from({ length: totalSteps }, (_, idx) => {
            const active =
              parsedStep > 0
                ? idx < parsedStep
                : idx < Math.round(((progressPercent ?? 0) / 100) * totalSteps);
            return (
              <span
                key={idx}
                className={`h-1.5 rounded-full transition-colors ${
                  active ? 'bg-[#E91E78]' : 'bg-[#EAE3E6]'
                }`}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

interface OrganicScreenShellProps {
  tone?: 'light' | 'dark';
  backgroundStyle?: string;
  children: React.ReactNode;
}

/**
 * Чистая светлая (#FAF8F6) или нуарная (#111111) оболочка для всех шагов онбординга
 */
export const OrganicScreenShell: React.FC<OrganicScreenShellProps> = ({
  tone = 'light',
  backgroundStyle,
  children,
}) => {
  const isDark = tone === 'dark';
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#111111] sm:bg-[#EAE3E6] sm:p-5">
      <div
        className={`relative flex h-[100dvh] min-h-0 w-full max-w-[440px] flex-col overflow-hidden select-none sm:h-[860px] sm:min-h-[820px] sm:rounded-[32px] sm:shadow-club-floating ${
          isDark
            ? 'bg-[#111111] text-white sm:border sm:border-white/10'
            : 'bg-[#FAF8F6] text-[#111111] sm:border sm:border-[#EAE3E6]'
        }`}
        style={backgroundStyle ? { background: backgroundStyle } : undefined}
      >
        {children}
      </div>
    </div>
  );
};
