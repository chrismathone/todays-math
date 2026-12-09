import { promptTemplatePatchSchema } from "@/contracts/examAnalysisAdmin.contract";
import { db } from "@/lib/db";
import {
  adminIdOk,
  adminJson,
  adminNotFound,
  examAdminAccess,
  parseAdminBody,
} from "@/lib/exam-analysis/admin/http.server";
import { templatePatchData } from "@/lib/exam-analysis/admin/templates";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

const NOT_FOUND = "템플릿을 찾을 수 없습니다";
type Params = { params: Promise<{ templateId: string }> };

function findTemplate(id: string) {
  if (!adminIdOk(id)) return null;
  return db.mathlabExamPromptTemplate.findUnique({
    where: { id },
    select: { id: true, subject: true, agentType: true },
  });
}

/** PATCH — 보낸 칸만. 기본으로 두면 같은 과목 · 에이전트의 다른 기본을 내린다 */
async function handlePatch(request: Request, { params }: Params) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const { templateId } = await params;
  const existing = await findTemplate(templateId);
  if (!existing) return adminNotFound(NOT_FOUND);
  const body = await parseAdminBody(request, promptTemplatePatchSchema);
  if (body.response) return body.response;
  const updated = await db.$transaction(async (tx) => {
    if (body.data.isDefault === true)
      await tx.mathlabExamPromptTemplate.updateMany({
        where: {
          subject: existing.subject,
          agentType: existing.agentType,
          isDefault: true,
          NOT: { id: templateId },
        },
        data: { isDefault: false },
      });
    return tx.mathlabExamPromptTemplate.update({
      where: { id: templateId },
      data: templatePatchData(body.data),
    });
  });
  return adminJson({ data: updated });
}

async function handleDelete(request: Request, { params }: Params) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const { templateId } = await params;
  if (!(await findTemplate(templateId))) return adminNotFound(NOT_FOUND);
  await db.mathlabExamPromptTemplate.delete({ where: { id: templateId } });
  return adminJson({ data: { id: templateId, deleted: true } });
}

export const PATCH = withErrorLog(
  "/api/admin/exam-analysis/templates/[templateId]",
  handlePatch,
);
export const DELETE = withErrorLog(
  "/api/admin/exam-analysis/templates/[templateId]",
  handleDelete,
);
