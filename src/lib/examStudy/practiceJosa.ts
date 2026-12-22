import { fixJosaFaults } from "@/lib/elementary/rules";
import { fixWordJosa } from "@/lib/problem/wordJosa";
import { reasoningJosa } from "./families/reasoning/reasoningJosa";

/**
 * 연습 화면으로 나가는 발문 · 풀이의 조사를 바로잡는다.
 * 검산기가 원문의 글자를 읽는 유형이 있어 **검산을 마친 뒤** 부른다. 유형의 `generate` 는 건드리지 않는다 —
 * 검토해 실은 객관식 재고(`choiceStock`)가 그 글자 그대로를 되살려 견준다.
 *
 * 추론 서술형에는 부르지 않는다 — 은행에 등록할 때 화면의 문항을 그대로 다시 검산하고 지문을 견주므로
 * (`adoptReasoningCore`), 자기 교정 단계(`reasoning/proofread.ts`)에서 같은 규칙으로 먼저 고친다.
 */
export function practiceJosa(text: string): string {
  return fixWordJosa(fixJosaFaults(reasoningJosa(text)));
}
