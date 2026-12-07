import { promptTemplateCreateSchema } from "@/contracts/examAnalysisAdmin.contract";
import { db } from "@/lib/db";
import {
  adminJson,
  examAdminAccess,
  parseAdminBody,
} from "@/lib/exam-analysis/admin/http.server";
import {
  nextTemplateVersion,
  templateCreateData,
  templateListQuery,
} from "@/lib/exam-analysis/admin/templates";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

/** GET — 프롬프트 템플릿(과목 · 에이전트 · 판 내림). 원본에도 화면은 없다 */
async function handleGet(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const q = templateListQuery(new URL(request.url).searchParams);
  const templates = await db.mathlabExamPromptTemplate.findMany({
    where: q.where,
    orderBy: q.orderBy,
  });
  return adminJson({ data: templates });
}

/** POST — 새 판(같은 과목 · 에이전트의 마지막 판 + 1). 기본으로 두면 다른 판의 기본을 내린다 */
async function handlePost(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const body = await parseAdminBody(request, promptTemplateCreateSchema);
  if (body.response) return body.response;
  const { subject, agentType, isDefault } = body.data;
  const created = await db.$transaction(async (tx) => {
    const latest = await tx.mathlabExamPromptTemplate.findFirst({
      where: { subject, agentType },
      orderBy: { version: "desc" },
      select: { version: true },
    });
    if (isDefault)
      await tx.mathlabExamPromptTemplate.updateMany({
        where: { subject, agentType, isDefault: true },
        data: { isDefault: false },
      });
    return tx.mathlabExamPromptTemplate.create({
      data: templateCreateData(
        body.data,
        nextTemplateVersion(latest),
        access.account.id,
      ),
    });
  });
  return adminJson({ data: created }, 201);
}

export const GET = withErrorLog(
  "/api/admin/exam-analysis/templates",
  handleGet,
);
export const POST = withErrorLog(
  "/api/admin/exam-analysis/templates",
  handlePost,
);
