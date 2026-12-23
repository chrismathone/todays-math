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

const formulas = (text: string): string[] =>
  [...text.matchAll(/\$([^$]*)\$/g)].map(([, math]) =>
    math.replace(/\s|\\left|\\right/g, "").replaceAll("\\dfrac", "\\frac"),
  );
/** 정수 계수의 `ax^2+bx+c(=0)`을 첫 계수로 나눈 비. 그 꼴이 아니면 null */
function ratio(math: string): string | null {
  const m = /^(-?\d*)x\^2(?:([+-]\d*)x)?([+-]\d+)?(?:=0)?$/.exec(math);
  if (!m) return null;
  const unit = (s: string | undefined, none: number) =>
    s === undefined
      ? none
      : s === "" || s === "+"
        ? 1
        : s === "-"
          ? -1
          : Number(s);
  const a = unit(m[1], 1);
  return [unit(m[2], 0) / a, unit(m[3], 0) / a].join("|");
}
/**
 * 발문이 이미 준 식이 그대로 정답이 되는 것.
 * 수 하나나 문자 하나는 우연히 같을 수 있으므로 문자와 연산이 함께 든 식만 본다.
 */
export function givenAnswer(prompt: string, answer: string): string[] {
  const given = formulas(prompt);
  const ratios = new Set(given.map(ratio));
  return formulas(answer).filter((math) => {
    if (!/[a-z]/.test(math.replace(/\\[a-z]+/g, ""))) return false;
    if (!/[+=^-]/.test(math)) return false;
    const r = ratio(math);
    return given.includes(math) || (r !== null && ratios.has(r));
  });
}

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
