# Интеграция оплат GetCourse <-> Telegram Mini App

## Что уже реализовано в коде Mini App
- `POST/GET /api/getcourse-webhook` (`api/getcourse-webhook.ts` + `server/app.ts`) — принимает вебхуки GetCourse (`subscribed`, `renewed`, `payment_failed`, `expired`), проверяет `GETCOURSE_WEBHOOK_SECRET` и сохраняет статус подписки.
- `GET/POST /api/subscription` (`api/subscription.ts` + `server/app.ts`):
  - проверяет подпись `Telegram.WebApp.initData` через `TELEGRAM_BOT_TOKEN`;
  - связывает покупку по deep-link (`?startapp=gc_<uid>` / `?start=gc_<uid>`) или по кнопке **«Привязать оплату по email»** внутри Mini App;
  - отдаёт статус доступа (`active`, `past_due`, `expired`, `none`), дату `paid_until`, льготный период при сбое оплаты (`grace_until`), ссылку на оплату с подставленным `telegram_id` и режим предстарта до официальной даты (`24 декабря -> 4 января`: онбординг и Точка А открыты, уроки закрыты до старта).
- Постоянное хранение: автоматически подключается к **Supabase** (`club_subscriptions`, SQL в `docs/supabase_subscriptions.sql`) или **Upstash Redis REST**, если заданы переменные окружения.

---

## Чек-лист настройки со стороны GetCourse (для Ксюши)

1. **Доп. поле пользователя `telegram_id`** (строка) в GetCourse — заполняется из параметра ссылки `?telegram_id=...`, когда участница переходит на оплату/продление из Mini App.
2. **4 процесса в GetCourse → действие «Вызвать URL»** на адрес:
   `https://<ваш-домен-vercel>/api/getcourse-webhook?secret=<GETCOURSE_WEBHOOK_SECRET>`
   - **Покупка / активация:** `event=subscribed&gc_user_id={uid}&email={email}&name={first_name}&order_id={order_id}&telegram_id={telegram_id}&paid_until={YYYY-MM-DD}`
   - **Успешное автопродление:** `event=renewed&gc_user_id={uid}&email={email}&telegram_id={telegram_id}&paid_until={YYYY-MM-DD}`
   - **Не прошла оплата продления:** `event=payment_failed&gc_user_id={uid}&email={email}&telegram_id={telegram_id}` (Mini App даст мягкое предупреждение и льготный период 3 дня по умолчанию)
   - **Отмена / окончание подписки:** `event=expired&gc_user_id={uid}&email={email}&telegram_id={telegram_id}`
3. **Кнопка после оплаты (страница благодарности + письмо):**
   - Вход в Mini App напрямую с параметром: `https://t.me/<BOT_USERNAME>/<APP_SHORT_NAME>?startapp=gc_{uid}`
   - Либо через бота: `https://t.me/<BOT_USERNAME>?start=gc_{uid}` (бот открывает кнопку Mini App с передачей `startapp=gc_{uid}`).

---

## Переменные окружения на Vercel (Project Settings → Environment Variables)

1. `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY` (выполнив предварительно `docs/supabase_subscriptions.sql` в Supabase SQL Editor).
2. `TELEGRAM_BOT_TOKEN` — токен бота от `@BotFather`.
3. `GETCOURSE_WEBHOOK_SECRET` — любая длинная случайная строка (передаётся Ксюше для процессов GetCourse).
4. `GETCOURSE_CHECKOUT_URL` — прямая ссылка на платёжную форму тарифа на GetCourse.
5. `CLUB_SUPPORT_URL` — ссылка на Telegram-поддержку (например `https://t.me/...`).
6. Переключатели боевого режима (ставить `true`, когда всё протестировано):
   - `ENFORCE_SUBSCRIPTION_GATE=true` (включает строгий paywall без демо-активации)
   - `ENFORCE_COHORT_START=true`
   - `CLUB_COHORT_START_DATE=2027-01-04`
   - `CLUB_COHORT_START_LABEL=4 января`
