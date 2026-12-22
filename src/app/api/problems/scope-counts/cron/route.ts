import { bankScopeRefreshResponseSchema } from "@/contracts/bankScopeCounts.contract";
import { jsonError, jsonOk } from "@/lib/apiResponse";
import { refreshBankScopeCounts } from "@/lib/bankScopeCounts";
import { cronSecretMatches } from "@/lib/cronSecret";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

export const runtime = "nodejs";
/** 처음 세기 · 셈의 정의가 바뀐 뒤는 범위 전체를 다시 센다 — 거래는 280초까지 */
export const maxDuration = 300;

/**
 * GET /api/problems/scope-counts/cron — Vercel cron 전용(vercel.json: 5분마다).
 * 시험지 만들기 «출제 범위 불러오기»의 미리 센 단원별 수를 새로 고친다 — 표지가 남은 단원만(판이 다르거나
 * 처음이면 전부). 읽는 쪽은 표지가 남은 단원을 그 자리에서 다시 세므로 이 cron 은 «빠르게 하기»이지
 * «맞게 하기»가 아니다(계획 문서 docs/planning/tracks/reports/bank-scope-counts-precompute-20261222.md §4).
 *
 * 문지기는 `logs/purge/cron` 과 같다: **CRON_SECRET** 을 `Authorization: Bearer` 로.
 * 시크릿이 env 에 없으면 503(잠긴 채로 배포됨), 틀리면 401.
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
  const data = await refreshBankScopeCounts(undefined, { timeoutMs: 280_000 });
  return jsonOk(bankScopeRefreshResponseSchema, { data });
}

export const GET = withErrorLog("/api/problems/scope-counts/cron", handleGet);
