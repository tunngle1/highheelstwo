export const MAX_HOMEWORK_VIDEO_SECONDS = 120;
export const MAX_DIAGNOSTIC_VIDEO_SECONDS = 90;
export const MAX_POINT_A_CLIP_SECONDS = 60;

export function formatDurationSec(sec: number): string {
  const safe = Math.max(0, Math.round(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export interface VideoDurationCheckResult {
  valid: boolean;
  durationSec?: number;
  durationLabel?: string;
  error?: string;
}

/**
 * Клиентская проверка длительности видеофайла через <video preload="metadata"> (TASK-02)
 */
export function validateVideoFileDuration(
  file: File,
  maxSeconds: number = MAX_HOMEWORK_VIDEO_SECONDS
): Promise<VideoDurationCheckResult> {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return Promise.resolve({ valid: true, durationLabel: '01:00' });
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.preload = 'metadata';

    let settled = false;
    const cleanup = () => {
      URL.revokeObjectURL(objectUrl);
      video.removeAttribute('src');
      video.load();
    };

    const finish = (res: VideoDurationCheckResult) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      cleanup();
      resolve(res);
    };

    const timer = window.setTimeout(() => {
      finish({ valid: true, durationLabel: '01:00' });
    }, 3000);

    video.onloadedmetadata = () => {
      const dur = video.duration;
      if (!Number.isFinite(dur) || dur <= 0) {
        finish({ valid: true, durationLabel: '01:00' });
        return;
      }
      const durationSec = Math.round(dur);
      const durationLabel = formatDurationSec(durationSec);
      if (durationSec > maxSeconds) {
        const limitLabel =
          maxSeconds === MAX_DIAGNOSTIC_VIDEO_SECONDS
            ? '1,5 минуты (90 сек)'
            : `${maxSeconds} сек`;
        finish({
          valid: false,
          durationSec,
          durationLabel,
          error: `Видео длиннее ${limitLabel} (${durationLabel}). Пожалуйста, обрежь или загрузи более короткое видео.`,
        });
        return;
      }
      finish({
        valid: true,
        durationSec,
        durationLabel,
      });
    };

    video.onerror = () => {
      finish({ valid: true, durationLabel: '01:00' });
    };

    video.src = objectUrl;
  });
}
