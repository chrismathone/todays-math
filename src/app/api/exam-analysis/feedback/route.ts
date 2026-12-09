import { NextResponse } from "next/server";
import {
  examFeedbackCreateSchema,
  firstIssueMessage,
} from "@/contracts/examAnalysisAdmin.contract";
import { db } from "@/lib/db";
import {
  examAnalysisActor,
  examBadRequest,
  examNotFound,
  readExamJson,
} from "@/lib/exam-analysis/access.server";
import { feedbackCreateData } from "@/lib/exam-analysis/admin/feedback";
import { findScopedPaperAnySubject } from "@/lib/exam-analysis/papers.server";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

/**
 * POST /api/exam-analysis/feedback — 문항별 «피드백 남기기»(강사 화면 · 기출분석 메뉴 권한).
 * 볼 수 있는 시험지에만 남긴다(다른 지점은 404). 지점은 시험지의 것. 목록은 관리 콘솔에서 본다. 수학 · 영어 시험지 둘 다.
 */
async function handlePost(request: Request) {
  const { actor, response } = await examAnalysisActor(request);
  if (response) return response;
  const raw = await readExamJson(request, 16_000);
  if (raw === null) return examBadRequest("유효하지 않은 요청입니다");
  const parsed = examFeedbackCreateSchema.safeParse(raw);
  if (!parsed.success) return examBadRequest(firstIssueMessage(parsed.error));
  const input = parsed.data;
  // 수학 · 영어 «기출분석» 둘 다 이 주소로 보낸다(과목을 가리지 않는다)
  const paper = await findScopedPaperAnySubject(actor.scope, input.examPaperId);
  if (!paper) return examNotFound();
  if (input.analysisId) {
    const analysis = await db.mathlabExamAnalysis.findFirst({
      where: { id: input.analysisId, examPaperId: paper.id },
      select: { id: true },
    });
    if (!analysis)
      return examBadRequest("시험지의 분석 결과를 찾을 수 없습니다");
  }
  const feedback = await db.mathlabExamFeedback.create({
    data: feedbackCreateData(input, paper, actor.account.id),
  });
  return NextResponse.json(
    { data: feedback },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}

export const POST = withErrorLog("/api/exam-analysis/feedback", handlePost);
