import type { Prisma } from "@prisma/client";

import type {
  PromptTemplateCreate,
  PromptTemplatePatch,
} from "@/contracts/examAnalysisAdmin.contract";

import { boolParam, subjectParam, textParam } from "./listQuery";

/**
 * 프롬프트 템플릿 — mathlab `api/exam-analysis/templates` (+`[templateId]`). 최고관리자 전용 · 화면 없음.
 * 같은 과목 · 에이전트 안에서 판 번호가 오르고, 기본(isDefault)은 하나만 둔다(라우트가 다른 판의 기본을 끈다).
 */

export function templateListQuery(params: URLSearchParams) {
  const where: Prisma.MathlabExamPromptTemplateWhereInput = {};
  const subject = subjectParam(params.get("subject"));
  const agentType = textParam(params.get("agentType"));
  const isActive = boolParam(params.get("isActive"));
  if (subject) where.subject = subject;
  if (agentType) where.agentType = agentType;
  if (isActive !== undefined) where.isActive = isActive;
  return {
    where,
    orderBy: [
      { subject: "asc" },
      { agentType: "asc" },
      { version: "desc" },
    ] satisfies Prisma.MathlabExamPromptTemplateOrderByWithRelationInput[],
  };
}

export function nextTemplateVersion(latest: { version: number } | null) {
  return (latest?.version ?? 0) + 1;
}

export function templateCreateData(
  input: PromptTemplateCreate,
  version: number,
  createdBy: string,
): Prisma.MathlabExamPromptTemplateUncheckedCreateInput {
  const data: Prisma.MathlabExamPromptTemplateUncheckedCreateInput = {
    subject: input.subject,
    agentType: input.agentType,
    name: input.name,
    version,
    template: input.template,
    isActive: input.isActive ?? true,
    isDefault: input.isDefault ?? false,
    createdBy,
  };
  if (input.variables !== undefined && input.variables !== null)
    data.variables = input.variables as Prisma.InputJsonValue;
  return data;
}

/** PATCH — 보낸 칸만 */
export function templatePatchData(
  input: PromptTemplatePatch,
): Prisma.MathlabExamPromptTemplateUpdateInput {
  const data: Prisma.MathlabExamPromptTemplateUpdateInput = {};
  if (input.name !== undefined) data.name = input.name;
  if (input.template !== undefined) data.template = input.template;
  if (input.variables !== undefined && input.variables !== null)
    data.variables = input.variables as Prisma.InputJsonValue;
  if (input.isActive !== undefined) data.isActive = input.isActive;
  if (input.isDefault !== undefined) data.isDefault = input.isDefault;
  return data;
}
