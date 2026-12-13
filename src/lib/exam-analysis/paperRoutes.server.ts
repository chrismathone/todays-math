import "server-only";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import {
  examPaperCreateRequestSchema,
  examPaperListQuerySchema,
  type ExamPaperListResponse,
} from "@/contracts/examAnalysis.contract";
import { db } from "@/lib/db";
import { describeError } from "@/lib/errorLog/withErrorLog";
import { noteErrorLog } from "@/lib/errorLog/scope";
import {
  examBadRequest,
  examConflict,
  examNotFound,
  examUnavailable,
  examUploadTargetOr403,
  readExamJson,
  type ExamAnalysisActor,
} from "./access.server";
import { runExamAnalysis, type ExamAnalysisProfile } from "./analyzeRun.server";
import { examAnalyzeCalibration } from "./calibrationApply.server";
import {
  correctQuestion as correct,
  type ExamQuestionFields,
} from "./correction";
import { examAnalysisCanUpload } from "./gate";
import {
  EXAM_ANALYSIS_STUCK_MS,
  findScopedPaper,
  listExamPapers,
  matchSchoolByName,
  readExamPaperDetail,
  type CommentaryJudge,
  type ExamPaperSubject,
} from "./papers.server";
import { examPaperUpdateSchema } from "./schemas";
import { withExamDemo } from "@/lib/studio-demo/examDemo.server";
import { readExamStats, toStoredExamStats } from "./shared/exam-stats";
import { tallyQuestions } from "./shared/summary-tally";
import {
  EXAM_FILES_MAX_TOTAL_BYTES,
  ExamStorageError,
  examFileStorage,
  examUploadKeyOf,
  parseStoredFileKeys,
} from "./storage";
import type { AnalyzedQuestion } from "./types";

/**
 * 기출분석 라우트 몸통 — 수학(`/api/exam-analysis/**`)과 영어(`/api/exam-analysis/english/**`)가 같이 쓴다.
 * 라우트 파일은 관문(`examAnalysisActor`)만 부르고 과목을 넘긴다. 과목이 다른 시험지는 «없는» 시험지다(404).
 * 몸통은 옮기기 전 수학 라우트의 것 그대로다(목록 · 만들기는 «지점 없는 최고관리자도 올리기» 뒤의 것 — main `1700a99da`).
 */

/** GET 목록 — 보이는 범위 안 · 이 과목만 */
export async function examPaperListResponse(
  actor: ExamAnalysisActor,
  request: Request,
  subject: ExamPaperSubject,
  /** 과목의 총평 판정 — 없으면 수학 */
  judge?: CommentaryJudge,
) {
  const parsed = examPaperListQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return examBadRequest("목록 조건이 올바르지 않습니다.");
  const { items, total, owners } = await listExamPapers(
    actor.scope,
    parsed.data,
    subject,
    judge,
  );
  const body: ExamPaperListResponse = {
    data: items,
    meta: {
      page: parsed.data.page,
      limit: parsed.data.limit,
      total,
      totalPages: Math.ceil(total / parsed.data.limit),
      owners,
      canUpload: examAnalysisCanUpload(actor.account),
    },
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

/**
 * POST 만들기 — 과목은 서버가 박는다(본문에 과목 칸은 없다).
 * 파일은 먼저 서명 주소(`signed-upload-urls`)로 이 지점 폴더에 올라와 있어야 한다. 서버가 다시 읽어
 * 형식(앞머리) · 크기를 확인하고 sha256 을 `exam_scope.fileSha256` 에 남긴다.
 * 지점 없는 최고관리자는 `none` 폴더의 파일로 지점 칸이 빈 시험지(«지점 없음»)를 만든다(원장님 2026-12-08).
 */
export async function examPaperCreateResponse(
  actor: ExamAnalysisActor,
  request: Request,
  subject: ExamPaperSubject,
) {
  const upload = examUploadTargetOr403(actor.account);
  if (upload.response) return upload.response;
  const { branchId } = upload.target;
  const parsed = examPaperCreateRequestSchema.safeParse(
    await readExamJson(request),
  );
  if (!parsed.success)
    return examBadRequest("시험지 정보가 올바르지 않습니다.");
  const input = parsed.data;
  // 🔴 «같은 폴더»는 null 까지 정확히 맞춘다 — 옛 키(null 반환)가 «지점 없음»(branchId null)으로 지나가면 안 된다
  const ownFolder = (key: string) => {
    const owner = examUploadKeyOf(key);
    return owner !== null && owner.branchId === branchId;
  };
  if (
    new Set(input.fileKeys).size !== input.fileKeys.length ||
    !input.fileKeys.every(ownFolder)
  )
    return examBadRequest("이 지점에서 올린 시험지 파일이 필요합니다.");
  const storage = examFileStorage();
  if (!storage) return examUnavailable("시험지 저장소가 준비되지 않았습니다.");

  const hashes: string[] = [];
  const mimes: string[] = [];
  let total = 0;
  try {
    for (const key of input.fileKeys) {
      const file = await storage.read(key);
      total += file.bytes.byteLength;
      if (total > EXAM_FILES_MAX_TOTAL_BYTES)
        return examBadRequest(
          "시험지 파일이 너무 큽니다. 한 시험지는 23MB 까지입니다.",
        );
      hashes.push(file.sha256);
      mimes.push(file.mime);
    }
  } catch (error) {
    noteErrorLog({
      action: "exam-analysis-create-read",
      detail: describeError(error),
    });
    if (error instanceof ExamStorageError && error.reason === "format")
      return examBadRequest("PDF · JPG · PNG · WebP 파일만 올릴 수 있습니다.");
    return examBadRequest("올린 파일을 확인하지 못했습니다. 다시 올려 주세요.");
  }

  const schoolName = input.schoolName?.trim() || null;
  let schoolId = input.schoolId || null;
  if (schoolId) {
    const school = await db.mathlabSchool.findUnique({
      where: { id: schoolId },
      select: { id: true },
    });
    if (!school) schoolId = null;
  }
  if (!schoolId && schoolName)
    schoolId = await matchSchoolByName(schoolName, input.grade).catch(
      () => null,
    );

  const paper = await db.mathlabExamPaper.create({
    data: {
      branchId,
      teacherId: actor.account.id,
      title: input.title.trim(),
      subject,
      grade: input.grade,
      category: input.category || null,
      examScope: {
        topics: input.examScope ?? [],
        examYear: input.examYear ?? null,
        examSemester: input.examSemester ?? null,
        examCategory: input.examCategory ?? null,
        ...(input.textbookId ? { textbookId: input.textbookId } : {}),
        fileSha256: hashes,
      },
      schoolName,
      schoolId,
      examType: "blank",
      fileUrls: input.fileKeys.join(","),
      fileType: mimes[0] === "application/pdf" ? "pdf" : "image",
    },
    select: { id: true },
  });
  return NextResponse.json({ data: { id: paper.id } }, { status: 201 });
}

/** 과목 · 시험지 종류(학생 답안지)는 이 화면에서 바꾸지 않는다 */
const updateSchema = examPaperUpdateSchema.omit({
  subject: true,
  examType: true,
});

/** GET — 시험지 + 최신 분석 + 저장된 총평 상태 */
export async function examPaperDetailResponse(
  actor: ExamAnalysisActor,
  id: string,
  subject: ExamPaperSubject,
  /** 과목의 총평 판정 — 없으면 수학 */
  judge?: CommentaryJudge,
) {
  const data = await readExamPaperDetail(actor.scope, id, subject, judge);
  if (!data) return examNotFound();
  return NextResponse.json(
    { data },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * PATCH — 시험지 정보 · 학교 공지 지표.
 * 지표의 입력자 · 시각은 서버가 찍는다(«원장 입력» — 클라이언트가 보낸 값을 믿지 않는다). 수치가 없으면 칸을 비운다.
 */
export async function examPaperPatchResponse(
  actor: ExamAnalysisActor,
  request: Request,
  id: string,
  subject: ExamPaperSubject,
  /** 과목의 총평 판정 — 없으면 수학 */
  judge?: CommentaryJudge,
) {
  const existing = await findScopedPaper(actor.scope, id, subject);
  if (!existing) return examNotFound();
  const parsed = updateSchema.safeParse(await readExamJson(request));
  if (!parsed.success) return examBadRequest("입력값이 올바르지 않습니다.");
  const { examStats, examScope, schoolId, title, ...rest } = parsed.data;
  if (title !== undefined && !title.trim())
    return examBadRequest("제목을 입력하세요.");
  const data: Prisma.MathlabExamPaperUncheckedUpdateInput = {
    ...rest,
    ...(title !== undefined ? { title: title.trim() } : {}),
  };
  if (schoolId !== undefined) {
    if (schoolId) {
      const school = await db.mathlabSchool.findUnique({
        where: { id: schoolId },
        select: { id: true },
      });
      if (!school) return examBadRequest("학교를 찾을 수 없습니다.");
    }
    data.schoolId = schoolId || null;
  }
  if (examScope !== undefined) {
    // 올린 파일의 지문(`fileSha256`)은 화면이 모르는 칸이다 — 덮어써서 잃지 않게 남긴다.
    const prev = existing.examScope;
    const keep =
      prev &&
      typeof prev === "object" &&
      !Array.isArray(prev) &&
      "fileSha256" in prev
        ? { fileSha256: (prev as Record<string, unknown>).fileSha256 }
        : {};
    data.examScope = (
      examScope === null
        ? Object.keys(keep).length
          ? keep
          : null
        : Array.isArray(examScope)
          ? { topics: examScope, ...keep }
          : { ...examScope, ...keep }
    ) as Prisma.InputJsonValue;
  }
  if (examStats !== undefined) {
    const stored =
      examStats === null
        ? null
        : toStoredExamStats(
            readExamStats({
              ...examStats,
              enteredBy: actor.account.name || null,
              enteredAt: new Date().toISOString(),
            }),
          );
    data.examStats = (stored ?? null) as Prisma.InputJsonValue;
  }
  await db.mathlabExamPaper.update({ where: { id: existing.id }, data });
  const detail = await readExamPaperDetail(
    actor.scope,
    existing.id,
    subject,
    judge,
  );
  return NextResponse.json(
    { data: detail },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * DELETE — 시험지 · 분석(연쇄) · 원본 파일.
 * 지울 수 있는 범위 = 볼 수 있는 범위(`findScopedPaper` — mathlab DELETE 가 `getExamScope` 범위에서 지우는 것과 같다).
 */
export async function examPaperDeleteResponse(
  actor: ExamAnalysisActor,
  id: string,
  subject: ExamPaperSubject,
) {
  const existing = await findScopedPaper(actor.scope, id, subject);
  if (!existing) return examNotFound();
  // 분석 중이면 409(mathlab 에는 없던 막음 — 분석 행이 사라진 시험지에 결과가 붙지 않게 · ea-polish).
  // 시간 제한을 넘겨 갇힌 분석은 목록이 실패로 돌리는 것과 같은 기준으로 «분석 중»이 아니다.
  if (
    existing.status === "ANALYZING" &&
    existing.updatedAt.getTime() > Date.now() - EXAM_ANALYSIS_STUCK_MS
  )
    return examConflict(
      "분석 중인 시험지는 지울 수 없습니다. 끝난 뒤 지워 주세요.",
    );
  await db.mathlabExamPaper.delete({ where: { id: existing.id } });
  // 파일은 행을 지운 뒤 — 파일 지우기가 실패해도 시험지는 지워진다(mathlab 과 같다). 남은 파일은 기록으로 안다.
  const keys = parseStoredFileKeys(existing.fileUrls) ?? [];
  const storage = examFileStorage();
  if (keys.length && storage) {
    try {
      await storage.remove(keys);
    } catch (error) {
      noteErrorLog({
        action: "exam-analysis-delete-files",
        detail: describeError(error),
      });
    }
  }
  return NextResponse.json({ data: { id: existing.id } });
}

/** POST analyze — 기본 분석(처음 · 다시). 같은 지점 사람 누구나. 과목 판(profile)이 없으면 수학 */
export async function examAnalyzeResponse(
  actor: ExamAnalysisActor,
  id: string,
  profile?: ExamAnalysisProfile,
) {
  if (!process.env.ANTHROPIC_API_KEY)
    return examUnavailable("AI 분석이 아직 준비되지 않았습니다.");
  const storage = examFileStorage();
  if (!storage) return examUnavailable("시험지 저장소가 준비되지 않았습니다.");
  const calibrate = await examAnalyzeCalibration(
    undefined,
    undefined,
    profile?.subject ?? "MATH",
  );
  // 시연 계정 + 시연 원본이면 Claude 호출을 녹화본으로 답한다(원장님 2026-12-13 — 다른 계정 · 파일은 그대로)
  const outcome = await withExamDemo(
    { email: actor.account.email, paperId: id, scope: actor.scope },
    () =>
      runExamAnalysis(
        { paperId: id, scope: actor.scope, userId: actor.account.id },
        // 보정은 꺼져 있다(`EXAM_CALIBRATION_APPLY` — mathlab 과 같은 «측정 전용») → undefined, AI 값 그대로
        { storage, calibrate, profile },
      ),
  );
  switch (outcome.kind) {
    case "not-found":
      return examNotFound();
    case "no-files":
      return examBadRequest(outcome.message);
    case "busy":
      return examConflict("이미 분석이 진행 중입니다.");
    case "failed":
      return NextResponse.json(
        { error: { code: "ANALYSIS_FAILED", message: outcome.message } },
        { status: 502 },
      );
    case "completed":
      return NextResponse.json({
        data: {
          analysisId: outcome.analysisId,
          status: "COMPLETED",
          totalQuestions: outcome.totalQuestions,
          totalPoints: outcome.totalPoints,
        },
      });
  }
}

/** 문항 교정 입력 — 과목마다 허용값이 다르다(라우트가 과목의 계약으로 읽어 넘긴다) */
export type ExamQuestionPatchInput = ExamQuestionFields & {
  /** 화면이 본 분석 — 그 사이 재분석됐으면 409 */
  analysisId: string;
};

/**
 * PATCH questions/[questionNumber] — 문항 하나 교정(mathlab 그대로).
 * 칸마다 처음 고칠 때 AI 원본을 `ai_<field>` 에 남기고(보정 학습셋), 분포(`summary`)를 문항에서 다시 센다.
 * 바뀐 칸은 교정 기록(`mathlab_metadata_correction_log`)에 한 줄씩 — 실패해도 교정은 저장된다.
 * 🔴 같은 분석을 두 사람이 동시에 고치면 뒤의 저장이 앞의 것을 덮던 것(mathlab)을 막는다 — 분석 행을 잠그고 읽어 쓴다.
 *    화면이 본 분석(`analysisId`)이 그 사이 재분석으로 바뀌었으면 409.
 * 영어는 mathlab 영어 갈래처럼 난이도를 고치면 «교사 판단» 표지(`difficulty_reviewed`)를 단다.
 */
export async function examQuestionPatchResponse(
  actor: ExamAnalysisActor,
  id: string,
  rawNumber: string | undefined,
  input: ExamQuestionPatchInput,
  subject: ExamPaperSubject,
  /** 과목만의 칸(영어 문항 근거) — 고친 문항에 더 입힌다. 문장을 돌려주면 400 으로 거절하고 저장하지 않는다 */
  extra?: (
    current: Record<string, unknown>,
    next: Record<string, unknown>,
    review: { reviewed_at: string; reviewed_by: string },
  ) => string | null,
) {
  // Next 가 이미 푼 값일 수 있다 — 한 번 더 풀다 깨지면 받은 그대로 쓴다
  let questionNumber = rawNumber ?? "";
  try {
    questionNumber = decodeURIComponent(questionNumber);
  } catch {
    /* 그대로 */
  }
  questionNumber = questionNumber.slice(0, 20);
  if (!questionNumber) return examBadRequest("문항 번호가 올바르지 않습니다.");
  const paper = await findScopedPaper(actor.scope, id, subject);
  if (!paper) return examNotFound();
  const { analysisId, ...patch } = input;

  const outcome = await db.$transaction(async (tx) => {
    const latest = await tx.mathlabExamAnalysis.findFirst({
      where: { examPaperId: paper.id },
      orderBy: { createdAt: "desc" },
      select: { id: true },
    });
    if (!latest) return { kind: "missing" as const };
    if (analysisId !== latest.id) return { kind: "stale" as const };
    // 같은 분석을 고치는 다른 요청은 여기서 기다린다 — 읽기 · 쓰기 사이에 끼어 앞의 교정을 덮지 못한다.
    await tx.$queryRaw`SELECT id FROM mathlab_exam_analysis WHERE id = ${latest.id} FOR UPDATE`;
    const row = await tx.mathlabExamAnalysis.findUniqueOrThrow({
      where: { id: latest.id },
      select: { questions: true, summary: true },
    });
    const list = Array.isArray(row.questions)
      ? (row.questions as unknown[])
      : [];
    const idx = list.findIndex(
      (q) =>
        !!q &&
        typeof q === "object" &&
        String((q as Record<string, unknown>).question_number) ===
          questionNumber,
    );
    if (idx === -1) return { kind: "no-question" as const };
    const current = list[idx] as Record<string, unknown>;
    const { next, corrections } = correct(current, patch);
    if (subject === "ENGLISH" && patch.difficulty !== undefined)
      next.difficulty_reviewed = {
        reviewed_at: next.manually_edited_at,
        reviewed_by: actor.account.id,
      };
    if (extra) {
      const issue = extra(current, next, {
        reviewed_at: String(next.manually_edited_at),
        reviewed_by: actor.account.id,
      });
      if (issue) return { kind: "invalid" as const, message: issue };
    }
    const updated = [...list];
    updated[idx] = next;
    let nextSummary: Record<string, unknown> | null = null;
    if (
      row.summary &&
      typeof row.summary === "object" &&
      !Array.isArray(row.summary)
    ) {
      const dist = tallyQuestions(
        updated.filter(
          (q): q is Record<string, unknown> => !!q && typeof q === "object",
        ) as unknown as AnalyzedQuestion[],
        subject,
      );
      nextSummary = {
        ...(row.summary as Record<string, unknown>),
        difficulty_distribution: dist.difficulty,
        type_distribution: dist.type,
        average_difficulty: dist.dominantDifficulty,
        dominant_type: dist.dominantType,
      };
    }
    await tx.mathlabExamAnalysis.update({
      where: { id: latest.id },
      data: {
        questions: updated as Prisma.InputJsonValue,
        ...(nextSummary
          ? { summary: nextSummary as Prisma.InputJsonValue }
          : {}),
      },
    });
    return {
      kind: "ok" as const,
      current,
      next,
      corrections,
      summary: nextSummary,
    };
  });
  if (outcome.kind === "missing") return examNotFound("분석 결과가 없습니다.");
  if (outcome.kind === "stale")
    return examConflict(
      "분석 결과가 바뀌었습니다. 새로 불러온 뒤 다시 저장해 주세요.",
    );
  if (outcome.kind === "no-question")
    return examNotFound("해당 문항을 찾을 수 없습니다.");
  if (outcome.kind === "invalid") return examBadRequest(outcome.message);
  const { current, next, corrections } = outcome;
  const text = (v: unknown) => (v == null ? null : String(v));

  if (corrections.length) {
    try {
      const aiDifficulty = current.ai_difficulty ?? current.difficulty;
      await db.mathlabMetadataCorrectionLog.createMany({
        data: corrections.map((c) => ({
          examPaperId: paper.id,
          branchId: paper.branchId,
          questionNumber,
          field: c.field,
          aiValue: c.aiValue?.slice(0, 220) ?? null,
          fromValue: c.fromValue?.slice(0, 220) ?? null,
          toValue: c.toValue?.slice(0, 220) ?? null,
          topic: text(next.topic ?? current.topic)?.slice(0, 220) ?? null,
          questionType:
            text(next.question_type ?? current.question_type)?.slice(0, 40) ??
            null,
          aiDifficulty: text(aiDifficulty)?.slice(0, 10) ?? null,
          grade: paper.grade,
          userId: actor.account.id,
        })),
      });
    } catch (error) {
      noteErrorLog({
        action: "exam-analysis-correction-log",
        detail: describeError(error),
      });
    }
  }
  return NextResponse.json({
    data: { question: next, summary: outcome.summary },
  });
}
