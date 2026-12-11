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

export type PrintStarVariant =
  | 'zebra-pink'
  | 'zebra-pink-center'
  | 'zebra-starburst'
  | 'leopard-pink'
  | 'leopard-starburst-pink'
  | 'leopard-starburst-center'
  | 'bw-leopard-pink'
  | 'cheetah-pink'
  | 'steel'
  | 'steel-six'
  | 'steel-burst';

interface PrintStarProps {
  variant?: PrintStarVariant;
  className?: string;
}

const PRINT_STAR_IMAGE_MAP: Record<PrintStarVariant, string> = {
  'zebra-pink': '/assets/stars/zebra-pink-outline.png',
  'zebra-pink-center': '/assets/stars/zebra-pink-center.png',
  'zebra-starburst': '/assets/stars/zebra-starburst.png',
  'leopard-pink': '/assets/stars/leopard-pink-outline.png',
  'leopard-starburst-pink': '/assets/stars/leopard-starburst-pink.png',
  'leopard-starburst-center': '/assets/stars/leopard-starburst-center.png',
  'bw-leopard-pink': '/assets/stars/bw-leopard-pink-outline.png',
  'cheetah-pink': '/assets/stars/bw-leopard-pink-outline.png',
  steel: '/assets/stars/steel-six.png',
  'steel-six': '/assets/stars/steel-six.png',
  'steel-burst': '/assets/stars/steel-burst.png',
};

/**
 * Фирменные звёзды клуба: прозрачные PNG из референсов (зебра / леопард / сталь)
 */
export const PrintStar: React.FC<PrintStarProps> = ({
  variant = 'zebra-pink',
  className = 'h-12 w-12',
}) => {
  const src = PRINT_STAR_IMAGE_MAP[variant] ?? PRINT_STAR_IMAGE_MAP['zebra-pink'];
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`object-contain select-none ${className}`}
    />
  );
};

/**
 * Деликатный студийный световой блик («светяшка») для тёмных баннеров
 */
export const LightGlintFlare: React.FC<{ className?: string }> = ({
  className = 'h-20 w-20',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const haloId = `flare-halo-${uid}`;
  const coreId = `flare-core-${uid}`;
  const rayXId = `flare-rx-${uid}`;
  const rayYId = `flare-ry-${uid}`;

  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      aria-hidden="true"
      className={`select-none ${className}`}
    >
      <defs>
        <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.92" />
          <stop offset="22%" stopColor="#FFF5FA" stopOpacity="0.52" />
          <stop offset="52%" stopColor="#FCD6E7" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FCD6E7" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={coreId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={rayXId} x1="0%" y1="50%" x2="100%" y2="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={rayYId} x1="50%" y1="0%" x2="50%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.96" />
          <stop offset="65%" stopColor="#FFFFFF" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Ambient studio halo */}
      <circle cx="60" cy="60" r="54" fill={`url(#${haloId})`} />

      {/* Orthogonal horizontal & vertical optical streaks */}
      <ellipse cx="60" cy="60" rx="52" ry="2.2" fill={`url(#${rayXId})`} />
      <ellipse cx="60" cy="60" rx="2.2" ry="52" fill={`url(#${rayYId})`} />

      {/* Subtle 45-degree specular diagonal rays */}
      <g transform="rotate(45 60 60)" opacity="0.46">
        <ellipse cx="60" cy="60" rx="34" ry="1.4" fill={`url(#${rayXId})`} />
        <ellipse cx="60" cy="60" rx="1.4" ry="34" fill={`url(#${rayYId})`} />
      </g>

      {/* Luminous pure-white optical core */}
      <circle cx="60" cy="60" r="11" fill={`url(#${coreId})`} />
      <circle cx="60" cy="60" r="4.2" fill="#FFFFFF" />
    </svg>
  );
};
