/**
 * «개발 화면 바로가기» 단추를 볼 수 있는 계정 — **승인된 최고관리자**.
 *
 * 원장님 2026-12-11 «st2000423@gmail.com 으로 오늘 수학에 접속하면». 그 계정이 서비스의 하나뿐인 최고관리자라
 * (`prisma/migrations/20260923170000_super_admin_role` · 2026-12-11 공유 DB 에서 다시 셈) 이메일을 코드에 적지 않고
 * `isSuperAdmin` 으로 가른다.
 *
 * 관문(`accountRouteAccess.ts`)이 로그인한 계정에게 `/dev` 를 여는 조건과 **같은 사람**이다 — 단추가 보이는데
 * 눌러서 못 들어가는 일이 없다(`devLauncherAccess.test.ts` 가 둘을 맞댄다).
 */
export function canUseDevLauncher(
  account:
    | {
        role?: string | null;
        isSuperAdmin?: boolean | null;
        approvalStatus?: string | null;
      }
    | null
    | undefined,
): boolean {
  return (
    account?.isSuperAdmin === true &&
    account.approvalStatus === "approved" &&
    account.role !== "reviewer"
  );
}
