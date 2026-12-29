const MAX_UPLOAD_BYTES = 2 * 1024 * 1024 * 1024;
const SUBMISSIONS_FOLDER_NAME = 'Работы учениц (ДЗ и Точка А)';

/** @type {string | null} */
let cachedParentId = null;

/**
 * @param {{
 *   token: string;
 *   env?: Record<string, string | undefined>;
 *   fetchImpl?: typeof fetch;
 * }} params
 * @returns {Promise<string>}
 */
export async function resolveKinescopeSubmissionsParentId({
  token,
  env = process.env,
  fetchImpl = fetch,
}) {
  const configured = env?.KINESCOPE_SUBMISSIONS_PARENT_ID?.trim();
  if (configured) return configured;

  if (cachedParentId && fetchImpl === fetch) {
    return cachedParentId;
  }

  let projectId = '';
  try {
    const projectsRes = await fetchImpl('https://api.kinescope.io/v1/projects?per_page=10', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
    });
    if (projectsRes.ok) {
      const projectsJson = await projectsRes.json();
      const firstProject = Array.isArray(projectsJson?.data) ? projectsJson.data[0] : null;
      if (firstProject?.id) {
        projectId = String(firstProject.id).trim();
      }
    }
  } catch {
    return '';
  }

  if (!projectId) return '';

  let targetParentId = projectId;
  try {
    const foldersRes = await fetchImpl(
      `https://api.kinescope.io/v1/projects/${encodeURIComponent(projectId)}/folders?per_page=50`,
      {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
      }
    );
    if (foldersRes.ok) {
      const foldersJson = await foldersRes.json();
      const list = Array.isArray(foldersJson?.data) ? foldersJson.data : [];
      const existing = list.find(
        (f) => String(f?.name || '').trim() === SUBMISSIONS_FOLDER_NAME
      );
      if (existing?.id) {
        targetParentId = String(existing.id).trim();
      } else {
        const createRes = await fetchImpl(
          `https://api.kinescope.io/v1/projects/${encodeURIComponent(projectId)}/folders`,
          {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({ name: SUBMISSIONS_FOLDER_NAME }),
          }
        );
        if (createRes.ok) {
          const createdJson = await createRes.json();
          if (createdJson?.data?.id) {
            targetParentId = String(createdJson.data.id).trim();
          }
        }
      }
    }
  } catch {
    targetParentId = projectId;
  }

  if (fetchImpl === fetch && targetParentId) {
    cachedParentId = targetParentId;
  }
  return targetParentId;
}

/**
 * @param {import('./_kinescopeSubmissions.d.ts').InitKinescopeUploadInput} params
 * @returns {Promise<import('./_kinescopeSubmissions.d.ts').InitKinescopeUploadResult>}
 */
export async function initKinescopeTusUpload({
  filename,
  filesize,
  title = '',
  description = '',
  env = process.env,
  fetchImpl = fetch,
}) {
  const token = env?.KINESCOPE_API_TOKEN?.trim() || '';
  if (!token) {
    return {
      ok: false,
      statusCode: 503,
      error: 'KINESCOPE_API_TOKEN не настроен на сервере.',
    };
  }

  const cleanFilename = typeof filename === 'string' ? filename.trim() : '';
  const size = Number(filesize);
  if (!cleanFilename) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Не указано имя видеофайла.',
    };
  }
  if (!Number.isFinite(size) || size <= 0 || size > MAX_UPLOAD_BYTES) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Размер видео должен быть больше 0 и не превышать 2 ГБ.',
    };
  }

  const parentId = await resolveKinescopeSubmissionsParentId({ token, env, fetchImpl });
  if (!parentId) {
    return {
      ok: false,
      statusCode: 502,
      error: 'Не удалось определить проект в Kinescope для загрузки видео.',
    };
  }

  const cleanTitle =
    typeof title === 'string' && title.trim() ? title.trim() : cleanFilename;
  const cleanDescription = typeof description === 'string' ? description.trim() : '';

  let response;
  let body = null;
  try {
    response = await fetchImpl('https://uploader.kinescope.io/v2/init', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        type: 'video',
        parent_id: parentId,
        title: cleanTitle,
        filename: cleanFilename,
        filesize: size,
        ...(cleanDescription ? { description: cleanDescription } : {}),
      }),
    });
    const rawText = await response.text();
    if (rawText.trim()) {
      try {
        body = JSON.parse(rawText);
      } catch {
        body = null;
      }
    }
  } catch {
    return {
      ok: false,
      statusCode: 502,
      error: 'Не удалось подключиться к загрузчику Kinescope.',
    };
  }

  if (!response.ok) {
    const rawError =
      String(body?.error?.message || body?.message || '').trim() ||
      `Kinescope вернул ошибку (HTTP ${response.status}).`;
    return {
      ok: false,
      statusCode: response.status >= 400 ? response.status : 502,
      error: rawError.includes(token) ? 'Ошибка авторизации в Kinescope.' : rawError,
    };
  }

  const videoId = String(body?.data?.id || '').trim();
  const uploadEndpoint = String(body?.data?.endpoint || '').trim();
  if (!videoId || !uploadEndpoint) {
    return {
      ok: false,
      statusCode: 502,
      error: 'Kinescope не вернул ссылку для загрузки файла (endpoint).',
    };
  }

  return {
    ok: true,
    statusCode: 200,
    videoId,
    uploadEndpoint,
    parentId,
  };
}

/**
 * @param {{
 *   videoId: string;
 *   env?: Record<string, string | undefined>;
 *   fetchImpl?: typeof fetch;
 * }} params
 * @returns {Promise<import('./_kinescopeSubmissions.d.ts').KinescopeVideoInfoResult>}
 */
export async function fetchKinescopeVideoInfo({
  videoId,
  env = process.env,
  fetchImpl = fetch,
}) {
  const token = env?.KINESCOPE_API_TOKEN?.trim() || '';
  if (!token) {
    return {
      ok: false,
      statusCode: 503,
      error: 'KINESCOPE_API_TOKEN не настроен на сервере.',
    };
  }

  const cleanId = typeof videoId === 'string' ? videoId.trim() : '';
  if (!cleanId) {
    return {
      ok: false,
      statusCode: 400,
      error: 'Не указан videoId в Kinescope.',
    };
  }

  try {
    const res = await fetchImpl(
      `https://api.kinescope.io/v1/videos/${encodeURIComponent(cleanId)}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      }
    );
    if (!res.ok) {
      return {
        ok: false,
        statusCode: res.status >= 400 ? res.status : 502,
        error: `Не удалось получить статус видео из Kinescope (HTTP ${res.status}).`,
      };
    }
    const json = await res.json();
    const data = json?.data || {};
    return {
      ok: true,
      statusCode: 200,
      videoId: String(data.id || cleanId),
      status: String(data.status || 'processing'),
      embedUrl: String(data.embed_link || ''),
      playUrl: String(data.play_link || ''),
      title: String(data.title || ''),
      durationSeconds: typeof data.duration === 'number' ? data.duration : undefined,
      posterUrl: data.poster?.original ? String(data.poster.original) : undefined,
    };
  } catch {
    return {
      ok: false,
      statusCode: 502,
      error: 'Не удалось связаться с API Kinescope.',
    };
  }
}
