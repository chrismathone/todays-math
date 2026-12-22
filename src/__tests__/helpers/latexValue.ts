/**
 * 지면에 찍힌 수식을 **글자에서** 읽어 값을 낸다 — 만든 코드의 변수는 쓰지 않는다.
 * 문자는 `env` 로 준다. 순환소수의 점 · 특수각의 삼각비 · 제곱근 · 절댓값까지 읽는다.
 */
export type Env = Record<string, number>;

export function latexValue(tex: string, env: Env = {}): number {
  const s = tex
    .replace(/\\left|\\right|\\[,;]|\\quad/g, "")
    .replace(/\\\{/g, "(")
    .replace(/\\\}/g, ")")
    .replace(/\s+/g, " ");
  let i = 0;
  const skip = () => {
    while (s[i] === " ") i += 1;
  };
  const eat = (t: string) => {
    skip();
    if (!s.startsWith(t, i)) return false;
    i += t.length;
    return true;
  };
  const need = (t: string) => {
    if (!eat(t)) throw new Error(`'${t}' 가 없다: ${s} @${i}`);
  };
  const group = (): number => {
    if (eat("{")) {
      const v = sum();
      need("}");
      return v;
    }
    skip();
    const d = /^\d/.exec(s.slice(i));
    if (d) {
      i += 1;
      return Number(d[0]);
    }
    return atom()!;
  };
  /** `0.1\dot{2}3\dot{4}` */
  const number = (): number | null => {
    skip();
    const m = /^(\d+)(?:\.((?:\d|\\dot\{\d\})+))?/.exec(s.slice(i));
    if (!m) return null;
    i += m[0].length;
    const frac = m[2] ?? "";
    const dots = [...frac.matchAll(/\\dot\{(\d)\}/g)];
    if (dots.length === 0) return Number(m[0]);
    const pre = frac.slice(0, frac.indexOf("\\dot"));
    const cyc = frac.slice(pre.length).replace(/\\dot\{(\d)\}/g, "$1");
    if (dots.length === 1 && cyc.length > 1) throw new Error(`점이 하나: ${s}`);
    return (
      Number(`${m[1]}.${pre || "0"}`) +
      Number(cyc) / (10 ** cyc.length - 1) / 10 ** pre.length
    );
  };
  function atom(): number | null {
    skip();
    const n = number();
    if (n !== null) return n;
    if (eat("(")) {
      const v = sum();
      need(")");
      return v;
    }
    if (s[i] === "|" && !inAbs) {
      i += 1;
      inAbs = true;
      const v = sum();
      inAbs = false;
      need("|");
      return Math.abs(v);
    }
    if (eat("\\dfrac")) {
      const a = group();
      return a / group();
    }
    if (eat("\\sqrt")) return Math.sqrt(group());
    if (eat("\\pi")) return Math.PI;
    const f = /^\\(sin|cos|tan) (\d+)\^\\circ/.exec(s.slice(i));
    if (f) {
      i += f[0].length;
      return Math[f[1] as "sin"]((Number(f[2]) * Math.PI) / 180);
    }
    const v = /^[a-z]/.exec(s.slice(i));
    if (v) {
      i += 1;
      if (!(v[0] in env)) throw new Error(`모르는 문자 ${v[0]}: ${s}`);
      return env[v[0]]!;
    }
    return null;
  }
  let inAbs = false;
  const power = (): number | null => {
    const v = atom();
    if (v === null) return null;
    return eat("^") ? v ** group() : v;
  };
  /** 곱셈 기호 없이 붙은 것은 한 덩어리다. */
  const product = (): number => {
    let v = power();
    if (v === null) throw new Error(`읽을 수 없다: ${s} @${i}`);
    for (let w = power(); w !== null; w = power()) v *= w;
    return v;
  };
  const signedProduct = (): number =>
    eat("-") ? -signedProduct() : eat("+") ? signedProduct() : product();
  const term = (): number => {
    let v = signedProduct();
    for (;;) {
      if (eat("\\times")) v *= signedProduct();
      else if (eat("\\div")) v /= signedProduct();
      else return v;
    }
  };
  function sum(): number {
    let v = term();
    for (;;) {
      if (eat("+")) v += term();
      else if (eat("-")) v -= term();
      else return v;
    }
  }
  const v = sum();
  skip();
  if (i !== s.length) throw new Error(`남은 글 '${s.slice(i)}': ${s}`);
  return v;
}

const REL = /\\le(?!ft)|\\ge|<|>|=/;
/** `A<B` · `A=B` 하나가 참인가. */
export function latexHolds(tex: string, env: Env = {}): boolean {
  const m = REL.exec(tex);
  if (!m) throw new Error(`관계가 없다: ${tex}`);
  const l = latexValue(tex.slice(0, m.index), env);
  const r = latexValue(tex.slice(m.index + m[0].length), env);
  const eq = Math.abs(l - r) <= 1e-9 * Math.max(1, Math.abs(l), Math.abs(r));
  if (m[0] === "=") return eq;
  if (m[0] === "<") return !eq && l < r;
  if (m[0] === ">") return !eq && l > r;
  return m[0] === "\\le" ? eq || l < r : eq || l > r;
}
