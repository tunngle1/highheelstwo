import type { CuratorStructuredFeedback, PracticeSubmission, SkillId } from '../types/club';

const TUS_CHUNK_SIZE_SMALL_BYTES = 5 * 1024 * 1024; // 5 MB
const TUS_CHUNK_SIZE_LARGE_BYTES = 10 * 1024 * 1024; // 10 MB для файлов > 200 МБ
const TUS_MAX_RETRIES = 5;

export interface KinescopeUploadResult {
  ok: boolean;
  videoId?: string;
  embedUrl?: string;
  playUrl?: string;
  status?: string;
  posterUrl?: string;
  error?: string;
}

let activeStaffPasscode = '';
let activeStaffId = '';

export function setActiveStaffContext(code: string, staffId = '') {
  activeStaffPasscode = String(code || '').trim();
  activeStaffId = String(staffId || '').trim();
}

export function setActiveStaffPasscode(code: string) {
  setActiveStaffContext(code, activeStaffId);
}

function getTelegramInitData(): string {
  if (typeof window === 'undefined') return '';
  return window.Telegram?.WebApp?.initData || '';
}

function getTelegramUsername(): string {
  if (typeof window === 'undefined') return '';
  return window.Telegram?.WebApp?.initDataUnsafe?.user?.username || '';
}

function sendTusPatchChunk(params: {
  endpoint: string;
  chunk: Blob;
  offset: number;
  totalSize: number;
  onProgress?: (percent: number) => void;
}): Promise<number> {
  const { endpoint, chunk, offset, totalSize, onProgress } = params;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('PATCH', endpoint, true);
    xhr.setRequestHeader('Tus-Resumable', '1.0.0');
    xhr.setRequestHeader('Upload-Offset', String(offset));
    xhr.setRequestHeader('Content-Type', 'application/offset+octet-stream');

    xhr.upload.onprogress = (evt) => {
      if (evt.lengthComputable && totalSize > 0) {
        const pct = Math.min(99, Math.round(((offset + evt.loaded) / totalSize) * 100));
        onProgress?.(pct);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const headerOffset = Number(xhr.getResponseHeader('Upload-Offset'));
        const nextOffset =
          Number.isFinite(headerOffset) && headerOffset >= offset + chunk.size
            ? headerOffset
            : offset + chunk.size;
        resolve(nextOffset);
        return;
      }
      reject(new Error(`Ошибка передачи фрагмента видео (HTTP ${xhr.status}).`));
    };

    xhr.onerror = () => {
      reject(new Error('Сбой сети при загрузке видео в Kinescope.'));
    };

    xhr.send(chunk);
  });
}

async function queryTusOffset(endpoint: string, fallbackOffset: number): Promise<number> {
  try {
    const res = await fetch(endpoint, {
      method: 'HEAD',
      headers: { 'Tus-Resumable': '1.0.0' },
    });
    if (!res.ok) return fallbackOffset;
    const raw = Number(res.headers.get('Upload-Offset'));
    return Number.isFinite(raw) && raw >= 0 ? raw : fallbackOffset;
  } catch {
    return fallbackOffset;
  }
}

export async function uploadVideoToKinescope(params: {
  file: File;
  title: string;
  description?: string;
  onProgress?: (percent: number, stageText?: string) => void;
}): Promise<KinescopeUploadResult> {
  const { file, title, description = '', onProgress } = params;

  try {
    onProgress?.(2, 'Готовим загрузку в Kinescope...');
    const initRes = await fetch('/api/kinescope-upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        filename: file.name,
        filesize: file.size,
        title,
        description,
      }),
    });
    const initCt = initRes.headers.get('content-type') || '';
    if (!initCt.includes('application/json')) {
      return { ok: false, error: 'Сервер загрузки видео недоступен.' };
    }
    const initData = (await initRes.json()) as {
      ok?: boolean;
      videoId?: string;
      uploadEndpoint?: string;
      error?: string;
    };
    if (!initRes.ok || !initData.ok || !initData.videoId || !initData.uploadEndpoint) {
      return {
        ok: false,
        error: initData.error || 'Не удалось инициализировать загрузку в Kinescope.',
      };
    }

    const { videoId, uploadEndpoint } = initData;
    onProgress?.(5, 'Загружаем видео в Kinescope...');

    const chunkSize =
      file.size > 200 * 1024 * 1024 ? TUS_CHUNK_SIZE_LARGE_BYTES : TUS_CHUNK_SIZE_SMALL_BYTES;
    let offset = 0;
    while (offset < file.size) {
      const end = Math.min(file.size, offset + chunkSize);
      const chunk = file.slice(offset, end);

      let uploaded = false;
      let lastErr: Error | null = null;
      for (let attempt = 0; attempt < TUS_MAX_RETRIES && !uploaded; attempt++) {
        try {
          offset = await sendTusPatchChunk({
            endpoint: uploadEndpoint,
            chunk,
            offset,
            totalSize: file.size,
            onProgress: (pct) => onProgress?.(Math.max(5, pct), `Загрузка в Kinescope: ${pct}%`),
          });
          uploaded = true;
        } catch (err) {
          lastErr = err instanceof Error ? err : new Error('Ошибка загрузки');
          if (attempt < TUS_MAX_RETRIES - 1) {
            await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
            offset = await queryTusOffset(uploadEndpoint, offset);
          }
        }
      }

      if (!uploaded) {
        return {
          ok: false,
          error: lastErr?.message || 'Не удалось загрузить видео в Kinescope.',
        };
      }
    }

    onProgress?.(99, 'Получаем ссылку плеера...');
    await new Promise((r) => setTimeout(r, 450));

    let embedUrl = '';
    let playUrl = '';
    let status = 'processing';
    let posterUrl: string | undefined;

    try {
      const infoRes = await fetch(
        `/api/kinescope-upload?videoId=${encodeURIComponent(videoId)}`
      );
      if (infoRes.ok) {
        const info = (await infoRes.json()) as {
          ok?: boolean;
          embedUrl?: string;
          playUrl?: string;
          status?: string;
          posterUrl?: string;
        };
        if (info.ok) {
          embedUrl = info.embedUrl || '';
          playUrl = info.playUrl || '';
          status = info.status || 'processing';
          posterUrl = info.posterUrl;
        }
      }
    } catch {
      // Игнорируем временную задержку индексации — куратор сможет обновить статус в карточке
    }

    onProgress?.(100, 'Видео загружено в Kinescope');
    return {
      ok: true,
      videoId,
      embedUrl,
      playUrl,
      status,
      posterUrl,
    };
  } catch {
    return { ok: false, error: 'Сетевая ошибка при отправке видео в Kinescope.' };
  }
}

export async function createSubmissionOnServer(params: {
  id: string;
  memberTelegramId: string;
  memberName?: string;
  memberUsername?: string;
  type: 'diagnostic' | 'practice' | 'checkpoint' | 'point_b';
  disciplineId?: SkillId;
  lessonId?: string;
  weekNumber?: number;
  submittedAt?: string;
  videoTitle: string;
  videoSourceType: 'file' | 'link' | 'demo';
  videoUrl?: string;
  kinescopeVideoId?: string;
  kinescopeEmbedUrl?: string;
  kinescopePlayUrl?: string;
  kinescopeStatus?: string;
  posterUrl?: string;
  durationLabel?: string;
  memberComment: string;
}): Promise<PracticeSubmission | null> {
  try {
    const initData = getTelegramInitData();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (initData) headers['x-telegram-init-data'] = initData;

    const res = await fetch('/api/submissions', {
      method: 'POST',
      headers,
      body: JSON.stringify(params),
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return null;
    const data = (await res.json()) as { ok?: boolean; submission?: PracticeSubmission };
    return data.ok && data.submission ? data.submission : null;
  } catch {
    return null;
  }
}

export async function fetchSubmissionsFromServer(params: {
  scope: 'member' | 'curator';
  telegramId?: string;
}): Promise<PracticeSubmission[] | null> {
  try {
    const initData = getTelegramInitData();
    const username = getTelegramUsername();
    const headers: Record<string, string> = {};
    if (initData) headers['x-telegram-init-data'] = initData;
    if (username) headers['x-staff-username'] = username;
    if (activeStaffPasscode) headers['x-staff-code'] = activeStaffPasscode;
    if (activeStaffId) headers['x-staff-id'] = activeStaffId;

    const qs = new URLSearchParams({ scope: params.scope });
    if (params.telegramId) qs.set('telegramId', params.telegramId);

    const res = await fetch(`/api/submissions?${qs.toString()}`, { headers });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return null;
    const data = (await res.json()) as { ok?: boolean; submissions?: PracticeSubmission[] };
    return data.ok && Array.isArray(data.submissions) ? data.submissions : null;
  } catch {
    return null;
  }
}

export async function updateSubmissionOnServer(params: {
  submissionId: string;
  action: 'start_review' | 'review' | 'refresh_video';
  curatorName?: string;
  decision?: 'approved' | 'revision_needed' | 'more_video_needed';
  feedback?: string;
  structuredFeedback?: CuratorStructuredFeedback;
  timecodeNote?: string;
  videoId?: string;
}): Promise<PracticeSubmission | null> {
  try {
    const initData = getTelegramInitData();
    const username = getTelegramUsername();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (initData) headers['x-telegram-init-data'] = initData;
    if (username) headers['x-staff-username'] = username;
    if (activeStaffPasscode) headers['x-staff-code'] = activeStaffPasscode;
    if (activeStaffId) headers['x-staff-id'] = activeStaffId;

    const res = await fetch('/api/submissions', {
      method: 'PATCH',
      headers,
      body: JSON.stringify(params),
    });
    const ct = res.headers.get('content-type') || '';
    if (!res.ok || !ct.includes('application/json')) return null;
    const data = (await res.json()) as { ok?: boolean; submission?: PracticeSubmission };
    return data.ok && data.submission ? data.submission : null;
  } catch {
    return null;
  }
}
