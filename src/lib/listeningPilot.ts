import "server-only";
import type { WorkspaceMenu } from "@/contracts/accountAccess.contract";
import { workspaceMenusFromDisabled } from "@/contracts/accountAccess.contract";

type ListeningAccount = { id: string; isSuperAdmin?: boolean };

/** English listening is an ordinary workspace menu: administrators switch it per account and per
 * branch in the admin console, and those stored menus are the only grant. There is no enrolment
 * list — `ENGLISH_LISTENING_TEACHER_IDS` is not read. What stays here is the service-wide switch.
 * Kept outside the English runtime so authentication never imports teacher content. */
export function listeningServiceEnabled(): boolean {
  return process.env.ENGLISH_LISTENING_ENABLED !== "false";
}

/** 듣기평가 연습(D-166)만 여닫는 서버 환경 변수 — 표 적용 전에 코드가 먼저 나가도 아무것도 안 보이게(통합 · 리드 2026-12-11) */
export const LISTENING_PRACTICE_ENV = "ENGLISH_LISTENING_PRACTICE";

/**
 * 듣기평가 연습 스위치 — **이 함수 하나만** 읽는다. 값이 없으면 꺼짐, 글자 그대로 `on` 이면 켜짐, 그 밖(오타 · 대문자 · 공백 ·
 * `true`)은 꺼짐(켜려다 낸 오타가 표 없는 연습을 열지 않는다). 꺼져 있으면 교사 탭 · 학생 입구 카드가 안 보이고, 연습 API 전부
 * (연습 · 신호 · 한마디 · 매체 · 미리 듣기)가 로그인 · DB 전에 404(`practiceOffResponse` — error_log 에 안 남는다)다.
 * 서비스 전체 스위치 `ENGLISH_LISTENING_ENABLED=false`(`listeningServiceEnabled`)는 이것과 따로 위에서 다 막는다.
 * 개발 화면(`/dev/listening-practice` · `-teacher`)은 이 스위치를 읽지 않는다.
 */
export function listeningPracticeEnabled(
  env: Readonly<Record<string, string | undefined>> = process.env,
): boolean {
  return env[LISTENING_PRACTICE_ENV] === "on";
}

const practiceOff = new WeakSet<Response>();

/** 스위치가 꺼졌을 때의 연습 API 응답 — 404 · 기존 «없음» 꼴. 라우트 틀이 이 응답만은 error_log 에 남기지 않는다 */
export function practiceOffResponse(): Response {
  const response = Response.json(
    {
      error: {
        code: "NOT_FOUND",
        message: "듣기평가 연습을 찾을 수 없습니다.",
      },
    },
    { status: 404, headers: { "Cache-Control": "private, no-store" } },
  );
  practiceOff.add(response);
  return response;
}

/** `withErrorLog(…, { unlogged: isPracticeOffResponse })` — 스위치가 꺼져 낸 404 만 참 */
export function isPracticeOffResponse(response: Response): boolean {
  return practiceOff.has(response);
}

/** The account no longer decides anything; the parameter stays for the existing callers. */
export function filterListeningPilotMenus(
  _account: ListeningAccount,
  menus: readonly WorkspaceMenu[],
  disabledMenus: readonly string[],
): WorkspaceMenu[] {
  const allowed =
    listeningServiceEnabled() &&
    workspaceMenusFromDisabled(disabledMenus).includes("english-listening");
  return menus.filter((menu) => menu !== "english-listening" || allowed);
}

export function canAccessListeningPilot(
  account: ListeningAccount & { approvalStatus: string },
  disabledMenus: readonly string[],
): boolean {
  return (
    account.approvalStatus === "approved" &&
    filterListeningPilotMenus(account, ["english-listening"], disabledMenus)
      .length > 0
  );
}
