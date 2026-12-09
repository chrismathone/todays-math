/**
 * 수 · 식 뒤의 조사 — 소리 나는 대로(3 «삼» → 을, 2 «이» → 를, 2x «이엑스» → 를).
 * 마지막 글자가 x 면 «엑스»(받침 없음). 분수 «b분의 a» 는 a 의 소리를 따른다.
 */

type Final = "none" | "rieul" | "other";

const DIGIT_FINAL: Record<string, Final> = {
  "0": "other", // 영
  "1": "rieul", // 일
  "2": "none", // 이
  "3": "other", // 삼
  "4": "none", // 사
  "5": "none", // 오
  "6": "other", // 육
  "7": "rieul", // 칠
  "8": "rieul", // 팔
  "9": "none", // 구
};

function finalOf(word: string): Final {
  const w = word.trim();
  const last = w.at(-1) ?? "";
  if (last === "x") return "none";
  if (/[0-9]/.test(last)) {
    const m = /([1-9])(0*)$/.exec(w);
    if (m && m[2]!.length > 0) {
      // 십(ㅂ) · 백(ㄱ) · 천(ㄴ) · 만(ㄴ) — 모두 «을/으로»
      return "other";
    }
    return DIGIT_FINAL[last] ?? "other";
  }
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return "none";
  const jong = code % 28;
  if (jong === 0) return "none";
  return jong === 8 ? "rieul" : "other";
}

export function objectParticle(word: string): "을" | "를" {
  return finalOf(word) === "none" ? "를" : "을";
}

export function topicParticle(word: string): "은" | "는" {
  return finalOf(word) === "none" ? "는" : "은";
}

export function withParticle(word: string): "과" | "와" {
  return finalOf(word) === "none" ? "와" : "과";
}

export function toParticle(word: string): "으로" | "로" {
  return finalOf(word) === "other" ? "으로" : "로";
}

export function subjectParticle(word: string): "이" | "가" {
  return finalOf(word) === "none" ? "가" : "이";
}

/** «48이라는 조건» · «12라는 조건» */
export function quoteParticle(word: string): "이라는" | "라는" {
  return finalOf(word) === "none" ? "라는" : "이라는";
}
