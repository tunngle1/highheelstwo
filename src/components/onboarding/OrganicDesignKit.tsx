import React from 'react';
import { ArrowLeft, X } from 'lucide-react';

/**
 * Единая Pinterest Gen-Z палитра HIGH HEELS CLUB
 */
export const ORGANIC_PALETTE = {
  hotPink: '#D62868',
  deepBlack: '#100F11',
  offWhite: '#F7F5F4',
  softPink: '#F2B6CC',
  border: '#E6E1E3',
  muted: '#6E6A6D',
} as const;

interface OrganicStepHeaderProps {
  stepIndexLabel?: string;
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
 * - В обычном режиме / на ПК: кнопка назад + логотип слева, счётчик X/7 + закрытие справа
 * - В полноэкранном режиме Telegram: компактная пилюля строго по центру между кнопками Telegram
 * - Опциональный тонкий индикатор прогресса под шапкой
 */
export const OrganicStepHeader: React.FC<OrganicStepHeaderProps> = ({
  stepIndexLabel,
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
                  ? 'bg-white/14 text-white hover:bg-white/24'
                  : 'bg-[#100F11]/8 text-[#100F11] hover:bg-[#100F11]/15'
              }`}
              aria-label="Вернуться назад"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <span
            className={`font-display truncate text-[13px] leading-none tracking-[-0.02em] uppercase sm:text-[15px] ${
              isLightLogo ? 'text-white' : 'text-[#100F11]'
            }`}
          >
            HIGH HEELS CLUB
          </span>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 shrink-0">
          {stepIndexLabel && (
            <span
              className={`font-mono text-xs font-bold tabular-nums ${
                isLightCounter ? 'text-[#F2B6CC]' : 'text-[#6E6A6D]'
              }`}
            >
              {stepIndexLabel}
            </span>
          )}
          {canCancel && onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className={`flex h-9 w-9 items-center justify-center rounded-full transition-colors ${
                isLightCounter
                  ? 'bg-white/14 text-white hover:bg-white/24'
                  : 'bg-[#100F11]/8 text-[#100F11] hover:bg-[#100F11]/15'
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
              ? 'bg-white/14 text-white'
              : 'border border-[#E6E1E3] bg-white/95 text-[#100F11]'
          }`}
        >
          <span className="font-display text-[11px] leading-none tracking-[-0.01em] uppercase whitespace-nowrap">
            HIGH HEELS CLUB
          </span>
          {stepIndexLabel && (
            <span className="font-mono text-[11px] font-extrabold text-[#D62868] tabular-nums">
              {stepIndexLabel}
            </span>
          )}
        </div>
      </div>

      {typeof progressPercent === 'number' && (
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-[#100F11]/10">
          <div
            className="h-full rounded-full bg-[#D62868] transition-all duration-300"
            style={{ width: `${Math.max(8, Math.min(100, progressPercent))}%` }}
          />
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
 * Единая чистая оболочка для всех шагов онбординга (mobile 100dvh + desktop Mini App frame)
 */
export const OrganicScreenShell: React.FC<OrganicScreenShellProps> = ({
  tone = 'light',
  backgroundStyle,
  children,
}) => {
  const isDark = tone === 'dark';
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[#100F11] sm:bg-[#EAE5E7] sm:p-5">
      <div
        className={`relative flex h-[100dvh] min-h-0 w-full max-w-[440px] flex-col overflow-hidden select-none sm:h-[860px] sm:min-h-[820px] sm:rounded-[32px] sm:shadow-club-floating ${
          isDark
            ? 'bg-[#100F11] text-white sm:border sm:border-white/10'
            : 'editorial-paper-grid bg-[#F7F5F4] text-[#100F11] sm:border sm:border-[#E6E1E3]'
        }`}
        style={backgroundStyle ? { background: backgroundStyle } : undefined}
      >
        {children}
      </div>
    </div>
  );
};
