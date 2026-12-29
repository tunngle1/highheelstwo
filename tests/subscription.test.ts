import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  buildGetCourseDealPayload,
  createGetCourseDeal,
  encodeGetCourseParams,
  resolveGetCourseBaseUrl,
} from '../api/_getcourseApi.mjs';
import {
  applyGetCourseEvent,
  applyManualAccessOverride,
  buildGetCourseCheckoutUrl,
  claimRecordForTelegram,
  computeCohortAccess,
  createEmptyStore,
  findSubscriptionByTelegramId,
  formatRuDateLabel,
  registerPendingCheckout,
  resolveEffectiveStatus,
  verifyTelegramInitData,
} from '../api/_subscriptionStore.mjs';

function test(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

function buildSignedInitData(botToken: string, userId: number, startParam?: string): string {
  const params = new URLSearchParams();
  params.set('auth_date', String(Math.floor(Date.now() / 1000)));
  params.set('user', JSON.stringify({ id: userId, first_name: 'Вика', username: 'vika_heels' }));
  if (startParam) params.set('start_param', startParam);

  const pairs: [string, string][] = [];
  for (const [k, v] of params.entries()) {
    pairs.push([k, v]);
  }
  pairs.sort((a, b) => a[0].localeCompare(b[0]));
  const dataCheckString = pairs.map(([k, v]) => `${k}=${v}`).join('\n');
  const secretKey = crypto.createHmac('sha256', 'WebAppData').update(botToken).digest();
  const hash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');
  params.set('hash', hash);
  return params.toString();
}

test('GetCourse webhook lifecycle: subscribed -> renewed -> payment_failed -> expired', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  let store = createEmptyStore();

  // 1. Первая оплата (с сайта GetCourse, пока без telegram_id)
  const sub = applyGetCourseEvent(
    store,
    {
      event: 'subscribed',
      gc_user_id: '778899',
      email: 'Vika@Example.COM',
      name: 'Виктория',
      order_id: 'ORD-101',
      paid_until: '2027-02-04T23:59:59Z',
    },
    now
  );
  store = sub.store;
  assert.equal(sub.record.status, 'active');
  assert.equal(sub.record.email, 'vika@example.com');
  assert.equal(sub.record.gcUserId, '778899');
  assert.equal(sub.record.telegramId, undefined);

  // 2. Продление (появился telegram_id + новая дата paid_until)
  const ren = applyGetCourseEvent(
    store,
    {
      event: 'renewed',
      email: 'vika@example.com',
      telegram_id: '551122',
      paid_until: '2027-03-04T23:59:59Z',
    },
    now
  );
  store = ren.store;
  assert.equal(ren.record.status, 'active');
  assert.equal(ren.record.telegramId, 'tg_551122');
  assert.equal(ren.record.paidUntilIso, '2027-03-04T23:59:59.000Z');

  // 3. Неудачное автосписание (льготный период past_due)
  const fail = applyGetCourseEvent(
    store,
    { event: 'payment_failed', telegram_id: 'tg_551122' },
    now
  );
  store = fail.store;
  assert.equal(fail.record.status, 'past_due');
  assert.equal(resolveEffectiveStatus(fail.record, new Date('2026-12-25T10:00:00Z')), 'past_due');
  // После окончания grace-периода (3 дня) автоматически становится expired
  assert.equal(resolveEffectiveStatus(fail.record, new Date('2026-12-28T10:00:00Z')), 'expired');

  // 4. Отмена/окончание
  const exp = applyGetCourseEvent(store, { event: 'expired', telegram_id: 'tg_551122' }, now);
  assert.equal(exp.record.status, 'expired');
  assert.equal(resolveEffectiveStatus(exp.record, now), 'expired');
});

test('Account binding via email claim & gc_ deep-link prevents hijacking by other Telegram user', () => {
  let store = createEmptyStore();
  store = applyGetCourseEvent(store, {
    event: 'subscribed',
    gc_user_id: '9001',
    email: 'alina@dance.ru',
    paid_until: '2027-02-05T00:00:00Z',
  }).store;

  const claimedByAlina = claimRecordForTelegram(store, {
    telegramId: 'tg_1001',
    email: 'Alina@dance.ru',
  });
  assert.equal(claimedByAlina.claimed, true);
  store = claimedByAlina.store;
  assert.equal(findSubscriptionByTelegramId(store, '1001')?.email, 'alina@dance.ru');

  // Чужой Telegram не может перехватить уже привязанную оплату
  const hijackAttempt = claimRecordForTelegram(store, {
    telegramId: 'tg_9999',
    claimCode: 'gc_9001',
  });
  assert.equal(hijackAttempt.claimed, false);
  assert.equal(hijackAttempt.reason, 'already_bound_to_other_user');
});

test('Telegram WebApp initData HMAC-SHA256 verification accepts valid and rejects tampered payloads', () => {
  const botToken = '123456:TEST_BOT_SECRET_TOKEN';
  const validInitData = buildSignedInitData(botToken, 424242, 'gc_778899');
  const ok = verifyTelegramInitData(validInitData, botToken);
  assert.equal(ok.valid, true);
  assert.equal(ok.telegramId, 'tg_424242');
  assert.equal(ok.startParam, 'gc_778899');

  const tampered = validInitData.replace('gc_778899', 'gc_000001');
  const bad = verifyTelegramInitData(tampered, botToken);
  assert.equal(bad.valid, false);
});

test('Checkout URL appends telegram_id & two-stage cohort launch (Jan 4 app countdown, Jan 11 lessons/billing)', () => {
  const url = buildGetCourseCheckoutUrl('https://school.example.com/pay?tariff=base', 'tg_777');
  assert.equal(url, 'https://school.example.com/pay?tariff=base&telegram_id=tg_777');

  const cohortEnv = {
    ENFORCE_COHORT_START: 'true',
    CLUB_APP_OPEN_DATE: '2027-01-04',
    CLUB_APP_OPEN_LABEL: '4 января',
    CLUB_LESSONS_START_DATE: '2027-01-11',
    CLUB_LESSONS_START_LABEL: '11 января',
  };

  // Этап 1: до 4 января — показан таймер «Доступ откроется 4 января», уроки закрыты
  const stageCountdown = computeCohortAccess(new Date('2026-12-25T10:00:00+03:00'), cohortEnv);
  assert.equal(stageCountdown.isAppLocked, true);
  assert.equal(stageCountdown.isPreLaunch, true);
  assert.equal(stageCountdown.appOpenLabel, '4 января');
  assert.equal(stageCountdown.lessonsStartLabel, '11 января');

  // Этап 2: 4–10 января — приложение и онбординг открыты, но уроки и месяц ещё ждут 11 января
  const stageOnboarding = computeCohortAccess(new Date('2027-01-06T12:00:00+03:00'), cohortEnv);
  assert.equal(stageOnboarding.isAppLocked, false);
  assert.equal(stageOnboarding.isPreLaunch, true);

  // Этап 3: с 11 января — уроки открыты, стартует оплаченный месяц
  const stageLive = computeCohortAccess(new Date('2027-01-11T09:00:00+03:00'), cohortEnv);
  assert.equal(stageLive.isAppLocked, false);
  assert.equal(stageLive.isPreLaunch, false);

  // При явном отключении оба ограничения сняты
  const bypassed = computeCohortAccess(new Date('2026-12-25T10:00:00+03:00'), {
    ...cohortEnv,
    ENFORCE_COHORT_START: 'false',
  });
  assert.equal(bypassed.isAppLocked, false);
  assert.equal(bypassed.isPreLaunch, false);
});

test('December subscription without explicit paid_until starts billing month on Jan 11 -> Feb 11', () => {
  const store = createEmptyStore();
  const res = applyGetCourseEvent(
    store,
    {
      event: 'subscribed',
      gc_user_id: '332211',
      email: 'sofia@club.ru',
      telegram_id: '998877',
    },
    new Date('2026-12-24T15:00:00+03:00')
  );
  assert.equal(res.record.status, 'active');
  assert.equal(formatRuDateLabel(res.record.paidUntilIso), '11 февраля 2027');
});

test('GetCourse Import API resolves URLs, encodes Base64 params, and creates deals cleanly', async () => {
  assert.equal(resolveGetCourseBaseUrl('myschool'), 'https://myschool.getcourse.ru');
  assert.equal(resolveGetCourseBaseUrl('myschool.getcourse.ru/'), 'https://myschool.getcourse.ru');
  assert.equal(resolveGetCourseBaseUrl('https://club.example.ru/'), 'https://club.example.ru');

  const payload = buildGetCourseDealPayload({
    email: ' Dasha@Dance.ru ',
    firstName: 'Дарья',
    telegramId: '774411',
    offerCode: 'CLUB_BASE',
    dealCost: '2990',
    telegramFieldName: 'telegram_id',
  });
  assert.equal(payload.user.email, 'dasha@dance.ru');
  assert.equal(payload.user.addfields?.telegram_id, 'tg_774411');
  assert.equal(payload.system.return_payment_link, 1);
  assert.equal(payload.system.refresh_if_exists, 1);
  assert.equal(payload.deal.offer_code, 'CLUB_BASE');
  assert.equal(payload.deal.deal_cost, 2990);

  const decoded = JSON.parse(Buffer.from(encodeGetCourseParams(payload), 'base64').toString('utf8'));
  assert.equal(decoded.user.addfields.telegram_id, 'tg_774411');

  let capturedUrl = '';
  let capturedBody = '';
  const fakeSecret = 'TEST_SECRET_DO_NOT_LEAK';
  const okResult = await createGetCourseDeal({
    email: 'dasha@dance.ru',
    telegramId: '774411',
    env: {
      GETCOURSE_API_KEY: fakeSecret,
      GETCOURSE_ACCOUNT_NAME: 'testclub',
      GETCOURSE_OFFER_CODE: 'CLUB_BASE',
    },
    fetchImpl: (async (url: string, init?: RequestInit) => {
      capturedUrl = String(url);
      capturedBody = String(init?.body || '');
      return {
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            success: 'true',
            action: 'add',
            result: {
              success: 'true',
              deal_id: 45123,
              deal_number: '100-45',
              user_id: 889900,
              payment_link: 'https://testclub.getcourse.ru/pay/rc/abc123',
            },
          }),
      } as unknown as Response;
    }) as typeof fetch,
  });

  assert.equal(capturedUrl, 'https://testclub.getcourse.ru/pl/api/deals');
  const form = new URLSearchParams(capturedBody);
  assert.equal(form.get('action'), 'add');
  assert.equal(form.get('key'), fakeSecret);
  assert.equal(okResult.ok, true);
  assert.equal(okResult.paymentLink, 'https://testclub.getcourse.ru/pay/rc/abc123');
  assert.equal(okResult.dealId, '45123');
  assert.equal(okResult.gcUserId, '889900');

  const failResult = await createGetCourseDeal({
    email: 'dasha@dance.ru',
    telegramId: '774411',
    env: {
      GETCOURSE_API_KEY: fakeSecret,
      GETCOURSE_ACCOUNT_NAME: 'testclub',
    },
    fetchImpl: (async () =>
      ({
        ok: true,
        status: 200,
        text: async () =>
          JSON.stringify({
            success: true,
            result: {
              success: false,
              error_message: 'Предложение не найдено',
            },
          }),
      }) as unknown as Response) as typeof fetch,
  });
  assert.equal(failResult.ok, false);
  assert.equal(failResult.error, 'Предложение не найдено');
  assert.equal(failResult.error?.includes(fakeSecret), false);
});

test('Pending API checkout pre-links telegramId and does not downgrade active subscriptions', () => {
  let store = createEmptyStore();
  store = registerPendingCheckout(store, {
    telegramId: '881199',
    email: 'Kira@Heels.ru',
    gcUserId: '5001',
    orderId: 'ORD-55',
  }).store;

  const afterWebhook = applyGetCourseEvent(store, {
    event: 'subscribed',
    email: 'kira@heels.ru',
    paid_until: '2027-02-10T23:59:59Z',
  });
  assert.equal(afterWebhook.record.telegramId, 'tg_881199');
  assert.equal(afterWebhook.record.status, 'active');

  // Повторный вызов registerPendingCheckout для уже активной участницы не сбрасывает статус
  const preserved = registerPendingCheckout(afterWebhook.store, {
    telegramId: '881199',
    email: 'kira@heels.ru',
    orderId: 'ORD-56',
  });
  assert.equal(preserved.record.status, 'active');
  assert.equal(preserved.record.paidUntilIso, '2027-02-10T23:59:59.000Z');
});

test('Unexpanded GetCourse placeholders do not overwrite telegramId, order_id fallback works, and claim prefers paid record', () => {
  let store = createEmptyStore();
  // Предварительный чекаут с реальным telegramId и заказом
  store = registerPendingCheckout(store, {
    telegramId: '555001',
    email: 'olga@dance.ru',
    orderId: 'ORD-777',
  }).store;

  // Прилетает вебхук с нераскрытым шаблоном {object.user.telegram_id} и пустым email — связываем по order_id!
  const afterBadPlaceholder = applyGetCourseEvent(store, {
    event: 'subscribed',
    telegram_id: '{object.user.telegram_id}',
    email: '{object.user.email}',
    order_id: 'ORD-777',
    paid_until: '2027-02-15T23:59:59Z',
  });
  assert.equal(afterBadPlaceholder.record.telegramId, 'tg_555001');
  assert.equal(afterBadPlaceholder.record.status, 'active');

  // Запись с неоплаченным чекаутом возвращает reason: 'not_paid'
  let unpaidStore = createEmptyStore();
  unpaidStore = registerPendingCheckout(unpaidStore, {
    email: 'newbie@dance.ru',
    orderId: 'ORD-100',
  }).store;
  const unpaidClaim = claimRecordForTelegram(unpaidStore, {
    telegramId: '999001',
    email: 'newbie@dance.ru',
  });
  assert.equal(unpaidClaim.claimed, false);
  assert.equal(unpaidClaim.reason, 'not_paid');

  // При наличии и неоплаченного, и оплаченного заказа на один email — claim выбирает оплаченный
  let dualStore = applyGetCourseEvent(unpaidStore, {
    event: 'subscribed',
    email: 'newbie@dance.ru',
    telegram_id: '{object.user.telegram_id}',
    order_id: 'ORD-101',
    paid_until: '2027-02-20T23:59:59Z',
  }).store;
  // Искусственно добавим ещё одну неоплаченную запись с тем же email сверху
  dualStore = {
    ...dualStore,
    records: [
      {
        id: 'pending_newer',
        email: 'newbie@dance.ru',
        status: 'none',
        updatedAtIso: '2027-01-02T00:00:00.000Z',
      },
      ...dualStore.records,
    ],
  };
  const paidClaim = claimRecordForTelegram(dualStore, {
    telegramId: '999001',
    email: 'newbie@dance.ru',
  });
  assert.equal(paidClaim.claimed, true);
  assert.equal(paidClaim.record?.status, 'active');
  assert.equal(paidClaim.record?.telegramId, 'tg_999001');

  // registerPendingCheckout не теряет unmatchedPayments и webhookLogs
  const withLogs = {
    records: [],
    unmatchedPayments: [
      {
        id: 'unm_1',
        eventType: 'subscribed',
        email: 'lost@dance.ru',
        receivedAtIso: '2027-01-01T00:00:00.000Z',
        resolved: false,
      },
    ],
    webhookLogs: [
      {
        id: 'whl_1',
        receivedAtIso: '2027-01-01T00:00:00.000Z',
        method: 'POST',
        statusCode: 200,
        ok: true,
        event: 'subscribed',
      },
    ],
  };
  const afterPending = registerPendingCheckout(withLogs, {
    telegramId: '112233',
    email: 'test@dance.ru',
  }).store;
  assert.equal(afterPending.unmatchedPayments?.length, 1);
  assert.equal(afterPending.webhookLogs?.length, 1);
});

test('Auto-renew accepts string query values and toggles disabled/enabled on same order_id', () => {
  let store = createEmptyStore();
  const now = new Date('2027-01-12T10:00:00+03:00');
  store = applyGetCourseEvent(
    store,
    { event: 'subscribed', order_id: 'ORD-AR-1', telegram_id: 'tg_333444', email: 'ar@club.ru' },
    now
  ).store;
  assert.equal(findSubscriptionByTelegramId(store, 'tg_333444')?.autoRenewStatus, 'enabled');

  const off1 = applyGetCourseEvent(
    store,
    { event: 'autorenew_disabled', auto_renew: 'false', order_id: 'ORD-AR-1', email: 'ar@club.ru' },
    now
  );
  assert.equal(off1.duplicate, false);
  assert.equal(off1.record.autoRenewStatus, 'disabled');
  assert.equal(off1.record.status, 'active');

  const onAgain = applyGetCourseEvent(
    off1.store,
    { event: 'autorenew_enabled', auto_renew: 'true', order_id: 'ORD-AR-1', email: 'ar@club.ru' },
    now
  );
  assert.equal(onAgain.duplicate, false);
  assert.equal(onAgain.record.autoRenewStatus, 'enabled');

  const off2 = applyGetCourseEvent(
    onAgain.store,
    { event: 'autorenew_disabled', auto_renew: '0', order_id: 'ORD-AR-1', email: 'ar@club.ru' },
    now
  );
  assert.equal(off2.duplicate, false);
  assert.equal(off2.record.autoRenewStatus, 'disabled');
});

test('Manual access grant activates user immediately and preserves webhookLogs', () => {
  const store = {
    records: [],
    unmatchedPayments: [],
    webhookLogs: [
      {
        id: 'whl_keep_1',
        receivedAtIso: '2026-12-29T10:00:00.000Z',
        method: 'GET',
        statusCode: 200,
        ok: true,
        event: 'subscribed',
      },
    ],
  };
  const granted = applyManualAccessOverride(
    store,
    {
      telegramId: '555666',
      mode: 'grant',
      untilIso: '2027-03-01T23:59:59+03:00',
      actorId: 'tech_staff',
    },
    new Date('2026-12-29T10:30:00+03:00')
  );
  assert.equal(granted.record.manualAccessOverride?.mode, 'grant');
  assert.equal(resolveEffectiveStatus(granted.record, new Date('2026-12-29T10:30:00+03:00')), 'active');
  assert.equal(granted.store.webhookLogs?.length, 1);
  assert.equal(granted.store.webhookLogs?.[0].id, 'whl_keep_1');
});

test('Bot /start gc_{uid} pre-links telegramId before GetCourse webhook arrives', () => {
  const pending = registerPendingCheckout(createEmptyStore(), {
    telegramId: 'tg_777',
    gcUserId: '888999',
    name: 'Катя',
  });
  const afterWebhook = applyGetCourseEvent(pending.store, {
    event: 'subscribed',
    gc_user_id: '888999',
    order_id: 'ORD-777',
  });
  assert.equal(afterWebhook.record.telegramId, 'tg_777');
  assert.equal(afterWebhook.record.status, 'active');
});

console.log('ALL GETCOURSE SUBSCRIPTION & TELEGRAM AUTH TESTS PASSED');
