import {
  choiceStockAdoptionRequestSchema,
  choiceStockAdoptionResponseSchema,
} from "@/contracts/choiceStockAdoption.contract";
import { EXAM_STUDY_LIMITS } from "@/contracts/examStudy.contract";
import { authorizeAccount } from "@/lib/accountAccess";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { PendingAdoptionConflict } from "@/lib/examStudy/storePendingAdoption";
import { routeAccessFor } from "@/lib/routeAccess";
import { readStrictJson } from "@/lib/textbook/strictJson";

export const runtime = "nodejs";
export const maxDuration = 60;

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const reject = (status: number, code: string, message: string) =>
  Response.json({ error: { code, message } }, { status, headers });

async function handlePost(request: Request) {
  const access = await authorizeAccount(request).catch(() => null);
  if (!access)
    return reject(503, "UNAVAILABLE", "교사 계정을 확인하지 못했습니다.");
  if (access.response) return access.response;
  const account = access.account!;
  const { pathname, search } = new URL(request.url);
  if (
    request.method !== "POST" ||
    pathname !== "/api/problems/choice-stock/adopt" ||
    account.role !== "director" ||
    routeAccessFor(account.role, "POST", pathname) !== "allow" ||
    !accountRouteAllowed(account, "POST", pathname) ||
    !accountRouteAllowed(account, "GET", "/review")
  )
    return reject(
      403,
      "FORBIDDEN",
      "객관식 문항을 검수 대기로 보관할 권한이 없습니다.",
    );
  const media = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (media !== "application/json" || search)
    return reject(400, "VALIDATION_ERROR", "보관 요청 형식을 확인해 주세요.");
  const input = choiceStockAdoptionRequestSchema.safeParse(
    await readStrictJson(request, {
      maxBytes: EXAM_STUDY_LIMITS.maxRequestBytes,
      maxDepth: 8,
      maxTokens: 1_000,
      maxStringLength: 512,
    }).catch(() => null),
  );
  if (!input.success)
    return reject(
      400,
      "VALIDATION_ERROR",
      "보관할 객관식 문항과 검산 값을 확인해 주세요.",
    );

  const adoption = await import("@/lib/examStudy/choiceStock/adopt").catch(
    () => null,
  );
  if (!adoption)
    return reject(503, "UNAVAILABLE", "서버의 검수 목록을 확인할 수 없습니다.");
  let entries: Awaited<ReturnType<typeof adoption.prepareChoiceStockAdoption>>;
  try {
    entries = await adoption.prepareChoiceStockAdoption(input.data);
  } catch {
    return reject(
      409,
      "CONFLICT",
      "현재 검수 목록과 문항 또는 검산 값이 일치하지 않습니다.",
    );
  }
  try {
    const data = await adoption.storeChoiceStockAdoption(account.id, entries);
    return Response.json(choiceStockAdoptionResponseSchema.parse({ data }), {
      headers,
    });
  } catch (cause) {
    if (cause instanceof PendingAdoptionConflict)
      return reject(409, "CONFLICT", cause.message);
    return reject(
      503,
      "UNAVAILABLE",
      "문항을 보관하지 못했습니다. 같은 요청으로 다시 확인해 주세요.",
    );
  }
}

export const POST = withErrorLog(
  "/api/problems/choice-stock/adopt",
  handlePost,
);
