import { insightCronResponseSchema } from "@/contracts/examAnalysisTrends.contract";
import { jsonError, jsonOk } from "@/lib/apiResponse";
import { cronSecretMatches } from "@/lib/cronSecret";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { runTrendInsightCron } from "@/lib/exam-analysis/trendRoutes.server";

export const runtime = "nodejs";
/** 지점을 차례로 돈다 — 새 일은 200초까지만 시작한다(`INSIGHT_CRON_BUDGET_MS`) */
export const maxDuration = 300;

/**
 * GET /api/exam-analysis/trends/insights/cron — Vercel cron 전용(vercel.json: 5분마다).
 * 시험지가 마지막 확인 뒤에 바뀐 지점만 돌아 인사이트 칸과 학교별 경향을 다시 만든다(같은 시험은 한 장).
 * 지점마다 `pg_try_advisory_xact_lock` + 임대로 한 실행만 · AI 는 공용 Claude 전송(실패하면 규칙 기반 글).
 * 수학을 돈 뒤 영어(오늘 영어 «기출분석» · 2026-12-08)를 같은 차례로 돈다 — 영어 AI 는 기본 꺼짐
 * (`EXAM_ANALYSIS_ENGLISH_INSIGHT_AI=on` 일 때만 · 꺼져 있으면 학교별 집계와 규칙 기반 글만).
 *
 * 문지기는 `logs/purge/cron` 과 같다: **CRON_SECRET** 을 `Authorization: Bearer` 로.
 * 시크릿이 env 에 없으면 503(잠긴 채로 배포됨), 틀리면 401. 응답에는 지점 id 와 결과 수만 싣는다.
 */
async function handleGet(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret)
    return jsonError(
      "INTERNAL_ERROR",
      "CRON_SECRET 이 설정되지 않았습니다.",
      503,
    );
  if (!cronSecretMatches(request, secret))
    return jsonError("UNAUTHORIZED", "cron 시크릿이 다릅니다.", 401);
  const result = await runTrendInsightCron();
  return jsonOk(insightCronResponseSchema, {
    data: {
      branches: result.branches.map(
        ({ branchId, subject, outcome, result: run }) => ({
          branchId,
          subject,
          outcome,
          ...(run
            ? {
                aiCalls: run.aiCalls,
                ruleFallbacks: run.ruleFallbacks,
                saved: run.saved,
                removed: run.removed,
                schoolRows: run.schoolRows,
              }
            : {}),
        }),
      ),
      errors: result.errors.length,
    },
  });
}

export const GET = withErrorLog(
  "/api/exam-analysis/trends/insights/cron",
  handleGet,
);
