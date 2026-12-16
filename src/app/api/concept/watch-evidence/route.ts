import {
  teacherWatchEvidenceQuerySchema,
  teacherWatchEvidenceResponseSchema,
} from "@/contracts/teacherWatchEvidence.contract";
import { authorizeAccount } from "@/lib/accountAccess";
import { accountRouteAllowed } from "@/lib/accountRouteAccess";
import { jsonError, jsonOk, validationError } from "@/lib/apiResponse";
import { loadTeacherWatchEvidence } from "@/lib/concept/teacherWatchEvidence";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { requireOwnedClass } from "@/lib/ownership";
import { routeAccessFor } from "@/lib/routeAccess";

const path = "/api/concept/watch-evidence";

async function read(request: Request) {
  const access = await authorizeAccount(request);
  if (access.response) return access.response;
  if (
    !accountRouteAllowed(access.account, "GET", path) ||
    routeAccessFor(access.account.role, "GET", path) === "deny"
  )
    return jsonError("FORBIDDEN", "오늘 개념 열람 권한이 필요합니다.", 403);

  const parsed = teacherWatchEvidenceQuerySchema.safeParse({
    classId: new URL(request.url).searchParams.get("classId"),
  });
  if (!parsed.success) return validationError(parsed.error);

  const owned = await requireOwnedClass(parsed.data.classId, access.account);
  if (!owned.ok) return owned.response;
  const data = await loadTeacherWatchEvidence(owned.data, new Date());
  return jsonOk(teacherWatchEvidenceResponseSchema, { data });
}

async function handleGet(request: Request) {
  const response = await read(request);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}

export const GET = withErrorLog("/api/concept/watch-evidence", handleGet);
