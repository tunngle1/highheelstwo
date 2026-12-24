# Деплой HIGH HEELS CLUB на Timeweb

Проект полностью готов к запуску на **Timeweb Cloud Apps (Docker / Node.js)** и на **Timeweb VPS (Docker Compose или PM2 + Nginx)**.

---

## Вариант 1 — Timeweb Cloud Apps (рекомендуется для быстрого запуска)

1. Зайдите в панель **Timeweb Cloud → Apps → Создать**.
2. Подключите GitHub-репозиторий `tunngle1/highheelstwo`, ветка `main`.
3. Выберите тип сборки:
   - **Dockerfile** *(надёжнее всего — файл уже в корне репозитория)*
   - либо **Node.js 22**:
     - Build command: `npm run build`
     - Start command: `npm start`
4. Порт приложения: `3000`.
5. **База данных PostgreSQL (рекомендуется для Timeweb Cloud):**
   - Создайте **Базу данных PostgreSQL** в Timeweb Cloud.
   - Скопируйте строку подключения (`postgresql://gen_user:ПАРОЛЬ@IP:5432/default_db`) в переменную окружения `DATABASE_URL` вашего App.
   - При первом запуске сервер **сам создаст** таблицу `hhc_kv_store` и сохранит в ней все 6 хранилищ (`subscriptions`, `submissions`, `admin`, `assessments`, `metrics`, `notifications`).
   - В ответе `GET /api/health` должно появиться `"storage": "postgres", "dbConnected": true`.
   - *(Если БД не задавать, можно использовать постоянный диск `/app/data`, Supabase или Upstash Redis.)*
6. В разделе **Переменные окружения** скопируйте нужные ключи из `.env.example`:
   - Обязательно:
     - `NODE_ENV=production`
     - `PORT=3000`
     - `HHC_DATA_DIR=/app/data`
     - `SESSION_SECRET` (случайная строка от 32 символов)
     - `CURATOR_ACCESS_CODE`, `ADMIN_ACCESS_CODE`, `OWNER_ACCESS_CODE` (свои длинные коды, **не** `111111` / `222222` / `999999`)
     - `ENFORCE_SUBSCRIPTION_GATE=true`
     - `ENFORCE_COHORT_START=true`
     - `TELEGRAM_BOT_TOKEN`
     - `KINESCOPE_API_TOKEN`
     - `GETCOURSE_WEBHOOK_SECRET`, `GETCOURSE_API_KEY`, `GETCOURSE_ACCOUNT_NAME`, `GETCOURSE_OFFER_CODE`
     - `APP_URL=https://<ваш-домен>`
7. Нажмите **Задеплоить**.
8. Проверьте `https://<ваш-домен>/api/health` — должно вернуться `{"ok":true,...}`.

---

## Вариант 2 — Timeweb VPS через Docker Compose

```bash
git clone https://github.com/tunngle1/highheelstwo.git
cd highheelstwo
cp .env.example .env
nano .env   # заполнить реальные ключи и коды доступа
mkdir -p data
docker compose up -d --build
```

Проверка:
```bash
docker compose ps
curl http://127.0.0.1:3000/api/health
```

---

## Вариант 3 — Timeweb VPS через PM2 + Nginx (без Docker)

```bash
# Требуется Node.js 20+ (рекомендуется 22)
git clone https://github.com/tunngle1/highheelstwo.git
cd highheelstwo
cp .env.example .env
nano .env   # заполнить реальные ключи и коды доступа
npm ci
npm run build
npx pm2 start ecosystem.config.cjs
npx pm2 save
```

Далее скопируйте `deploy/nginx-timeweb.conf.example` в `/etc/nginx/sites-available/high-heels-club`, замените `app.example.ru` на ваш домен, включите сайт и выпустите SSL через Certbot:

```bash
sudo ln -s /etc/nginx/sites-available/high-heels-club /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d app.example.ru
```

---

## Чек-лист после деплоя на Timeweb

1. **Проверить health-check:** `GET https://<домен>/api/health` → `200 OK`, `ok: true`.
2. **Проверить Telegram Mini App:** обновить URL в `@BotFather` (`/setmenubutton` и/или `Configure Mini App`) на `https://<домен>`.
3. **Переключить GetCourse вебхуки:** в процессах GetCourse заменить домен на `https://<домен>/api/getcourse-webhook?secret=<GETCOURSE_WEBHOOK_SECRET>`.
4. **Убедиться, что демо-обходы выключены:** при `ENFORCE_SUBSCRIPTION_GATE=true` на экране оплаты нет кнопки «Тест: оплата прошла», а вход в админку работает только по серверным кодам.
5. **Безопасность хранилища:** при одном инстансе (`instances: 1` в PM2 / 1 реплика Docker) JSON-файлы в `/app/data` пишутся атомарно. При масштабировании на 2+ реплики обязательно задайте `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY` или `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`.
