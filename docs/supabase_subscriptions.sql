-- Таблица подписок GetCourse <-> Telegram Mini App для Supabase
CREATE TABLE IF NOT EXISTS public.club_subscriptions (
  id TEXT PRIMARY KEY,
  telegram_id TEXT UNIQUE,
  gc_user_id TEXT,
  email TEXT,
  phone TEXT,
  name TEXT,
  order_id TEXT,
  status TEXT NOT NULL DEFAULT 'none'
    CHECK (status IN ('active', 'past_due', 'expired', 'pending_renewal', 'none')),
  paid_period_start_iso TEXT,
  paid_until_iso TEXT,
  access_until_iso TEXT,
  next_billing_iso TEXT,
  auto_renew_status TEXT NOT NULL DEFAULT 'unknown'
    CHECK (auto_renew_status IN ('enabled', 'disabled', 'unknown')),
  grace_until_iso TEXT,
  last_payment_failed_at_iso TEXT,
  manual_access_override JSONB,
  processed_event_keys JSONB NOT NULL DEFAULT '[]'::jsonb,
  last_event TEXT,
  updated_at_iso TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_club_subscriptions_telegram_id
  ON public.club_subscriptions (telegram_id);

CREATE INDEX IF NOT EXISTS idx_club_subscriptions_email
  ON public.club_subscriptions (email);

CREATE INDEX IF NOT EXISTS idx_club_subscriptions_gc_user_id
  ON public.club_subscriptions (gc_user_id);

-- Таблица логов уведомлений с дедупликацией по event_key
CREATE TABLE IF NOT EXISTS public.notification_events (
  id TEXT PRIMARY KEY,
  event_key TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  telegram_id TEXT NOT NULL,
  text TEXT NOT NULL,
  status TEXT NOT NULL,
  created_at_iso TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_notification_events_tg
  ON public.notification_events (telegram_id);

-- Дополнение существующей таблицы при повторном прогоне миграции
ALTER TABLE public.club_subscriptions ADD COLUMN IF NOT EXISTS paid_period_start_iso TEXT;
ALTER TABLE public.club_subscriptions ADD COLUMN IF NOT EXISTS access_until_iso TEXT;
ALTER TABLE public.club_subscriptions ADD COLUMN IF NOT EXISTS next_billing_iso TEXT;
ALTER TABLE public.club_subscriptions ADD COLUMN IF NOT EXISTS auto_renew_status TEXT NOT NULL DEFAULT 'unknown';
ALTER TABLE public.club_subscriptions ADD COLUMN IF NOT EXISTS last_payment_failed_at_iso TEXT;
ALTER TABLE public.club_subscriptions ADD COLUMN IF NOT EXISTS manual_access_override JSONB;
ALTER TABLE public.club_subscriptions ADD COLUMN IF NOT EXISTS processed_event_keys JSONB NOT NULL DEFAULT '[]'::jsonb;
