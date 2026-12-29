import {
  loadAdminStore,
  resolveStaffActor,
  saveAdminStore,
  upsertMemberProfile,
} from './_adminStore.mjs';
import { fetchKinescopeVideoInfo } from './_kinescopeSubmissions.mjs';
import { dispatchNotification } from './_notifications.mjs';
import {
  addSubmissionRecord,
  listSubmissions,
  loadSubmissionsStore,
  notifyCuratorTelegram,
  saveSubmissionsStore,
  updateSubmissionRecord,
} from './_submissionsStore.mjs';
import { normalizeTelegramId, verifyTelegramInitData } from './_subscriptionStore.mjs';

interface VercelReq {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
  body?: unknown;
}

interface VercelRes {
  setHeader?: (name: string, value: string) => void;
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
}

function readHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  key: string
): string {
  const val = headers?.[key] ?? headers?.[key.toLowerCase()];
  if (Array.isArray(val)) return String(val[0] ?? '').trim();
  return String(val ?? '').trim();
}

function readQuery(
  query: Record<string, string | string[] | undefined> | undefined,
  key: string
): string {
  const val = query?.[key];
  if (Array.isArray(val)) return String(val[0] ?? '').trim();
  return String(val ?? '').trim();
}

function resolveTelegramIdFromRequest(req: VercelReq, fallback?: unknown): string {
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const initData = readHeader(req.headers, 'x-telegram-init-data');
  if (botToken && initData) {
    const check = verifyTelegramInitData(initData, botToken);
    if (check.valid && check.telegramId) {
      return check.telegramId;
    }
  }
  return normalizeTelegramId(fallback);
}

function resolveStaffIdentityFromRequest(req: VercelReq): {
  staffCode: string;
  staffId: string;
  staffUsername: string;
} {
  const staffCode = readHeader(req.headers, 'x-staff-code');
  let staffId = readHeader(req.headers, 'x-staff-id');
  let staffUsername = readHeader(req.headers, 'x-staff-username');
  const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
  const initData = readHeader(req.headers, 'x-telegram-init-data');
  if (botToken && initData) {
    const check = verifyTelegramInitData(initData, botToken);
    if (check.valid) {
      if (check.telegramId) staffId = check.telegramId;
      if (check.user?.username) staffUsername = String(check.user.username).trim();
    }
  }
  return { staffCode, staffId, staffUsername };
}

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader?.('Cache-Control', 'no-store');
  const method = String(req.method || 'GET').toUpperCase();

  try {
    const store = await loadSubmissionsStore();

    if (method === 'GET') {
      const scope = readQuery(req.query, 'scope') === 'curator' ? 'curator' : 'member';
      if (scope === 'curator') {
        const { staffCode, staffId, staffUsername } = resolveStaffIdentityFromRequest(req);
        const enforced = process.env.ENFORCE_SUBSCRIPTION_GATE === 'true';
        if (enforced || staffCode) {
          const adminStore = await loadAdminStore();
          const actor = resolveStaffActor(adminStore, {
            passcode: staffCode,
            telegramId: staffId,
            username: staffUsername,
          });
          if (!actor) {
            res.status(401).json({
              ok: false,
              error: 'Требуется авторизация куратора или администратора.',
            });
            return;
          }
        }
      }
      const telegramId = resolveTelegramIdFromRequest(
        req,
        readQuery(req.query, 'telegramId')
      );
      const submissions = listSubmissions(store, { scope, telegramId });
      res.status(200).json({ ok: true, submissions });
      return;
    }

    const body =
      typeof req.body === 'object' && req.body !== null
        ? (req.body as Record<string, unknown>)
        : {};

    if (method === 'POST') {
      const telegramId = resolveTelegramIdFromRequest(req, body.memberTelegramId);
      const { store: nextStore, submission } = addSubmissionRecord(store, {
        id: typeof body.id === 'string' ? body.id : undefined,
        memberTelegramId: telegramId || 'tg_member',
        memberName: typeof body.memberName === 'string' ? body.memberName : 'Участница',
        memberUsername:
          typeof body.memberUsername === 'string' ? body.memberUsername : undefined,
        type:
          body.type === 'diagnostic' ||
          body.type === 'checkpoint' ||
          body.type === 'point_b'
            ? body.type
            : 'practice',
        disciplineId:
          typeof body.disciplineId === 'string' ? body.disciplineId : undefined,
        lessonId: typeof body.lessonId === 'string' ? body.lessonId : undefined,
        weekNumber: typeof body.weekNumber === 'number' ? body.weekNumber : undefined,
        submittedAt: typeof body.submittedAt === 'string' ? body.submittedAt : undefined,
        videoTitle: typeof body.videoTitle === 'string' ? body.videoTitle : 'Видео на проверку',
        videoSourceType:
          body.videoSourceType === 'link' || body.videoSourceType === 'demo'
            ? body.videoSourceType
            : 'file',
        videoUrl: typeof body.videoUrl === 'string' ? body.videoUrl : undefined,
        kinescopeVideoId:
          typeof body.kinescopeVideoId === 'string' ? body.kinescopeVideoId : undefined,
        kinescopeEmbedUrl:
          typeof body.kinescopeEmbedUrl === 'string' ? body.kinescopeEmbedUrl : undefined,
        kinescopePlayUrl:
          typeof body.kinescopePlayUrl === 'string' ? body.kinescopePlayUrl : undefined,
        kinescopeStatus:
          typeof body.kinescopeStatus === 'string' ? body.kinescopeStatus : undefined,
        posterUrl: typeof body.posterUrl === 'string' ? body.posterUrl : undefined,
        durationLabel:
          typeof body.durationLabel === 'string' ? body.durationLabel : '00:45',
        memberComment: typeof body.memberComment === 'string' ? body.memberComment : '',
      });

      await saveSubmissionsStore(nextStore, submission);

      // Гарантируем, что карточка участницы и статус Точки А / Б сразу видны куратору и админке
      try {
        const adminStore = await loadAdminStore();
        const statusPatch =
          submission.type === 'diagnostic'
            ? { pointAStatus: 'submitted' }
            : submission.type === 'point_b'
              ? { pointBStatus: 'submitted' }
              : {};
        const upserted = upsertMemberProfile(adminStore, {
          telegramId: submission.memberTelegramId,
          name: submission.memberName,
          username: submission.memberUsername,
          ...statusPatch,
        });
        await saveAdminStore(upserted.store);

        // Сообщение #3 участнице (дедуплицируется на день, чтобы при загрузке 2 видео Точки А ушло 1 раз)
        if (submission.type === 'diagnostic') {
          const dayKey = new Date().toISOString().slice(0, 10);
          void dispatchNotification({
            eventKey: `point_a_uploaded:${submission.memberTelegramId}:${dayKey}`,
            eventType: 'point_a_uploaded_member',
            telegramId: submission.memberTelegramId,
          }).catch(() => undefined);
        }

        const assignedCuratorId = upserted.member?.assignedCuratorId;
        const assignedCurator = assignedCuratorId
          ? upserted.store.curators.find((c) => c.id === assignedCuratorId)
          : undefined;
        if (assignedCurator?.telegramId) {
          const videoLabel =
            submission.type === 'diagnostic'
              ? 'Точка А'
              : submission.type === 'point_b'
                ? 'Точка Б'
                : submission.type === 'checkpoint'
                  ? `Контроль Нед. ${submission.weekNumber ?? 4}`
                  : 'Практика';
          void dispatchNotification({
            eventKey: `curator_new_video:${submission.id}`,
            eventType: 'curator_new_video',
            telegramId: assignedCurator.telegramId,
            context: {
              memberName: submission.memberName,
              videoLabel,
              videoTitle: submission.videoTitle,
              videoLink: submission.kinescopePlayUrl || submission.kinescopeEmbedUrl,
            },
          }).catch(() => undefined);
        }
      } catch {
        // Non-blocking sync to adminStore
      }

      void notifyCuratorTelegram(submission);
      res.status(200).json({ ok: true, submission });
      return;
    }

    if (method === 'PATCH') {
      const submissionId = typeof body.submissionId === 'string' ? body.submissionId.trim() : '';
      const action =
        body.action === 'start_review' ||
        body.action === 'refresh_video' ||
        body.action === 'review'
          ? body.action
          : 'review';

      if (action === 'start_review' || action === 'review') {
        const { staffCode, staffId, staffUsername } = resolveStaffIdentityFromRequest(req);
        const enforced = process.env.ENFORCE_SUBSCRIPTION_GATE === 'true';
        if (enforced || staffCode) {
          const adminStore = await loadAdminStore();
          const actor = resolveStaffActor(adminStore, {
            passcode: staffCode,
            telegramId: staffId,
            username: staffUsername,
          });
          if (!actor) {
            res.status(401).json({
              ok: false,
              error: 'Требуется авторизация куратора или администратора.',
            });
            return;
          }
        }
      }

      if (!submissionId) {
        res.status(400).json({ ok: false, error: 'Не указан submissionId.' });
        return;
      }

      let videoMeta:
        | { embedUrl?: string; playUrl?: string; status?: string; posterUrl?: string }
        | undefined;

      if (action === 'refresh_video') {
        const existing = store.submissions.find((s) => s.id === submissionId);
        const videoId =
          (typeof body.videoId === 'string' && body.videoId.trim()) ||
          existing?.kinescopeVideoId ||
          '';
        if (!videoId) {
          res.status(400).json({ ok: false, error: 'У этой работы нет videoId в Kinescope.' });
          return;
        }
        const info = await fetchKinescopeVideoInfo({ videoId });
        if (!info.ok) {
          res.status(info.statusCode || 502).json({ ok: false, error: info.error });
          return;
        }
        videoMeta = {
          embedUrl: info.embedUrl,
          playUrl: info.playUrl,
          status: info.status,
          posterUrl: info.posterUrl,
        };
      }

      const updated = updateSubmissionRecord(store, {
        submissionId,
        action,
        curatorName: typeof body.curatorName === 'string' ? body.curatorName : undefined,
        decision:
          body.decision === 'approved' ||
          body.decision === 'revision_needed' ||
          body.decision === 'more_video_needed'
            ? body.decision
            : undefined,
        feedback: typeof body.feedback === 'string' ? body.feedback : undefined,
        structuredFeedback:
          typeof body.structuredFeedback === 'object' && body.structuredFeedback !== null
            ? (body.structuredFeedback as {
                whatWorked: string;
                whatToImprove: string;
                nextStep: string;
              })
            : undefined,
        timecodeNote: typeof body.timecodeNote === 'string' ? body.timecodeNote : undefined,
        videoMeta,
      });

      if (!updated.found || !updated.submission) {
        res.status(404).json({ ok: false, error: 'Работа не найдена на сервере.' });
        return;
      }

      await saveSubmissionsStore(updated.store, updated.submission);

      if (action === 'review') {
        const sub = updated.submission;
        try {
          if (sub.type === 'diagnostic' || sub.type === 'point_b') {
            const adminStore = await loadAdminStore();
            const statusPatch =
              sub.type === 'diagnostic'
                ? { pointAStatus: sub.status }
                : { pointBStatus: sub.status };
            const synced = upsertMemberProfile(adminStore, {
              telegramId: sub.memberTelegramId,
              name: sub.memberName,
              ...statusPatch,
            });
            await saveAdminStore(synced.store);
          }

          const videoLabel =
            sub.type === 'diagnostic'
              ? 'Точки А'
              : sub.type === 'point_b'
                ? 'Точки Б'
                : sub.type === 'checkpoint'
                  ? `недели ${sub.weekNumber ?? 4}`
                  : 'практики';

          if (sub.status === 'more_video_needed') {
            void dispatchNotification({
              eventKey: `reupload:${sub.id}:${sub.updatedAtIso}`,
              eventType: 'video_reupload_requested',
              telegramId: sub.memberTelegramId,
              context: {
                videoLabel,
                reason: sub.curatorFeedback,
              },
            }).catch(() => undefined);
          } else if (sub.type === 'diagnostic' && sub.status === 'approved') {
            // Точка А состоит из 2 видео (Хореография + Импровизация).
            // Отправляем ОДНО сводное уведомление только после проверки последнего непроверенного видео Точки А.
            const normTarget = String(sub.memberTelegramId || '')
              .trim()
              .replace(/^tg_/i, '')
              .toLowerCase();
            const remainingUnreviewedDiag = updated.store.submissions.some(
              (item) =>
                String(item.memberTelegramId || '')
                  .trim()
                  .replace(/^tg_/i, '')
                  .toLowerCase() === normTarget &&
                item.type === 'diagnostic' &&
                (item.status === 'submitted' || item.status === 'in_review')
            );
            if (!remainingUnreviewedDiag) {
              const dayKey = new Date().toISOString().slice(0, 10);
              void dispatchNotification({
                eventKey: `point_a_approved:${normTarget}:${dayKey}`,
                eventType: 'route_confirmed',
                telegramId: sub.memberTelegramId,
              }).catch(() => undefined);
            }
          } else if (sub.status === 'approved' || sub.status === 'revision_needed') {
            void dispatchNotification({
              eventKey: `reviewed:${sub.id}:${sub.updatedAtIso}`,
              eventType: 'lesson_reviewed',
              telegramId: sub.memberTelegramId,
              context: {
                decision: sub.status,
                videoTitle: sub.videoTitle,
                videoLabel,
                reason: sub.curatorFeedback,
              },
            }).catch(() => undefined);
          }
        } catch {
          // Non-blocking notification / status sync
        }
      }

      res.status(200).json({ ok: true, submission: updated.submission });
      return;
    }

    res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    res.status(500).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Ошибка сервера очереди работ.',
    });
  }
}
