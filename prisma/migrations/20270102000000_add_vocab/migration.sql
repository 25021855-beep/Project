-- CreateEnum
CREATE TYPE "VocabWordType" AS ENUM (
    'NOUN',
    'VERB',
    'ADJ',
    'ADV',
    'PHRASAL_VERB',
    'COLLOCATION',
    'COMPOUND',
    'PHRASE'
);

-- CreateEnum
CREATE TYPE "VocabSourceType" AS ENUM ('SYSTEM', 'PDF', 'MANUAL');

-- CreateTable
CREATE TABLE "vocab_decks" (
    "id" TEXT NOT NULL,
    "user_id" UUID,
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL DEFAULT 'Chung',
    "description" TEXT NOT NULL DEFAULT '',
    "source_type" "VocabSourceType" NOT NULL DEFAULT 'SYSTEM',
    "file_name" TEXT,
    "storage_path" TEXT,
    "word_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vocab_decks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocab_words" (
    "id" TEXT NOT NULL,
    "deck_id" TEXT NOT NULL,
    "term" TEXT NOT NULL,
    "word_type" "VocabWordType" NOT NULL DEFAULT 'NOUN',
    "phonetic" TEXT NOT NULL DEFAULT '',
    "meaning_vi" TEXT NOT NULL,
    "example_en" TEXT NOT NULL DEFAULT '',
    "example_vi" TEXT NOT NULL DEFAULT '',
    "word_forms" TEXT NOT NULL DEFAULT '',
    "topic" TEXT NOT NULL DEFAULT 'Chung',
    "is_system" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vocab_words_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vocab_progress" (
    "id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "word_id" TEXT NOT NULL,
    "mastered" BOOLEAN NOT NULL DEFAULT false,
    "correct_count" INTEGER NOT NULL DEFAULT 0,
    "wrong_count" INTEGER NOT NULL DEFAULT 0,
    "last_reviewed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vocab_progress_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "vocab_decks_user_id_source_type_idx" ON "vocab_decks"("user_id", "source_type");
CREATE INDEX "vocab_decks_topic_source_type_idx" ON "vocab_decks"("topic", "source_type");
CREATE INDEX "vocab_words_deck_id_idx" ON "vocab_words"("deck_id");
CREATE INDEX "vocab_words_topic_is_system_idx" ON "vocab_words"("topic", "is_system");
CREATE INDEX "vocab_words_word_type_idx" ON "vocab_words"("word_type");
CREATE UNIQUE INDEX "vocab_progress_user_id_word_id_key" ON "vocab_progress"("user_id", "word_id");
CREATE INDEX "vocab_progress_user_id_mastered_idx" ON "vocab_progress"("user_id", "mastered");

-- AddForeignKey
ALTER TABLE "vocab_decks" ADD CONSTRAINT "vocab_decks_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "vocab_words" ADD CONSTRAINT "vocab_words_deck_id_fkey"
    FOREIGN KEY ("deck_id") REFERENCES "vocab_decks"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "vocab_progress" ADD CONSTRAINT "vocab_progress_user_id_fkey"
    FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "vocab_progress" ADD CONSTRAINT "vocab_progress_word_id_fkey"
    FOREIGN KEY ("word_id") REFERENCES "vocab_words"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) CHO 3 BẢNG TỪ VỰNG
-- =============================================================================
ALTER TABLE "vocab_decks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "vocab_words" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "vocab_progress" ENABLE ROW LEVEL SECURITY;

-- Người dùng xem được bộ từ hệ thống hoặc bộ từ PDF/thủ công của chính mình
CREATE POLICY "vocab_decks_select_own_or_system"
ON "vocab_decks" FOR SELECT
TO authenticated
USING (source_type = 'SYSTEM' OR auth.uid() = user_id);

-- Từ vựng thuộc bộ hệ thống hoặc bộ của chính người dùng
CREATE POLICY "vocab_words_select_own_or_system"
ON "vocab_words" FOR SELECT
TO authenticated
USING (
    is_system = true
    OR EXISTS (
        SELECT 1 FROM "vocab_decks" d
        WHERE d.id = vocab_words.deck_id
          AND d.user_id = auth.uid()
    )
);

-- Tiến độ học từ chỉ người sở hữu đọc được
CREATE POLICY "vocab_progress_select_own"
ON "vocab_progress" FOR SELECT
TO authenticated
USING (auth.uid() = user_id);
