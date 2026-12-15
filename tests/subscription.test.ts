import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import {
  applyGetCourseEvent,
  buildGetCourseCheckoutUrl,
  claimRecordForTelegram,
  computeCohortAccess,
  createEmptyStore,
  findSubscriptionByTelegramId,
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

test('Checkout URL appends telegram_id & Cohort Pre-Launch locks lessons until Jan 4', () => {
  const url = buildGetCourseCheckoutUrl('https://school.example.com/pay?tariff=base', 'tg_777');
  assert.equal(url, 'https://school.example.com/pay?tariff=base&telegram_id=tg_777');

  const preLaunch = computeCohortAccess(new Date('2026-12-25T10:00:00+03:00'), {
    ENFORCE_COHORT_START: 'true',
    CLUB_COHORT_START_DATE: '2027-01-04',
    CLUB_COHORT_START_LABEL: '4 января',
  });
  assert.equal(preLaunch.isPreLaunch, true);
  assert.equal(preLaunch.cohortStartLabel, '4 января');

  const launched = computeCohortAccess(new Date('2027-01-04T09:00:00+03:00'), {
    ENFORCE_COHORT_START: 'true',
    CLUB_COHORT_START_DATE: '2027-01-04',
    CLUB_COHORT_START_LABEL: '4 января',
  });
  assert.equal(launched.isPreLaunch, false);
});

console.log('ALL GETCOURSE SUBSCRIPTION & TELEGRAM AUTH TESTS PASSED');
