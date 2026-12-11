import React from 'react';

interface SparkleProps {
  variant?: 'chrome' | 'pink' | 'dark' | 'white';
  className?: string;
}

/**
 * Четкая 4-конечная звезда-блик (в стиле глянцевого тиснения)
 */
export const SparkleGlint: React.FC<SparkleProps> = ({
  variant = 'pink',
  className = 'h-6 w-6',
}) => {
  const gradId = React.useId();

  const fill =
    variant === 'chrome'
      ? `url(#${gradId})`
      : variant === 'pink'
      ? '#E91E78'
      : variant === 'white'
      ? '#FFFFFF'
      : '#111111';

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {variant === 'chrome' && (
        <defs>
          <linearGradient id={gradId} x1="4" y1="4" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="35%" stopColor="#E4DFE6" />
            <stop offset="68%" stopColor="#A69FA9" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M16 1.5C17.1 10.6 21.4 14.9 30.5 16C21.4 17.1 17.1 21.4 16 30.5C14.9 21.4 10.6 17.1 1.5 16C10.6 14.9 14.9 10.6 16 1.5Z"
        fill={fill}
        stroke={variant === 'chrome' ? 'rgba(255,255,255,0.6)' : 'none'}
        strokeWidth="0.6"
      />
    </svg>
  );
};

/**
 * Сбалансированный глянцевый кластер: одна крупная звезда + 2 точечных блика
 */
export const SparkleCluster: React.FC<Omit<SparkleProps, 'variant'> & { variant?: 'chrome' | 'pink' | 'white' }> = ({
  variant = 'chrome',
  className = 'h-12 w-12',
}) => {
  const gradId = React.useId();

  const mainFill =
    variant === 'chrome'
      ? `url(#${gradId})`
      : variant === 'pink'
      ? '#E91E78'
      : '#FFFFFF';

  const dotFill = variant === 'pink' ? '#E91E78' : '#FFFFFF';

  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {variant === 'chrome' && (
        <defs>
          <linearGradient id={gradId} x1="6" y1="6" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="38%" stopColor="#E6E1E8" />
            <stop offset="72%" stopColor="#9E97A1" />
            <stop offset="100%" stopColor="#FFFFFF" />
          </linearGradient>
        </defs>
      )}
      <path
        d="M21 5C22.4 15.6 27.4 20.6 38 22C27.4 23.4 22.4 28.4 21 39C19.6 28.4 14.6 23.4 4 22C14.6 20.6 19.6 15.6 21 5Z"
        fill={mainFill}
        stroke={variant === 'chrome' ? 'rgba(255,255,255,0.55)' : 'none'}
        strokeWidth="0.7"
      />
      <path
        d="M39 7C39.5 10.2 41.2 11.9 44.5 12.5C41.2 13.1 39.5 14.8 39 18C38.5 14.8 36.8 13.1 33.5 12.5C36.8 11.9 38.5 10.2 39 7Z"
        fill={dotFill}
        fillOpacity="0.9"
      />
      <path
        d="M36.5 33C36.9 35.4 38.1 36.6 40.5 37C38.1 37.4 36.9 38.6 36.5 41C36.1 38.6 34.9 37.4 32.5 37C34.9 36.6 36.1 35.4 36.5 33Z"
        fill={dotFill}
        fillOpacity="0.75"
      />
    </svg>
  );
};

/**
 * Компактный квадратный стикер-логотип клуба: розовый квадрат с чёрной 5-конечной звездой
 */
export const BrandStarSticker: React.FC<{ className?: string }> = ({
  className = '',
}) => (
  <span
    aria-hidden="true"
    className={`inline-flex h-[26px] w-[26px] -rotate-3 items-center justify-center rounded-[8px] border-[1.5px] border-[#111111] bg-[#E91E78] shadow-[1.5px_1.5px_0px_#111111] ${className}`}
  >
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="#111111">
      <path d="M12 2.4l2.92 6.08 6.68.92-4.86 4.66 1.18 6.64L12 17.5l-5.92 3.2 1.18-6.64L2.4 9.4l6.68-.92L12 2.4z" />
    </svg>
  </span>
);

export type StickerVariant = 'lime' | 'pink' | 'hot' | 'lilac' | 'butter' | 'ink';

interface StickerPillProps {
  children: React.ReactNode;
  variant?: StickerVariant;
  tilt?: 'none' | 'left' | 'right';
  size?: 'xs' | 'sm';
  className?: string;
}

const STICKER_VARIANTS: Record<StickerVariant, string> = {
  lime: 'bg-[#C8FF3A] text-[#111111]',
  pink: 'bg-[#FCD6E7] text-[#111111]',
  hot: 'bg-[#E91E78] text-white',
  lilac: 'bg-[#E6D9FF] text-[#111111]',
  butter: 'bg-[#FFE97D] text-[#111111]',
  ink: 'bg-[#111111] text-white',
};

const STICKER_SIZES = {
  xs: 'px-2 py-[3px] text-[9.5px]',
  sm: 'px-2.5 py-[4px] text-[10.5px]',
};

const STICKER_TILTS = {
  none: '',
  left: '-rotate-[2.5deg]',
  right: 'rotate-[2.5deg]',
};

/**
 * Тактильная виниловая наклейка-стикер с чётким чёрным контуром
 */
export const StickerPill: React.FC<StickerPillProps> = ({
  children,
  variant = 'lime',
  tilt = 'none',
  size = 'sm',
  className = '',
}) => (
  <span
    className={`inline-flex items-center gap-1 rounded-full border-[1.5px] border-[#111111] font-extrabold tracking-[0.04em] leading-none uppercase whitespace-nowrap select-none shadow-[1.5px_1.5px_0px_rgba(17,17,17,0.85)] ${STICKER_VARIANTS[variant]} ${STICKER_SIZES[size]} ${STICKER_TILTS[tilt]} ${className}`}
  >
    {children}
  </span>
);

export type PrintStarVariant = 'zebra-pink' | 'leopard-pink' | 'cheetah-pink';

interface PrintStarProps {
  variant?: PrintStarVariant;
  className?: string;
}

/**
 * Фирменная 5-конечная звезда с анималистичным принтом и розовой обводкой (по референсу)
 */
export const PrintStar: React.FC<PrintStarProps> = ({
  variant = 'zebra-pink',
  className = 'h-12 w-12',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const clipId = `pstar-clip-${uid}`;
  const patId = `pstar-pat-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <clipPath id={clipId}>
          <path d="M50 4L61.8 34.2L94.5 36.2L68.8 56.6L77.5 88.6L50 70.4L22.5 88.6L31.2 56.6L5.5 36.2L38.2 34.2L50 4Z" />
        </clipPath>

        {variant === 'zebra-pink' && (
          <pattern id={patId} width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
            <rect width="26" height="26" fill="#FFFFFF" />
            <path d="M-2 3 C6 0, 12 7, 28 3 L28 11 C14 15, 6 8, -2 11 Z" fill="#111111" />
            <path d="M-2 17 C8 14, 16 20, 28 17 L28 24 C15 27, 7 21, -2 24 Z" fill="#111111" />
          </pattern>
        )}

        {variant === 'leopard-pink' && (
          <pattern id={patId} width="32" height="32" patternUnits="userSpaceOnUse">
            <rect width="32" height="32" fill="#D9A878" />
            <circle cx="8" cy="8" r="4.2" fill="#231915" />
            <circle cx="8" cy="8" r="2.1" fill="#A96E3D" />
            <circle cx="23" cy="11" r="4.6" fill="#231915" />
            <circle cx="23" cy="11" r="2.2" fill="#A96E3D" />
            <circle cx="13" cy="24" r="4.4" fill="#231915" />
            <circle cx="13" cy="24" r="2.1" fill="#A96E3D" />
            <circle cx="27" cy="26" r="3.2" fill="#231915" />
          </pattern>
        )}

        {variant === 'cheetah-pink' && (
          <pattern id={patId} width="28" height="28" patternUnits="userSpaceOnUse">
            <rect width="28" height="28" fill="#FDF2F7" />
            <circle cx="7" cy="7" r="2.8" fill="#111111" />
            <circle cx="20" cy="6" r="2.2" fill="#111111" />
            <circle cx="14" cy="16" r="3" fill="#111111" />
            <circle cx="6" cy="23" r="2.2" fill="#111111" />
            <circle cx="23" cy="21" r="2.7" fill="#111111" />
          </pattern>
        )}
      </defs>

      <path
        d="M50 4L61.8 34.2L94.5 36.2L68.8 56.6L77.5 88.6L50 70.4L22.5 88.6L31.2 56.6L5.5 36.2L38.2 34.2L50 4Z"
        fill={`url(#${patId})`}
        clipPath={`url(#${clipId})`}
      />
      <path
        d="M50 4L61.8 34.2L94.5 36.2L68.8 56.6L77.5 88.6L50 70.4L22.5 88.6L31.2 56.6L5.5 36.2L38.2 34.2L50 4Z"
        stroke="#E91E78"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
    </svg>
  );
};
