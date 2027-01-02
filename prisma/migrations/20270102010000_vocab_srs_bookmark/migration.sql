-- Additive migration: add Spaced Repetition (SM-2) & Bookmark fields to vocab_progress
ALTER TABLE "vocab_progress"
  ADD COLUMN IF NOT EXISTS "is_starred" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "repetitions" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "interval_days" INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "ease_factor" DOUBLE PRECISION NOT NULL DEFAULT 2.5,
  ADD COLUMN IF NOT EXISTS "next_review_at" TIMESTAMP(3);

CREATE INDEX IF NOT EXISTS "vocab_progress_user_id_next_review_at_idx"
  ON "vocab_progress"("user_id", "next_review_at");

CREATE INDEX IF NOT EXISTS "vocab_progress_user_id_is_starred_idx"
  ON "vocab_progress"("user_id", "is_starred");
