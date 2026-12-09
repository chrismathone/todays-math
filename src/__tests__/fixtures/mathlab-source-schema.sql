-- mathlab 원본 DB 의 기출분석 표 18개 모양(시험용 · 원본 DB 에 닿지 않는다).
-- 만든 법: mathlab prisma/schema.prisma 를 `prisma migrate diff --from-empty --to-schema-datamodel … --script` 로 풀고
-- 이 표 18개(+ enum 다섯)의 CREATE 만 남겼다. 2026-12-07 운영 원본(읽기 전용)의 information_schema 와
-- 칸 이름 · 형 · NULL 허용 266칸이 다 같음을 확인했다. 외래 키는 뺐다(원본에서도 끊긴 행을 심을 수 있게).

CREATE TYPE "Role" AS ENUM ('STUDENT', 'TEACHER', 'MANAGER', 'OWNER', 'SUPER_ADMIN');

CREATE TYPE "ExamPaperStatus" AS ENUM ('PENDING', 'ANALYZING', 'COMPLETED', 'FAILED');

CREATE TYPE "ExamSubject" AS ENUM ('MATH', 'ENGLISH');

CREATE TYPE "QuestionDifficulty" AS ENUM ('BASIC', 'MEDIUM', 'HIGH', 'HIGHEST');

CREATE TYPE "QuestionType" AS ENUM ('MULTIPLE_CHOICE', 'SHORT_ANSWER', 'ESSAY');

CREATE TABLE "Tenant" (
    "id" TEXT NOT NULL,
    "slug" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "logo" VARCHAR(500),
    "settings" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "seq" SERIAL NOT NULL,
    "username" VARCHAR(50) NOT NULL,
    "passwordHash" VARCHAR(255) NOT NULL,
    "name" VARCHAR(50) NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'STUDENT',
    "grade" INTEGER,
    "phone" VARCHAR(20),
    "email" VARCHAR(100),
    "school" VARCHAR(100),
    "birthDate" TIMESTAMP(3),
    "address" VARCHAR(200),
    "startDate" TIMESTAMP(3),
    "notes" TEXT,
    "parentName" VARCHAR(50),
    "parentPhone" VARCHAR(20),
    "classroomId" TEXT,
    "tenantId" TEXT,
    "profileImage" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "deletedAt" TIMESTAMP(3),

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Concept" (
    "id" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "title" VARCHAR(200) NOT NULL,
    "fullContent" TEXT NOT NULL,
    "visualAssets" JSONB,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "conceptCode" VARCHAR(20),
    "grade" VARCHAR(20),
    "semester" INTEGER,
    "chapter" VARCHAR(100),
    "section" VARCHAR(100),
    "sectionSub" VARCHAR(100),
    "category" VARCHAR(20),
    "part" VARCHAR(20),
    "source" VARCHAR(200),
    "keywords" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Concept_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Question" (
    "id" TEXT NOT NULL,
    "bookCode" VARCHAR(10) NOT NULL,
    "chapter" VARCHAR(200) NOT NULL,
    "section" VARCHAR(200),
    "questionNum" INTEGER NOT NULL,
    "pageNum" INTEGER,
    "difficulty" "QuestionDifficulty" NOT NULL,
    "type" "QuestionType" NOT NULL,
    "content" TEXT NOT NULL,
    "choices" JSONB,
    "answer" TEXT NOT NULL,
    "explanation" TEXT,
    "scoringCriteria" TEXT,
    "source" VARCHAR(200),
    "sourceTag" VARCHAR(100),
    "diagramSpec" JSONB,
    "diagramSVG" TEXT,
    "choiceColumns" INTEGER,
    "domain" VARCHAR(30),
    "abilityDomain" VARCHAR(30),
    "conceptId" TEXT,
    "tenantId" TEXT,
    "createdById" TEXT,
    "examPaperId" TEXT,
    "isDraft" BOOLEAN NOT NULL DEFAULT false,
    "draftBatchId" VARCHAR(40),
    "draftOwnerId" TEXT,
    "variantOfId" TEXT,
    "variantSeed" INTEGER,
    "variantSource" VARCHAR(20),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Question_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "School" (
    "id" TEXT NOT NULL,
    "schoolCode" VARCHAR(20),
    "name" VARCHAR(100) NOT NULL,
    "schoolType" VARCHAR(20) NOT NULL,
    "regionCode" VARCHAR(10),
    "regionName" VARCHAR(30),
    "city" VARCHAR(50) NOT NULL,
    "district" VARCHAR(50) NOT NULL,
    "address" VARCHAR(300),
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "foundationType" VARCHAR(20),
    "coeducationType" VARCHAR(20),
    "highSchoolType" VARCHAR(30),
    "phoneNumber" VARCHAR(30),
    "homepageUrl" VARCHAR(300),
    "foundationDate" VARCHAR(20),
    "zoneId" VARCHAR(30),
    "eduSupportCode" VARCHAR(20),
    "eduSupportName" VARCHAR(50),
    "nearbyGroupId" VARCHAR(50),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dataUpdatedAt" TIMESTAMP(3),

    CONSTRAINT "School_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "TenantNearbyGroup" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "schoolId" TEXT NOT NULL,
    "groupId" VARCHAR(50) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TenantNearbyGroup_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamPaper" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "teacherId" TEXT NOT NULL,
    "studentId" TEXT,
    "title" VARCHAR(200) NOT NULL,
    "subject" "ExamSubject" NOT NULL DEFAULT 'MATH',
    "grade" VARCHAR(30) NOT NULL,
    "category" VARCHAR(50),
    "unit" VARCHAR(200),
    "examScope" JSONB,
    "examStats" JSONB,
    "schoolName" VARCHAR(100),
    "schoolId" VARCHAR(50),
    "examType" VARCHAR(20) NOT NULL DEFAULT 'blank',
    "fileUrls" TEXT NOT NULL,
    "fileType" VARCHAR(20) NOT NULL,
    "status" "ExamPaperStatus" NOT NULL DEFAULT 'PENDING',
    "analysisStep" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "extractedToBankAt" TIMESTAMP(3),
    "extractedQuestionCount" INTEGER,
    "extractApproved" BOOLEAN NOT NULL DEFAULT false,
    "extractApprovedBy" TEXT,
    "extractApprovedAt" TIMESTAMP(3),
    "extractAttempts" INTEGER NOT NULL DEFAULT 0,
    "lastExtractError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamPaper_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamAnalysis" (
    "id" TEXT NOT NULL,
    "examPaperId" TEXT NOT NULL,
    "questions" JSONB NOT NULL,
    "summary" JSONB,
    "markDetection" JSONB,
    "crossValidation" JSONB,
    "modelVersion" VARCHAR(50),
    "totalQuestions" INTEGER,
    "totalPoints" INTEGER,
    "earnedPoints" INTEGER,
    "analyzedAt" TIMESTAMP(3),
    "analyzedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamAnalysis_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamAnalysisExtension" (
    "id" TEXT NOT NULL,
    "analysisId" TEXT NOT NULL,
    "agentType" VARCHAR(30) NOT NULL,
    "result" JSONB NOT NULL,
    "errorMessage" TEXT,
    "lastRunBy" TEXT,
    "lastRunAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamAnalysisExtension_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ArticleCopyEvent" (
    "id" TEXT NOT NULL,
    "examPaperId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "copiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ArticleCopyEvent_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamErrorPattern" (
    "id" TEXT NOT NULL,
    "subject" "ExamSubject" NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "description" TEXT NOT NULL,
    "errorType" VARCHAR(30) NOT NULL DEFAULT 'concept',
    "frequency" INTEGER NOT NULL DEFAULT 0,
    "severity" INTEGER NOT NULL DEFAULT 1,
    "wrongExamples" JSONB,
    "correctExamples" JSONB,
    "feedbackMessage" TEXT,
    "detectionKeywords" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamErrorPattern_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamPromptTemplate" (
    "id" TEXT NOT NULL,
    "subject" "ExamSubject" NOT NULL,
    "agentType" VARCHAR(30) NOT NULL,
    "name" VARCHAR(200) NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "template" TEXT NOT NULL,
    "variables" JSONB,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ExamPromptTemplate_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamSchoolTrend" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "subject" "ExamSubject" NOT NULL,
    "grade" VARCHAR(30) NOT NULL,
    "period" VARCHAR(30) NOT NULL,
    "schoolName" VARCHAR(100),
    "trendData" JSONB NOT NULL,
    "sampleSize" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "trendSummary" JSONB,
    "aiInsight" TEXT,
    "topicFrequency" JSONB,

    CONSTRAINT "ExamSchoolTrend_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamQuestionReference" (
    "id" TEXT NOT NULL,
    "subject" "ExamSubject" NOT NULL,
    "grade" VARCHAR(30) NOT NULL,
    "difficulty" VARCHAR(20) NOT NULL,
    "questionType" VARCHAR(30) NOT NULL,
    "content" TEXT NOT NULL,
    "answer" TEXT,
    "source" VARCHAR(200),
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewStatus" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "examPaperId" TEXT,
    "analysisId" TEXT,
    "questionNumber" INTEGER,
    "confidence" DOUBLE PRECISION,
    "topicHierarchy" VARCHAR(300),
    "reviewedAt" TIMESTAMP(3),
    "reviewedBy" TEXT,
    "reviewNote" TEXT,

    CONSTRAINT "ExamQuestionReference_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ExamFeedback" (
    "id" TEXT NOT NULL,
    "tenantId" TEXT NOT NULL,
    "examPaperId" TEXT NOT NULL,
    "analysisId" TEXT,
    "questionNumber" INTEGER,
    "feedbackType" VARCHAR(30) NOT NULL,
    "correction" JSONB,
    "comment" TEXT,
    "teacherId" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'pending',
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ExamFeedback_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LearnedPattern" (
    "id" TEXT NOT NULL,
    "subject" "ExamSubject" NOT NULL,
    "patternType" VARCHAR(30) NOT NULL,
    "description" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL DEFAULT 0.5,
    "sourceCount" INTEGER NOT NULL DEFAULT 1,
    "rule" JSONB,
    "isAutoApplied" BOOLEAN NOT NULL DEFAULT false,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LearnedPattern_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MetadataCalibration" (
    "id" TEXT NOT NULL,
    "subject" "ExamSubject" NOT NULL,
    "field" VARCHAR(20) NOT NULL,
    "kind" VARCHAR(12) NOT NULL,
    "globalBias" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "bucketShifts" JSONB NOT NULL DEFAULT '{}',
    "totalCorrections" INTEGER NOT NULL DEFAULT 0,
    "stats" JSONB,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MetadataCalibration_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "MetadataCorrectionLog" (
    "id" TEXT NOT NULL,
    "examPaperId" TEXT NOT NULL,
    "tenantId" TEXT,
    "questionNumber" VARCHAR(20) NOT NULL,
    "field" VARCHAR(20) NOT NULL,
    "aiValue" VARCHAR(220),
    "fromValue" VARCHAR(220),
    "toValue" VARCHAR(220),
    "topic" VARCHAR(220),
    "questionType" VARCHAR(40),
    "aiDifficulty" VARCHAR(10),
    "grade" VARCHAR(30),
    "userId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MetadataCorrectionLog_pkey" PRIMARY KEY ("id")
);
