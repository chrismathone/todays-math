/** 서명한 목록 파일 예외 경로 · 묶음 확인과 확정은 모두 같은 출처의 관리자만. */
import {
  batchRequestSchema,
  batchResponseSchema,
} from "@/contracts/conceptProduction.contract";
import { authorizeAccount } from "@/lib/accountAccess";
import { jsonError, jsonOk } from "@/lib/apiResponse";
import {
  acceptProduction,
  invalidProductionBody,
  readProductionBody,
} from "@/lib/concept/productionRoute";
import { handleBatch } from "@/lib/concept/productionService";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
async function handlePost(request: Request) {
  const access = await authorizeAccount(request, true);
  if (access.response) return access.response;
  const body = await readProductionBody(request);
  if (body.response) return body.response;
  const input = batchRequestSchema.safeParse(body.data);
  if (!input.success) return invalidProductionBody();
  if (input.data.action === "import")
    return acceptProduction(input.data.document);
  const result = await handleBatch(input.data, access.account.id, new Date());
  if (!result.ok) return jsonError(result.code, result.message, result.status);
  const res = jsonOk(batchResponseSchema, { data: result.data });
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}
export const POST = withErrorLog("/api/concept/batch", handlePost);
