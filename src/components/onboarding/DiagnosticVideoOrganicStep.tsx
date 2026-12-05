import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Upload, Video } from 'lucide-react';
import {
  ChromeY2KStar,
  GlossyBlackDrop,
  OrganicScreenShell,
  OrganicStepHeader,
  OrganicSvgDefs,
} from './OrganicDesignKit';

interface DiagnosticVideoOrganicStepProps {
  curatorName: string;
  showVideoInputs: boolean;
  videoFileName: string;
  videoPreviewUrl?: string;
  videoLink: string;
  videoComment: string;
  stepIndexLabel: string;
  canCancel?: boolean;
  onToggleVideoInputs: () => void;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onChangeVideoLink: (value: string) => void;
  onChangeVideoComment: (value: string) => void;
  onProceedNow: () => void;
  onDeferVideo: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

/**
 * ШАГ 6: «ГОТОВА НАЧАТЬ?» — СТАРТОВАЯ ДИАГНОСТИКА (6/7)
 * Композиция: киношный Deep Black нуар, гигантский верхний органический видоискатель
 * с ч/б танцовщицей на сцене, горяче-розовый metaball-всплеск в правом среднем/нижнем
 * секторе с вторичной фото-каплей лаковых туфель и интерактивный портал загрузки видео.
 */
export const DiagnosticVideoOrganicStep: React.FC<DiagnosticVideoOrganicStepProps> = ({
  curatorName,
  showVideoInputs,
  videoFileName,
  videoPreviewUrl,
  videoLink,
  videoComment,
  stepIndexLabel,
  canCancel,
  onToggleVideoInputs,
  onFileChange,
  onChangeVideoLink,
  onChangeVideoComment,
  onProceedNow,
  onDeferVideo,
  onBack,
  onCancel,
}) => {
  const hasAttachment = Boolean(videoFileName || videoLink.trim());

  return (
    <OrganicScreenShell backgroundStyle="radial-gradient(circle at 22% 76%, #220915 0%, #080808 62%, #030303 100%)">
      {/* ==================== FULL-SCREEN ORGANIC METABALL CANVAS ==================== */}
      <svg
        viewBox="0 0 430 932"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <OrganicSvgDefs prefix="hhc-v6">
          {/* Крупный органический кино-портал в верхней части экрана */}
          <clipPath id="hhc-v6-stage">
            <path d="M 38 66 C 146 18, 326 24, 412 106 C 464 156, 458 296, 388 372 C 322 444, 184 448, 86 410 C -4 374, -22 288, -6 184 C 4 120, 10 78, 38 66 Z" />
          </clipPath>

          {/* Вторичная органическая капля — лаковые каблуки (правый нижний край) */}
          <clipPath id="hhc-v6-heel-drop">
            <path d="M 334 388 C 396 376, 456 426, 452 496 C 448 564, 388 612, 324 596 C 266 582, 248 524, 266 462 C 278 418, 298 396, 334 388 Z" />
          </clipPath>

          <linearGradient id="hhc-v6-stage-shade" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#080808" stopOpacity="0.28" />
            <stop offset="62%" stopColor="#080808" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#080808" stopOpacity="0.88" />
          </linearGradient>
        </OrganicSvgDefs>

        {/* LAYER 1: Горяче-розовая волна, обтекающая сцену справа и снизу */}
        <g>
          <path
            transform="translate(0, 10)"
            d="M 510 218
               C 424 238, 386 306, 344 374
               C 304 438, 232 458, 174 494
               C 108 536, 42 544, -70 502
               L -70 676
               C 24 714, 126 672, 224 654
               C 324 636, 412 694, 510 662 Z"
            fill="#8C0D4A"
            opacity="0.18"
          />
          <path
            d="M 510 218
               C 424 238, 386 306, 344 374
               C 304 438, 232 458, 174 494
               C 108 536, 42 544, -70 502
               L -70 676
               C 24 714, 126 672, 224 654
               C 324 636, 412 694, 510 662 Z"
            fill="url(#hhc-v6-hot-pink-3d)"
          />
          <circle cx="88" cy="562" r="52" fill="#F72585" />
          <circle cx="326" cy="618" r="54" fill="#F72585" />
          <path
            d="M 30 536 C 98 552, 162 528, 220 492"
            fill="none"
            stroke="rgba(247,240,242,0.44)"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>

        {/* LAYER 2: Верхняя сцена в органическом видоискателе */}
        <g>
          <g clipPath="url(#hhc-v6-stage)">
            <image
              href="/assets/onboarding/ready_dancer_bw.jpg"
              x="-16"
              y="18"
              width="464"
              height="432"
              preserveAspectRatio="xMidYMin slice"
            />
            <rect x="-16" y="18" width="464" height="432" fill="url(#hhc-v6-stage-shade)" />
          </g>
          <path
            d="M 38 66 C 146 18, 326 24, 412 106 C 464 156, 458 296, 388 372 C 322 444, 184 448, 86 410 C -4 374, -22 288, -6 184 C 4 120, 10 78, 38 66 Z"
            fill="none"
            stroke="rgba(247,240,242,0.34)"
            strokeWidth="2.2"
          />
        </g>

        {/* LAYER 3: Вторичная органическая капля — лаковые каблуки */}
        <g>
          <g clipPath="url(#hhc-v6-heel-drop)">
            <image
              href="/assets/onboarding/gloss_heel_dark.jpg"
              x="252"
              y="382"
              width="208"
              height="220"
              preserveAspectRatio="xMidYMid slice"
            />
          </g>
          <path
            d="M 334 388 C 396 376, 456 426, 452 496 C 448 564, 388 612, 324 596 C 266 582, 248 524, 266 462 C 278 418, 298 396, 334 388 Z"
            fill="none"
            stroke="#F7F0F2"
            strokeWidth="2.5"
            opacity="0.86"
          />
        </g>

        {/* LAYER 4: Нижняя глянцевая чёрная подложка для студии загрузки */}
        <path
          d="M -60 568
             C 42 544, 146 572, 232 612
             C 322 654, 412 648, 510 618
             L 510 990 L -60 990 Z"
          fill="url(#hhc-v6-black-gloss)"
        />

        {/* LAYER 5: Хромированная звезда + индикатор REC + глянцевая капля */}
        <ChromeY2KStar prefix="hhc-v6" x={374} y={168} scale={0.86} baseRotate={-8} />
        <GlossyBlackDrop prefix="hhc-v6" x={238} y={456} scale={0.62} rotate={-20} />
      </svg>

      {/* ==================== TOP BAR ==================== */}
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        logoTone="light"
        counterTone="light"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      {/* ==================== MAIN CONTENT ==================== */}
      <div className="relative z-20 flex flex-1 flex-col justify-end overflow-y-auto overscroll-y-contain px-5 pt-6 pb-2">
        <div className="max-w-[270px]">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#F7F0F2]/24 bg-[#080808]/88 px-3 py-1">
            <span className="h-2 w-2 rounded-full bg-[#F72585] shadow-[0_0_8px_#F72585]" />
            <span className="font-mono text-[10px] font-extrabold tracking-widest text-[#F7F0F2] uppercase">
              СТАРТОВАЯ ДИАГНОСТИКА
            </span>
          </div>

          <h1 className="font-display mt-2.5 text-[46px] leading-[0.86] uppercase text-[#F7F0F2] [text-shadow:0_2px_12px_rgba(8,8,8,0.75)] sm:text-[50px]">
            ГОТОВА
            <br />
            <span className="mt-1 inline-block rounded-[14px] bg-[#080808] px-3 py-1 text-[#F72585] shadow-[0_6px_18px_rgba(8,8,8,0.45)] [text-shadow:none]">
              НАЧАТЬ?
            </span>
          </h1>
          <p className="mt-2.5 rounded-2xl bg-[#080808]/78 px-3 py-2 text-[12.5px] font-semibold leading-snug text-[#F7F0F2]">
            Отправь короткое видео (1–1,5 минуты), чтобы куратор {curatorName} оценила базу и
            скорректировала твой 12-недельный маршрут. Пока ждёшь разбор — уже открыты базовые
            уроки.
          </p>
        </div>

        {/* Органический интерактивный портал видеозагрузки */}
        <div
          style={{ borderRadius: '32px 18px 30px 20px' }}
          className={`mt-4 border-2 p-4 shadow-[0_14px_34px_rgba(8,8,8,0.45)] transition-colors ${
            hasAttachment
              ? 'border-[#F72585] bg-[#F7F0F2] text-[#080808]'
              : 'border-[#F7F0F2]/24 bg-[#F7F0F2]/98 text-[#080808]'
          }`}
        >
          <button
            type="button"
            onClick={onToggleVideoInputs}
            className="flex w-full items-center gap-3.5 text-left"
          >
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors ${
                hasAttachment
                  ? 'bg-[#F72585] text-[#F7F0F2] shadow-[0_0_16px_rgba(247,37,133,0.5)]'
                  : 'bg-[#080808] text-[#F7F0F2]'
              }`}
            >
              {hasAttachment ? <Check className="h-5 w-5" strokeWidth={3} /> : <Video className="h-5 w-5" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-extrabold leading-tight text-[#080808]">
                Отправь стартовое видео (1–1,5 мин)
              </p>
              <p className="mt-0.5 text-xs font-semibold text-[#080808]/60">
                {videoFileName
                  ? `Выбрано: ${videoFileName}`
                  : videoLink
                  ? 'Ссылка прикреплена'
                  : 'Нажми, чтобы прикрепить · Можно позже'}
              </p>
            </div>
          </button>

          <AnimatePresence initial={false}>
            {showVideoInputs && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="overflow-hidden"
              >
                <div className="mt-3.5 space-y-2.5 border-t border-[#080808]/12 pt-3.5">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#F72585] bg-[#F5DDE7]/55 px-3 py-3 text-xs font-extrabold text-[#080808] transition-colors hover:bg-[#F5DDE7]">
                    <Upload className="h-4 w-4 text-[#F72585]" />
                    <span className="truncate">{videoFileName || 'Загрузить видео с телефона'}</span>
                    <input
                      type="file"
                      accept="video/*"
                      onChange={onFileChange}
                      className="hidden"
                    />
                  </label>

                  {videoPreviewUrl && (
                    <video
                      src={videoPreviewUrl}
                      controls
                      className="max-h-32 w-full rounded-2xl bg-[#080808] object-contain"
                    />
                  )}

                  <input
                    type="url"
                    value={videoLink}
                    onChange={(e) => onChangeVideoLink(e.target.value)}
                    placeholder="Или вставь ссылку (Telegram / облако)"
                    className="min-h-[42px] w-full rounded-2xl border border-[#080808]/18 bg-white px-3.5 text-xs font-semibold text-[#080808] focus:border-[#F72585] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={videoComment}
                    onChange={(e) => onChangeVideoComment(e.target.value)}
                    placeholder="Комментарий куратору (высота каблука, ощущения)"
                    className="min-h-[42px] w-full rounded-2xl border border-[#080808]/18 bg-white px-3.5 text-xs font-semibold text-[#080808] focus:border-[#F72585] focus:outline-none"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* ==================== BOTTOM CTA ==================== */}
      <div className="relative z-20 space-y-2 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={onProceedNow}
          className="font-display flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full bg-[#F72585] px-6 text-[21px] tracking-[0.02em] uppercase text-[#080808] shadow-[0_10px_28px_rgba(247,37,133,0.46)] hover:opacity-95"
        >
          <span>НАЧАТЬ ДИАГНОСТИКУ</span>
          <ArrowRight className="h-5 w-5" strokeWidth={2.5} />
        </motion.button>
        <button
          type="button"
          onClick={onDeferVideo}
          className="flex min-h-[38px] w-full items-center justify-center text-xs font-bold text-[#F5DDE7]/80 underline underline-offset-4 hover:text-[#F7F0F2]"
        >
          Отправить видео позже
        </button>
      </div>
    </OrganicScreenShell>
  );
};
