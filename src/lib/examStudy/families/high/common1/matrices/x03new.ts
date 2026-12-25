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
import {
  E,
  coef,
  degree,
  eq,
  int,
  minus,
  need,
  plus,
  put,
  res,
} from "../../check";
import { spec, type HighSpec } from "../../spec";
import { mMul, readM } from "./check";
import { frT, linT, mat, wrongs } from "./kit";
import { polyT } from "./m03c";
import {
  DISCRIMINANT,
  PRODUCT_RULE,
  QUAD_INEQUALITY,
  SUM_RULE,
  VIETA,
} from "./names";
import { draw, mismatch, span } from "./xkit34";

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
function roots(
  a2: number,
  a1: number,
  a0: number,
): [number, number] | undefined {
  const disc = a1 * a1 - 4 * a2 * a0;
  if (!isSquare(disc) || disc === 0) return undefined;
  const s = Math.sqrt(disc);
  return [(-a1 - s) / (2 * a2), (-a1 + s) / (2 * a2)];
}
/** 모든 실수 x에 대하여 ax²+bx+c가 양수(strict) · 0 이상인가 */
const always = (a: number, b: number, c: number, strict: boolean) =>
  a === 0
    ? b === 0 && (strict ? c > 0 : c >= 0)
    : a > 0 && (strict ? b * b - 4 * a * c < 0 : b * b - 4 * a * c <= 0);
/** [u, v, m1, n1, m2, n2, w, d, strict] → B=(uk+v, m1k+n1; m2k+n2, wk+d) */
type QArgs = [number, number, number, number, number, number, number, number];
const qB = (
  u: number,
  v: number,
  m1: number,
  n1: number,
  m2: number,
  n2: number,
  w: number,
  d: number,
) => [
  [kT(u, v), kT(m1, n1)],
  [kT(m2, n2), kT(w, d)],
];
/** p=(uk+v)x²+(mk+n)x+(wk+d)가 모든 실수 x에서 양수(0 이상)인 정수 k */
function qCount(
  u: number,
  v: number,
  m: number,
  n: number,
  w: number,
  d: number,
  strict: boolean,
) {
  const ks: number[] = [];
  for (let k = -300; k <= 300; k++)
    if (always(u * k + v, m * k + n, w * k + d, strict)) ks.push(k);
  return ks;
}
/** 판별식 D=(mk+n)²-4(uk+v)(wk+d)의 k에 대한 계수 [k², k, 1] */
const qDisc = (
  u: number,
  v: number,
  m: number,
  n: number,
  w: number,
  d: number,
): [number, number, number] => [
  m * m - 4 * u * w,
  2 * m * n - 4 * (u * d + v * w),
  n * n - 4 * v * d,
];
const qDv = (D: [number, number, number], k: number) =>
  D[0] * k * k + D[1] * k + D[2];
/**
 * 흔한 잘못(HC10403 검토 5): 판별식의 부등식만 푼 개수, x²의 계수가 0인 k를 아예 빠뜨린 개수, 그 k를 살피지 않고
 * 넣은 개수. 셋 가운데 앞의 것은 언제나, 뒤의 둘 가운데 하나는 정답과 달라야 한다.
 */
function qSlips(
  u: number,
  v: number,
  m: number,
  n: number,
  w: number,
  d: number,
  strict: boolean,
) {
  const D = qDisc(u, v, m, n, w, d);
  const k0 = -v / u;
  const right = qCount(u, v, m, n, w, d, strict);
  let disc = 0;
  for (let k = -300; k <= 300; k++)
    if (strict ? qDv(D, k) < 0 : qDv(D, k) <= 0) disc++;
  const has0 = right.includes(k0);
  return {
    disc,
    miss: right.length - (has0 ? 1 : 0),
    blind: right.length + (has0 ? 0 : 1),
  };
}
/**
 * 정답이 판별식만 푼 개수와 다른 까닭(갈래). 계수가 0인 k에서 상수가 되어 더하는 것, 판별식에 들지만 계수가 0이라
 * 버리는 것, 판별식의 범위에서 계수가 음수라 버리는 것.
 */
function qBranch(
  u: number,
  v: number,
  m: number,
  n: number,
  w: number,
  d: number,
  strict: boolean,
) {
  const D = qDisc(u, v, m, n, w, d);
  const k0 = -v / u;
  const inD = (k: number) => (strict ? qDv(D, k) < 0 : qDv(D, k) <= 0);
  const right = qCount(u, v, m, n, w, d, strict);
  if (right.includes(k0) && !inD(k0))
    return w
      ? "상수항에 k가 듦 · 계수가 0인 k를 더함"
      : "상수항이 수 · 계수가 0인 k를 더함";
  return undefined;
}
/** k를 옮기거나(k→k+t) 부호를 바꾸거나(k→-k, x→-x) 전체를 몇 배 한 것, 등호의 있고 없음만 다른 것을 같은 문항으로 본다(검토 2). */
function qKey(
  u: number,
  v: number,
  m: number,
  n: number,
  w: number,
  d: number,
) {
  const out: string[] = [];
  for (const sk of [1, -1])
    for (const sx of [1, -1]) {
      const [U, Mm, W] = [u * sk, m * sk * sx, w * sk];
      // x²의 계수가 0이 되는 k를 0에 둔다(U=±1).
      const t = v / U;
      const [V, N, Dd] = [0, n * sx - Mm * t, d - W * t];
      const g = [U, V, Mm, N, W, Dd].reduce((s, x) => gcd(s, x), 0) || 1;
      out.push([U, V, Mm, N, W, Dd].map((x) => x / g + 0).join(","));
    }
  return `qp:${out.sort()[0]}`;
}
/**
 * 판별식의 부등식이 같은 문항(검토 2와 같은 뜻 — p는 달라도 계수가 0인 k에서 본 D와 그 k의 상수가 같으면 푸는
 * 일이 같다). k를 옮겨 계수가 0인 k를 0에 두고, k의 부호를 지운다.
 */
function qDKey(
  u: number,
  v: number,
  m: number,
  n: number,
  w: number,
  d: number,
) {
  const k0 = -v / u;
  const [a2, a1, a0] = qDisc(u, v, m, n, w, d);
  // D(k+k0)의 계수
  const sh = [a2, 2 * a2 * k0 + a1, a2 * k0 * k0 + a1 * k0 + a0];
  const g = sh.reduce((s, x) => gcd(s, x), 0) || 1;
  const forms = [sh, [sh[0], -sh[1], sh[2]]].map((c) =>
    c.map((x) => x / g + 0).join(","),
  );
  return `qd:${forms.sort()[0]}:${w * k0 + d}`;
}
/** 판별식이 음수(0 이하)인 범위에서 계수가 0인 k를 뺀 정수 k */
function qInner(
  u: number,
  v: number,
  m: number,
  n: number,
  w: number,
  d: number,
  strict: boolean,
) {
  const D = qDisc(u, v, m, n, w, d);
  const k0 = -v / u;
  const out: number[] = [];
  for (let k = -300; k <= 300; k++)
    if (k !== k0 && (strict ? qDv(D, k) < 0 : qDv(D, k) <= 0)) out.push(k);
  return out;
}
const quadPositive = spec({
  key: "product-entry-always-positive",
  format: "단답형",
  difficulty: "심화중",
  title: "모든 실수 x에 대하여 양수인 곱의 성분과 정수 k의 개수",
  ability: "reasoning",
  plan: "괄호의 차례대로 곱해 p를 x의 이차식으로 쓰고, x²의 계수가 0인 k를 먼저 따로 보아 더하거나 버린 뒤, 나머지 k는 x²의 계수가 양수이고 판별식이 음수(0 이하)인 범위에서 고른다.",
  why: "곱의 성분을 x의 식으로 정리한 뒤, 모든 실수에서 성립하는 부등식의 조건(최고차항의 계수가 양수 · 판별식)을 따져야 하고, 판별식의 부등식이 맞히지 못하는 계수가 0인 k를 따로 보아 더하거나 버려야 한다.",
  concepts: [1, 2],
  pre: [ALWAYS, DISCRIMINANT, QUAD_INEQUALITY],
  prompt: `세 행렬 $A=\\begin{pmatrix}x&1\\end{pmatrix}$, $B=@$, $C=\\begin{pmatrix}x\\\\1\\end{pmatrix}$에 대하여 $(AB)C=\\begin{pmatrix}p\\end{pmatrix}$라 하자. 모든 실수 $x$에 대하여 $p$가 @ 되도록 하는 정수 $k$의 개수를 구하시오.`,
  args: [],
  more: {
    domain:
      "B=(uk+v, m₁k+n₁; m₂k+n₂, wk+d)의 u ±1, v ±1~6, m₁ · m₂ 0~3(합 1~4), n₁ · n₂ ±1~8, w 0 · ±1 · ±2, d 1~9, 양수 · 0 이상",
    when: "x²의 계수에 k가 든다. 판별식의 두 근이 유리수이고 개수가 1~10이다. 판별식의 부등식만 푼 개수가 정답과 다르다(검토 5) — x²의 계수가 0인 k에서 x의 계수도 0이어서, «양수»를 물으면 상수가 양수라 더하고, «0 이상»을 물으면 판별식이 0인데 상수가 음수라 버린다. 계수가 0인 k를 빠뜨린 개수와 살피지 않고 넣은 개수 가운데 적어도 하나가 정답과 다르다. «양수»와 «0 이상»을 바꾸어 읽은 개수가 정답과 다르다. 판별식이 음수인 범위는 계수가 0인 k를 넘지 못하므로(그 k에서 판별식은 제곱이다) 판별식은 음수인데 계수가 음수인 k를 버리는 문항은 끝이 있는 답으로는 생기지 않는다.",
    branch:
      "상수항이 수 · 계수가 0인 k를 더함 / 상수항에 k가 듦 · 계수가 0인 k를 더함",
    load: "B의 성분의 수 9 이하",
    // 둘째 묶음은 상수항이 수(w=0)인 후보를 더 뽑는다(차시 전체의 열쇠까지 걸면 이 갈래가 모자란다).
    each: () => [
      ...draw(
        "x03n-always-positive-k2",
        200000,
        [1, -1],
        span(-6, 6),
        span(0, 3),
        span(-8, 8),
        span(0, 3),
        span(-8, 8),
        [0, 1, -1, 2, -2],
        span(1, 9),
        [1, 0],
      ).map(
        ([u, v, m1, n1, m2, n2, w, d, s]) =>
          [u, v, m1, n1, m2, n2, w, d, s] as [...QArgs, number],
      ),
      ...draw(
        "x03n-always-positive-w0",
        200000,
        [1, -1],
        span(-6, 6),
        span(0, 3),
        span(-8, 8),
        span(0, 3),
        span(-8, 8),
        span(1, 12),
      ).map(
        ([u, v, m1, n1, m2, n2, d]) =>
          [u, v, m1, n1, m2, n2, 0, d, 1] as [...QArgs, number],
      ),
    ],
    test: (
      u: number,
      v: number,
      m1: number,
      n1: number,
      m2: number,
      n2: number,
      w: number,
      d: number,
      s: number,
    ) => {
      const [m, n] = [m1 + m2, n1 + n2];
      const strict = s === 1;
      if (!m || (!u && !v) || (!m1 && !n1) || (!m2 && !n2)) return "빈 성분";
      if (!u) return "x²의 계수가 수";
      const D = qDisc(u, v, m, n, w, d);
      if (D[0] <= 0) return "판별식의 범위가 끝이 없음";
      if (!roots(D[0], D[1], D[2])) return "판별식의 근이 유리수가 아님";
      const ks = qCount(u, v, m, n, w, d, strict);
      if (ks.length < 1 || ks.length > 10) return "개수";
      if (!ks.some((k) => u * k + v !== 0)) return "x²의 계수가 0인 k 하나뿐";
      if (ks.includes(-300) || ks.includes(300)) return "끝이 없음";
      const sl = qSlips(u, v, m, n, w, d, strict);
      if (sl.disc === ks.length) return "판별식만 풀어도 정답";
      if (sl.miss === ks.length && sl.blind === ks.length)
        return "계수가 0인 k가 답을 바꾸지 않음";
      if (!qBranch(u, v, m, n, w, d, strict)) return "갈래 밖";
      // 해설은 «판별식의 범위에서 계수가 0이 아닌 k는 모두 계수가 양수»라고 쓴다. 아니면 버린다.
      if (qInner(u, v, m, n, w, d, strict).some((k) => u * k + v <= 0))
        return "계수가 음수인 k";
      // «양수»와 «0 이상»을 바꾸어 읽은 풀이가 같은 개수에 닿으면 끝점의 판단이 쓰이지 않는다.
      if (ks.length === qCount(u, v, m, n, w, d, !strict).length)
        return "끝점에 정수가 없음";
      return false;
    },
    same: (
      u: number,
      v: number,
      m1: number,
      n1: number,
      m2: number,
      n2: number,
      w: number,
      d: number,
    ) => [
      qKey(u, v, m1 + m2, n1 + n2, w, d),
      qDKey(u, v, m1 + m2, n1 + n2, w, d),
    ],
    count: 10,
  },
  make(
    u: number,
    v: number,
    m1: number,
    n1: number,
    m2: number,
    n2: number,
    w: number,
    d: number,
    s: number,
  ) {
    const strict = s === 1;
    const [m, n] = [m1 + m2, n1 + n2];
    const ks = qCount(u, v, m, n, w, d, strict);
    const B = qB(u, v, m1, n1, m2, n2, w, d);
    const D = qDisc(u, v, m, n, w, d);
    const [r1, r2] = roots(D[0], D[1], D[2])!;
    const lt = strict ? "<" : "\\leq ";
    const k0 = -v / u;
    const lin0 = m * k0 + n;
    const c0 = w * k0 + d;
    const branch = qBranch(u, v, m, n, w, d, strict)!;
    const cT = kT(w, d);
    const inner = qInner(u, v, m, n, w, d, strict);
    const at = (c: number, k: number) =>
      c === 1
        ? `${k}`
        : c === -1
          ? `-${k < 0 ? `(${k})` : k}`
          : `${c}\\times ${k < 0 ? `(${k})` : k}`;
    // k=0이면 계수와 곱한 항은 쓰지 않는다(«-0+5» · «3×0+0» 꼴을 막는다).
    const valT = (c: number, k: number, e: number) =>
      k === 0 ? `${e}` : `${at(c, k)}${e ? (e < 0 ? e : `+${e}`) : ""}`;
    const ok0 = strict ? c0 > 0 : c0 >= 0;
    const zeroLine =
      lin0 === 0
        ? `$x^2$의 계수 $${kT(u, v)}$가 $0$인 $k=${k0}$일 때, $x$의 계수도 ${
            valT(m, k0, n) === "0" ? "$0$" : `$${valT(m, k0, n)}=0$`
          }이고 상수항은 ${w && k0 ? `$${valT(w, k0, d)}=${c0}$` : `$${c0}$`}이므로 $p=${c0}$이다. ${
            ok0
              ? `${strict ? "양수" : "$0$ 이상"}이므로 $k=${k0}$은 조건을 만족시킨다.`
              : `${strict ? "양수가" : "$0$ 이상이"} 아니므로 $k=${k0}$은 조건을 만족시키지 않는다.`
          }`
        : `$x^2$의 계수 $${kT(u, v)}$가 $0$인 $k=${k0}$일 때, $p=${polyT([lin0, c0], "x")}$는 일차식이므로 $x$의 값에 따라 음수가 된다. 따라서 $k=${k0}$은 조건을 만족시키지 않는다.`;
    const dropT =
      !strict && lin0 === 0 && !ok0
        ? ` 이 범위에는 $k=${k0}$도 들지만, 그때는 이차식이 아니어서 위에서 본 대로 조건을 만족시키지 않는다.`
        : "";
    const steps = [
      `$A$는 $1\\times 2$ 행렬, $B$는 $2\\times 2$ 행렬이므로 $AB=\\begin{pmatrix}${coefT(u, v, "x")}${plusT(kT(m2, n2))}&${coefT(m1, n1, "x")}${plusT(cT)}\\end{pmatrix}$이고, 이것은 $1\\times 2$ 행렬이다.`,
      `$AB$에 $2\\times 1$ 행렬 $C$를 곱하면 $1\\times 1$ 행렬이고, 그 성분은 $p=(${coefT(u, v, "x")}${plusT(kT(m2, n2))})x${plusT(coefT(m1, n1, "x"))}${plusT(cT)}$이므로 $p=${coefT(u, v, "x^2")}${plusT(coefT(m, n, "x"))}${plusT(cT)}$이다.`,
      zeroLine,
      `$k\\neq ${k0}$일 때, 모든 실수 $x$에 대하여 이차식 $p$가 ${strict ? "양수" : "$0$ 이상"}이려면 $x^2$의 계수 $${kT(u, v)}$가 양수이고, 이차방정식 $p=0$의 판별식 $D$가 $D${lt}0$이어야 한다.`,
      `$D=${m === 1 && !n ? "k" : `(${kT(m, n)})`}^2-${w ? `4(${kT(u, v)})(${cT})` : `${4 * d}(${kT(u, v)})`}=${polyT(D, "k")}$이고, $${polyT(D, "k")}${lt}0$을 풀면 $${frT(r1)}${lt}k${lt}${frT(r2)}$이다.${dropT}`,
      `이 범위에서 $k\\neq ${k0}$인 정수 $k$는 ${inner.map((k) => `$${k}$`).join(", ")}이고, 이때 $x^2$의 계수 $${kT(u, v)}$는 ${inner.length > 1 ? "모두 " : ""}양수이므로 $${inner.length}$개이다.`,
      ks.includes(k0)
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
    need(
      word === "양수가" || word === "음이 아닌 수가",
      "묻는 말을 읽지 못했습니다.",
    );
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
const pAdd = (p: P2, q: P2, k = 1): P2 => [
  p[0] + k * q[0],
  p[1] + k * q[1],
  p[2] + k * q[2],
];
/** 성분이 [x², x, 1]의 계수인 두 행렬의 곱. 성분은 x의 일차식이어야 한다. */
function pMul(
  A: readonly (readonly P2[])[],
  B: readonly (readonly P2[])[],
): P2[][] {
  const t = (p: P2, q: P2): P2 => {
    if (p[0] || q[0]) throw Error("성분은 x의 일차식이어야 합니다.");
    return [p[1] * q[1], p[1] * q[2] + p[2] * q[1], p[2] * q[2]];
  };
  return A.map((r) =>
    B[0].map((_, j) =>
      r.reduce((s, v, k) => pAdd(s, t(v, B[k][j])), [0, 0, 0] as P2),
    ),
  );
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
/** 두 방정식: (1, 1)=(2, 2)의 «P₁₁-P₂₂»와 «모든 성분의 합 - s». 둘 다 x의 이차식이다. */
const esSum = (P: P2[][]) => P.flat().reduce((u, v) => pAdd(u, v));
const esEqs = (P: P2[][], s: number): [P2, P2] => [
  pAdd(P[0][0], P[1][1], -1),
  pAdd(esSum(P), c1(s), -1),
];
const EPS = 1e-9;
/** [x², x, 1]의 계수인 식의 실근(중근은 하나). 식이 0이면 undefined */
function realRoots([a2, a1, a0]: P2): number[] | undefined {
  if (!a2) return a1 ? [-a0 / a1] : a0 ? [] : undefined;
  const D = a1 * a1 - 4 * a2 * a0;
  if (D < 0) return [];
  if (D === 0) return [-a1 / (2 * a2)];
  return [(-a1 - Math.sqrt(D)) / (2 * a2), (-a1 + Math.sqrt(D)) / (2 * a2)];
}
/** 두 근의 모음을 합쳐(같은 근은 한 번) 더한다. 하나라도 정해지지 않거나 모두 없으면 undefined */
function unionSum(p: number[] | undefined, q: number[] | undefined) {
  if (!p || !q) return undefined;
  const all: number[] = [];
  for (const r of [...p, ...q])
    if (!all.some((s) => Math.abs(s - r) < EPS)) all.push(r);
  return all.length ? all.reduce((s, r) => s + r, 0) : undefined;
}
const sumOf = (rs: number[] | undefined) =>
  rs && rs.length ? rs.reduce((s, r) => s + r, 0) : undefined;
const vieta = ([a2, a1, a0]: P2) => (a2 ? -a1 / a2 : a1 ? -a0 / a1 : undefined);
const ES = {
  loose:
    "판별식과 두 방정식의 공통인 근을 보지 않고, 두 이차방정식의 두 근의 합을 더하였다.",
  overlap:
    "두 방정식의 실근을 각각 더해 합쳤으나, 두 방정식의 공통인 근을 두 번 세었다.",
  ba: "곱하는 순서를 바꾸어 $BA$의 성분으로 두 방정식을 세우고, 나머지는 바르게 풀었다.",
  rows: "$AB$의 $(i, j)$ 성분을 $A$의 제$i$행과 $B$의 제$j$행을 곱하여 더한 것으로 보고 두 방정식을 세우고, 나머지는 바르게 풀었다.",
  and: "«같거나»를 «같고»로 읽어 두 방정식을 함께 만족시키는 $x$만 더하였다.",
  sign: "모든 성분의 합의 등식에서 상수를 이항할 때 부호를 잘못 쓰고, 나머지는 바르게 풀었다.",
  miss: "$AB$의 $(2, 1)$ 성분을 $A$의 제$2$행의 첫째 성분과 $B$의 제$1$열의 첫째 성분의 곱만으로 보고, 나머지는 바르게 풀었다.",
  onlyD:
    "모든 성분의 합의 조건을 빠뜨리고 $(1, 1)$ 성분과 $(2, 2)$ 성분이 같은 $x$만 더하였다.",
  onlyS:
    "$(1, 1)$ 성분과 $(2, 2)$ 성분이 같은 조건을 빠뜨리고 모든 성분의 합의 조건을 만족시키는 $x$만 더하였다.",
};
/**
 * 정답과 달라야 하는 잘못: 판별식과 공통근을 모두 보지 않은 풀이, 한 조건을 빠뜨린 풀이, «또는»을 «그리고»로 읽은 풀이.
 * 보기에 쓰지 않아도 이 값이 정답이면 그 조건을 버린다. «공통근을 두 번 셈»은 공통근이 없는 갈래(중근)에서는 바른
 * 풀이와 같으므로 여기 넣지 않고 보기로만 쓴다.
 */
// 성분을 잘못 계산한 풀이(곱의 순서 · 행끼리 곱함 · 상수의 부호 · (2, 1) 성분의 한 항을 빠뜨림)도 정답과 달라야 한다(검토 3 — 93).
const ES_TRAPS = [
  ES.loose,
  ES.and,
  ES.onlyD,
  ES.onlyS,
  ES.ba,
  ES.rows,
  ES.sign,
  ES.miss,
];
/** 잘못된 풀이마다 끝까지 이어 간 값(정해지지 않으면 undefined) */
function esWrongs(
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  s: number,
) {
  const A = esA(a, b);
  const B = esB(c, d, e);
  const P = pMul(A, B);
  const [f0, f2] = esEqs(P, s);
  const Bt = B[0].map((_, j) => B.map((r) => r[j]));
  const solve = (Q: P2[][], t = s) => {
    const [g0, g2] = esEqs(Q, t);
    return unionSum(realRoots(g0), realRoots(g2));
  };
  const [r0, r2] = [realRoots(f0) ?? [], realRoots(f2) ?? []];
  const both = r0.filter((r) => r2.some((t) => Math.abs(t - r) < EPS));
  const out: Record<string, number | undefined> = {
    [ES.loose]: vieta(f0)! + vieta(f2)!,
    [ES.overlap]: r0.length && r2.length ? sumOf(r0)! + sumOf(r2)! : undefined,
    [ES.ba]: solve(pMul(B, A)),
    [ES.rows]: solve(pMul(A, Bt)),
    [ES.and]: sumOf(both),
    [ES.sign]: solve(P, -s),
    // (2, 1) 성분 bx+xd에서 뒤의 곱을 빠뜨린 등식
    [ES.miss]: solve([P[0], [pAdd(P[1][0], [0, d, 0], -1), P[1][1]]]),
    [ES.onlyD]: sumOf(r0),
    [ES.onlyS]: sumOf(r2),
  };
  return out;
}
const ES_PROMPT = `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB$의 $(1, 1)$ 성분과 $(2, 2)$ 성분이 서로 같거나, 행렬 $AB$의 모든 성분의 합이 $@$이 되게 하는 모든 실수 $x$의 값의 합은?`;
const discOf = (f: P2) => f[1] * f[1] - 4 * f[0] * f[2];
/**
 * 갈래: 공통근 하나(두 판별식이 양수) · 한 방정식의 중근(공통근 없음) · 두 방정식의 서로 다른 중근. 실근이 없는
 * 방정식이 있으면 그 방정식을 빠뜨려도 답이 같고, 공통근도 중근도 없으면 두 근의 합만 더해도 답이 같다. 중근이 다른
 * 방정식의 근이면 중근의 방정식을 빠뜨려도 답이 같다. 그런 조건은 쓰지 않는다.
 */
function esBranch(f0: P2, f2: P2) {
  const [D0, D2] = [discOf(f0), discOf(f2)];
  if (D0 < 0 || D2 < 0) return undefined;
  const [r0, r2] = [realRoots(f0) ?? [], realRoots(f2) ?? []];
  const both = r0.filter((r) => r2.some((t) => Math.abs(t - r) < EPS)).length;
  if (D0 > 0 && D2 > 0) return both === 1 ? "공통근" : undefined;
  if (both) return undefined;
  // 공통근 문항이 열 가운데 다섯이 되게(검토 3) 중근 하나와 두 중근을 한 갈래로 둔다.
  return "중근";
}
function esItem(
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  s: number,
  under: number,
) {
  const A = esA(a, b);
  const B = esB(c, d, e);
  const P = pMul(A, B);
  const [f0, f2] = esEqs(P, s);
  const branch = esBranch(f0, f2);
  if (!branch) throw Error("갈래 밖의 조건입니다.");
  const [r0, r2] = [realRoots(f0)!, realRoots(f2)!];
  const v = unionSum(r0, r2)!;
  const common = r0.filter((r) => r2.some((t) => Math.abs(t - r) < EPS));
  const pT2 = (p: P2) => polyT(p[0] ? p : p.slice(1), "x");
  const paren = (n: number) => (n < 0 ? `(${n})` : `${n}`);
  const fac = (r: number) => (r === 0 ? "x" : r < 0 ? `(x+${-r})` : `(x-${r})`);
  const dT = (f: P2, k: number) =>
    `D_${k}=${paren(f[1])}^2-4\\times ${f[0] === 1 ? "" : `${f[0]}\\times `}${paren(f[2])}=${discOf(f)}`;
  /** 방정식 하나의 근: 중근 · 정수인 두 근 · 무리수인 두 근(합만) */
  const rootsT = (f: P2, rs: number[], k: number) =>
    rs.length === 1
      ? `$${dT(f, k)}$이므로 중근 $x=${rs[0]}$을 가진다`
      : rs.every(Number.isInteger)
        ? `$${dT(f, k)}>0$이고 $${pT2(f)}=${rs[1] === 0 ? fac(rs[1]) + fac(rs[0]) : fac(rs[0]) + fac(rs[1])}$이므로 $x=${rs[0]}$ 또는 $x=${rs[1]}$이다`
        : `$${dT(f, k)}>0$이므로 서로 다른 두 실근을 가지고, 근과 계수의 관계에서 두 근의 합은 $${vieta(f)}$이다`;
  // 공통근: 두 식을 빼면 x의 일차식(또는 0이 아닌 상수)이다.
  const g = pAdd(f0, f2, -1);
  const gx = g[1] ? -g[2] / g[1] : undefined;
  const commonT = common.length
    ? `두 식을 빼면 $${pT2(g)}=0$에서 $x=${frT(gx!)}$이고, 이 값은 두 방정식을 모두 만족시키므로 두 방정식의 공통인 근이다. 이 근은 한 번만 센다.`
    : gx === undefined
      ? `두 식을 빼면 $0$이 아닌 상수 $${pT2(g)}$만 남으므로 두 방정식의 공통인 근은 없다.`
      : `두 식을 빼면 $${pT2(g)}=0$에서 $x=${frT(gx)}$인데, 이 값은 첫째 방정식을 만족시키지 않으므로 두 방정식의 공통인 근은 없다.`;
  const all = [
    ...r0,
    ...r2.filter((t) => !common.some((r) => Math.abs(t - r) < EPS)),
  ];
  const sumT = all.every(Number.isInteger)
    ? `조건을 만족시키는 실수 $x$는 ${all
        .slice()
        .sort((p, q) => p - q)
        .map((r) => `$${r}$`)
        .join(", ")}이고, 그 합은 $${v}$이다.`
    : `조건을 만족시키는 실수 $x$의 합은 ${r0.length === 1 ? `중근 $${r0[0]}$과 둘째 방정식의 두 근의 합 $${vieta(f2)}$를 더한 $${v}$이다.` : `첫째 방정식의 두 근의 합 $${vieta(f0)}$과 중근 $${r2[0]}$을 더한 $${v}$이다.`}`;
  const am = [
    [`x`, `${a}`],
    [`${b}`, `x`],
  ];
  const bm = [
    [`x`, `${c}`],
    [`${d}`, `${e}`],
  ];
  const ent = P.map((r) => r.map(pT2));
  const sumEnt = P.flat()
    .map(pT2)
    .map((t, i) => (i && !t.startsWith("-") ? `+${t}` : t))
    .join("");
  const w = esWrongs(a, b, c, d, e, s);
  return {
    branch,
    slots: [mat(am), mat(bm), s],
    answer: `$${v}$`,
    steps: [
      `$AB$의 성분은 차례로 $(1, 1)$ 성분 $${ent[0][0]}$, $(1, 2)$ 성분 $${ent[0][1]}$, $(2, 1)$ 성분 $${ent[1][0]}$, $(2, 2)$ 성분 $${ent[1][1]}$이다.`,
      `$(1, 1)$ 성분과 $(2, 2)$ 성분이 같으면 $${ent[0][0]}=${ent[1][1]}$에서 첫째 방정식 $${pT2(f0)}=0$을 얻고, 모든 성분의 합이 $${s}$이면 $${sumEnt}=${s}$에서 둘째 방정식 $${pT2(f2)}=0$을 얻는다. 구하는 $x$는 두 방정식 가운데 적어도 하나의 실근이다.`,
      `첫째 방정식의 판별식을 $D_1$이라 하면 ${rootsT(f0, r0, 1)}. 둘째 방정식의 판별식을 $D_2$라 하면 ${rootsT(f2, r2, 2)}.`,
      commonT,
      `${sumT} 따라서 구하는 모든 실수 $x$의 값의 합은 $${v}$이다.`,
    ],
    wrong: wrongs(
      v,
      Object.entries(w).flatMap(([why, x]) =>
        x === undefined ? [] : [[x, why] as const],
      ),
      under,
    ),
  };
}
const entrySumReal = spec({
  key: "entry-equation-union-sum",
  format: "객관식",
  difficulty: "심화하",
  title:
    "곱의 성분으로 세운 두 방정식 가운데 하나를 만족시키는 모든 실수 x의 값의 합",
  ability: "reasoning",
  plan: "AB의 성분으로 두 이차방정식을 세우고, 판별식으로 중근인지 보고, 두 식을 빼어 공통인 근을 찾은 뒤 서로 다른 근만 한 번씩 더한다.",
  why: "«또는»으로 이은 두 조건의 근을 합치므로, 중근을 두 근으로 세거나 두 방정식의 공통인 근을 두 번 세지 않게 판별식과 공통근을 함께 따져야 한다.",
  concepts: [1],
  pre: [DISCRIMINANT, VIETA],
  prompt: ES_PROMPT,
  args: [],
  more: {
    domain:
      "A=(x, a; b, x), B=(x, c; d, e)의 a~e ±1~6, 모든 성분의 합 s ±40(공통근 · 중근이 생기게 고른 것과 그대로 고른 것), 정답 자리 0~4",
    when: "두 방정식이 모두 실근을 가지고(실근이 없는 방정식은 빠뜨려도 답이 같다), 공통근이나 중근이 있다(둘 다 없으면 두 근의 합만 더해도 답이 같다). 한 조건이나 판단을 빠뜨린 풀이(`ES_TRAPS`)는 모두 정답과 다른 값에 닿는다. 잘못대로 계산한 서로 다른 정수 오답이 넷 이상이다.",
    branch: "공통근 / 중근(한 방정식 또는 두 방정식의 중근)",
    load: "정답 · 오답의 절댓값 30 이하",
    // 공통근이 생기게 고른 후보를 앞에 둔다(갈래 둘이 다섯씩 — 검토 3).
    each: () => {
      const out: number[][][] = [[], []];
      for (const [a, b, c, d, e, mode, i, s0, u] of draw(
        "x03n-entry-union-sum",
        60000,
        ...Array(5).fill(span(-6, 6).filter((v) => v)),
        [0, 1, 2],
        [0, 1],
        span(-30, 30),
        span(0, 4),
      )) {
        const T = b + c + d + e;
        let s = s0;
        if (mode === 1) {
          // 첫째 방정식의 정수인 근 하나가 둘째 방정식의 근이 되게 s를 고른다.
          const D = e * e - 4 * (a * d - b * c);
          if (!isSquare(D)) continue;
          const p = (e + (i ? 1 : -1) * Math.sqrt(D)) / 2;
          if (!Number.isInteger(p)) continue;
          s = p * p + T * p + a * d + a * e + b * c;
        } else if (mode === 2) {
          // 둘째 방정식이 중근을 가지게 s를 고른다.
          if (T % 2) continue;
          s = a * d + a * e + b * c - (T / 2) ** 2;
        }
        out[mode === 1 ? 0 : 1].push([a, b, c, d, e, s, u]);
      }
      return [...out[0], ...out[1]];
    },
    test: (
      a: number,
      b: number,
      c: number,
      d: number,
      e: number,
      s: number,
    ) => {
      const P = pMul(esA(a, b), esB(c, d, e));
      if (P.flat().some((p) => !p[0] && !p[1] && !p[2])) return "0인 성분";
      if (Math.abs(s) > 40) return "s가 큼";
      const [f0, f2] = esEqs(P, s);
      const branch = esBranch(f0, f2);
      if (!branch) return "갈래 밖";
      if (
        discOf(f0) === 0 &&
        discOf(f2) === 0 &&
        ![...realRoots(f0)!, ...realRoots(f2)!].every(Number.isInteger)
      )
        return "중근이 정수가 아님";
      const v = unionSum(realRoots(f0), realRoots(f2));
      if (
        v === undefined ||
        !Number.isInteger(v) ||
        v === 0 ||
        Math.abs(v) > 30
      )
        return "정답";
      const w = esWrongs(a, b, c, d, e, s);
      if (ES_TRAPS.some((t) => w[t] !== undefined && Math.abs(w[t]! - v) < EPS))
        return "빠뜨려도 정답";
      // 보기에 정답과 부호만 다른 값이 있으면 풀지 않고 그 둘 가운데서 고르게 된다(HC10104 재검토 5).
      if (
        Object.values(w).some((x) => x !== undefined && Math.abs(x + v) < EPS)
      )
        return "부호만 다른 오답";
      const ws = Object.values(w).filter(
        (x): x is number =>
          x !== undefined &&
          Number.isInteger(x) &&
          x !== v &&
          Math.abs(x) <= 30,
      );
      return new Set(ws).size < 4 && "오답이 모자람";
    },
    same: (
      a: number,
      b: number,
      c: number,
      d: number,
      e: number,
      s: number,
    ) => {
      const [f0, f2] = esEqs(pMul(esA(a, b), esB(c, d, e)), s);
      // x를 -x로 바꾼 것(다섯 수의 부호를 함께 바꿈)은 같은 계산이다. 두 방정식이 같으면 같은 문항이다.
      const flip = (p: P2) => [p[0], -p[1], p[2]];
      const g = [
        [f0, f2],
        [flip(f0), flip(f2)],
      ]
        .map((q) =>
          q
            .flat()
            .map((v) => v + 0)
            .join(","),
        )
        .sort()[0];
      const h = [
        [a, b, c, d, e],
        [-a, -b, -c, -d, -e],
      ]
        .map((p) => p.join(","))
        .sort()[0];
      return [`eus:${g}`, `eup:${h},${s}`];
    },
    audit: (
      a: number,
      b: number,
      c: number,
      d: number,
      e: number,
      s: number,
      u: number,
    ) => {
      const w = esWrongs(a, b, c, d, e, s);
      try {
        return mismatch(esItem(a, b, c, d, e, s, u), (why) => w[why]);
      } catch (err) {
        return `만들 수 없음: ${(err as Error).message}`;
      }
    },
    count: 10,
  },
  make: (
    a: number,
    b: number,
    c: number,
    d: number,
    e: number,
    s: number,
    u: number,
  ) => esItem(a, b, c, d, e, s, u),
  check([a, b, s]) {
    const P = mMul(readM(String(a)), readM(String(b)));
    const f0 = minus(P[0][0], P[1][1]);
    const f2 = minus(
      P.flat().reduce((u, v) => plus(u, v)),
      E(String(s)),
    );
    const roots = (f: typeof f0) => {
      need(degree(f, "x") === 2, "이차방정식이 아닙니다.");
      const [a2, a1, a0] = [2, 1, 0].map((k) => int(coef(f, "x", k)));
      const D = a1 * a1 - 4 * a2 * a0;
      return D < 0
        ? []
        : D === 0
          ? [-a1 / (2 * a2)]
          : [-1, 1].map((t) => (-a1 + t * Math.sqrt(D)) / (2 * a2));
    };
    const all: number[] = [];
    for (const r of [...roots(f0), ...roots(f2)])
      if (!all.some((t) => Math.abs(t - r) < 1e-7)) all.push(r);
    need(all.length > 0, "실근이 없습니다.");
    const v = Math.round(all.reduce((t, r) => t + r, 0) * 1e6) / 1e6;
    need(Number.isInteger(v), "합이 정수가 아닙니다.");
    return res(v, [eq("", f0), eq("", f2)]);
  },
});

/* ── 응용 · 객관식: 곱을 계산할 수 있는 두 행렬의 개수(곱의 법칙 · 합의 법칙) ─────────── */

type Sz = [number, number];
const PC_NAMES = ["A", "B", "C", "D", "E", "F"];
/** 앞 행렬의 열의 수와 뒤 행렬의 행의 수가 같다 */
const canMul = (x: Sz, y: Sz) => x[1] === y[0];
/**
 * form 0: 서로 다른 두 행렬로 만든 순서쌍 (X, Y)에서 XY를 계산할 수 있는 것.
 * form 1: 같은 행렬을 두 번 골라도 되는 순서쌍. form 2: XY와 YX를 모두 계산할 수 있는 서로 다른 두 행렬의 묶음.
 * `ok`를 바꾸면 잘못 읽은 곱셈 조건으로 센다. `unordered`이면 (X, Y)와 (Y, X)를 한 번만 센다.
 */
function pcCount(
  sz: readonly Sz[],
  form: number,
  ok = canMul,
  unordered = false,
) {
  let n = 0;
  for (let i = 0; i < sz.length; i++)
    for (let j = 0; j < sz.length; j++) {
      if (i === j && form !== 1) continue;
      if (form === 2) {
        if (i < j && ok(sz[i], sz[j]) && ok(sz[j], sz[i])) n++;
      } else if (unordered) {
        if (i <= j && (ok(sz[i], sz[j]) || ok(sz[j], sz[i]))) n++;
      } else if (ok(sz[i], sz[j])) n++;
    }
  return n;
}
/**
 * 해설이 더하는 항을 `식=값`으로(같은 수끼리 묶어 곱의 법칙으로 센 수). 검산이 해설에서 그 식 그대로 찾는다.
 * form 0 · 1 은 맞닿는 수마다 `(열의 수가 j인 행렬 수)×(행의 수가 j인 행렬 수)`,
 * form 2 는 p×q · q×p 의 짝마다 `(p×q 수)×(q×p 수)`, 정사각행렬은 `k×(k-1)÷2`.
 */
function pcGroups(sz: readonly Sz[], form: number): [string, number][] {
  const n = (f: (s: Sz) => boolean) => sz.filter(f).length;
  const out: [string, number][] = [];
  if (form === 2) {
    for (let p = 1; p <= 4; p++)
      for (let q = p; q <= 4; q++) {
        const a = n((s) => s[0] === p && s[1] === q);
        if (p === q) {
          if (a >= 2)
            out.push([`${a}\\times ${a - 1}\\div 2`, (a * (a - 1)) / 2]);
          continue;
        }
        const b = n((s) => s[0] === q && s[1] === p);
        if (a && b) out.push([`${a}\\times ${b}`, a * b]);
      }
    return out;
  }
  for (let j = 1; j <= 4; j++) {
    const [a, b] = [n((s) => s[1] === j), n((s) => s[0] === j)];
    if (a && b) out.push([`${a}\\times ${b}`, a * b]);
  }
  return out;
}
/** form 3: 곱 XY를 계산할 수 있고 XY의 행의 수가 열의 수보다 큰(dir 0) · 열의 수가 행의 수보다 큰(dir 1) 순서쌍 */
const rcRight = (dir: number) => (x: Sz, y: Sz) =>
  canMul(x, y) && (dir ? y[1] > x[0] : x[0] > y[1]);
/** form 3의 해설이 맞닿는 수 j마다 센 순서쌍의 수(0은 뺀다) */
function rcGroups(sz: readonly Sz[], dir: number): number[] {
  const out: number[] = [];
  for (let j = 1; j <= 4; j++) {
    const n = rcCount(sz, (x, y) => x[1] === j && rcRight(dir)(x, y));
    if (n) out.push(n);
  }
  return out;
}
/** 크기 하나만 바꾸어도 개수나 해설이 더하는 항이 바뀌어야 한다(발문의 모든 크기가 계산에 쓰인다). */
function pcEveryUsed(sz: readonly Sz[], form: number) {
  const at = (list: readonly Sz[]) =>
    `${pcCount(list, form)}|${pcGroups(list, form).map(String).sort().join(";")}`;
  const base = at(sz);
  for (let i = 0; i < sz.length; i++)
    for (const k of [0, 1])
      for (let v = 1; v <= 4; v++) {
        if (v === sz[i][k]) continue;
        const next = sz.map(
          (s, j) => (j === i ? (k ? [s[0], v] : [v, s[1]]) : s) as Sz,
        );
        if (at(next) === base) return false;
        // 같은 크기를 한꺼번에 바꾼 것(발문의 같은 글자를 모두 바꿈)도 본다.
        const all = sz.map(
          (s) =>
            (szT(s) === szT(sz[i]) ? (k ? [s[0], v] : [v, s[1]]) : s) as Sz,
        );
        if (at(all) === base) return false;
      }
  return true;
}
const PC = {
  self0: "같은 행렬을 두 번 고른 순서쌍 $(X, X)$도 세었다.",
  self1: "같은 행렬을 두 번 고른 순서쌍 $(X, X)$를 빠뜨렸다.",
  unordered: "$(X, Y)$와 $(Y, X)$를 같은 것으로 보아 한 번만 세었다.",
  either: "$XY$와 $YX$ 가운데 하나만 계산할 수 있어도 세었다.",
  ordered: "두 행렬의 묶음을 $(X, Y)$와 $(Y, X)$로 두 번 세었다.",
  same: "덧셈처럼 크기가 같은 두 행렬만 곱할 수 있다고 보았다.",
  rows: "$X$의 행의 수와 $Y$의 행의 수가 같으면 $XY$를 계산할 수 있다고 보았다.",
  cols: "$X$의 열의 수와 $Y$의 열의 수가 같으면 $XY$를 계산할 수 있다고 보았다.",
  eitherOrd: "$XY$는 계산할 수 없고 $YX$만 계산할 수 있는 순서쌍도 세었다.",
  squares: "크기가 같은 정사각행렬끼리만 곱할 수 있다고 보았다.",
  oneWay:
    "$XY$와 $YX$ 가운데 $XY$만 계산할 수 있으면 되는 것으로 보고 차례대로 세었다.",
  selfPair: "같은 정사각행렬을 두 번 고른 것도 묶음으로 세었다.",
};
/** 서로 다른 두 행렬의 순서쌍 (X, Y) 가운데 f가 참인 것의 수 */
function rcCount(sz: readonly Sz[], f: (x: Sz, y: Sz) => boolean) {
  let n = 0;
  for (let i = 0; i < sz.length; i++)
    for (let j = 0; j < sz.length; j++) if (i !== j && f(sz[i], sz[j])) n++;
  return n;
}
/** 곱의 행 · 열의 수를 견주는 말(dir 0: 행의 수가 더 큼, dir 1: 열의 수가 더 큼) */
const RC_WORD = ["행의 수가 열의 수보다 큰", "열의 수가 행의 수보다 큰"];
const RC = {
  rev: "$X$의 행의 수와 $Y$의 열의 수가 같아야 곱할 수 있다고 보고, 남은 두 수를 $XY$의 행의 수와 열의 수로 보았다.",
  all: "$XY$의 행의 수와 열의 수는 견주지 않고 곱 $XY$를 계산할 수 있는 순서쌍을 모두 세었다.",
  geq: "$XY$의 행의 수와 열의 수가 같은 경우도 세었다.",
  own: "$XY$의 크기 대신 $X$의 행의 수와 열의 수를 견주었다.",
  nomul:
    "곱 $XY$를 계산할 수 있는지는 보지 않고 $X$의 행의 수와 $Y$의 열의 수만 견주었다.",
  flip: "$XY$의 행의 수를 $Y$의 열의 수로, 열의 수를 $X$의 행의 수로 거꾸로 읽었다.",
};
function rcWrongs(sz: readonly Sz[], dir: number): Record<string, number> {
  const big = (a: number, b: number) => (dir ? b > a : a > b);
  return {
    // 비교를 거꾸로 한 풀이: X의 행 = Y의 열이면 곱할 수 있고, 곱은 (X의 열)×(Y의 행)이라고 본다.
    [RC.rev]: rcCount(sz, (x, y) => x[0] === y[1] && big(x[1], y[0])),
    [RC.all]: rcCount(sz, canMul),
    [RC.geq]: rcCount(
      sz,
      (x, y) => canMul(x, y) && (big(x[0], y[1]) || x[0] === y[1]),
    ),
    [RC.own]: rcCount(sz, (x, y) => canMul(x, y) && big(x[0], x[1])),
    [RC.nomul]: rcCount(sz, (x, y) => big(x[0], y[1])),
  };
}
/** 곱의 크기를 거꾸로 읽은 풀이(곱은 (Y의 열)×(X의 행))의 개수 — 검토 1이 함께 견주라 한 것 */
const rcFlipSize = (sz: readonly Sz[], dir: number) =>
  rcCount(sz, (x, y) => canMul(x, y) && (dir ? x[0] > y[1] : y[1] > x[0]));
/**
 * 곱의 크기를 묻는 후보의 정답 자리. 차례로 돌린 자리 u 를 실제 실수의 값으로 채울 수 없으면 채울 수 있는 자리 가운데
 * 가장 가까운 것을 쓴다(2026-12-25 — 크기 검사를 조인 뒤 남은 후보의 자리가 ③ 하나로 몰려 정답 번호가 쏠렸다).
 * 채울 수 있는 자리가 없으면 u 를 그대로 둔다(test 가 버린다).
 */
function rcPlace(sz: readonly Sz[], dir: number, u: number) {
  const v = rcCount(sz, rcRight(dir));
  const ws = [
    ...new Set(
      [...Object.values(rcWrongs(sz, dir)), rcFlipSize(sz, dir)].filter(
        (x) => x !== v && x >= 0,
      ),
    ),
  ];
  if (ws.length < 4) return u;
  const small = ws.filter((x) => x < v).length;
  const fits = (t: number) => small >= t && ws.length - small >= 4 - t;
  if (fits(u)) return u;
  // 몰린 자리 ③(u = 2)으로는 옮기지 않는다.
  for (const d of [1, -1, 2, -2, 3, -3, 4, -4])
    if (u + d >= 0 && u + d <= 4 && u + d !== 2 && fits(u + d)) return u + d;
  return u;
}
function pcWrongs(sz: readonly Sz[], form: number): Record<string, number> {
  const right = pcCount(sz, form);
  const sameSize = (x: Sz, y: Sz) => x[0] === y[0] && x[1] === y[1];
  const out: Record<string, number> = {
    [PC.same]: pcCount(sz, form, sameSize),
    [PC.rows]: pcCount(sz, form, (x, y) => x[0] === y[0]),
    [PC.cols]: pcCount(sz, form, (x, y) => x[1] === y[1]),
  };
  const sqOnly = (x: Sz, y: Sz) =>
    x[0] === x[1] && y[0] === y[1] && canMul(x, y);
  const anyWay = (x: Sz, y: Sz) => canMul(x, y) || canMul(y, x);
  if (form === 0) {
    out[PC.self0] = pcCount(sz, 1);
    out[PC.unordered] = pcCount(sz, 0, canMul, true);
    out[PC.eitherOrd] = pcCount(sz, 0, anyWay);
    out[PC.squares] = pcCount(sz, 0, sqOnly);
  } else if (form === 1) {
    out[PC.self1] = pcCount(sz, 0);
    out[PC.unordered] = pcCount(sz, 1, canMul, true);
    out[PC.eitherOrd] = pcCount(sz, 1, anyWay);
    out[PC.squares] = pcCount(sz, 1, sqOnly);
  } else {
    out[PC.either] = pcCount(sz, 0, canMul, true);
    out[PC.ordered] = 2 * right;
    out[PC.oneWay] = pcCount(sz, 0);
    out[PC.selfPair] = right + sz.filter((s) => s[0] === s[1]).length;
  }
  return out;
}
const PC_PROMPT = [
  `다섯 행렬 $A$, $B$, $C$, $D$, $E$의 크기가 차례로 $@$, $@$, $@$, $@$, $@$이다. 이 다섯 행렬 가운데 서로 다른 두 행렬 $X$, $Y$를 차례로 골라 곱 $XY$를 계산할 수 있는 순서쌍 $(X, Y)$의 개수는?`,
  `다섯 행렬 $A$, $B$, $C$, $D$, $E$의 크기가 차례로 $@$, $@$, $@$, $@$, $@$이다. 이 다섯 행렬 가운데 $X$, $Y$를 차례로 골라 곱 $XY$를 계산할 수 있는 순서쌍 $(X, Y)$의 개수는? (단, $X$와 $Y$는 같은 행렬이어도 된다.)`,
  `다섯 행렬 $A$, $B$, $C$, $D$, $E$의 크기가 차례로 $@$, $@$, $@$, $@$, $@$이다. 이 다섯 행렬 가운데 서로 다른 두 행렬 $X$, $Y$를 골라 두 곱 $XY$, $YX$를 모두 계산할 수 있게 하는 방법의 수는? (단, 고르는 차례는 생각하지 않는다.)`,
  `여섯 행렬 $A$, $B$, $C$, $D$, $E$, $F$의 크기가 차례로 $@$, $@$, $@$, $@$, $@$, $@$이다. 이 여섯 행렬 가운데 서로 다른 두 행렬 $X$, $Y$를 차례로 골라 곱 $XY$를 계산할 수 있고 $XY$의 @ 순서쌍 $(X, Y)$의 개수는?`,
];
const szT = ([r, c]: Sz) => `${r}\\times ${c}`;
/**
 * 보기 0 은 학생이 고를 만한 값이 아니다(검토 2026-12-25). 실제로 하기 쉬운 실수의 값만으로 정답 자리(정답보다 작은
 * 오답 under 개)를 채울 수 있으면 0 을 뺀다. 못 채우면 그대로 둔다 — 정답 번호는 바뀌지 않는다.
 */
function dropZero(
  v: number,
  list: readonly (readonly [number, string])[],
  under: number,
) {
  const keep = list.filter(([x]) => x !== 0);
  const ws = [...new Set(keep.map(([x]) => x).filter((x) => x !== v && x > 0))];
  const small = ws.filter((x) => x < v).length;
  return ws.length >= 4 && small >= under && ws.length - small >= 4 - under
    ? keep
    : list;
}
function pcItem(sz: readonly Sz[], form: number, under: number, dir = 0) {
  const v = form === 3 ? rcCount(sz, rcRight(dir)) : pcCount(sz, form);
  const named = sz.map((s, i) => [PC_NAMES[i], s] as const);
  const list = (f: (s: Sz) => boolean) =>
    named.filter(([, s]) => f(s)).map(([n]) => n);
  const namesT = (ns: string[]) => ns.map((n) => `$${n}$`).join(", ");
  const steps: string[] = [];
  if (form === 3) {
    const big = dir ? "열의 수보다 작은" : "열의 수보다 큰";
    steps.push(
      `곱 $XY$를 계산할 수 있으려면 $X$의 열의 수와 $Y$의 행의 수가 같아야 하고, 이때 $XY$의 행의 수는 $X$의 행의 수, 열의 수는 $Y$의 열의 수이다.`,
      `따라서 $X$의 열의 수와 $Y$의 행의 수가 같고, $X$의 행의 수가 $Y$의 ${big} 순서쌍을 센다.`,
    );
    const parts: string[] = [];
    const terms: number[] = [];
    for (let j = 1; j <= 4; j++) {
      const X = named.filter(([, s]) => s[1] === j);
      const Y = named.filter(([, s]) => s[0] === j);
      if (!X.length || !Y.length) continue;
      const pairs = X.flatMap(([a, x]) =>
        Y.filter(([b, y]) => a !== b && rcRight(dir)(x, y)).map(
          ([b]) => `(${a}, ${b})`,
        ),
      );
      parts.push(
        `열의 수가 $${j}$인 $X$는 ${namesT(X.map(([n]) => n))}, 행의 수가 $${j}$인 $Y$는 ${namesT(Y.map(([n]) => n))}이고, 이 가운데 조건을 만족시키는 순서쌍은 ${
          pairs.length
            ? `${pairs.map((t) => `$${t}$`).join(", ")}의 $${pairs.length}$가지이다.`
            : "없다."
        }`,
      );
      if (pairs.length) terms.push(pairs.length);
    }
    steps.push(parts.join(" "));
    steps.push(
      `따라서 구하는 순서쌍의 개수는 $${terms.length > 1 ? `${terms.join("+")}=` : ""}${v}$이다.`,
    );
    return {
      branch: dir ? "곱의 열의 수가 더 큼" : "곱의 행의 수가 더 큼",
      form,
      slots: [...sz.map(szT), RC_WORD[dir]],
      answer: `$${v}$`,
      steps,
      wrong: wrongs(
        v,
        dropZero(
          v,
          [
            ...Object.entries(rcWrongs(sz, dir)).map(
              ([why, x]) => [x, why] as const,
            ),
            [rcFlipSize(sz, dir), RC.flip] as const,
          ],
          under,
        ),
        under,
      ),
    };
  }
  if (form === 2) {
    steps.push(
      `$X$가 $p\\times q$ 행렬일 때 $XY$를 계산할 수 있으려면 $Y$의 행의 수가 $q$이고, $YX$를 계산할 수 있으려면 $Y$의 열의 수가 $p$여야 한다. 따라서 $Y$는 $q\\times p$ 행렬이어야 한다.`,
    );
    const parts: string[] = [];
    const terms: number[] = [];
    for (let p = 1; p <= 3; p++)
      for (let q = p; q <= 3; q++) {
        const P = list((s) => s[0] === p && s[1] === q);
        if (p === q) {
          if (P.length < 2) continue;
          const n = (P.length * (P.length - 1)) / 2;
          parts.push(
            `$${p}\\times ${p}$ 행렬 ${namesT(P)} 가운데 두 행렬을 고르는 $${P.length}\\times ${P.length - 1}\\div 2=${n}$가지`,
          );
          terms.push(n);
        } else {
          const Q = list((s) => s[0] === q && s[1] === p);
          if (!P.length || !Q.length) continue;
          parts.push(
            `$${p}\\times ${q}$ 행렬 ${namesT(P)}에서 하나, $${q}\\times ${p}$ 행렬 ${namesT(Q)}에서 하나를 고르는 $${P.length}\\times ${Q.length}=${P.length * Q.length}$가지`,
          );
          terms.push(P.length * Q.length);
        }
      }
    steps.push(`이런 두 행렬의 묶음은 ${parts.join(", ")}이다.`);
    steps.push(
      `합의 법칙에 의하여 구하는 방법의 수는 $${terms.length > 1 ? `${terms.join("+")}=` : ""}${v}$이다.`,
    );
  } else {
    steps.push(
      `곱 $XY$를 계산할 수 있으려면 $X$의 열의 수와 $Y$의 행의 수가 같아야 한다.`,
    );
    const parts: string[] = [];
    const terms: number[] = [];
    for (let j = 1; j <= 3; j++) {
      const X = list((s) => s[1] === j);
      const Y = list((s) => s[0] === j);
      if (!X.length || !Y.length) continue;
      parts.push(
        `열의 수가 $${j}$인 행렬은 ${namesT(X)}, 행의 수가 $${j}$인 행렬은 ${namesT(Y)}이므로 곱의 법칙에 의하여 $${X.length}\\times ${Y.length}=${X.length * Y.length}$가지`,
      );
      terms.push(X.length * Y.length);
    }
    const all = terms.reduce((s, t) => s + t, 0);
    steps.push(`${parts.join(", ")}이다.`);
    const sq = list((s) => s[0] === s[1]);
    if (form === 0) {
      steps.push(
        `이 $${all}$가지에는 같은 행렬을 두 번 고른 $(X, X)$가 정사각행렬 ${namesT(sq)}의 $${sq.length}$가지만큼 들어 있으므로 이를 뺀다.`,
      );
      steps.push(
        `따라서 구하는 순서쌍의 개수는 $${terms.join("+")}-${sq.length}=${v}$이다.`,
      );
    } else {
      steps.push(
        `같은 행렬을 두 번 골라도 되므로 정사각행렬 ${namesT(sq)}의 $(X, X)$도 이미 이 가운데 들어 있다. 따라서 구하는 순서쌍의 개수는 $${terms.length > 1 ? `${terms.join("+")}=` : ""}${v}$이다.`,
      );
    }
  }
  const w = pcWrongs(sz, form);
  return {
    branch: [
      "서로 다른 두 행렬의 순서쌍",
      "같은 행렬도 되는 순서쌍",
      "두 곱을 모두 계산하는 묶음",
    ][form],
    form,
    slots: sz.map(szT),
    answer: `$${v}$`,
    steps,
    wrong: wrongs(
      v,
      dropZero(
        v,
        Object.entries(w).map(([why, x]) => [x, why] as const),
        under,
      ),
      under,
    ),
  };
}
const productPairs = spec({
  key: "computable-product-pairs",
  format: "객관식",
  difficulty: "응용",
  title: "곱을 계산할 수 있는 두 행렬의 순서쌍의 개수",
  ability: "problem_solving",
  plan: "곱할 수 있는 크기의 조건으로 앞 행렬의 열의 수와 뒤 행렬의 행의 수를 맞춘 경우마다 곱의 법칙으로 세어 더하고, 같은 행렬을 두 번 고른 것과 고르는 차례를 묻는 말에 맞게 다룬다.",
  why: "곱할 수 있는 크기의 조건을 순서쌍마다 적용하되, 같은 수끼리 묶어 곱의 법칙 · 합의 법칙으로 세어야 하고, 같은 행렬을 두 번 고르는 경우와 차례를 생각하는지를 묻는 말에서 읽어야 한다.",
  concepts: [2],
  pre: [PRODUCT_RULE, SUM_RULE],
  prompt: PC_PROMPT,
  args: [],
  more: {
    domain:
      "다섯 행렬의 행 · 열의 수 1~3, 묻는 말 셋(서로 다른 순서쌍 · 두 곱을 모두 계산하는 묶음 · 곱의 행의 수와 열의 수를 견준 순서쌍), 정답 자리 0~4",
    when: "정사각행렬이 하나 이상이고(같은 행렬을 두 번 고르는 판단이 쓰인다), 두 곱을 묻는 말은 묶음이 둘 이상이다. 행렬 다섯이 모두 정사각행렬이거나 크기가 모두 같으면 쓰지 않는다. 잘못대로 센 서로 다른 오답이 넷 이상이다. 행끼리 · 열끼리 견준 개수와 크기가 같은 것만 센 개수가 정답과 다르다(검토 1). 곱의 크기를 묻는 말은 비교를 거꾸로 한 개수와 곱의 크기를 거꾸로 읽은 개수, 곱할 수 있는지를 보지 않은 개수, 크기를 견주지 않은 개수, 같은 경우까지 센 개수가 모두 정답과 다르다(서로 다른 순서쌍을 묻는 말은 비교를 거꾸로 해도 (X, Y)와 (Y, X)가 맞바뀔 뿐이라 개수가 늘 같다 — 그래서 반 넘게는 곱의 크기로 묻는다).",
    branch:
      "곱의 행의 수가 더 큼 / 곱의 열의 수가 더 큼 / 서로 다른 두 행렬의 순서쌍 / 두 곱을 모두 계산하는 묶음",
    load: "정답 2~20",
    each: () => [
      // 곱의 크기를 묻는 후보를 앞에 둔다. 갈래를 고르는 차례가 먼저 나온 갈래부터라, 열 문항 가운데 여섯이 곱의 크기를 묻는다.
      // 크기는 행렬마다 한 축(0~8 → 행 · 열의 수 1~3)으로 뽑는다(축이 열둘을 넘지 않게).
      ...draw(
        "x03n-product-pairs-size6",
        200000,
        ...Array(6).fill(span(0, 8)),
        [0, 1],
      ).map(
        (a, k) =>
          [
            Array.from(
              { length: 6 },
              (_, i) => [1 + Math.floor(a[i] / 3), 1 + (a[i] % 3)] as Sz,
            ),
            3,
            rcPlace(
              Array.from(
                { length: 6 },
                (_, i) => [1 + Math.floor(a[i] / 3), 1 + (a[i] % 3)] as Sz,
              ),
              a[6],
              k % 5,
            ),
            a[6],
          ] as [Sz[], number, number, number?],
      ),
      // 정답 자리는 후보의 차례로 돌린다(`draw`의 열두째 축은 해시 조각이 크기의 축과 겹쳐 크기에 묶인다).
      ...draw(
        "x03n-product-pairs-n",
        20000,
        ...Array(10).fill(span(1, 3)),
        [0, 2],
      ).map(
        (a, k) =>
          [
            Array.from({ length: 5 }, (_, i) => [a[2 * i], a[2 * i + 1]] as Sz),
            a[10],
            k % 5,
          ] as [Sz[], number, number, number?],
      ),
    ],
    test: (sz: Sz[], form: number, u: number, dir = 0) => {
      if (new Set(sz.map(szT)).size < 3) return "크기가 고르지 않음";
      if (form === 3) {
        const v = rcCount(sz, rcRight(dir));
        if (v < 2 || v > 20) return "정답";
        const w = rcWrongs(sz, dir);
        if (w[RC.rev] === v || rcFlipSize(sz, dir) === v)
          return "거꾸로 읽어도 정답";
        if ([RC.nomul, RC.all, RC.geq].some((k) => w[k] === v))
          return "빠뜨려도 정답";
        // 검토 2026-12-25(옛 58 · 59): 곱할 수 있는지를 행끼리 · 열끼리 견주고 곱의 크기 조건을 쓴 개수가 정답과 같으면 쓰지 않는다.
        const big = (a: number, b: number) => (dir ? b > a : a > b);
        if (rcCount(sz, (x, y) => x[0] === y[0] && big(x[0], y[1])) === v)
          return "행끼리 견주어도 정답";
        if (rcCount(sz, (x, y) => x[1] === y[1] && big(x[0], y[1])) === v)
          return "열끼리 견주어도 정답";
        // 크기 하나를 바꾸면 개수나 해설이 맞닿는 수마다 센 수가 바뀐다(발문의 모든 크기가 쓰인다).
        // 검산이 보는 것 그대로 견준다: 바꾼 발문의 개수가 같으면, 그 발문의 덧셈식(항이 둘 이상일 때)이 해설에 없어야
        // 바꾼 것이 드러난다.
        const g0 = rcGroups(sz, dir).join("+");
        for (let i = 0; i < sz.length; i++)
          for (const k of [0, 1])
            for (let x = 1; x <= 4; x++) {
              if (x === sz[i][k]) continue;
              const nx = (k ? [sz[i][0], x] : [x, sz[i][1]]) as Sz;
              const list = sz.map((s, j) => (j === i ? nx : s));
              if (rcCount(list, rcRight(dir)) !== v) continue;
              const g = rcGroups(list, dir);
              if (g.length < 2 || g.join("+") === g0) return "쓰이지 않는 크기";
            }
        const ws = [
          ...new Set(
            [...Object.values(w), rcFlipSize(sz, dir)].filter(
              (x) => x !== v && x >= 0,
            ),
          ),
        ];
        if (ws.length < 4) return "오답이 모자람";
        const small = ws.filter((x) => x < v).length;
        return (small < u || ws.length - small < 4 - u) && "정답 자리";
      }
      const sq = sz.filter((s) => s[0] === s[1]).length;
      if (!sq || sq === 5) return "정사각행렬";
      const v = pcCount(sz, form);
      if (v < 2 || v > 20) return "정답";
      // 두 곱을 묻는 말은 정사각행렬 쌍만으로 끝나지 않게(p×q와 q×p의 짝이 하나 이상).
      if (
        form === 2 &&
        !sz.some(
          (s, i) =>
            s[0] !== s[1] &&
            sz.some((t, j) => j !== i && t[0] === s[1] && t[1] === s[0]),
        )
      )
        return "q×p의 짝이 없음";
      const w = pcWrongs(sz, form);
      // 같은 행렬을 두 번 고르는 판단과 차례의 판단을 빠뜨린 풀이는 정답과 다른 값이어야 한다.
      // (서로 곱할 수 있는 두 행렬이 없으면 «차례를 무시»한 개수가 정답과 같다.)
      const key =
        form === 2
          ? [PC.either, PC.ordered]
          : [form ? PC.self1 : PC.self0, PC.unordered];
      if (key.some((k) => w[k] === v)) return "빠뜨려도 정답";
      // 행끼리 · 열끼리 견주거나 크기가 같은 것만 세어도 정답이면 곱할 수 있는 크기의 판단이 쓰이지 않는다(검토 1 — 36 · 40 · 42).
      if ([PC.rows, PC.cols, PC.same].some((k) => w[k] === v))
        return "잘못 견주어도 정답";
      if (!pcEveryUsed(sz, form)) return "쓰이지 않는 크기";
      const ws = [
        ...new Set(Object.values(w).filter((x) => x !== v && x >= 0)),
      ];
      if (ws.length < 4) return "오답이 모자람";
      // 정답 자리(u = 정답보다 작은 오답의 수)가 실제 오답으로 채워져야 한다. 아니면 자리가 한쪽에 몰린다.
      const small = ws.filter((x) => x < v).length;
      return (small < u || ws.length - small < 4 - u) && "정답 자리";
    },
    // 답은 크기의 모음으로만 정해진다. 이름의 차례와 전치(모든 크기의 행 · 열을 바꾸고 X, Y를 맞바꿈)는 같은 계산이다.
    // 곱할 수 있는지만 보는 말은 크기의 수 1 · 2 · 3을 서로 바꾸어도 같은 계산이다(검토 1 — 38 · 41).
    // 곱의 행의 수와 열의 수를 견주는 말은 크기의 차례가 뜻을 가지므로 수를 거꾸로(n → 4-n) 바꾼 것만 같고,
    // 전치와 수 뒤집기는 «행이 더 큼»과 «열이 더 큼»을 맞바꾼다.
    same: (sz: Sz[], form: number, _u: number, dir = 0) => {
      const perms =
        form === 3
          ? [
              [1, 2, 3],
              [3, 2, 1],
            ]
          : [
              [1, 2, 3],
              [1, 3, 2],
              [2, 1, 3],
              [2, 3, 1],
              [3, 1, 2],
              [3, 2, 1],
            ];
      const keys: string[] = [];
      for (const pm of perms)
        for (const tr of [false, true]) {
          const f = ([r, c]: Sz): Sz =>
            tr ? [pm[c - 1], pm[r - 1]] : [pm[r - 1], pm[c - 1]];
          const flip = Number(tr) ^ Number(pm[0] === 3);
          keys.push(
            `${sz.map(f).map(szT).sort().join(",")}${form === 3 ? `>${dir ^ flip}` : ""}`,
          );
        }
      return [`pcp:${form}:${keys.sort()[0]}`];
    },
    audit: (sz: Sz[], form: number, u: number, dir = 0) => {
      const w = form === 3 ? rcWrongs(sz, dir) : pcWrongs(sz, form);
      try {
        return mismatch(pcItem(sz, form, u, dir), (why) => w[why]);
      } catch (err) {
        return `만들 수 없음: ${(err as Error).message}`;
      }
    },
    count: 10,
  },
  make: (sz: Sz[], form: number, u: number, dir = 0) =>
    pcItem(sz, form, u, dir),
  check(slots, form) {
    const readSz = (t: unknown) => {
      const m = /^(\d)\\times (\d)$/.exec(String(t).trim());
      need(m !== null, "크기를 읽을 수 없습니다.");
      return [Number(m![1]), Number(m![2])] as Sz;
    };
    const sz = slots.slice(0, form === 3 ? 6 : 5).map(readSz);
    // 크기대로 성분이 1인 행렬을 만들어 실제로 곱해 본다(곱할 수 없으면 mMul이 던진다).
    const ones = ([r, c]: Sz) =>
      Array.from({ length: r }, () => Array.from({ length: c }, () => E("1")));
    const tries = (i: number, j: number) => {
      try {
        mMul(ones(sz[i]), ones(sz[j]));
        return true;
      } catch {
        return false;
      }
    };
    let n = 0;
    if (form === 3) {
      // 실제로 곱해 본 행렬의 행의 수와 열의 수를 견준다. 견주는 말은 발문의 글에서 읽는다.
      const word = String(slots[6]).trim();
      const dir = RC_WORD.indexOf(word);
      need(dir >= 0, "견주는 말을 읽을 수 없습니다.");
      const per = [0, 0, 0, 0, 0];
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++) {
          if (i === j || !tries(i, j)) continue;
          const M = mMul(ones(sz[i]), ones(sz[j]));
          const ok = dir ? M[0].length > M.length : M.length > M[0].length;
          if (ok) {
            n++;
            per[sz[i][1]]++;
          }
        }
      const terms = per.filter((x) => x > 0);
      return res(n, terms.length > 1 ? [eq(terms.join("+"), n)] : []);
    }
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 5; j++) {
        if (form === 2) n += Number(i < j && tries(i, j) && tries(j, i));
        else if (i !== j || form === 1) n += Number(tries(i, j));
      }
    // 개수는 크기 하나를 바꾸어도 그대로일 수 있어, 해설이 더하는 항(같은 수끼리 묶은 곱의 법칙)을 함께 건다.
    return res(
      n,
      pcGroups(sz, form).map(([name, g]) => eq(name, g)),
    );
  },
});

/* ── 응용 · 단답형: 해마다 옮겨 가는 두 마을의 주민 수(행렬의 거듭제곱) ────────── */

/**
 * P 주민의 a%가 Q로, Q 주민의 b%가 P로 옮긴다. 한 해 뒤의 (P; Q)는 A(P; Q)이고 A=(1-a, b; a, 1-b)(백분율).
 * 수는 모두 정수로 셈한다: 주민 수는 1000의 배수, 비율은 10%의 배수라 세 해까지 정수다.
 */
const tStep = (
  a: number,
  b: number,
  [x, y]: [number, number],
): [number, number] => [
  ((100 - a) * x + b * y) / 100,
  (a * x + (100 - b) * y) / 100,
];
const tRun = (a: number, b: number, x: number, y: number, n: number) => {
  const out: [number, number][] = [[x, y]];
  for (let i = 0; i < n; i++) out.push(tStep(a, b, out[i]));
  return out;
};
const T_ASK = [
  ["2", 0],
  ["2", 1],
  ["3", 0],
] as const;
/** 잘못 세운 풀이들(이름 → 값) */
function tSlips(
  a: number,
  b: number,
  x: number,
  y: number,
  ask: number,
): Record<string, number> {
  const [n, who] = [Number(T_ASK[ask][0]), T_ASK[ask][1]];
  const right = tRun(a, b, x, y, n);
  return {
    // 행렬의 행과 열을 바꾸어 세웠다(A 대신 A의 행과 열을 바꾼 행렬).
    transpose: (() => {
      let v: [number, number] = [x, y];
      for (let i = 0; i < n; i++)
        v = [
          ((100 - a) * v[0] + a * v[1]) / 100,
          (b * v[0] + (100 - b) * v[1]) / 100,
        ];
      return v[who];
    })(),
    // 한 해 뒤에서 멈추었다.
    once: right[1][who],
    // 옮겨 가는 비율과 머무는 비율을 바꾸어 넣었다.
    stay: tRun(100 - a, 100 - b, x, y, n)[n][who],
    // 옮겨 온 주민을 더하지 않았다(머무는 주민만 셈).
    noIn: who === 0 ? x * ((100 - a) / 100) ** n : y * ((100 - b) / 100) ** n,
    // 해마다 처음 주민 수로 옮겨 간 수를 셈했다(n년 동안 같은 수가 옮김).
    linear:
      who === 0
        ? x + (n * (b * y - a * x)) / 100
        : y + (n * (a * x - b * y)) / 100,
  };
}
/** 백분율 v%를 기약분수로(수식 안에 소수점을 쓰지 않는다) */
const pctT = (v: number) => {
  const g = gcd(v, 100);
  return `\\frac{${v / g}}{${100 / g}}`;
};
function tItem(a: number, b: number, x: number, y: number, ask: number) {
  const [nT, who] = T_ASK[ask];
  const n = Number(nT);
  const run = tRun(a, b, x, y, n);
  const name = who === 0 ? "P" : "Q";
  const v = run[n][who];
  const A = `\\begin{pmatrix}${pctT(100 - a)}&${pctT(b)}\\\\${pctT(a)}&${pctT(100 - b)}\\end{pmatrix}`;
  const col = ([p, q]: [number, number]) =>
    `\\begin{pmatrix}${p}\\\\${q}\\end{pmatrix}`;
  const steps = [
    `어느 해 $\\mathrm{P}$, $\\mathrm{Q}$의 주민이 각각 $p$명, $q$명이라 하면 한 해 뒤 $\\mathrm{P}$의 주민은 $\\mathrm{P}$에 머무는 $${pctT(100 - a)}p$명과 $\\mathrm{Q}$에서 옮겨 온 $${pctT(b)}q$명이고, $\\mathrm{Q}$의 주민은 $\\mathrm{P}$에서 옮겨 온 $${pctT(a)}p$명과 $\\mathrm{Q}$에 머무는 $${pctT(100 - b)}q$명이다. 따라서 두 마을의 주민 수를 $\\begin{pmatrix}p\\\\q\\end{pmatrix}$로 나타내면 한 해 뒤의 주민 수는 $A\\begin{pmatrix}p\\\\q\\end{pmatrix}$이고, $A=${A}$이다.`,
    ...["한", "두", "세"]
      .slice(0, n)
      .map(
        (w, i) =>
          `${w} 해 뒤의 주민 수는 $A${col(run[i])}=${col(run[i + 1])}$이므로 $\\mathrm{P}$는 $${run[i + 1][0]}$명, $\\mathrm{Q}$는 $${run[i + 1][1]}$명이다.`,
      ),
    `따라서 ${n === 2 ? "두" : "세"} 해 뒤 $\\mathrm{${name}}$의 주민은 $${v}$명이다.`,
  ];
  return {
    branch: `${n === 2 ? "두" : "세"} 해 뒤 ${name}`,
    slots: [
      `${a}`,
      `${b}`,
      `${x}`,
      `${y}`,
      n === 2 ? "두" : "세",
      `\\mathrm{${name}}`,
    ],
    answer: `$${v}$`,
    steps,
  };
}
const townFlow = spec({
  key: "two-town-flow",
  format: "단답형",
  difficulty: "응용",
  title: "해마다 옮겨 가는 두 마을의 주민 수",
  ability: "problem_solving",
  plan: "한 해 동안 머무는 주민과 옮겨 오는 주민으로 다음 해의 주민 수를 행렬의 곱으로 나타내고, 그 곱을 해마다 되풀이한다.",
  why: "옮겨 가는 비율과 머무는 비율을 행렬의 어느 자리에 놓는지 정해야 하고, 해가 바뀔 때마다 바뀐 주민 수에 같은 행렬을 다시 곱해야 한다.",
  concepts: [1, 3],
  pre: [],
  prompt: `두 마을 $\\mathrm{P}$, $\\mathrm{Q}$에서 해마다 $\\mathrm{P}$ 주민의 $@$%가 $\\mathrm{Q}$로, $\\mathrm{Q}$ 주민의 $@$%가 $\\mathrm{P}$로 옮겨 가고, 나머지 주민은 그대로 머문다. 올해 $\\mathrm{P}$, $\\mathrm{Q}$의 주민이 각각 $@$명, $@$명일 때, 행렬의 곱을 이용하여 @ 해 뒤 $@$의 주민 수를 구하시오. (단, 다른 곳에서 들어오거나 나가는 주민은 없다.)`,
  args: [],
  more: {
    domain:
      "옮기는 비율 10~40%(10%씩), 주민 수 1000~9000(1000씩), 묻는 것 두 해 뒤 P · Q, 세 해 뒤 P",
    when: "두 마을의 주민 수가 다르고, 행과 열을 바꾼 행렬 · 한 해에서 멈춤 · 비율을 바꿈 · 옮겨 온 주민을 뺌 · 처음 수로만 옮김의 셈이 모두 정답과 다르다.",
    branch: "두 해 뒤 P / 두 해 뒤 Q / 세 해 뒤 P",
    load: "주민 수 9000 이하",
    each: () =>
      draw(
        "x03n-two-town",
        6000,
        [10, 20, 30, 40],
        [10, 20, 30, 40],
        span(1, 9),
        span(1, 9),
        [0, 1, 2],
      ).map(
        ([a, b, x, y, ask]) =>
          [a, b, 1000 * x, 1000 * y, ask] as [
            number,
            number,
            number,
            number,
            number,
          ],
      ),
    test: (a: number, b: number, x: number, y: number, ask: number) => {
      if (x === y) return "주민 수가 같음";
      if (a === b) return "비율이 같음";
      const [n, who] = [Number(T_ASK[ask][0]), T_ASK[ask][1]];
      const v = tRun(a, b, x, y, n)[n][who];
      const sl = Object.values(tSlips(a, b, x, y, ask));
      if (sl.some((w) => Math.abs(w - v) < 1e-9)) return "빠뜨려도 정답";
      // 한 해 동안 옮겨 가는 수가 서로 같으면(ax=by) 주민 수가 바뀌지 않는다.
      if (a * x === b * y) return "주민 수가 그대로";
      return false;
    },
    // P와 Q를 맞바꾸면 같은 계산이고, 주민 수를 함께 배수로 바꾼 것도 같다.
    same: (a: number, b: number, x: number, y: number, ask: number) => {
      const g = gcd(x, y);
      return [`ttf:${a},${b},${x / g},${y / g},${ask}`];
    },
    count: 10,
  },
  make: (a: number, b: number, x: number, y: number, ask: number) =>
    tItem(a, b, x, y, ask),
  check([a, b, x, y, years, town]) {
    const [pa, pb, px, py] = [a, b, x, y].map((t) => int(String(t)));
    const n = years === "두" ? 2 : years === "세" ? 3 : NaN;
    need(Number.isInteger(n), "몇 해 뒤인지 읽지 못했습니다.");
    const who = String(town).includes("P") ? 0 : 1;
    // 해마다 주민을 한 사람씩 옮기지 않고, 머무는 수와 옮기는 수를 따로 세어 더한다.
    let [p, q] = [px, py];
    const facts: ReturnType<typeof eq>[] = [];
    for (let i = 0; i < n; i++) {
      const [goQ, goP] = [(p * pa) / 100, (q * pb) / 100];
      [p, q] = [p - goQ + goP, q - goP + goQ];
      facts.push(eq("", p), eq("", q));
    }
    return res(who === 0 ? p : q, facts);
  },
});

export const x03new: HighSpec[] = [
  quadPositive,
  entrySumReal,
  productPairs,
  townFlow,
];
