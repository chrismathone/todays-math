/**
 * HC10202 복소수의 연산 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 뼈대와 첫 판단이 다른 구조를 칸마다 하나씩 둔다. 공개 유형을 늘려도 모자란 칸(심화중 객관식 · 심화상 객관식 ·
 * 심화상 단답형)은 둘을 둔다. `args`는 비우고 `more`로 조건을 고른다. 각 구조의 머리 주석에 «무엇이 새로운가»를 적는다.
 * 이 차시의 도구(복소수의 사칙연산, 분모의 허수부분의 부호를 바꾼 수를 곱하는 나눗셈, 서로 같을 조건)와 앞 차시 · 중학교의
 * 식만 쓴다. 켤레복소수의 이름과 성질, i의 거듭제곱의 규칙, 판별식, 근과 계수의 관계는 쓰지 않는다.
 *
 * 앞 차시 검토에서 되풀이된 흠을 처음부터 막는다:
 * - 오답 설명은 그 잘못대로 계산한 값이 그 보기가 되도록 하고, `audit`이 인쇄된 수에서 같은 잘못을 따로 계산해 견준다.
 * - 채점 기준의 «오류»대로 하면 정답이 나오지 않고, «대안»대로 하면 정답이 나온다. 부분 점수는 «덜 된 상태»이다.
 * - 두 갈래의 글은 따로 쓴다. `twin`은 답에 쓰이는 값만으로 적고, 부호를 바꾼 것 · 실수배 · 차례만 다른 것을 같은 열쇠로 본다.
 */
import {
  E,
  coef,
  eq,
  int,
  isNil,
  minus,
  n,
  need,
  only,
  plus,
  put,
  rat,
  res,
  solve,
  times,
  type Sum,
} from "../../check";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighCase, type HighSpec, type Wrong } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { C, conj, div, gmul, gs, im, mul, re, type G } from "./check";
import {
  either,
  flip,
  product,
  quotient,
  zadd,
  zmul,
  zover,
  zsub,
  zt,
  type Z,
} from "./kit";
import {
  aimAmong,
  gcd,
  least,
  mismatch,
  same,
  seatsFor,
  together,
} from "./xkit";

const EXPAND = "m3-02-01-c1";
const SYSTEM = "m2-03-02-c3";
const LINEAR = "m1-03-06-c5";
const FACTOR = "m3-02-02-c7";
const RATIONAL = "m3-02-01-c8";
const DIVISOR = "m1-01-02-c5";
const INEQUALITY = "m2-02-03-c1";
const EQUAL = "h1-02-01-c1";
const PARTS = "h1-02-01-c3";
const KINDS = "h1-02-01-c4";
const K = P.v("k");
const A = P.v("a");
const B = P.v("b");
const I = E("i");
const isInt = (v: number) => Number.isInteger(v) && Number.isFinite(v);
/** 오답을 정답의 위아래로 나누어, 놓을 수 있는 자리 가운데 조건마다 정답 자리를 돌린다(`aimAmong`). */
const placed = (
  answer: number,
  wrong: readonly Wrong[],
  args: readonly unknown[],
): Wrong[] => [
  ...(aimAmong(
    {
      branch: "",
      slots: [],
      answer: `$${answer}$`,
      steps: [],
      wrong: [...wrong],
    } as HighCase,
    answer,
    args,
  ).wrong ?? []),
];
/** 오답 가운데 정수인 것만 남긴다. */
const ints = (wrong: readonly Wrong[]): Wrong[] =>
  wrong.filter(([v]) => isInt(Number(v)));
/** 앞의 서로 다른 네 오답이 정답과 다르고, 보기 다섯이 가까이 모여 있는가(동떨어진 보기는 풀지 않고 지울 수 있다) */
function fourNear(answer: number, wrong: readonly Wrong[], gap = 12): boolean {
  const vs = [answer];
  for (const [v] of wrong) {
    const k = Number(v);
    if (!vs.includes(k)) vs.push(k);
    if (vs.length === 5) break;
  }
  return (
    vs.length === 5 &&
    vs.every(
      (x, i) =>
        Math.min(...vs.filter((_, j) => j !== i).map((y) => Math.abs(x - y))) <=
        gap,
    )
  );
}
/** 객관식 조건의 공통 거름: 정답 자리를 놓을 수 있고 보기 다섯이 가까이 모인다. */
function ready(
  answer: number,
  wrong: readonly Wrong[],
  args: readonly unknown[],
): string | false {
  const w = ints(wrong);
  if (!seatsFor(answer, w).length) return "정답 자리";
  return (
    !fourNear(answer, placed(answer, w, args)) &&
    "오답이 넷이 아니거나 보기가 멀다"
  );
}
/** 감사에서 쓰는 보기 목록(정답 자리까지 문항과 같다) */
const shown = (
  answer: number,
  wrong: readonly Wrong[],
  args: readonly unknown[],
) =>
  ({
    branch: "",
    slots: [],
    steps: [],
    answer: `$${answer}$`,
    wrong: placed(answer, ints(wrong), args),
  }) as HighCase;
/** 문자와 허수부분: `k+3i`, `a-i` */
const withI = (letter: string, m: number) =>
  `${letter}${m > 0 ? "+" : "-"}${Math.abs(m) === 1 ? "" : Math.abs(m)}i`;
/** 앞에 부호를 붙인 수: `+4`, `-3` */
const signed = (c: number) => (c > 0 ? `+${c}` : `${c}`);
/** 두 정수의 방향(최대공약수로 나누고 첫 수가 양수가 되게) */
function dir(a: number, b: number): string {
  const g = gcd(a, b) || 1;
  const s = a < 0 || (a === 0 && b < 0) ? -1 : 1;
  return `${(s * a) / g},${(s * b) / g}`;
}
/** 인쇄된 두 정수 부분 */
const read = (text: string): Z => [int(re(C(text))), int(im(C(text)))];
/** 정수인 한 근. 정수가 아니면 null */
function root1(e: Sum, letter: string): number | null {
  try {
    return int(rat(only(solve([e], [letter]))));
  } catch {
    return null;
  }
}
/** i²을 1로 계산한 곱의 두 부분(전개한 식의 i²의 계수를 실수부분에 더한다) */
function plusOne(a: Sum, b: Sum): [Sum, Sum] {
  const f = times(a, b);
  return [plus(coef(f, "i", 0), coef(f, "i", 2)), coef(f, "i", 1)];
}
/** 약분한 유리수(음수의 부호는 앞에) */
function ratio2(num: number, den: number): string {
  const g = gcd(num, den) || 1;
  const [a, b] = [num / g, den / g];
  const [x, y] = b < 0 ? [-a, -b] : [a, b];
  if (y === 1) return `${x}`;
  return `${x < 0 ? "-" : ""}\\dfrac{${Math.abs(x)}}{${y}}`;
}

/* ── 1. 기본 · 객관식 ── */
type Dp = [z0: number, z1: number, w0: number, w1: number];
function dpParts([z0, z1, w0, w1]: Dp) {
  const s: Z = [z0 + w0, z1 + w1];
  const t: Z = [z0 - w0, z1 - w1];
  return { s, t, p: zmul(s, t) };
}
const DP = {
  i2: "$i^2$을 $1$로 계산했다.",
  sign: "$z-w$를 구할 때 허수부분끼리 빼지 않고 더했다.",
  re: "실수부분만 구했다.",
  im: "허수부분만 구했다.",
  sq: "$(z+w)(z-w)$를 $z^2+w^2$으로 계산했다.",
} as const;
function dpWrong(a: Dp): Wrong[] {
  const { s, t, p } = dpParts(a);
  const [z, w]: [Z, Z] = [
    [a[0], a[1]],
    [a[2], a[3]],
  ];
  const p2 = zmul(s, [z[0] - w[0], z[1] + w[1]]);
  const q = zadd(zmul(z, z), zmul(w, w));
  return [
    [s[0] * t[0] + s[1] * t[1] + p[1], DP.i2],
    [p2[0] + p2[1], DP.sign],
    [p[0], DP.re],
    [p[1], DP.im],
    [q[0] + q[1], DP.sq],
  ];
}

/* ── 4. 응용 · 객관식 ── */
type Qs = [m: number, c: number, d: number, k: number];
const qsSum = ([m, c, d, k]: Qs) =>
  (k * (c - d) + m * (c + d)) / (c * c + d * d);
/** 묻는 값: k를 넣은 몫의 실수부분 (kc+md)/N */
const qsRe = ([m, c, d, k]: Qs) => (k * c + m * d) / (c * c + d * d);
/**
 * 오답은 잘못대로 k를 구하고, 같은 잘못으로 실수부분까지 계산한 값이다(HC10202 검토 59~62 — 보기의 k를 넣어 보는 것으로
 * 답이 가려지지 않게 k 대신 실수부분을 묻는다).
 */
const QS = {
  den: "분모를 두 부분의 제곱의 차로 계산하여, 그 분모로 $k$와 실수부분을 구했다.",
  turn: "분자에 곱하는 수의 허수부분의 부호를 바꾸지 않고 곱하여 $k$와 실수부분을 구했다.",
  re: "실수부분이 주어진 합과 같다고 놓아 그 합을 답으로 썼다.",
  im: "허수부분만 주어진 합과 같다고 놓아 $k$를 구한 뒤 실수부분을 계산했다.",
  i2: "분자를 전개할 때 $i^2$을 $1$로 계산하여 $k$와 실수부분을 구했다.",
  k: "실수부분이 아니라 $k$의 값을 답으로 썼다.",
  imag: "실수부분이 아니라 허수부분을 답으로 썼다.",
} as const;
function qsWrong(t: Qs): Wrong[] {
  const [m, c, d, k] = t;
  const [N, M, S] = [c * c + d * d, c * c - d * d, qsSum(t)];
  const kDen = (S * M - m * (c + d)) / (c - d);
  const kTurn = (S * N - m * (c - d)) / (c + d);
  const kIm = (m * c - S * N) / d;
  const kI2 = (S * N) / (c - d) - m;
  return [
    [(kDen * c + m * d) / M, QS.den],
    [(kTurn * c - m * d) / N, QS.turn],
    [S, QS.re],
    [(kIm * c + m * d) / N, QS.im],
    [(kI2 * c - m * d) / N, QS.i2],
    [k, QS.k],
    [S - qsRe(t), QS.imag],
  ];
}

/* ── 7. 심화하 · 객관식 ── */
type Rq = [lam: number, p: number, q: number, r: number, t: number];
const RQ = {
  re: "실수가 될 조건을 분자의 실수부분이 $0$인 것으로 보았다.",
  im: "실수부분 대신 허수부분을 구했다.",
  i2: "마지막 곱을 전개할 때 $i^2$을 $1$로 계산했다.",
  z: "$z$의 실수부분을 답했다.",
  turn: "분자에 곱하는 수의 허수부분의 부호를 바꾸지 않았다.",
} as const;
function rqWrong([lam, p, q, r, t]: Rq): Wrong[] {
  const s = lam * (p + q);
  const nu = q !== p ? s / (q - p) : NaN;
  const mu = q !== p ? s / (p - q) : NaN;
  return [
    [nu * (q * r + p * t), RQ.re],
    [lam * (p * t + q * r), RQ.im],
    [lam * (p * r + q * t), RQ.i2],
    [lam * p, RQ.z],
    [mu * (p * r + q * t), RQ.turn],
  ];
}

/*
 * 심화중 객관식에 두 구조(제곱한 결과로 구하는 x²+y² · 제곱이 순허수가 되는 곱의 두 k의 합)를 써 보았으나 걷었다.
 * 실수배 · 부호 · 차례를 같은 문항으로 묶으면 서로 다른 문항이 셋뿐이라, 갈래 둘에 둘씩(정답 겹침 없이 넷)을 채우지 못한다.
 */

/* ── 심화상 · 객관식 ── */
/**
 * (a+bi)/(c+di)의 두 부분이 자연수인 자연수 a(M 이하), b(K 이하). 몫을 u+vi로 놓으면 a=cu-dv, b=du+cv이다.
 * `rows`는 v마다 u의 개수. a, b의 범위가 같으면 나누는 수의 허수부분의 부호를 바꾸어도(a, b를 바꾸어) 개수가 같아,
 * 두 범위를 다르게 둔다.
 */
function latticeOf(c: number, d: number, M: number, K: number) {
  const rows: { v: number; lo: number; hi: number }[] = [];
  for (let v = 1; c * v < K; v++) {
    const us = span(1, M + K).filter(
      (u) => c * u - d * v >= 1 && c * u - d * v <= M && d * u + c * v <= K,
    );
    if (us.length) rows.push({ v, lo: us[0], hi: us[us.length - 1] });
  }
  return { rows, count: rows.reduce((t, r) => t + r.hi - r.lo + 1, 0) };
}
const LA = {
  zero: "몫의 실수부분이나 허수부분이 $0$인 경우까지 셌다.",
  a: "$a\\ge 1$인지 확인하지 않고 $u$, $v$의 쌍을 셌다.",
  turn: "분자에 곱하는 수의 허수부분의 부호를 바꾸지 않고 두 부분이 자연수인지 따졌다.",
  top: "$a$가 주어진 수 이하인지 확인하지 않았다.",
  first: "$v=1$인 경우만 셌다.",
  onlyB: "$b$가 주어진 수 이하인지만 확인하고 $a$의 범위는 따지지 않았다.",
  strict: "«이하»를 «보다 작다»로 읽어 주어진 수와 같은 경우를 뺐다.",
} as const;
/** 나누는 수를 c-di로 바꾸었을 때의 개수: (a+bi)(c+di)/(c²+d²)의 두 부분이 자연수 */
function conjCount(c: number, d: number, M: number, K: number): number {
  const N = c * c + d * d;
  let k = 0;
  for (let a = 1; a <= M; a++)
    for (let b = 1; b <= K; b++) {
      const [x, y] = [a * c - b * d, a * d + b * c];
      if (x > 0 && x % N === 0 && y % N === 0) k++;
    }
  return k;
}
/** 각 잘못대로 센 개수. 몫 u+vi의 범위(u, v≥0 또는 ≥1)와 a, b의 조건을 그 잘못대로 바꾸어 센다. */
function latticeWrong(c: number, d: number, M: number, K: number): Wrong[] {
  let [zero, noA, top, onlyB] = [0, 0, 0, 0];
  for (let u = 0; u <= M + K; u++)
    for (let v = 0; v <= K; v++) {
      const [a, b] = [c * u - d * v, d * u + c * v];
      if (b > K || b < 1) continue;
      const both = u >= 1 && v >= 1;
      if (a >= 1 && a <= M) zero++;
      if (both && a <= M) noA++;
      if (both && a >= 1) top++;
      if (both) onlyB++;
    }
  const { rows } = latticeOf(c, d, M, K);
  return [
    [zero, LA.zero],
    [noA, LA.a],
    [conjCount(c, d, M, K), LA.turn],
    [top, LA.top],
    [rows.length ? rows[0].hi - rows[0].lo + 1 : 0, LA.first],
    [onlyB, LA.onlyB],
    [latticeOf(c, d, M - 1, K - 1).count, LA.strict],
  ];
}

/* ── 17. 심화상 · 객관식 ── */
/** n/(a+bi)의 두 부분이 정수인 자연수 a, b */
function gaussOf(n0: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 1; a <= n0; a++)
    for (let b = 1; b <= n0; b++) {
      const s = a * a + b * b;
      if ((n0 * a) % s === 0 && (n0 * b) % s === 0) out.push([a, b]);
    }
  return out;
}
const GA = {
  divides: "$a^2+b^2$이 주어진 수의 약수인 경우만 셌다.",
  re: "실수부분이 정수가 되는지만 확인했다.",
  half: "$a$와 $b$를 바꾼 순서쌍을 한 번만 셌다.",
  coprime: "$a$, $b$가 서로소인 경우만 셌다.",
  each: "최대공약수 $g$와 $a'^2+b'^2$이 각각 주어진 수의 약수이기만 하면 된다고 보았다.",
  zero: "$a$ 또는 $b$가 $0$인 경우까지 셌다.",
} as const;
function gaussWrong(n0: number): Wrong[] {
  const right = gaussOf(n0);
  let [divides, reOnly] = [0, 0];
  for (let a = 1; a <= n0; a++)
    for (let b = 1; b <= n0; b++) {
      const s = a * a + b * b;
      if (n0 % s === 0) divides++;
      if ((n0 * a) % s === 0) reOnly++;
    }
  return [
    [divides, GA.divides],
    [reOnly, GA.re],
    [right.filter(([a, b]) => a <= b).length, GA.half],
    [right.filter(([a, b]) => gcd(a, b) === 1).length, GA.coprime],
    [gaussEach(n0), GA.each],
    // a=0이면 n/(bi)=-ni/b, b=0이면 n/a: 0이 아닌 쪽이 n의 약수이면 된다.
    [
      right.length + 2 * span(1, n0).filter((k) => n0 % k === 0).length,
      GA.zero,
    ],
  ];
}
/** 최대공약수 g와 a'²+b'²이 각각 n의 약수인 (a, b)의 개수: 서로소인 쌍마다 g는 n의 약수 */
function gaussEach(n0: number): number {
  const dn = span(1, n0).filter((g) => n0 % g === 0).length;
  let k = 0;
  for (let a = 1; a * a < n0; a++)
    for (let b = 1; a * a + b * b <= n0; b++)
      if (gcd(a, b) === 1 && n0 % (a * a + b * b) === 0) k += dn;
  return k;
}
/** 서로소인 자연수 a', b'의 제곱의 합 s(n의 약수)마다 그 쌍과 n/s의 약수의 개수 */
function gaussRows(n0: number) {
  const rows: { s: number; pairs: [number, number][]; g: number }[] = [];
  for (let s = 2; s <= n0; s++) {
    if (n0 % s) continue;
    const pairs: [number, number][] = [];
    for (let a = 1; a * a < s; a++)
      for (let b = 1; a * a + b * b <= s; b++)
        if (a * a + b * b === s && gcd(a, b) === 1) pairs.push([a, b]);
    if (pairs.length)
      rows.push({
        s,
        pairs,
        g: span(1, n0 / s).filter((d) => (n0 / s) % d === 0).length,
      });
  }
  return rows;
}

/* ── 16. 심화상 · 단답형 ── */
/** |a|, |b|≤M인 정수에서 z²+pz가 음의 실수인 z의 개수: b=0인 경우와 a=-p/2인 경우 */
function negCounts(p: number, M: number) {
  const first = Math.min(p - 1, M);
  const second = p % 2 === 0 && p / 2 <= M ? 2 * M : 0;
  return { first, second, total: first + second };
}

/* ── 15. 심화상 · 단답형 ── */
/** (a+b)(a-b)=R이고 ab>0인 정수 a, b에서 (a+b, a-b)의 쌍 */
function factorPairs(R: number): [number, number][] {
  const out: [number, number][] = [];
  for (let s = -Math.abs(R); s <= Math.abs(R); s++) {
    if (!s || R % s) continue;
    const d = R / s;
    if ((s - d) % 2 === 0 && Math.abs(s) > Math.abs(d)) out.push([s, d]);
  }
  return out;
}

export const x02Extra: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ──
   * 새로운 것: 두 수의 합과 차를 먼저 구해 그 둘을 곱한다(곱셈 공식의 꼴을 복소수에 쓴다). 공개한 기본 객관식은 실수배한
   * 합과 차(combine-multiples)와 곱의 두 부분(product-parts)이다. */
  spec<Dp>({
    key: "sum-times-difference",
    format: "객관식",
    difficulty: "기본",
    title: "두 복소수의 합과 차의 곱",
    ability: "calculation",
    plan: "z+w와 z-w를 먼저 구한 뒤 두 수를 곱하고, i²=-1로 정리하여 두 부분을 더한다.",
    why: "합과 차를 구할 때 허수부분끼리 계산하고, 곱을 전개할 때 i²=-1을 넣어야 한다.",
    concepts: [2, 3],
    pre: [EXPAND, PARTS],
    prompt:
      "두 복소수 $z=@$, $w=@$에 대하여 $(z+w)(z-w)$의 실수부분과 허수부분의 합은?",
    args: [],
    more: {
      domain: "z, w의 두 부분은 절댓값 1~3",
      when: "z+w와 z-w의 두 부분이 모두 0이 아니다. 오답 넷이 서로 다르고 보기 다섯이 가까이 모일 때만 둔다.",
      branch: "곱의 실수부분이 양수 / 곱의 실수부분이 음수 또는 0",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(3), nonzero(3)) as Dp[],
          "sum-times-difference",
        ),
      test(...a) {
        const { s, t, p } = dpParts(a);
        if (!s[0] || !s[1] || !t[0] || !t[1]) return "합이나 차의 한 부분이 0";
        return ready(p[0] + p[1], dpWrong(a), a);
      },
      // 갈래는 부호만 가르므로 풀이의 판단이 같다. 같은 판단의 묶음은 다섯 이하로 둔다.
      count: 4,
      // 합과 차의 차례를 바꾼 것(w를 -w로), 두 수의 부호를 함께 바꾼 것은 곱이 같은 같은 문항이다.
      twin: (...a) => {
        const { s, t } = dpParts(a);
        const k = (u: Z, v: Z) => `${u}|${v}`;
        const ng = (u: Z): Z => [-u[0], -u[1]];
        return [
          least(k(s, t), k(t, s), k(ng(s), ng(t)), k(ng(t), ng(s))),
          // 두 수에 함께 실수배 · i배 · 켤레를 건 것도 같다(검토 공통 결정 — 11 · 14).
          least(together([s, t]), together([t, s])),
        ];
      },
      audit(...a) {
        // 인쇄된 두 수를 식으로 읽어 각 잘못을 따로 계산한다.
        const [z, w] = [C(zt([a[0], a[1]])), C(zt([a[2], a[3]]))];
        const [sum, dif] = [plus(z, w), minus(z, w)];
        const f = mul(sum, dif);
        const ans = int(re(f)) + int(im(f));
        const [r1, i1] = plusOne(sum, dif);
        const bad = plus(minus(re(z), re(w)), times(plus(im(z), im(w)), I));
        const g = mul(sum, bad);
        const h = plus(mul(z, z), mul(w, w));
        return mismatch(shown(ans, dpWrong(a), a), {
          [DP.i2]: int(r1) + int(i1),
          [DP.sign]: int(re(g)) + int(im(g)),
          [DP.re]: int(re(f)),
          [DP.im]: int(im(f)),
          [DP.sq]: int(re(h)) + int(im(h)),
        });
      },
    },
    make(...a) {
      const [z, w]: [Z, Z] = [
        [a[0], a[1]],
        [a[2], a[3]],
      ];
      const { s, t, p } = dpParts(a);
      const ans = p[0] + p[1];
      return {
        branch:
          p[0] > 0 ? "곱의 실수부분이 양수" : "곱의 실수부분이 음수 또는 0",
        slots: [zt(z), zt(w)],
        answer: `$${ans}$`,
        steps: [
          `$z+w=${zt(s)}$, $z-w=${zt(t)}$이다.`,
          `$(z+w)(z-w)=${product(s, t)}$이다.`,
          `따라서 실수부분과 허수부분의 합은 $${p[0]}+${wrap(p[1])}=${ans}$이다.`,
        ],
        wrong: placed(ans, ints(dpWrong(a)), a),
      };
    },
    check([z, w]) {
      const [sum, dif] = [plus(C(z), C(w)), minus(C(z), C(w))];
      const f = mul(sum, dif);
      return res(int(re(f)) + int(im(f)), eq("z+w", sum), eq("z-w", dif));
    },
  }),

  /* ── 기본 · 단답형 ──
   * 새로운 것: 실수 a가 든 두 복소수를 곱한 뒤, 곱의 두 부분 사이의 관계(같음 · 합이 0)로 a를 정한다. 공개한 기본 단답형은
   * 수만 있는 나눗셈과 제곱이 든 식의 계산이다. */
  spec<[form: number, p: number, c: number, d: number]>({
    key: "parts-relation-of-product",
    format: "단답형",
    difficulty: "기본",
    title: "곱의 두 부분 사이의 관계로 정하는 실수",
    ability: "calculation",
    plan: "곱을 전개하여 두 부분을 a의 식으로 나타내고, 두 부분 사이의 관계를 일차방정식으로 푼다.",
    why: "곱을 전개할 때 i²=-1로 실수부분과 허수부분을 바르게 모아야 관계식을 세울 수 있다.",
    concepts: [3, 4],
    pre: [EXPAND, LINEAR],
    prompt: [
      "실수 $a$에 대하여 $(@)(@)$의 실수부분과 허수부분이 서로 같을 때, $a$의 값을 구하시오.",
      "실수 $a$에 대하여 $(@)(@)$의 실수부분과 허수부분의 합이 $0$일 때, $a$의 값을 구하시오.",
    ],
    args: [],
    more: {
      domain: "(a+pi)(c+di)에서 p는 절댓값 1~6, c, d는 절댓값 1~4(|c|≠|d|)",
      when: "a가 0이 아닌 정수이고 절댓값 12 이하이다.",
      branch: "두 부분이 같음 / 두 부분의 합이 0",
      load: "a의 절댓값 12 이하",
      each: () =>
        spread(
          grid([0, 1], nonzero(6), nonzero(4), nonzero(4)).filter(
            ([, , c, d]) => Math.abs(c) !== Math.abs(d),
          ),
          "parts-relation-of-product",
        ) as [number, number, number, number][],
      test(form, p, c, d) {
        const a = form ? (p * (d - c)) / (c + d) : (p * (c + d)) / (c - d);
        return (
          (!isInt(a) || !a || Math.abs(a) > 12) && "a가 정수가 아니거나 큼"
        );
      },
      // 새 유형은 다섯을 바탕으로 한다(총괄 2026-12-24 — 같은 판단의 묶음은 늘린 문항만 세어 다섯까지). 갈래 둘이
      // 저마다 절반을 넘지 않아야 하므로 다섯이면 넷만 선다. 새 유형은 모두 넷이다.
      count: 4,
      // 곱하는 수를 실수배한 것, a와 p를 함께 실수배한 것은 같은 문항이다.
      // 곱 X를 iX̄(두 부분의 맞바꿈)나 -iX̄로 바꾸어도 «두 부분이 같음», «두 부분의 합이 0»은 그대로이다. 곱하는 수의 두
      // 부분을 맞바꾸고 p의 부호를 바꾼 것이 그것이다(검토 공통 결정 — 17 · 18).
      twin: (form, p, c, d) => {
        const a = form ? (p * (d - c)) / (c + d) : (p * (c + d)) / (c - d);
        return least(
          `${form}|${dir(c, d)}|${dir(a, p)}`,
          `${form}|${dir(d, c)}|${dir(a, -p)}`,
        );
      },
    },
    make(form, p, c, d) {
      const a = form ? (p * (d - c)) / (c + d) : (p * (c + d)) / (c - d);
      const [u, v] = [withI("a", p), zt([c, d])];
      const R = A.times(c).plus(-p * d).tex;
      const T = A.times(d).plus(p * c).tex;
      return {
        branch: form ? "두 부분의 합이 0" : "두 부분이 같음",
        form,
        slots: [u, v],
        answer: `$${a}$`,
        steps: [
          `$(${u})(${v})$를 전개하고 $i^2=-1$로 정리하면 실수부분은 $${R}$, 허수부분은 $${T}$이다.`,
          form
            ? `두 부분의 합이 $0$이므로 $(${R})+(${T})=0$이고, 정리하면 $${A.times(c + d).tex}=${p * (d - c)}$이다.`
            : `두 부분이 같으므로 $${R}=${T}$이고, 정리하면 $${A.times(c - d).tex}=${p * (c + d)}$이다.`,
          // 계수가 1이면 앞 문장이 이미 «a=…»이다. 같은 말을 되풀이하지 않는다(HC10202 검토 22).
          ...((form ? c + d : c - d) === 1 ? [] : [`따라서 $a=${a}$이다.`]),
        ],
      };
    },
    check([u, v], form) {
      const f = mul(C(u), C(v));
      const a = int(
        rat(
          only(solve([form ? plus(re(f), im(f)) : minus(re(f), im(f))], ["a"])),
        ),
      );
      return res(a, eq("a", a));
    },
  }),

  /* ── 응용 · 서술형(처음에는 기본 · 서술형에 두었다) ──
   * 새로운 것: 잘못 계산한 몫에 나누는 수를 곱해 틀렸음을 확인하고 바르게 고친다(나눗셈을 곱셈으로 검산한다). 공개한 기본
   * 서술형은 두 수의 차와 곱, 분모를 실수로 고치는 까닭이다. */
  spec<[form: number, q0: number, q1: number, c: number, d: number]>({
    key: "check-quotient-by-product",
    format: "서술형",
    // 검산 · 바른 계산 · 잘못 찾기를 모두 묻는다. 기본보다 무겁다(HC10202 검토 41~44 — 총괄 결정 9).
    difficulty: "응용",
    title: "곱셈으로 검산하여 바로잡는 나눗셈",
    ability: "reasoning",
    plan: "결과에 나누는 수를 곱해 나누어지는 수와 견주고, 분모의 허수부분의 부호를 바꾼 수를 곱해 다시 나눈다.",
    why: "나눗셈의 결과에 나누는 수를 곱하면 나누어지는 수가 되어야 하므로, 곱셈으로 계산의 잘못을 찾을 수 있다.",
    concepts: [1, 3],
    pre: [RATIONAL, EXPAND],
    prompt:
      "어떤 학생이 $\\dfrac{@}{@}$를 계산하여 $@$를 얻었다. 이 결과에 나누는 수를 곱하여 맞는지 확인하고, 학생이 잘못 계산한 곳을 찾아 바르게 계산한 값을 구하시오. 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "바른 몫 q의 두 부분은 절댓값 1~4, 나누는 수 c+di의 두 부분은 절댓값 1~3(|c|≠|d|)",
      when: "학생의 잘못은 둘이다: 분모를 c²-d²으로 계산함 · 분자를 전개할 때 i²을 1로 계산함.",
      branch: "분모를 잘못 계산 / 분자를 잘못 계산",
      load: "나누어지는 수의 두 부분의 절댓값 30 이하",
      each: () =>
        spread(
          grid([0, 1], nonzero(4), nonzero(4), nonzero(3), nonzero(3)).filter(
            ([, , , c, d]) => Math.abs(c) !== Math.abs(d),
          ),
          "check-quotient-by-product",
        ) as [number, number, number, number, number][],
      test(_form, q0, q1, c, d) {
        const z = zmul([q0, q1], [c, d]);
        return (
          (!z[0] || !z[1] || Math.abs(z[0]) > 30 || Math.abs(z[1]) > 30) &&
          "나누어지는 수"
        );
      },
      count: 4,
      // 몫과 나누는 수의 부호를 함께 바꾼 것, 모든 수의 허수부분의 부호를 바꾼 것은 같은 문항이다.
      // 분모와 분자에 함께 i를 곱한 것, 몫을 실수배한 것도 같다(검토 공통 결정 — 64 · 66).
      twin: (form, q0, q1, c, d) => [
        least(
          `${form}|${q0},${q1}|${c},${d}`,
          `${form}|${-q0},${-q1}|${-c},${-d}`,
          `${form}|${q0},${-q1}|${c},${-d}`,
          `${form}|${-q0},${q1}|${-c},${d}`,
        ),
        same(
          [
            [q0, q1],
            [c, d],
          ],
          form,
        ),
      ],
      audit(form, q0, q1, c, d) {
        // 학생의 결과에 나누는 수를 곱하면 나누어지는 수와 달라야 한다(잘못이 결과를 바꾼다).
        const w: Z = [c, d];
        const z = zmul([q0, q1], w);
        const N = c * c + d * d;
        const top: Z = form
          ? [z[0] * c - z[1] * d, z[1] * c - z[0] * d]
          : zmul(z, flip(w));
        const den = form ? N : c * c - d * d;
        const back = zmul(top, w);
        return (
          back[0] === z[0] * den &&
          back[1] === z[1] * den &&
          "학생의 결과가 맞음"
        );
      },
    },
    make(form, q0, q1, c, d) {
      const [q, w]: [Z, Z] = [
        [q0, q1],
        [c, d],
      ];
      const z = zmul(q, w);
      const N = c * c + d * d;
      const M = c * c - d * d;
      const top: Z = form
        ? [z[0] * c - z[1] * d, z[1] * c - z[0] * d]
        : zmul(z, flip(w));
      const den = form ? N : M;
      const bad = zover(top, den);
      // 약분한 결과만 주면 학생이 분자와 분모를 모두 틀린 것처럼 보인다(HC10202 검토 42~44). 약분 전의 식을 함께 보인다.
      const raw = `\\dfrac{${zt(top)}}{${den}}`;
      const shown = raw === bad ? bad : `${raw}=${bad}`;
      const back = zmul(top, w);
      const fault = form
        ? `분자 $(${zt(z)})(${zt(flip(w))})$를 전개할 때 $i^2$을 $1$로 계산했다`
        : `분모를 $${wrap(c)}^2-${wrap(d)}^2=${M}$으로 계산했다`;
      return {
        branch: form ? "분자를 잘못 계산" : "분모를 잘못 계산",
        slots: [zt(z), zt(w), shown],
        answer: `$${zt(q)}$`,
        steps: [
          [
            `학생의 결과에 $${zt(w)}$를 곱하면 $${bad}\\times(${zt(w)})=${zover(back, den)}$이고, 이는 $${zt(z)}$와 같지 않으므로 학생의 결과는 틀렸다.`,
            "결과에 나누는 수를 곱했으나 나누어지는 수와 견주어 맞는지 판단하지 않았다.",
            "곱을 실수부분과 허수부분으로 나누어 계산해, 어느 부분이 나누어지는 수와 다른지 보여도 된다.",
            "나누는 수를 곱하여 확인하지 않고 학생의 결과를 바르게 계산한 값과 견주기만 했다.",
          ],
          `바르게 계산하려면 분모와 분자에 $${zt(flip(w))}$를 곱한다.`,
          [
            `분자는 $${product(z, flip(w))}$이고, 분모는 $${product(w, flip(w))}$이다.`,
            "분자와 분모 가운데 하나만 바르게 계산했다.",
            `몫을 $x+yi$ ($x$, $y$는 실수)로 놓고 $(x+yi)(${zt(w)})=${zt(z)}$의 두 부분을 견주어 $x$, $y$를 구해도 된다.`,
            form
              ? "분자를 전개할 때 $i^2$을 $1$로 계산했다."
              : `분모를 $${wrap(c)}^2-${wrap(d)}^2$으로 계산했다.`,
          ],
          [
            `따라서 $${quotient(z, w)}$이다. 학생의 결과와 견주면 학생은 ${fault}.`,
            "바른 값을 구했으나 학생이 잘못 계산한 곳을 밝히지 않았다.",
            "학생의 계산을 바른 계산과 한 단계씩 견주어 처음 달라진 곳을 찾아도 된다.",
            form
              ? "학생이 분모를 잘못 계산했다고 보았다."
              : "학생이 분자를 잘못 계산했다고 보았다.",
          ],
          `검산하면 $${product(q, w)}$로 나누어지는 수와 같다.`,
          `그러므로 바르게 계산한 값은 $${zt(q)}$이다.`,
        ],
      };
    },
    check([z, w, given]) {
      // 발문의 칸은 «약분 전=약분한 결과»일 수 있다. 학생의 결과는 마지막 등호 뒤의 수다.
      const parts = String(given).split("=");
      const bad = parts[parts.length - 1];
      const [Zs, Ws] = [C(String(z)), C(String(w))];
      const top = mul(Zs, conj(Ws));
      const N = int(mul(Ws, conj(Ws)));
      // 학생의 결과는 두 잘못(분모를 두 부분의 제곱의 차로 · 분자의 i²을 1로) 가운데 하나로 나온 값이어야 한다.
      const [r1, i1] = plusOne(Zs, conj(Ws));
      const [c, d] = read(String(w));
      const seen = [
        zover([int(re(top)), int(im(top))], c * c - d * d),
        zover([int(r1), int(i1)], N),
      ];
      const at = seen.indexOf(String(bad));
      need(at >= 0, "학생의 결과가 두 잘못의 어느 것으로도 나오지 않습니다.");
      // 약분 전의 식도 보였으면 그 잘못대로 계산한 분자와 분모 그대로여야 한다.
      const raw = [
        `\\dfrac{${zt([int(re(top)), int(im(top))])}}{${c * c - d * d}}`,
        `\\dfrac{${zt([int(r1), int(i1)])}}{${N}}`,
      ][at];
      need(
        parts.length === 1
          ? raw === bad
          : parts.length === 2 && parts[0] === raw,
        "약분 전의 식이 학생의 잘못과 맞지 않습니다.",
      );
      // 채점 줄마다: 학생의 결과에 나누는 수를 곱한 값 · 분자와 분모 · 몫
      const q = div(Zs, Ws);
      return res(q, [mul(C(String(bad)), Ws)], [top, n(N)], [q]);
    },
  }),

  /* ── 응용 · 객관식 ──
   * 새로운 것: 분자에 문자 k가 든 나눗셈의 두 부분의 합이 주어진 값이 되는 k를 구한다. 나눗셈을 문자가 든 채로 하고 두
   * 부분을 더해 일차방정식을 세운다. 공개한 응용 객관식은 수만 있는 두 나눗셈의 합과 실수배한 등식이다. */
  spec<Qs>({
    key: "quotient-parts-sum-k",
    format: "객관식",
    difficulty: "응용",
    title: "나눗셈의 두 부분의 합으로 정하는 실수부분",
    ability: "calculation",
    plan: "분모의 허수부분의 부호를 바꾼 수를 분모와 분자에 곱해 두 부분을 k의 식으로 나타내고, 그 합으로 방정식을 세워 k를 구한 뒤 실수부분을 계산한다.",
    why: "문자가 든 채로 나눗셈을 끝까지 해야 두 부분의 합을 k의 일차식으로 쓸 수 있다.",
    concepts: [1, 4],
    pre: [RATIONAL, LINEAR],
    prompt:
      "실수 $k$에 대하여 복소수 $\\dfrac{@}{@}$의 실수부분과 허수부분의 합이 $@$일 때, 이 복소수의 실수부분은?",
    args: [],
    more: {
      domain:
        "(k+mi)/(c+di)에서 m은 절댓값 1~6, c, d는 절댓값 1~4(|c|≠|d|), k는 절댓값 1~12",
      when: "두 부분의 합과 실수부분이 정수이다. 허수부분이 0이면 발문의 합이 그대로 답이 되어 두지 않는다. 오답 넷이 정수로 서로 다르고 보기 다섯이 가까이 모일 때만 둔다.",
      branch: "k가 양수 / k가 음수",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(nonzero(6), nonzero(4), nonzero(4), nonzero(12)).filter(
            ([, c, d]) => Math.abs(c) !== Math.abs(d),
          ),
          "quotient-parts-sum-k",
        ) as Qs[],
      test(...t) {
        if (!isInt(qsSum(t)) || !isInt(qsRe(t)))
          return "합이나 실수부분이 정수가 아님";
        if (qsRe(t) === qsSum(t)) return "허수부분이 0(발문의 합이 답)";
        return ready(qsRe(t), qsWrong(t), t);
      },
      // 갈래는 부호만 가르므로 풀이의 판단이 같다. 같은 판단의 묶음은 다섯 이하로 둔다.
      count: 4,
      // 분자와 분모를 각각 실수배한 것(몫과 주어진 합이 같은 비로 바뀜)은 같은 문항이다.
      twin: (m, c, d, k) => `${dir(k, m)}|${dir(c, d)}`,
      audit(...t) {
        // 인쇄된 분자(문자 k)와 분모로 나눗셈을 하고, 각 잘못의 방정식을 따로 풀어 그 k로 실수부분을 계산한다.
        const [m, c, d, k] = t;
        const z = C(withI("k", m));
        const w = C(zt([c, d]));
        const S = qsSum(t);
        const q = div(z, w);
        if (root1(minus(plus(re(q), im(q)), n(S)), "k") !== k)
          return "k가 다시 푼 값과 다름";
        const top = mul(z, conj(w));
        const bad = mul(z, w);
        const [r1, i1] = plusOne(z, conj(w));
        const [N, M] = [c * c + d * d, c * c - d * d];
        /** 실수부분의 분자 e에 k를 넣고 분모로 나눈 정수 */
        const atK = (e: Sum, kv: number | null, den: number) => {
          if (kv === null) return "정수가 아님";
          const v = int(put(e, "k", kv));
          return v % den === 0 ? v / den : "정수가 아님";
        };
        const R = atK(re(top), k, N);
        if (R !== qsRe(t)) return "실수부분이 다시 푼 값과 다름";
        const want: Record<string, number | string> = {
          [QS.den]: atK(
            re(top),
            root1(minus(plus(re(top), im(top)), n(S * M)), "k"),
            M,
          ),
          [QS.turn]: atK(
            re(bad),
            root1(minus(plus(re(bad), im(bad)), n(S * N)), "k"),
            N,
          ),
          [QS.re]: S,
          [QS.im]: atK(re(top), root1(minus(im(top), n(S * N)), "k"), N),
          [QS.i2]: atK(r1, root1(minus(plus(r1, i1), n(S * N)), "k"), N),
          [QS.k]: k,
          [QS.imag]: S - R,
        };
        return mismatch(shown(R, qsWrong(t), t), want);
      },
    },
    make(...t) {
      const [m, c, d, k] = t;
      const w: Z = [c, d];
      const N = c * c + d * d;
      const S = qsSum(t);
      const R = K.times(c).plus(m * d);
      const T = P.num(m * c).minus(K.times(d));
      const sum = K.times(c - d).plus(m * (c + d));
      const Rv = qsRe(t);
      return {
        branch: k > 0 ? "k가 양수" : "k가 음수",
        slots: [withI("k", m), zt(w), S],
        answer: `$${Rv}$`,
        steps: [
          `분모와 분자에 $${zt(flip(w))}$를 곱하면 분모는 $${product(w, flip(w))}$이고, 분자는 $(${withI("k", m)})(${zt(flip(w))})=(${R.tex})+(${T.tex})i$이다.`,
          `그러므로 실수부분과 허수부분의 합은 $\\dfrac{${sum.tex}}{${N}}$이고, 이 값이 $${S}$이므로 $${sum.tex}=${S * N}$이다.`,
          `이 식을 풀면 $k=${k}$이다.`,
          `이때 실수부분은 $\\dfrac{${R.tex}}{${N}}=\\dfrac{${k * c + m * d}}{${N}}=${Rv}$이다.`,
        ],
        wrong: placed(Rv, ints(qsWrong(t)), t),
      };
    },
    check([z, w, s]) {
      const q = div(C(String(z)), C(String(w)));
      const k = int(
        rat(only(solve([minus(plus(re(q), im(q)), E(String(s)))], ["k"]))),
      );
      const R = int(put(re(q), "k", k));
      return res(R, eq("k", k));
    },
  }),

  /* ── 응용 · 단답형 ──
   * 새로운 것: z, w를 따로 주지 않고 합과 차를 준다. 두 등식을 변끼리 더하고 빼서 z, w를 구한 뒤 곱한다. 공개한 응용
   * 단답형은 복소수를 미지수로 하는 등식과 곱이 실수가 될 때의 값이다. */
  spec<Dp>({
    key: "product-from-sum-and-difference",
    format: "단답형",
    difficulty: "응용",
    title: "합과 차로 구하는 두 복소수의 곱",
    ability: "calculation",
    plan: "두 등식을 변끼리 더하고 빼서 z, w를 구한 뒤 곱을 전개한다.",
    why: "복소수도 등식의 양변을 더하고 빼서 미지수를 구할 수 있고, 곱은 i²=-1로 정리해야 한다.",
    concepts: [2, 3],
    pre: [SYSTEM, EXPAND],
    prompt:
      "두 복소수 $z$, $w$에 대하여 $z+w=@$, $z-w=@$일 때, $zw$를 $a+bi$ 꼴로 나타내시오. ($a$, $b$는 실수)",
    args: [],
    more: {
      domain: "z, w의 두 부분은 절댓값 1~3",
      when: "z+w와 z-w의 두 부분이 모두 0이 아니다(한 부분이 0이면 더하고 빼는 것이 한 부분만 된다).",
      branch: "곱의 실수부분이 양수 / 곱의 실수부분이 음수 또는 0",
      load: "곱의 두 부분의 절댓값 18 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(3), nonzero(3)) as Dp[],
          "product-from-sum-and-difference",
        ),
      test(...a) {
        const { s, t } = dpParts(a);
        return (!s[0] || !s[1] || !t[0] || !t[1]) && "합이나 차의 한 부분이 0";
      },
      // 갈래는 부호만 가르므로 풀이의 판단이 같다. 같은 판단의 묶음은 다섯 이하로 둔다.
      count: 4,
      // z, w를 바꾼 것, 두 수의 부호를 함께 바꾼 것, 모든 수의 허수부분의 부호를 바꾼 것은 같은 문항이다.
      // 두 수에 함께 실수배 · i배를 건 것도 같다(검토 공통 결정).
      twin: (z0, z1, w0, w1) => {
        const k = (a: number, b: number, c: number, d: number) =>
          `${a},${b}|${c},${d}`;
        const [z, w]: Z[] = [
          [z0, z1],
          [w0, w1],
        ];
        return [
          least(
            ...[
              [z0, z1, w0, w1],
              [z0, -z1, w0, -w1],
              [-z0, -z1, -w0, -w1],
              [-z0, z1, -w0, w1],
            ].flatMap(([a, b, c, d]) => [k(a, b, c, d), k(c, d, a, b)]),
          ),
          least(together([z, w]), together([w, z])),
        ];
      },
    },
    make(...a) {
      const [z, w]: [Z, Z] = [
        [a[0], a[1]],
        [a[2], a[3]],
      ];
      const { s, t } = dpParts(a);
      const p = zmul(z, w);
      return {
        branch:
          p[0] > 0 ? "곱의 실수부분이 양수" : "곱의 실수부분이 음수 또는 0",
        slots: [zt(s), zt(t)],
        answer: `$${zt(p)}$`,
        steps: [
          `두 식을 변끼리 더하면 $2z=${zt(zadd(s, t))}$이므로 $z=${zt(z)}$이다.`,
          `두 식을 변끼리 빼면 $2w=${zt(zsub(s, t))}$이므로 $w=${zt(w)}$이다.`,
          `따라서 $zw=${product(z, w)}$이다.`,
        ],
      };
    },
    check([s, t]) {
      const [a, b] = read(String(s));
      const [c, d] = read(String(t));
      const z: G = [(a + c) / 2, (b + d) / 2];
      const w: G = [(a - c) / 2, (b - d) / 2];
      return res(gs(gmul(z, w)), eq("z", gs(z)), eq("w", gs(w)));
    },
  }),

  /* ── 기본 · 서술형(처음에는 응용 · 서술형에 두었다) ──
   * 새로운 것: z를 a+bi로 놓고 z²+pz=q(실수)의 두 부분을 견주면 허수부분의 식이 «b=0 또는 a=-p/2»로 갈라지고, 실수부분의
   * 식이 그 가운데 한 경우만 남긴다. 공개한 기본 서술형은 두 수의 차와 곱, 분모를 실수로 고치는 까닭이다.
   * 해가 실수인 갈래는 인수분해로 바로 풀려 응용보다 쉽다(HC10202 검토 104 · 106). 표시를 기본으로 옮긴다. */
  spec<[kind: number, m: number, r: number]>({
    key: "square-plus-multiple-is-real",
    format: "서술형",
    difficulty: "기본",
    title: "제곱과 실수배의 합이 실수가 되는 복소수",
    ability: "reasoning",
    plan: "z=a+bi로 놓고 두 부분을 견주어, 허수부분의 식으로 경우를 나누고 실수부분의 식으로 남는 경우를 고른다.",
    why: "허수부분의 식 2b(a+m)=0은 두 경우를 주고, 실수인 a, b가 있는 경우만 답이 된다.",
    concepts: [3, 4],
    pre: [FACTOR, EQUAL],
    prompt:
      "복소수 $z$에 대하여 $z^2@z=@$일 때, $z$를 모두 구하고, 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "z²+2mz=q에서 m은 절댓값 1~4, 해의 두 부분에 쓰는 r은 1~6",
      when: "q가 0이 아니다(r≠|m|). 해가 허수인 갈래는 q=-m²-r², 해가 실수인 갈래는 q=r²-m²이다.",
      branch: "해가 허수 / 해가 실수",
      load: "q의 절댓값 52 이하",
      each: () =>
        spread(
          grid([0, 1], nonzero(4), span(1, 6)),
          "square-plus-multiple-is-real",
        ),
      test: (kind, m, r) => !!kind && r === Math.abs(m) && "q가 0",
      count: 4,
      // (z+m)²=q+m²으로 고치면 m은 평행이동일 뿐이다. 해의 종류와 r이 같으면 같은 문항이다(검토 103 · 105, 104 · 106).
      twin: (kind, _m, r) => `${kind}|${r}`,
      audit(kind, m, r) {
        // 갈래가 해의 종류와 맞는가: (a+m)²=q+m²이 음수이면 b=0인 경우가 없다.
        const q = kind ? r * r - m * m : -m * m - r * r;
        return q + m * m < 0 === !!kind && "갈래와 해의 종류가 다름";
      },
    },
    make(kind, m, r) {
      const p = 2 * m;
      const q = kind ? r * r - m * m : -m * m - r * r;
      const head = `z^2${signed(p)}z`;
      const sols: Z[] = kind
        ? [
            [-m + r, 0],
            [-m - r, 0],
          ]
        : [
            [-m, r],
            [-m, -r],
          ];
      const answer = sols.map((s) => `$z=${zt(s)}$`).join(" 또는 ");
      const a1 = `(a${sgn(m)})^2`;
      return {
        branch: kind ? "해가 실수" : "해가 허수",
        slots: [signed(p), q],
        answer,
        steps: [
          "$z=a+bi$ ($a$, $b$는 실수)로 놓는다.",
          [
            `$${head}=(a^2-b^2${sgn(p)}a)+(2ab${sgn(p)}b)i$이다.`,
            "$z=a+bi$로 놓았으나 $z^2$을 바르게 전개하지 못했다.",
            `$${head}=(z${sgn(m)})^2-${m * m}$으로 고쳐 $(z${sgn(m)})^2=${q + m * m}$에서 $z${sgn(m)}$의 값을 구해도 된다.${kind ? ` 우변을 좌변으로 옮겨 인수분해하여 $(z${sgn(m - r)})(z${sgn(m + r)})=0$에서 구해도 된다.` : ""}`,
            "$z^2$의 실수부분을 $a^2+b^2$으로 계산했다.",
          ],
          [
            `우변이 실수이므로 허수부분이 $0$이다. 곧 $2b(a${sgn(m)})=0$이므로 $b=0$ 또는 $a=${-m}$이다.`,
            "허수부분이 $0$임은 썼으나 두 경우로 나누지 않았다.",
            kind
              ? `제곱 꼴이나 인수분해로 풀었다면, $(z${sgn(m)})^2=${q + m * m}$ 또는 두 일차식의 곱이 $0$이라는 식에서 $z$가 될 수 있는 값을 빠짐없이 구해도 된다.`
              : `제곱 꼴로 풀었다면, 제곱한 값이 $${q + m * m}$인 복소수 $z${sgn(m)}$의 값을 빠짐없이 구해도 된다.`,
            kind
              ? `허수부분의 식을 $b$로 나누어 $a=${-m}$인 경우만 보았다.`
              : "허수부분이 $0$이므로 $b=0$으로 놓아 $z$를 실수로만 보았다.",
          ],
          kind
            ? [
                `$a=${-m}$이면 실수부분의 식은 $${-m * m}-b^2=${q}$, 곧 $b^2=${-(q + m * m)}$이 되어 이를 만족하는 실수 $b$는 없다. $b=0$이면 실수부분의 식은 $a^2${sgn(p)}a=${q}$이므로 $${a1}=${r * r}$, $a${sgn(m)}=${r}$ 또는 $a${sgn(m)}=${-r}$이다.`,
                "두 경우로 나누었으나 한 경우가 되지 않는 까닭을 쓰지 않았다.",
                `두 경우를 모두 실수부분의 식에 넣고, 제곱이 음수가 되는 경우를 버려도 된다. 제곱 꼴로 풀었다면 $${q + m * m}$의 부호로 $z${sgn(m)}$의 값이 실수인지 순허수인지 정하고 두 값을 모두 구해도 된다.`,
                `$${a1}=${r * r}$에서 $a${sgn(m)}=${r}$만 구했다.`,
              ]
            : [
                `$b=0$이면 실수부분의 식은 $a^2${sgn(p)}a=${q}$, 곧 $${a1}=${q + m * m}$이 되어 이를 만족하는 실수 $a$는 없다. $a=${-m}$이면 실수부분의 식은 $${-m * m}-b^2=${q}$이므로 $b^2=${r * r}$, $b=${r}$ 또는 $b=${-r}$이다.`,
                "두 경우로 나누었으나 한 경우가 되지 않는 까닭을 쓰지 않았다.",
                `두 경우를 모두 실수부분의 식에 넣고, 제곱이 음수가 되는 경우를 버려도 된다. 제곱 꼴로 풀었다면 $${q + m * m}$의 부호로 $z${sgn(m)}$의 값이 실수인지 순허수인지 정하고 두 값을 모두 구해도 된다.`,
                `$b^2=${r * r}$에서 $b=${r}$만 구했다.`,
              ],
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([c, q]) {
      const [p, Q] = [Number(c), Number(q)];
      const sols: Z[] = [];
      for (let a = -20; a <= 20; a++)
        for (let b = -20; b <= 20; b++)
          if (a * a - b * b + p * a === Q && 2 * a * b + p * b === 0)
            sols.push([a, b]);
      const imag = sols.some(([, b]) => b);
      const order = [...sols].sort((x, y) =>
        imag ? y[1] - x[1] : y[0] - x[0],
      );
      const zz = E("a+bi");
      const f = plus(mul(zz, zz), times(n(p), zz));
      const m = p / 2;
      const last = imag
        ? eq("b^2", order[0][1] ** 2)
        : eq(`(a${sgn(m)})^2`, (order[0][0] + m) ** 2);
      return res(
        order.map((s) => `$z=${zt(s)}$`).join(" 또는 "),
        [f],
        [eq("a", -m)],
        [last],
      );
    },
  }),

  /* ── 심화하 · 객관식 ──
   * 새로운 것: 나눗셈의 결과가 실수라는 조건을 «분자의 허수부분이 0»으로 읽어 z의 두 부분 사이의 관계를 얻고, 두 부분의
   * 합으로 z를 정한 뒤 다른 수와 곱한다. 공개한 심화하 객관식은 삼차식의 값과 세 결과의 종류이다. */
  spec<Rq>({
    key: "real-quotient-then-product",
    format: "객관식",
    difficulty: "심화하",
    title: "나눈 결과가 실수인 복소수와 다른 수의 곱",
    ability: "reasoning",
    plan: "나눗셈의 분자의 허수부분이 0이라는 식과 두 부분의 합의 식을 연립해 z를 구하고, 다른 수와 곱한다.",
    why: "나눈 결과가 실수이면 분모를 실수로 고친 분자의 허수부분이 0이어야 한다.",
    concepts: [1, 4],
    pre: [SYSTEM, RATIONAL],
    prompt:
      "복소수 $z$에 대하여 $\\dfrac{z}{@}$는 실수이고 $z$의 실수부분과 허수부분의 합은 $@$이다. $z(@)$의 실수부분은?",
    args: [],
    more: {
      domain:
        "z=λ(p+qi)에서 λ는 절댓값 1~4, p, q는 절댓값 1~3(p+q≠0), 곱하는 수 r+ti의 두 부분은 절댓값 1~3",
      when: "오답 넷이 정수로 서로 다르고 보기 다섯이 가까이 모일 때만 둔다.",
      branch: "z의 두 부분의 부호가 같음 / z의 두 부분의 부호가 다름",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(
            nonzero(4),
            nonzero(3),
            nonzero(3),
            nonzero(3),
            nonzero(3),
          ).filter(([, p, q]) => p + q !== 0),
          "real-quotient-then-product",
        ) as Rq[],
      test(...t) {
        const [lam, p, q, r, tt] = t;
        return ready(lam * (p * r - q * tt), rqWrong(t), t);
      },
      // 갈래는 부호만 가르므로 풀이의 판단이 같다. 같은 판단의 묶음은 다섯 이하로 둔다.
      count: 4,
      // 나누는 수를 실수배한 것은 z가 같다. 모든 수의 허수부분의 부호를 바꾼 것도 같은 문항으로 본다.
      twin: (lam, p, q, r, t) =>
        least(
          `${lam * p},${lam * q}|${r},${t}`,
          `${lam * p},${-lam * q}|${r},${-t}`,
        ),
      audit(...t) {
        // 인쇄된 수로 연립방정식을 세워 z를 구하고, 각 잘못을 따로 계산한다.
        const [lam, p, q, r, tt] = t;
        const [w1, w2] = [C(zt([p, q])), C(zt([r, tt]))];
        const s = lam * (p + q);
        const Zs = E("a+bi");
        const both = (e: Sum) => {
          try {
            const [a, b] = solve(
              [e, minus(plus(E("a"), E("b")), n(s))],
              ["a", "b"],
            ).map((v) => int(rat(v)));
            return plus(n(a), times(n(b), I));
          } catch {
            return null;
          }
        };
        const z = both(im(mul(Zs, conj(w1))));
        if (!z) return "z가 정수가 아님";
        const f = mul(z, w2);
        if (int(re(f)) !== lam * (p * r - q * tt))
          return "정답이 다시 계산한 값과 다름";
        const z1 = both(re(mul(Zs, conj(w1))));
        const z5 = both(im(mul(Zs, w1)));
        return mismatch(shown(int(re(f)), rqWrong(t), t), {
          [RQ.im]: int(im(f)),
          [RQ.i2]: int(plusOne(z, w2)[0]),
          [RQ.z]: int(re(z)),
          [RQ.re]: z1 ? int(re(mul(z1, w2))) : "정수가 아님",
          [RQ.turn]: z5 ? int(re(mul(z5, w2))) : "정수가 아님",
        });
      },
    },
    make(...t) {
      const [lam, p, q, r, tt] = t;
      const [w1, w2, z]: [Z, Z, Z] = [
        [p, q],
        [r, tt],
        [lam * p, lam * q],
      ];
      const s = lam * (p + q);
      const N = p * p + q * q;
      const imText = B.times(p).minus(A.times(q)).tex;
      const ans = lam * (p * r - q * tt);
      return {
        branch:
          p * q > 0 ? "z의 두 부분의 부호가 같음" : "z의 두 부분의 부호가 다름",
        slots: [zt(w1), s, zt(w2)],
        answer: `$${ans}$`,
        steps: [
          `$z=a+bi$ ($a$, $b$는 실수)로 놓으면 $\\dfrac{z}{${zt(w1)}}=\\dfrac{(a+bi)(${zt(flip(w1))})}{${N}}$이고, 분자의 허수부분은 $${imText}$이다.`,
          `이 수가 실수이므로 $${imText}=0$이고, 두 부분의 합에서 $a+b=${s}$이다.`,
          `두 식을 연립하면 $a=${lam * p}$, $b=${lam * q}$이므로 $z=${zt(z)}$이다.`,
          `따라서 $z(${zt(w2)})=${product(z, w2)}$이므로 실수부분은 $${ans}$이다.`,
        ],
        wrong: placed(ans, ints(rqWrong(t)), t),
      };
    },
    check([w1, s, w2]) {
      const Zs = E("a+bi");
      const [a, b] = solve(
        [
          im(mul(Zs, conj(C(String(w1))))),
          minus(plus(E("a"), E("b")), E(String(s))),
        ],
        ["a", "b"],
      ).map((v) => int(rat(v)));
      const z = plus(n(a), times(n(b), I));
      return res(int(re(mul(z, C(String(w2))))), eq("a", a), eq("b", b));
    },
  }),

  /* ── 심화하 · 단답형 ──
   * 새로운 것: z와 «실수를 z로 나눈 수»를 더하거나 뺀 수의 종류로 z의 실수부분을 정한다. 실수가 될 조건은 한 경우, 순허수가
   * 될 조건은 «a=0 또는 …» 두 경우로 갈린다. 공개한 심화하 단답형은 잘못한 계산의 되돌림과 두 미지수의 연립이다. */
  spec<[form: number, m: number, k: number]>({
    key: "number-and-reciprocal-kind",
    format: "단답형",
    difficulty: "심화하",
    title: "복소수와 그 수로 나눈 수의 합과 차의 종류",
    ability: "reasoning",
    plan: "실수를 z로 나눈 수를 분모를 실수로 고쳐 쓰고, 합이나 차의 두 부분을 a의 식으로 나타내어 조건을 푼다.",
    why: "실수가 될 조건은 허수부분이 0, 순허수가 될 조건은 실수부분이 0이고 허수부분이 0이 아닌 것이며, 식을 묶으면 경우가 갈린다.",
    concepts: [1, 4],
    pre: [RATIONAL, KINDS],
    prompt: [
      "복소수 $z$의 실수부분이 $@$이고 $z+\\dfrac{@}{z}$가 실수일 때, $z$를 모두 구하시오.",
      "실수 $a$에 대하여 $z=@$이고 $z-\\dfrac{@}{z}$가 순허수일 때, 복소수 $z$를 모두 구하시오.",
    ],
    args: [],
    more: {
      domain: "z=a+mi에서 m은 절댓값 1~5, 나누어지는 실수 p=k²+m²(k는 1~7)",
      when: "p가 60 이하이다.",
      branch: "합이 실수 / 차가 순허수",
      load: "p 60 이하",
      each: () =>
        spread(
          grid([0, 1], nonzero(5), span(1, 7)),
          "number-and-reciprocal-kind",
        ),
      test: (_form, m, k) => k * k + m * m > 60 && "p가 큼",
      count: 4,
      // m의 부호를 바꾼 것(모든 수의 허수부분의 부호를 바꿈)은 같은 문항이다.
      twin: (form, m, k) => `${form}|${Math.abs(m)}|${k}`,
    },
    make(form, m, k) {
      const p = k * k + m * m;
      // 합이 실수인 갈래는 실수부분을 주고 허수부분을 a로 놓는다(z=m+ai). 허수부분의 식이 a(a²-k²)=0으로 묶여 «a=0
      // 또는 a²=k²» 두 경우로 갈린다(HC10202 검토 139 · 141 — 문자가 실수부분에 있으면 a²=k² 하나뿐이었다). 발문에
      // «m+ai»를 쓰면 a의 부호를 바꾸어도 답의 모음이 같아(변조가 지나감) 실수부분만 준다.
      const zText = form ? withI("a", m) : `${m}+ai`;
      const cText = form ? withI("a", -m) : `${m}-ai`;
      const den = `a^2+${m * m}`;
      const head = `\\dfrac{${p}}{z}=\\dfrac{${p}(${cText})}{(${zText})(${cText})}=\\dfrac{${p}(${cText})}{${den}}`;
      const values = [-k, 0, k];
      const zs = values
        .map((a) => `$z=${zt(form ? [a, m] : [m, a])}$`)
        .join(" 또는 ");
      return {
        branch: form ? "차가 순허수" : "합이 실수",
        form,
        slots: [form ? zText : m, p],
        answer: zs,
        steps: form
          ? [
              `$${head}$이다.`,
              `$z-\\dfrac{${p}}{z}$의 실수부분은 $a-\\dfrac{${p}a}{${den}}=\\dfrac{a(a^2-${k * k})}{${den}}$이다.`,
              `순허수이므로 실수부분이 $0$이다. 분모는 양수이므로 $a=0$ 또는 $a^2=${k * k}$이다.`,
              `이때 허수부분은 $a=0$이면 $${ratio2(m * m + p, m)}$, $a^2=${k * k}$이면 $${2 * m}$으로 모두 $0$이 아니다.`,
              `따라서 ${either("a", values)}이므로 ${zs}이다.`,
            ]
          : [
              `$z=${zText}$ ($a$는 실수)로 놓으면 $${head}$이다.`,
              `$z+\\dfrac{${p}}{z}$의 허수부분은 $a-\\dfrac{${p}a}{${den}}=\\dfrac{a(a^2-${k * k})}{${den}}$이다.`,
              `실수이므로 허수부분이 $0$이다. 분모는 양수이므로 $a=0$ 또는 $a^2=${k * k}$이다.`,
              `세 경우 모두 $z$의 실수부분이 $${m}$이어서 $z\\ne 0$이므로 $\\dfrac{${p}}{z}$를 생각할 수 있다.`,
              `따라서 ${either("a", values)}이므로 ${zs}이다.`,
            ],
      };
    },
    check([zText, p], form) {
      const found: Z[] = [];
      // 합이 실수인 꼴은 발문이 실수부분만 준다.
      const zs = form ? String(zText) : `${zText}+ai`;
      for (let a = -30; a <= 30; a++) {
        const z = put(C(zs), "a", a);
        const r = div(n(Number(p)), z);
        const f = form ? minus(z, r) : plus(z, r);
        if (form ? isNil(re(f)) && !isNil(im(f)) : isNil(im(f)))
          found.push([int(re(z)), int(im(z))]);
      }
      const big = form
        ? Math.max(...found.map(([a]) => a))
        : Math.max(...found.map(([, a]) => a));
      return res(
        found.map((z) => `$z=${zt(z)}$`).join(" 또는 "),
        eq("a^2", big ** 2),
      );
    },
  }),

  /* ── 심화하 · 서술형 ──
   * 새로운 것: z²이 순허수라는 조건을 두 부분의 식으로 풀면 «b=a 또는 b=-a»로 갈리고, 다른 수와 곱한 실수부분의 조건이 각
   * 경우의 a를 정한다. 곱하는 수의 두 부분의 절댓값이 같으면 한 경우는 실수부분이 늘 0이 되어 해가 없다. 공개한 심화하
   * 서술형은 거듭제곱의 실수부분과 등식의 두 미지수이다. */
  spec<[c: number, d: number, e: number]>({
    key: "pure-square-linear",
    format: "서술형",
    difficulty: "심화하",
    title: "제곱이 순허수이고 곱의 실수부분이 주어진 복소수",
    ability: "reasoning",
    plan: "z=a+bi로 놓고 z²이 순허수일 조건에서 b=a 또는 b=-a를 얻은 뒤, 곱의 실수부분의 식으로 경우마다 a를 구한다.",
    why: "순허수가 될 조건은 실수부분이 0이고 허수부분이 0이 아닌 것이며, 실수부분의 식 a²-b²=0은 두 경우로 갈린다.",
    concepts: [3, 4],
    pre: [FACTOR, KINDS],
    prompt:
      "복소수 $z$에 대하여 $z^2$은 순허수이고 $z(@)$의 실수부분은 $@$일 때, $z$를 모두 구하고 그 과정을 서술하시오.",
    args: [],
    more: {
      domain:
        "곱하는 수 c+di의 두 부분은 절댓값 1~4, 실수부분의 값 e는 절댓값 1~24",
      when: "경우마다 구한 a가 0이 아닌 정수이고 절댓값 12 이하이다.",
      branch:
        "두 경우의 a의 부호가 같음 / 두 경우의 a의 부호가 다름 / 한 경우는 해가 없음",
      load: "a의 절댓값 12 이하",
      each: () =>
        spread(grid(nonzero(4), nonzero(4), nonzero(24)), "pure-square-linear"),
      test(c, d, e) {
        const as = [c - d, c + d].filter((k) => k).map((k) => e / k);
        return (
          !as.every((a) => isInt(a) && a && Math.abs(a) <= 12) &&
          "a가 정수가 아니거나 큼"
        );
      },
      // 곱하는 수의 방향이 같으면 e는 z를 같은 배로 바꿀 뿐이어서, 늘린 넷이 실제로는 둘이었다(HC10202 검토 169 · 171,
      // 170 · 172). 해가 없는 경우는 곱하는 수가 1±i의 배수일 때뿐이라 그 갈래는 하나이다. 갈래마다 하나씩 셋을 둔다.
      count: 3,
      // 곱하는 수의 실수배 · 부호 · 켤레 · 두 부분의 맞바꿈(z를 iz̄로 바꿈)은 같은 문항이다. e는 답을 같은 배로 바꿀 뿐이다.
      twin: (c, d) => least(dir(c, d), dir(c, -d), dir(d, c), dir(d, -c)),
    },
    make(c, d, e) {
      const w = zt([c, d]);
      const lin = A.times(c).minus(B.times(d)).tex;
      const [k1, k2] = [c - d, c + d];
      const sols: Z[] = [];
      if (k1) sols.push([e / k1, e / k1]);
      if (k2) sols.push([e / k2, -e / k2]);
      const answer = sols.map((s) => `$z=${zt(s)}$`).join(" 또는 ");
      /** a의 항: `+2a`, `-a` («+(-1)a»를 쓰지 않는다 — HC10202 검토 171) */
      const term = (s: number) =>
        `${s > 0 ? "+" : "-"}${Math.abs(s) === 1 ? "" : Math.abs(s)}a`;
      const caseText = !k1
        ? `$b=a$이면 실수부분은 $${A.times(c).tex}${term(-d)}=0$이 되어 $${e}$가 될 수 없다. $b=-a$이면 $${A.times(k2).tex}=${e}$에서 $a=${e / k2}$이다.`
        : !k2
          ? `$b=a$이면 $${A.times(k1).tex}=${e}$에서 $a=${e / k1}$이다. $b=-a$이면 실수부분은 $${A.times(c).tex}${term(d)}=0$이 되어 $${e}$가 될 수 없다.`
          : `$b=a$이면 $${A.times(k1).tex}=${e}$에서 $a=${e / k1}$이고, $b=-a$이면 $${A.times(k2).tex}=${e}$에서 $a=${e / k2}$이다.`;
      const one = !k1 || !k2;
      // 해가 있는 경우의 답에서 b의 부호만 바꾼 수(흔한 오류의 값)
      const swapped: Z = !k1 ? [e / k2, e / k2] : [e / k1, -e / k1];
      return {
        branch: one
          ? "한 경우는 해가 없음"
          : (e / k1) * (e / k2) > 0
            ? "두 경우의 a의 부호가 같음"
            : "두 경우의 a의 부호가 다름",
        slots: [w, e],
        answer,
        steps: [
          "$z=a+bi$ ($a$, $b$는 실수)로 놓는다.",
          [
            "$z^2=(a^2-b^2)+2abi$이고 순허수이므로 $a^2-b^2=0$, $ab\\ne 0$이다. 곧 $b=a$ 또는 $b=-a$이고 $a\\ne 0$이다.",
            "실수부분이 $0$임은 썼으나 허수부분이 $0$이 아니라는 조건을 쓰지 않았다.",
            "$a^2=b^2$에서 $|a|=|b|$로 놓고 두 부분의 부호가 같은 경우와 다른 경우로 나누어도 된다.",
            "순허수가 될 조건을 허수부분이 $0$인 것으로 보았다.",
          ],
          [
            `$z(${w})$의 실수부분은 $${lin}$이므로 $${lin}=${e}$이다.`,
            `$z(${w})$를 전개했으나 실수부분의 식을 세우지 않았다.`,
            `두 꼴 $z=a+ai$, $z=a-ai$를 먼저 $z(${w})$에 넣어 실수부분을 각각 구해도 된다.`,
            `$i^2$을 $1$로 계산하여 실수부분을 $${A.times(c).plus(B.times(d)).tex}$로 보았다.`,
          ],
          [
            caseText,
            "두 경우로 나누었으나 한 경우만 따졌다.",
            `$z=a(1+i)$, $z=a(1-i)$로 놓고 $z(${w})$의 실수부분을 각각 계산하여 $a$를 구해도 된다.`,
            // b=-a인 경우의 식은 0=e라 z=0이 나올 길이 없다(검토 169 · 171). 값이 달라지는 오류로 적는다.
            one
              ? `해가 없는 경우를 따지지 않고, 해가 있는 경우의 $b$의 부호를 바꾸어 $z=${zt(swapped)}$로 답했다.`
              : "$b=-a$인 경우를 빠뜨렸다.",
          ],
          `구한 $a$는 $0$이 아니므로 $ab\\ne 0$이다.`,
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([w, e]) {
      const [c, d] = read(String(w));
      const E0 = Number(e);
      const sols: Z[] = [];
      for (let a = -40; a <= 40; a++)
        for (let b = -40; b <= 40; b++)
          if (a * a === b * b && a * b && a * c - b * d === E0)
            sols.push([a, b]);
      need(sols.length > 0, "해가 없습니다.");
      const order = [...sols].sort(
        (x, y) => (y[0] === y[1] ? 1 : 0) - (x[0] === x[1] ? 1 : 0),
      );
      const lin = plus(times(n(c), E("a")), times(n(-d), E("b")));
      return res(
        order.map((s) => `$z=${zt(s)}$`).join(" 또는 "),
        [eq("a^2-b^2", 0)],
        [lin],
        order.map((s) => eq("a", s[0])),
      );
    },
  }),

  /* ── 심화중 · 단답형 ──
   * 새로운 것: z, w를 따로 주지 않고 곱과 몫을 준다. 두 등식을 변끼리 곱하면 z²이 나오고, z²을 두 부분으로 견주어 z를 두
   * 개 구한다. 공개한 심화중 단답형은 식의 값과 등식의 미지수이다. */
  spec<[b0: number, b1: number, w0: number, w1: number]>({
    key: "from-product-and-quotient",
    format: "단답형",
    difficulty: "심화중",
    title: "곱과 몫으로 구하는 복소수",
    ability: "reasoning",
    plan: "두 등식을 변끼리 곱해 z²을 구하고, z=x+yi로 놓아 두 부분의 식에서 x, y를 구한다.",
    why: "zw와 z/w를 곱하면 w가 없어져 z²만 남고, 제곱이 같은 복소수는 부호만 다른 두 수이다.",
    concepts: [1, 3, 4],
    pre: [EXPAND, EQUAL],
    prompt:
      "두 복소수 $z$, $w$에 대하여 $zw=@$, $\\dfrac{z}{w}=@$일 때, 복소수 $z$를 모두 구하시오.",
    args: [],
    more: {
      domain: "z/w=B의 두 부분은 절댓값 1~3, w의 두 부분은 절댓값 1~2",
      when: "z=Bw의 두 부분이 모두 0이 아니고, zw의 두 부분의 절댓값이 40 이하이다.",
      branch: "z의 두 부분의 부호가 같음 / z의 두 부분의 부호가 다름",
      load: "zw의 두 부분의 절댓값 40 이하",
      each: () =>
        spread(
          grid(nonzero(3), nonzero(3), nonzero(2), nonzero(2)),
          "from-product-and-quotient",
        ) as [number, number, number, number][],
      test(b0, b1, w0, w1) {
        const z = zmul([b0, b1], [w0, w1]);
        const a = zmul(z, [w0, w1]);
        // z²의 실수부분이 0이면(두 부분의 절댓값이 같으면) 풀이의 식이 0의 제곱이 된다.
        if (Math.abs(z[0]) === Math.abs(z[1])) return "z²의 실수부분이 0";
        return (
          (!z[0] || !z[1] || Math.abs(a[0]) > 40 || Math.abs(a[1]) > 40) &&
          "z나 zw가 맞지 않음"
        );
      },
      count: 4,
      // 답 z의 방향만 남긴다: z를 실수배한 것, 부호를 바꾼 것, 허수부분의 부호를 바꾼 것은 같은 문항이다.
      twin: (b0, b1, w0, w1) => {
        const z = zmul([b0, b1], [w0, w1]);
        return least(dir(z[0], z[1]), dir(z[0], -z[1]));
      },
    },
    make(b0, b1, w0, w1) {
      const [B, w]: [Z, Z] = [
        [b0, b1],
        [w0, w1],
      ];
      const z = zmul(B, w);
      const a = zmul(z, w);
      const f = zmul(a, B);
      const S = z[0] * z[0] + z[1] * z[1];
      const sols: Z[] = [z, [-z[0], -z[1]]].sort((u, v) => v[0] - u[0]) as Z[];
      const answer = sols.map((s) => `$z=${zt(s)}$`).join(" 또는 ");
      return {
        branch:
          z[0] * z[1] > 0
            ? "z의 두 부분의 부호가 같음"
            : "z의 두 부분의 부호가 다름",
        slots: [zt(a), zt(B)],
        answer,
        steps: [
          `두 등식을 변끼리 곱하면 $z^2=(${zt(a)})(${zt(B)})=${zt(f)}$이다.`,
          `$z=x+yi$ ($x$, $y$는 실수)로 놓으면 $x^2-y^2=${f[0]}$, $2xy=${f[1]}$이다.`,
          `두 식을 쓰려고 $(x^2+y^2)^2=(x^2-y^2)^2+(2xy)^2$을 이용한다(양변을 전개하면 같다). 여기에 넣으면 $(x^2+y^2)^2=${wrap(f[0])}^2+${wrap(f[1])}^2=${S * S}$이고 $x^2+y^2\\ge 0$이므로 $x^2+y^2=${S}$이다. 따라서 $x^2=${z[0] * z[0]}$, $y^2=${z[1] * z[1]}$이다.`,
          `$2xy=${f[1]}$${f[1] > 0 ? "이 양수" : "이 음수"}이므로 $x$, $y$의 부호는 ${f[1] > 0 ? "같다" : "다르다"}.`,
          `따라서 ${answer}이다.`,
        ],
      };
    },
    check([a, B]) {
      const f = mul(C(String(a)), C(String(B)));
      const [R, I0] = [int(re(f)), int(im(f))];
      const sols: Z[] = [];
      for (let x = -40; x <= 40; x++)
        for (let y = -40; y <= 40; y++)
          if (x * x - y * y === R && 2 * x * y === I0) sols.push([x, y]);
      need(sols.length === 2, "z가 둘이 아닙니다.");
      const order = [...sols].sort((u, v) => v[0] - u[0]);
      return res(order.map((s) => `$z=${zt(s)}$`).join(" 또는 "), eq("z^2", f));
    },
  }),

  /* ── 심화중 · 서술형 ──
   * 새로운 것: 서로 다른 두 곱의 종류(하나는 실수, 하나는 순허수)에서 일차방정식 두 개를 세워 z를 구하고, 순허수의 «0이
   * 아님»을 끝에서 확인한다. 공개한 심화중 서술형은 거듭제곱의 규칙과 나눗셈의 등식이다. */
  spec<[mu: number, p: number, q: number, r: number, t: number]>({
    key: "two-products-real-and-pure",
    format: "서술형",
    difficulty: "심화중",
    title: "곱 하나는 실수, 다른 곱은 순허수인 복소수",
    ability: "reasoning",
    plan: "z=a+bi로 놓고 첫 곱의 허수부분이 0, 둘째 곱의 실수부분이 0인 두 식을 연립한 뒤, 둘째 곱의 허수부분이 0이 아님을 확인한다.",
    why: "실수가 될 조건은 허수부분이 0, 순허수가 될 조건은 실수부분이 0이고 허수부분이 0이 아닌 것이다.",
    concepts: [3, 4],
    pre: [SYSTEM, KINDS],
    prompt:
      "복소수 $z$에 대하여 $z(@)$는 실수이고 $(z@)(@)$는 순허수일 때, $z$를 구하고 그 과정을 서술하시오.",
    args: [],
    more: {
      domain: "z=μ(p-qi)에서 μ는 절댓값 1~4, p, q, r, t는 절댓값 1~3",
      when: "더하는 수 c=-μ(pr+qt)/r가 0이 아닌 정수이고 절댓값 20 이하이다.",
      branch: "z의 두 부분의 부호가 같음 / z의 두 부분의 부호가 다름",
      load: "더하는 수의 절댓값 20 이하",
      each: () =>
        spread(
          grid(nonzero(4), nonzero(3), nonzero(3), nonzero(3), nonzero(3)),
          "two-products-real-and-pure",
        ) as [number, number, number, number, number][],
      test(mu, p, q, r, t) {
        const c = (-mu * (p * r + q * t)) / r;
        return (!isInt(c) || !c || Math.abs(c) > 20) && "더하는 수";
      },
      count: 4,
      // 곱하는 두 수를 각각 실수배한 것, μ를 바꾼 것(답이 실수배), 모든 수의 허수부분의 부호를 바꾼 것은 같은 문항이다.
      twin: (_mu, p, q, r, t) =>
        least(`${dir(p, q)}|${dir(r, t)}`, `${dir(p, -q)}|${dir(r, -t)}`),
    },
    make(mu, p, q, r, t) {
      const [a, b] = [mu * p, -mu * q];
      const c = (-mu * (p * r + q * t)) / r;
      const [w1, w2] = [zt([p, q]), zt([r, t])];
      const lin1 = A.times(q).plus(B.times(p)).tex;
      const lin2 = A.times(r)
        .minus(B.times(t))
        .plus(r * c).tex;
      const im2 = t * (a + c) + r * b;
      return {
        branch:
          a * b > 0 ? "z의 두 부분의 부호가 같음" : "z의 두 부분의 부호가 다름",
        slots: [w1, signed(c), w2],
        answer: `$z=${zt([a, b])}$`,
        steps: [
          "$z=a+bi$ ($a$, $b$는 실수)로 놓는다.",
          [
            `$z(${w1})$의 허수부분은 $${lin1}$이고, 실수이므로 $${lin1}=0$이다.`,
            `$z(${w1})$를 전개했으나 허수부분이 $0$이라는 식을 세우지 않았다.`,
            `$z(${w1})=k$ ($k$는 실수)로 놓고 $z=\\dfrac{k}{${w1}}$를 $k$로 나타내도 된다.`,
            "실수가 될 조건을 실수부분이 $0$인 것으로 보았다.",
          ],
          [
            `$(z${signed(c)})(${w2})$의 실수부분은 $${lin2}$이고, 순허수이므로 $${lin2}=0$이다.`,
            `$(z${signed(c)})(${w2})$를 전개했으나 실수부분이 $0$이라는 식을 세우지 않았다.`,
            "$z$를 $k$로 나타낸 식을 넣어 실수부분이 $0$인 식을 세워도 된다.",
            "순허수가 될 조건을 허수부분이 $0$인 것으로 보았다.",
          ],
          // 발문의 «순허수»에는 허수부분이 0이 아님까지 든다. 그 확인을 이 기준에 넣는다(HC10202 검토 217~220).
          [
            `두 식을 연립하면 $a=${a}$, $b=${b}$이다. 이때 $(z${signed(c)})(${w2})$의 허수부분은 $${im2}$로 $0$이 아니므로 순허수이다.`,
            "두 값을 구했으나 둘째 곱의 허수부분이 $0$이 아님을 확인하지 않았다.",
            "$k$의 값을 먼저 구한 뒤 $z$를 구하고, 둘째 곱에 넣어 허수부분이 $0$이 아님을 확인해도 된다.",
            "두 식을 더하거나 뺄 때 상수항의 부호를 틀렸다.",
          ],
          `따라서 $z=${zt([a, b])}$이다.`,
        ],
      };
    },
    check([w1, c, w2]) {
      const Zs = E("a+bi");
      const e1 = im(mul(Zs, C(String(w1))));
      const g = mul(plus(Zs, n(Number(c))), C(String(w2)));
      const e2 = re(g);
      const [a, b] = solve([e1, e2], ["a", "b"]).map((v) => int(rat(v)));
      need(!isNil(put(put(im(g), "a", a), "b", b)), "둘째 곱이 0이 됩니다.");
      return res(`$z=${zt([a, b])}$`, [e1], [e2], [eq("a", a), eq("b", b)]);
    },
  }),

  /* ── 심화상 · 객관식 (1) ──
   * 새로운 것: 나눈 몫의 두 부분이 자연수라는 조건을 «몫 u+vi를 곱해 되돌린 식»으로 바꾸어, a, b의 범위를 u, v의 부등식으로
   * 옮겨 센다. 공개한 심화상 객관식은 i의 거듭제곱이 아닌 등식의 해의 개수이다. */
  spec<[c: number, d: number, M: number, K: number]>({
    key: "natural-quotient-pairs",
    format: "객관식",
    difficulty: "심화상",
    title: "몫의 두 부분이 자연수가 되는 순서쌍의 개수",
    ability: "reasoning",
    plan: "몫을 u+vi로 놓아 a+bi=(u+vi)(c+di)로 되돌리고, a, b의 범위를 u, v의 부등식으로 옮겨 v마다 u를 센다.",
    why: "몫의 두 부분이 자연수인 경우는 자연수 u, v로 a+bi=(u+vi)(c+di)인 경우와 같다.",
    concepts: [1, 3, 4],
    pre: [INEQUALITY, EQUAL],
    prompt:
      "$a\\le @$, $b\\le @$인 두 자연수 $a$, $b$에 대하여 $\\dfrac{a+bi}{@}$의 실수부분과 허수부분이 모두 자연수가 되도록 하는 순서쌍 $(a,\\,b)$의 개수는?",
    args: [],
    more: {
      domain:
        "나누는 수 c+di의 두 부분은 1~6(c≠d, 서로소), a의 범위 M과 b의 범위 K는 8~30(M≠K)",
      when: "개수가 2 이상이다. M, K를 하나 늘리거나 나누는 수의 허수부분의 부호를 바꾸면 개수가 바뀐다. 오답 넷이 서로 다르고 보기 다섯이 가까이 모일 때만 둔다.",
      branch:
        "나누는 수의 허수부분이 1 / 실수부분이 더 크고 허수부분이 2 이상 / 허수부분이 더 큼",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(
          grid(span(1, 6), span(1, 6), span(8, 30), span(8, 30)).filter(
            ([c, d, M, K]) => c !== d && gcd(c, d) === 1 && M !== K,
          ),
          "natural-quotient-pairs",
        ),
      test(c, d, M, K) {
        const { count, rows } = latticeOf(c, d, M, K);
        if (count < 2) return "개수가 적음";
        // 해설은 v=1부터 끝 행까지 빈 행이 없고, 끝 다음 v에서 b의 범위가 u를 막는다고 쓴다.
        const vEnd = rows[rows.length - 1].v + 1;
        if (rows.some((r, i) => r.v !== i + 1)) return "중간에 빈 행";
        if (
          Math.floor((K - c * vEnd) / d) >=
          Math.max(1, Math.ceil((1 + d * vEnd) / c))
        )
          return "끝 행의 까닭이 b의 범위가 아님";
        // 범위를 하나 늘리거나 나누는 수의 허수부분의 부호를 바꾸어도 개수가 같으면 그 수가 답을 정하지 않는다.
        if (
          latticeOf(c, d, M + 1, K).count === count ||
          latticeOf(c, d, M, K + 1).count === count
        )
          return "범위가 답을 정하지 않음";
        if (conjCount(c, d, M, K) === count)
          return "허수부분의 부호가 답을 정하지 않음";
        return ready(count, latticeWrong(c, d, M, K), [c, d, M, K]);
      },
      // 정답 자리가 둘셋뿐이라 정답 번호가 겹치지 않는 데까지 갈래마다 하나, 셋에서 멈춘다.
      count: 3,
      // 범위 M, K만 다른 것은 같은 문항이다(나누는 수만 남긴다).
      twin: (c, d) => `${c},${d}`,
      audit(c, d, M, K) {
        // a, b를 직접 돌려 각 잘못대로 센다.
        const N = c * c + d * d;
        const cnt = (
          ok: (x: number, y: number, a: number, b: number) => boolean,
          lo = 1,
          hi = M,
          bTop = K,
        ) => {
          let k = 0;
          for (let a = lo; a <= hi; a++)
            for (let b = 1; b <= bTop; b++) {
              const [x, y] = [a * c + b * d, b * c - a * d];
              if (x % N === 0 && y % N === 0 && ok(x / N, y / N, a, b)) k++;
            }
          return k;
        };
        const right = cnt((u, v) => u >= 1 && v >= 1);
        if (right !== latticeOf(c, d, M, K).count)
          return "개수가 다시 센 값과 다름";
        let turn = 0;
        for (let a = 1; a <= M; a++)
          for (let b = 1; b <= K; b++) {
            const [x, y] = [a * c - b * d, a * d + b * c];
            if (x > 0 && y > 0 && x % N === 0 && y % N === 0) turn++;
          }
        const wide = (c + d) * (M + K);
        return mismatch(shown(right, latticeWrong(c, d, M, K), [c, d, M, K]), {
          [LA.zero]: cnt((u, v) => u >= 0 && v >= 0),
          [LA.a]: cnt((u, v) => u >= 1 && v >= 1, -wide, M),
          [LA.top]: cnt((u, v) => u >= 1 && v >= 1, 1, wide),
          [LA.turn]: turn,
          [LA.first]: cnt((u, v) => u >= 1 && v === 1),
          [LA.onlyB]: cnt((u, v) => u >= 1 && v >= 1, -wide, wide),
          [LA.strict]: cnt((u, v) => u >= 1 && v >= 1, 1, M - 1, K - 1),
        });
      },
    },
    make(c, d, M, K) {
      const { rows, count } = latticeOf(c, d, M, K);
      const w = zt([c, d]);
      const cu = P.v("u").times(c).minus(P.v("v").times(d)).tex;
      const du = P.v("u").times(d).plus(P.v("v").times(c)).tex;
      const vEnd = rows[rows.length - 1].v + 1;
      // 하나뿐인 경우는 «4 이상 4 이하»로 쓰지 않는다(HC10202 검토 225 · 226).
      const per = rows
        .map((r) =>
          r.lo === r.hi
            ? `$v=${r.v}$이면 $u=${r.lo}$뿐이므로 $1$개`
            : `$v=${r.v}$이면 $u$는 $${r.lo}$ 이상 $${r.hi}$ 이하로 $${r.hi - r.lo + 1}$개`,
        )
        .join(", ");
      // 끝의 경우를 버리는 까닭(검토 225~227): a≥1이 주는 u의 아래 끝과 b≤K가 주는 위 끝이 엇갈린다.
      const loEnd = Math.max(1, Math.ceil((1 + d * vEnd) / c));
      const hiEnd = Math.floor((K - c * vEnd) / d);
      const terms = rows.map((r) => r.hi - r.lo + 1);
      return {
        branch:
          d === 1
            ? "나누는 수의 허수부분이 1"
            : c > d
              ? "실수부분이 더 크고 허수부분이 2 이상"
              : "허수부분이 더 큼",
        slots: [M, K, w],
        answer: `$${count}$`,
        steps: [
          `$\\dfrac{a+bi}{${w}}=u+vi$ ($u$, $v$는 자연수)로 놓으면 $a+bi=(u+vi)(${w})=(${cu})+(${du})i$이므로 $a=${cu}$, $b=${du}$이다.`,
          `$a$는 $${M}$ 이하, $b$는 $${K}$ 이하의 자연수이므로 $1\\le ${cu}\\le ${M}$, $${du}\\le ${K}$이다.`,
          `${per}이다.`,
          `$v=${vEnd}$이면 $${cu}\\ge 1$에서 $u\\ge ${loEnd}$이어야 하는데 $${du}\\le ${K}$에서 $u\\le ${hiEnd}$이어야 하므로 $u$가 없다. $v$가 커질수록 앞의 아래 끝은 커지고 뒤의 위 끝은 작아지므로, $v\\ge ${vEnd}$이면 조건을 만족하는 $u$가 없다.`,
          terms.length > 1
            ? `따라서 순서쌍의 개수는 $${terms.join("+")}=${count}$이다.`
            : `따라서 순서쌍의 개수는 $${count}$이다.`,
        ],
        wrong: placed(count, ints(latticeWrong(c, d, M, K)), [c, d, M, K]),
      };
    },
    check([M, K, w]) {
      const [top, bTop] = [Number(M), Number(K)];
      const [c, d] = read(String(w));
      const N = c * c + d * d;
      const byV = new Map<number, number>();
      for (let a = 1; a <= top; a++)
        for (let b = 1; b <= bTop; b++) {
          const [x, y] = [a * c + b * d, b * c - a * d];
          if (x > 0 && y > 0 && x % N === 0 && y % N === 0)
            byV.set(y / N, (byV.get(y / N) ?? 0) + 1);
        }
      const counts = [...byV].sort((u, v) => u[0] - v[0]).map(([, k]) => k);
      return res(
        counts.reduce((s, k) => s + k, 0),
        ...counts.map((k) => n(k)),
      );
    },
  }),

  /* ── 심화상 · 객관식 (2) ──
   * 새로운 것: 자연수를 a+bi로 나눈 몫의 두 부분이 정수일 조건을 «a, b의 최대공약수 g와 서로소인 a', b'»으로 바꾸어
   * g(a'²+b'²)이 그 수의 약수인 경우로 센다. 위의 구조는 몫을 놓고 되돌리는 것이고, 이것은 나누어떨어짐을 약수로 바꾼다. */
  spec<[n0: number]>({
    key: "integer-quotient-of-natural",
    format: "객관식",
    difficulty: "심화상",
    title: "자연수를 나눈 몫의 두 부분이 정수가 되는 순서쌍의 개수",
    ability: "reasoning",
    plan: "분모를 실수로 고쳐 a²+b²이 na와 nb를 모두 나누는 조건으로 바꾸고, 최대공약수를 뽑아 약수의 개수로 센다.",
    why: "a=ga', b=gb'(a', b'은 서로소)이면 a²+b²=g²(a'²+b'²)이고, 두 나누어떨어짐은 g(a'²+b'²)이 n을 나누는 것과 같다.",
    concepts: [1, 4],
    pre: [DIVISOR, RATIONAL],
    prompt:
      "두 자연수 $a$, $b$에 대하여 $\\dfrac{@}{a+bi}$의 실수부분과 허수부분이 모두 정수가 되도록 하는 순서쌍 $(a,\\,b)$의 개수는?",
    args: [],
    more: {
      domain: "나누어지는 자연수 n은 4~100",
      when: "개수가 2 이상이다. 오답 넷이 서로 다르고 보기 다섯이 가까이 모일 때만 둔다.",
      branch: "n이 홀수 / n이 4의 배수가 아닌 짝수 / n이 4의 배수",
      load: "보기 사이의 간격 12 이하",
      each: () =>
        spread(grid(span(4, 240)), "integer-quotient-of-natural") as [number][],
      test(n0) {
        const count = gaussOf(n0).length;
        if (count < 2) return "개수가 적음";
        return ready(count, gaussWrong(n0), [n0]);
      },
      // 배수인 n(발문이 실수배)은 막히고, 정답 자리가 둘셋뿐이라 정답 번호가 겹치지 않는 데까지 갈래마다 하나, 셋에서 멈춘다.
      count: 3,
      twin: (n0) => `${n0}`,
      audit(n0) {
        // 최대공약수로 센 개수가 a, b를 직접 돌려 센 개수와 같은가
        const byRows = gaussRows(n0).reduce(
          (s, r) => s + r.pairs.length * r.g,
          0,
        );
        const right = gaussOf(n0);
        if (byRows !== right.length)
          return "약수로 센 개수가 직접 센 개수와 다름";
        // a, b를 직접 돌려 각 잘못대로 센다.
        let [divides, reOnly, each] = [0, 0, 0];
        for (let a = 1; a <= n0; a++)
          for (let b = 1; b <= n0; b++) {
            const s = a * a + b * b;
            if (n0 % s === 0) divides++;
            if ((n0 * a) % s === 0) reOnly++;
          }
        // «g와 a'²+b'²이 각각 약수»: g는 n의 약수를 모두, (a', b')은 서로소인 쌍을 모두 짝짓는다.
        for (let g = 1; g <= n0; g++)
          if (n0 % g === 0)
            for (let a = 1; a * a < n0; a++)
              for (let b = 1; a * a + b * b <= n0; b++)
                if (gcd(a, b) === 1 && n0 % (a * a + b * b) === 0) each++;
        return mismatch(shown(right.length, gaussWrong(n0), [n0]), {
          [GA.divides]: divides,
          [GA.re]: reOnly,
          [GA.half]: right.filter(([a, b]) => a <= b).length,
          [GA.coprime]: right.filter(([a, b]) => gcd(a, b) === 1).length,
          [GA.each]: each,
          [GA.zero]: span(0, n0).reduce(
            (t, a) =>
              t +
              span(0, n0).filter(
                (b) =>
                  (a || b) &&
                  (n0 * a) % (a * a + b * b) === 0 &&
                  (n0 * b) % (a * a + b * b) === 0,
              ).length,
            0,
          ),
        });
      },
    },
    make(n0) {
      const rows = gaussRows(n0);
      const count = gaussOf(n0).length;
      const pairText = (ps: [number, number][]) =>
        ps.map(([a, b]) => `$(${a},\\,${b})$`).join(", ");
      const per = rows
        .map(
          (r) =>
            `$a'^2+b'^2=${r.s}$인 쌍은 ${pairText(r.pairs)}이고, $g$는 $${n0 / r.s}$의 약수 $${r.g}$개이므로 $${r.pairs.length * r.g}$개`,
        )
        .join(", ");
      const terms = rows.map((r) => r.pairs.length * r.g);
      // 버린 약수의 까닭(HC10202 검토 221~223): 서로소인 두 자연수의 제곱의 합이 아니다. 두 제곱의 합이 되더라도 두 수의
      // 최대공약수가 1이 아니면(20=2²+4²) 버린다.
      const kept = new Set(rows.map((r) => r.s));
      const others = span(1, n0).filter((s) => n0 % s === 0 && !kept.has(s));
      const twoSq = (s: number) => {
        for (let a = 1; 2 * a * a <= s; a++) {
          const b = Math.round(Math.sqrt(s - a * a));
          if (b >= a && a * a + b * b === s) return [a, b] as const;
        }
        return null;
      };
      const shared = others
        .map((s) => [s, twoSq(s)] as const)
        .find(([, p]) => p !== null);
      const drop = others.length
        ? `$a'^2+b'^2$이 될 수 있는 $${n0}$의 약수는 ${[...kept].map((s) => `$${s}$`).join(", ")}뿐이다. 나머지 약수(${others.map((s) => `$${s}$`).join(", ")})는 서로소인 두 자연수의 제곱의 합으로 나타낼 수 없다${shared?.[1] ? `($${shared[0]}=${shared[1][0]}^2+${shared[1][1]}^2$처럼 두 제곱의 합이 되더라도 두 수의 최대공약수가 $1$이 아니다)` : ""}.`
        : "";
      return {
        // a=b인 쌍은 2g가 n을 나눌 때 있다: 4의 배수가 아닌 짝수이면 g가 홀수인 것만, 4의 배수이면 짝수인 g도.
        branch:
          n0 % 2
            ? "n이 홀수"
            : n0 % 4
              ? "n이 4의 배수가 아닌 짝수"
              : "n이 4의 배수",
        slots: [n0],
        answer: `$${count}$`,
        steps: [
          `$\\dfrac{${n0}}{a+bi}=\\dfrac{${n0}(a-bi)}{a^2+b^2}$이므로 $a^2+b^2$이 $${n0}a$와 $${n0}b$를 모두 나누어야 한다.`,
          "$a$, $b$의 최대공약수를 $g$로 놓고 $a=ga'$, $b=gb'$ (단, $a'$, $b'$ 사이의 최대공약수는 $1$)이라 하면 $a^2+b^2=g^2(a'^2+b'^2)$이다.",
          `두 조건은 $g(a'^2+b'^2)$이 두 수 $${n0}a'$, $${n0}b'$ 모두의 약수인 것이고, $a'$, $b'$ 사이의 최대공약수가 $1$이므로 $g(a'^2+b'^2)$이 $${n0}$의 약수인 것과 같다.`,
          ...(drop ? [drop] : []),
          `${per}이다.`,
          terms.length > 1
            ? `따라서 순서쌍의 개수는 $${terms.join("+")}=${count}$이다.`
            : `따라서 순서쌍의 개수는 $${count}$이다.`,
        ],
        wrong: placed(count, ints(gaussWrong(n0)), [n0]),
      };
    },
    check([n0]) {
      const v = Number(n0);
      const bySum = new Map<number, number>();
      for (let a = 1; a <= v; a++)
        for (let b = 1; b <= v; b++) {
          const s = a * a + b * b;
          if ((v * a) % s === 0 && (v * b) % s === 0) {
            const g = gcd(a, b);
            const key = s / (g * g);
            bySum.set(key, (bySum.get(key) ?? 0) + 1);
          }
        }
      const counts = [...bySum].sort((u, w) => u[0] - w[0]).map(([, k]) => k);
      return res(
        counts.reduce((s, k) => s + k, 0),
        ...counts.map((k) => n(k)),
      );
    },
  }),

  /* ── 심화상 · 단답형 (1) ──
   * 새로운 것: 제곱의 실수부분 a²-b²=(a+b)(a-b)를 정수의 곱으로 갈라, 두 인수의 홀짝이 같아야 하고 허수부분이 양수이려면
   * |a+b|>|a-b|여야 함을 함께 따져 센다. 공개한 심화상 단답형은 거듭제곱의 주기와 식의 값이다. */
  spec<[R: number]>({
    key: "square-real-part-pairs",
    format: "단답형",
    difficulty: "심화상",
    title: "제곱의 실수부분이 주어진 정수의 순서쌍의 개수",
    ability: "reasoning",
    plan: "a²-b²=(a+b)(a-b)=R에서 두 인수의 짝을 늘어놓고, 홀짝이 같은 짝 가운데 ab>0이 되는 것을 센다.",
    why: "a+b와 a-b는 합이 2a라 홀짝이 같고, 허수부분 2ab가 양수이려면 (a+b)²>(a-b)²이어야 한다.",
    concepts: [3, 4],
    pre: [FACTOR, DIVISOR],
    prompt:
      "두 정수 $a$, $b$에 대하여 $(a+bi)^2$의 실수부분이 $@$이고 허수부분이 양수일 때, 순서쌍 $(a,\\,b)$의 개수를 구하시오.",
    args: [],
    more: {
      domain: "실수부분 R은 절댓값 3~120",
      when: "개수가 2 이상이다.",
      branch: "R이 홀수 / R이 4의 배수",
      load: "R의 절댓값 120 이하",
      each: () =>
        spread(
          grid([...span(-120, -3), ...span(3, 120)]).filter(
            ([R]) => R % 4 !== 2,
          ),
          "square-real-part-pairs",
        ) as [number][],
      test(R) {
        if (factorPairs(R).length < 2) return "개수가 적음";
        // 살필 약수의 짝이 둘뿐이면(-7) 표시보다 쉽다(HC10202 검토 235). 짝이 셋 이상인 R만 둔다.
        const r = Math.abs(R);
        const pairs = span(1, r).filter((d) => d * d <= r && r % d === 0);
        return pairs.length < 3 && "살필 짝이 셋보다 적음";
      },
      count: 4,
      // a, b를 바꾸면 R의 부호만 바뀌고 개수는 같다.
      twin: (R) => `${Math.abs(R)}`,
    },
    make(R) {
      const pairs = factorPairs(R);
      const odd = R % 2 !== 0;
      const list = pairs.map(([s, d]) => `$(${s},\\,${d})$`).join(", ");
      return {
        branch: odd ? "R이 홀수" : "R이 4의 배수",
        slots: [R],
        answer: `$${pairs.length}$`,
        steps: [
          `$(a+bi)^2=(a^2-b^2)+2abi$이므로 $(a+b)(a-b)=${R}$이고 $ab>0$이다.`,
          odd
            ? `$a+b$와 $a-b$는 합이 $2a$이므로 홀짝이 같고, $${R}$이 홀수이므로 두 수는 모두 홀수이다.`
            : `$a+b$와 $a-b$는 합이 $2a$이므로 홀짝이 같고, 곱 $${R}$이 짝수이므로 두 수는 모두 짝수이다.`,
          "$ab=\\dfrac{(a+b)^2-(a-b)^2}{4}>0$이므로 $|a+b|>|a-b|$이다.",
          `이를 만족하는 $(a+b,\\,a-b)$는 ${list}이다.`,
          `따라서 순서쌍 $(a,\\,b)$의 개수는 $${pairs.length}$이다.`,
        ],
      };
    },
    check([R]) {
      const v = Number(R);
      let k = 0;
      for (let a = -Math.abs(v); a <= Math.abs(v); a++)
        for (let b = -Math.abs(v); b <= Math.abs(v); b++)
          if (a * a - b * b === v && a * b > 0) k++;
      return res(k, eq("(a+b)(a-b)", v));
    },
  }),

  /* ── 심화상 · 단답형 (2) ──
   * 새로운 것: z²+pz가 음의 실수일 조건을 «허수부분 b(2a+p)=0»으로 갈라 두 경우마다 실수부분의 부등식을 풀고, 주어진
   * 범위 안의 정수를 센다. 두 경우가 겹치는 점(b=0, a=-p/2)을 한 번만 센다. 위의 구조는 인수의 짝을 세는 것이다. */
  spec<[p: number, M: number]>({
    key: "negative-real-count",
    format: "단답형",
    difficulty: "심화상",
    title: "음의 실수가 되는 복소수의 개수",
    ability: "reasoning",
    plan: "허수부분 b(2a+p)=0에서 b=0 또는 a=-p/2로 나누고, 경우마다 실수부분이 음수인 정수를 범위 안에서 센 뒤 겹치는 것을 뺀다.",
    why: "음의 실수는 허수부분이 0이고 실수부분이 음수인 수이며, 허수부분의 식이 두 경우로 갈린다.",
    concepts: [3, 4],
    pre: [INEQUALITY, KINDS],
    prompt:
      "절댓값이 $@$ 이하인 두 정수 $a$, $b$에 대하여 $z=a+bi$일 때, $z^2@z$가 음의 실수가 되는 $z$의 개수를 구하시오.",
    args: [],
    more: {
      domain: "p는 2~16의 짝수, 범위 M은 2~9(p/2≤M)",
      // p가 홀수이면 둘째 경우가 없어 답이 M에 따라 바뀌지 않거나(M≥p-1) M과 같다(M<p-1). p/2>M이어도 같다.
      when: "p가 짝수이고 p/2≤M이다. 개수가 p, M과 다르다.",
      branch: "첫 경우가 범위에 잘리지 않음 / 첫 경우가 범위에 잘림",
      load: "M 9 이하",
      each: () =>
        spread(
          grid(
            span(1, 8).map((h) => 2 * h),
            span(2, 9),
          ).filter(([p, M]) => p / 2 <= M),
          "negative-real-count",
        ),
      test: (p, M) => {
        const { total } = negCounts(p, M);
        return (total === p || total === M) && "답이 발문의 수와 같음";
      },
      count: 4,
      // 범위 M만 바뀌어 답이 범위만큼 바뀌는 것은 같은 문항이다. 범위가 첫 경우를 자르는지만 가른다.
      twin: (p, M) => `${p}|${M < p - 1}`,
    },
    make(p, M) {
      const { first, second, total } = negCounts(p, M);
      const lo = Math.max(-p + 1, -M);
      const head = `z^2+${p}z`;
      return {
        branch:
          M < p - 1 ? "첫 경우가 범위에 잘림" : "첫 경우가 범위에 잘리지 않음",
        slots: [M, `+${p}`],
        answer: `$${total}$`,
        steps: [
          `$${head}=(a^2-b^2+${p}a)+b(2a+${p})i$이다.`,
          `음의 실수이려면 허수부분이 $0$이므로 $b=0$ 또는 $a=${-p / 2}$이다.`,
          // 이차부등식은 뒤 차시의 도구다. 곱의 부호로 푼다(HC10202 검토 229~232).
          `$b=0$이면 실수부분이 $a^2+${p}a=a(a+${p})<0$이어야 한다. 두 수의 곱이 음수이려면 부호가 달라야 하고, $a<a+${p}$이므로 $a<0$, $a+${p}>0$이다. 곧 $${-p}<a<0$이다.`,
          M < p - 1
            ? `절댓값이 $${M}$ 이하인 정수 $a$는 $${lo}$ 이상 $-1$ 이하로 $${first}$개이다.`
            : `이 범위의 정수 $a$는 모두 절댓값이 $${M}$ 이하이므로 $${first}$개이다.`,
          `$a=${-p / 2}$이면 실수부분은 $${-(p * p) / 4}-b^2<0$으로 늘 음수이다. $b=0$인 것은 앞에서 셌으므로 절댓값이 $${M}$ 이하이고 $0$이 아닌 정수 $b$는 $${second}$개이다.`,
          `따라서 $z$의 개수는 $${first}+${second}=${total}$이다.`,
        ],
      };
    },
    check([M, c]) {
      const [top, p] = [Number(M), Number(String(c).replace("+", ""))];
      // b=0인 것과 b≠0인 것을 따로 센다(풀이의 두 경우).
      let [first, second] = [0, 0];
      for (let a = -top; a <= top; a++)
        for (let b = -top; b <= top; b++)
          if (b * (2 * a + p) === 0 && a * a - b * b + p * a < 0) {
            if (b === 0) first++;
            else second++;
          }
      return res(
        first + second,
        ...(second ? [n(first), n(second)] : [n(first)]),
      );
    },
  }),
];
