import { examReferenceReviewSchema } from "@/contracts/examAnalysisAdmin.contract";
import { db } from "@/lib/db";
import {
  adminIdOk,
  adminJson,
  adminNotFound,
  examAdminAccess,
  parseAdminBody,
} from "@/lib/exam-analysis/admin/http.server";
import { referenceReviewData } from "@/lib/exam-analysis/admin/references";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

const NOT_FOUND = "참조 문제를 찾을 수 없습니다";
type Params = { params: Promise<{ refId: string }> };

async function findReference(refId: string) {
  if (!adminIdOk(refId)) return null;
  return db.mathlabExamQuestionReference.findUnique({
    where: { id: refId },
    select: { id: true },
  });
}

/** PATCH — 승인 · 반려(검토한 사람 · 시각을 남긴다) */
async function handlePatch(request: Request, { params }: Params) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const { refId } = await params;
  if (!(await findReference(refId))) return adminNotFound(NOT_FOUND);
  const body = await parseAdminBody(request, examReferenceReviewSchema);
  if (body.response) return body.response;
  const updated = await db.mathlabExamQuestionReference.update({
    where: { id: refId },
    data: referenceReviewData(body.data, access.account.id, new Date()),
  });
  return adminJson({ data: updated });
}

async function handleDelete(request: Request, { params }: Params) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const { refId } = await params;
  if (!(await findReference(refId))) return adminNotFound(NOT_FOUND);
  await db.mathlabExamQuestionReference.delete({ where: { id: refId } });
  return adminJson({ data: { id: refId, deleted: true } });
}

export const PATCH = withErrorLog(
  "/api/admin/exam-analysis/question-references/[refId]",
  handlePatch,
);
export const DELETE = withErrorLog(
  "/api/admin/exam-analysis/question-references/[refId]",
  handleDelete,
);
