/**
 * 차시 전체에서 견주는 «같은 수» 열쇠(`More.same`, HC10104 검토 뒤). 문항이 실제로 다루는 두 수 · 세 수를 구해
 * 배수 · 부호 · 순서를 지운다. 다른 유형이라도 열쇠가 같으면 «묻는 값만 다른 문항» 또는 «조건과 답을 맞바꾼
 * 문항»이다(HC10104 검토: 공개-1과 늘린 191, 152와 공개-25, 83과 163).
 */
import { P } from "../mp";

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 약분한 분수의 글(분모는 양수) */
export const frac = (a: number, b: number): string => {
  if (!Number.isInteger(a) || !Number.isInteger(b) || b === 0) throw Error(`분수가 아닙니다: ${a}/${b}`);
  const g = gcd(a, b) || 1;
  const [n, d] = b < 0 ? [-a / g, -b / g] : [a / g, b / g];
  return `${n}/${d}`;
};
/** 제곱 인수를 걷어 낸 수(부호는 따로) */
export const squareFreePart = (v: number): number => {
  let n = Math.abs(v);
  for (let q = 2; q * q <= n; q++) while (n % (q * q) === 0) n /= q * q;
  return n;
};
/**
 * 두 실수 x, y의 열쇠. sq=(x+y)², dq=(x-y)²(정수, 같은 수를 곱해 정수로 만든 것이어도 된다).
 * 두 수를 같은 배로 늘이거나 한 수의 부호를 바꾸면(두 값이 맞바뀜) 같은 열쇠가 된다.
 */
export const pair = (sq: number, dq: number): string => {
  // (x-y)²이 음수이면 실수 x, y가 없다. «!»로 시작하는 열쇠는 고르는 단계가 버리고 시험이 막는다.
  if (sq < 0 || dq < 0) return `!2:실수 아님(${sq},${dq})`;
  const [lo, hi] = [Math.min(sq, dq), Math.max(sq, dq)];
  return hi === 0 ? "2:0" : `2:${frac(lo, hi)}`;
};
/**
 * 합 s, 곱 m인 두 수가 유리수인가((x-y)²=s²-4m이 제곱수). 차시 전체에서 «같은 두 수»를 피하면 정수인 두 수의
 * 묶음(배수 · 부호를 지운 것)은 몇십 개뿐이다. 답이 합과 곱만으로 정해지는 유형은 무리수인 두 수를 써서, 차의
 * 제곱근이 필요한 유형에 정수인 두 수를 남긴다(HC10104 검토 뒤).
 */
export const rationalPair = (s: number, m: number): boolean => {
  const g = s * s - 4 * m;
  return g >= 0 && Number.isInteger(Math.sqrt(g));
};
/** 합 s, 곱 m인 두 수의 열쇠 */
export const pairOf = (s: number, m: number): string => pair(s * s, s * s - 4 * m);
/**
 * 세 실수의 열쇠. s=a+b+c, e=ab+bc+ca, p=abc(정수). 세 수를 같은 배로 늘이거나 모두 부호를 바꾸거나 순서를
 * 바꾸면 같은 열쇠가 된다. 곱을 모르는 문항(합과 곱의 합만 쓰는 문항)은 `tripleFamily`만 쓴다.
 */
export const triple = (s: number, e: number, p: number): string[] => [
  // 세 실수가 있으려면 t³-st²+et-p의 판별식이 0 이상이어야 한다(조건을 고를 때만 쓴다).
  ...(18 * s * e * p - 4 * s ** 3 * p + s * s * e * e - 4 * e ** 3 - 27 * p * p < 0
    ? [`!3:실수 아님(${s},${e},${p})`]
    : []),
  tripleFamily(s, e),
  s !== 0
    ? `3:${frac(e, s * s)},${frac(p, s ** 3)}`
    : e !== 0
      ? `3:0,${Math.sign(e)},${frac(p * p, Math.abs(e) ** 3)}`
      : `3:0,0,${Math.sign(p)}`,
];
/** 합과 곱의 합만 정해진 세 수의 묶음의 열쇠. 합이 0이면 곱의 합의 제곱 인수를 걷어 낸다(유리수배만 같다고 본다). */
export const tripleFamily = (s: number, e: number): string =>
  s * s < 3 * e
    ? `!3f:실수 아님(${s},${e})`
    : s !== 0
      ? `3f:${frac(e, s * s)}`
      : `3f:0,${Math.sign(e)}${squareFreePart(e)}`;
/**
 * 차만 쓰는 세 수(모든 수에 같은 수를 더해도 같은 문항)의 열쇠. 작은 것부터 늘어놓은 세 수의 이웃한 차 p, q.
 * 배수와 거꾸로 늘어놓은 것(부호를 모두 바꿈)을 지운다.
 */
export const gaps = (p: number, q: number): string => {
  const g = gcd(Math.abs(p), Math.abs(q)) || 1;
  const [u, v] = [Math.abs(p) / g, Math.abs(q) / g];
  return `g:${Math.min(u, v)},${Math.max(u, v)}`;
};

/* ── 다항식의 나눗셈(HC10105부터) ──────────────────────────────────────────── */

const X = P.v("x");
/** 정수 계수 식의 계수의 최대공약수에 최고차항의 부호를 붙인 수(0인 식은 1) */
const content = (f: P): number => {
  if (f.zero) return 1;
  const cs = Array.from({ length: f.deg() + 1 }, (_, e) => f.at("x", e).frac).map((c) => c.n / c.d);
  const g = cs.reduce((a, c) => gcd(a, Math.round(Math.abs(c))), 0) || 1;
  return Math.sign(f.at("x", f.deg()).frac.n) * g;
};
/** x를 -x로 바꾼 식 */
const flip = (f: P): P => f.put("x", X.times(-1));
/**
 * 식 f를 x 대신 x+t로 옮겨(정수 t) 차수 d · 최고차항의 계수 a인 f의 다음 계수 s를 0 이상 |da| 미만으로 맞추는 t.
 * 옮기면 s가 da씩 바뀌므로 하나로 정해진다 — 평행이동한 두 식은 같은 대표로 옮겨진다. 일차 미만이거나 계수가 정수가
 * 아니면 null.
 */
const shiftOf = (f: P): number | null => {
  if (f.zero) return null;
  const d = f.deg();
  if (d < 1) return null;
  const [a, s] = [f.at("x", d).frac, f.at("x", d - 1).frac];
  if (a.d !== 1 || s.d !== 1) return null;
  const m = Math.abs(d * a.n);
  const r = ((s.n % m) + m) % m;
  return (r - s.n) / (d * a.n);
};
/**
 * 여러 식을 같은 평행이동(x 대신 x+t)과 부호 바꿈(x 대신 -x)으로 옮겨 본 모든 대표. 기준이 되는 식은 `anchors`의
 * 차례(그 식의 대표로 t를 정한다)이다. HC10105 검토(0c11f377d): x를 1-x로 바꾼 짝(`["x^2+x+3","x+2","2x-5"]`와
 * `["x^2-3x+5","x-3","2x+3"]`)이 x를 -x로 바꾼 것만 지우는 열쇠를 지났다.
 */
const moves = (fs: readonly P[], anchors: readonly number[]): (readonly P[])[] =>
  [fs, fs.map(flip)].flatMap((g) => {
    // 옮기기 전의 식은 넣지 않는다 — 넣으면 평행이동한 두 짝이 서로 다른 «가장 작은 것»을 고를 수 있다.
    const out: (readonly P[])[] = [];
    for (const i of anchors) {
      const t = shiftOf(g[i]);
      if (t !== null) out.push(t === 0 ? g : g.map((f) => f.put("x", X.plus(t))));
    }
    return out.length ? out : [g];
  });
/**
 * 나눗셈 A=BQ+R의 열쇠. 나누는 식과 몫의 자리(맞바꾸어도 A가 같다), 나누는 식과 몫의 상수배(나머지는 두 상수의
 * 곱으로 나눈다), A 전체의 상수배, x를 -x로 바꾼 것, x를 x+t(정수)로 옮긴 것을 지운다(x를 a-x로 바꾼 것도 둘을 이어
 * 지운다). 몫을 묻든 나머지를 묻든 처음의 식을 묻든(조건과 답을 맞바꾼 문항) 같은 열쇠이다.
 */
export const division = (B: P, Q: P, R: P): string => {
  const one = ([b, q, r]: readonly P[]) => {
    const [cb, cq] = [content(b), content(q)];
    const [u, v] = [b.over(cb).tex, q.over(cq).tex].sort();
    return `d:${u}|${v}|${r.over(cb * cq).tex}`;
  };
  // 옮겨 본 대표 가운데 «같은 대표»는 나누는 식이나 몫을 기준으로 맞춘 것이다. 두 기준을 모두 써서 가장 작은 것.
  return moves([B, Q, R], [0, 1]).map(one).sort()[0];
};
/**
 * 알 수 없는 식들을 B로 나눈 나머지만 다루는 문항의 열쇠(두 식의 곱 · 일차식을 곱한 식의 나머지). 나머지들의
 * 차례 · 상수배, x를 -x로 바꾼 것, x를 x+t로 옮긴 것(나누는 식을 기준으로)을 지운다. `(B; R, S)`로 f(x)g(x)를 묻는
 * 것과 `(B; R, L)`로 L·f(x)를 묻는 것은 같은 계산이다.
 */
export const remainders = (B: P, ...rs: readonly P[]): string => {
  const one = ([b, ...list]: readonly P[]) =>
    `m:${b.over(content(b)).tex}|${list
      .map((r) => r.over(content(r)).tex)
      .sort()
      .join("|")}`;
  return moves([B, ...rs], [0]).map(one).sort()[0];
};
