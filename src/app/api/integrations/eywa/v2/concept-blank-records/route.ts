import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { conceptBlankRecordDays } from "@/lib/eywa/managedConceptBlankRecords";
import { EywaAccessError } from "@/lib/eywa/managedPolicy";
import {
  receiverFailure,
  verifyReceiverRequest,
} from "@/lib/eywa/managedTransport";

async function get(request: Request) {
  try {
    const { binding } = await verifyReceiverRequest(request);
    const params = new URL(request.url).searchParams;
    if (params.get("bindingId") !== binding.id)
      throw new EywaAccessError("binding_mismatch");
    return Response.json(
      await conceptBlankRecordDays(
        binding,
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
  "/api/integrations/eywa/v2/concept-blank-records",
  get,
);
