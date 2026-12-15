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
  paid_until_iso TEXT,
  grace_until_iso TEXT,
  last_event TEXT,
  updated_at_iso TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_club_subscriptions_telegram_id
  ON public.club_subscriptions (telegram_id);

CREATE INDEX IF NOT EXISTS idx_club_subscriptions_email
  ON public.club_subscriptions (email);

CREATE INDEX IF NOT EXISTS idx_club_subscriptions_gc_user_id
  ON public.club_subscriptions (gc_user_id);
