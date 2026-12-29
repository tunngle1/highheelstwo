import {
  addCurator,
  assertCuratorMemberAccess,
  assertRole,
  assignMemberChatLinks,
  assignMemberToCurator,
  autoDistributeMemberChats,
  deleteLesson,
  getCuratorWorkload,
  listMembersForActor,
  loadAdminStore,
  normalizeStaffTgId,
  reconcileStaffIdentity,
  resolveStaffActor,
  saveAdminStore,
  setStaffRole,
  updateAppSettings,
  updateChatSettings,
  upsertLesson,
  upsertMemberProfile,
} from './_adminStore.mjs';
import type { AdminLessonEntry, AdminStoreData, StaffRole } from './_adminStore.d.ts';
import type { SubscriptionStoreData } from './_subscriptionStore.d.ts';
import { listKinescopeVideos } from './_kinescopeSubmissions.mjs';
import { loadMetricsStore, saveMetricsStore } from './_metricsStore.mjs';
import {
  dispatchNotification,
  listNotificationLog,
  runScheduledNotifications,
  sendDirectTelegramMessage,
} from './_notifications.mjs';
import { hasPostgresConfig } from './_pgStore.mjs';
import { loadSubmissionsStore, saveSubmissionsStore, updateSubmissionRecord } from './_submissionsStore.mjs';
import { syncMemberChannelAccess } from './_telegramChannel.mjs';
import {
  applyManualAccessOverride,
  listUnmatchedPayments,
  listWebhookLogs,
  loadSubscriptionStore,
  resolveEffectiveStatus,
  saveSubscriptionStore,
  verifyTelegramInitData,
} from './_subscriptionStore.mjs';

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

export default async function handler(req: VercelReq, res: VercelRes) {
  res.setHeader?.('Cache-Control', 'no-store');
  const method = String(req.method || 'GET').toUpperCase();
  const body =
    typeof req.body === 'object' && req.body !== null
      ? (req.body as Record<string, unknown>)
      : {};

  try {
    let adminStore: AdminStoreData = await loadAdminStore();
    const staffCode = readHeader(req.headers, 'x-staff-code') || String(body.passcode ?? '').trim();
    const rawStaffId = readHeader(req.headers, 'x-staff-id') || String(body.staffTelegramId ?? '').trim();
    const rawStaffUsername =
      readHeader(req.headers, 'x-staff-username') || String(body.staffUsername ?? '').trim();

    let resolvedStaffId = rawStaffId;
    let resolvedStaffUsername = rawStaffUsername;
    const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
    const initData = readHeader(req.headers, 'x-telegram-init-data');
    if (botToken && initData) {
      const check = verifyTelegramInitData(initData, botToken);
      if (check.valid) {
        if (check.telegramId) resolvedStaffId = check.telegramId;
        if (check.user?.username) resolvedStaffUsername = String(check.user.username).trim();
      }
    }

    const actor = resolveStaffActor(adminStore, {
      passcode: staffCode,
      telegramId: resolvedStaffId,
      username: resolvedStaffUsername,
    });
    if (actor && resolvedStaffId && /^tg_\d+$/.test(resolvedStaffId)) {
      const reconciled = reconcileStaffIdentity(adminStore, {
        telegramId: resolvedStaffId,
        username: resolvedStaffUsername,
      });
      if (reconciled.changed) {
        adminStore = reconciled.store;
        await saveAdminStore(adminStore).catch(() => {});
      }
    }

    if (method === 'GET') {
      const resource = readQuery(req.query, 'resource') || 'overview';

      // Публичный каталог опубликованных уроков для участниц (без черновиков)
      if (resource === 'lessons' && !actor) {
        const published = adminStore.lessons.filter((l) => l.publishStatus === 'published');
        res.status(200).json({ ok: true, lessons: published });
        return;
      }

      // Публичный эндпоинт ссылок чатов и синхронизированных оценок/уровня для конкретной участницы
      if (resource === 'member_chats') {
        const tgId = readQuery(req.query, 'telegramId');
        const normTg = normalizeStaffTgId(tgId);
        const member = normTg
          ? adminStore.members.find((m) => normalizeStaffTgId(m.telegramId) === normTg)
          : undefined;
        const defaultCurator = adminStore.curators[0];
        const clubChannelLink =
          member?.clubChannelLink ||
          adminStore.chatSettings?.clubChannelLink ||
          'https://t.me/+TysMDnO3WbozOGMy';
        res.status(200).json({
          ok: true,
          curatorName: member?.assignedCuratorName || defaultCurator?.name || 'Куратор клуба',
          curatorChatLink:
            member?.curatorChatLink ||
            defaultCurator?.telegramChatLink ||
            'https://t.me/kkulakova_bot',
          clubChannelLink,
          pointAStatus: member?.pointAStatus,
          pointBStatus: member?.pointBStatus,
          routeStatus: member?.routeStatus,
          expertScores: member?.expertScores,
          pointBScores: member?.pointBScores,
          overrideLevel: member?.overrideLevel,
          priorityOrder: member?.priorityOrder,
          levelOverrides: member?.levelOverrides,
          diagnosticUpdatedAtIso: member?.diagnosticUpdatedAtIso,
        });
        return;
      }

      if (!actor) {
        res.status(401).json({ ok: false, error: 'Требуется авторизация сотрудника.' });
        return;
      }

      if (resource === 'lessons') {
        const includeDrafts =
          actor.role === 'admin' || actor.role === 'owner' || actor.role === 'tech';
        const lessons = includeDrafts
          ? adminStore.lessons
          : adminStore.lessons.filter((l) => l.publishStatus === 'published');
        res.status(200).json({ ok: true, lessons });
        return;
      }

      if (resource === 'kinescope_unassigned') {
        assertRole(actor, ['admin', 'owner', 'tech']);
        const [kRes, submissionsStore] = await Promise.all([
          listKinescopeVideos({ perPage: 100 }),
          loadSubmissionsStore(),
        ]);
        if (!kRes.ok) {
          res.status(kRes.statusCode || 502).json({
            ok: false,
            videos: [],
            error: kRes.error || 'Не удалось получить видео из Kinescope.',
          });
          return;
        }
        const assignedIds = new Set<string>();
        for (const l of adminStore.lessons) {
          if (l.kinescopeVideoId?.trim()) assignedIds.add(l.kinescopeVideoId.trim());
          const embedMatch = String(l.kinescopeEmbedUrl || '').match(/kinescope\.io\/embed\/([^/?#]+)/i);
          if (embedMatch?.[1]) assignedIds.add(decodeURIComponent(embedMatch[1]));
        }
        for (const s of submissionsStore.submissions) {
          if (s.kinescopeVideoId?.trim()) assignedIds.add(s.kinescopeVideoId.trim());
        }
        const unassigned = kRes.videos.filter((v) => {
          if (assignedIds.has(v.videoId)) return false;
          if (kRes.submissionsFolderId && v.folderId === kRes.submissionsFolderId) return false;
          if (/·\s*Точка\s*[АБ]\s*·/i.test(v.title)) return false;
          return true;
        });
        res.status(200).json({ ok: true, videos: unassigned });
        return;
      }

      const subStore: SubscriptionStoreData = await loadSubscriptionStore();
      const submissionsStore = await loadSubmissionsStore();

      // Гарантируем, что для каждой загруженной работы есть карточка участницы в adminStore
      const existingMemberIds = new Set(
        adminStore.members.map((m) => normalizeStaffTgId(m.telegramId))
      );
      let memberStubsAdded = false;
      for (const sub of submissionsStore.submissions) {
        const normSubTg = normalizeStaffTgId(sub.memberTelegramId);
        if (!normSubTg || existingMemberIds.has(normSubTg)) continue;
        const statusPatch =
          sub.type === 'diagnostic'
            ? { pointAStatus: sub.status }
            : sub.type === 'point_b'
              ? { pointBStatus: sub.status }
              : {};
        const upserted = upsertMemberProfile(adminStore, {
          telegramId: sub.memberTelegramId,
          name: sub.memberName || 'Участница',
          username: sub.memberUsername,
          ...statusPatch,
        });
        adminStore = upserted.store;
        existingMemberIds.add(normSubTg);
        memberStubsAdded = true;
      }
      if (memberStubsAdded) {
        await saveAdminStore(adminStore).catch(() => {});
      }

      const searchQuery = readQuery(req.query, 'q');
      const members = listMembersForActor(adminStore, actor, searchQuery).map((m) => {
        const normMemberTg = normalizeStaffTgId(m.telegramId);
        const sub = subStore.records.find(
          (r) => normalizeStaffTgId(r.telegramId) === normMemberTg
        );
        return {
          ...m,
          subscription: sub
            ? {
                status: resolveEffectiveStatus(sub),
                orderId: sub.orderId ?? null,
                gcUserId: sub.gcUserId ?? null,
                lastEvent: sub.lastEvent ?? null,
                lastPaymentFailedAtIso: sub.lastPaymentFailedAtIso ?? null,
                updatedAtIso: sub.updatedAtIso ?? null,
                paidPeriodStartIso: sub.paidPeriodStartIso ?? null,
                paidUntilIso: sub.paidUntilIso ?? null,
                accessUntilIso: sub.accessUntilIso ?? null,
                nextBillingIso: sub.nextBillingIso ?? null,
                autoRenewStatus: sub.autoRenewStatus ?? 'unknown',
                manualAccessOverride: sub.manualAccessOverride ?? null,
              }
            : null,
        };
      });

      if (resource === 'members') {
        res.status(200).json({ ok: true, role: actor.role, members });
        return;
      }

      if (resource === 'curators') {
        assertRole(actor, ['admin', 'owner', 'tech']);
        res.status(200).json({
          ok: true,
          curators: adminStore.curators,
          workload: getCuratorWorkload(adminStore, submissionsStore.submissions),
        });
        return;
      }

      if (resource === 'unmatched') {
        assertRole(actor, ['admin', 'owner', 'tech']);
        res.status(200).json({ ok: true, unmatchedPayments: listUnmatchedPayments(subStore) });
        return;
      }

      if (resource === 'notifications') {
        assertRole(actor, ['admin', 'owner', 'tech']);
        const notifications = await listNotificationLog();
        res.status(200).json({ ok: true, notifications });
        return;
      }

      // Overview (role-scoped)
      const isAdminOrOwner =
        actor.role === 'admin' || actor.role === 'owner' || actor.role === 'tech';
      const isTechActor = actor.role === 'tech';
      const canManageRoles = actor.role === 'owner' || actor.role === 'tech';
      const visibleMemberIds = new Set(members.map((m) => normalizeStaffTgId(m.telegramId)));
      const scopedSubmissions = submissionsStore.submissions.filter(
        (s) => isAdminOrOwner || visibleMemberIds.has(normalizeStaffTgId(s.memberTelegramId))
      );

      let techDiagnostics: Record<string, unknown> | undefined;
      if (isTechActor) {
        const [notifications, metricsStore] = await Promise.all([
          listNotificationLog().catch(() => []),
          loadMetricsStore().catch(() => ({ events: [] })),
        ]);
        const recentErrors = (metricsStore.events || [])
          .filter(
            (ev: { eventType?: string }) =>
              ev.eventType === 'action_error' || ev.eventType === 'error_logged'
          )
          .slice(0, 20);
        const activeSubsCount = subStore.records.filter(
          (r) => resolveEffectiveStatus(r) === 'active'
        ).length;
        const pendingSubsCount = submissionsStore.submissions.filter(
          (s) => s.status === 'submitted' || s.status === 'in_review'
        ).length;
        techDiagnostics = {
          storageBackend: hasPostgresConfig() ? 'postgres' : 'local_json',
          serverTimeIso: new Date().toISOString(),
          nodeVersion: process.version,
          envFlags: {
            databaseUrl: Boolean(process.env.DATABASE_URL?.trim()),
            telegramBotToken: Boolean(process.env.TELEGRAM_BOT_TOKEN?.trim()),
            getcourseApiKey: Boolean(process.env.GETCOURSE_API_KEY?.trim()),
            getcourseWebhookSecret: Boolean(process.env.GETCOURSE_WEBHOOK_SECRET?.trim()),
            kinescopeApiToken: Boolean(process.env.KINESCOPE_API_TOKEN?.trim()),
            kinescopeProjectId: Boolean(
              process.env.KINESCOPE_PROJECT_ID?.trim() ||
                process.env.KINESCOPE_SUBMISSIONS_PARENT_ID?.trim()
            ),
            enforceSubscription: process.env.ENFORCE_SUBSCRIPTION_GATE === 'true',
            enforceCohortStart: process.env.ENFORCE_COHORT_START !== 'false',
            studentTestAccessEnv: process.env.ENABLE_STUDENT_TEST_ACCESS === 'true',
          },
          counts: {
            members: adminStore.members.length,
            curators: adminStore.curators.length,
            staff: adminStore.staff.length,
            lessonsPublished: adminStore.lessons.filter((l) => l.publishStatus === 'published')
              .length,
            lessonsDraft: adminStore.lessons.filter((l) => l.publishStatus === 'draft').length,
            submissionsTotal: submissionsStore.submissions.length,
            submissionsPending: pendingSubsCount,
            subscriptionsTotal: subStore.records.length,
            subscriptionsActive: activeSubsCount,
            unmatchedPayments: listUnmatchedPayments(subStore).length,
            notificationsSent: notifications.filter((n: { status?: string }) => n.status === 'sent').length,
            notificationsFailed: notifications.filter((n: { status?: string }) => n.status === 'failed').length,
            errorEvents: (metricsStore.events || []).filter(
              (ev: { eventType?: string }) =>
                ev.eventType === 'action_error' || ev.eventType === 'error_logged'
            ).length,
          },
          recentNotifications: notifications.slice(0, 30),
          recentErrors,
        };
      }

      const appSettings = {
        studentTestAccessEnabled: Boolean(
          adminStore.appSettings?.studentTestAccessEnabled ||
            process.env.ENABLE_STUDENT_TEST_ACCESS === 'true'
        ),
      };

      res.status(200).json({
        ok: true,
        actor,
        members,
        submissions: scopedSubmissions,
        curators: isAdminOrOwner ? adminStore.curators : [],
        workload: isAdminOrOwner
          ? getCuratorWorkload(adminStore, submissionsStore.submissions)
          : [],
        staff: canManageRoles ? adminStore.staff : [],
        lessons: isAdminOrOwner
          ? adminStore.lessons
          : adminStore.lessons.filter((l) => l.publishStatus === 'published'),
        chatSettings: isAdminOrOwner ? adminStore.chatSettings : undefined,
        appSettings,
        techDiagnostics,
        unmatchedPayments: isAdminOrOwner ? listUnmatchedPayments(subStore) : [],
        webhookLogs: isTechActor ? listWebhookLogs(subStore) : [],
      });
      return;
    }

    if (method === 'POST') {
      const action = String(body.action || '').trim();

      if (action === 'auth') {
        if (!actor) {
          res.status(401).json({ ok: false, error: 'Неверный код доступа сотрудника.' });
          return;
        }
        res.status(200).json({ ok: true, actor });
        return;
      }

      if (action === 'upsert_member') {
        const tgId = String(body.telegramId ?? '').trim();
        if (!tgId) {
          res.status(400).json({ ok: false, error: 'Не указан telegramId.' });
          return;
        }
        const updated = upsertMemberProfile(adminStore, {
          telegramId: tgId,
          name: typeof body.name === 'string' ? body.name : undefined,
          username: typeof body.username === 'string' ? body.username : undefined,
          email: typeof body.email === 'string' ? body.email : undefined,
          goalLabel: typeof body.goalLabel === 'string' ? body.goalLabel : undefined,
          directionId: typeof body.directionId === 'string' ? body.directionId : undefined,
          supportPreference:
            body.supportPreference === 'self_paced' || body.supportPreference === 'support'
              ? body.supportPreference
              : undefined,
          pointAStatus: typeof body.pointAStatus === 'string' ? body.pointAStatus : undefined,
          pointBStatus: typeof body.pointBStatus === 'string' ? body.pointBStatus : undefined,
          routeStatus: typeof body.routeStatus === 'string' ? body.routeStatus : undefined,
          routeSummary: typeof body.routeSummary === 'string' ? body.routeSummary : undefined,
          initialScores:
            typeof body.initialScores === 'object' && body.initialScores !== null
              ? (body.initialScores as Record<string, number>)
              : undefined,
          calculatedLevel:
            body.calculatedLevel === 1 || body.calculatedLevel === 2 || body.calculatedLevel === 3
              ? (body.calculatedLevel as 1 | 2 | 3)
              : undefined,
          selectedLevel:
            body.selectedLevel === 1 || body.selectedLevel === 2 || body.selectedLevel === 3
              ? (body.selectedLevel as 1 | 2 | 3)
              : undefined,
        });
        await saveAdminStore(updated.store);
        res.status(200).json({ ok: true, member: updated.member });
        return;
      }

      if (!actor) {
        res.status(401).json({ ok: false, error: 'Требуется авторизация сотрудника.' });
        return;
      }

      if (action === 'manual_access') {
        assertRole(actor, ['admin', 'owner', 'tech']);
        const tgId = String(body.memberTelegramId ?? body.telegramId ?? '').trim();
        const mode = body.mode === 'revoke' ? 'revoke' : 'grant';
        const untilIso = typeof body.untilIso === 'string' ? body.untilIso : null;
        const note = typeof body.note === 'string' ? body.note : '';
        const subStore: SubscriptionStoreData = await loadSubscriptionStore();
        const { store: nextSubStore, record } = applyManualAccessOverride(subStore, {
          telegramId: tgId,
          mode,
          untilIso,
          actorId: actor.telegramId,
          note,
        });
        await saveSubscriptionStore(nextSubStore, record);
        const channelResult = await syncMemberChannelAccess({
          action: mode === 'grant' ? 'grant' : 'revoke',
          telegramId: record.telegramId || tgId,
          memberName: typeof body.name === 'string' ? body.name.trim() : record.name,
          adminStore,
        }).catch(() => null);
        if (mode === 'grant') {
          const memberName =
            typeof body.name === 'string' && body.name.trim() ? body.name.trim() : undefined;
          const synced = upsertMemberProfile(adminStore, {
            telegramId: record.telegramId || tgId,
            ...(memberName ? { name: memberName } : {}),
            ...(channelResult?.inviteLink ? { clubChannelLink: channelResult.inviteLink } : {}),
          });
          await saveAdminStore(synced.store);
        }
        res.status(200).json({
          ok: true,
          record,
          effectiveStatus: resolveEffectiveStatus(record),
          channelInviteLink: channelResult?.inviteLink || null,
        });
        return;
      }

      if (action === 'add_curator') {
        const resCur = addCurator(adminStore, actor, {
          id: typeof body.id === 'string' ? body.id : undefined,
          name: String(body.name ?? ''),
          telegramId: typeof body.telegramId === 'string' ? body.telegramId : undefined,
          telegramChatLink:
            typeof body.telegramChatLink === 'string' ? body.telegramChatLink : undefined,
        });
        await saveAdminStore(resCur.store);
        res.status(200).json({ ok: true, curator: resCur.curator });
        return;
      }

      if (action === 'assign_curator') {
        const resAssign = assignMemberToCurator(adminStore, actor, {
          memberTelegramId: String(body.memberTelegramId ?? ''),
          curatorId: String(body.curatorId ?? ''),
          curatorChatLink:
            typeof body.curatorChatLink === 'string' ? body.curatorChatLink : undefined,
        });
        await saveAdminStore(resAssign.store);
        res.status(200).json({ ok: true, member: resAssign.member });
        return;
      }

      if (action === 'update_chat_settings') {
        const resSettings = updateChatSettings(adminStore, actor, {
          clubChannelLink:
            typeof body.clubChannelLink === 'string' ? body.clubChannelLink : undefined,
          clubChannelChatId:
            typeof body.clubChannelChatId === 'string' ? body.clubChannelChatId : undefined,
          autoManageChannelAccess:
            typeof body.autoManageChannelAccess === 'boolean'
              ? body.autoManageChannelAccess
              : undefined,
          curatorChatPool: Array.isArray(body.curatorChatPool)
            ? (body.curatorChatPool as Array<{ id: string; title: string; link: string; curatorId?: string }>)
            : undefined,
          autoDistributeEnabled:
            typeof body.autoDistributeEnabled === 'boolean'
              ? body.autoDistributeEnabled
              : undefined,
        });
        await saveAdminStore(resSettings.store);
        res.status(200).json({ ok: true, chatSettings: resSettings.chatSettings });
        return;
      }

      if (action === 'assign_member_chats') {
        const resChats = assignMemberChatLinks(adminStore, actor, {
          memberTelegramId: String(body.memberTelegramId ?? ''),
          curatorChatLink:
            typeof body.curatorChatLink === 'string' ? body.curatorChatLink : undefined,
          clubChannelLink:
            typeof body.clubChannelLink === 'string' ? body.clubChannelLink : undefined,
        });
        await saveAdminStore(resChats.store);
        res.status(200).json({ ok: true, member: resChats.member });
        return;
      }

      if (action === 'auto_distribute_chats') {
        const resDist = autoDistributeMemberChats(adminStore, actor, {
          onlyUnassigned: Boolean(body.onlyUnassigned),
        });
        await saveAdminStore(resDist.store);
        res.status(200).json({ ok: true, updatedCount: resDist.updatedCount });
        return;
      }

      if (action === 'upsert_lesson') {
        const lessonRes = upsertLesson(adminStore, actor, {
          id: typeof body.id === 'string' && body.id.trim() ? body.id.trim() : undefined,
          skillId: typeof body.skillId === 'string' ? body.skillId : undefined,
          internalLevel:
            body.internalLevel === 1 || body.internalLevel === 2 || body.internalLevel === 3
              ? body.internalLevel
              : undefined,
          title: typeof body.title === 'string' ? body.title : undefined,
          description: typeof body.description === 'string' ? body.description : undefined,
          benefit: typeof body.benefit === 'string' ? body.benefit : undefined,
          durationMinutes:
            body.durationMinutes !== undefined ? Number(body.durationMinutes) : undefined,
          instruction: typeof body.instruction === 'string' ? body.instruction : undefined,
          coverUrl: typeof body.coverUrl === 'string' ? body.coverUrl : undefined,
          kinescopeVideoId:
            typeof body.kinescopeVideoId === 'string' ? body.kinescopeVideoId : undefined,
          kinescopeEmbedUrl:
            typeof body.kinescopeEmbedUrl === 'string' ? body.kinescopeEmbedUrl : undefined,
          publishStatus:
            body.publishStatus === 'draft' || body.publishStatus === 'published'
              ? body.publishStatus
              : undefined,
          accessType:
            body.accessType === 'bonus' ||
            body.accessType === 'route' ||
            body.accessType === 'choreography'
              ? body.accessType
              : undefined,
        } as Partial<AdminLessonEntry> & { id?: string });
        await saveAdminStore(lessonRes.store);
        res.status(200).json({ ok: true, lesson: lessonRes.lesson });
        return;
      }

      if (action === 'delete_lesson') {
        const deleted = deleteLesson(adminStore, actor, String(body.lessonId ?? body.id ?? ''));
        await saveAdminStore(deleted.store);
        res.status(200).json({ ok: true, deletedId: deleted.deletedId });
        return;
      }

      if (action === 'set_staff_role') {
        const role = String(body.role ?? 'member') as StaffRole;
        const resRole = setStaffRole(adminStore, actor, {
          telegramId: String(body.telegramId ?? ''),
          name: String(body.name ?? ''),
          username: typeof body.username === 'string' ? body.username : undefined,
          role,
          curatorId: typeof body.curatorId === 'string' ? body.curatorId : undefined,
          curatorChatLink:
            typeof body.curatorChatLink === 'string' ? body.curatorChatLink : undefined,
        });
        await saveAdminStore(resRole.store);
        res.status(200).json({ ok: true, entry: resRole.entry });
        return;
      }

      if (action === 'update_app_settings') {
        const resApp = updateAppSettings(adminStore, actor, {
          studentTestAccessEnabled:
            typeof body.studentTestAccessEnabled === 'boolean'
              ? body.studentTestAccessEnabled
              : undefined,
        });
        await saveAdminStore(resApp.store);
        res.status(200).json({ ok: true, appSettings: resApp.appSettings });
        return;
      }

      if (action === 'setup_telegram_webhook') {
        assertRole(actor, ['owner', 'tech']);
        const botToken = process.env.TELEGRAM_BOT_TOKEN?.trim() || '';
        if (!botToken) {
          res.status(503).json({ ok: false, error: 'TELEGRAM_BOT_TOKEN не задан на сервере.' });
          return;
        }
        const origin = String(body.origin || '').trim().replace(/\/$/, '');
        if (!origin.startsWith('https://')) {
          res.status(400).json({ ok: false, error: 'Нужен https:// адрес сервера для вебхука.' });
          return;
        }
        const webhookUrl = `${origin}/api/telegram-webhook`;
        const webhookSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim() || '';
        const tgRes = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: webhookUrl,
            allowed_updates: ['message'],
            ...(webhookSecret ? { secret_token: webhookSecret } : {}),
          }),
        });
        const tgData = (await tgRes.json().catch(() => ({}))) as { ok?: boolean; description?: string };
        if (!tgRes.ok || !tgData.ok) {
          res.status(502).json({
            ok: false,
            error: tgData.description || 'Telegram отклонил установку вебхука.',
          });
          return;
        }
        res.status(200).json({ ok: true, webhookUrl });
        return;
      }

      if (action === 'run_scheduled_notifications') {
        assertRole(actor, ['owner', 'tech']);
        const subStore: SubscriptionStoreData = await loadSubscriptionStore();
        const summary = await runScheduledNotifications({
          subscriptions: subStore.records,
          members: adminStore.members,
          adminStore,
          resolveEffectiveStatus: (r, now) =>
            resolveEffectiveStatus(r as Parameters<typeof resolveEffectiveStatus>[0], now),
        });
        res.status(200).json({ ok: true, summary });
        return;
      }

      if (action === 'send_test_notification') {
        assertRole(actor, ['owner', 'tech']);
        const allowedEvents = new Set([
          'welcome',
          'payment_confirmed',
          'point_a_uploaded_member',
          'route_confirmed',
          'video_reupload_requested',
          'point_b_due',
          'upcoming_autocharge',
          'autorenew_disabled',
          'renewal_confirmed',
          'access_ended',
        ]);
        const eventType = String(body.eventType || 'welcome').trim();
        if (!allowedEvents.has(eventType)) {
          res.status(400).json({ ok: false, error: 'Неизвестный тип уведомления.' });
          return;
        }
        const targetTgId = String(body.telegramId || actor.telegramId || '').trim();
        if (!targetTgId) {
          res.status(400).json({ ok: false, error: 'Укажите Telegram ID получателя.' });
          return;
        }
        const result = await dispatchNotification({
          eventKey: `test:${eventType}:${targetTgId}:${Date.now()}`,
          eventType: eventType as Parameters<typeof dispatchNotification>[0]['eventType'],
          telegramId: targetTgId,
          context: {
            memberName: String(body.memberName || actor.name || 'Участница').trim(),
            accessUntilLabel: '1 марта 2027',
            clubChannelUrl: adminStore.chatSettings?.clubChannelLink,
          },
        });
        res.status(200).json({
          ok: result.sent,
          status: result.entry.status,
          error: result.error || result.skippedReason || null,
        });
        return;
      }

      if (action === 'broadcast_message') {
        assertRole(actor, ['admin', 'owner', 'tech']);
        const text = String(body.text || '').trim();
        const audienceRaw = String(body.audience || 'active').trim();
        const audience =
          audienceRaw === 'all' ||
          audienceRaw === 'waiting_point_a' ||
          audienceRaw === 'test_self'
            ? audienceRaw
            : 'active';
        const includeClubButton = body.includeClubButton !== false;
        const dryRun = Boolean(body.dryRun);

        if (!dryRun && !text) {
          res.status(400).json({ ok: false, error: 'Введите текст сообщения для рассылки.' });
          return;
        }
        if (text.length > 4000) {
          res.status(400).json({
            ok: false,
            error: 'Текст сообщения не должен превышать 4000 символов (лимит Telegram).',
          });
          return;
        }

        const subStore: SubscriptionStoreData = await loadSubscriptionStore();
        const recipientSet = new Set<string>();
        const addNumericId = (raw?: string | null) => {
          const clean = String(raw || '')
            .replace(/^tg_/i, '')
            .trim();
          if (/^\d{5,}$/.test(clean)) recipientSet.add(clean);
        };

        if (audience === 'test_self') {
          addNumericId(actor.telegramId);
        } else if (audience === 'active') {
          for (const rec of subStore.records || []) {
            if (resolveEffectiveStatus(rec) === 'active') {
              addNumericId(rec.telegramId);
            }
          }
        } else if (audience === 'waiting_point_a') {
          for (const m of adminStore.members || []) {
            if (
              m.pointAStatus === 'not_submitted' ||
              m.pointAStatus === 'more_video_needed' ||
              !m.pointAStatus
            ) {
              addNumericId(m.telegramId);
            }
          }
        } else {
          for (const m of adminStore.members || []) addNumericId(m.telegramId);
          for (const rec of subStore.records || []) addNumericId(rec.telegramId);
        }

        const recipients = Array.from(recipientSet);
        if (dryRun) {
          res.status(200).json({
            ok: true,
            audience,
            totalRecipients: recipients.length,
            sentCount: 0,
            failedCount: 0,
          });
          return;
        }

        if (audience === 'test_self' && recipients.length === 0) {
          res.status(400).json({
            ok: false,
            error:
              'У текущего входа нет числового Telegram ID. Войдите в кабинет через Telegram-аккаунт для теста себе.',
          });
          return;
        }

        let sentCount = 0;
        let failedCount = 0;
        const errorsSample: string[] = [];
        const batchSize = 10;

        for (let i = 0; i < recipients.length; i += batchSize) {
          const batch = recipients.slice(i, i + batchSize);
          const results = await Promise.all(
            batch.map((chatId) =>
              sendDirectTelegramMessage({
                telegramId: chatId,
                text,
                includeOpenClubButton: includeClubButton,
              })
            )
          );
          for (let j = 0; j < results.length; j += 1) {
            const r = results[j];
            if (r.ok) {
              sentCount += 1;
            } else {
              failedCount += 1;
              if (errorsSample.length < 5) {
                errorsSample.push(`${batch[j]}: ${r.error || r.skippedReason || 'failed'}`);
              }
            }
          }
          if (i + batchSize < recipients.length) {
            await new Promise((r) => setTimeout(r, 80));
          }
        }

        res.status(200).json({
          ok: true,
          audience,
          totalRecipients: recipients.length,
          sentCount,
          failedCount,
          errorsSample,
        });
        return;
      }

      if (action === 'publish_diagnostic') {
        const memberTelegramId = String(body.memberTelegramId ?? '').trim();
        const checkpoint = body.checkpoint === 'point_b' ? 'point_b' : 'point_a';
        assertCuratorMemberAccess(adminStore, actor, memberTelegramId);

        const expertScores =
          typeof body.expertScores === 'object' && body.expertScores !== null
            ? (body.expertScores as Record<string, number | null>)
            : undefined;
        const overrideLevel =
          body.overrideLevel === 1 || body.overrideLevel === 2 || body.overrideLevel === 3
            ? (body.overrideLevel as 1 | 2 | 3)
            : undefined;
        const priorityOrder = Array.isArray(body.priorityOrder)
          ? (body.priorityOrder.filter((s) => typeof s === 'string') as string[])
          : undefined;
        const levelOverrides =
          typeof body.levelOverrides === 'object' && body.levelOverrides !== null
            ? (body.levelOverrides as Record<string, 1 | 2 | 3>)
            : undefined;

        const diagnosticUpdatedAtIso = new Date().toISOString();
        const updated = upsertMemberProfile(adminStore, {
          telegramId: memberTelegramId,
          pointAStatus: checkpoint === 'point_a' ? 'approved' : undefined,
          pointBStatus: checkpoint === 'point_b' ? 'approved' : undefined,
          routeStatus: checkpoint === 'point_a' ? 'curator_confirmed' : undefined,
          expertScores: checkpoint === 'point_a' ? expertScores : undefined,
          pointBScores: checkpoint === 'point_b' ? expertScores : undefined,
          overrideLevel,
          priorityOrder,
          levelOverrides,
          diagnosticUpdatedAtIso,
        });
        adminStore = updated.store;
        await saveAdminStore(adminStore);

        if (checkpoint === 'point_a') {
          try {
            const subStore = await loadSubmissionsStore();
            const normTarget = normalizeStaffTgId(memberTelegramId);
            const pendingDiags = subStore.submissions.filter(
              (s) =>
                normalizeStaffTgId(s.memberTelegramId) === normTarget &&
                s.type === 'diagnostic' &&
                (s.status === 'submitted' || s.status === 'in_review')
            );
            let curStore = subStore;
            let changed = false;
            for (const d of pendingDiags) {
              const r = updateSubmissionRecord(curStore, {
                submissionId: d.id,
                action: 'review',
                decision: 'approved',
                curatorName: actor.name,
                feedback: 'Точка А проверена, маршрут подтверждён.',
              });
              if (r.found) {
                curStore = r.store;
                changed = true;
              }
            }
            if (changed) {
              await saveSubmissionsStore(curStore);
            }
          } catch {
            // Non-blocking submission sync
          }
        }

        const eventType = checkpoint === 'point_b' ? 'point_b_published' : 'route_confirmed';
        const normTargetForEvent = normalizeStaffTgId(memberTelegramId);
        const dayKey = diagnosticUpdatedAtIso.slice(0, 10);
        const eventKey =
          checkpoint === 'point_a'
            ? `point_a_approved:${normTargetForEvent}:${dayKey}`
            : `${eventType}:${memberTelegramId}:${diagnosticUpdatedAtIso}`;
        const notification = await dispatchNotification({
          eventKey,
          eventType,
          telegramId: memberTelegramId,
        }).catch(() => null);

        try {
          const mStore = await loadMetricsStore();
          const newEvents: Array<{
            id: string;
            eventType: 'diagnostic_a_published' | 'diagnostic_b_published' | 'month_completed' | 'route_adjusted_on_initial_review';
            telegramId: string;
            timestampIso: string;
            payload?: Record<string, unknown>;
          }> = [];
          if (checkpoint === 'point_a') {
            newEvents.push({
              id: `ev_diga_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              eventType: 'diagnostic_a_published',
              telegramId: memberTelegramId,
              timestampIso: diagnosticUpdatedAtIso,
              payload: { routeId: `${memberTelegramId}:cycle1` },
            });
            const hasAdjust =
              Boolean(overrideLevel) ||
              Boolean(priorityOrder && priorityOrder.length > 0) ||
              Boolean(levelOverrides && Object.keys(levelOverrides).length > 0);
            if (hasAdjust) {
              newEvents.push({
                id: `ev_radj_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
                eventType: 'route_adjusted_on_initial_review',
                telegramId: memberTelegramId,
                timestampIso: diagnosticUpdatedAtIso,
                payload: {
                  routeId: `${memberTelegramId}:cycle1`,
                  priorityChanged: Boolean(priorityOrder && priorityOrder.length > 0),
                  levelChanged:
                    Boolean(overrideLevel) ||
                    Boolean(levelOverrides && Object.keys(levelOverrides).length > 0),
                },
              });
            }
          } else {
            newEvents.push({
              id: `ev_digb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              eventType: 'diagnostic_b_published',
              telegramId: memberTelegramId,
              timestampIso: diagnosticUpdatedAtIso,
            });
            newEvents.push({
              id: `ev_mcmp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
              eventType: 'month_completed',
              telegramId: memberTelegramId,
              timestampIso: diagnosticUpdatedAtIso,
            });
          }
          mStore.events = [...newEvents, ...mStore.events].slice(0, 5000);
          await saveMetricsStore(mStore);
        } catch {
          // Non-blocking metrics update
        }

        res.status(200).json({ ok: true, member: updated.member, notification });
        return;
      }

      res.status(400).json({ ok: false, error: 'Неизвестное действие.' });
      return;
    }

    res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    const statusCode =
      err && typeof err === 'object' && 'statusCode' in err
        ? Number((err as { statusCode?: number }).statusCode) || 500
        : 500;
    res.status(statusCode).json({
      ok: false,
      error: err instanceof Error ? err.message : 'Ошибка сервера управления.',
    });
  }
}
