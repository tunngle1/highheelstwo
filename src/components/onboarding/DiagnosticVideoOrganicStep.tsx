import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, Check, Upload, Video } from 'lucide-react';
import { DISCIPLINE_DIAGNOSTIC_TASKS } from '../../data/lessons';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

interface DiagnosticVideoOrganicStepProps {
  curatorName: string;
  showVideoInputs: boolean;
  videoFileName: string;
  videoDurationLabel?: string;
  videoError?: string | null;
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
 * ШАГ 7 (7/8): «ДИАГНОСТИКА ТОЧКИ А» — спецзадание по дисциплинам (60–90 сек, лимит 120 сек)
 */
export const DiagnosticVideoOrganicStep: React.FC<DiagnosticVideoOrganicStepProps> = ({
  curatorName,
  showVideoInputs,
  videoFileName,
  videoDurationLabel,
  videoError,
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
        stepNumber={7}
        totalSteps={8}
        logoTone="dark"
        counterTone="dark"
        canCancel={canCancel}
        onBack={onBack}
        onCancel={onCancel}
      />

      <div className="relative z-10 flex flex-1 flex-col overflow-y-auto overscroll-y-contain px-5 pt-4 pb-2 space-y-3.5">
        <div className="rounded-[24px] bg-[#111111] p-5 text-white shadow-club-floating">
          <span className="inline-flex items-center gap-2 rounded-full bg-[#E91E78] px-3 py-1 font-mono text-[10px] font-bold tracking-wider text-white uppercase">
            Точка А · Спецзадание
          </span>

          <h1 className="font-display mt-3 text-[32px] leading-[0.94] uppercase text-white">
            СТАРТОВАЯ <span className="text-[#FCD6E7]">ДИАГНОСТИКА</span>
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-white/80">
            Сними короткое видео по дисциплинам (60–90 сек), чтобы куратор {curatorName} оценила
            Точку А и скорректировала программу. Пока ждёшь — базовые уроки уже открыты.
          </p>
        </div>

        <div className="hhc-card p-3.5 space-y-2">
          <p className="font-mono text-[10px] font-bold text-[#6F686C] uppercase">
            Что снять (ориентир по дисциплинам):
          </p>
          <div className="grid grid-cols-1 gap-1.5">
            {DISCIPLINE_DIAGNOSTIC_TASKS.slice(0, 3).map((t) => (
              <div key={t.skillId} className="rounded-xl bg-[#FAF8F6] px-3 py-2 text-[11px]">
                <span className="font-extrabold text-[#111111]">{t.title}: </span>
                <span className="text-[#6F686C]">{t.prompt}</span>
              </div>
            ))}
          </div>
        </div>

        <div
          className={`hhc-card p-4 shadow-club-card transition-colors ${
            hasAttachment ? 'border-[#E91E78]' : ''
          }`}
        >
          <button
            type="button"
            onClick={onToggleVideoInputs}
            className="flex w-full items-center gap-3 text-left"
          >
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                hasAttachment ? 'bg-[#E91E78] text-white' : 'bg-[#111111] text-white'
              }`}
            >
              {hasAttachment ? <Check className="h-5 w-5" /> : <Video className="h-5 w-5" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold text-[#111111]">Прикрепить видео Точки А</p>
              <p className="mt-0.5 text-xs text-[#6F686C]">
                {videoFileName
                  ? `Выбрано: ${videoFileName}${videoDurationLabel ? ` (${videoDurationLabel})` : ''}`
                  : videoLink
                  ? 'Ссылка прикреплена'
                  : 'Нажми, чтобы загрузить файл (до 120 сек) или ссылку'}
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
                <div className="mt-3.5 space-y-2.5 border-t border-[#EAE3E6] pt-3.5">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#E91E78] bg-[#FCD6E7]/30 px-3 py-3 text-xs font-extrabold text-[#111111]">
                    <Upload className="h-4 w-4 text-[#E91E78]" />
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
                      className="max-h-32 w-full rounded-2xl bg-[#111111] object-contain"
                    />
                  )}

                  {videoError && (
                    <p className="rounded-xl bg-[#D94343]/10 px-3 py-2 text-xs font-bold text-[#D94343]">
                      {videoError}
                    </p>
                  )}

                  <input
                    type="url"
                    value={videoLink}
                    onChange={(e) => onChangeVideoLink(e.target.value)}
                    placeholder="Или вставь ссылку (Telegram / облако)"
                    className="min-h-[42px] w-full rounded-2xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-xs text-[#111111]"
                  />
                  <input
                    type="text"
                    value={videoComment}
                    onChange={(e) => onChangeVideoComment(e.target.value)}
                    placeholder="Комментарий куратору..."
                    className="min-h-[42px] w-full rounded-2xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-xs text-[#111111]"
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
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-[#111111] px-6 text-sm font-extrabold text-white transition-colors hover:bg-[#E91E78]"
        >
          <span>Начать с диагностикой</span>
          <ArrowRight className="h-4 w-4" />
        </motion.button>
        <button
          type="button"
          onClick={onDeferVideo}
          className="flex min-h-[38px] w-full items-center justify-center text-xs font-bold text-[#6F686C] underline underline-offset-4 hover:text-[#111111]"
        >
          Отправить видео Точки А позже
        </button>
      </div>
    </OrganicScreenShell>
  );
};
