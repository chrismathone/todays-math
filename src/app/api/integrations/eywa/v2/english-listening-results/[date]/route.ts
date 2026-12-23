import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { englishListeningDay } from "@/lib/eywa/managedEnglishListeningResults";
import { EywaAccessError } from "@/lib/eywa/managedPolicy";
import {
  receiverFailure,
  verifyReceiverRequest,
} from "@/lib/eywa/managedTransport";
import {
  isPracticeOffResponse,
  listeningPracticeEnabled,
  listeningServiceEnabled,
  practiceOffResponse,
} from "@/lib/listeningPilot";

/** 그날 몫을 다 끝낸 영어 듣기 과제의 결과 전부 — 에이와가 그날 행을 통째로 갈아끼운다. */
async function get(
  request: Request,
  context: { params: Promise<{ date: string }> },
) {
  if (!listeningServiceEnabled() || !listeningPracticeEnabled())
    return practiceOffResponse();
  try {
    const { binding } = await verifyReceiverRequest(request);
    if (new URL(request.url).searchParams.get("bindingId") !== binding.id)
      throw new EywaAccessError("binding_mismatch");
    return Response.json(
      await englishListeningDay(binding.id, (await context.params).date),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return receiverFailure(error);
  }
}

export const GET = withErrorLog(
  "/api/integrations/eywa/v2/english-listening-results/[date]",
  get,
  { unlogged: isPracticeOffResponse },
);
