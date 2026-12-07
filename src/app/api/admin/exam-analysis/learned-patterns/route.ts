import { db } from "@/lib/db";
import {
  adminBadRequest,
  adminJson,
  examAdminAccess,
} from "@/lib/exam-analysis/admin/http.server";
import {
  learnedPatternListQuery,
  patternAnalyzeResponse,
  planPatternsFromFeedback,
} from "@/lib/exam-analysis/admin/learnedPatterns";
import { pageMeta } from "@/lib/exam-analysis/admin/listQuery";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

/** GET — 학습된 패턴(신뢰도 높은 차례) */
async function handleGet(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  const q = learnedPatternListQuery(new URL(request.url).searchParams);
  const [items, total] = await Promise.all([
    db.mathlabLearnedPattern.findMany({
      where: q.where,
      orderBy: q.orderBy,
      skip: q.skip,
      take: q.limit,
    }),
    db.mathlabLearnedPattern.count({ where: q.where }),
  ]);
  return adminJson({ data: items, meta: pageMeta(q, total) });
}

/**
 * POST ?action=analyze — «패턴 학습 실행»: 대기 피드백(모든 지점)을 유형별로 세어 3건 이상이면 패턴을 만들고,
 * 읽은 피드백은 모두 «처리됨»으로 돌린다(원본 그대로). 만들기와 돌리기는 한 트랜잭션.
 */
async function handlePost(request: Request) {
  const access = await examAdminAccess(request);
  if (access.response) return access.response;
  if (new URL(request.url).searchParams.get("action") !== "analyze")
    return adminBadRequest("action=analyze 파라미터가 필요합니다");
  const feedbacks = await db.mathlabExamFeedback.findMany({
    where: { status: "pending" },
    orderBy: { createdAt: "desc" },
    select: { id: true, feedbackType: true },
  });
  const plan = planPatternsFromFeedback(feedbacks);
  if (plan.processedIds.length) {
    const now = new Date();
    await db.$transaction([
      ...plan.creates.map((data) => db.mathlabLearnedPattern.create({ data })),
      db.mathlabExamFeedback.updateMany({
        where: { id: { in: plan.processedIds }, status: "pending" },
        data: { status: "processed", processedAt: now },
      }),
    ]);
  }
  return adminJson({ data: patternAnalyzeResponse(plan) });
}

export const GET = withErrorLog(
  "/api/admin/exam-analysis/learned-patterns",
  handleGet,
);
export const POST = withErrorLog(
  "/api/admin/exam-analysis/learned-patterns",
  handlePost,
);
