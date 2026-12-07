import { learnedPatternPatchSchema } from "@/contracts/examAnalysisAdmin.contract";
import { db } from "@/lib/db";
import {
  adminIdOk,
  adminJson,
  adminNotFound,
  examAdminAccess,
  parseAdminBody,
} from "@/lib/exam-analysis/admin/http.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

const NOT_FOUND = "학습된 패턴을 찾을 수 없습니다";
type Params = { params: Promise<{ id: string }> };

async function exists(id: string) {
  if (!adminIdOk(id)) return false;
  return !!(await db.mathlabLearnedPattern.findUnique({
    where: { id },
    select: { id: true },
  }));
}

/** PATCH — 켜고 끄기 · 자동 적용 · 신뢰도 · 설명 */
async function handlePatch(request: Request, { params }: Params) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const { id } = await params;
  if (!(await exists(id))) return adminNotFound(NOT_FOUND);
  const body = await parseAdminBody(request, learnedPatternPatchSchema);
  if (body.response) return body.response;
  const updated = await db.mathlabLearnedPattern.update({
    where: { id },
    data: body.data,
  });
  return adminJson({ data: updated });
}

async function handleDelete(request: Request, { params }: Params) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const { id } = await params;
  if (!(await exists(id))) return adminNotFound(NOT_FOUND);
  await db.mathlabLearnedPattern.delete({ where: { id } });
  return adminJson({ data: { id, deleted: true } });
}

export const PATCH = withErrorLog(
  "/api/admin/exam-analysis/learned-patterns/[id]",
  handlePatch,
);
export const DELETE = withErrorLog(
  "/api/admin/exam-analysis/learned-patterns/[id]",
  handleDelete,
);
