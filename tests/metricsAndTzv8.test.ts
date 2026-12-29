import assert from 'node:assert/strict';
import {
  addCurator,
  assertCuratorMemberAccess,
  assignMemberChatLinks,
  assignMemberToCurator,
  autoDistributeMemberChats,
  createEmptyAdminStore,
  deleteLesson,
  listMembersForActor,
  reconcileStaffIdentity,
  resolveStaffActor,
  setStaffRole,
  stripUntouchedMockLessons,
  updateAppSettings,
  updateChatSettings,
  upsertLesson,
  upsertMemberProfile,
} from '../api/_adminStore.mjs';
import {
  computeMean,
  computeMedian,
  computeProductMetricsReport,
  computeUniqueWatchedSeconds,
  dedupeErrors,
  formatMetricsReportAsCsv,
  isLessonWatchCompleted,
  mergeWatchedIntervals,
} from '../api/_metricsStore.mjs';
import {
  buildNotificationButtons,
  buildNotificationText,
  createEmptyNotificationStore,
  recordNotificationEvent,
} from '../api/_notifications.mjs';
import {
  applyGetCourseEvent,
  applyManualAccessOverride,
  createEmptyStore,
  listUnmatchedPayments,
  resolveEffectiveStatus,
} from '../api/_subscriptionStore.mjs';
import {
  createMemberChannelInviteLink,
  removeMemberFromChannel,
  syncMemberChannelAccess,
} from '../api/_telegramChannel.mjs';
import { generatePersonalRoute, resolveEffectiveSkillScores } from '../src/engine/routeEngine.ts';
import {
  MAX_DIAGNOSTIC_VIDEO_SECONDS,
  MAX_HOMEWORK_VIDEO_SECONDS,
} from '../src/utils/videoValidation.ts';

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

test('Video validation keeps 120s homework limit and enforces 90s Point A limit', () => {
  assert.equal(MAX_HOMEWORK_VIDEO_SECONDS, 120);
  assert.equal(MAX_DIAGNOSTIC_VIDEO_SECONDS, 90);
});

test('Expert Point A scores replace S for rated skills and NEVER substitute 0 for null', () => {
  const initial = {
    technique: 6,
    musicality: 7,
    plasticity: 5,
    strength: 4,
    expression: 8,
    improvisation: 5,
  };
  const expert = {
    technique: 2,
    musicality: null,
    plasticity: undefined,
    strength: 3,
    expression: null,
    improvisation: null,
  };
  const resolved = resolveEffectiveSkillScores(initial, expert);
  assert.equal(resolved.source, 'expert_point_a');
  assert.equal(resolved.scores.technique, 2);
  assert.equal(resolved.scores.strength, 3);
  // Неоценённые навыки сохраняют initialScores, а НЕ 0
  assert.equal(resolved.scores.musicality, 7);
  assert.equal(resolved.scores.plasticity, 5);
  assert.equal(resolved.scores.expression, 8);
  assert.equal(resolved.scores.improvisation, 5);

  const route = generatePersonalRoute({
    directionId: 'artist',
    scores: initial,
    expertDiagnosticScores: expert,
    isPreliminary: false,
  });
  assert.equal(route.scoreSource, 'expert_point_a');
  assert.equal(route.expertDiagnosticScores?.musicality, null);
  assert.equal(route.curatorDiagnosticScores?.musicality, 7);
});

test('Subscription 3 dates: gift period active on Feb 20, idempotency, autorenew_disabled, manual grant/revoke', () => {
  let store = createEmptyStore();
  const decNow = new Date('2026-12-24T12:00:00+03:00');

  const first = applyGetCourseEvent(
    store,
    {
      event: 'subscribed',
      event_id: 'evt_100',
      order_id: 'ORD-100',
      telegram_id: '501',
      email: 'anna@club.ru',
    },
    decNow
  );
  assert.equal(first.duplicate, false);
  assert.equal(first.record.paidUntilIso?.startsWith('2027-02-11'), true);
  assert.equal(first.record.accessUntilIso?.startsWith('2027-03-01'), true);
  assert.equal(first.record.nextBillingIso?.startsWith('2027-03-01'), true);
  assert.equal(first.record.autoRenewStatus, 'enabled');
  store = first.store;

  // Подарочный период: 20 февраля доступ ещё активен (не закрывается 11 февраля)
  assert.equal(resolveEffectiveStatus(first.record, new Date('2027-02-20T12:00:00+03:00')), 'active');
  // 2 марта после истечения accessUntilIso доступ истекает
  assert.equal(resolveEffectiveStatus(first.record, new Date('2027-03-02T12:00:00+03:00')), 'expired');

  // Дубликат event_id НЕ продлевает срок повторно
  const dup = applyGetCourseEvent(
    store,
    {
      event: 'subscribed',
      event_id: 'evt_100',
      order_id: 'ORD-100',
      telegram_id: '501',
    },
    decNow
  );
  assert.equal(dup.duplicate, true);
  assert.equal(dup.record.accessUntilIso, first.record.accessUntilIso);

  // Отключение автопродления НЕ забирает уже выданный доступ
  const cancelAuto = applyGetCourseEvent(
    store,
    { event: 'autorenew_disabled', event_id: 'evt_101', telegram_id: '501' },
    new Date('2027-01-15T12:00:00+03:00')
  );
  assert.equal(cancelAuto.record.autoRenewStatus, 'disabled');
  assert.equal(resolveEffectiveStatus(cancelAuto.record, new Date('2027-02-20T12:00:00+03:00')), 'active');
  store = cancelAuto.store;

  // Неудачный платёж НИКОГДА не продлевает доступ
  const failed = applyGetCourseEvent(
    store,
    { event: 'payment_failed', event_id: 'evt_102', telegram_id: '501' },
    new Date('2027-03-01T12:00:00+03:00')
  );
  assert.equal(failed.record.accessUntilIso, first.record.accessUntilIso);
  store = failed.store;

  // Ручной отзыв и ручная выдача доступа (ADM-02)
  const revoked = applyManualAccessOverride(store, {
    telegramId: '501',
    mode: 'revoke',
    actorId: 'admin_1',
  });
  assert.equal(resolveEffectiveStatus(revoked.record, new Date('2027-01-20T12:00:00+03:00')), 'expired');

  const granted = applyManualAccessOverride(revoked.store, {
    telegramId: '501',
    mode: 'grant',
    untilIso: '2027-05-01T23:59:59+03:00',
    actorId: 'admin_1',
  });
  assert.equal(resolveEffectiveStatus(granted.record, new Date('2027-04-15T12:00:00+03:00')), 'active');

  // Несопоставленный платёж виден администратору
  const unmatched = applyGetCourseEvent(
    granted.store,
    { event: 'subscribed', event_id: 'evt_unm', email: 'ghost@club.ru', order_id: 'ORD-999' },
    decNow
  );
  assert.equal(listUnmatchedPayments(unmatched.store).length, 1);
});

test('RBAC: owner-only setStaffRole, curator sees only assigned members, reassignment revokes old curator immediately', () => {
  let store = createEmptyAdminStore();
  const owner = resolveStaffActor(store, { passcode: '999999' });
  const admin = resolveStaffActor(store, { passcode: '222222' });

  assert.equal(owner?.role, 'owner');
  assert.equal(admin?.role, 'admin');

  // Admin НЕ может назначать роли (403)
  assert.throws(
    () =>
      setStaffRole(store, admin!, {
        telegramId: 'tg_new_admin',
        name: 'Оля',
        role: 'admin',
      }),
    /Недостаточно прав/
  );

  // Owner может назначать роли
  const roleRes = setStaffRole(store, owner!, {
    telegramId: 'tg_new_admin',
    name: 'Оля',
    role: 'admin',
  });
  store = roleRes.store;
  assert.equal(roleRes.entry?.role, 'admin');

  // Создаём реальных кураторов (демо-кураторов в createEmptyAdminStore больше нет)
  store = addCurator(store, admin!, {
    id: 'cur_alina',
    name: 'Куратор 1',
    telegramId: '100001',
    telegramChatLink: 'https://t.me/cur1_hhc',
  }).store;
  store = addCurator(store, admin!, {
    id: 'cur_kate_2',
    name: 'Куратор 2',
    telegramId: 'tg_200002',
    telegramChatLink: 'https://t.me/cur2_hhc',
  }).store;

  const curAlina = resolveStaffActor(store, { passcode: '111111', telegramId: 'tg_100001' });
  const curKate = resolveStaffActor(store, { passcode: '111111', telegramId: '200002' });
  assert.equal(curAlina?.role, 'curator');
  assert.equal(curAlina?.curatorId, 'cur_alina');
  assert.equal(curKate?.role, 'curator');
  assert.equal(curKate?.curatorId, 'cur_kate_2');

  store = upsertMemberProfile(store, {
    telegramId: 'tg_m1',
    name: 'Марина',
    supportPreference: 'self_paced',
    assignedCuratorId: 'cur_alina',
  }).store;

  assert.equal(listMembersForActor(store, curAlina!).length, 1);
  assert.equal(listMembersForActor(store, curKate!).length, 0);
  assert.equal(assertCuratorMemberAccess(store, curAlina!, 'tg_m1'), true);

  // Перераспределяем Марину к Кате 2 — Алина сразу теряет доступ!
  store = assignMemberToCurator(store, admin!, {
    memberTelegramId: 'tg_m1',
    curatorId: 'cur_kate_2',
  }).store;

  assert.equal(listMembersForActor(store, curAlina!).length, 0);
  assert.throws(() => assertCuratorMemberAccess(store, curAlina!, 'tg_m1'), /доступ закрыт/);

  // Новый пустой каталог не содержит 19 моковых уроков и бонусов
  assert.equal(createEmptyAdminStore().lessons.length, 0);

  // Автоочистка нетронутых сидовых уроков сохраняет изменённые/реальные уроки
  const legacyMixed = [
    {
      id: 'tech-1',
      skillId: 'technique',
      internalLevel: 1,
      title: 'Старый мок',
      description: '',
      benefit: '',
      durationMinutes: 28,
      instruction: '',
      kinescopeVideoId: '',
      kinescopeEmbedUrl: '',
      publishStatus: 'published',
      accessType: 'route',
      publishedAtIso: '2026-12-20T00:00:00.000Z',
      updatedAtIso: '2026-12-20T00:00:00.000Z',
    },
    {
      id: 'bonus-warmup',
      skillId: 'strength',
      internalLevel: 1,
      title: 'Бонус: разминка стоп и коленей перед каблуками',
      description: '',
      benefit: '',
      durationMinutes: 6,
      instruction: '',
      kinescopeVideoId: '',
      kinescopeEmbedUrl: '',
      publishStatus: 'published',
      accessType: 'bonus',
      publishedAtIso: '2026-12-20T00:00:00.000Z',
      updatedAtIso: '2026-12-20T00:00:00.000Z',
    },
    {
      id: 'tech-2',
      skillId: 'technique',
      internalLevel: 2,
      title: 'Реальный урок с видео',
      description: 'Настоящее видео',
      benefit: '',
      durationMinutes: 15,
      instruction: '',
      kinescopeVideoId: 'real-vid-1',
      kinescopeEmbedUrl: '',
      publishStatus: 'published',
      accessType: 'route',
      publishedAtIso: '2026-12-20T00:00:00.000Z',
      updatedAtIso: '2026-12-20T00:00:00.000Z',
    },
  ];
  const purgeRes = stripUntouchedMockLessons(legacyMixed);
  assert.equal(purgeRes.removed, true);
  assert.equal(purgeRes.cleaned.length, 1);
  assert.equal(purgeRes.cleaned[0].id, 'tech-2');

  // Редактирование и удаление любого урока (включая ID tech-1) разрешено
  const lessonRes = upsertLesson(store, admin!, {
    id: 'tech-1',
    title: 'Техника шагов (обновлено)',
    description: 'Подробное описание до публикации',
    publishStatus: 'draft',
    accessType: 'route',
  });
  assert.equal(lessonRes.lesson.title, 'Техника шагов (обновлено)');
  assert.equal(lessonRes.lesson.description, 'Подробное описание до публикации');

  const deletedTech1 = deleteLesson(lessonRes.store, admin!, 'tech-1');
  assert.equal(deletedTech1.store.lessons.some((l) => l.id === 'tech-1'), false);

  // Создание нового черновика -> правка описания ДО публикации -> публикация -> правка ПОСЛЕ публикации -> удаление
  const created = upsertLesson(
    deletedTech1.store,
    admin!,
    {
      title: 'Бонус: сценический взгляд',
      description: 'Черновое описание видео',
      publishStatus: 'draft',
      accessType: 'bonus',
      kinescopeVideoId: 'vid-123',
    },
    new Date('2027-01-10T10:00:00Z')
  );
  assert.equal(created.lesson.publishStatus, 'draft');
  assert.equal(created.lesson.publishedAtIso, undefined);

  const published = upsertLesson(
    created.store,
    admin!,
    {
      id: created.lesson.id,
      description: 'Финальное описание при публикации',
      publishStatus: 'published',
    },
    new Date('2027-01-11T10:00:00Z')
  );
  assert.equal(published.lesson.publishStatus, 'published');
  assert.equal(published.lesson.publishedAtIso, '2027-01-11T10:00:00.000Z');

  const editedAfterPublish = upsertLesson(
    published.store,
    admin!,
    {
      id: created.lesson.id,
      description: 'Обновлённое описание уже ПОСЛЕ публикации',
      publishStatus: 'published',
    },
    new Date('2027-01-15T12:00:00Z')
  );
  assert.equal(editedAfterPublish.lesson.description, 'Обновлённое описание уже ПОСЛЕ публикации');
  assert.equal(editedAfterPublish.lesson.publishedAtIso, '2027-01-11T10:00:00.000Z');

  const deleted = deleteLesson(editedAfterPublish.store, admin!, created.lesson.id);
  assert.equal(deleted.store.lessons.some((l) => l.id === created.lesson.id), false);
});

test('Metrics engine: unique interval merging, >=90% completion, median hours, error dedupe, 22-metric report & CSV', () => {
  // Повторный просмотр [0, 30] и [10, 40] + [30, 95] из 100 сек => уникально 95 сек (95% >= 90%)
  const merged = mergeWatchedIntervals(
    [
      [0, 30],
      [10, 40],
      [0, 25], // повтор
      [30, 95],
      [90, 120], // clamp до 100
    ],
    100
  );
  assert.deepEqual(merged, [[0, 100]]);
  assert.equal(computeUniqueWatchedSeconds([[0, 30], [0, 30], [50, 80]], 100), 60);
  assert.equal(isLessonWatchCompleted(89, 100), false);
  assert.equal(isLessonWatchCompleted(90, 100), true);

  assert.equal(computeMean([2, 4, 6]), 4);
  assert.equal(computeMedian([1, 2, 10]), 2);
  assert.equal(computeMedian([1, 2, 4, 10]), 3);

  const dupedErrors = dedupeErrors([
    {
      id: 'e1',
      eventType: 'action_error',
      telegramId: 'tg_1',
      timestampIso: '2027-01-12T10:00:00Z',
      payload: { action: 'diagnostic_a_submitted', errorCode: 'upload_fail', dedupeKey: 'k1' },
    },
    {
      id: 'e2',
      eventType: 'action_error',
      telegramId: 'tg_1',
      timestampIso: '2027-01-12T10:01:00Z',
      payload: { action: 'diagnostic_a_submitted', errorCode: 'upload_fail', dedupeKey: 'k1' },
    },
  ]);
  assert.equal(dupedErrors.length, 1);

  const report = computeProductMetricsReport({
    now: new Date('2027-01-25T12:00:00Z'),
    subscriptions: [
      { telegramId: 'tg_1', status: 'active', paidPeriodStartIso: '2027-01-11T00:00:00Z' },
    ],
    members: [{ telegramId: 'tg_1', name: 'Анна', assignedCuratorId: 'cur_alina' }],
    curators: [{ id: 'cur_alina', name: 'Алина' }],
    submissions: [
      {
        id: 's1',
        memberTelegramId: 'tg_1',
        type: 'diagnostic',
        status: 'approved',
        submittedAt: '2027-01-12T10:00:00Z',
        reviewedAt: '2027-01-12T16:00:00Z',
      },
    ],
    surveys: [
      {
        id: 'sv1',
        telegramId: 'tg_1',
        weekNumber: 1,
        clarity: 5,
        usefulness: 4,
        difficulty: 'just_right',
        support: 'just_right',
        createdAtIso: '2027-01-18T12:00:00Z',
      },
    ],
    events: [
      { id: '1', eventType: 'first_login', telegramId: 'tg_1', timestampIso: '2027-01-11T09:00:00Z' },
      { id: '2', eventType: 'onboarding_started', telegramId: 'tg_1', timestampIso: '2027-01-11T09:05:00Z' },
      { id: '3', eventType: 'onboarding_step_viewed', telegramId: 'tg_1', timestampIso: '2027-01-11T09:06:00Z', payload: { step: 1 } },
      { id: '4', eventType: 'onboarding_step_completed', telegramId: 'tg_1', timestampIso: '2027-01-11T09:07:00Z', payload: { step: 1 } },
      { id: '5', eventType: 'onboarding_completed', telegramId: 'tg_1', timestampIso: '2027-01-11T09:15:00Z' },
      { id: '6', eventType: 'lesson_video_started', telegramId: 'tg_1', timestampIso: '2027-01-13T10:00:00Z', payload: { lessonId: 'lesson_technique_1', durationSec: 100, sessionId: 's1' } },
      { id: '7', eventType: 'lesson_video_segment', telegramId: 'tg_1', timestampIso: '2027-01-13T10:01:00Z', payload: { lessonId: 'lesson_technique_1', startSec: 0, endSec: 95, durationSec: 100, sessionId: 's1' } },
      { id: '8', eventType: 'lesson_video_started', telegramId: 'tg_1', timestampIso: '2027-01-14T10:00:00Z', payload: { lessonId: 'lesson_technique_1', durationSec: 100, sessionId: 's2' } },
      { id: '9', eventType: 'lesson_marked_done', telegramId: 'tg_1', timestampIso: '2027-01-14T10:05:00Z', payload: { lessonId: 'lesson_technique_1' } },
      { id: '10', eventType: 'diagnostic_a_published', telegramId: 'tg_1', timestampIso: '2027-01-12T16:00:00Z', payload: { routeId: 'r1' } },
      { id: '11', eventType: 'route_adjusted_on_initial_review', telegramId: 'tg_1', timestampIso: '2027-01-12T16:00:00Z', payload: { routeId: 'r1', priorityChanged: true, reasons: ['video_evidence'] } },
      ...dupedErrors,
    ],
  });

  assert.equal(report.block1Activation.m1FirstWeekActivationPct, 100);
  assert.equal(report.block2ActivityContent.m10AvgWatchCompletionPct, 95);
  assert.equal(report.block2ActivityContent.m11FinishedWatch90Pct, 100);
  assert.equal(report.block2ActivityContent.m13RepeatViewsPct, 100);
  assert.equal(report.block3ResultMethodology.m17RouteAdjustmentPct, 100);
  assert.equal(report.block4CuratorSupport.m20FirstResponseMedianHours, 6);
  assert.equal(report.block5ProductQuality.m22UniqueErrorsCount, 1);

  const csv = formatMetricsReportAsCsv(report);
  assert.equal(csv.startsWith('\uFEFF'), true);
  assert.equal(csv.includes('Активация в первую неделю'), true);
});

test('Notification deduplication & early Jan 11 non-invitation rule', () => {
  const earlyText = buildNotificationText('route_confirmed', {
    now: new Date('2027-01-06T12:00:00+03:00'),
    learningStartDate: '2027-01-11',
  });
  assert.equal(earlyText.includes('11 января'), true);

  let store = createEmptyNotificationStore();
  const first = recordNotificationEvent(store, {
    eventKey: 'route_confirmed:tg_1:2027-01-06',
    eventType: 'route_confirmed',
    telegramId: 'tg_1',
    text: earlyText,
  });
  assert.equal(first.deduplicated, false);
  store = first.store;

  const second = recordNotificationEvent(store, {
    eventKey: 'route_confirmed:tg_1:2027-01-06',
    eventType: 'route_confirmed',
    telegramId: 'tg_1',
    text: earlyText,
  });
  assert.equal(second.deduplicated, true);
});

test('Admin chat link settings, manual member override & balanced auto-distribution', () => {
  let store = createEmptyAdminStore();
  const admin = resolveStaffActor(store, { passcode: '222222' });
  assert.ok(admin);
  store = addCurator(store, admin!, {
    id: 'cur_1',
    name: 'Куратор 1',
    telegramId: '300001',
    telegramChatLink: 'https://t.me/hhc_chat_1',
  }).store;
  store = addCurator(store, admin!, {
    id: 'cur_2',
    name: 'Куратор 2',
    telegramId: '300002',
    telegramChatLink: 'https://t.me/hhc_chat_2',
  }).store;
  const curator = resolveStaffActor(store, { passcode: '111111', telegramId: 'tg_300001' });
  assert.ok(curator);

  // Куратор не может менять общие ссылки чатов
  assert.throws(
    () => updateChatSettings(store, curator!, { clubChannelLink: 'https://t.me/blocked' }),
    /Недостаточно прав/
  );

  // Админ обновляет канал клуба и пул чатов
  const updated = updateChatSettings(store, admin!, {
    clubChannelLink: 'https://t.me/hhc_official_channel',
    autoDistributeEnabled: true,
    curatorChatPool: [
      { id: 'c1', title: 'Группа 1', link: 'https://t.me/hhc_chat_1', curatorId: 'cur_1' },
      { id: 'c2', title: 'Группа 2', link: 'https://t.me/hhc_chat_2', curatorId: 'cur_2' },
    ],
  });
  store = updated.store;
  assert.equal(store.chatSettings?.clubChannelLink, 'https://t.me/hhc_official_channel');

  // Автораспределение новых участниц по наименее загруженному чату
  store = upsertMemberProfile(store, { telegramId: 'tg_u1', name: 'Анна' }).store;
  store = upsertMemberProfile(store, { telegramId: 'tg_u2', name: 'Оля' }).store;
  store = upsertMemberProfile(store, { telegramId: 'tg_u3', name: 'Лиза' }).store;
  assert.equal(store.members.find((m) => m.telegramId === 'tg_u1')?.curatorChatLink, 'https://t.me/hhc_chat_1');
  assert.equal(store.members.find((m) => m.telegramId === 'tg_u2')?.curatorChatLink, 'https://t.me/hhc_chat_2');
  assert.equal(store.members.find((m) => m.telegramId === 'tg_u3')?.curatorChatLink, 'https://t.me/hhc_chat_1');
  assert.equal(store.members.find((m) => m.telegramId === 'tg_u1')?.clubChannelLink, 'https://t.me/hhc_official_channel');

  // Ручное переназначение ссылки для одной участницы
  store = assignMemberChatLinks(store, admin!, {
    memberTelegramId: 'tg_u1',
    curatorChatLink: 'https://t.me/hhc_vip_chat',
    clubChannelLink: 'https://t.me/hhc_custom_channel',
  }).store;
  assert.equal(store.members.find((m) => m.telegramId === 'tg_u1')?.curatorChatLink, 'https://t.me/hhc_vip_chat');
  assert.equal(store.members.find((m) => m.telegramId === 'tg_u1')?.clubChannelLink, 'https://t.me/hhc_custom_channel');

  // Массовое перераспределение всех участниц по пулу
  const distRes = autoDistributeMemberChats(store, admin!, { onlyUnassigned: false });
  assert.equal(distRes.updatedCount, 3);
  assert.equal(distRes.store.members.filter((m) => m.curatorChatLink === 'https://t.me/hhc_chat_1').length >= 1, true);
  assert.equal(distRes.store.members.filter((m) => m.curatorChatLink === 'https://t.me/hhc_chat_2').length >= 1, true);
});

test('Tech role, curator<->staff auto-sync, normalized tg_id matching, appSettings & reupload notifications', () => {
  let store = createEmptyAdminStore();
  const tech = resolveStaffActor(store, { passcode: '777777' });
  assert.equal(tech?.role, 'tech');

  // Tech может включать/выключать временный тестовый доступ
  const withTest = updateAppSettings(store, tech!, { studentTestAccessEnabled: true });
  assert.equal(withTest.appSettings.studentTestAccessEnabled, true);
  store = withTest.store;

  // Назначение роли curator автоматически создаёт запись в curators с тем же curatorId
  const roleRes = setStaffRole(store, tech!, {
    telegramId: 'tg_777888',
    name: 'Катя Куратор',
    role: 'curator',
    curatorChatLink: 'https://t.me/katya_group',
  });
  store = roleRes.store;
  assert.equal(store.curators.length, 1);
  assert.equal(store.curators[0].id, roleRes.entry?.curatorId);

  // Вход по telegramId БЕЗ префикса tg_ возвращает того же куратора и тот же curatorId
  const autoActor = resolveStaffActor(store, { telegramId: '777888' });
  assert.equal(autoActor?.role, 'curator');
  assert.equal(autoActor?.curatorId, store.curators[0].id);

  // Участница привязана к этому куратору и видна ему без рассинхрона ID
  store = upsertMemberProfile(store, {
    telegramId: 'tg_student_1',
    name: 'Марина',
    pointAStatus: 'submitted',
  }).store;
  store = assignMemberToCurator(store, tech!, {
    memberTelegramId: 'student_1',
    curatorId: store.curators[0].id,
  }).store;
  const visible = listMembersForActor(store, autoActor!);
  assert.equal(visible.length, 1);
  assert.equal(visible[0].name, 'Марина');

  // Новые шаблоны уведомлений бота (1–9)
  const welcomeText = buildNotificationText('welcome', { memberName: 'Алина' });
  assert.match(welcomeText, /Приветик, Алина!/);
  assert.match(welcomeText, /2 990 ₽/);
  const welcomeBtns = buildNotificationButtons('welcome');
  assert.equal(welcomeBtns[0][0].text, 'Заглянуть в клуб! 👠');
  assert.equal(welcomeBtns[1][0].text, 'Техподдержка 💬');

  const payText = buildNotificationText('payment_confirmed');
  assert.match(payText, /Ура, ты в HIGH HEELS CLUB!/);
  const payBtns = buildNotificationButtons('payment_confirmed', {
    clubChannelUrl: 'https://t.me/my_club_channel',
  });
  assert.equal(payBtns[0][0].text, 'Открыть клуб 💋');
  assert.equal(payBtns[1][0].url, 'https://t.me/my_club_channel');

  assert.match(buildNotificationText('point_a_uploaded_member'), /Первый этап пройден!/);
  assert.match(buildNotificationText('route_confirmed'), /Ну что, начинаем тренить\?/);
  assert.equal(buildNotificationButtons('route_confirmed')[0][0].text, 'Начать тренить ❤️‍🔥');

  const reuploadText = buildNotificationText('video_reupload_requested', {
    videoLabel: 'Точки А',
    reason: 'Сними ближе к свету',
  });
  assert.match(reuploadText, /перезаписать видео точки А/);
  assert.match(reuploadText, /Сними ближе к свету/);
  assert.equal(buildNotificationButtons('video_reupload_requested')[0][0].text, 'Загрузить новое видео 🎥');

  assert.match(buildNotificationText('point_b_due'), /как изменился твой танец/);
  assert.equal(buildNotificationButtons('point_b_due')[0][0].text, 'Показать, как я выросла ⭐️');

  assert.match(buildNotificationText('upcoming_autocharge'), /Через 3 дня/);
  assert.match(
    buildNotificationText('autorenew_disabled', { accessUntilLabel: '1 марта 2027' }),
    /до 1 марта 2027 включительно/
  );
  assert.match(buildNotificationText('renewal_confirmed'), /Ещё месяц танцуем вместе!/);
  assert.match(buildNotificationText('access_ended'), /Срок действия твоей подписки/);
  assert.equal(buildNotificationButtons('access_ended')[0][0].text, 'Вернуться в клуб 🩷');

  const reviewedText = buildNotificationText('lesson_reviewed', {
    decision: 'approved',
    videoTitle: 'Точка А · Хорео',
  });
  assert.match(reviewedText, /зачла/);

  const curatorNewText = buildNotificationText('curator_new_video', {
    memberName: 'Марина',
    videoLabel: 'Точка А',
    videoTitle: 'dance.mp4',
  });
  assert.match(curatorNewText, /Марина/);
});

test('Curator @username matching, reconcileStaffIdentity, preserve telegramId on chat edit, dedupe & unassigned visibility', () => {
  let store = createEmptyAdminStore();
  const owner = resolveStaffActor(store, { passcode: '999999' });
  assert.ok(owner);

  // 1. Назначение куратора через @username в поле telegramId
  const roleRes = setStaffRole(store, owner!, {
    telegramId: '@katya_cur',
    name: 'Катя Куратор',
    role: 'curator',
    curatorChatLink: 'https://t.me/katya_group',
  });
  store = roleRes.store;
  assert.equal(store.curators.length, 1);

  const byUser = resolveStaffActor(store, { telegramId: 'tg_999111', username: 'katya_cur' });
  assert.equal(byUser?.role, 'curator');
  assert.equal(byUser?.curatorId, store.curators[0].id);

  const reconciled = reconcileStaffIdentity(store, {
    telegramId: 'tg_999111',
    username: 'katya_cur',
  });
  assert.equal(reconciled.changed, true);
  store = reconciled.store;
  assert.equal(store.staff[0].telegramId, 'tg_999111');
  assert.equal(store.curators[0].telegramId, 'tg_999111');
  assert.equal(store.curators[0].username, '@katya_cur');

  // 2. Редактирование ссылки на чат без передачи telegramId НЕ затирает telegramId
  const edited = addCurator(store, owner!, {
    id: store.curators[0].id,
    name: 'Катя Куратор',
    telegramChatLink: 'https://t.me/katya_group_v2',
  });
  store = edited.store;
  assert.equal(edited.curator.telegramId, 'tg_999111');
  assert.equal(edited.curator.telegramChatLink, 'https://t.me/katya_group_v2');

  // 3. Добавление куратора без telegramId + назначение роли по тому же имени -> ОДИН куратор (без дубликатов)
  store = addCurator(store, owner!, {
    name: 'Алина Новая',
    telegramChatLink: 'https://t.me/alina_group',
  }).store;
  assert.equal(store.curators.length, 2);
  store = setStaffRole(store, owner!, {
    telegramId: '888222',
    name: 'Алина Новая',
    role: 'curator',
  }).store;
  assert.equal(store.curators.length, 2);
  const alinaCur = store.curators.find((c) => c.name === 'Алина Новая');
  assert.equal(alinaCur?.telegramId, 'tg_888222');

  // 4. Неназначенные участницы видны кураторам, а участницы ДРУГОГО существующего куратора — строго скрыты
  store = {
    ...store,
    members: [
      {
        telegramId: 'tg_unassigned',
        name: 'Свободная',
        pointAStatus: 'submitted',
        pointBStatus: 'not_submitted',
        updatedAtIso: new Date().toISOString(),
      },
      {
        telegramId: 'tg_alina_student',
        name: 'Ученица Алины',
        assignedCuratorId: alinaCur!.id,
        assignedCuratorName: alinaCur!.name,
        pointAStatus: 'submitted',
        pointBStatus: 'not_submitted',
        updatedAtIso: new Date().toISOString(),
      },
    ],
  };

  const katyaActor = resolveStaffActor(store, { telegramId: 'tg_999111' });
  const alinaActor = resolveStaffActor(store, { telegramId: 'tg_888222' });
  assert.ok(katyaActor);
  assert.ok(alinaActor);

  const katyaVisible = listMembersForActor(store, katyaActor!);
  assert.equal(katyaVisible.length, 1);
  assert.equal(katyaVisible[0].telegramId, 'tg_unassigned');
  assert.equal(assertCuratorMemberAccess(store, katyaActor!, 'tg_unassigned'), true);
  assert.throws(() => assertCuratorMemberAccess(store, katyaActor!, 'tg_alina_student'), /доступ закрыт/);

  const alinaVisible = listMembersForActor(store, alinaActor!);
  assert.equal(alinaVisible.length, 2);
  assert.equal(assertCuratorMemberAccess(store, alinaActor!, 'tg_alina_student'), true);
});

test('Product metrics: Confirmed Growth (A->B), Skill Deltas, SLA 48h Compliance, Feedback Requests by Type, and per-user Activation', () => {
  const report = computeProductMetricsReport({
    now: new Date('2027-02-20T12:00:00Z'),
    subscriptions: [
      { telegramId: 'tg_u1', status: 'active', paidPeriodStartIso: '2027-01-11T00:00:00Z' },
      { telegramId: 'tg_u2', status: 'active', paidPeriodStartIso: '2027-01-11T00:00:00Z' },
    ],
    members: [
      {
        telegramId: 'tg_u1',
        name: 'Аня',
        expertScores: { technique: 4, musicality: 5, plasticity: 4, strength: null, expression: 6, improvisation: 4 },
        pointBScores: { technique: 6, musicality: 7, plasticity: 5, strength: null, expression: 6, improvisation: 6 },
      },
      {
        telegramId: 'tg_u2',
        name: 'Лиза',
        expertScores: { technique: 5, musicality: 5 },
        pointBScores: { technique: 5, musicality: 5 },
      },
    ],
    submissions: [
      {
        id: 's1',
        memberTelegramId: 'tg_u1',
        type: 'diagnostic',
        status: 'approved',
        createdAtIso: '2027-01-12T10:00:00Z',
        reviewedAt: '2027-01-13T10:00:00Z', // 24ч -> в срок
      },
      {
        id: 's2',
        memberTelegramId: 'tg_u2',
        type: 'practice',
        status: 'approved',
        createdAtIso: '2027-01-12T10:00:00Z',
        reviewedAt: '2027-01-15T12:00:00Z', // 74ч -> с нарушением SLA
      },
      {
        id: 's3',
        memberTelegramId: 'tg_u1',
        type: 'practice',
        status: 'submitted',
        createdAtIso: '2027-02-20T09:00:00Z', // открыта, дедлайн не наступил
      },
    ],
    events: [
      { id: 'e1', eventType: 'diagnostic_a_published', telegramId: 'tg_u1', timestampIso: '2027-01-13T10:00:00Z' },
      { id: 'e2', eventType: 'lesson_video_started', telegramId: 'tg_u1', timestampIso: '2027-01-13T12:00:00Z', payload: { lessonId: 'l1' } },
      // у u2 нет diagnostic_a_published, но есть watch у u1 — активация считается строго по каждому пользователю
    ],
  });

  assert.equal(report.block1Activation.m1Numerator, 1);
  assert.equal(report.block1Activation.m1Denominator, 2);
  assert.equal(report.block1Activation.m1FirstWeekActivationPct, 50);

  assert.equal(report.block3ResultMethodology.m17ConfirmedGrowthCount, 1);
  assert.equal(report.block3ResultMethodology.m17CompletedMonthTotal, 2);
  assert.equal(report.block3ResultMethodology.m17ConfirmedGrowthPct, 50);
  const techDelta = report.block3ResultMethodology.m17SkillDeltas.find((d) => d.skillId === 'technique');
  assert.equal(techDelta?.avgDelta, 1);
  assert.equal(techDelta?.ratedPairs, 2);

  assert.equal(report.block4CuratorSupport.m18OnTimeCount, 1);
  assert.equal(report.block4CuratorSupport.m18DueCount, 2);
  assert.equal(report.block4CuratorSupport.m18SlaCompliancePct, 50);

  assert.equal(report.block4CuratorSupport.m20FeedbackRequestsTotal, 3);
  assert.equal(report.block4CuratorSupport.m20FeedbackRequestsClosed, 2);
  const practiceReq = report.block4CuratorSupport.m20FeedbackRequestsByType.find((t) => t.type === 'practice');
  assert.equal(practiceReq?.total, 2);
  assert.equal(practiceReq?.closed, 1);

  const csv = formatMetricsReportAsCsv(report);
  assert.match(csv, /Подтверждённый рост участниц/);
  assert.match(csv, /Соблюдение регламента кураторства/);
});

test('Auto Telegram channel access: grant creates 1-use invite link, revoke bans then unbans', async () => {
  const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
  const mockFetch = (async (url: string, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body || '{}')) as Record<string, unknown>;
    calls.push({ url: String(url), body });
    if (String(url).includes('createChatInviteLink')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ ok: true, result: { invite_link: 'https://t.me/+oneTimeInvite' } }),
      } as unknown as Response;
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ ok: true, result: true }),
    } as unknown as Response;
  }) as typeof fetch;

  const invite = await createMemberChannelInviteLink({
    telegramId: 'tg_123456',
    memberName: 'Анна',
    chatId: '-100111222333',
    env: { TELEGRAM_BOT_TOKEN: 'TEST_BOT' },
    fetchImpl: mockFetch,
  });
  assert.equal(invite.ok, true);
  assert.equal(invite.inviteLink, 'https://t.me/+oneTimeInvite');
  assert.equal(calls.length, 2);
  assert.match(calls[0].url, /unbanChatMember$/);
  assert.match(calls[1].url, /createChatInviteLink$/);
  assert.equal(calls[1].body.member_limit, 1);

  calls.length = 0;
  const revoked = await removeMemberFromChannel({
    telegramId: 'tg_123456',
    chatId: '-100111222333',
    env: { TELEGRAM_BOT_TOKEN: 'TEST_BOT' },
    fetchImpl: mockFetch,
  });
  assert.equal(revoked.ok, true);
  assert.equal(calls.length, 2);
  assert.match(calls[0].url, /banChatMember$/);
  assert.match(calls[1].url, /unbanChatMember$/);

  calls.length = 0;
  const adminStore = createEmptyAdminStore();
  adminStore.chatSettings = {
    clubChannelLink: 'https://t.me/club',
    clubChannelChatId: '-100999888777',
    autoManageChannelAccess: true,
    curatorChatPool: [],
    autoDistributeEnabled: true,
  };
  const synced = await syncMemberChannelAccess({
    action: 'grant',
    telegramId: 'tg_123456',
    memberName: 'Анна',
    adminStore,
    env: { TELEGRAM_BOT_TOKEN: 'TEST_BOT' },
    fetchImpl: mockFetch,
  });
  assert.equal(synced.ok, true);
  assert.equal(synced.inviteLink, 'https://t.me/+oneTimeInvite');
});

console.log('ALL TZ v7 ADDENDUM & 25-METRIC TESTS PASSED');
