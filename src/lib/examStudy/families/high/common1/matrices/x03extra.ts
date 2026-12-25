/**
 * HC10403 행렬의 곱셈 — 확장 판의 새 구조(공통수학1 3만 문항 계획 3절).
 *
 * 공개한 30유형과 «주어진 것 → 묻는 것»이 다른 구조만 둔다. `args`는 비우고 `more`로 조건을 고른다. 처음부터 지키는 기준:
 * - 곱의 정의 · 곱할 수 있는 크기 · 한 번씩 곱해 나가는 거듭제곱 · 표의 곱만 쓴다. 교환법칙 · 단위행렬 · 영행렬이 되는
 *   곱 · 되풀이되는 거듭제곱 · 결합법칙과 분배법칙(HC10404)은 풀이 · 다른 풀이 · 오답 설명 어디에도 쓰지 않는다.
 *   그래서 세 행렬의 곱은 괄호의 차례대로만 계산한다.
 * - 객관식 오답은 실제 잘못으로 계산한 값이고 `audit`이 설명대로 다시 계산해 견준다.
 * - 서술형의 «오류»대로 하면 정답이 나오지 않고 «다른 풀이»대로 하면 나온다(`kit.ts`의 `row`가 계산으로 확인한다).
 * - 차시 전체 «같은 수» 열쇠(`xkit.ts`)로 공개 · 늘린 문항과 같은 행렬(배수 · 부호 · 맞바꿈 · 전치)을 다시 쓰지 않는다.
 * - 심화하 이상은 조건 해석이나 경우 나누기가 둘 이상이고, 버리는 경우의 값이 고른 경우의 값과 다르다.
 *
 * 검산(check)은 발문의 글만 읽고 풀이와 다른 길로 구한다: 곱은 `check.ts`의 성분 계산으로, 미지수는 정수를 모두
 * 넣어 보거나 연립방정식을 풀어 구한다.
 */
import { E, eq, int, minus, need, put, rat, res, solve } from "../../check";
import { spec, type HighCase, type HighSpec } from "../../spec";
import { mMul, mScale, readM, readTable, sumOf, type SM } from "./check";
import {
  dotT,
  entryT,
  frT,
  linT,
  mat,
  mul,
  row,
  sgn,
  sumT,
  table,
  total,
  wrap,
  wrongs,
  type M,
} from "./kit";
import { co, pt, readPlace } from "./m03a";
import { polyT } from "./m03c";
import { FACTOR, LINEAR, MATRIX, QMAX, SYSTEM, TABLE } from "./names";
import {
  draw,
  m2,
  mismatch,
  nonzero,
  pairKey,
  scaled,
  span,
  squareKeys,
  tableKey,
} from "./xkit34";

const UNDER = span(0, 4);
const POS4 = [
  [0, 0],
  [0, 1],
  [1, 0],
  [1, 1],
] as [number, number][];
const noZero = (...ms: M[]) => ms.every((m) => m.flat().every((v) => v !== 0));
const big = (vs: readonly number[], lim: number) =>
  vs.some((v) => Math.abs(v) > lim);
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const T = (m: M): number[][] => m[0].map((_, j) => m.map((r) => r[j]));
/** 세 행렬의 곱 (AB)C의 «같은 수» 열쇠. 실수배와, 전치하여 차례를 바꾼 것(Cᵀ, Bᵀ, Aᵀ)을 같은 것으로 본다. */
const tripleKey = (tag: string, a: M, b: M, c: M) =>
  `${tag}:${
    [
      [a, b, c],
      [T(c), T(b), T(a)],
    ]
      .map((l) => l.map(scaled).join("|"))
      .sort()[0]
  }`;
/** 표의 칸을 수의 행렬로 */
const tableM = (text: string): SM => readTable(text).rows.map((r) => r.cells);
const Mn = (m: M): SM => m.map((r) => r.map((v) => E(String(v))));

/* ── 기본 · 객관식: 곱의 모든 성분의 합 ───────────────────────────────── */

const SUM = {
  ba: "곱하는 순서를 바꾸어 $BA$의 성분의 합을 구하였다.",
  same: "같은 자리의 성분끼리 곱하여 더하였다.",
  times: "두 행렬의 성분의 합을 각각 구하여 곱하였다.",
  plus: "두 행렬의 성분을 모두 더하였다.",
  rows: "$A$의 각 행과 $B$의 각 행을 차례로 곱하여 모두 더하였다.",
};
const sumWrongs = (A: M, B: M) => {
  const fa = A.flat();
  const fb = B.flat();
  return {
    [SUM.ba]: total(mul(B, A)),
    [SUM.same]: fa.reduce((s, x, k) => s + x * fb[k], 0),
    [SUM.times]: total(A) * total(B),
    [SUM.plus]: total(A) + total(B),
    [SUM.rows]: [0, 1].reduce(
      (s, i) =>
        s +
        [0, 1].reduce((t, j) => t + A[i][0] * B[j][0] + A[i][1] * B[j][1], 0),
      0,
    ),
  } as Record<string, number>;
};
function sumItem(A: M, B: M, under: number): HighCase {
  const P = mul(A, B);
  const v = total(P);
  const w = sumWrongs(A, B);
  return {
    branch: v > 0 ? "성분의 합이 양수" : "성분의 합이 음수",
    slots: [mat(A), mat(B)],
    answer: `$${v}$`,
    steps: [
      `$AB$의 $(i, j)$ 성분은 $A$의 제$i$행의 성분과 $B$의 제$j$열의 성분을 차례로 곱하여 더한 것이다.`,
      `$AB$의 $${pt(1, 1)}$, $${pt(1, 2)}$, $${pt(2, 1)}$, $${pt(2, 2)}$ 성분은 차례로 $${entryT(A, B, 0, 0)}$, $${entryT(A, B, 0, 1)}$, $${entryT(A, B, 1, 0)}$, $${entryT(A, B, 1, 1)}$이다.`,
      `따라서 $AB=${mat(P)}$이고, 모든 성분의 합은 $${sumT(P.flat())}=${v}$이다.`,
    ],
    wrong: wrongs(
      v,
      Object.entries(w).map(([why, x]) => [x, why] as const),
      under,
    ),
  };
}
const entrySum = spec({
  key: "product-entry-sum",
  format: "객관식",
  difficulty: "기본",
  title: "두 행렬의 곱의 모든 성분의 합",
  ability: "calculation",
  plan: "AB의 네 성분을 곱의 정의대로 하나씩 구한 뒤 모두 더한다.",
  why: "곱의 네 성분을 빠짐없이 계산해야 하고, 두 행렬의 성분의 합끼리 곱하는 것과 다르다는 것을 알아야 한다.",
  concepts: [1],
  pre: [MATRIX],
  prompt: `두 행렬 $A=@$, $B=@$에 대하여 행렬 $AB$의 모든 성분의 합은?`,
  args: [],
  more: {
    domain: "두 2×2 행렬의 성분 ±1~4(0은 쓰지 않는다), 정답 자리 0~4",
    when: "곱의 성분이 모두 0이 아니고, 다섯 잘못의 값 가운데 정답과 다른 넷이 있다(`wrongs`가 던진다).",
    branch: "성분의 합이 양수 / 음수",
    load: "정답의 절댓값 40 이하",
    each: () =>
      draw("x03-entry-sum", 1500, ...Array(8).fill(nonzero(4)), UNDER).map(
        ([a, b, c, d, e, f, g, h, u]) => [m2(a, b, c, d), m2(e, f, g, h), u],
      ),
    test: (A: M, B: M) => {
      const P = mul(A, B);
      return (
        (!noZero(P) && "곱에 0인 성분") ||
        (total(P) === 0 && "합이 0") ||
        (big([total(P)], 40) && "수가 큼")
      );
    },
    same: (A: M, B: M) => [pairKey(A, B)],
    audit: (A: M, B: M, u: number) => {
      const w = sumWrongs(A, B);
      try {
        return mismatch(sumItem(A, B, u), (why) => w[why]);
      } catch (e) {
        return `만들 수 없음: ${(e as Error).message}`;
      }
    },
    count: 4,
  },
  make: (A: M, B: M, under: number) => sumItem(A, B, under),
  check([a, b]) {
    const P = mMul(readM(String(a)), readM(String(b)));
    return res(
      int(sumOf(P)),
      P.flat().map((x) => eq("", x)),
    );
  },
});

/* ── 기본 · 단답형: 성분을 식으로 정한 두 행렬의 곱 ──────────────────── */

/** 성분의 식. 글과 계산을 한 자리에 둔다. */
const FORMULAS: readonly (readonly [
  string,
  (i: number, j: number) => number,
])[] = [
  ["i+j", (i, j) => i + j],
  ["i-j", (i, j) => i - j],
  ["2i-j", (i, j) => 2 * i - j],
  ["i+2j", (i, j) => i + 2 * j],
  ["ij", (i, j) => i * j],
  ["i-2j", (i, j) => i - 2 * j],
  ["3i-j", (i, j) => 3 * i - j],
  ["2i+j", (i, j) => 2 * i + j],
  ["i^2-j", (i, j) => i * i - j],
  ["2j-i", (i, j) => 2 * j - i],
  ["ij-1", (i, j) => i * j - 1],
  ["j-3i", (i, j) => j - 3 * i],
  ["i+j-3", (i, j) => i + j - 3],
  ["j^2-i", (i, j) => j * j - i],
];
const build = (r: number, c: number, f: (i: number, j: number) => number) =>
  Array.from({ length: r }, (_, i) =>
    Array.from({ length: c }, (_, j) => f(i + 1, j + 1) + 0),
  );
const formulaEntry = spec({
  key: "formula-matrices-entry",
  format: "단답형",
  difficulty: "기본",
  title: "성분을 식으로 정한 두 행렬의 곱의 한 성분",
  ability: "calculation",
  plan: "성분의 식에 i, j를 넣어 두 행렬을 쓰고, 곱의 정의대로 묻는 성분을 계산한다.",
  why: "식으로 주어진 성분을 행렬로 옮긴 뒤, 크기가 다른 두 행렬의 행과 열을 맞추어 곱해야 한다.",
  concepts: [1, 2],
  pre: [MATRIX],
  prompt: `$2\\times 3$ 행렬 $A$와 $3\\times 2$ 행렬 $B$의 $(i, j)$ 성분을 각각 $a_{ij}$, $b_{ij}$라 하자. $a_{ij}=@$, $b_{ij}=@$일 때, 행렬 $AB$의 $@$ 성분을 구하시오.`,
  args: [],
  more: {
    domain: "성분의 식 열네 가지에서 두 행렬의 식을 따로, 묻는 자리 넷",
    when: "두 행렬에 0인 성분이 없다(곱의 계산에 0을 더하는 줄이 생긴다).",
    branch: "대각선 위의 성분 / 대각선 밖의 성분",
    load: "정답의 절댓값 60 이하",
    each: () =>
      draw(
        "x03-formula-entry",
        800,
        span(0, FORMULAS.length - 1),
        span(0, FORMULAS.length - 1),
        span(0, 3),
      ),
    test: (fa: number, fb: number, at: number) => {
      const A = build(2, 3, FORMULAS[fa][1]);
      const B = build(3, 2, FORMULAS[fb][1]);
      const [i, j] = POS4[at];
      return (
        (fa === fb && "두 식이 같음") ||
        (!noZero(A, B) && "0인 성분") ||
        (big([mul(A, B)[i][j]], 60) && "수가 큼")
      );
    },
    same: (fa: number, fb: number) => [
      pairKey(build(2, 3, FORMULAS[fa][1]), build(3, 2, FORMULAS[fb][1])),
    ],
    count: 4,
  },
  make(fa: number, fb: number, at: number) {
    const [ta, f] = FORMULAS[fa];
    const [tb, g] = FORMULAS[fb];
    const A = build(2, 3, f);
    const B = build(3, 2, g);
    const [i, j] = POS4[at];
    const v = mul(A, B)[i][j];
    return {
      branch: i === j ? "대각선 위의 성분" : "대각선 밖의 성분",
      slots: [ta, tb, pt(i + 1, j + 1)],
      answer: `$${v}$`,
      steps: [
        `$a_{ij}=${ta}$에 $i=1, 2$와 $j=1, 2, 3$을 넣으면 $A=${mat(A)}$이다.`,
        `$b_{ij}=${tb}$에 $i=1, 2, 3$과 $j=1, 2$를 넣으면 $B=${mat(B)}$이다.`,
        `$AB$의 $${pt(i + 1, j + 1)}$ 성분은 $A$의 제$${i + 1}$행과 $B$의 제$${j + 1}$열의 성분을 차례로 곱하여 더한 것이므로 $${entryT(A, B, i, j)}$이다.`,
        `따라서 구하는 성분은 $${v}$이다.`,
      ],
    };
  },
  check([ta, tb, place]) {
    const [i, j] = readPlace(String(place));
    const fill = (text: string, r: number, c: number): SM =>
      Array.from({ length: r }, (_, x) =>
        Array.from({ length: c }, (_, y) =>
          put(put(E(text), "i", x + 1), "j", y + 1),
        ),
      );
    const A = fill(String(ta), 2, 3);
    const B = fill(String(tb), 3, 2);
    return res(int(mMul(A, B)[i][j]));
  },
});

/* ── 기본 · 서술형: 괄호의 차례대로 계산하는 세 행렬의 곱 ─────────────── */

const chainProduct = spec({
  key: "bracketed-triple-product",
  format: "서술형",
  difficulty: "기본",
  title: "괄호의 차례대로 계산하는 세 행렬의 곱",
  ability: "calculation",
  plan: "크기를 따져 AB가 1×3, (AB)C가 1×1 행렬임을 정하고, 먼저 AB를 구한 뒤 C를 곱한다.",
  why: "곱할 수 있는 크기를 두 번 따지고, 앞에서 구한 곱을 다시 곱의 정의에 넣어야 한다.",
  concepts: [1, 2],
  pre: [MATRIX],
  prompt: `세 행렬 $A=@$, $B=@$, $C=@$에 대하여 행렬 $(AB)C$를 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "1×2, 2×3, 3×1 행렬의 성분 ±1~4(0은 쓰지 않는다)",
    when: "AB의 성분과 답이 0이 아니고, 채점 줄의 흔한 오류가 다른 값을 낸다(`row`가 던진다).",
    branch: "답이 양수 / 음수",
    load: "답의 절댓값 80 이하",
    each: () =>
      draw("x03-triple", 2000, ...Array(11).fill(nonzero(4))).map(
        ([a, b, c, d, e, f, g, h, i, j, k]) => [
          [[a, b]],
          [
            [c, d, e],
            [f, g, h],
          ],
          [[i], [j], [k]],
        ],
      ),
    test: (A: M, B: M, C: M) => {
      const P = mul(A, B);
      const v = mul(P, C)[0][0];
      return (
        (!noZero(P) && "AB에 0인 성분") ||
        (v === 0 && "답이 0") ||
        (big([v], 80) && "수가 큼")
      );
    },
    same: (A: M, B: M, C: M) => [tripleKey("tp", A, B, C)],
    count: 4,
  },
  make(A: M, B: M, C: M) {
    const P = mul(A, B);
    const v = mul(P, C)[0][0];
    const col = C.map((r) => r[0]);
    const minusP = [0, 1, 2].map((j) => A[0][0] * B[0][j] - A[0][1] * B[1][j]);
    const reversed = P[0].reduce((s, x, k) => s + x * col[2 - k], 0);
    const prods = P[0].map((x, k) => x * col[k]);
    return {
      branch: v > 0 ? "답이 양수" : "답이 음수",
      slots: [mat(A), mat(B), mat(C)],
      answer: `$${mat([[v]])}$`,
      steps: [
        `$A$는 $1\\times 2$ 행렬, $B$는 $2\\times 3$ 행렬이므로 $A$의 열의 수와 $B$의 행의 수가 같아 $AB$를 계산할 수 있고, $AB$는 $1\\times 3$ 행렬이다.`,
        `$C$는 $3\\times 1$ 행렬이므로 $AB$의 열의 수와 $C$의 행의 수가 같아 $(AB)C$를 계산할 수 있고, $(AB)C$는 $1\\times 1$ 행렬이다.`,
        row(
          `$AB$의 성분은 $A$의 제$1$행과 $B$의 각 열을 곱하여 더한 것이므로 차례로 $${entryT(A, B, 0, 0)}$, $${entryT(A, B, 0, 1)}$, $${entryT(A, B, 0, 2)}$이고, $AB=${mat(P)}$이다.`,
          `$AB$의 크기를 바르게 정했으나 세 성분 가운데 일부만 바르게 구했다.`,
          [
            // 발문은 괄호의 차례대로 묻는다. 먼저 BC를 구하는 풀이가 같은 값이 되는 까닭은 뒤 차시의 성질이라 이 차시의
            // 채점에서는 받지 않는다는 것을 적는다(HC10403x 검토 23~26).
            `$B$의 두 행에 $A$의 두 성분을 각각 곱하여 더한 $${A[0][0]}\\times ${mat([B[0]])}${A[0][1] < 0 ? "-" : "+"}${Math.abs(A[0][1])}\\times ${mat([B[1]])}$로 계산해도 $AB=${mat(P)}$이다. 단, $BC$를 먼저 구한 풀이는 발문이 요구한 $AB$를 구하지 않았으므로 이 기준의 점수를 받지 않는다.`,
            P[0].join(";"),
          ],
          [
            `두 곱을 더하지 않고 빼어 $AB=${mat([minusP])}$로 구했다.`,
            minusP.join(";"),
          ],
          P[0].join(";"),
        ),
        row(
          `$(AB)C$의 성분은 $AB$의 제$1$행과 $C$의 제$1$열의 성분을 차례로 곱하여 더한 것이므로 $${dotT(P[0], col)}$이다.`,
          `$AB$의 성분과 $C$의 성분을 짝지었으나 곱하여 더하는 계산을 마치지 못했다.`,
          [
            `$AB$의 성분과 $C$의 성분을 차례로 곱한 세 수 ${prods.map((x) => `$${x}$`).join(", ")}의 합을 구해도 $${sumT(prods)}=${v}$이다. 단, $BC$를 먼저 구한 풀이는 앞에서 구한 $AB$에 $C$를 곱한 것이 아니므로 이 기준의 점수를 받지 않는다.`,
            `${v}`,
          ],
          [
            `$C$의 성분을 거꾸로 짝지어 곱하여 더한 값을 $${reversed}$로 구했다.`,
            `${reversed}`,
          ],
          `${v}`,
        ),
        `따라서 $(AB)C=${mat([[v]])}$이다.`,
      ],
    };
  },
  check([a, b, c]) {
    const P = mMul(readM(String(a)), readM(String(b)));
    const Q = mMul(P, readM(String(c)));
    need(Q.length === 1 && Q[0].length === 1, "곱이 1×1 행렬이 아닙니다.");
    return res(
      `$\\begin{pmatrix}${int(Q[0][0])}\\end{pmatrix}$`,
      P[0].map((x) => eq("", x)),
      [eq("", Q[0][0])],
    );
  },
});

/* ── 응용 · 서술형: 곱이 주어진 열 행렬의 두 미지수 ──────────────────── */

const columnSystem = spec({
  key: "unknown-column-system",
  format: "서술형",
  difficulty: "응용",
  title: "곱이 주어진 열 행렬의 두 성분",
  ability: "calculation",
  plan: "AX를 계산해 같은 자리의 성분을 비교한 두 일차방정식을 세우고, 한 문자를 없애 x, y를 구한다.",
  why: "곱의 두 성분이 각각 두 미지수를 모두 품으므로, 등식을 세운 뒤 연립방정식으로 풀어야 한다.",
  concepts: [1],
  pre: [MATRIX, SYSTEM],
  prompt: `행렬 $A=@$에 대하여 $A\\begin{pmatrix}x\\\\y\\end{pmatrix}=@$일 때, 두 실수 $x$, $y$의 값을 구하고, 그 과정을 서술하시오.`,
  args: [],
  more: {
    domain: "A의 성분 ±1~5(0은 쓰지 않는다), x, y ±1~6",
    when: "A의 (1, 2)와 (2, 1) 성분이 다르고(행과 열을 바꾼 오류가 다른 등식을 낸다), ad-bc가 0이 아니다.",
    branch: "x, y의 부호가 같음 / 다름",
    load: "곱의 성분의 절댓값 40 이하",
    each: () =>
      draw(
        "x03-column-system",
        2000,
        ...Array(4).fill(nonzero(5)),
        nonzero(6),
        nonzero(6),
      ).map(([a, b, c, d, x, y]) => [m2(a, b, c, d), x, y]),
    test: (A: M, x: number, y: number) => {
      const [[a, b], [c, d]] = A;
      const C = mul(A, [[x], [y]]);
      const bad = cancel(a, b, C[0][0], c, d, C[1][0], "y");
      return (
        (a * d - b * c === 0 && "해가 하나가 아님") ||
        (b === c && "행과 열을 바꾸어도 같음") ||
        // 소거의 잘못이 x를 정하지 못하거나 바른 x와 같으면 채점 기준의 «오류»가 되지 않는다.
        ((bad.badK === 0 || bad.badR / bad.badK === x) &&
          "소거의 잘못이 답을 바꾸지 않음") ||
        (!noZero(C) && "곱에 0") ||
        (big(C.flat(), 40) && "수가 큼")
      );
    },
    same: (A: M, x: number, y: number) => [pairKey(A, [[x], [y]])],
    count: 4,
  },
  make(A: M, x: number, y: number) {
    const [[a, b], [c, d]] = A;
    const [[u], [w]] = mul(A, [[x], [y]]);
    const e1 = linT([a, b, 0]);
    const e2 = linT([c, d, 0]);
    const t1 = linT([a, c, 0]);
    const t2 = linT([b, d, 0]);
    // y를 없애 x를 먼저 구한다(해설). 대안은 x를 없애 y를 먼저 구한다.
    const toX = cancel(a, b, u, c, d, w, "y");
    const toY = cancel(b, a, u, d, c, w, "x");
    const solved = (K: number, R: number, v: string, val: number) =>
      K === 1 ? `$${v}=${val}$` : `$${co(K)}${v}=${R}$이므로 $${v}=${val}$`;
    // 잘못: y를 없애는 걸음에서 틀린 x를 얻고, 그 x를 첫째 등식에 넣은 y.
    const bx = toX.badR / toX.badK;
    const by = (u - a * bx) / b;
    return {
      branch: x * y > 0 ? "x, y의 부호가 같음" : "x, y의 부호가 다름",
      slots: [mat(A), mat([[u], [w]])],
      answer: `$x=${x}$, $y=${y}$`,
      steps: [
        `$A$는 $2\\times 2$ 행렬, $\\begin{pmatrix}x\\\\y\\end{pmatrix}$는 $2\\times 1$ 행렬이므로 두 행렬의 곱은 $2\\times 1$ 행렬이다.`,
        row(
          `곱의 성분은 $A$의 각 행과 열 행렬을 곱하여 더한 것이므로, 같은 자리의 성분을 비교하면 $${e1}=${u}$, $${e2}=${w}$이다.`,
          `곱을 계산했으나 같은 자리의 성분을 비교한 등식을 하나만 세웠다.`,
          [
            `곱을 $A$의 두 열에 $x$, $y$를 곱하여 더한 $x${mat([[a], [c]])}+y${mat([[b], [d]])}$로 보아도 $${e1}=${u}$, $${e2}=${w}$이다.`,
            `${e1}=${u};${e2}=${w}`,
          ],
          [
            `$A$의 행 대신 열과 곱하여 $${t1}=${u}$, $${t2}=${w}$로 세웠다.`,
            `${t1}=${u};${t2}=${w}`,
          ],
          `${e1}=${u};${e2}=${w}`,
        ),
        row(
          `${toX.say} ${solved(toX.K, toX.R, "x", x)}이고, 이것을 첫째 등식에 넣으면 ${b === 1 ? `$y=${y}$이다.` : `$${co(b)}y=${u - a * x}$에서 $y=${y}$이다.`}`,
          `두 등식을 세웠으나 $x$, $y$ 가운데 하나만 구했다.`,
          [
            // 가감법만 적혀 있었다(HC10403x 검토 63~66) — 한 문자를 다른 문자로 나타내 넣는 대입법도 적는다.
            `$x$를 먼저 없애도 된다. ${toY.say} ${solved(toY.K, toY.R, "y", y)}이고, 이것을 첫째 등식에 넣으면 $x=${x}$이다. 또 ${substitute(a, b, u, c, d, w, x, y)}`,
            `${x};${y}`,
          ],
          [
            `${toX.badSay} $x=${frT(bx)}$, $y=${frT(by)}$로 구했다.`,
            `${frT(bx)};${frT(by)}`,
          ],
          `${x};${y}`,
        ),
        `이때 $A${mat([[x], [y]])}=${mat([[u], [w]])}$로 주어진 행렬과 같다.`,
        `따라서 $x=${x}$, $y=${y}$이다.`,
      ],
    };
  },
  check([a, c]) {
    const P = mMul(readM(String(a)), [[E("x")], [E("y")]]);
    const R = readM(String(c));
    const [x, y] = solve(
      [minus(P[0][0], R[0][0]), minus(P[1][0], R[1][0])],
      ["x", "y"],
    ).map((v) => int(rat(v)));
    return res(
      `$x=${x}$, $y=${y}$`,
      [eq("", P[0][0]), eq("", P[1][0])],
      [eq("x", x), eq("y", y)],
    );
  },
});

/**
 * 두 등식 p₁·s+q₁·t=r₁, p₂·s+q₂·t=r₂에서 t를 없애는 한 걸음. 곱하는 수는 양수로 고르고, t의 계수의 부호가 같으면
 * 빼고 다르면 더한다. 글은 «첫째 등식을 $3$배 한 식에서 둘째 등식을 빼면»의 꼴이다.
 * `bad`는 우변에는 수를 곱하지 않은 잘못(곱하는 수가 둘 다 1이면 «빼야 할 때 더한» 잘못)으로 얻는 s의 값이다.
 */
function cancel(
  p1: number,
  q1: number,
  r1: number,
  p2: number,
  q2: number,
  r2: number,
  t: string,
) {
  const g = gcd(q1, q2);
  const [m1, m2] = [Math.abs(q2) / g, Math.abs(q1) / g];
  const sub = q1 * q2 > 0;
  const sg = sub ? -1 : 1;
  const K = m1 * p1 + sg * m2 * p2;
  const R = m1 * r1 + sg * m2 * r2;
  const times = (k: number, name: string) =>
    k === 1 ? name : `${name}을 $${k}$배 한 식`;
  const say = sub
    ? `${times(m1, "첫째 등식")}에서 ${times(m2, "둘째 등식")}을 빼면`
    : // «첫째 등식과 둘째 등식을 2배 한 식을 더하면»은 두 등식을 모두 2배 한다고도 읽힌다(HC10403x 검토 63).
      `${times(m1, "첫째 등식")}에 ${times(m2, "둘째 등식")}을 더하면`;
  // 잘못: 곱하는 수가 있으면 우변에는 곱하지 않았고, 없으면 좌변끼리는 바르게 빼고(더하고) 우변끼리는 거꾸로
  // 더했다(뺐다). 어느 쪽이든 t는 없어지고 s의 계수는 K 그대로이다.
  const plain = m1 === 1 && m2 === 1;
  const badR = plain ? r1 - sg * r2 : r1 + sg * r2;
  const badSay = plain
    ? sub
      ? `두 등식을 빼어 $${t}$를 없앨 때 우변끼리는 더하여`
      : `두 등식을 더하여 $${t}$를 없앨 때 우변끼리는 빼어`
    : `$${t}$를 없애려고 등식에 수를 곱할 때 우변에는 곱하지 않아`;
  return { K, R, say, badK: K, badR, badSay };
}
/**
 * 두 등식 ax+by=u, cx+dy=w를 대입법으로 푸는 글. 계수가 ±1인 문자를 그 등식에서 다른 문자로 나타내 나머지 등식에
 * 넣는다. 그런 문자가 없으면 방법만 적는다. 넣어 정리한 식의 해가 (x, y)와 다르면 던진다.
 */
function substitute(
  a: number,
  b: number,
  u: number,
  c: number,
  d: number,
  w: number,
  x: number,
  y: number,
) {
  const eqs = [
    { name: "첫째 등식", co: { x: a, y: b }, r: u },
    { name: "둘째 등식", co: { x: c, y: d }, r: w },
  ];
  const val = { x, y };
  for (const [i, j] of [
    [0, 1],
    [1, 0],
  ])
    for (const v of ["y", "x"] as const) {
      const [e, f] = [eqs[i], eqs[j]];
      const k = e.co[v];
      if (Math.abs(k) !== 1) continue;
      const o = v === "y" ? "x" : "y";
      const q = e.co[o];
      // v = k(r - q·o)이므로 f에 넣으면 (f의 o의 계수 - f의 v의 계수 · k · q)o = f.r - f의 v의 계수 · k · r
      const K = f.co[o] - f.co[v] * k * q;
      const R = f.r - f.co[v] * k * e.r;
      if (K === 0 || R / K !== val[o]) throw Error("대입법의 해가 다릅니다.");
      const expr =
        o === "x" ? linT([-k * q, 0, k * e.r]) : linT([0, -k * q, k * e.r]);
      const got =
        K === 1
          ? `$${o}=${val[o]}$`
          : `$${co(K)}${o}=${R}$이므로 $${o}=${val[o]}$`;
      return `${e.name}에서 $${v}=${expr}$을 ${f.name}에 넣어 정리하면 ${got}이고, $${v}=${val[v]}$이다.`;
    }
  return `첫째 등식을 $y$에 대하여 풀어 둘째 등식에 넣는 대입법으로 풀어도 $x=${x}$, $y=${y}$이다.`;
}

/* ── 응용 · 단답형: 세 표의 곱 ─────────────────────────────────────────── */

const THEMES: readonly (readonly [menus: string[], stuff: string[]])[] = [
  [
    // 유부초밥은 김으로 싸지 않는다(HC10403x 검토 49, 50) — 김이 드는 음식으로.
    ["김밥", "주먹밥"],
    ["밥", "김"],
  ],
  [
    ["샌드위치", "토스트"],
    ["식빵", "달걀"],
  ],
  [
    ["떡볶이", "라볶이"],
    ["떡", "어묵"],
  ],
  [
    ["볶음밥", "오므라이스"],
    ["밥", "달걀"],
  ],
  [
    ["팬케이크", "와플"],
    ["밀가루", "우유"],
  ],
];
const CLASSES = ["사랑반", "믿음반"];
const threeTables = spec({
  key: "three-tables-cost",
  format: "단답형",
  difficulty: "응용",
  title: "세 표의 곱으로 구하는 재료의 값",
  ability: "problem_solving",
  plan: "AB가 반별로 드는 재료의 양, (AB)C가 반별 재료의 값임을 읽고 괄호의 차례대로 곱한다.",
  why: "세 표의 곱에서 앞의 곱이 무엇을 나타내는지 읽어야 다음 곱의 뜻이 정해진다.",
  concepts: [1, 4],
  pre: [TABLE],
  prompt: `다음 첫째 표는 두 반이 주문한 음식의 개수를, 둘째 표는 음식 한 개를 만드는 데 드는 재료의 양(단위)을, 셋째 표는 재료 한 단위의 값(원)을 나타낸 것이다.\n\n$@$\n\n$@$\n\n$@$\n\n세 표의 수를 차례대로 성분으로 하는 행렬을 각각 $A$, $B$, $C$라 할 때, 행렬 $(AB)C$를 이용하여 @이 주문한 음식을 만드는 데 드는 재료의 값은 몇 원인지 구하시오.`,
  args: [],
  more: {
    domain:
      "주문 개수 3~12, 재료의 양 1~4, 재료 한 단위의 값 100~900(100 간격), 이름 다섯 묶음, 두 반",
    when: "두 음식에 드는 재료의 양이 서로 다르다(같으면 표 하나가 쓰이지 않는다).",
    branch: "사랑반 / 믿음반",
    load: "답 3만 원 이하",
    each: () =>
      draw(
        "x03-three-tables",
        2000,
        span(0, 4),
        ...Array(4).fill(span(3, 12)),
        ...Array(4).fill(span(1, 4)),
        span(1, 9),
        span(1, 9),
        [0, 1],
      ).map(([t, a, b, c, d, e, f, g, h, p, q, i]) => [
        t,
        m2(a, b, c, d),
        m2(e, f, g, h),
        [[p * 100], [q * 100]],
        i,
      ]),
    test: (_t: number, A: M, B: M, C: M) =>
      (B[0][0] * B[1][1] === B[0][1] * B[1][0] && "재료의 양이 비례") ||
      (A[0][0] * A[1][1] === A[0][1] * A[1][0] && "두 반의 주문이 비례") ||
      (C[0][0] === C[1][0] && "두 재료의 값이 같음") ||
      (big(mul(mul(A, B), C).flat(), 30000) && "수가 큼"),
    same: (_t: number, A: M, B: M, C: M) => [tripleKey("tt", A, B, C)],
    count: 4,
  },
  make(t: number, A: M, B: M, C: M, i: number) {
    const [menus, stuff] = THEMES[t];
    const P = mul(A, B);
    const Q = mul(P, C);
    const v = Q[i][0];
    const cls = CLASSES[i];
    return {
      branch: cls,
      slots: [
        table(
          "반",
          menus,
          CLASSES.map((c, k) => [c, A[k]] as const),
        ),
        table(
          "음식",
          stuff,
          menus.map((m, k) => [m, B[k]] as const),
        ),
        table(
          "재료",
          ["값"],
          stuff.map((s, k) => [s, C[k]] as const),
        ),
        cls,
      ],
      answer: `$${v}$`,
      steps: [
        `$A$, $B$는 $2\\times 2$ 행렬, $C$는 $2\\times 1$ 행렬이다. $AB$의 $(i, j)$ 성분은 제$i$행의 반이 주문한 음식을 만드는 데 드는 제$j$열의 재료의 양이다.`,
        `$AB$의 성분은 차례로 $${entryT(A, B, 0, 0)}$, $${entryT(A, B, 0, 1)}$, $${entryT(A, B, 1, 0)}$, $${entryT(A, B, 1, 1)}$이므로 $AB=${mat(P)}$이다.`,
        `$(AB)C$는 $2\\times 1$ 행렬이고, 그 성분은 차례로 사랑반, 믿음반의 재료의 값이다. 그 성분은 $${entryT(P, C, 0, 0)}$, $${entryT(P, C, 1, 0)}$이다.`,
        `따라서 ${cls}이 주문한 음식을 만드는 데 드는 재료의 값은 $${v}$원이다.`,
      ],
    };
  },
  check([t1, t2, t3, who]) {
    const P = mMul(tableM(String(t1)), tableM(String(t2)));
    const Q = mMul(P, tableM(String(t3)));
    const k = readTable(String(t1)).rows.findIndex(
      (r) => r.name === String(who),
    );
    need(k >= 0, "반을 읽을 수 없습니다.");
    return res(
      int(Q[k][0]),
      P.flat().map((x) => eq("", x)),
      Q.map((r) => eq("", r[0])),
    );
  },
});

/* ── 심화하 · 단답형: 두 차례의 곱과 이차방정식 ──────────────────────── */

const outerInner = spec({
  key: "row-column-both-orders",
  format: "단답형",
  difficulty: "심화하",
  title: "두 차례의 곱의 조건으로 정하는 성분",
  ability: "reasoning",
  plan: "BA의 성분의 합으로 x의 이차방정식을 세워 두 근을 구하고, AB의 성분의 부호로 하나를 고른 뒤 BA의 (2, 1) 성분을 계산한다.",
  why: "1×2와 2×1 행렬은 곱하는 차례에 따라 크기가 다르다는 것을 쓰고, 이차방정식의 두 근 가운데 부호 조건에 맞는 것을 골라야 한다.",
  concepts: [1, 2],
  pre: [FACTOR],
  prompt: `두 행렬 $A=\\begin{pmatrix}x&@\\end{pmatrix}$, $B=\\begin{pmatrix}@\\\\x\\end{pmatrix}$에 대하여 행렬 $BA$의 모든 성분의 합이 $@$이고 행렬 $AB$의 성분이 @일 때, 행렬 $BA$의 $(2, 1)$ 성분을 구하시오. (단, $x$는 실수이다.)`,
  args: [],
  more: {
    domain: "p, q ±1~6(p+q≠0), 고르는 근 r ±1~7, 버리는 근 -(p+q)-r",
    when: "두 근의 부호가 달라 AB의 성분의 부호가 하나만 고른다. 두 근의 제곱이 다르다(r+r'≠0).",
    branch: "x가 양수 / 음수",
    load: "주어진 합의 절댓값 60 이하",
    each: () =>
      draw("x03-row-column", 2500, nonzero(6), nonzero(6), nonzero(7)),
    test: (p: number, q: number, r: number) => {
      const r2 = -(p + q) - r;
      const S = (r + p) * (r + q);
      return (
        (p + q === 0 && "AB가 0") ||
        (p === q && "두 성분이 같음") ||
        (r2 === 0 && "버리는 근이 0") ||
        (r * r2 >= 0 && "부호가 하나를 고르지 못함") ||
        (S === 0 && "합이 0") ||
        (big([S, r * r], 60) && "수가 큼")
      );
    },
    // p, q를 맞바꾸거나 (x, p, q)의 부호를 함께 바꾸면 같은 문항이다. 함께 k배 하면 합이 k²배가 된다.
    same: (p: number, q: number, r: number) => {
      const s = p + q > 0 ? 1 : -1;
      const g = gcd(gcd(p, q), r);
      const [u, w] = [(s * p) / g, (s * q) / g].sort((x, y) => x - y);
      return [`rcb:${u},${w},${(s * r) / g}`];
    },
    count: 4,
  },
  make(p: number, q: number, r: number) {
    const k = p + q;
    const r2 = -k - r;
    const S = (r + p) * (r + q);
    const sign = k * r > 0 ? "양수" : "음수";
    const [lo, hi] = [r, r2].sort((x, y) => x - y);
    return {
      branch: r > 0 ? "x가 양수" : "x가 음수",
      slots: [p, q, S, sign],
      answer: `$${r * r}$`,
      steps: [
        `$A$는 $1\\times 2$ 행렬, $B$는 $2\\times 1$ 행렬이므로 $AB$는 $1\\times 1$ 행렬이고 $BA$는 $2\\times 2$ 행렬이다.`,
        `$AB=\\begin{pmatrix}x\\times ${wrap(q)}+${wrap(p)}\\times x\\end{pmatrix}=\\begin{pmatrix}${co(k)}x\\end{pmatrix}$이고, $BA=\\begin{pmatrix}${co(q)}x&${p * q}\\\\x^2&${co(p)}x\\end{pmatrix}$이다.`,
        `$BA$의 모든 성분의 합은 $${polyT([1, k, p * q], "x")}$이므로 $${polyT([1, k, p * q], "x")}=${S}$에서 $${polyT([1, k, p * q - S], "x")}=0$, $(x${sgn(-lo)})(x${sgn(-hi)})=0$이다. 따라서 $x=${lo}$ 또는 $x=${hi}$이다.`,
        `$AB$의 성분 $${co(k)}x$가 ${sign}이어야 하므로 $x=${r2}$는 버리고 $x=${r}$이다.`,
        `따라서 $BA$의 $(2, 1)$ 성분은 $x^2=${r * r}$이다.`,
      ],
    };
  },
  check([p, q, S, sign]) {
    const A: SM = [[E("x"), E(String(p))]];
    const B: SM = [[E(String(q))], [E("x")]];
    const total = sumOf(mMul(B, A));
    const ab = mMul(A, B)[0][0];
    const want = String(sign) === "양수" ? 1 : String(sign) === "음수" ? -1 : 0;
    need(want !== 0, "부호를 읽을 수 없습니다.");
    const all: number[] = [];
    for (let x = -80; x <= 80; x++)
      if (int(put(total, "x", x)) === Number(S)) all.push(x);
    need(all.length === 2, "BA의 성분의 합으로 x가 둘로 정해지지 않습니다.");
    const fit = all.filter((x) => Math.sign(int(put(ab, "x", x))) === want);
    need(fit.length === 1, "부호 조건으로 x가 하나로 정해지지 않습니다.");
    const [x] = fit;
    return res(int(put(mMul(B, A)[1][0], "x", x)), [
      eq("x", all[0]),
      eq("x", all[1]),
    ]);
  },
});

/* ── 심화중 · 단답형: 제곱이 실수배인 행렬 ────────────────────────────── */

const squareMultiple = spec({
  key: "square-equals-multiple",
  format: "단답형",
  // 검토(HC10403x 108~111): (1, 1) 성분의 이차방정식 하나와 조건 하나로 끝나 심화중보다 쉽다 — 심화하로 옮긴다.
  difficulty: "심화하",
  title: "제곱이 자신의 실수배인 행렬의 성분",
  ability: "reasoning",
  plan: "A^2과 kA의 (1, 2) 성분을 비교해 a+b=k를 얻고, (1, 1) 성분을 비교한 이차방정식의 두 근 가운데 조건에 맞는 것을 고른다.",
  why: "(1, 2) 성분에서 0이 아닌 수로 나누어 a+b를 정하는 해석과, (1, 1) 성분의 이차방정식이 내는 두 경우를 주어진 조건으로 가르는 판단이 함께 든다.",
  concepts: [1, 3],
  pre: [FACTOR, SYSTEM],
  prompt: `행렬 $A=\\begin{pmatrix}a&@\\\\@&b\\end{pmatrix}$에 대하여 $A^2=@A$이고 $@$일 때, 행렬 $A^2$의 $(1, 1)$ 성분을 구하시오. (단, $a$, $b$는 실수이다.)`,
  args: [],
  more: {
    domain:
      "두 근 a₁(고르는 근), a₂ ±1~7(k=a₁+a₂≠0, a₁a₂=pq), p ±1~6, 조건은 대소(a<b · a>b) 또는 부호(a>0 · a<0)",
    when: "pq가 정수로 나뉘고, 부호 조건이면 두 근의 부호가 다르다. 두 경우의 답 ka₁, ka₂가 다르다.",
    branch: "대소 조건 / 부호 조건",
    load: "주어진 수와 답의 절댓값 60 이하",
    each: () =>
      draw(
        "x03-square-multiple",
        4000,
        nonzero(7),
        nonzero(7),
        nonzero(6),
        [0, 1],
      ),
    test: (a1: number, a2: number, p: number, form: number) => {
      const k = a1 + a2;
      const q = (a1 * a2) / p;
      return (
        (a1 === a2 && "중근") ||
        (k === 0 && "k가 0") ||
        (!Number.isInteger(q) && "q가 정수가 아님") ||
        (form === 1 && a1 * a2 > 0 && "부호가 하나를 고르지 못함") ||
        (big([k * a1, k * p, k * q], 60) && "수가 큼")
      );
    },
    same: (a1: number, a2: number, p: number) =>
      squareKeys(m2(a1, p, (a1 * a2) / p, a2)),
    count: 4,
  },
  make(a1: number, a2: number, p: number, form: number) {
    const k = a1 + a2;
    const pq = a1 * a2;
    const q = pq / p;
    const v = a1 * a1 + pq;
    const cond =
      form === 0 ? (a1 < a2 ? "a<b" : "a>b") : a1 > 0 ? "a>0" : "a<0";
    const [lo, hi] = [a1, a2].sort((x, y) => x - y);
    /** c(a+b): 계수 1은 쓰지 않고, -1이면 -(a+b) */
    const ab = (c: number) =>
      c === 1 ? "a+b" : c === -1 ? "-(a+b)" : `${c}(a+b)`;
    const split =
      p === 1
        ? `두 행렬의 $(1, 2)$ 성분을 비교하면 $a+b=${k}$이다.`
        : p === -1
          ? `두 행렬의 $(1, 2)$ 성분을 비교하면 $-(a+b)=${-k}$이므로 $a+b=${k}$이다.`
          : `두 행렬의 $(1, 2)$ 성분을 비교하면 $${ab(p)}=${k * p}$이고 $${p}\\neq 0$이므로 $a+b=${k}$이다.`;
    return {
      branch: form === 0 ? "대소 조건" : "부호 조건",
      slots: [p, q, k, cond],
      answer: `$${v}$`,
      steps: [
        `$A^2=AA=\\begin{pmatrix}a^2${sgn(pq)}&${ab(p)}\\\\${ab(q)}&b^2${sgn(pq)}\\end{pmatrix}$이고, $${k}A=\\begin{pmatrix}${co(k)}a&${k * p}\\\\${k * q}&${co(k)}b\\end{pmatrix}$이다.`,
        split,
        `$(1, 1)$ 성분을 비교하면 $a^2${sgn(pq)}=${co(k)}a$이므로 $${polyT([1, -k, pq])}=0$, $(a${sgn(-lo)})(a${sgn(-hi)})=0$에서 $a=${lo}$ 또는 $a=${hi}$이다.`,
        `$a=${lo}$이면 $b=${k - lo}$, $a=${hi}$이면 $b=${k - hi}$이고, 어느 경우에도 $(2, 1)$ 성분 $${ab(q)}=${k * q}$와 $(2, 2)$ 성분 $b^2${sgn(pq)}=${co(k)}b$가 성립한다.`,
        `$${cond}$이므로 $a=${a1}$, $b=${a2}$이다.`,
        `따라서 $A^2$의 $(1, 1)$ 성분은 $${wrap(a1)}^2${sgn(pq)}=${v}$이다.`,
      ],
    };
  },
  check([p, q, k, cond]) {
    const A: SM = [
      [E("a"), E(String(p))],
      [E(String(q)), E("b")],
    ];
    const S = mMul(A, A);
    const kA = mScale(Number(k), A);
    const m = /^([ab])([<>])(0|b)$/.exec(String(cond).trim());
    need(!!m, "조건을 읽을 수 없습니다.");
    const found: [number, number][] = [];
    // 근의 범위는 ±7이고 답은 ±60 이하라, 정수 ±25를 훑으면 두 경우를 다 만난다.
    for (let a = -25; a <= 25; a++)
      for (let b = -25; b <= 25; b++) {
        const at = (s: (typeof S)[number][number]) =>
          int(put(put(s, "a", a), "b", b));
        if (
          [0, 1].every((i) => [0, 1].every((j) => at(S[i][j]) === at(kA[i][j])))
        )
          found.push([a, b]);
      }
    need(found.length === 2, "조건 없이 두 경우가 나오지 않습니다.");
    const ok = found.filter(([a, b]) => {
      const l = m![1] === "a" ? a : b;
      const r = m![3] === "b" ? b : 0;
      return m![2] === "<" ? l < r : l > r;
    });
    need(ok.length === 1, "조건으로 하나가 정해지지 않습니다.");
    const [[a, b]] = ok;
    return res(int(put(put(S[0][0], "a", a), "b", b)), [
      eq("a", found[0][0]),
      eq("a", found[1][0]),
    ]);
  },
});

/* ── 심화상 · 단답형: 자연수 조건에서 곱의 두 성분의 곱의 최댓값 ─────── */

const splitValue = (B: M, N: number, x: number) => {
  const [[u, v]] = mul([[x, N - x]], B);
  return u * v;
};
const bestSplit = spec({
  key: "best-split-product",
  format: "단답형",
  // 검토(HC10403x 132~135): 한 문자로 바꾼 이차식의 최댓값을 자연수에서 찾는 한 갈래라 심화상보다 쉽다 — 심화하로 옮긴다.
  difficulty: "심화하",
  title: "합이 정해진 두 자연수로 만든 곱의 성분의 곱의 최댓값",
  ability: "reasoning",
  plan: "AB의 두 성분을 x, y의 식으로 쓰고 y=N-x를 넣어 uv를 x의 이차식으로 나타낸 뒤, 축에 가까운 두 자연수에서의 값을 견준다.",
  why: "자연수 조건으로 x의 범위를 정하는 해석과, 이차식이 가장 큰 x가 자연수가 아니어서 축 양쪽의 두 자연수를 견주는 판단이 함께 든다.",
  concepts: [1],
  pre: [QMAX, LINEAR],
  prompt: `두 행렬 $A=\\begin{pmatrix}x&y\\end{pmatrix}$, $B=@$에 대하여 $AB=\\begin{pmatrix}u&v\\end{pmatrix}$라 하자. 두 자연수 $x$, $y$에 대하여 $x+y=@$일 때, $uv$의 최댓값을 구하시오.`,
  args: [],
  more: {
    domain: "B의 성분 1~9, x+y=N은 6~16",
    when: "uv의 이차항의 계수가 음수이고, 축이 1과 N-1 사이의 자연수가 아닌 곳에 있으며, 축에 가까운 두 자연수에서의 값이 다르다.",
    branch: "축의 왼쪽 자연수에서 최대 / 오른쪽 자연수에서 최대",
    load: "답 3000 이하",
    each: () =>
      draw(
        "x03-best-split",
        4000,
        ...Array(4).fill(span(1, 9)),
        span(6, 16),
      ).map(([p, q, r, s, N]) => [m2(p, q, r, s), N]),
    test: (B: M, N: number) => {
      const [[p, q], [r, s]] = B;
      const al = (p - r) * (q - s);
      if (al >= 0) return "최댓값이 축에서 나오지 않음";
      const be = (p - r) * s * N + (q - s) * r * N;
      const x0 = -be / (2 * al);
      const fl = Math.floor(x0);
      return (
        (Number.isInteger(x0) && "축이 자연수") ||
        (!(x0 > 1 && x0 < N - 1) && "축이 범위 밖") ||
        (splitValue(B, N, fl) === splitValue(B, N, fl + 1) && "두 값이 같음") ||
        (big([splitValue(B, N, fl), splitValue(B, N, fl + 1)], 3000) &&
          "수가 큼")
      );
    },
    same: (B: M, N: number) => [`bs:${tableKey(B)},${N}`],
    count: 4,
  },
  make(B: M, N: number) {
    const [[p, q], [r, s]] = B;
    const al = (p - r) * (q - s);
    const be = (p - r) * s * N + (q - s) * r * N;
    const ga = r * N * s * N;
    const x0 = -be / (2 * al);
    const fl = Math.floor(x0);
    const ce = fl + 1;
    const [f1, f2] = [splitValue(B, N, fl), splitValue(B, N, ce)];
    const best = f1 > f2 ? fl : ce;
    return {
      branch:
        f1 > f2 ? "축의 왼쪽 자연수에서 최대" : "축의 오른쪽 자연수에서 최대",
      slots: [mat(B), N],
      answer: `$${Math.max(f1, f2)}$`,
      steps: [
        `$AB=\\begin{pmatrix}${linT([p, r, 0])}&${linT([q, s, 0])}\\end{pmatrix}$이므로 $u=${linT([p, r, 0])}$, $v=${linT([q, s, 0])}$이다.`,
        `$y=${N}-x$를 넣으면 $u=${linT([p - r, 0, r * N])}$, $v=${linT([q - s, 0, s * N])}$이므로 $uv=${polyT([al, be, ga], "x")}$이다.`,
        `이 이차식의 이차항의 계수가 음수이므로 그래프의 축 $x=${frT(x0)}$에 가까울수록 값이 크다. $x$, $y$가 자연수이므로 $x$는 $1$ 이상 $${N - 1}$ 이하의 자연수이고, 축에 가까운 $x=${fl}$, $x=${ce}$에서의 값을 견준다.`,
        `$x=${fl}$이면 $uv=${f1}$이고, $x=${ce}$이면 $uv=${f2}$이다.`,
        `따라서 $x=${best}$, $y=${N - best}$일 때 $uv$의 최댓값은 $${Math.max(f1, f2)}$이다.`,
      ],
    };
  },
  check([b, N]) {
    const B = readM(String(b));
    let best = -Infinity;
    const seen: number[] = [];
    for (let x = 1; x < Number(N); x++) {
      const [[u, v]] = mMul([[E(String(x)), E(String(Number(N) - x))]], B);
      const w = int(u) * int(v);
      seen.push(w);
      best = Math.max(best, w);
    }
    need(seen.length > 1, "자연수 x, y가 없습니다.");
    const near = seen.filter((w) => w === best);
    need(near.length === 1, "최댓값을 내는 x가 하나가 아닙니다.");
    return res(best);
  },
});

export const x03extra: HighSpec[] = [
  entrySum,
  formulaEntry,
  chainProduct,
  columnSystem,
  threeTables,
  outerInner,
  squareMultiple,
  bestSplit,
];
