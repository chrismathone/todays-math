/**
 * HC10403 행렬의 곱셈 — 확장 판 x2의 새 유형(원장님 12-24 «경우의 수와 행렬을 각각 3,000으로»).
 *
 * 유형마다 «결정적인 판단»이 하나씩 다르고(보고서의 유형 표), 한 유형은 열 문항까지다. 갈래는 셋 이상이고 갈래마다
 * 셈의 길이나 경우가 실제로 다르다. `x03extra.ts`의 기준을 그대로 따른다:
 * - 곱의 정의 · 곱할 수 있는 크기 · 한 번씩 곱해 나가는 거듭제곱 · 표의 곱만 쓴다. 단위행렬 · 교환법칙 · 결합법칙 ·
 *   분배법칙 · 영행렬이 되는 곱 · 되풀이되는 거듭제곱(HC10404)과 역행렬 · 행렬식(과목 밖)은 쓰지 않는다. 세 행렬의 곱은
 *   괄호의 차례대로 계산한다.
 * - 앞 단원의 판단을 쓰는 유형은 그 판단 없이 풀리는 수(특수한 경우)를 거른다.
 * - 검산(check)은 발문의 글만 읽고 다른 길로 구한다. 행렬은 성분을 직접 곱한다(`check.ts`).
 */
import { E, coef, degree, eq, int, minus, need, plus, put, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, readM } from "./check";
import { frT, linT, mat, wrongs } from "./kit";
import { polyT } from "./m03c";
import { DISCRIMINANT, QUAD_INEQUALITY, VIETA } from "./names";
import { draw, mismatch, span } from "./xkit";

/** 모든 실수에서 성립하는 이차부등식(HC10228) */
const ALWAYS = "h1-02-28-c1";
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const isSquare = (v: number) => v >= 0 && Number.isInteger(Math.sqrt(v));

/* ── 심화중 · 단답형: 모든 실수 x에 대하여 양수인 곱의 성분 ──────────────── */

/** k의 일차식 uk+v의 글 */
const kT = (u: number, v: number) => linT([u, 0, v], "k");
/** x의 거듭제곱 앞에 놓는 k의 일차식. 항이 둘이면 괄호로 싼다. */
const coefT = (u: number, v: number, power: string) => {
  if (!u) return v === 1 ? power : v === -1 ? `-${power}` : `${v}${power}`;
  if (!v) return `${u === 1 ? "" : u === -1 ? "-" : u}k${power}`;
  return `(${kT(u, v)})${power}`;
};
const plusT = (t: string) => (t.startsWith("-") ? t : `+${t}`);
/** p=(uk+v)x²+(mk+n)x+d의 글 */
const pT = (u: number, v: number, m: number, n: number, d: number) =>
  `${coefT(u, v, "x^2")}${plusT(coefT(m, n, "x"))}${plusT(`${d}`)}`;
/** k의 이차식의 두 근이 유리수이면 [작은 근, 큰 근] */
function roots(a2: number, a1: number, a0: number): [number, number] | undefined {
  const disc = a1 * a1 - 4 * a2 * a0;
  if (!isSquare(disc) || disc === 0) return undefined;
  const s = Math.sqrt(disc);
  return [(-a1 - s) / (2 * a2), (-a1 + s) / (2 * a2)];
}
/** 모든 실수 x에 대하여 ax²+bx+c가 양수(strict) · 0 이상인가 */
const always = (a: number, b: number, c: number, strict: boolean) =>
  a === 0 ? b === 0 && (strict ? c > 0 : c >= 0) : a > 0 && (strict ? b * b - 4 * a * c < 0 : b * b - 4 * a * c <= 0);
type QArgs = [number, number, number, number, number, number, number];
/** [u, v, m1, n1, m2, n2, d, strict] → B=(uk+v, m1k+n1; m2k+n2, d) */
const qB = (u: number, v: number, m1: number, n1: number, m2: number, n2: number, d: number) => [
  [kT(u, v), kT(m1, n1)],
  [kT(m2, n2), `${d}`],
];
function qCount(u: number, v: number, m: number, n: number, d: number, strict: boolean) {
  const ks: number[] = [];
  for (let k = -300; k <= 300; k++) if (always(u * k + v, m * k + n, d, strict)) ks.push(k);
  return ks;
}
/** k를 옮기거나(k→k+t) 부호를 바꾸거나(k→-k, x→-x) 전체를 몇 배 한 것을 같은 문항으로 본다. */
function qKey(u: number, v: number, m: number, n: number, d: number, strict: boolean) {
  const out: string[] = [];
  for (const sk of [1, -1])
    for (const sx of [1, -1]) {
      let [U, V, Mm, N] = [u * sk, v, m * sk * sx, n * sx];
      // k를 옮겨 x²의 계수가 0이 되는 k를 0에 두거나(U≠0), x의 계수의 상수항을 0~|M|-1에 둔다.
      if (U) {
        const t = V / U;
        [V, N] = [0, N - Mm * t];
      } else {
        const t = Math.floor(N / Mm);
        N -= Mm * t;
        if (N < 0) N += Math.abs(Mm);
      }
      const g = [U, V, Mm, N, d].reduce((s, x) => gcd(s, x), 0) || 1;
      out.push([U, V, Mm, N, d].map((x) => x / g + 0).join(","));
    }
  return `qp:${strict ? 1 : 0}:${out.sort()[0]}`;
}
const quadPositive = spec({
  key: "product-entry-always-positive",
  format: "단답형",
  difficulty: "심화중",
  title: "모든 실수 x에 대하여 양수인 곱의 성분과 정수 k의 개수",
  ability: "reasoning",
  plan: "괄호의 차례대로 곱해 p를 x의 이차식으로 쓰고, x²의 계수가 0인 경우와 아닌 경우로 나누어 판별식의 부호로 k의 범위를 정한다.",
  why: "곱의 성분을 x의 식으로 정리한 뒤, 모든 실수에서 성립하는 부등식의 조건(최고차항의 계수 · 판별식)과 계수가 0인 경우를 함께 따져야 한다.",
  concepts: [1, 2],
  pre: [ALWAYS, DISCRIMINANT, QUAD_INEQUALITY],
  prompt: `세 행렬 $A=\\begin{pmatrix}x&1\\end{pmatrix}$, $B=@$, $C=\\begin{pmatrix}x\\\\1\\end{pmatrix}$에 대하여 $(AB)C=\\begin{pmatrix}p\\end{pmatrix}$라 하자. 모든 실수 $x$에 대하여 $p$가 @ 되도록 하는 정수 $k$의 개수를 구하시오.`,
  args: [],
  more: {
    domain: "B=(uk+v, m₁k+n₁; m₂k+n₂, d)의 u 0 · ±1, v ±1~6, m₁ · m₂ 0~3(합 1~4), n₁ · n₂ ±1~8, d 1~9, 양수 · 0 이상",
    when: "판별식의 두 근이 유리수이고, 개수가 1~10이다. 0 이상을 묻는 문항은 끝점에 정수가 있어 양수를 묻는 것과 개수가 다르다.",
    branch: "x²의 계수가 수 · 양수 / x²의 계수가 수 · 0 이상 / x²의 계수가 0인 k에서 상수 / x²의 계수가 0인 k에서 일차식",
    load: "B의 성분의 수 9 이하",
    each: () =>
      draw("x03n-always-positive", 60000, [0, 0, 1, -1], span(-6, 6), span(0, 3), span(-8, 8), span(0, 3), span(-8, 8), span(1, 9), [1, 1, 0]).map(
        ([u, v, m1, n1, m2, n2, d, s]) => [u, v, m1, n1, m2, n2, d, s] as [...QArgs, number],
      ),
    test: (u: number, v: number, m1: number, n1: number, m2: number, n2: number, d: number, s: number) => {
      const [m, n] = [m1 + m2, n1 + n2];
      if (!m || (!u && !v) || (!m1 && !n1) || (!m2 && !n2)) return "빈 성분";
      if (!u && v < 0) return "x²의 계수가 음수";
      if (s === 0 && u) return "0 이상은 x²의 계수가 수인 것만";
      const r = roots(m * m, 2 * m * n - 4 * u * d, n * n - 4 * v * d);
      if (!r) return "판별식의 근이 유리수가 아님";
      const ks = qCount(u, v, m, n, d, s === 1);
      if (ks.length < 1 || ks.length > 10) return "개수";
      if (!ks.some((k) => u * k + v !== 0)) return "x²의 계수가 0인 k 하나뿐";
      if (ks.includes(-300) || ks.includes(300)) return "끝이 없음";
      if (s === 0 && ks.length === qCount(u, v, m, n, d, true).length) return "끝점에 정수가 없음";
      return false;
    },
    same: (u: number, v: number, _m1: number, n1: number, m2: number, n2: number, d: number, s: number) => [
      qKey(u, v, _m1 + m2, n1 + n2, d, s === 1),
    ],
    count: 10,
  },
  make(u: number, v: number, m1: number, n1: number, m2: number, n2: number, d: number, s: number) {
    const strict = s === 1;
    const [m, n] = [m1 + m2, n1 + n2];
    const ks = qCount(u, v, m, n, d, strict);
    const B = qB(u, v, m1, n1, m2, n2, d);
    const [a2, a1, a0] = [m * m, 2 * m * n - 4 * u * d, n * n - 4 * v * d];
    const [r1, r2] = roots(a2, a1, a0)!;
    const lt = strict ? "<" : "\\leq ";
    const k0 = u ? -v / u : undefined;
    const lin0 = k0 === undefined ? 0 : m * k0 + n;
    const branch = !u
      ? strict
        ? "x²의 계수가 수 · 양수"
        : "x²의 계수가 수 · 0 이상"
      : lin0 === 0
        ? "x²의 계수가 0인 k에서 상수"
        : "x²의 계수가 0인 k에서 일차식";
    const inner = ks.filter((k) => k !== k0);
    const dT = `(${kT(m, n)})^2-${4 * d}${u ? `(${kT(u, v)})` : `\\times ${v}`}`;
    const steps = [
      `$A$는 $1\\times 2$ 행렬, $B$는 $2\\times 2$ 행렬이므로 $AB=\\begin{pmatrix}${coefT(u, v, "x")}${plusT(kT(m2, n2))}&${coefT(m1, n1, "x")}+${d}\\end{pmatrix}$이고, 이것은 $1\\times 2$ 행렬이다.`,
      `$AB$에 $2\\times 1$ 행렬 $C$를 곱하면 $1\\times 1$ 행렬이고, 그 성분은 $p=(${coefT(u, v, "x")}${plusT(kT(m2, n2))})x${plusT(coefT(m1, n1, "x"))}+${d}$이므로 $p=${pT(u, v, m, n, d)}$이다.`,
      ...(k0 === undefined
        ? []
        : [
            lin0 === 0
              ? `$x^2$의 계수 $${kT(u, v)}$가 $0$인 $k=${k0}$일 때, $x$의 계수도 $${m}\\times ${k0 < 0 ? `(${k0})` : k0}${n < 0 ? n : `+${n}`}=0$이므로 $p=${d}$이고, 모든 실수 $x$에 대하여 $p$가 ${strict ? "양수" : "$0$ 이상"}이다. 따라서 $k=${k0}$은 조건을 만족시킨다.`
              : `$x^2$의 계수 $${kT(u, v)}$가 $0$인 $k=${k0}$일 때, $p=${polyT([lin0, d], "x")}$는 일차식이므로 $x$의 값에 따라 음수가 된다. 따라서 $k=${k0}$은 조건을 만족시키지 않는다.`,
          ]),
      `${u ? `$k\\neq ${k0}$일 때, ` : ""}모든 실수 $x$에 대하여 이차식 $p$가 ${strict ? "양수" : "$0$ 이상"}이려면 $x^2$의 계수가 양수이고, 이차방정식 $p=0$의 판별식 $D$가 $D${strict ? "<" : "\\leq "}0$이어야 한다.`,
      `$D=${dT}=${polyT([a2, a1, a0], "k")}$이고, $${polyT([a2, a1, a0], "k")}${lt}0$을 풀면 $${frT(r1)}${lt}k${lt}${frT(r2)}$이다.`,
      ...(u
        ? [
            `이 범위에서는 $4(${kT(u, v)})\\times ${d}$가 $(${kT(m, n)})^2$보다 커서 $${kT(u, v)}>0$이므로 $x^2$의 계수가 양수라는 조건도 만족시킨다.`,
          ]
        : [`$x^2$의 계수 $${v}$는 양수이다.`]),
      `이 범위의 정수 $k$는 ${inner.map((k) => `$${k}$`).join(", ")}의 $${inner.length}$개이다.`,
      k0 !== undefined && lin0 === 0
        ? `따라서 $k=${k0}$을 더하여 구하는 정수 $k$의 개수는 $${inner.length}+1=${ks.length}$이다.`
        : `따라서 구하는 정수 $k$의 개수는 $${ks.length}$이다.`,
    ];
    return {
      branch,
      slots: [mat(B), strict ? "양수가" : "음이 아닌 수가"],
      answer: `$${ks.length}$`,
      steps,
    };
  },
  check([b, word]) {
    const B = readM(String(b));
    const x = E("x");
    const A = [[x, E("1")]];
    const C = [[x], [E("1")]];
    const p = mMul(mMul(A, B), C)[0][0];
    need(word === "양수가" || word === "음이 아닌 수가", "묻는 말을 읽지 못했습니다.");
    const strict = word === "양수가";
    let count = 0;
    for (let k = -400; k <= 400; k++) {
      const q = put(p, "k", k);
      const [a, bb, c] = [2, 1, 0].map((e) => int(coef(q, "x", e)));
      if (always(a, bb, c, strict)) {
        need(Math.abs(k) < 400, "범위의 끝이 없습니다.");
        count++;
      }
    }
    return res(count, [eq("p", p)]);
  },
});

/* ── 심화하 · 객관식: 곱의 성분의 등식을 만족시키는 실수 x의 값의 합 ──────── */

/** 2×2 행렬 A=(x, a; b, x), B=(x, c; d, e)의 곱을 [x², x, 1]의 계수로 */
type P2 = [number, number, number];
const pAdd = (p: P2, q: P2, k = 1): P2 => [p[0] + k * q[0], p[1] + k * q[1], p[2] + k * q[2]];
/** 성분이 [x², x, 1]의 계수인 두 행렬의 곱. 성분은 x의 일차식이어야 한다. */
function pMul(A: readonly (readonly P2[])[], B: readonly (readonly P2[])[]): P2[][] {
  const t = (p: P2, q: P2): P2 => {
    if (p[0] || q[0]) throw Error("성분은 x의 일차식이어야 합니다.");
    return [p[1] * q[1], p[1] * q[2] + p[2] * q[1], p[2] * q[2]];
  };
  return A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => pAdd(s, t(v, B[k][j])), [0, 0, 0] as P2)));
}
const X: P2 = [0, 1, 0];
const c1 = (v: number): P2 => [0, 0, v];
const esA = (a: number, b: number) => [
  [X, c1(a)],
  [c1(b), X],
];
const esB = (c: number, d: number, e: number) => [
  [X, c1(c)],
  [c1(d), c1(e)],
];
/** 조건: 0 (1, 1)=(2, 2) · 1 (1, 2)=(2, 1) · 2 모든 성분의 합이 s */
const ES_COND = ["d", "o", "s"] as const;
const esEq = (P: P2[][], cond: number, s: number): P2 =>
  cond === 0 ? pAdd(P[0][0], P[1][1], -1) : cond === 1 ? pAdd(P[0][1], P[1][0], -1) : pAdd(P.flat().reduce((u, v) => pAdd(u, v)), c1(s), -1);
/** 학생이 근과 계수의 관계로 구한 «합»(실근인지 보지 않는다). 일차식이면 그 근, 상수이면 없다. */
const vietaSum = ([a2, a1, a0]: P2) => (a2 ? -a1 / a2 : a1 ? -a0 / a1 : undefined);
/** 실근의 합. 실근이 없으면 undefined */
function realSum([a2, a1, a0]: P2): number | undefined {
  if (!a2) return a1 ? -a0 / a1 : undefined;
  const D = a1 * a1 - 4 * a2 * a0;
  return D > 0 ? -a1 / a2 : D === 0 ? -a1 / (2 * a2) : undefined;
}
const ES = {
  ba: "곱하는 순서를 바꾸어 $BA$의 성분으로 등식을 세우고 근과 계수의 관계로 합을 구하였다.",
  rows: "$AB$의 $(i, j)$ 성분을 $A$의 제$i$행과 $B$의 제$j$행을 곱하여 더한 것으로 보고 등식을 세워 근과 계수의 관계로 합을 구하였다.",
  sign: "등식을 바르게 세웠으나 근과 계수의 관계(일차방정식이면 이항)에서 부호를 잘못 써서 합의 부호를 거꾸로 구하였다.",
  prod: "등식을 바르게 세웠으나 근과 계수의 관계에서 두 근의 합 대신 두 근의 곱을 구하였다.",
  twice: "등식을 바르게 세웠으나 중근을 두 근으로 세어 근과 계수의 관계로 합을 구하였다.",
  same: "같은 자리의 성분끼리 곱하여 $AB$로 보고 등식을 세워 근과 계수의 관계로 합을 구하였다.",
  miss: "$AB$의 $(2, 1)$ 성분을 $A$의 제$2$행의 첫째 성분과 $B$의 제$1$열의 첫째 성분의 곱만으로 보고 등식을 세웠다.",
};
function esWrongs(a: number, b: number, c: number, d: number, e: number, cond: number, s: number) {
  const A = esA(a, b);
  const B = esB(c, d, e);
  const P0 = pMul(A, B);
  const f = esEq(P0, cond, s);
  const Bt = B[0].map((_, j) => B.map((r) => r[j]));
  const had = A.map((r, i) => r.map((v, j) => pMul([[v]], [[B[i][j]]])[0][0]));
  const out: Record<string, number | undefined> = {
    [ES.ba]: vietaSum(esEq(pMul(B, A), cond, s)),
    [ES.rows]: vietaSum(esEq(pMul(A, Bt), cond, s)),
    [ES.sign]: f[0] ? f[1] / f[0] : f[2] / f[1],
    [ES.same]: vietaSum(esEq(had, cond, s)),
  };
  // (2, 1) 성분 bx+xd에서 뒤의 곱을 빠뜨린 등식
  if (cond !== 0) out[ES.miss] = vietaSum(esEq([P0[0], [pAdd(P0[1][0], [0, d, 0], -1), P0[1][1]]], cond, s));
  if (f[0] && f[1] * f[1] - 4 * f[0] * f[2] > 0) out[ES.prod] = f[2] / f[0];
  if (f[0] && f[1] * f[1] - 4 * f[0] * f[2] === 0) out[ES.twice] = -f[1] / f[0];
  return out;
}
/** 조건마다의 발문. 합의 조건만 s를 자리로 둔다. */
const ES_PROMPT = [
  `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB$의 $(1, 1)$ 성분과 $(2, 2)$ 성분이 서로 같게 하는 모든 실수 $x$의 값의 합은?`,
  `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB$의 $(1, 2)$ 성분과 $(2, 1)$ 성분이 서로 같게 하는 모든 실수 $x$의 값의 합은?`,
  `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB$의 모든 성분의 합이 $@$이 되게 하는 모든 실수 $x$의 값의 합은?`,
];
function esItem(a: number, b: number, c: number, d: number, e: number, cond: number, s: number, under: number) {
  const A = esA(a, b);
  const B = esB(c, d, e);
  const P = pMul(A, B);
  const f = esEq(P, cond, s);
  const v = realSum(f)!;
  const D = f[1] * f[1] - 4 * f[0] * f[2];
  const pT2 = (p: P2) => polyT(p[0] ? p : p.slice(1), "x");
  const am = [
    [`x`, `${a}`],
    [`${b}`, `x`],
  ];
  const bm = [
    [`x`, `${c}`],
    [`${d}`, `${e}`],
  ];
  const ent = P.map((r) => r.map(pT2));
  const said =
    cond === 0
      ? `$${ent[0][0]}=${ent[1][1]}$에서 $${pT2(f)}=0$`
      : cond === 1
        ? `$${ent[0][1]}=${ent[1][0]}$에서 $${pT2(f)}=0$`
        : `$${P.flat().map(pT2).map((t, i) => (i && !t.startsWith("-") ? `+${t}` : t)).join("")}=${s}$에서 $${pT2(f)}=0$`;
  const w = esWrongs(a, b, c, d, e, cond, s);
  const branch = !f[0] ? "일차방정식" : D > 0 ? "서로 다른 두 실근" : "중근";
  return {
    branch,
    slots: cond === 2 ? [mat(am), mat(bm), s] : [mat(am), mat(bm)],
    form: cond,
    answer: `$${v}$`,
    steps: [
      `$AB$의 성분은 차례로 $(1, 1)$ 성분 $${ent[0][0]}$, $(1, 2)$ 성분 $${ent[0][1]}$, $(2, 1)$ 성분 $${ent[1][0]}$, $(2, 2)$ 성분 $${ent[1][1]}$이다.`,
      `조건에서 ${said}이다.`,
      !f[0]
        ? `이 등식은 $x$에 대한 일차방정식이므로 실수 $x$는 $x=${v}$ 하나뿐이다.`
        : D > 0
          ? `이차방정식 $${pT2(f)}=0$의 판별식을 $D$라 하면 $D=${f[1] < 0 ? `(${f[1]})` : f[1]}^2-4\\times ${f[0] === 1 ? "" : `${f[0]}\\times `}${f[2] < 0 ? `(${f[2]})` : f[2]}=${D}>0$이므로 서로 다른 두 실근을 가진다. 근과 계수의 관계에서 두 실근의 합은 $${v}$이다.`
          : `이차방정식 $${pT2(f)}=0$의 판별식을 $D$라 하면 $D=${f[1] < 0 ? `(${f[1]})` : f[1]}^2-4\\times ${f[0] === 1 ? "" : `${f[0]}\\times `}${f[2] < 0 ? `(${f[2]})` : f[2]}=0$이므로 중근을 가진다. 실수 $x$는 $x=${v}$ 하나뿐이다.`,
      `따라서 구하는 모든 실수 $x$의 값의 합은 $${v}$이다.`,
    ],
    wrong: wrongs(
      v,
      Object.entries(w).flatMap(([why, x]) => (x === undefined ? [] : [[x, why] as const])),
      under,
    ),
  };
}
const entrySumReal = spec({
  key: "entry-equation-real-sum",
  format: "객관식",
  difficulty: "심화하",
  title: "곱의 성분의 등식을 만족시키는 모든 실수 x의 값의 합",
  ability: "reasoning",
  plan: "AB의 성분을 x의 식으로 구해 등식을 세우고, 이차방정식이면 판별식으로 실근을 가린 뒤 근과 계수의 관계를 쓴다.",
  why: "곱의 성분으로 세운 등식이 일차인지 이차인지 보고, 이차이면 판별식으로 서로 다른 두 실근인지 중근인지를 갈라 합을 구해야 한다.",
  concepts: [1],
  pre: [DISCRIMINANT, VIETA],
  prompt: ES_PROMPT,
  args: [],
  more: {
    domain: "A=(x, a; b, x), B=(x, c; d, e)의 a~e ±1~6, 조건 셋((1, 1)=(2, 2) · (1, 2)=(2, 1) · 모든 성분의 합 s ±1~20), 정답 자리 0~4",
    when: "서로 다른 두 실근이면 두 근이 무리수(인수분해로 바로 풀리지 않는다), 중근이면 근이 0이 아니고, 일차방정식이면 근이 정수이다. 잘못대로 계산한 서로 다른 정수 오답이 넷 이상이다.",
    branch: "서로 다른 두 실근 / 중근 / 일차방정식",
    load: "정답 · 오답의 절댓값 30 이하",
    each: () =>
      draw("x03n-entry-real-sum", 40000, ...Array(5).fill(span(-6, 6).filter((v) => v)), span(0, 2), span(-20, 20), span(0, 4)),
    test: (a: number, b: number, c: number, d: number, e: number, cond: number, s: number) => {
      if (cond !== 2 && s !== 1) return "합 조건이 아닌 문항은 s를 하나만";
      const P = pMul(esA(a, b), esB(c, d, e));
      if (P.flat().some((p) => !p[0] && !p[1] && !p[2])) return "0인 성분";
      const f = esEq(P, cond, s);
      if (!f[0] && !f[1]) return "x가 없음";
      const D = f[1] * f[1] - 4 * f[0] * f[2];
      if (f[0] && D < 0) return "실근이 없음";
      if (f[0] && D > 0 && isSquare(D)) return "근이 유리수";
      const v = realSum(f)!;
      if (!Number.isInteger(v) || v === 0 || Math.abs(v) > 30) return "정답";
      if (f[0] && D === 0 && v === 0) return "중근이 0";
      const ws = Object.values(esWrongs(a, b, c, d, e, cond, s)).filter(
        (x): x is number => x !== undefined && Number.isInteger(x) && x !== v && Math.abs(x) <= 30,
      );
      return new Set(ws).size < 4 && "오답이 모자람";
    },
    same: (a: number, b: number, c: number, d: number, e: number, cond: number, s: number) => {
      const f = esEq(pMul(esA(a, b), esB(c, d, e)), cond, s);
      // x를 -x로 바꾼 것(다섯 수의 부호를 함께 바꿈)은 같은 계산이다. 등식이 같으면 같은 문항이다.
      const g = [f, [f[0], -f[1], f[2]]].map((p) => p.map((v) => v + 0).join(",")).sort()[0];
      const h = [[a, b, c, d, e], [-a, -b, -c, -d, -e]].map((p) => p.join(",")).sort()[0];
      return [`ers:${g}`, `erp:${cond},${h}`];
    },
    audit: (a: number, b: number, c: number, d: number, e: number, cond: number, s: number, u: number) => {
      const w = esWrongs(a, b, c, d, e, cond, s);
      try {
        return mismatch(esItem(a, b, c, d, e, cond, s, u), (why) => w[why]);
      } catch (err) {
        return `만들 수 없음: ${(err as Error).message}`;
      }
    },
    count: 10,
  },
  make: (a: number, b: number, c: number, d: number, e: number, cond: number, s: number, u: number) =>
    esItem(a, b, c, d, e, cond, s, u),
  check([a, b, s], form) {
    const P = mMul(readM(String(a)), readM(String(b)));
    const f =
      form === 0
        ? minus(P[0][0], P[1][1])
        : form === 1
          ? minus(P[0][1], P[1][0])
          : minus(
              P.flat().reduce((u, v) => plus(u, v)),
              E(String(s)),
            );
    const [a2, a1, a0] = [2, 1, 0].map((k) => int(coef(f, "x", k)));
    need(degree(f, "x") <= 2, "이차를 넘습니다.");
    let v: number;
    if (!a2) {
      need(a1 !== 0, "x가 없습니다.");
      v = -a0 / a1;
    } else {
      const D = a1 * a1 - 4 * a2 * a0;
      need(D >= 0, "실근이 없습니다.");
      v = D > 0 ? -a1 / a2 : -a1 / (2 * a2);
    }
    need(Number.isInteger(v), "합이 정수가 아닙니다.");
    return res(v, [eq("", f)]);
  },
});

export const x03new: HighSpec[] = [quadPositive, entrySumReal];
