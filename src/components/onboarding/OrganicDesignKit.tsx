import React from 'react';
import { ArrowLeft, X } from 'lucide-react';

/**
 * Единая пятицветная fashion-editorial палитра HIGH HEELS CLUB
 */
export const ORGANIC_PALETTE = {
  hotPink: '#D62868',
  deepBlack: '#100F11',
  offWhite: '#F7F5F4',
  softPink: '#F2B6CC',
  chromeBright: '#FFFFFF',
  chromeMid: '#D7D5DC',
  chromeDark: '#2F2C33',
} as const;

interface OrganicSvgDefsProps {
  prefix: string;
  children?: React.ReactNode;
}

/**
 * Общие градиенты для глянцевых/хромированных поверхностей без тяжёлых SVG-фильтров.
 * Уникальный prefix исключает коллизии ID при переходах между экранами.
 */
export const OrganicSvgDefs: React.FC<OrganicSvgDefsProps> = ({ prefix, children }) => (
  <defs>
    {/* 3D Berry-Rose градиент */}
    <radialGradient id={`${prefix}-hot-pink-3d`} cx="36%" cy="24%" r="76%">
      <stop offset="0%" stopColor="#EC4E89" />
      <stop offset="46%" stopColor="#D62868" />
      <stop offset="88%" stopColor="#AD1C51" />
      <stop offset="100%" stopColor="#85123C" />
    </radialGradient>

    {/* Глянцевый блик поверх розового жидкого слоя */}
    <radialGradient id={`${prefix}-pink-sheen`} cx="50%" cy="50%" r="50%">
      <stop offset="0%" stopColor="#F7F5F4" stopOpacity="0.58" />
      <stop offset="60%" stopColor="#F2B6CC" stopOpacity="0.18" />
      <stop offset="100%" stopColor="#D62868" stopOpacity="0" />
    </radialGradient>

    {/* Глянцевый Ink Black */}
    <linearGradient id={`${prefix}-black-gloss`} x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stopColor="#1D1B1F" />
      <stop offset="44%" stopColor="#100F11" />
      <stop offset="100%" stopColor="#070608" />
    </linearGradient>

    {/* Светлый молочно-розовый градиент */}
    <radialGradient id={`${prefix}-soft-milk`} cx="30%" cy="25%" r="80%">
      <stop offset="0%" stopColor="#F7F5F4" />
      <stop offset="65%" stopColor="#F2B6CC" />
      <stop offset="100%" stopColor="#E8A1BC" />
    </radialGradient>

    {/* 3D Хром / Серебро */}
    <linearGradient id={`${prefix}-chrome`} x1="15%" y1="0%" x2="85%" y2="100%">
      <stop offset="0%" stopColor="#FFFFFF" />
      <stop offset="28%" stopColor="#D7D5DC" />
      <stop offset="50%" stopColor="#2F2C33" />
      <stop offset="74%" stopColor="#F7F0F2" />
      <stop offset="100%" stopColor="#7E7A85" />
    </linearGradient>

    {children}
  </defs>
);

interface ChromeY2KStarProps {
  prefix: string;
  x: number;
  y: number;
  scale?: number;
  baseRotate?: number;
}

/**
 * Фирменная 3D-хромированная Y2K-звезда с живым металлическим бликом
 */
export const ChromeY2KStar: React.FC<ChromeY2KStarProps> = ({
  prefix,
  x,
  y,
  scale = 1,
  baseRotate = -6,
}) => (
  <g transform={`translate(${x}, ${y}) scale(${scale})`}>
    <g transform={`rotate(${baseRotate})`}>
      <g
        className="hhc-star-pulse"
        style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
      >
        <path
          transform="translate(0, 5)"
          d="M 0 -42 C 4 -14, 12 -6, 40 -2 C 12 4, 4 12, 0 42 C -4 12, -12 4, -40 -2 C -12 -6, -4 -14, 0 -42 Z"
          fill="#080808"
          opacity="0.32"
        />
        <path
          d="M 0 -42 C 4 -14, 12 -6, 40 -2 C 12 4, 4 12, 0 42 C -4 12, -12 4, -40 -2 C -12 -6, -4 -14, 0 -42 Z"
          fill={`url(#${prefix}-chrome)`}
        />
        <path
          d="M -20 -20 C -5 -5, 5 5, 20 20 M 20 -20 C 5 -5, -5 5, -20 20"
          stroke="rgba(255,255,255,0.78)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <circle cx="-3" cy="-4" r="3.6" fill="#FFFFFF" opacity="0.92" />
      </g>
    </g>
  </g>
);

interface GlossyBlackDropProps {
  prefix: string;
  x: number;
  y: number;
  scale?: number;
  rotate?: number;
}

/**
 * Скульптурная глянцевая чёрная капля (как на первом экране внутри розового слоя)
 */
export const GlossyBlackDrop: React.FC<GlossyBlackDropProps> = ({
  prefix,
  x,
  y,
  scale = 1,
  rotate = 0,
}) => (
  <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
    <g
      className="hhc-drop-float"
      style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
    >
      <path
        transform="translate(0, 5)"
        d="M -14 -28 C 2 -40, 20 -28, 28 -6 C 36 16, 28 34, 8 28 C -12 22, -34 4, -26 -16 C -23 -23, -19 -25, -14 -28 Z"
        fill="#080808"
        opacity="0.28"
      />
      <path
        d="M -14 -28 C 2 -40, 20 -28, 28 -6 C 36 16, 28 34, 8 28 C -12 22, -34 4, -26 -16 C -23 -23, -19 -25, -14 -28 Z"
        fill={`url(#${prefix}-black-gloss)`}
      />
      <path
        d="M -12 -20 C -2 -26, 8 -18, 13 -6"
        fill="none"
        stroke="rgba(247,240,242,0.48)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
    </g>
  </g>
);

interface OrganicStepHeaderProps {
  stepIndexLabel?: string;
  logoTone: 'dark' | 'light';
  counterTone: 'dark' | 'light';
  showBack?: boolean;
  canCancel?: boolean;
  onBack?: () => void;
  onCancel?: () => void;
}

/**
 * Верхний бар, единый для всех экранов онбординга:
 * стэк-логотип HIGH / HEELS / CLUB + кнопка назад + счётчик шага X/7
 */
export const OrganicStepHeader: React.FC<OrganicStepHeaderProps> = ({
  stepIndexLabel,
  logoTone,
  counterTone,
  showBack = true,
  canCancel = false,
  onBack,
  onCancel,
}) => {
  const isLightLogo = logoTone === 'light';
  const isLightCounter = counterTone === 'light';

  return (
    <div className="pointer-events-none relative z-20 px-5 pt-safe sm:pt-5">
      {/* Обычный режим / десктоп: слева Назад + логотип, справа счётчик */}
      <div className="tg-non-fullscreen-only flex items-start justify-between">
        <div className="pointer-events-auto flex items-start gap-2.5">
          {showBack && onBack && (
            <button
              type="button"
              onClick={onBack}
              className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                isLightLogo
                  ? 'bg-[#F7F0F2]/20 text-[#F7F0F2] hover:bg-[#F7F0F2]/28'
                  : 'bg-[#080808]/12 text-[#080808] hover:bg-[#080808]/18'
              }`}
              aria-label="Вернуться назад"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          )}
          <div
            className={`font-display text-[19px] leading-[0.86] tracking-[-0.02em] uppercase sm:text-[21px] ${
              isLightLogo ? 'text-[#F7F0F2]' : 'text-[#080808]'
            }`}
          >
            HIGH
            <br />
            HEELS
            <br />
            CLUB
          </div>
        </div>

        <div className="pointer-events-auto flex items-center gap-2 pt-1">
          {stepIndexLabel && (
            <span
              className={`font-mono text-[15px] font-extrabold tabular-nums ${
                isLightCounter ? 'text-[#F7F0F2]' : 'text-[#080808]'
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
                  ? 'bg-[#F7F0F2]/16 text-[#F7F0F2] hover:bg-[#F7F0F2]/26'
                  : 'bg-[#080808]/10 text-[#080808] hover:bg-[#080808]/18'
              }`}
              aria-label="Закрыть онбординг"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Полноэкранный режим Telegram: логотип и счётчик по центру между системными кнопками TG */}
      <div className="tg-fullscreen-only flex h-[38px] items-center justify-center px-[104px]">
        <div
          className={`pointer-events-auto inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 ${
            isLightLogo
              ? 'bg-[#080808]/55 text-[#F7F0F2]'
              : 'bg-[#F7F0F2]/85 text-[#080808]'
          }`}
        >
          <span className="font-display text-[13px] leading-none tracking-[0.02em] uppercase whitespace-nowrap">
            HIGH HEELS CLUB
          </span>
          {stepIndexLabel && (
            <span className="font-mono text-[12px] font-extrabold text-[#F72585] tabular-nums">
              {stepIndexLabel}
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

interface OrganicScreenShellProps {
  backgroundStyle: string;
  children: React.ReactNode;
}

/**
 * Единая полноэкранная оболочка для всех шагов онбординга (mobile 100dvh + desktop Mini App frame)
 */
export const OrganicScreenShell: React.FC<OrganicScreenShellProps> = ({
  backgroundStyle,
  children,
}) => (
  <div className="flex min-h-[100dvh] items-center justify-center bg-[#080808] sm:bg-[#E8E0DC] sm:p-5">
    <div
      className="relative flex h-[100dvh] min-h-0 w-full max-w-[440px] flex-col overflow-hidden select-none sm:h-[860px] sm:min-h-[820px] sm:rounded-[36px] sm:shadow-club-floating"
      style={{ background: backgroundStyle }}
    >
      {children}
    </div>
  </div>
);
