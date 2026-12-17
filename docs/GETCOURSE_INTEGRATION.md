# Интеграция оплат GetCourse <-> Telegram Mini App

## 1. Как работает связка (Import API + Вебхуки)

### A. Создание заказа и получение ссылки из Mini App (Import API)
- Endpoint бэкенда Mini App: `POST /api/getcourse-checkout` (`api/getcourse-checkout.ts` + `server/app.ts`), обёрнут над общим клиентом `api/_getcourseApi.mjs`.
- Когда участница нажимает **«Оплатить подписку»** / **«Продлить подписку»** и вводит email:
  1. Сервер проверяет подпись `Telegram.WebApp.initData` (если задан `TELEGRAM_BOT_TOKEN`).
  2. Формирует JSON, кодирует его в Base64 (`params`) и отправляет `POST https://<GETCOURSE_ACCOUNT_NAME>/pl/api/deals` в формате `application/x-www-form-urlencoded` (`action=add`, `key=<GETCOURSE_API_KEY>`, `params=<base64>`):
     - `user.email`, `user.first_name`, `user.last_name`, `user.addfields.telegram_id = "tg_<id>"`;
     - `system.refresh_if_exists = 1` и `system.return_payment_link = 1`;
     - `deal.offer_code` (код предложения тарифа), `deal.product_title`, `deal.deal_cost` (если указан).
  3. Получает от GetCourse готовый `payment_link`, сохраняет предварительную связку `telegramId <-> email <-> gcUserId` (`registerPendingCheckout`) и сразу открывает страницу оплаты через `Telegram.WebApp.openLink`.
  - Если `GETCOURSE_API_KEY` и `GETCOURSE_ACCOUNT_NAME` не заданы, UI автоматически использует запасную прямую ссылку `GETCOURSE_CHECKOUT_URL?telegram_id=...`.

### B. Подтверждение оплаты и ежемесячные продления (Вебхуки GetCourse)
Import API GetCourse только создаёт заказ и выдаёт ссылку на оплату — факт прохождения платежа и автопродления приходят от GetCourse через процессы:
- `POST/GET /api/getcourse-webhook` (`api/getcourse-webhook.ts` + `server/app.ts`) — принимает вебхуки GetCourse (`subscribed`, `renewed`, `payment_failed`, `expired`), проверяет `GETCOURSE_WEBHOOK_SECRET` и обновляет статус подписки.
- `GET/POST /api/subscription` (`api/subscription.ts` + `server/app.ts`):
  - проверяет подпись `Telegram.WebApp.initData` через `TELEGRAM_BOT_TOKEN`;
  - передаёт на клиент флаг `apiCheckoutEnabled` (показывать ли форму оплаты через Import API);
  - связывает покупку по deep-link (`?startapp=gc_<uid>` / `?start=gc_<uid>`) или по кнопке **«Покупала с сайта GetCourse — привязать по email»** внутри Mini App;
  - отдаёт статус доступа (`active`, `past_due`, `expired`, `none`), дату `paid_until`, льготный период при сбое оплаты (`grace_until`) и двухэтапный запуск потока:
    - до **4 января** (`isAppLocked = true`) — экран-таймер обратного отсчёта «Доступ откроется 4 января»;
    - с **4 по 11 января** (`isAppLocked = false`, `isPreLaunch = true`) — открыты вход в приложение, онбординг и сдача Точки А, уроки закрыты;
    - с **11 января** (`isPreLaunch = false`) — открываются уроки, и с 11 января отсчитывается оплаченный месяц подписки (до `11 февраля 2027`).
- Постоянное хранение: автоматически подключается к **Supabase** (`club_subscriptions`, SQL в `docs/supabase_subscriptions.sql`) или **Upstash Redis REST**, если заданы переменные окружения.

---

## 2. Чек-лист настройки тестового и боевого аккаунта GetCourse

1. **Тариф GetCourse:** Убедитесь, что аккаунт находится на платном тарифе или активирован рабочий API-модуль (на триальном тарифе GetCourse блокирует вызовы `/pl/api/deals`).
2. **Доп. поле пользователя `telegram_id`** (тип «Строка») в разделе *Настройки аккаунта → Пользователи → Дополнительные поля* (для передачи из Mini App и из параметра ссылки).
3. **Предложение (оффер) тарифа** в GetCourse: задайте ему уникальный код (или скопируйте существующий) и впишите в `GETCOURSE_OFFER_CODE`. Подключите платёжный модуль/тестовую оплату, иначе GetCourse создаст заказ, но может не вернуть `payment_link`.
4. **4 процесса в GetCourse → действие «Вызвать URL»** на адрес:
   `https://<ваш-домен-vercel>/api/getcourse-webhook?secret=<GETCOURSE_WEBHOOK_SECRET>`
   - **Покупка / активация:** `event=subscribed&gc_user_id={uid}&email={email}&name={first_name}&order_id={order_id}&telegram_id={telegram_id}&paid_until={YYYY-MM-DD}`
   - **Успешное автопродление:** `event=renewed&gc_user_id={uid}&email={email}&telegram_id={telegram_id}&paid_until={YYYY-MM-DD}`
   - **Не прошла оплата продления:** `event=payment_failed&gc_user_id={uid}&email={email}&telegram_id={telegram_id}` (Mini App даст мягкое предупреждение и льготный период 3 дня)
   - **Отмена / окончание подписки:** `event=expired&gc_user_id={uid}&email={email}&telegram_id={telegram_id}`
5. **Кнопка после оплаты (страница благодарности + письмо):**
   - Вход в Mini App напрямую: `https://t.me/<BOT_USERNAME>/<APP_SHORT_NAME>?startapp=gc_{uid}`
   - Либо через бота: `https://t.me/<BOT_USERNAME>?start=gc_{uid}`

---

## 3. Переменные окружения (`.env` локально и Vercel Environment Variables)

> Секретные ключи **никогда** не коммитить в Git и не добавлять с префиксом `VITE_`.

1. **GetCourse Import API (для кнопки оплаты внутри Mini App):**
   - `GETCOURSE_API_KEY` — секретный ключ API из `https://<аккаунт>.getcourse.ru/saas/account/api` (права на чтение и запись).
   - `GETCOURSE_ACCOUNT_NAME` — поддомен или домен вашего GetCourse (например `myclub` или `https://club.example.ru`).
   - `GETCOURSE_OFFER_CODE` — код предложения (оффера) подписки в GetCourse.
   - `GETCOURSE_PRODUCT_TITLE` *(опционально)* — название позиции в заказе (по умолчанию `High Heels Club · Подписка (1 месяц)`).
   - `GETCOURSE_DEAL_COST` *(опционально)* — переопределение цены (если пусто — берётся цена оффера из GetCourse).
   - `GETCOURSE_TELEGRAM_FIELD_NAME` *(опционально)* — системное имя доп. поля в GetCourse (по умолчанию `telegram_id`).
2. **База и Telegram:**
   - `SUPABASE_URL` и `SUPABASE_SERVICE_ROLE_KEY` (выполнив предварительно `docs/supabase_subscriptions.sql` в Supabase SQL Editor).
   - `TELEGRAM_BOT_TOKEN` — токен бота от `@BotFather`.
   - `GETCOURSE_WEBHOOK_SECRET` — любая длинная случайная строка для процессов GetCourse.
   - `GETCOURSE_CHECKOUT_URL` *(запасная прямая ссылка)* и `CLUB_SUPPORT_URL`.
3. **Переключатели боевого режима (запуск по этапам: 4 января вход в приложение, 11 января уроки и месяц):**
   - `ENFORCE_SUBSCRIPTION_GATE=true`
   - `ENFORCE_COHORT_START=true`
   - `CLUB_APP_OPEN_DATE=2027-01-04`
   - `CLUB_APP_OPEN_LABEL=4 января`
   - `CLUB_LESSONS_START_DATE=2027-01-11`
   - `CLUB_LESSONS_START_LABEL=11 января`
