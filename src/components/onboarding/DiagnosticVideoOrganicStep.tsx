import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Check, CheckCircle2, Upload, Video } from 'lucide-react';
import { PrintStar } from '../EditorialAccents';
import { OrganicScreenShell, OrganicStepHeader } from './OrganicDesignKit';

export interface PointAClipState {
  fileName: string;
  durationLabel?: string;
  error?: string | null;
  previewUrl?: string;
  link: string;
}

interface DiagnosticVideoOrganicStepProps {
  curatorName: string;
  choreoClip: PointAClipState;
  improvClip: PointAClipState;
  videoUploadError?: string | null;
  uploading?: boolean;
  uploadProgress?: number;
  uploadStage?: string;
  videoComment: string;
  submitted: boolean;
  stepIndexLabel: string;
  canCancel?: boolean;
  onChoreoFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onImprovFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onChangeChoreoLink: (value: string) => void;
  onChangeImprovLink: (value: string) => void;
  onChangeVideoComment: (value: string) => void;
  onSubmitVideo: () => void;
  onFallbackLocalSubmit?: () => void;
  onFinishToRoute: () => void;
  onSkipToRoute: () => void;
  onBack: () => void;
  onCancel?: () => void;
}

/**
 * ЭКРАН 9 (9/9): «ДАВАЙ ЗАФИКСИРУЕМ ТВОЮ ТОЧКУ А»
 * Две отдельные карточки загрузки: видео с хореографией и видео с импровизацией (до 1 минуты каждое).
 */
export const DiagnosticVideoOrganicStep: React.FC<DiagnosticVideoOrganicStepProps> = ({
  choreoClip,
  improvClip,
  videoUploadError,
  uploading = false,
  uploadProgress = 0,
  uploadStage = '',
  videoComment,
  submitted,
  stepIndexLabel,
  canCancel,
  onChoreoFileChange,
  onImprovFileChange,
  onChangeChoreoLink,
  onChangeImprovLink,
  onChangeVideoComment,
  onSubmitVideo,
  onFallbackLocalSubmit,
  onFinishToRoute,
  onSkipToRoute,
  onBack,
  onCancel,
}) => {
  const choreoInputRef = useRef<HTMLInputElement>(null);
  const improvInputRef = useRef<HTMLInputElement>(null);
  const [missingError, setMissingError] = useState(false);

  const hasChoreo = Boolean(choreoClip.fileName || choreoClip.link.trim());
  const hasImprov = Boolean(improvClip.fileName || improvClip.link.trim());

  const handleSubmitClick = () => {
    if (!hasChoreo || !hasImprov) {
      setMissingError(true);
      if (!hasChoreo) {
        choreoInputRef.current?.click();
      } else {
        improvInputRef.current?.click();
      }
      return;
    }
    setMissingError(false);
    onSubmitVideo();
  };

  const renderClipCard = (opts: {
    index: number;
    title: string;
    subtitle: string;
    clip: PointAClipState;
    hasClip: boolean;
    inputRef: React.RefObject<HTMLInputElement | null>;
    onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onLinkChange: (val: string) => void;
  }) => (
    <div
      className={`hhc-card shrink-0 p-4 shadow-club-card transition-colors ${
        opts.hasClip ? 'border-[#E91E78]' : ''
      }`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            opts.hasClip ? 'bg-[#E91E78] text-white' : 'bg-[#111111] text-white'
          }`}
        >
          {opts.hasClip ? <Check className="h-5 w-5" /> : <Video className="h-5 w-5" />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-extrabold leading-tight text-[#111111]">
            {opts.index}. {opts.title}
          </p>
          <p className="mt-0.5 truncate text-xs text-[#6F686C]">
            {opts.clip.fileName
              ? `${opts.clip.fileName}${opts.clip.durationLabel ? ` (${opts.clip.durationLabel})` : ''}`
              : opts.clip.link.trim()
              ? 'Ссылка добавлена'
              : opts.subtitle}
          </p>
        </div>
      </div>

      <div className="mt-3 space-y-2 border-t border-[#EAE3E6] pt-3">
        <label className="flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#E91E78] bg-[#FCD6E7]/30 px-3 py-2 text-xs font-extrabold text-[#111111] transition-colors hover:bg-[#FCD6E7]/55">
          <Upload className="h-4 w-4 text-[#E91E78]" />
          <span className="truncate">
            {opts.clip.fileName ? 'Выбрать другое видео' : 'Загрузить видео'}
          </span>
          <input
            ref={opts.inputRef}
            type="file"
            accept="video/*"
            onChange={(e) => {
              setMissingError(false);
              opts.onFileChange(e);
            }}
            className="hidden"
          />
        </label>

        {opts.clip.previewUrl && (
          <video
            src={opts.clip.previewUrl}
            controls
            className="max-h-36 w-full rounded-2xl bg-[#111111] object-contain"
          />
        )}

        {opts.clip.error && (
          <p className="rounded-xl bg-[#D94343]/10 px-3 py-2 text-xs font-bold text-[#D94343]">
            {opts.clip.error}
          </p>
        )}

        <input
          type="url"
          value={opts.clip.link}
          onChange={(e) => {
            setMissingError(false);
            opts.onLinkChange(e.target.value);
          }}
          placeholder="Или вставь ссылку на видео (Telegram / облако)"
          className="min-h-[42px] w-full rounded-2xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-xs text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
        />
      </div>
    </div>
  );

  return (
    <OrganicScreenShell tone="light">
      <OrganicStepHeader
        stepIndexLabel={stepIndexLabel}
        stepNumber={10}
        totalSteps={10}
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
                  ВИДЕО ОТПРАВЛЕНЫ!
                </h1>
                <p className="mt-2.5 text-sm leading-relaxed text-white/85">
                  Куратор посмотрит обе записи, определит твой маршрут и даст обратную связь.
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
                <h1 className="font-display text-[30px] leading-[0.94] uppercase text-white sm:text-[34px]">
                  ДАВАЙ ЗАФИКСИРУЕМ
                  <br />
                  <span className="text-[#FCD6E7]">ТВОЮ ТОЧКУ А</span>
                </h1>
                <div className="mt-2.5 space-y-2 text-xs leading-relaxed text-white/90">
                  <p>
                    Поделись двумя видео, которые отражают твой танец сейчас: с хореографией и с
                    импровизацией.
                  </p>
                  <p>
                    Для хореографии подойдёт исполнение своего или чужого хорео с недавней
                    тренировки. А в импровизации просто потанцуй так, как чувствуешь.
                  </p>
                  <p>
                    Не нужно искать идеальные видео. Нам важно увидеть твою актуальную танцевальную
                    форму, чтобы куратор помог определить твой маршрут, а в дальнейшем ты могла
                    отслеживать свой рост 💗
                  </p>
                </div>
              </div>
            </div>

            {renderClipCard({
              index: 1,
              title: 'Видео с хореографией',
              subtitle: 'Не более 1 минуты.',
              clip: choreoClip,
              hasClip: hasChoreo,
              inputRef: choreoInputRef,
              onFileChange: onChoreoFileChange,
              onLinkChange: onChangeChoreoLink,
            })}

            {renderClipCard({
              index: 2,
              title: 'Видео с импровизацией',
              subtitle: 'Не более 1 минуты.',
              clip: improvClip,
              hasClip: hasImprov,
              inputRef: improvInputRef,
              onFileChange: onImprovFileChange,
              onLinkChange: onChangeImprovLink,
            })}

            <div className="hhc-card shrink-0 p-3.5 shadow-club-card">
              <input
                type="text"
                value={videoComment}
                onChange={(e) => onChangeVideoComment(e.target.value)}
                placeholder="Комментарий куратору (необязательно)..."
                className="min-h-[42px] w-full rounded-2xl border border-[#EAE3E6] bg-[#FAF8F6] px-3.5 text-xs text-[#111111] focus:border-[#E91E78] focus:bg-white focus:outline-none"
              />
            </div>

            {uploading && (
              <div className="shrink-0 space-y-1.5 rounded-xl border border-[#E91E78]/30 bg-[#FCD6E7]/40 p-3">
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
              <div className="shrink-0 space-y-2 rounded-xl bg-[#D94343]/10 px-3 py-2.5 text-xs text-[#D94343]">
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

            {missingError && (!hasChoreo || !hasImprov) && (
              <p className="shrink-0 rounded-xl bg-[#D94343]/10 px-3 py-2 text-xs font-bold text-[#D94343]">
                Добавь оба видео (хореографию и импровизацию) или ссылки на них, чтобы отправить куратору.
              </p>
            )}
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
            <span>Перейти в клуб</span>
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
              <span>{uploading ? `Загрузка (${uploadProgress}%)` : 'Отправить куратору'}</span>
              <ArrowRight className="h-4 w-4" />
            </motion.button>
            <button
              type="button"
              disabled={uploading}
              onClick={onSkipToRoute}
              className="flex min-h-[36px] w-full items-center justify-center text-xs font-bold text-[#6F686C] underline underline-offset-4 hover:text-[#111111] disabled:opacity-40"
            >
              Отправить позже и перейти в клуб
            </button>
          </>
        )}
      </div>
    </OrganicScreenShell>
  );
};
