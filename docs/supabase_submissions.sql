-- Таблица видеоработ участниц (Точка А / ДЗ / Точка Б -> Kinescope -> Куратор) для Supabase
CREATE TABLE IF NOT EXISTS public.club_submissions (
  id TEXT PRIMARY KEY,
  member_telegram_id TEXT NOT NULL,
  member_name TEXT,
  member_username TEXT,
  type TEXT NOT NULL CHECK (type IN ('diagnostic', 'practice', 'checkpoint', 'point_b')),
  discipline_id TEXT,
  lesson_id TEXT,
  week_number INTEGER,
  attempt_number INTEGER NOT NULL DEFAULT 1,
  submitted_at TEXT NOT NULL,
  video_title TEXT NOT NULL,
  video_source_type TEXT NOT NULL CHECK (video_source_type IN ('file', 'link', 'demo')),
  video_url TEXT,
  kinescope_video_id TEXT,
  kinescope_embed_url TEXT,
  kinescope_play_url TEXT,
  kinescope_status TEXT,
  poster_url TEXT,
  duration_label TEXT NOT NULL,
  member_comment TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'submitted'
    CHECK (status IN ('not_submitted', 'submitted', 'in_review', 'more_video_needed', 'revision_needed', 'approved')),
  review_started_at TEXT,
  curator_name TEXT,
  curator_feedback TEXT,
  curator_structured_feedback JSONB,
  curator_timecodes JSONB,
  reviewed_at TEXT,
  updated_at_iso TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_club_submissions_member
  ON public.club_submissions (member_telegram_id, updated_at_iso DESC);

CREATE INDEX IF NOT EXISTS idx_club_submissions_status
  ON public.club_submissions (status, updated_at_iso DESC);
