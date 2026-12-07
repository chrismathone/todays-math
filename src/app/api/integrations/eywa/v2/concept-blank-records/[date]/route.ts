import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { conceptBlankRecordDay } from "@/lib/eywa/managedConceptBlankRecords";
import { EywaAccessError } from "@/lib/eywa/managedPolicy";
import {
  receiverFailure,
  verifyReceiverRequest,
} from "@/lib/eywa/managedTransport";

async function get(
  request: Request,
  context: { params: Promise<{ date: string }> },
) {
  try {
    const { binding } = await verifyReceiverRequest(request);
    if (new URL(request.url).searchParams.get("bindingId") !== binding.id)
      throw new EywaAccessError("binding_mismatch");
    return Response.json(
      await conceptBlankRecordDay(binding, (await context.params).date),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    return receiverFailure(error);
  }
}

export const GET = withErrorLog(
  "/api/integrations/eywa/v2/concept-blank-records/[date]",
  get,
);
