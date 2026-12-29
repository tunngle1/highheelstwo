import assert from 'node:assert/strict';
import {
  fetchKinescopeVideoInfo,
  initKinescopeTusUpload,
  listKinescopeVideos,
} from '../api/_kinescopeSubmissions.mjs';
import {
  addSubmissionRecord,
  createEmptySubmissionsStore,
  listSubmissions,
  updateSubmissionRecord,
} from '../api/_submissionsStore.mjs';

function test(name: string, fn: () => void | Promise<void>) {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      console.log(`PASS: ${name}`);
    })
    .catch((err) => {
      console.error(`FAIL: ${name}`);
      throw err;
    });
}

await test('Kinescope TUS upload init sends parent_id, filesize and protects Bearer token on error', async () => {
  const fakeToken = 'KINESCOPE_SECRET_SHOULD_NEVER_LEAK';
  let capturedInitUrl = '';
  let capturedInitAuth = '';
  let capturedBody: Record<string, unknown> = {};

  const okRes = await initKinescopeTusUpload({
    filename: 'point-a-dance.mp4',
    filesize: 12_450_000,
    title: 'Вика · Точка А',
    description: 'Тестовое видео',
    env: {
      KINESCOPE_API_TOKEN: fakeToken,
      KINESCOPE_SUBMISSIONS_PARENT_ID: 'proj-folder-uuid-123',
    },
    fetchImpl: (async (url: string, init?: RequestInit) => {
      capturedInitUrl = String(url);
      const headers = (init?.headers ?? {}) as Record<string, string>;
      capturedInitAuth = headers.Authorization || '';
      capturedBody = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            data: {
              id: 'vid-uuid-777',
              endpoint: 'https://eu-ams-uploader-1.kinescope.io/v2/upload/tus-token-999',
            },
          }),
      } as unknown as Response;
    }) as typeof fetch,
  });

  assert.equal(capturedInitUrl, 'https://uploader.kinescope.io/v2/init');
  assert.equal(capturedInitAuth, `Bearer ${fakeToken}`);
  assert.equal(capturedBody.parent_id, 'proj-folder-uuid-123');
  assert.equal(capturedBody.filesize, 12_450_000);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.videoId, 'vid-uuid-777');
  assert.equal(
    okRes.uploadEndpoint,
    'https://eu-ams-uploader-1.kinescope.io/v2/upload/tus-token-999'
  );

  const errRes = await initKinescopeTusUpload({
    filename: 'bad.mp4',
    filesize: 1024,
    env: {
      KINESCOPE_API_TOKEN: fakeToken,
      KINESCOPE_SUBMISSIONS_PARENT_ID: 'proj-folder-uuid-123',
    },
    fetchImpl: (async () =>
      ({
        ok: false,
        status: 401,
        text: async () =>
          JSON.stringify({
            error: { message: `Invalid token ${fakeToken}` },
          }),
      }) as unknown as Response) as typeof fetch,
  });
  assert.equal(errRes.ok, false);
  assert.equal(errRes.error?.includes(fakeToken), false);
});

await test('Kinescope video info returns embedUrl, playUrl, and processing/done status', async () => {
  const info = await fetchKinescopeVideoInfo({
    videoId: 'vid-uuid-777',
    env: { KINESCOPE_API_TOKEN: 'TEST_TOKEN' },
    fetchImpl: (async (url: string) => {
      assert.equal(url, 'https://api.kinescope.io/v1/videos/vid-uuid-777');
      return {
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            id: 'vid-uuid-777',
            status: 'done',
            embed_link: 'https://kinescope.io/embed/abc123',
            play_link: 'https://kinescope.io/abc123',
            duration: 54.4,
          },
        }),
      } as unknown as Response;
    }) as typeof fetch,
  });
  assert.equal(info.ok, true);
  assert.equal(info.status, 'done');
  assert.equal(info.embedUrl, 'https://kinescope.io/embed/abc123');
  assert.equal(info.playUrl, 'https://kinescope.io/abc123');
});

await test('Submissions queue handles student submission -> refresh_video -> curator review lifecycle', () => {
  let store = createEmptySubmissionsStore();
  const added = addSubmissionRecord(store, {
    id: 'sub-test-1',
    memberTelegramId: '777001',
    memberName: 'Вика',
    memberUsername: '@vika',
    type: 'diagnostic',
    videoTitle: 'dance-point-a.mp4',
    videoSourceType: 'file',
    kinescopeVideoId: 'vid-uuid-777',
    kinescopeStatus: 'processing',
    durationLabel: '00:52',
    memberComment: 'Первое видео Точки А',
  });
  store = added.store;
  assert.equal(added.submission.memberTelegramId, 'tg_777001');
  assert.equal(added.submission.status, 'submitted');

  const curatorQueue = listSubmissions(store, { scope: 'curator' });
  assert.equal(curatorQueue.length, 1);
  assert.equal(curatorQueue[0].kinescopeVideoId, 'vid-uuid-777');

  const refreshed = updateSubmissionRecord(store, {
    submissionId: 'sub-test-1',
    action: 'refresh_video',
    videoMeta: {
      status: 'done',
      embedUrl: 'https://kinescope.io/embed/abc123',
      playUrl: 'https://kinescope.io/abc123',
    },
  });
  assert.equal(refreshed.found, true);
  assert.equal(refreshed.submission?.kinescopeEmbedUrl, 'https://kinescope.io/embed/abc123');
  store = refreshed.store;

  const started = updateSubmissionRecord(store, {
    submissionId: 'sub-test-1',
    action: 'start_review',
    curatorName: 'Мария Громова',
  });
  assert.equal(started.submission?.status, 'in_review');
  store = started.store;

  const reviewed = updateSubmissionRecord(store, {
    submissionId: 'sub-test-1',
    action: 'review',
    curatorName: 'Мария Громова',
    decision: 'approved',
    feedback: 'Отлично!',
    structuredFeedback: {
      whatWorked: 'Чёткие линии',
      whatToImprove: 'Пауза',
      nextStep: 'Урок 1',
    },
  });
  assert.equal(reviewed.submission?.status, 'approved');
  assert.equal(
    listSubmissions(reviewed.store, { scope: 'member', telegramId: '777001' })[0].status,
    'approved'
  );
});

await test('Kinescope upload init supports >500 MB (750 MB) and rejects >2 GB', async () => {
  const okLarge = await initKinescopeTusUpload({
    filename: 'big-choreo.mp4',
    filesize: 750 * 1024 * 1024,
    title: 'Большое видео',
    env: {
      KINESCOPE_API_TOKEN: 'TEST_TOKEN',
      KINESCOPE_SUBMISSIONS_PARENT_ID: 'proj-folder-uuid-123',
    },
    fetchImpl: (async () =>
      ({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            data: { id: 'vid-big-1', endpoint: 'https://uploader.kinescope.io/v2/upload/big-1' },
          }),
      }) as unknown as Response) as typeof fetch,
  });
  assert.equal(okLarge.ok, true);
  assert.equal(okLarge.videoId, 'vid-big-1');

  const tooBig = await initKinescopeTusUpload({
    filename: 'huge.mp4',
    filesize: 3 * 1024 * 1024 * 1024,
    env: {
      KINESCOPE_API_TOKEN: 'TEST_TOKEN',
      KINESCOPE_SUBMISSIONS_PARENT_ID: 'proj-folder-uuid-123',
    },
  });
  assert.equal(tooBig.ok, false);
  assert.match(tooBig.error || '', /2 ГБ/);
});

await test('listKinescopeVideos maps videos cleanly and handles missing token', async () => {
  const missing = await listKinescopeVideos({ env: {} });
  assert.equal(missing.ok, false);
  assert.equal(missing.statusCode, 503);
  assert.deepEqual(missing.videos, []);

  const listed = await listKinescopeVideos({
    env: {
      KINESCOPE_API_TOKEN: 'TEST_TOKEN',
      KINESCOPE_SUBMISSIONS_PARENT_ID: 'folder-subs-1',
    },
    fetchImpl: (async () =>
      ({
        ok: true,
        status: 200,
        json: async () => ({
          data: [
            {
              id: 'vid-lesson-1',
              title: 'База шагов',
              description: 'Разбор баланса',
              duration: 540,
              status: 'done',
              embed_link: 'https://kinescope.io/embed/vid-lesson-1',
              play_link: 'https://kinescope.io/vid-lesson-1',
              folder_id: 'folder-lessons-1',
              poster: { original: 'https://cdn.example/poster.jpg' },
            },
          ],
        }),
      }) as unknown as Response) as typeof fetch,
  });
  assert.equal(listed.ok, true);
  assert.equal(listed.submissionsFolderId, 'folder-subs-1');
  assert.equal(listed.videos.length, 1);
  assert.equal(listed.videos[0].videoId, 'vid-lesson-1');
  assert.equal(listed.videos[0].title, 'База шагов');
  assert.equal(listed.videos[0].durationSeconds, 540);
  assert.equal(listed.videos[0].posterUrl, 'https://cdn.example/poster.jpg');
});

console.log('ALL KINESCOPE & SUBMISSIONS PIPELINE TESTS PASSED');
