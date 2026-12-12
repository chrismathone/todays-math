import { EXAM_STUDY_LIMITS } from "@/contracts/examStudy.contract";
import {
  reasoningAdoptionRequestSchema,
  type ReasoningAdoptionResponse,
} from "@/contracts/reasoningAdoption.contract";
import { authorizeAccount } from "@/lib/accountAccess";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import {
  loadReasoningChecks,
  type PreparedReasoningItem,
} from "@/lib/examStudy/adoptReasoningCore";
import {
  ReasoningAdoptionConflict,
  storeReasoningAdoption,
} from "@/lib/examStudy/adoptReasoningStore";
import { generate } from "@/lib/examStudyRoutes";
import { routeAccessFor } from "@/lib/routeAccess";
import { readStrictJson } from "@/lib/textbook/strictJson";

export const runtime = "nodejs";
export const maxDuration = 60;

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
function error(status: number, code: string, message: string) {
  return Response.json({ error: { code, message } }, { status, headers });
}

async function handlePost(request: Request) {
  const access = await authorizeAccount(request).catch(() => null);
  if (!access)
    return error(
      503,
      "UNAVAILABLE",
      "교사 계정을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    );
  if (access.response) return access.response;
  const account = access.account!;
  const { pathname, search } = new URL(request.url);
  if (
    request.method !== "POST" ||
    pathname !== "/api/problems/reasoning/adopt" ||
    account.role !== "director" ||
    routeAccessFor(account.role, request.method, pathname) !== "allow" ||
    !accountRouteAllowed(account, request.method, pathname)
  )
    return error(403, "FORBIDDEN", "문제은행에 보관할 권한이 없습니다.");

  const mediaType = request.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (mediaType !== "application/json" || search)
    return error(400, "VALIDATION_ERROR", "보관 요청의 형식을 확인해 주세요.");
  const body = await readStrictJson(request, {
    maxBytes: EXAM_STUDY_LIMITS.maxRequestBytes,
    maxDepth: 8,
    maxTokens: 1_000,
    maxStringLength: 512,
  }).catch(() => null);
  const parsed = reasoningAdoptionRequestSchema.safeParse(body);
  const invalid = () =>
    error(
      400,
      "VALIDATION_ERROR",
      "학년과 선택한 서술형 문항을 확인해 주세요.",
    );
  if (!parsed.success) return invalid();
  const { isReasoningRecipe, prepareReasoningAdoption } =
    await loadReasoningChecks();
  if (!isReasoningRecipe(parsed.data.recipe)) return invalid();

  let selected: PreparedReasoningItem[];
  try {
    const current = await generate(request, parsed.data.recipe);
    selected = prepareReasoningAdoption(parsed.data, current);
  } catch {
    return error(
      409,
      "CONFLICT",
      "문항과 그림, 풀이 또는 교재 단원을 확인할 수 없습니다. 다시 만든 뒤 보관해 주세요.",
    );
  }

  try {
    const data = await storeReasoningAdoption(account.id, selected);
    return Response.json({ data } satisfies ReasoningAdoptionResponse, {
      headers,
    });
  } catch (cause) {
    if (cause instanceof ReasoningAdoptionConflict)
      return error(409, "CONFLICT", cause.message);
    return error(
      503,
      "UNAVAILABLE",
      "문항을 보관하지 못했습니다. 잠시 후 다시 시도해 주세요.",
    );
  }
}

export const POST = withErrorLog("/api/problems/reasoning/adopt", handlePost);
