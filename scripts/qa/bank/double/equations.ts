/**
 * 풀이에 적힌 등식을 **인쇄된 글자만 보고** 다시 계산한다 — 생성기의 값(facts)이나 정답 칸은 안 본다.
 * 양쪽이 다 수로만 된 등식만 센다. 못 읽는 것(문자식 · 단위 · 순환소수 · 나머지 표기)은 틀렸다고 하지 않고 안 센다.
 */
const SKIP =
  /\\(?:dot|overline|cdots|ldots|fallingdotseq|approx|text|mathrm|pi|angle|triangle|sin|cos|tan|pm|mp|le|ge|neq?|circ|%)|[a-zA-Z가-힣:%<>□ㄱ-ㅎ_|,]/;

export function evaluateNumeric(tex: string): number | null {
  const s = tex
    .replace(/\\left|\\right|\\displaystyle|\\,|\\;|\\!|\\ |\s/g, "")
    .replace(/\\[dt]frac/g, "\\frac");
  const bare = s.replace(/\\(?:frac|times|div|cdot|sqrt)/g, "");
  if (!s || SKIP.test(bare) || bare.includes("\\")) return null;
  let at = 0;
  const eat = (token: string) =>
    s.startsWith(token, at) && ((at += token.length), true);
  const fail = (): never => {
    throw new Error("unreadable");
  };
  const group = (): number => {
    if (!eat("{")) fail();
    const v = sum();
    if (!eat("}")) fail();
    return v;
  };
  const frac = (): number => {
    const top = group();
    return top / group();
  };
  function base(): number {
    if (eat("(")) {
      const v = sum();
      if (!eat(")")) fail();
      return v;
    }
    if (eat("\\{")) fail();
    if (s[at] === "{") return group();
    if (eat("\\frac")) return frac();
    if (eat("\\sqrt")) {
      if (s[at] === "[") fail();
      return Math.sqrt(group());
    }
    const n = /^\d+(?:\.\d+)?/.exec(s.slice(at));
    if (!n) return fail();
    at += n[0].length;
    // 대분수: 자연수 바로 뒤의 \frac 은 곱이 아니라 합이다.
    if (/^\d+$/.test(n[0]) && eat("\\frac")) return Number(n[0]) + frac();
    return Number(n[0]);
  }
  function power(): number {
    let v = base();
    while (eat("^")) v **= s[at] === "{" ? group() : Number(s[at++]);
    return v;
  }
  function unary(): number {
    if (eat("-")) return -unary();
    if (eat("+")) return unary();
    return power();
  }
  function product(): number {
    let v = unary();
    for (;;) {
      if (eat("\\times") || eat("\\cdot")) v *= unary();
      else if (eat("\\div")) v /= unary();
      else if (s[at] === "(" || s.startsWith("\\sqrt", at)) v *= power();
      else return v;
    }
  }
  function sum(): number {
    let v = product();
    for (;;) {
      if (eat("+")) v += product();
      else if (eat("-")) v -= product();
      else return v;
    }
  }
  try {
    const v = sum();
    return at === s.length && Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

function pairs(solution: string) {
  const out: { text: string; ok: boolean }[] = [];
  for (const m of solution.matchAll(/\$\$([^$]+)\$\$|\$([^$]+)\$/g)) {
    const sides = (m[1] ?? m[2]!).split("=");
    for (let i = 1; i < sides.length; i += 1) {
      const a = evaluateNumeric(sides[i - 1]!);
      const b = evaluateNumeric(sides[i]!);
      if (a === null || b === null) continue;
      // 제곱근표의 어림값(√8 = 2×1.414)은 등호로 적어도 정확한 등식이 아니다.
      if (
        /sqrt/.test(sides[i - 1]! + sides[i]!) &&
        /\d\.\d/.test(sides[i - 1]! + sides[i]!)
      )
        continue;
      out.push({
        text: `${sides[i - 1]}=${sides[i]}`,
        ok: Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b)),
      });
    }
  }
  return out;
}
export const solutionEquationErrors = (solution: string) =>
  pairs(solution)
    .filter((p) => !p.ok)
    .map((p) => p.text);
export const checkedEquationCount = (solution: string) =>
  pairs(solution).length;
