-- Таблицы продуктовой аналитики (22 метрики, 5 блоков) для Supabase
CREATE TABLE IF NOT EXISTS public.product_metric_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  telegram_id TEXT NOT NULL,
  timestamp_iso TEXT NOT NULL,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_metric_events_type
  ON public.product_metric_events (event_type);

CREATE INDEX IF NOT EXISTS idx_metric_events_tg
  ON public.product_metric_events (telegram_id);

CREATE TABLE IF NOT EXISTS public.weekly_surveys (
  id TEXT PRIMARY KEY,
  telegram_id TEXT NOT NULL,
  week_number INTEGER NOT NULL,
  clarity INTEGER NOT NULL CHECK (clarity BETWEEN 1 AND 5),
  usefulness INTEGER NOT NULL CHECK (usefulness BETWEEN 1 AND 5),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('too_easy', 'just_right', 'too_hard')),
  support TEXT NOT NULL CHECK (support IN ('not_enough', 'just_right', 'too_much')),
  comment TEXT,
  created_at_iso TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_weekly_surveys_tg
  ON public.weekly_surveys (telegram_id);
