import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Upload, Video } from 'lucide-react';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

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
 * ШАГ 6 (6/7): «СТАРТОВАЯ ДИАГНОСТИКА» — отправка видео (1–1,5 мин) сразу или позже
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
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        logoTone="dark"
        counterTone="dark"
        progressPercent={86}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2">
        {/* Компактный тёмный блок с понятной иерархией */}
        <div className="rounded-[24px] bg-[#100F11] p-5 text-white shadow-club-floating">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/12 px-3 py-1">
            <span className="h-2 w-2 rounded-full bg-[#D62868]" />
            <span className="font-mono text-[10px] font-bold tracking-wider text-[#F2B6CC] uppercase">
              Стартовая диагностика
            </span>
          </div>

          <h1 className="font-display mt-3 text-[26px] leading-[1.0] uppercase text-white sm:text-[30px]">
            ГОТОВА <span className="text-[#F2B6CC]">НАЧАТЬ?</span>
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-white/80">
            Отправь короткое видео (1–1,5 минуты), чтобы куратор {curatorName} оценила базу и
            скорректировала твой 12-недельный маршрут. Пока ждёшь разбор — уже открыты базовые
            уроки.
          </p>
        </div>

        {/* Карточка прикрепления видео */}
        <div
          className={`mt-4 rounded-[22px] border-2 bg-white p-4 shadow-club-card transition-colors ${
            hasAttachment ? 'border-[#D62868]' : 'border-[#E6E1E3]'
          }`}
        >
          <button
            type="button"
            onClick={onToggleVideoInputs}
            className="flex w-full items-center gap-3.5 text-left"
          >
            <span
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full transition-colors ${
                hasAttachment ? 'bg-[#D62868] text-white' : 'bg-[#100F11] text-white'
              }`}
            >
              {hasAttachment ? (
                <Check className="h-5 w-5" strokeWidth={3} />
              ) : (
                <Video className="h-5 w-5" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-extrabold leading-tight text-[#100F11]">
                Отправь стартовое видео (1–1,5 мин)
              </p>
              <p className="mt-0.5 text-xs font-medium text-[#6E6A6D]">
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
                <div className="mt-3.5 space-y-2.5 border-t border-[#E6E1E3] pt-3.5">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#D62868] bg-[#F2B6CC]/25 px-3 py-3 text-xs font-extrabold text-[#100F11] transition-colors hover:bg-[#F2B6CC]/40">
                    <Upload className="h-4 w-4 text-[#D62868]" />
                    <span className="truncate">
                      {videoFileName || 'Загрузить видео с телефона'}
                    </span>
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
                      className="max-h-32 w-full rounded-2xl bg-[#100F11] object-contain"
                    />
                  )}

                  <input
                    type="url"
                    value={videoLink}
                    onChange={(e) => onChangeVideoLink(e.target.value)}
                    placeholder="Или вставь ссылку (Telegram / облако)"
                    className="min-h-[42px] w-full rounded-2xl border border-[#E6E1E3] bg-[#F7F5F4] px-3.5 text-xs font-medium text-[#100F11] focus:border-[#D62868] focus:bg-white focus:outline-none"
                  />
                  <input
                    type="text"
                    value={videoComment}
                    onChange={(e) => onChangeVideoComment(e.target.value)}
                    placeholder="Комментарий куратору (высота каблука, ощущения)"
                    className="min-h-[42px] w-full rounded-2xl border border-[#E6E1E3] bg-[#F7F5F4] px-3.5 text-xs font-medium text-[#100F11] focus:border-[#D62868] focus:bg-white focus:outline-none"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="relative z-20 space-y-2 px-5 pt-2 pb-6 pb-safe">
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={onProceedNow}
          className="font-display flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#D62868] px-6 text-[14px] tracking-[0.02em] uppercase text-white shadow-[0_10px_24px_rgba(214,40,104,0.3)] hover:bg-[#b81f57]"
        >
          <span>НАЧАТЬ ДИАГНОСТИКУ</span>
          <ArrowRight className="h-4 w-4" strokeWidth={2.5} />
        </motion.button>
        <button
          type="button"
          onClick={onDeferVideo}
          className="flex min-h-[38px] w-full items-center justify-center text-xs font-bold text-[#6E6A6D] underline underline-offset-4 hover:text-[#100F11]"
        >
          Отправить видео позже
        </button>
      </div>
    </OrganicScreenShell>
  );
};
