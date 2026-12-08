import { NextResponse } from "next/server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  examAnalysisActor,
  examBadRequest,
  examNotFound,
  examUnavailable,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import {
  SECTION_UPLOAD_MAX_BYTES,
  decodePngDataUrl,
  sanitizeSectionName,
} from "@/lib/exam-analysis/commentary-routes";
import { sectionImageBucket } from "@/lib/exam-analysis/public-bucket.server";
import { findScopedPaper } from "@/lib/exam-analysis/papers.server";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string }> };

/**
 * POST /api/exam-analysis/english/[id]/upload-section-image — 영어 총평지판(수학 라우트와 같은 일 · 시험지만 영어로 찾는다).
 * 화면이 찍은 총평 섹션 PNG 를 공개 버킷에 올리고 공개 주소를
 * 돌려준다(네이버 붙여넣기용 — 네이버는 base64 그림을 막는다). body `{ section, dataUrl }`.
 */
async function handlePost(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const paper = await findScopedPaper(actor.scope, id, "ENGLISH");
  if (!paper) return examNotFound();
  // dataURL 은 base64 라 PNG 바이트의 4/3 — 그만큼만 받는다
  const body = await readExamJson(
    request,
    Math.ceil((SECTION_UPLOAD_MAX_BYTES * 4) / 3) + 1024,
  );
  if (!body || typeof body !== "object")
    return examBadRequest("section / dataUrl(PNG)이 필요합니다");
  const b = body as { section?: unknown; dataUrl?: unknown };
  const section = sanitizeSectionName(b.section);
  if (!section) return examBadRequest("section / dataUrl(PNG)이 필요합니다");
  const png = decodePngDataUrl(b.dataUrl);
  if (!png.ok) return examBadRequest(png.message);
  const bucket = sectionImageBucket();
  if (!bucket) return examUnavailable("그림 저장소가 준비되지 않았습니다.");
  try {
    const url = await bucket.upload(paper.id, section, png.buffer);
    return NextResponse.json({ data: { url } });
  } catch (error) {
    console.error(
      "[upload-section-image] 업로드 실패:",
      error instanceof Error ? error.message : error,
    );
    return NextResponse.json(
      { error: { code: "UPLOAD_FAILED", message: "이미지 업로드 실패" } },
      { status: 502 },
    );
  }
}

export const POST = withErrorLog(
  "/api/exam-analysis/english/[id]/upload-section-image",
  handlePost,
);
