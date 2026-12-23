/**
 * 방정식 차시(HC10207~HC10210)의 글을 살피는 규칙.
 * 값이 맞아도 지면에 남는 흠이라 검산이 못 보는 것만 둔다.
 */

const NUMBER = String.raw`(?:\d+|[a-z]|\\dfrac\{\d+\}\{\d+\})`;
// 거듭제곱의 밑과 f(2) 같은 함숫값의 괄호는 까닭이 있다.
const PLAIN = new RegExp(String.raw`(?<![A-Za-z])\(${NUMBER}\)(?!\^)`, "g");
const TALL = new RegExp(
  String.raw`(?<![A-Za-z])\\left\(${NUMBER}\\right\)(?!\^)`,
  "g",
);

/** 음수도 아니고 거듭제곱의 밑도 아닌 수 하나를 묶은 괄호 */
export const needlessParens = (text: string): string[] =>
  [...text.matchAll(/\$([^$]*)\$/g)].flatMap(([, math]) => [
    ...(math.match(PLAIN) ?? []),
    ...(math.match(TALL) ?? []),
  ]);

/**
 * 판별식의 «값»을 묻는 발문인데 방정식이 `(이차식)=0` 꼴이 아닌 것.
 * 양변을 상수로 나누면 판별식의 값이 달라져 옳은 풀이의 답이 갈린다.
 */
export function looseDiscriminant(prompt: string): string[] {
  if (!/판별식[^.]*(?:값|최소|최대)/.test(prompt)) return [];
  return [...prompt.matchAll(/\$([^$]*)\$/g)]
    .map(([, math]) => math)
    .filter((math) => /x/.test(math) && /=/.test(math) && !/=0$/.test(math));
}
