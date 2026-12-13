import { jsonError } from "@/lib/apiResponse";
import { cronSecretMatches } from "@/lib/cronSecret";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { purgeWatchEvidence } from "@/lib/learn/watchEvidenceStore";

async function handleGet(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret)
    return jsonError(
      "INTERNAL_ERROR",
      "정리 작업 시크릿이 설정되지 않았습니다.",
      503,
    );
  if (!cronSecretMatches(request, secret))
    return jsonError("UNAUTHORIZED", "정리 작업 권한이 없습니다.", 401);
  return Response.json({ data: await purgeWatchEvidence(new Date()) });
}

export const GET = withErrorLog("/api/lecture-watch/purge/cron", handleGet);
