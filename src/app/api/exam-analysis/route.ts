import { NextResponse } from "next/server";
import {
  examPaperCreateRequestSchema,
  examPaperListQuerySchema,
  type ExamPaperListResponse,
} from "@/contracts/examAnalysis.contract";
import { db } from "@/lib/db";
import { describeError, withErrorLog } from "@/lib/errorLog/withErrorLog";
import { noteErrorLog } from "@/lib/errorLog/scope";
import {
  examAnalysisActor,
  examBadRequest,
  examUnavailable,
  examUploadBranchOr403,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import { examAnalysisUploadBranch } from "@/lib/exam-analysis/gate";
import {
  listExamPapers,
  matchSchoolByName,
} from "@/lib/exam-analysis/papers.server";
import {
  EXAM_FILES_MAX_TOTAL_BYTES,
  ExamStorageError,
  examFileStorage,
  examUploadKeyOf,
} from "@/lib/exam-analysis/storage";

export const runtime = "nodejs";
export const maxDuration = 60;

/** GET /api/exam-analysis — 시험지 목록(보이는 범위 안 · 수학만) */
async function handleGet(request: Request) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const parsed = examPaperListQuerySchema.safeParse(
    Object.fromEntries(new URL(request.url).searchParams),
  );
  if (!parsed.success) return examBadRequest("목록 조건이 올바르지 않습니다.");
  const { items, total, owners } = await listExamPapers(
    actor.scope,
    parsed.data,
  );
  const body: ExamPaperListResponse = {
    data: items,
    meta: {
      page: parsed.data.page,
      limit: parsed.data.limit,
      total,
      totalPages: Math.ceil(total / parsed.data.limit),
      owners,
      canUpload: examAnalysisUploadBranch(actor.account) !== null,
    },
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}

/**
 * POST /api/exam-analysis — 시험지 만들기.
 * 파일은 먼저 서명 주소(`signed-upload-urls`)로 이 지점 폴더에 올라와 있어야 한다. 서버가 다시 읽어
 * 형식(앞머리) · 크기를 확인하고 sha256 을 `exam_scope.fileSha256` 에 남긴다.
 */
async function handlePost(request: Request) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const upload = examUploadBranchOr403(actor.account);
  if (upload.response) return upload.response;
  const parsed = examPaperCreateRequestSchema.safeParse(
    await readExamJson(request),
  );
  if (!parsed.success)
    return examBadRequest("시험지 정보가 올바르지 않습니다.");
  const input = parsed.data;
  if (
    new Set(input.fileKeys).size !== input.fileKeys.length ||
    !input.fileKeys.every(
      (key) => examUploadKeyOf(key)?.branchId === upload.branchId,
    )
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
      branchId: upload.branchId,
      teacherId: actor.account.id,
      title: input.title.trim(),
      subject: "MATH",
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

export const GET = withErrorLog("/api/exam-analysis", handleGet);
export const POST = withErrorLog("/api/exam-analysis", handlePost);
