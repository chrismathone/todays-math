-- mathlab «기출분석» 이식 1단계 — DB 먼저 · 코드 나중 (docs/planning/mathlab-merge-review-20261204.md §3 · §7).
-- 공유 DB 적용은 원장님 승인(2026-12-07 «공유db에 새 표로 해»). `prisma migrate deploy` 는 쓰지 않는다 — 다른 트랙의
-- 미적용 마이그레이션까지 같이 적용한다. 이 파일만 `scripts/qa/apply-mathlab-exam-analysis-migration.ts` 로 적용 · 기록한다.
-- 새 표 16개(mathlab_*) · 새 enum 4개 · 메뉴 CHECK 셋에 'examAnalysis' 추가. 기존 표의 칸 · 행은 바꾸지 않는다.
-- 메뉴 CHECK 는 허용 목록을 넓히기만 한다(거부 목록이라 기존 계정 · 지점은 그대로 켜져 있다).
-- 윗부분은 `prisma migrate diff --from-schema-datamodel <HEAD 의 schema> --to-schema-datamodel prisma/schema.prisma --script`
-- (DB 없이 스키마끼리)의 산출 그대로다. 맨 아래 «손으로 더한 것» 절만 손으로 썼다.

-- CreateEnum
CREATE TYPE "mathlab_exam_paper_status" AS ENUM ('PENDING', 'ANALYZING', 'COMPLETED', 'FAILED');

-- CreateEnum
CREATE TYPE "mathlab_exam_subject" AS ENUM ('MATH', 'ENGLISH');

-- CreateEnum
CREATE TYPE "mathlab_question_difficulty" AS ENUM ('BASIC', 'MEDIUM', 'HIGH', 'HIGHEST');

-- CreateEnum
CREATE TYPE "mathlab_question_type" AS ENUM ('MULTIPLE_CHOICE', 'SHORT_ANSWER', 'ESSAY');

-- CreateTable
CREATE TABLE "mathlab_concept" (
    "id" TEXT NOT NULL,
    "subject_id" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "full_content" TEXT NOT NULL,
    "visual_assets" JSONB,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "concept_code" VARCHAR(20),
    "grade" VARCHAR(20),
    "semester" INTEGER,
    "chapter" VARCHAR(100),
    "section" VARCHAR(100),
    "section_sub" VARCHAR(100),
    "category" VARCHAR(20),
    "part" VARCHAR(20),
    "source" VARCHAR(200),
    "keywords" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mathlab_concept_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_question" (
    "id" TEXT NOT NULL,
    "book_code" VARCHAR(10) NOT NULL,
    "chapter" VARCHAR(200) NOT NULL,
    "section" VARCHAR(200),
    "question_num" INTEGER NOT NULL,
    "page_num" INTEGER,
    "difficulty" "mathlab_question_difficulty" NOT NULL,
    "type" "mathlab_question_type" NOT NULL,
    "content" TEXT NOT NULL,
    "choices" JSONB,
    "answer" TEXT NOT NULL,
    "explanation" TEXT,
    "scoring_criteria" TEXT,
    "source" VARCHAR(200),
    "source_tag" VARCHAR(100),
    "diagram_spec" JSONB,
    "diagram_svg" TEXT,
    "choice_columns" INTEGER,
    "domain" VARCHAR(30),
    "ability_domain" VARCHAR(30),
    "concept_id" TEXT,
    "branch_id" UUID,
    "created_by_id" UUID,
    "exam_paper_id" TEXT,
    "is_draft" BOOLEAN NOT NULL DEFAULT false,
    "draft_batch_id" VARCHAR(40),
    "draft_owner_id" UUID,
    "variant_of_id" TEXT,
    "variant_seed" INTEGER,
    "variant_source" VARCHAR(20),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mathlab_question_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_school" (
    "id" TEXT NOT NULL,
    "school_code" VARCHAR(20),
    "name" VARCHAR(100) NOT NULL,
    "school_type" VARCHAR(20) NOT NULL,
    "region_code" VARCHAR(10),
    "region_name" VARCHAR(30),
    "city" VARCHAR(50) NOT NULL,
    "district" VARCHAR(50) NOT NULL,
    "address" VARCHAR(300),
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "foundation_type" VARCHAR(20),
    "coeducation_type" VARCHAR(20),
    "high_school_type" VARCHAR(30),
    "phone_number" VARCHAR(30),
    "homepage_url" VARCHAR(300),
    "foundation_date" VARCHAR(20),
    "zone_id" VARCHAR(30),
    "edu_support_code" VARCHAR(20),
    "edu_support_name" VARCHAR(50),
    "nearby_group_id" VARCHAR(50),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "data_updated_at" TIMESTAMP(3),

    CONSTRAINT "mathlab_school_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_tenant_nearby_group" (
    "id" TEXT NOT NULL,
    "branch_id" UUID NOT NULL,
    "school_id" TEXT NOT NULL,
    "group_id" VARCHAR(50) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mathlab_tenant_nearby_group_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_exam_paper" (
    "id" TEXT NOT NULL,
    "branch_id" UUID NOT NULL,
    "teacher_id" UUID NOT NULL,
    "student_id" UUID,
    "title" VARCHAR(200) NOT NULL,
    "subject" "mathlab_exam_subject" NOT NULL DEFAULT 'MATH',
    "grade" VARCHAR(30) NOT NULL,
    "category" VARCHAR(50),
    "unit" VARCHAR(200),
    "exam_scope" JSONB,
    "exam_stats" JSONB,
    "school_name" VARCHAR(100),
    "school_id" VARCHAR(50),
    "exam_type" VARCHAR(20) NOT NULL DEFAULT 'blank',
    "file_urls" TEXT NOT NULL,
    "file_type" VARCHAR(20) NOT NULL,
    "status" "mathlab_exam_paper_status" NOT NULL DEFAULT 'PENDING',
    "analysis_step" INTEGER NOT NULL DEFAULT 0,
    "error_message" TEXT,
    "extracted_to_bank_at" TIMESTAMP(3),
    "extracted_question_count" INTEGER,
    "extract_approved" BOOLEAN NOT NULL DEFAULT false,
    "extract_approved_by" UUID,
    "extract_approved_at" TIMESTAMP(3),
    "extract_attempts" INTEGER NOT NULL DEFAULT 0,
    "last_extract_error" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mathlab_exam_paper_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_exam_analysis" (
    "id" TEXT NOT NULL,
    "exam_paper_id" TEXT NOT NULL,
    "questions" JSONB NOT NULL,
    "summary" JSONB,
    "mark_detection" JSONB,
    "cross_validation" JSONB,
    "model_version" VARCHAR(50),
    "total_questions" INTEGER,
    "total_points" INTEGER,
    "earned_points" INTEGER,
    "analyzed_at" TIMESTAMP(3),
    "analyzed_by" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mathlab_exam_analysis_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_exam_analysis_extension" (
    "id" TEXT NOT NULL,
    "analysis_id" TEXT NOT NULL,
    "agent_type" VARCHAR(30) NOT NULL,
    "result" JSONB NOT NULL,
    "error_message" TEXT,
    "last_run_by" UUID,
    "last_run_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mathlab_exam_analysis_extension_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_article_copy_event" (
    "id" TEXT NOT NULL,
    "exam_paper_id" TEXT NOT NULL,
    "user_id" UUID NOT NULL,
    "copied_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mathlab_article_copy_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_exam_error_pattern" (
    "id" TEXT NOT NULL,
    "subject" "mathlab_exam_subject" NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "error_type" VARCHAR(30) NOT NULL DEFAULT 'concept',
    "frequency" INTEGER NOT NULL DEFAULT 0,
    "severity" INTEGER NOT NULL DEFAULT 1,
    "wrong_examples" JSONB,
    "correct_examples" JSONB,
    "feedback_message" TEXT,
    "detection_keywords" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mathlab_exam_error_pattern_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_exam_prompt_template" (
    "id" TEXT NOT NULL,
    "subject" "mathlab_exam_subject" NOT NULL,
    "agent_type" VARCHAR(30) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "template" TEXT NOT NULL,
    "variables" JSONB,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "is_default" BOOLEAN NOT NULL DEFAULT false,
    "created_by" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mathlab_exam_prompt_template_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_exam_school_trend" (
    "id" TEXT NOT NULL,
    "branch_id" UUID NOT NULL,
    "subject" "mathlab_exam_subject" NOT NULL,
    "grade" VARCHAR(30) NOT NULL,
    "period" VARCHAR(30) NOT NULL,
    "school_name" VARCHAR(100),
    "trend_data" JSONB NOT NULL,
    "sample_size" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "trend_summary" JSONB,
    "ai_insight" TEXT,
    "topic_frequency" JSONB,

    CONSTRAINT "mathlab_exam_school_trend_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_exam_question_reference" (
    "id" TEXT NOT NULL,
    "subject" "mathlab_exam_subject" NOT NULL,
    "grade" VARCHAR(30) NOT NULL,
    "difficulty" VARCHAR(20) NOT NULL,
    "question_type" VARCHAR(30) NOT NULL,
    "content" TEXT NOT NULL,
    "answer" TEXT,
    "source" VARCHAR(200),
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "review_status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "exam_paper_id" TEXT,
    "analysis_id" TEXT,
    "question_number" INTEGER,
    "confidence" DOUBLE PRECISION,
    "topic_hierarchy" VARCHAR(300),
    "reviewed_at" TIMESTAMP(3),
    "reviewed_by" UUID,
    "review_note" TEXT,

    CONSTRAINT "mathlab_exam_question_reference_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_exam_feedback" (
    "id" TEXT NOT NULL,
    "branch_id" UUID NOT NULL,
    "exam_paper_id" TEXT NOT NULL,
    "analysis_id" TEXT,
    "question_number" INTEGER,
    "feedback_type" VARCHAR(30) NOT NULL,
    "correction" JSONB,
    "comment" TEXT,
    "teacher_id" UUID NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "processed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mathlab_exam_feedback_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_learned_pattern" (
    "id" TEXT NOT NULL,
    "subject" "mathlab_exam_subject" NOT NULL,
    "pattern_type" VARCHAR(30) NOT NULL,
    "description" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "source_count" INTEGER NOT NULL DEFAULT 1,
    "rule" JSONB,
    "is_auto_applied" BOOLEAN NOT NULL DEFAULT false,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mathlab_learned_pattern_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_metadata_calibration" (
    "id" TEXT NOT NULL,
    "subject" "mathlab_exam_subject" NOT NULL,
    "field" VARCHAR(20) NOT NULL,
    "kind" VARCHAR(12) NOT NULL,
    "global_bias" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "bucket_shifts" JSONB NOT NULL DEFAULT '{}',
    "total_corrections" INTEGER NOT NULL DEFAULT 0,
    "stats" JSONB,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mathlab_metadata_calibration_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "mathlab_metadata_correction_log" (
    "id" TEXT NOT NULL,
    "exam_paper_id" TEXT NOT NULL,
    "branch_id" UUID,
    "question_number" VARCHAR(20) NOT NULL,
    "field" VARCHAR(20) NOT NULL,
    "ai_value" VARCHAR(220),
    "from_value" VARCHAR(220),
    "to_value" VARCHAR(220),
    "topic" VARCHAR(220),
    "question_type" VARCHAR(40),
    "ai_difficulty" VARCHAR(10),
    "grade" VARCHAR(30),
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mathlab_metadata_correction_log_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "mathlab_concept_concept_code_key" ON "mathlab_concept"("concept_code");

-- CreateIndex
CREATE INDEX "mathlab_concept_subject_id_idx" ON "mathlab_concept"("subject_id");

-- CreateIndex
CREATE INDEX "mathlab_concept_subject_id_sort_order_idx" ON "mathlab_concept"("subject_id", "sort_order");

-- CreateIndex
CREATE INDEX "mathlab_concept_concept_code_idx" ON "mathlab_concept"("concept_code");

-- CreateIndex
CREATE INDEX "mathlab_question_book_code_idx" ON "mathlab_question"("book_code");

-- CreateIndex
CREATE INDEX "mathlab_question_book_code_chapter_idx" ON "mathlab_question"("book_code", "chapter");

-- CreateIndex
CREATE INDEX "mathlab_question_difficulty_idx" ON "mathlab_question"("difficulty");

-- CreateIndex
CREATE INDEX "mathlab_question_type_idx" ON "mathlab_question"("type");

-- CreateIndex
CREATE INDEX "mathlab_question_domain_idx" ON "mathlab_question"("domain");

-- CreateIndex
CREATE INDEX "mathlab_question_concept_id_idx" ON "mathlab_question"("concept_id");

-- CreateIndex
CREATE INDEX "mathlab_question_exam_paper_id_idx" ON "mathlab_question"("exam_paper_id");

-- CreateIndex
CREATE INDEX "mathlab_question_is_draft_draft_owner_id_idx" ON "mathlab_question"("is_draft", "draft_owner_id");

-- CreateIndex
CREATE INDEX "mathlab_question_draft_batch_id_idx" ON "mathlab_question"("draft_batch_id");

-- CreateIndex
CREATE INDEX "mathlab_question_variant_of_id_idx" ON "mathlab_question"("variant_of_id");

-- CreateIndex
CREATE INDEX "mathlab_question_branch_id_idx" ON "mathlab_question"("branch_id");

-- CreateIndex
CREATE INDEX "mathlab_question_created_by_id_idx" ON "mathlab_question"("created_by_id");

-- CreateIndex
CREATE UNIQUE INDEX "mathlab_question_variant_of_id_variant_seed_key" ON "mathlab_question"("variant_of_id", "variant_seed");

-- CreateIndex
CREATE UNIQUE INDEX "mathlab_school_school_code_key" ON "mathlab_school"("school_code");

-- CreateIndex
CREATE INDEX "mathlab_school_city_district_idx" ON "mathlab_school"("city", "district");

-- CreateIndex
CREATE INDEX "mathlab_school_school_type_idx" ON "mathlab_school"("school_type");

-- CreateIndex
CREATE INDEX "mathlab_school_region_code_idx" ON "mathlab_school"("region_code");

-- CreateIndex
CREATE INDEX "mathlab_school_name_idx" ON "mathlab_school"("name");

-- CreateIndex
CREATE INDEX "mathlab_school_zone_id_idx" ON "mathlab_school"("zone_id");

-- CreateIndex
CREATE INDEX "mathlab_school_nearby_group_id_idx" ON "mathlab_school"("nearby_group_id");

-- CreateIndex
CREATE INDEX "mathlab_tenant_nearby_group_branch_id_group_id_idx" ON "mathlab_tenant_nearby_group"("branch_id", "group_id");

-- CreateIndex
CREATE INDEX "mathlab_tenant_nearby_group_group_id_idx" ON "mathlab_tenant_nearby_group"("group_id");

-- CreateIndex
CREATE UNIQUE INDEX "mathlab_tenant_nearby_group_branch_id_school_id_key" ON "mathlab_tenant_nearby_group"("branch_id", "school_id");

-- CreateIndex
CREATE INDEX "mathlab_exam_paper_branch_id_idx" ON "mathlab_exam_paper"("branch_id");

-- CreateIndex
CREATE INDEX "mathlab_exam_paper_teacher_id_idx" ON "mathlab_exam_paper"("teacher_id");

-- CreateIndex
CREATE INDEX "mathlab_exam_paper_branch_id_subject_idx" ON "mathlab_exam_paper"("branch_id", "subject");

-- CreateIndex
CREATE INDEX "mathlab_exam_paper_school_id_idx" ON "mathlab_exam_paper"("school_id");

-- CreateIndex
CREATE INDEX "mathlab_exam_paper_status_extract_approved_extracted_to_ban_idx" ON "mathlab_exam_paper"("status", "extract_approved", "extracted_to_bank_at");

-- CreateIndex
CREATE INDEX "mathlab_exam_analysis_exam_paper_id_idx" ON "mathlab_exam_analysis"("exam_paper_id");

-- CreateIndex
CREATE INDEX "mathlab_exam_analysis_analyzed_by_idx" ON "mathlab_exam_analysis"("analyzed_by");

-- CreateIndex
CREATE INDEX "mathlab_exam_analysis_extension_analysis_id_idx" ON "mathlab_exam_analysis_extension"("analysis_id");

-- CreateIndex
CREATE INDEX "mathlab_exam_analysis_extension_last_run_by_idx" ON "mathlab_exam_analysis_extension"("last_run_by");

-- CreateIndex
CREATE UNIQUE INDEX "mathlab_exam_analysis_extension_analysis_id_agent_type_key" ON "mathlab_exam_analysis_extension"("analysis_id", "agent_type");

-- CreateIndex
CREATE INDEX "mathlab_article_copy_event_exam_paper_id_idx" ON "mathlab_article_copy_event"("exam_paper_id");

-- CreateIndex
CREATE INDEX "mathlab_article_copy_event_user_id_idx" ON "mathlab_article_copy_event"("user_id");

-- CreateIndex
CREATE INDEX "mathlab_article_copy_event_copied_at_idx" ON "mathlab_article_copy_event"("copied_at");

-- CreateIndex
CREATE INDEX "mathlab_exam_error_pattern_subject_idx" ON "mathlab_exam_error_pattern"("subject");

-- CreateIndex
CREATE INDEX "mathlab_exam_prompt_template_subject_agent_type_is_active_idx" ON "mathlab_exam_prompt_template"("subject", "agent_type", "is_active");

-- CreateIndex
CREATE UNIQUE INDEX "mathlab_exam_prompt_template_subject_agent_type_version_key" ON "mathlab_exam_prompt_template"("subject", "agent_type", "version");

-- CreateIndex
CREATE INDEX "mathlab_exam_school_trend_branch_id_subject_grade_idx" ON "mathlab_exam_school_trend"("branch_id", "subject", "grade");

-- CreateIndex
CREATE INDEX "mathlab_exam_school_trend_period_idx" ON "mathlab_exam_school_trend"("period");

-- CreateIndex
CREATE INDEX "mathlab_exam_school_trend_school_name_idx" ON "mathlab_exam_school_trend"("school_name");

-- CreateIndex
CREATE INDEX "mathlab_exam_question_reference_subject_grade_idx" ON "mathlab_exam_question_reference"("subject", "grade");

-- CreateIndex
CREATE INDEX "mathlab_exam_question_reference_difficulty_idx" ON "mathlab_exam_question_reference"("difficulty");

-- CreateIndex
CREATE INDEX "mathlab_exam_question_reference_review_status_idx" ON "mathlab_exam_question_reference"("review_status");

-- CreateIndex
CREATE INDEX "mathlab_exam_question_reference_exam_paper_id_idx" ON "mathlab_exam_question_reference"("exam_paper_id");

-- CreateIndex
CREATE INDEX "mathlab_exam_feedback_branch_id_idx" ON "mathlab_exam_feedback"("branch_id");

-- CreateIndex
CREATE INDEX "mathlab_exam_feedback_exam_paper_id_idx" ON "mathlab_exam_feedback"("exam_paper_id");

-- CreateIndex
CREATE INDEX "mathlab_exam_feedback_status_idx" ON "mathlab_exam_feedback"("status");

-- CreateIndex
CREATE INDEX "mathlab_exam_feedback_feedback_type_idx" ON "mathlab_exam_feedback"("feedback_type");

-- CreateIndex
CREATE INDEX "mathlab_learned_pattern_subject_pattern_type_idx" ON "mathlab_learned_pattern"("subject", "pattern_type");

-- CreateIndex
CREATE INDEX "mathlab_learned_pattern_is_active_is_auto_applied_idx" ON "mathlab_learned_pattern"("is_active", "is_auto_applied");

-- CreateIndex
CREATE INDEX "mathlab_metadata_calibration_subject_idx" ON "mathlab_metadata_calibration"("subject");

-- CreateIndex
CREATE UNIQUE INDEX "mathlab_metadata_calibration_subject_field_key" ON "mathlab_metadata_calibration"("subject", "field");

-- CreateIndex
CREATE INDEX "mathlab_metadata_correction_log_field_idx" ON "mathlab_metadata_correction_log"("field");

-- CreateIndex
CREATE INDEX "mathlab_metadata_correction_log_exam_paper_id_question_numb_idx" ON "mathlab_metadata_correction_log"("exam_paper_id", "question_number");

-- CreateIndex
CREATE INDEX "mathlab_metadata_correction_log_branch_id_idx" ON "mathlab_metadata_correction_log"("branch_id");

-- CreateIndex
CREATE INDEX "mathlab_metadata_correction_log_created_at_idx" ON "mathlab_metadata_correction_log"("created_at");

-- CreateIndex
CREATE INDEX "mathlab_metadata_correction_log_field_topic_idx" ON "mathlab_metadata_correction_log"("field", "topic");

-- AddForeignKey
ALTER TABLE "mathlab_question" ADD CONSTRAINT "mathlab_question_concept_id_fkey" FOREIGN KEY ("concept_id") REFERENCES "mathlab_concept"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_question" ADD CONSTRAINT "mathlab_question_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_question" ADD CONSTRAINT "mathlab_question_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_question" ADD CONSTRAINT "mathlab_question_exam_paper_id_fkey" FOREIGN KEY ("exam_paper_id") REFERENCES "mathlab_exam_paper"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_question" ADD CONSTRAINT "mathlab_question_variant_of_id_fkey" FOREIGN KEY ("variant_of_id") REFERENCES "mathlab_question"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_tenant_nearby_group" ADD CONSTRAINT "mathlab_tenant_nearby_group_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_exam_paper" ADD CONSTRAINT "mathlab_exam_paper_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branch"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_exam_paper" ADD CONSTRAINT "mathlab_exam_paper_teacher_id_fkey" FOREIGN KEY ("teacher_id") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_exam_paper" ADD CONSTRAINT "mathlab_exam_paper_student_id_fkey" FOREIGN KEY ("student_id") REFERENCES "student"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_exam_paper" ADD CONSTRAINT "mathlab_exam_paper_school_id_fkey" FOREIGN KEY ("school_id") REFERENCES "mathlab_school"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_exam_analysis" ADD CONSTRAINT "mathlab_exam_analysis_exam_paper_id_fkey" FOREIGN KEY ("exam_paper_id") REFERENCES "mathlab_exam_paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_exam_analysis" ADD CONSTRAINT "mathlab_exam_analysis_analyzed_by_fkey" FOREIGN KEY ("analyzed_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_exam_analysis_extension" ADD CONSTRAINT "mathlab_exam_analysis_extension_analysis_id_fkey" FOREIGN KEY ("analysis_id") REFERENCES "mathlab_exam_analysis"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_exam_analysis_extension" ADD CONSTRAINT "mathlab_exam_analysis_extension_last_run_by_fkey" FOREIGN KEY ("last_run_by") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_article_copy_event" ADD CONSTRAINT "mathlab_article_copy_event_exam_paper_id_fkey" FOREIGN KEY ("exam_paper_id") REFERENCES "mathlab_exam_paper"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "mathlab_article_copy_event" ADD CONSTRAINT "mathlab_article_copy_event_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- ── 손으로 더한 것: 브라우저 정책 없음 ───────────────────────────────────────
-- 서버 연결만 읽고 쓴다. Supabase 공개 API(anon · authenticated)로는 못 읽게 RLS 를 켜고(정책 0) 권한을 걷는다.
DO $$ DECLARE t text; r text; BEGIN
  FOREACH t IN ARRAY ARRAY['mathlab_concept','mathlab_question','mathlab_school','mathlab_tenant_nearby_group','mathlab_exam_paper','mathlab_exam_analysis','mathlab_exam_analysis_extension','mathlab_article_copy_event','mathlab_exam_error_pattern','mathlab_exam_prompt_template','mathlab_exam_school_trend','mathlab_exam_question_reference','mathlab_exam_feedback','mathlab_learned_pattern','mathlab_metadata_calibration','mathlab_metadata_correction_log'] LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON TABLE %I FROM PUBLIC', t);
    FOREACH r IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
        EXECUTE format('REVOKE ALL ON TABLE %I FROM %I', t, r);
      END IF;
    END LOOP;
  END LOOP;
END $$;

-- ── 손으로 더한 것: 메뉴 값 'examAnalysis' (기출분석) ──────────────────────────
-- user.disabled_menus / branch.disabled_menus / branch.owner_disabled_menus 의 CHECK 를 다시 건다.
-- 코드의 WORKSPACE_MENUS 에는 DB 적용 뒤에 더한다.
ALTER TABLE "user" DROP CONSTRAINT "user_disabled_menus_valid";
ALTER TABLE "user" ADD CONSTRAINT "user_disabled_menus_valid"
  CHECK ("disabled_menus" <@ ARRAY['home','bank','arithmetic','studio','export','library','textbook','teaching','concept','conceptBlank','srs','english','english-school','english-maker','english-library','english-listening','english-bank','examAnalysis']::TEXT[]);

ALTER TABLE "branch" DROP CONSTRAINT "branch_disabled_menus_valid";
ALTER TABLE "branch" ADD CONSTRAINT "branch_disabled_menus_valid"
  CHECK (
    "disabled_menus" <@ ARRAY['home','bank','arithmetic','studio','export','library','textbook','teaching','concept','conceptBlank','srs','english-school','english-maker','english-library','english-listening','english-bank','examAnalysis']::TEXT[]
    AND array_position("disabled_menus", NULL) IS NULL
  );

ALTER TABLE "branch" DROP CONSTRAINT "branch_owner_disabled_menus_valid";
ALTER TABLE "branch" ADD CONSTRAINT "branch_owner_disabled_menus_valid"
  CHECK (
    "owner_disabled_menus" <@ ARRAY['home','bank','arithmetic','studio','export','library','textbook','teaching','concept','conceptBlank','srs','english-school','english-maker','english-library','english-listening','english-bank','examAnalysis']::TEXT[]
    AND array_position("owner_disabled_menus", NULL) IS NULL
  );
