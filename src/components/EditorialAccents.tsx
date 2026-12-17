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
 * Небольшой органичный асимметричный блик («светяшка») для тёмных баннеров
 */
export const LightGlintFlare: React.FC<{ className?: string }> = ({
  className = 'h-11 w-11',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const haloId = `flare-halo-${uid}`;
  const coreId = `flare-core-${uid}`;
  const ray1Id = `flare-r1-${uid}`;
  const ray2Id = `flare-r2-${uid}`;
  const ray3Id = `flare-r3-${uid}`;

  return (
    <svg
      viewBox="0 0 100 100"
      fill="none"
      aria-hidden="true"
      className={`select-none ${className}`}
    >
      <defs>
        <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.68" />
          <stop offset="48%" stopColor="#FFF0F7" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#FCD6E7" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={coreId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={ray1Id} x1="14" y1="52" x2="86" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="47%" stopColor="#FFFFFF" stopOpacity="0.98" />
          <stop offset="68%" stopColor="#FFFFFF" stopOpacity="0.38" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={ray2Id} x1="30" y1="52" x2="74" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="30%" stopColor="#FFFFFF" stopOpacity="0.4" />
          <stop offset="41%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={ray3Id} x1="36" y1="52" x2="64" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="43%" stopColor="#FFFFFF" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Small soft ambient halo */}
      <circle cx="48" cy="52" r="24" fill={`url(#${haloId})`} />

      {/* Primary tilted slim asymmetric streak (-16deg) */}
      <g transform="rotate(-16 48 52)" opacity="0.92">
        <path
          d="M14 52 C28 50.9, 41 50.4, 48 50.2 C57 50.4, 72 50.9, 86 52 C72 53.1, 57 53.6, 48 53.8 C41 53.6, 28 53.1, 14 52 Z"
          fill={`url(#${ray1Id})`}
        />
      </g>

      {/* Secondary shorter non-orthogonal asymmetric streak (68deg) */}
      <g transform="rotate(68 48 52)" opacity="0.78">
        <path
          d="M30 52 C38 51.1, 44 50.6, 48 50.5 C55 50.7, 64 51.2, 74 52 C64 52.8, 55 53.3, 48 53.5 C44 53.4, 38 52.9, 30 52 Z"
          fill={`url(#${ray2Id})`}
        />
      </g>

      {/* Subtle third micro-ray sliver (118deg) */}
      <g transform="rotate(118 48 52)" opacity="0.4">
        <path
          d="M36 52 C42 51.4, 45 51.1, 48 51.1 C53 51.2, 58 51.5, 64 52 C58 52.5, 53 52.8, 48 52.9 C45 52.9, 42 52.6, 36 52 Z"
          fill={`url(#${ray3Id})`}
        />
      </g>

      {/* Crisp bright core + tiny offset specular dot */}
      <circle cx="48" cy="52" r="6.5" fill={`url(#${coreId})`} />
      <circle cx="48" cy="52" r="2.6" fill="#FFFFFF" />
      <circle cx="65" cy="34" r="1.5" fill="#FFFFFF" opacity="0.82" />
    </svg>
  );
};

interface OrbitStarProps {
  variant?: PrintStarVariant;
  orbitStyle?: 'swirl' | 'ribbon';
  className?: string;
  starClassName?: string;
}

/**
 * Фирменная звезда с тонкой розовой орбитой или мягкой лентой на фоне (как в референсе)
 */
export const OrbitStar: React.FC<OrbitStarProps> = ({
  variant = 'zebra-pink',
  orbitStyle = 'swirl',
  className = '',
  starClassName,
}) => {
  const uid = React.useId().replace(/:/g, '');
  const ribbonGradId = `orbit-ribbon-${uid}`;

  if (orbitStyle === 'ribbon') {
    return (
      <div
        aria-hidden="true"
        className={`pointer-events-none relative inline-flex items-center justify-center select-none ${className}`}
      >
        <svg
          viewBox="0 0 180 120"
          fill="none"
          className="pointer-events-none absolute -bottom-2 -left-16 z-0 h-24 w-40 sm:-bottom-2 sm:-left-20 sm:h-28 sm:w-48"
        >
          <defs>
            <linearGradient id={ribbonGradId} x1="8" y1="92" x2="174" y2="28" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FCD6E7" stopOpacity="0" />
              <stop offset="35%" stopColor="#F7A7CA" stopOpacity="0.45" />
              <stop offset="72%" stopColor="#E91E78" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#FCD6E7" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M8 92 C48 64, 96 42, 174 36"
            stroke={`url(#${ribbonGradId})`}
            strokeWidth="12"
            strokeLinecap="round"
          />
          <path
            d="M16 98 C64 72, 118 62, 172 86"
            stroke="#E91E78"
            strokeOpacity="0.22"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
        <PrintStar
          variant={variant}
          className={`relative z-10 drop-shadow-[0_6px_14px_rgba(17,17,17,0.2)] ${
            starClassName ?? 'h-20 w-20 rotate-[6deg] sm:h-24 sm:w-24'
          }`}
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative inline-flex items-center justify-center px-3 py-1 select-none ${className}`}
    >
      {/* Back orbit arc */}
      <svg
        viewBox="0 0 120 90"
        fill="none"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
      >
        <path
          d="M12 66 C18 38, 68 10, 108 26"
          stroke="#E91E78"
          strokeOpacity="0.65"
          strokeWidth="1.7"
          strokeLinecap="round"
        />
        <path
          d="M18 58 C24 30, 74 16, 106 34"
          stroke="#F472B6"
          strokeOpacity="0.55"
          strokeWidth="1.35"
          strokeLinecap="round"
        />
      </svg>

      <PrintStar
        variant={variant}
        className={`relative z-10 drop-shadow-[0_4px_10px_rgba(233,30,120,0.16)] ${
          starClassName ?? 'h-14 w-14 -rotate-[6deg] sm:h-[68px] sm:w-[68px]'
        }`}
      />

      {/* Front orbit arc */}
      <svg
        viewBox="0 0 120 90"
        fill="none"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
      >
        <path
          d="M12 66 C34 80, 96 58, 108 26"
          stroke="#E91E78"
          strokeOpacity="0.88"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

interface EmptyStateStarProps {
  variant?: PrintStarVariant;
  size?: 'lg' | 'md';
  className?: string;
}

/**
 * Большая акцентная звезда для пустых окон с розовой орбитой и серебристыми бликами
 */
export const EmptyStateStar: React.FC<EmptyStateStarProps> = ({
  variant = 'leopard-pink',
  size = 'lg',
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const leftChromeId = `empty-glint-l-${uid}`;
  const rightChromeId = `empty-glint-r-${uid}`;

  const containerDimensions =
    size === 'lg'
      ? 'h-32 w-56 sm:h-36 sm:w-64'
      : 'h-24 w-44 sm:h-28 sm:w-48';

  const starDimensions =
    size === 'lg'
      ? 'h-28 w-28 sm:h-32 sm:w-32'
      : 'h-20 w-20 sm:h-24 sm:w-24';

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none relative mx-auto flex items-center justify-center select-none ${containerDimensions} ${className}`}
    >
      {/* Back orbit upper half */}
      <svg
        viewBox="0 0 220 130"
        fill="none"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
      >
        <g transform="rotate(-15 110 65)">
          <path
            d="M28 65 A82 24 0 0 1 192 65"
            stroke="#E91E78"
            strokeOpacity="0.72"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      </svg>

      {/* Main full-opacity star */}
      <PrintStar
        variant={variant}
        className={`relative z-10 -rotate-[4deg] drop-shadow-[0_8px_18px_rgba(233,30,120,0.22)] ${starDimensions}`}
      />

      {/* Front orbit lower half + crisp silver 4-point sparkles */}
      <svg
        viewBox="0 0 220 130"
        fill="none"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full overflow-visible"
      >
        <defs>
          <linearGradient id={leftChromeId} x1="0" y1="0" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="55%" stopColor="#D9D4DD" />
            <stop offset="100%" stopColor="#A69FA9" />
          </linearGradient>
          <linearGradient id={rightChromeId} x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="50%" stopColor="#D9D4DD" />
            <stop offset="100%" stopColor="#9C939E" />
          </linearGradient>
        </defs>

        <g transform="rotate(-15 110 65)">
          <path
            d="M28 65 A82 24 0 0 0 192 65"
            stroke="#E91E78"
            strokeOpacity="0.92"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </g>

        {/* Left flanking silver 4-point sparkle */}
        <g transform="translate(22, 34)">
          <path
            d="M12 1 C13.2 8.2 15.8 10.8 23 12 C15.8 13.2 13.2 15.8 12 23 C10.8 15.8 8.2 13.2 1 12 C8.2 10.8 10.8 8.2 12 1 Z"
            fill={`url(#${leftChromeId})`}
            stroke="#9C939E"
            strokeWidth="1.1"
          />
        </g>

        {/* Right flanking silver 4-point sparkle */}
        <g transform="translate(174, 70)">
          <path
            d="M14 1.2 C15.4 9.6 18.4 12.6 26.8 14 C18.4 15.4 15.4 18.4 14 26.8 C12.6 18.4 9.6 15.4 1.2 14 C9.6 12.6 12.6 9.6 14 1.2 Z"
            fill={`url(#${rightChromeId})`}
            stroke="#9C939E"
            strokeWidth="1.1"
          />
        </g>
      </svg>
    </div>
  );
};

/**
 * Деликатный розовый росчерк с серебристо-розовой звездой для карточки недели («Мой путь»)
 */
export const WeekCardSwooshStar: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const chromeGradId = `week-star-chrome-${uid}`;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none inline-flex items-center gap-1 select-none ${className}`}
    >
      <svg
        viewBox="0 0 96 36"
        fill="none"
        className="h-9 w-16 overflow-visible sm:h-10 sm:w-24"
      >
        <path
          d="M4 22 C18 8, 42 8, 34 23 C28 32, 16 26, 26 16 C39 5, 68 11, 93 17"
          stroke="#E91E78"
          strokeOpacity="0.65"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        className="h-8 w-8 rotate-[8deg] drop-shadow-[0_2px_6px_rgba(233,30,120,0.2)] sm:h-9 sm:w-9"
      >
        <defs>
          <linearGradient id={chromeGradId} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="48%" stopColor="#DCD6E0" />
            <stop offset="100%" stopColor="#ABA3B0" />
          </linearGradient>
        </defs>
        <path
          d="M20 3.2 L24.6 13.4 L35.8 14.8 L27.5 22.5 L29.7 33.6 L20 28.1 L10.3 33.6 L12.5 22.5 L4.2 14.8 L15.4 13.4 Z"
          fill={`url(#${chromeGradId})`}
          stroke="#E91E78"
          strokeWidth="1.35"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
