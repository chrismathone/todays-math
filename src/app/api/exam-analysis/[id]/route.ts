import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { describeError, withErrorLog } from "@/lib/errorLog/withErrorLog";
import { noteErrorLog } from "@/lib/errorLog/scope";
import {
  examAnalysisActor,
  examBadRequest,
  examConflict,
  examNotFound,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import {
  EXAM_ANALYSIS_STUCK_MS,
  findScopedPaper,
  readExamPaperDetail,
} from "@/lib/exam-analysis/papers.server";
import { examPaperUpdateSchema } from "@/lib/exam-analysis/schemas";
import {
  readExamStats,
  toStoredExamStats,
} from "@/lib/exam-analysis/shared/exam-stats";
import {
  examFileStorage,
  parseStoredFileKeys,
} from "@/lib/exam-analysis/storage";

export const runtime = "nodejs";
type Params = { params: Promise<{ id: string }> };

/** 수학만 — 과목 · 시험지 종류(학생 답안지)는 이 화면에서 바꾸지 않는다 */
const updateSchema = examPaperUpdateSchema.omit({
  subject: true,
  examType: true,
});

/** GET /api/exam-analysis/[id] — 시험지 + 최신 분석 + 저장된 총평 상태 */
async function handleGet(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const data = await readExamPaperDetail(actor.scope, id);
  if (!data) return examNotFound();
  return NextResponse.json(
    { data },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * PATCH /api/exam-analysis/[id] — 시험지 정보 · 학교 공지 지표.
 * 지표의 입력자 · 시각은 서버가 찍는다(«원장 입력» — 클라이언트가 보낸 값을 믿지 않는다). 수치가 없으면 칸을 비운다.
 */
async function handlePatch(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const existing = await findScopedPaper(actor.scope, id);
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
  const detail = await readExamPaperDetail(actor.scope, existing.id);
  return NextResponse.json(
    { data: detail },
    { headers: { "Cache-Control": "no-store" } },
  );
}

/**
 * DELETE /api/exam-analysis/[id] — 시험지 · 분석(연쇄) · 원본 파일.
 * 지울 수 있는 범위 = 볼 수 있는 범위(`findScopedPaper` — mathlab DELETE 가 `getExamScope` 범위에서 지우는 것과 같다).
 */
async function handleDelete(request: Request, { params }: Params) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const { id } = await params;
  const existing = await findScopedPaper(actor.scope, id);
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

export const GET = withErrorLog("/api/exam-analysis/[id]", handleGet);
export const PATCH = withErrorLog("/api/exam-analysis/[id]", handlePatch);
export const DELETE = withErrorLog("/api/exam-analysis/[id]", handleDelete);
