import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { englishReadingDays } from "@/lib/eywa/managedEnglishReadingResults";
import { EywaAccessError } from "@/lib/eywa/managedPolicy";
import {
  receiverFailure,
  verifyReceiverRequest,
} from "@/lib/eywa/managedTransport";
import {
  readingTaskEnabled,
  readingTaskOffResponse,
} from "@/lib/readingTaskSwitch";

/** 영어 지문 과제 결과의 날짜별 지문 — 에이와가 달라진 날만 `/english-results/{date}` 로 다시 읽는다. */
async function get(request: Request) {
  if (!readingTaskEnabled()) return readingTaskOffResponse();
  try {
    const { binding } = await verifyReceiverRequest(request);
    const params = new URL(request.url).searchParams;
    if (params.get("bindingId") !== binding.id)
      throw new EywaAccessError("binding_mismatch");
    return Response.json(
      await englishReadingDays(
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
  "/api/integrations/eywa/v2/english-results",
  get,
);
