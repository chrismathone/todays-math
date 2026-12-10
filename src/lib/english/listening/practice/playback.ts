/**
 * 듣기평가 연습 — 다시 듣기 넘어가기의 시험 종류별 기본값(원장님 2026-12-11 · D-166).
 *
 * «다시 듣기 넘어가기»는 세트(문항)에 박지 않고 **시험(지금은 숙제)을 만들 때 고르는 옵션**이다 — 나중에 듣기도 문제은행처럼
 * 문항을 골라 시험을 만들 때 같은 옵션이 붙는다. 안 고르면 이 표의 그 종류 기본값을 숙제 설정에 **적어 둔다**(만든 때의 뜻이
 * 남게). 혼자 연습은 이 표의 기본값. 판은 시작할 때 그 값을 상태에 적어 판 동안 바뀌지 않는다.
 *  - `manual` = 한 문장이 끝나면 멈추고 [다시 재생](Space) · [다음]
 *  - `auto` = 한 문장이 끝나면 0.8초 쉬고 다음 문장, 끝까지(멈춤 · 이전 · 다시 재생 단추는 그대로)
 */
import type { PracticeRelistenAdvance } from "@/contracts/listeningPracticeHttp.contract";

/**
 * 시험 종류 → 기본값 — 지금 연습 세트는 모두 전국 영어듣기능력평가(D-166 범위)다. 모의고사 · 수능 듣기 같은 종류는 아직
 * 세트가 없다 — 생기면 종류 이름(`englishListeningSource.contract.ts` 의 `kind` 와 같은 낱말)으로 여기에 한 줄을 더한다.
 */
export const RELISTEN_ADVANCE_DEFAULTS = {
  national_listening: "manual",
} as const satisfies Record<string, PracticeRelistenAdvance>;
export type PracticeExamSeries = keyof typeof RELISTEN_ADVANCE_DEFAULTS;

/** 지금 연습 세트 · 숙제의 종류 — 전부 전국 영어듣기능력평가 */
export const PRACTICE_EXAM_SERIES: PracticeExamSeries = "national_listening";

export function defaultRelistenAdvance(
  series: PracticeExamSeries = PRACTICE_EXAM_SERIES,
): PracticeRelistenAdvance {
  return RELISTEN_ADVANCE_DEFAULTS[series];
}
