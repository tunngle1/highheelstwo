import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, CheckCircle2, ChevronDown, Upload, Video } from 'lucide-react';
import { PrintStar } from '../EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface DiagnosticVideoOrganicStepProps {
  curatorName: string;
  videoFileName: string;
  videoDurationLabel?: string;
  videoError?: string | null;
  videoUploadError?: string | null;
  uploading?: boolean;
  uploadProgress?: number;
  uploadStage?: string;
  videoPreviewUrl?: string;
  videoLink: string;
  videoComment: string;
  submitted: boolean;
  stepIndexLabel: string;
  canCancel?: boolean;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onChangeVideoLink: (value: string) => void;
  onChangeVideoComment: (value: string) => void;
  onSubmitVideo: () => void;
  onFallbackLocalSubmit?: () => void;
  onFinishToRoute: () => void;
  onSkipToRoute: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

/**
 * ЭКРАН 9 (9/9): «ДАВАЙ ЗАФИКСИРУЕМ ТВОЮ ТОЧКУ А» (ONB-11, ONB-12, DIAG-01)
 * Актуальная запись танца без единого обязательного упражнения.
 */
export const DiagnosticVideoOrganicStep: React.FC<DiagnosticVideoOrganicStepProps> = ({
  videoFileName,
  videoDurationLabel,
  videoError,
  videoUploadError,
  uploading = false,
  uploadProgress = 0,
  uploadStage = '',
  videoPreviewUrl,
  videoLink,
  videoComment,
  submitted,
  stepIndexLabel,
  canCancel,
  onFileChange,
  onChangeVideoLink,
  onChangeVideoComment,
  onSubmitVideo,
  onFallbackLocalSubmit,
  onFinishToRoute,
  onSkipToRoute,
  onBack,
  onCancel,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [missingError, setMissingError] = useState(false);
  const [requirementsOpen, setRequirementsOpen] = useState(false);

  const hasAttachment = Boolean(videoFileName || videoLink.trim());

  const handleSubmitClick = () => {
    if (!hasAttachment) {
      setMissingError(true);
      fileInputRef.current?.click();
      return;
    }
    setMissingError(false);
    onSubmitVideo();
  };

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={9}
        totalSteps={9}
        logoTone="dark"
        counterTone="dark"
        showBack={!submitted}
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div
        className={`relative z-10 min-h-0 flex-1 overflow-y-auto overscroll-y-contain px-5 pt-3.5 pb-4 ${
          submitted ? 'flex flex-col' : 'space-y-3.5'
        }`}
      >
        {submitted ? (
          <div className="my-auto space-y-4">
            <div className="relative shrink-0 overflow-hidden rounded-[24px] bg-[#111111] p-6 text-white shadow-club-floating">
              <PrintStar
                variant="chrome-burst"
                className="pointer-events-none absolute -right-7 -bottom-7 z-0 h-32 w-32 -rotate-[18deg] opacity-[0.38]"
              />
              <div className="relative z-10">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#E91E78] text-white">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <h1 className="font-display mt-4 text-[34px] leading-[0.92] uppercase text-white">
                  ВИДЕО ОТПРАВЛЕНО!
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-white/85">
                  Куратор посмотрит твой танец, проверит маршрут и даст обратную связь.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="relative shrink-0 overflow-hidden rounded-[24px] bg-[#111111] p-5 text-white shadow-club-floating">
              <PrintStar
                variant="chrome-burst"
                className="pointer-events-none absolute -right-7 -bottom-7 z-0 h-32 w-32 -rotate-[18deg] opacity-[0.38]"
              />
              <div className="relative z-10">
                <span className="inline-flex items-center gap-2 rounded-full bg-[#E91E78] px-3 py-1 text-[11px] font-bold text-white uppercase">
                  Точка А · Стартовое видео
                </span>

                <h1 className="font-display mt-3 text-[30px] leading-[0.94] uppercase text-white sm:text-[34px]">
                  ДАВАЙ ЗАФИКСИРУЕМ{' '}
                  <span className="text-[#FCD6E7]">ТВОЮ ТОЧКУ А</span>
                </h1>
                <div className="mt-2.5 space-y-2 text-xs leading-relaxed text-white/90">
                  <p>Поделись видео, которое отражает твой танец сейчас.</p>
                  <p>
                    Это может быть исполнение своего или чужого хорео с недавней тренировки. Если
                    есть кусочек импровизации — супер!
                  </p>
                  <p>
                    Не нужно искать самое идеальное видео. Нам важно увидеть твою актуальную
                    танцевальную форму, чтобы понимать, над чем работать и отслеживать твой рост.
                  </p>
                </div>
              </div>
            </div>

            {/* Требования к видео Точки А (ONB-11, DIAG-01): свёрнуто по умолчанию, без чекбокса */}
            <div className="shrink-0 space-y-1.5">
              <p className="px-1 text-[11.5px] font-semibold text-[#6F686C]">
                Пожалуйста, ознакомься с требованиями к видео перед загрузкой
              </p>
              <div className="overflow-hidden rounded-[20px] border border-[#EAE3E6] bg-white shadow-club-card">
                <button
                  type="button"
                  onClick={() => setRequirementsOpen((open) => !open)}
                  aria-expanded={requirementsOpen}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-xs font-extrabold text-[#111111]"
                >
                  <span>Требования к видео</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#E91E78] transition-transform duration-200 ${
                      requirementsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {requirementsOpen && (
                  <div className="border-t border-[#EAE3E6] px-4 py-3 text-xs leading-relaxed text-[#3E393C]">
                    Пришли видео до 1,5 минут, в котором ты покажешь себя и в хореографии, и в
                    импровизации. Так мы сможем лучше понять, где ты сейчас в танце и над чем нам
                    предстоит поработать вместе.
                  </div>
                )}
              </div>
            </div>

            <div
              className={`hhc-card shrink-0 p-4 shadow-club-card transition-colors ${
                hasAttachment ? 'border-[#E91E78]' : ''
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                    hasAttachment ? 'bg-[#E91E78] text-white' : 'bg-[#111111] text-white'
                  }`}
                >
                  {hasAttachment ? <Check className="h-5 w-5" /> : <Video className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-[#111111]">Стартовое видео танца</p>
                  <p className="mt-0.5 truncate text-xs text-[#6F686C]">
                    {videoFileName
                      ? `${videoFileName}${videoDurationLabel ? ` (${videoDurationLabel})` : ''}`
                      : videoLink
                      ? 'Ссылка добавлена'
                      : 'Файл до 1,5 мин (90 сек) или ссылка на ролик'}
                  </p>
                </div>
              </div>

              <div className="mt-3.5 space-y-2.5 border-t border-[#EAE3E6] pt-3.5">
                <label className="flex min-h-[46px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#E91E78] bg-[#FCD6E7]/30 px-3 py-2.5 text-xs font-extrabold text-[#111111] transition-colors hover:bg-[#FCD6E7]/55">
                  <Upload className="h-4 w-4 text-[#E91E78]" />
                  <span className="truncate">
                    {videoFileName ? 'Выбрать другое видео' : 'Добавить видео'}
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="video/*"
                    onChange={(e) => {
                      setMissingError(false);
                      onFileChange(e);
                    }}
                    className="hidden"
                  />
                </label>

                {videoPreviewUrl && (
                  <video
                    src={videoPreviewUrl}
                    controls
                    className="max-h-36 w-full rounded-2xl bg-[#111111] object-contain"
                  />
                )}

                {videoError && (
                  <p className="rounded-xl bg-[#D94343]/10 px-3 py-2 text-xs font-bold text-[#D94343]">
                    {videoError}
                  </p>
                )}

                {uploading && (
                  <div className="space-y-1.5 rounded-xl border border-[#E91E78]/30 bg-[#FCD6E7]/40 p-3">
                    <div className="flex items-center justify-between text-[11px] font-bold text-[#111111]">
                      <span>{uploadStage || 'Загружаем в Kinescope...'}</span>
                      <span className="tabular-nums text-[#E91E78]">{uploadProgress}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-white">
                      <div
                        className="h-full rounded-full bg-[#E91E78] transition-all duration-200"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}

                {videoUploadError && (
                  <div className="space-y-2 rounded-xl bg-[#D94343]/10 px-3 py-2.5 text-xs text-[#D94343]">
                    <p className="font-bold">{videoUploadError}</p>
                    {onFallbackLocalSubmit && (
                      <button
                        type="button"
                        onClick={onFallbackLocalSubmit}
                        className="text-[11px] font-extrabold text-[#111111] underline underline-offset-2"
                      >
                        Отправить локально без Kinescope →
                      </button>
                    )}
                  </div>
                )}

                {missingError && !hasAttachment && (
                  <p className="rounded-xl bg-[#D94343]/10 px-3 py-2 text-xs font-bold text-[#D94343]">
                    Сначала добавь видео или вставь ссылку, чтобы отправить куратору.
                  </p>
                )}

                <input
                  type="url"
                  value={videoLink}
                  onChange={(e) => {
                    setMissingError(false);
                    onChangeVideoLink(e.target.value);
                  }}
                  placeholder="Или вставь ссылку на видео (Telegram / облако)"
                  className="min-h-[42px] w-full rounded-2xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-xs text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
                />
                <input
                  type="text"
                  value={videoComment}
                  onChange={(e) => onChangeVideoComment(e.target.value)}
                  placeholder="Комментарий куратору (необязательно)..."
                  className="min-h-[42px] w-full rounded-2xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-xs text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          </>
        )}
      </div>

      <div className="relative z-20 space-y-2 px-5 pt-2 pb-6 pb-safe">
        {submitted ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={onFinishToRoute}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78]"
          >
            <span>Перейти к маршруту</span>
            <ArrowRight className="h-4 w-4" />
          </motion.button>
        ) : (
          <>
            <motion.button
              type="button"
              disabled={uploading}
              whileTap={{ scale: 0.98 }}
              onClick={handleSubmitClick}
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#E91E78] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#c91666] disabled:opacity-50"
            >
              <span>{uploading ? `Загрузка в Kinescope (${uploadProgress}%)` : 'Отправить куратору'}</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
            <button
              type="button"
              disabled={uploading}
              onClick={onSkipToRoute}
              className="flex min-h-[38px] w-full items-center justify-center text-xs font-bold text-[#6F686C] underline underline-offset-4 hover:text-[#111111] disabled:opacity-50"
            >
              Отправить позже и перейти в клуб
            </button>
          </>
        )}
      </div>
    </OrganicScreenShell>
  );
};
