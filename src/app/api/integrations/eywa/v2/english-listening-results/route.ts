import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { englishListeningDays } from "@/lib/eywa/managedEnglishListeningResults";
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

/** 영어 듣기 과제 결과의 날짜별 지문 — 에이와가 달라진 날만 `/english-listening-results/{date}` 로 다시 읽는다. */
async function get(request: Request) {
  if (!listeningServiceEnabled() || !listeningPracticeEnabled())
    return practiceOffResponse();
  try {
    const { binding } = await verifyReceiverRequest(request);
    const params = new URL(request.url).searchParams;
    if (params.get("bindingId") !== binding.id)
      throw new EywaAccessError("binding_mismatch");
    return Response.json(
      await englishListeningDays(
        binding.id,
        params.get("from"),
        params.get("to"),
      ),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return receiverFailure(error);
  }
}

export const GET = withErrorLog(
  "/api/integrations/eywa/v2/english-listening-results",
  get,
  { unlogged: isPracticeOffResponse },
);
