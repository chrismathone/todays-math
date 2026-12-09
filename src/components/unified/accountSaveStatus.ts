/**
 * 계정 자동 저장의 상태 줄 — 수학 ④ 와 오늘 영어 «문제 추출» ④ 가 같은 글자를 쓴다
 * (2026-12-08 원장님 «좌우 동일한 구성. 색상만 영/수 구분되게»). 한 곳에서 정해 두 과목이 갈라지지 않게 한다.
 *
 * `savedOnce` — 이 작업을 계정에 한 번이라도 저장했나. 아직이면(빈 새 시험지) «작업 준비 완료».
 */
export function accountSaveStatusText(
  status: "saved" | "saving" | "error" | (string & {}),
  savedOnce: boolean,
): string {
  if (status === "saved") return savedOnce ? "계정에 저장됨" : "작업 준비 완료";
  if (status === "error") return "계정 저장 실패 · 다시 저장해 주세요";
  return "계정에 저장 중…";
}
