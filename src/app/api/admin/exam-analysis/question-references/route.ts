import { examReferenceCreateSchema } from "@/contracts/examAnalysisAdmin.contract";
import { db } from "@/lib/db";
import {
  adminJson,
  examAdminAccess,
  parseAdminBody,
} from "@/lib/exam-analysis/admin/http.server";
import { pageMeta } from "@/lib/exam-analysis/admin/listQuery";
import {
  mapReferenceItems,
  referenceListQuery,
  referencePaperIds,
  referenceStatsResponse,
} from "@/lib/exam-analysis/admin/references";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

/** GET — 참조 문항(모든 지점) · `mode=stats` 는 상태별 수 */
async function handleGet(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const q = referenceListQuery(new URL(request.url).searchParams);
  const model = db.mathlabExamQuestionReference;
  if (q.mode === "stats") {
    const [total, pending, approved, rejected] = await Promise.all([
      model.count(),
      model.count({ where: { reviewStatus: "pending" } }),
      model.count({ where: { reviewStatus: "approved" } }),
      model.count({ where: { reviewStatus: "rejected" } }),
    ]);
    return adminJson({
      data: referenceStatsResponse({ total, pending, approved, rejected }),
    });
  }
  const [items, total] = await Promise.all([
    model.findMany({
      where: q.where,
      orderBy: q.orderBy,
      skip: q.skip,
      take: q.limit,
    }),
    model.count({ where: q.where }),
  ]);
  const paperIds = referencePaperIds(items);
  const papers = paperIds.length
    ? await db.mathlabExamPaper.findMany({
        where: { id: { in: paperIds } },
        select: { id: true, title: true },
      })
    : [];
  return adminJson({
    data: mapReferenceItems(items, papers),
    meta: pageMeta(q, total),
  });
}

/** POST — 참조 문항 직접 추가(원본에 화면 없음 · 수학만) */
async function handlePost(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const body = await parseAdminBody(request, examReferenceCreateSchema);
  if (body.response) return body.response;
  const ref = await db.mathlabExamQuestionReference.create({
    data: {
      subject: body.data.subject,
      grade: body.data.grade,
      difficulty: body.data.difficulty,
      questionType: body.data.questionType,
      content: body.data.content,
      answer: body.data.answer || null,
      source: body.data.source || null,
    },
  });
  return adminJson({ data: ref }, 201);
}

export const GET = withErrorLog(
  "/api/admin/exam-analysis/question-references",
  handleGet,
);
export const POST = withErrorLog(
  "/api/admin/exam-analysis/question-references",
  handlePost,
);
