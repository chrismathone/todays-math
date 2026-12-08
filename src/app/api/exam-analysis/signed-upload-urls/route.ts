import { NextResponse } from "next/server";
import {
  examUploadUrlRequestSchema,
  type ExamUploadUrlResponse,
} from "@/contracts/examAnalysis.contract";
import { describeError, withErrorLog } from "@/lib/errorLog/withErrorLog";
import { noteErrorLog } from "@/lib/errorLog/scope";
import {
  examAnalysisActor,
  examBadRequest,
  examUnavailable,
  examUploadTargetOr403,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import {
  EXAM_FILE_MAX_BYTES,
  EXAM_FILES_MAX_TOTAL_BYTES,
  examFileStorage,
  newExamUploadKey,
} from "@/lib/exam-analysis/storage";

export const runtime = "nodejs";

/**
 * POST /api/exam-analysis/signed-upload-urls — 시험지 파일을 브라우저가 바로 올릴 서명 주소.
 * 키는 서버가 짓는다(`exam-analysis/{지점}/{uuid}.{확장자}`) — 파일 이름은 쓰지 않는다.
 * 지점 없는 최고관리자는 `none` 폴더(«지점 없음» — 원장님 2026-12-08), 지점 없는 일반 계정은 403.
 */
async function handlePost(request: Request) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const upload = examUploadTargetOr403(actor.account);
  if (upload.response) return upload.response;
  const parsed = examUploadUrlRequestSchema.safeParse(
    await readExamJson(request, 16_000),
  );
  if (!parsed.success)
    return examBadRequest("PDF · JPG · PNG · WebP 파일만 올릴 수 있습니다.");
  const files = parsed.data.files;
  if (files.some((file) => file.size > EXAM_FILE_MAX_BYTES))
    return examBadRequest(
      "파일 하나는 20MB 까지입니다. PDF 는 나눠 올려 주세요.",
    );
  if (
    files.reduce((sum, file) => sum + file.size, 0) > EXAM_FILES_MAX_TOTAL_BYTES
  )
    return examBadRequest("한 시험지는 23MB 까지입니다.");
  const storage = examFileStorage();
  if (!storage) return examUnavailable("시험지 저장소가 준비되지 않았습니다.");
  try {
    const data = await Promise.all(
      files.map(async (file) => {
        const key = newExamUploadKey(upload.target.branchId, file.type);
        return {
          key,
          uploadUrl: await storage.createUploadUrl(key),
          contentType: file.type,
        };
      }),
    );
    const body: ExamUploadUrlResponse = { data };
    return NextResponse.json(body, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    noteErrorLog({
      action: "exam-analysis-upload-url",
      detail: describeError(error),
    });
    return examUnavailable(
      "올릴 주소를 만들지 못했습니다. 잠시 뒤 다시 해 주세요.",
    );
  }
}

export const POST = withErrorLog(
  "/api/exam-analysis/signed-upload-urls",
  handlePost,
);
