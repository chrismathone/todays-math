import { authorizeAccount } from "@/lib/accountAccess";
import {
  readBranchTextbookCover,
  saveBranchTextbookCover,
} from "@/lib/branchTextbookCover";
import { branchTextbookCoverUpdateSchema } from "@/contracts/textbookAcademy.contract";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";

/**
 * 지점관리 → 교재 표지(2026-12-21 · Wire B · Hi-fi H3). 지점 원장(branchRole owner)만 읽고 쓴다 —
 * 사용 메뉴(`/api/branch/menus`)와 같은 판정. 저장한 이름은 이 뒤에 만드는 교재부터 찍힌다.
 */
const NO_STORE = { "Cache-Control": "no-store" };
const failure = (code: string, message: string, status: number) =>
  Response.json({ error: { code, message } }, { status, headers: NO_STORE });

async function ownerBranch(request: Request) {
  const access = await authorizeAccount(request);
  if (access.response) return { response: access.response };
  const account = access.account!;
  if (!account.branchId || account.branchRole !== "owner")
    return {
      response: failure("FORBIDDEN", "지점 원장만 사용할 수 있습니다.", 403),
    };
  return { account, branchId: account.branchId };
}

async function handleGet(request: Request) {
  const owner = await ownerBranch(request);
  if (owner.response) return owner.response;
  const data = await readBranchTextbookCover(owner.branchId);
  if (!data) return failure("NOT_FOUND", "지점을 찾지 못했습니다.", 404);
  return Response.json({ data }, { headers: NO_STORE });
}

async function handlePatch(request: Request) {
  const owner = await ownerBranch(request);
  if (owner.response) return owner.response;
  const parsed = branchTextbookCoverUpdateSchema.safeParse(
    await request.json().catch(() => null),
  );
  if (!parsed.success)
    return failure(
      "VALIDATION_ERROR",
      parsed.error.issues.find((issue) => issue.code === "custom")?.message ??
        "교재 표지를 확인해 주세요.",
      400,
    );
  const result = await saveBranchTextbookCover(owner.branchId, parsed.data, {
    userId: owner.account.id,
    name: owner.account.name,
  });
  if (result.ok)
    return Response.json({ data: result.data }, { headers: NO_STORE });
  if (result.code === "CONFLICT")
    return failure(
      "CONFLICT",
      "다른 곳에서 교재 표지를 변경했습니다. 최신 설정을 불러와 다시 확인해 주세요.",
      409,
    );
  if (result.code === "GLYPH")
    return failure("VALIDATION_ERROR", result.message, 400);
  return failure("NOT_FOUND", "지점을 찾지 못했습니다.", 404);
}

export const GET = withErrorLog("/api/branch/textbook-cover", handleGet);
export const PATCH = withErrorLog("/api/branch/textbook-cover", handlePatch);
