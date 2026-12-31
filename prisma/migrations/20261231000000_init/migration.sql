-- CreateEnum
CREATE TYPE "Role" AS ENUM ('USER', 'ADMIN');

-- CreateEnum
CREATE TYPE "Difficulty" AS ENUM ('EASY', 'MEDIUM', 'HARD');

-- CreateEnum
CREATE TYPE "QuestionStatus" AS ENUM ('DRAFT', 'APPROVED');

-- CreateEnum
CREATE TYPE "ExamMode" AS ENUM ('PRACTICE', 'EXAM');

-- CreateEnum
CREATE TYPE "ExamType" AS ENUM ('FULL_TEST', 'MINI_TEST', 'PART_PRACTICE', 'WRONG_RETRY');

-- CreateEnum
CREATE TYPE "AttemptStatus" AS ENUM ('IN_PROGRESS', 'SUBMITTED');

-- CreateTable
CREATE TABLE "profiles" (
    "id" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "full_name" TEXT NOT NULL DEFAULT '',
    "role" "Role" NOT NULL DEFAULT 'USER',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "profiles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "question_groups" (
    "id" TEXT NOT NULL,
    "part" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "topic" TEXT NOT NULL DEFAULT 'Chung',
    "difficulty" "Difficulty" NOT NULL DEFAULT 'MEDIUM',
    "status" "QuestionStatus" NOT NULL DEFAULT 'DRAFT',
    "audio_path" TEXT,
    "image_path" TEXT,
    "passage" TEXT,
    "passage_2" TEXT,
    "passage_3" TEXT,
    "audio_script" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "question_groups_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "question_groups_part_check" CHECK ("part" BETWEEN 1 AND 7)
);

-- CreateTable
CREATE TABLE "questions" (
    "id" TEXT NOT NULL,
    "group_id" TEXT,
    "order_in_group" INTEGER NOT NULL DEFAULT 1,
    "part" INTEGER NOT NULL,
    "topic" TEXT NOT NULL DEFAULT 'Chung',
    "difficulty" "Difficulty" NOT NULL DEFAULT 'MEDIUM',
    "status" "QuestionStatus" NOT NULL DEFAULT 'DRAFT',
    "prompt" TEXT NOT NULL,
    "option_a" TEXT NOT NULL,
    "option_b" TEXT NOT NULL,
    "option_c" TEXT NOT NULL,
    "option_d" TEXT,
    "correct_option" VARCHAR(1) NOT NULL,
    "explanation" TEXT NOT NULL DEFAULT '',
    "audio_path" TEXT,
    "image_path" TEXT,
    "audio_script" TEXT,
    "created_by_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "questions_part_check" CHECK ("part" BETWEEN 1 AND 7),
    CONSTRAINT "questions_correct_option_check" CHECK ("correct_option" IN ('A', 'B', 'C', 'D')),
    CONSTRAINT "questions_part2_options_check" CHECK (
        ("part" = 2 AND "option_d" IS NULL AND "correct_option" IN ('A', 'B', 'C'))
        OR ("part" <> 2 AND "option_d" IS NOT NULL)
    )
);

-- CreateTable
CREATE TABLE "exams" (
    "id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "type" "ExamType" NOT NULL,
    "mode" "ExamMode" NOT NULL DEFAULT 'EXAM',
    "part_filters" INTEGER[] DEFAULT ARRAY[]::INTEGER[],
    "difficulty_filter" "Difficulty",
    "duration_minutes" INTEGER NOT NULL,
    "listening_minutes" INTEGER NOT NULL DEFAULT 0,
    "reading_minutes" INTEGER NOT NULL DEFAULT 0,
    "total_questions" INTEGER NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "exams_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_questions" (
    "id" TEXT NOT NULL,
    "exam_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "order_index" INTEGER NOT NULL,
    "question_number" INTEGER NOT NULL,

    CONSTRAINT "exam_questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attempts" (
    "id" TEXT NOT NULL,
    "exam_id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "mode" "ExamMode" NOT NULL DEFAULT 'EXAM',
    "status" "AttemptStatus" NOT NULL DEFAULT 'IN_PROGRESS',
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "last_saved_at" TIMESTAMP(3),
    "total_correct" INTEGER,
    "total_questions" INTEGER NOT NULL,
    "listening_correct" INTEGER,
    "listening_total" INTEGER NOT NULL DEFAULT 0,
    "reading_correct" INTEGER,
    "reading_total" INTEGER NOT NULL DEFAULT 0,
    "listening_score" INTEGER,
    "reading_score" INTEGER,
    "estimated_total_score" INTEGER,

    CONSTRAINT "attempts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "attempt_answers" (
    "id" TEXT NOT NULL,
    "attempt_id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "selected_option" VARCHAR(1),
    "is_flagged" BOOLEAN NOT NULL DEFAULT false,
    "is_correct" BOOLEAN,
    "answered_at" TIMESTAMP(3),

    CONSTRAINT "attempt_answers_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "profiles_email_key" ON "profiles"("email");

-- CreateIndex
CREATE INDEX "question_groups_part_status_difficulty_idx" ON "question_groups"("part", "status", "difficulty");

-- CreateIndex
CREATE INDEX "question_groups_topic_idx" ON "question_groups"("topic");

-- CreateIndex
CREATE INDEX "questions_part_status_difficulty_idx" ON "questions"("part", "status", "difficulty");

-- CreateIndex
CREATE INDEX "questions_group_id_order_in_group_idx" ON "questions"("group_id", "order_in_group");

-- CreateIndex
CREATE INDEX "questions_topic_idx" ON "questions"("topic");

-- CreateIndex
CREATE INDEX "exams_user_id_created_at_idx" ON "exams"("user_id", "created_at");

-- CreateIndex
CREATE UNIQUE INDEX "exam_questions_exam_id_question_id_key" ON "exam_questions"("exam_id", "question_id");

-- CreateIndex
CREATE UNIQUE INDEX "exam_questions_exam_id_order_index_key" ON "exam_questions"("exam_id", "order_index");

-- CreateIndex
CREATE INDEX "exam_questions_exam_id_idx" ON "exam_questions"("exam_id");

-- CreateIndex
CREATE INDEX "exam_questions_question_id_idx" ON "exam_questions"("question_id");

-- CreateIndex
CREATE INDEX "attempts_user_id_status_started_at_idx" ON "attempts"("user_id", "status", "started_at");

-- CreateIndex
CREATE INDEX "attempts_exam_id_idx" ON "attempts"("exam_id");

-- CreateIndex
CREATE UNIQUE INDEX "attempt_answers_attempt_id_question_id_key" ON "attempt_answers"("attempt_id", "question_id");

-- CreateIndex
CREATE INDEX "attempt_answers_attempt_id_idx" ON "attempt_answers"("attempt_id");

-- CreateIndex
CREATE INDEX "attempt_answers_question_id_idx" ON "attempt_answers"("question_id");

-- AddForeignKey
ALTER TABLE "question_groups" ADD CONSTRAINT "question_groups_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "question_groups"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exams" ADD CONSTRAINT "exams_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_questions" ADD CONSTRAINT "exam_questions_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_questions" ADD CONSTRAINT "exam_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exams"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempts" ADD CONSTRAINT "attempts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempt_answers" ADD CONSTRAINT "attempt_answers_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "attempts"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "attempt_answers" ADD CONSTRAINT "attempt_answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- =============================================================================
-- ROW LEVEL SECURITY (RLS) CHO TOÀN BỘ BẢNG
-- Toàn bộ thao tác dữ liệu nhạy cảm đi qua server Next.js (Prisma / secret key).
-- Bật RLS để ngăn truy cập trực tiếp trái phép qua Supabase Data API (PostgREST).
-- =============================================================================

ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "question_groups" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "exams" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "exam_questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "attempts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "attempt_answers" ENABLE ROW LEVEL SECURITY;

-- Profiles: người dùng chỉ đọc được hồ sơ của chính mình; mọi ghi/đổi vai trò phải qua server
CREATE POLICY "profiles_select_own"
ON "profiles" FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- Question Groups & Questions: KHÔNG mở policy cho anon/authenticated
-- để không bao giờ lộ correct_option, explanation, audio_script qua Data API.
-- Chỉ server (postgres / service_role) được truy cập và lọc field trước khi trả về client.

-- Exams: người dùng chỉ đọc được đề do chính mình tạo
CREATE POLICY "exams_select_own"
ON "exams" FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Exam Questions: người dùng chỉ đọc được danh sách ánh xạ đề của chính mình
CREATE POLICY "exam_questions_select_own"
ON "exam_questions" FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM "exams" e
        WHERE e.id = exam_questions.exam_id
          AND e.user_id = auth.uid()
    )
);

-- Attempts: người dùng chỉ đọc được lượt làm bài của chính mình
CREATE POLICY "attempts_select_own"
ON "attempts" FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Attempt Answers: chỉ cho phép đọc trực tiếp câu trả lời sau khi lượt làm bài đã nộp (SUBMITTED)
CREATE POLICY "attempt_answers_select_own_submitted"
ON "attempt_answers" FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM "attempts" a
        WHERE a.id = attempt_answers.attempt_id
          AND a.user_id = auth.uid()
          AND a.status = 'SUBMITTED'
    )
);
