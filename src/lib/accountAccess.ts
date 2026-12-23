import "server-only";
import { cache } from "react";
import { auth } from "@/lib/auth";
import { noteErrorLog } from "@/lib/errorLog/scope";
import type { AccountAccess } from "@/contracts/accountAccess.contract";

export const getAccountAccess = cache(
  async (): Promise<AccountAccess | null> => {
    const session = await auth();
    if (!session?.user?.id) return null;
    // 이 요청이 거절·실패하면 오류 기록에 누구였는지 남긴다 — 요청 밖이면 아무 일도 안 한다
    noteErrorLog({ userId: session.user.id });
    return {
      id: session.user.id,
      name: session.user.name ?? "",
      email: session.user.email ?? "",
      role: session.user.role,
      isAdmin: session.user.isAdmin === true,
      isSuperAdmin: session.user.isSuperAdmin === true,
      branchId: session.user.branchId ?? null,
      branchRole: session.user.branchRole ?? null,
      approvalStatus: session.user.approvalStatus ?? "pending",
      menus: session.user.menus ?? [],
    };
  },
);

export function sameOriginMutation(request: Request): boolean {
  const origin = request.headers.get("origin");
  const configured = process.env.AUTH_URL || process.env.NEXTAUTH_URL;
  const url = new URL(request.url);
  const expected = configured ? new URL(configured).origin : url.origin;
  // 개발 서버를 0.0.0.0 에 띄우면(폰 · 다른 PC 로 열기) request.url 이 0.0.0.0 이라 localhost · IP 로 들어온 쓰기가
  // 다 막힌다 — 개발에서만, AUTH_URL 을 비웠을 때 Host 머리의 출처도 같은 출처로 본다(운영은 그대로)
  const host = request.headers.get("host");
  const devOrigin =
    process.env.NODE_ENV !== "production" && !configured && host
      ? `${url.protocol}//${host}`
      : null;
  return (
    (origin === expected || (devOrigin !== null && origin === devOrigin)) &&
    request.headers.get("sec-fetch-site") !== "cross-site"
  );
}

export async function authorizeAccount(
  request?: Request,
  adminOnly = false,
  superAdminOnly = false,
) {
  const account = await getAccountAccess();
  const fail = (status: number, message: string) => ({
    account: null,
    response: Response.json(
      {
        error: { code: status === 401 ? "UNAUTHORIZED" : "FORBIDDEN", message },
      },
      { status, headers: { "Cache-Control": "no-store" } },
    ),
  });
  if (!account) return fail(401, "로그인이 필요합니다.");
  if (account.approvalStatus !== "approved")
    return fail(403, "관리자의 가입 승인이 필요합니다.");
  if (adminOnly && !account.isAdmin)
    return fail(403, "관리자만 사용할 수 있습니다.");
  if (superAdminOnly && !account.isSuperAdmin)
    return fail(403, "최고관리자만 사용할 수 있습니다.");
  if (
    request &&
    !["GET", "HEAD", "OPTIONS"].includes(request.method) &&
    !sameOriginMutation(request)
  )
    return fail(403, "같은 사이트에서 요청해 주세요.");
  return { account, response: null };
}
