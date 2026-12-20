import { loadAdminStore } from './_adminStore.mjs';
import type { AdminStoreData } from './_adminStore.d.ts';

interface VercelReq {
  query?: Record<string, string | string[] | undefined>;
}

interface VercelRes {
  setHeader?: (name: string, value: string) => void;
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
}

interface KinescopePlaybackPayload {
  hasVideo: boolean;
  provider: 'kinescope' | null;
  source?: 'kinescope_api' | 'fallback_embed';
  videoId?: string;
  embedUrl?: string;
  title?: string;
  status?: string;
  durationSeconds?: number;
  posterUrl?: string;
}

const DEFAULT_TEST_KINESCOPE_VIDEO = {
  videoId: '6c188475-761a-48e4-85b4-924de7663986',
  fallbackEmbedUrl: 'https://kinescope.io/embed/emc6FXqCmf4iy3gay2Uumw',
  fallbackTitle: '2190',
  fallbackDuration: 54.48,
};

const LESSON_KINESCOPE_MAP: Record<string, typeof DEFAULT_TEST_KINESCOPE_VIDEO> = {
  'tech-1': DEFAULT_TEST_KINESCOPE_VIDEO,
};

const playbackCache = new Map<
  string,
  { expiresAt: number; payload: KinescopePlaybackPayload }
>();

function readSingleQuery(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return String(value[0] ?? '').trim();
  return String(value ?? '').trim();
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader?.('Cache-Control', 'no-store');

  const lessonId = readSingleQuery(req.query?.lessonId);
  const slot = readSingleQuery(req.query?.slot);
  const isFirstSlot = slot === 'first';

  let mapping: typeof DEFAULT_TEST_KINESCOPE_VIDEO | undefined =
    LESSON_KINESCOPE_MAP[lessonId] ??
    (isFirstSlot ? DEFAULT_TEST_KINESCOPE_VIDEO : undefined);

  try {
    const adminStore: AdminStoreData = await loadAdminStore();
    const adminLesson = adminStore.lessons.find((l) => l.id === lessonId);
    if (adminLesson) {
      const rawId = (adminLesson.kinescopeVideoId || '').trim();
      const rawEmbed = (adminLesson.kinescopeEmbedUrl || '').trim();
      const isDirectUrl = rawId.startsWith('http://') || rawId.startsWith('https://');
      const resolvedEmbed = rawEmbed || (isDirectUrl ? rawId : '');
      const resolvedVideoId = !isDirectUrl && rawId ? rawId : mapping?.videoId || '';
      if (resolvedVideoId || resolvedEmbed) {
        mapping = {
          videoId: resolvedVideoId || `embed_${lessonId}`,
          fallbackEmbedUrl:
            resolvedEmbed || `https://kinescope.io/embed/${encodeURIComponent(resolvedVideoId)}`,
          fallbackTitle: adminLesson.title || 'Урок High Heels Club',
          fallbackDuration: (adminLesson.durationMinutes || 8) * 60,
        };
      }
    }
  } catch {
    // Fallback to static map if admin store is unreachable
  }

  if (!mapping) {
    res.status(200).json({ hasVideo: false, provider: null } satisfies KinescopePlaybackPayload);
    return;
  }

  const cached = playbackCache.get(mapping.videoId);
  if (cached && cached.expiresAt > Date.now()) {
    res.status(200).json(cached.payload);
    return;
  }

  const token = process.env.KINESCOPE_API_TOKEN?.trim();
  if (token) {
    try {
      const response = await fetch(
        `https://api.kinescope.io/v1/videos/${encodeURIComponent(mapping.videoId)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok) {
        const body = (await response.json()) as {
          data?: {
            id?: string;
            title?: string;
            status?: string;
            duration?: number;
            embed_link?: string;
            poster?: { original?: string };
          };
        };
        const data = body?.data;
        if (data) {
          const status = data.status || 'done';
          const payload: KinescopePlaybackPayload = {
            hasVideo: true,
            provider: 'kinescope',
            source: 'kinescope_api',
            videoId: data.id || mapping.videoId,
            embedUrl: data.embed_link || mapping.fallbackEmbedUrl,
            title: data.title || mapping.fallbackTitle,
            status,
            durationSeconds:
              typeof data.duration === 'number' ? data.duration : mapping.fallbackDuration,
            posterUrl: data.poster?.original || undefined,
          };
          const ttlMs = status === 'processing' ? 10_000 : 60_000;
          playbackCache.set(mapping.videoId, {
            expiresAt: Date.now() + ttlMs,
            payload,
          });
          res.status(200).json(payload);
          return;
        }
      }
    } catch {
      // Fall back safely without leaking token details.
    }
  }

  const fallbackPayload: KinescopePlaybackPayload = {
    hasVideo: true,
    provider: 'kinescope',
    source: 'fallback_embed',
    videoId: mapping.videoId,
    embedUrl: mapping.fallbackEmbedUrl,
    title: mapping.fallbackTitle,
    status: 'done',
    durationSeconds: mapping.fallbackDuration,
  };
  res.status(200).json(fallbackPayload);
}
