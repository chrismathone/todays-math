/**
 * 분모가 두 항인 분수 — `\dfrac{…}{\sqrt{p}-\sqrt{n}}` · `\dfrac{…}{\sqrt{m}+c}` · `\dfrac{…}{c-\sqrt{m}}`.
 * 이런 분모의 유리화는 곱셈 공식 (a+b)(a−b) 를 써서 «다항식의 곱셈»에서 배운다(fix-mid3b 1).
 * 그 앞 단원(«근호를 포함한 식의 계산»까지)의 문항 글에 나오면 안 된다.
 */
const TERM = String.raw`(?:\d*\\sqrt\{\d+\}|\d+)`;
const NUM = String.raw`\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}`;
export const TWO_TERM_DEN = new RegExp(
  String.raw`\\d?frac${NUM}\{\(?${TERM}[+-]${TERM}\)?\}`,
);
