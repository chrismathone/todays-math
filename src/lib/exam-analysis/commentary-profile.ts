/**
 * 총평(V3 총평지)의 과목 판 — 수학 총평 길(메타 → V3 · 저장 · 총평지)을 다른 과목이 그대로 쓰게 하는 자리.
 *
 * 🔴 이 파일은 «받는 자리»만 둔다. 과목의 값(근거 · 규칙 · 거르기)은 그 과목 쪽 파일이 만들어 라우트가 넘긴다
 * (영어는 `english/commentary/v3.ts`). 수학 총평은 판을 받지 않는다 — 받지 않으면 수학 총평은 글자 하나 바뀌지 않는다.
 *
 * AI 호출 수는 판이 바꾸지 않는다: 메타 한 번(미리 만든 메타가 없을 때) + V3 한 번 — 수학과 같다.
 */
export interface CommentarySubjectProfile {
  /** 과목 키('ENGLISH') — 시험지의 과목과 같아야 쓰인다 */
  subject: string;
  /** 메타 · V3 두 사용자 지시문 끝에 붙는 과목 근거와 규칙 */
  promptBlock: string;
  /** V3 시스템 지시문 끝에 붙는 과목 규칙 — 앞의 수학 기준(능력 이름 · 킬러 · 비교)보다 우선한다고 적는다 */
  systemBlock: string;
  /** V3 시스템 지시문의 «영문 enum 금지» 줄을 바꿀 문장 */
  enumRule: string;
  /**
   * 만든 총평(메타 + V3 합본)을 과목 규칙으로 거른다 — 규칙에 걸린 문장을 빼고, 과목이 만들지 않는 칸을 지운다.
   * AI 를 다시 부르지 않는다(호출 수를 수학과 같게 둔다).
   */
  finalize(result: Record<string, unknown>): Record<string, unknown>;
}

/** 에이전트 입력에서 판을 읽는다 — `AgentInput` 은 인덱스 시그니처라 오케스트레이터가 얹어 보낸다 */
export function readCommentaryProfile(input: {
  [key: string]: unknown;
}): CommentarySubjectProfile | null {
  const p = input.commentaryProfile as CommentarySubjectProfile | undefined;
  return p && typeof p === "object" && typeof p.finalize === "function"
    ? p
    : null;
}
