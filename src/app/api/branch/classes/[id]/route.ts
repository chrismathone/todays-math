import { z } from "zod";
import { authorizeAccount } from "@/lib/accountAccess";
import { withErrorLog } from "@/lib/errorLog/withErrorLog";
import { assignBranchClass } from "@/lib/class/branchRoster";

type Context = { params: Promise<{ id: string }> };
const schema = z.strictObject({ teacherId: z.uuid() });

async function handlePatch(request: Request, context: Context) {
  const access = await authorizeAccount(request, true);
  if (access.response) return access.response;
  const branchId = access.account?.branchId;
  if (
    !branchId ||
    !["owner", "manager"].includes(access.account?.branchRole ?? "")
  )
    return Response.json(
      {
        error: {
          code: "FORBIDDEN",
          message: "지점 관리자만 반을 배정할 수 있습니다.",
        },
      },
      { status: 403 },
    );
  const { id } = await context.params;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!z.uuid().safeParse(id).success || !parsed.success)
    return Response.json(
      {
        error: {
          code: "VALIDATION_ERROR",
          message: "반과 강사를 확인해 주세요.",
        },
      },
      { status: 400 },
    );
  const assigned = await assignBranchClass(
    {
      id: access.account!.id,
      branchId,
      branchRole: access.account!.branchRole!,
    },
    id,
    parsed.data.teacherId,
  );
  if (!assigned)
    return Response.json(
      {
        error: {
          code: "NOT_FOUND",
          message: "같은 지점의 반과 강사를 선택해 주세요.",
        },
      },
      { status: 404 },
    );
  return Response.json(
    { data: assigned },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export const PATCH = withErrorLog("/api/branch/classes/[id]", handlePatch);
