import type { Prisma } from "@prisma/client";

import type { ExamFeedbackCreate } from "@/contracts/examAnalysisAdmin.contract";

import { pageQuery, textParam } from "./listQuery";

/**
 * 기출분석 피드백 — mathlab `api/exam-analysis/feedback`.
 * 목록(GET)은 관리 콘솔(최고관리자 — 모든 지점), 남기기(POST)는 강사 화면(기출분석 메뉴 권한).
 */

/** GET — 상태 · 유형 · 시험지로 거르고 최신부터 */
export function feedbackListQuery(params: URLSearchParams) {
  const where: Prisma.MathlabExamFeedbackWhereInput = {};
  const status = textParam(params.get("status"));
  const feedbackType = textParam(params.get("feedbackType"));
  const examPaperId = textParam(params.get("examPaperId"));
  if (status) where.status = status;
  if (feedbackType) where.feedbackType = feedbackType;
  if (examPaperId) where.examPaperId = examPaperId;
  return {
    where,
    orderBy: { createdAt: "desc" } as const,
    ...pageQuery(params),
  };
}

/**
 * POST — 넣을 값. 지점은 **시험지의 지점**이다(남긴 사람의 지점이 아니다 — 원본 `paper.tenantId`).
 * «지점 없음» 시험지(지점 없는 최고관리자가 올린 것 · 원장님 2026-12-08)면 지점 칸도 빈다.
 * 시험지를 볼 수 있는지 · 분석이 그 시험지의 것인지는 라우트가 먼저 본다.
 */
export function feedbackCreateData(
  input: ExamFeedbackCreate,
  paper: { id: string; branchId: string | null },
  teacherId: string,
): Prisma.MathlabExamFeedbackUncheckedCreateInput {
  const data: Prisma.MathlabExamFeedbackUncheckedCreateInput = {
    branchId: paper.branchId,
    examPaperId: paper.id,
    analysisId: input.analysisId || null,
    questionNumber: input.questionNumber,
    feedbackType: input.feedbackType,
    comment: input.comment || null,
    teacherId,
    status: "pending",
  };
  // Json 칸에는 null 을 넣지 않는다 — 비워 두면 NULL 이다
  if (input.correction !== null && input.correction !== undefined)
    data.correction = input.correction as Prisma.InputJsonValue;
  return data;
}
