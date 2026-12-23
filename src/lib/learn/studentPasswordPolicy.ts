// 관문(proxy)도 읽는 값이라 import 가 없는 작은 파일에 둔다.
/**
 * 학생이 스스로 비밀번호를 바꾸는 길 — 🔴 **닫혀 있다**(원장님 2026-12-22 «그냥 학생 비밀번호 못바꾸도록해 기존 비밀번호 유지»).
 * 첫 로그인 강제 변경도 없다 — 학생은 받은 비밀번호(또는 전에 바꿔 둔 번호) 그대로 들어간다.
 * DB 의 `mustChangePassword` 는 그대로 두되 🔴 **날것으로 판정에 쓰지 않는다** — 아래 `studentMustChangePassword` 를 지난다.
 * (세션만 풀었더니 DB 를 직접 읽는 영어 듣기가 «듣기 자료를 찾을 수 없습니다»로 막았다 — 2026-12-22 실측.)
 * 다시 열려면 이 값 하나를 `true` 로 — 화면 · API · 관문 줄이 같이 열린다.
 */
export const STUDENT_SELF_PASSWORD_CHANGE: boolean = false;

/** DB 의 첫 로그인 표시 → 지금 정말 바꾸기 화면에 가둘 것인가. 바꾸기가 닫혀 있으면 늘 아니다. */
export function studentMustChangePassword(stored: boolean): boolean {
  return STUDENT_SELF_PASSWORD_CHANGE && stored;
}
