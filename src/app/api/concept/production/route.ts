/** GET은 관리자 전용이다. POST는 제작 도구의 서명을 확인하고 수신 건수만 돌려준다. */
import { productionResponseSchema } from "@/contracts/conceptProduction.contract";
import { authorizeAccount } from "@/lib/accountAccess";
import { jsonOk } from "@/lib/apiResponse";
import {
  acceptProduction,
  invalidProductionBody,
  readProductionBody,
} from "@/lib/concept/productionRoute";
import { readProductionView } from "@/lib/concept/productionService";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

async function handleGet(request: Request) {
  const access = await authorizeAccount(request, true);
  if (access.response) return access.response;
  const res = jsonOk(productionResponseSchema, {
    data: await readProductionView(),
  });
  res.headers.set("Cache-Control", "private, no-store");
  return res;
}

async function handlePost(request: Request) {
  const body = await readProductionBody(request);
  if (body.response) return body.response;
  if (!body.data) return invalidProductionBody();
  return acceptProduction(body.data);
}
export const GET = withErrorLog("/api/concept/production", handleGet);
export const POST = withErrorLog("/api/concept/production", handlePost);
