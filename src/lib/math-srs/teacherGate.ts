import "server-only";
import { authorizeAccount } from "@/lib/accountAccess";
import {
  accountRouteAllowed,
  srsTeacherManagementRoute,
} from "@/lib/accountRouteAccess";
import { jsonError } from "@/lib/apiResponse";
import { noStore } from "@/lib/learn/accountRoutes";
import { routeAccessFor } from "@/lib/routeAccess";

/**
 * «오늘의 기억» · 자동 복습 교사 끝점의 문지기 — 탐험 교사 보기(`math-explorers/teacherRoutes.ts`)도 이것을 지난다.
 * 학생 복습 기록을 읽지 않는다. 기록을 읽는 모듈(`courseTeacherRoutes.ts`)에서 떼어 둔 까닭은
 * 문지기만 빌려 쓰는 곳(지식 지도 `math-ontology/**`)이 기록 모듈을 import 하지 않게 하려는 것이다
 * (`mathSrsRecordIsolation.test.ts` 의 허용 목록은 기록을 실제로 읽는 곳만 센다).
 */
export async function teacherGate(request: Request) {
  const access = await authorizeAccount(request);
  if (access.response) return access;
  const path = new URL(request.url).pathname;
  // The admin console can manage only these established SRS endpoints without a workspace menu.
  const adminTeacherRoute =
    access.account.isSuperAdmin &&
    srsTeacherManagementRoute(request.method, path);
  if (
    !accountRouteAllowed(access.account, request.method, path) ||
    (!access.account.isAdmin &&
      !access.account.isSuperAdmin &&
      routeAccessFor(access.account.role, request.method, path) === "deny") ||
    (!adminTeacherRoute && !access.account.menus.includes("srs"))
  )
    return {
      account: null,
      response: noStore(
        jsonError("FORBIDDEN", "자동 복습 관리 권한이 필요합니다.", 403),
      ),
    };
  return access;
}
