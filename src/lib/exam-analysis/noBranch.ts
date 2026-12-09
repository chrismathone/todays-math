/**
 * 기출분석 «지점 없음» — 지점이 없는 최고관리자가 올린 시험지의 자리(원장님 2026-12-08
 * «슈퍼 관리자 지점없이 가능하게 세팅» · «슈퍼 관리자 전용으로 전부 보이게»). 브라우저 · 서버 공용 순수 함수.
 *
 * - DB: 시험지 · 학교 경향 줄 · 피드백의 `branch_id` 가 빈다(NULL — 마이그레이션 `20261208170000_mathlab_exam_no_branch`).
 * - 누가 보나: 최고관리자만. 지점 사람의 범위 `{ branchId }` 는 NULL 을 고르지 않는다(`examPaperScopeOf`).
 * - 글자로 «지점 하나»를 적는 곳(학교 경향 줄 id · 저장소 폴더 · 최고관리자의 지점 고르기 · 관리 콘솔 거르기)에서는
 *   지점 id 자리에 `none` 을 쓴다 — 지점 id 는 uuid 라 겹치지 않는다. 글자 ↔ 칸 바꾸기는 아래 둘로만 한다.
 */
export const EXAM_NO_BRANCH_KEY = "none";
/** 고르기 · 목록의 지점 이름 자리 */
export const EXAM_NO_BRANCH_LABEL = "지점 없음";

/** 지점 칸(NULL 이면 «지점 없음») → 글자 열쇠 */
export function examBranchKeyOf(branchId: string | null): string {
  return branchId ?? EXAM_NO_BRANCH_KEY;
}

/** 글자 열쇠 → 지점 칸(`none` 이면 NULL) */
export function examBranchIdOfKey(key: string): string | null {
  return key === EXAM_NO_BRANCH_KEY ? null : key;
}
