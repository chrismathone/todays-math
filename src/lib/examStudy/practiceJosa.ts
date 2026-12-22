import { fixJosaFaults } from "@/lib/elementary/rules";
import { reasoningJosa } from "./families/reasoning/reasoningJosa";

// 갈래 낱말 뒤에 조사를 하나로 박아 쓴 문형(«차 · 합»는). 바른 글에는 없는 꼴만 적는다.
const WORDS: Record<string, string> = {
  합는: "합은",
  최솟값는: "최솟값은",
  최댓값는: "최댓값은",
  길이은: "길이는",
};
const WORD = new RegExp(`(${Object.keys(WORDS).join("|")})(?![가-힣])`, "g");

/**
 * 연습 화면으로 나가는 발문 · 풀이의 조사를 바로잡는다.
 * 검산기가 원문의 글자를 읽는 유형이 있어 **검산을 마친 뒤** 부른다. 유형의 `generate` 는 건드리지 않는다 —
 * 검토해 실은 객관식 재고(`choiceStock`)가 그 글자 그대로를 되살려 견준다.
 */
export function practiceJosa(text: string): string {
  return fixJosaFaults(reasoningJosa(text)).replace(WORD, (w) => WORDS[w]!);
}
