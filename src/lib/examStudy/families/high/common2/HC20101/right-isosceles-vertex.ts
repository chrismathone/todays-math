/**
 * 1-22 직각이등변삼각형이 되도록 하는 꼭짓점 (심화하 · 단답형 · 그림 없음). 설계 §1 #22.
 *
 * 판단 둘: ① 직각인 꼭짓점이 어디인지에 따라 두 거리 조건을 세운다 — ∠A=90° 이면 CA²=AB², CB²=2AB²(피타고라스 정리) ·
 * ∠C=90° 이면 CA²=CB²=AB²/2. ② 두 식을 빼서 얻은 일차식을 한 식에 대입하여 두 점을 구하고, 조건(한 좌표의 부호)으로 하나를
 * 고른다. 갈래: ∠A=90° / ∠C=90° · 빗변이 비스듬함 / ∠C=90° · 빗변이 축에 나란함.
 * 회전 · 기울기를 쓰지 않는다(직선의 방정식은 뒤 차시). 중점 공식도 쓰지 않는다.
 *
 * 같은 수: 평행이동 · 90° 회전 · 축 대칭은 쌍둥이 → 열쇠는 (직각인 꼭짓점, 밑변의 두 좌표의 차의 절댓값). 1-11 과는 다른 판단이다.
 */
import { int, need, res } from "../../check";
import { sgn } from "../../mp";
import type { Pt } from "../../plot";
import { spec } from "../../spec";
import { P, d2, gcd, wr, xy } from "./kit";

const KEY = "right-isosceles-vertex";
/** A(x1, y1), B(x2, y2) · kind 0: ∠A=90° · 1: ∠C=90° · axis: 조건을 거는 좌표(0 x · 1 y) */
type Args = [
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: number,
  axis: number,
];
const BRANCH = [
  "∠A=90°",
  "∠C=90° · 빗변이 비스듬함",
  "∠C=90° · 빗변이 축에 나란함",
];

const vsq = (v: string, c: number) =>
  c === 0 ? `${v}^2` : `(${v}${sgn(-c)})^2`;
const nsq = (a: number, b: number) =>
  b === 0 ? `${wr(a)}^2` : a === 0 ? `${wr(-b)}^2` : `(${a}-${wr(b)})^2`;
const lineText = (p: number, q: number, c: number) => {
  const t = (k: number, v: string, first: boolean) =>
    k === 0
      ? ""
      : `${first ? (k < 0 ? "-" : "") : k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}${v}`;
  return `${t(p, "x", true)}${t(q, "y", p === 0)}=${c}`;
};

function partsOf(...x: Args) {
  const [x1, y1, x2, y2, kind] = x;
  const A: Pt = [x1, y1];
  const B: Pt = [x2, y2];
  const [d, e] = [x2 - x1, y2 - y1];
  const N = d * d + e * e;
  // 두 거리 조건 CA² = r2, CB² = s2
  const [r2, s2] = kind === 0 ? [N, 2 * N] : [N / 2, N / 2];
  // 두 점
  const C: Pt[] =
    kind === 0
      ? [1, -1].map((s) => [x1 - s * e, y1 + s * d] as Pt)
      : [1, -1].map((s) => [x1 + (d - s * e) / 2, y1 + (e + s * d) / 2] as Pt);
  // CA² − CB² = r2 − s2 를 전개: 2d·x + 2e·y = r2 − s2 + x2² + y2² − x1² − y1²
  let [p, q, c] = [
    2 * d,
    2 * e,
    r2 - s2 + x2 * x2 + y2 * y2 - x1 * x1 - y1 * y1,
  ];
  const g = gcd(gcd(Math.abs(p), Math.abs(q)), Math.abs(c)) || 1;
  [p, q, c] = [p / g, q / g, c / g];
  if (p < 0 || (p === 0 && q < 0)) [p, q, c] = [-p, -q, -c];
  const axisLine = p === 0 || q === 0;
  const free: "x" | "y" = axisLine
    ? q === 0
      ? "y"
      : "x"
    : Math.abs(q) === 1
      ? "x"
      : "y";
  const fi = free === "x" ? 0 : 1;
  return { A, B, d, e, N, r2, s2, C, p, q, c, axisLine, free, fi };
}
function chosen(...x: Args) {
  const s = partsOf(...x);
  const k = x[5];
  const [u, v] = [s.C[0]![k]!, s.C[1]![k]!];
  if (u * v >= 0) return undefined;
  return u > 0 ? s.C[0]! : s.C[1]!;
}
const sameXY = (...x: Args) => {
  const c0 = chosen(...x);
  return !!c0 && c0[0] === c0[1];
};
const branchOf = (...x: Args) =>
  x[4] === 0 ? 0 : x[0] === x[2] || x[1] === x[3] ? 2 : 1;
const keyOf = (...x: Args) => {
  const s = partsOf(...x);
  // 재검토 5: 배수 · 부호까지 지운다(두 좌표의 차의 비)
  const g = gcd(Math.abs(s.d), Math.abs(s.e)) || 1;
  const [u, v] = [Math.abs(s.d) / g, Math.abs(s.e) / g].sort((a, b) => a - b);
  return `riso:${x[4]}:${u}:${v}`;
};
const angle = (k: number) =>
  k === 0 ? `\\angle ${P("A")}=90^{\\circ}` : `\\angle ${P("C")}=90^{\\circ}`;

export const rightIsoscelesVertex = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화하",
  title: "직각이등변삼각형이 되도록 하는 꼭짓점",
  ability: "reasoning",
  plan: "직각인 꼭짓점에 따라 두 거리 조건을 세우고, 두 식을 빼서 얻은 일차식을 한 식에 대입하여 두 점을 구한 뒤 조건으로 하나를 고른다.",
  why: "직각인 꼭짓점이 어디인지에 따라 같은 두 변과 빗변이 달라지는 판단과, 두 거리 조건을 연립하여 두 점을 얻고 조건으로 고르는 판단이 이어진다.",
  concepts: [2, 4],
  pre: ["HC10206", "HC10219"],
  prompt: [0, 1].flatMap((k) =>
    ["x", "y"].map(
      (v) =>
        `좌표평면 위의 두 점 $${P("A")}(@, @)$, $${P("B")}(@, @)$에 대하여 삼각형 $${P("ABC")}$가 $${angle(k)}$인 직각이등변삼각형이 되도록 하는 점 $${P("C")}$의 $${v}$좌표가 양수일 때, 점 $${P("C")}$의 좌표를 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain: "A, B 의 좌표는 절댓값 1 ~ 5 의 정수, C 는 격자점",
    when: "두 점 C 의 조건을 거는 좌표의 부호가 서로 다르다. 비스듬한 일차식은 한 문자의 계수가 ±1 이다. C 가 좌표축 위에 있지 않다. ∠C=90° 이면 두 좌표의 차의 짝이 같다(C 가 격자점).",
    branch: BRANCH.join(" / "),
    load: "C 의 좌표의 절댓값 9 이하",
    // 재검토 HC20101c-2: 154 는 150 을 45도 돌린 것과 같아 A(-2, -2), B(-1, 5) 로 바꾸었다(빗변의 차 1:7 — 다른 ∠C=90°
    // 문항과 45도 회전으로도 겹치지 않는다). 검토가 준 A(2, -3), B(-1, 2) 는 대입한 식에 분수가 나온다. 나머지 아홉은 앞 판 그대로다.
    each: () => [
      [-2, -5, -2, 1, 1, 0],
      [-5, 1, -3, 2, 0, 1],
      [-5, -1, 1, 1, 1, 1],
      [-1, 2, -2, -2, 0, 0],
      [4, 1, -1, 2, 1, 1],
      [1, 4, 2, -3, 0, 0],
      [-2, -2, -1, 5, 1, 0],
      [2, 2, -4, 3, 0, 1],
      [2, -2, -1, 1, 0, 0],
      [-1, -3, 3, 1, 1, 1],
    ],
    test: (...x) => {
      const [x1, y1, x2, y2, kind] = x;
      if (x1 === x2 && y1 === y2) return "두 점이 같다";
      const s = partsOf(...x);
      if (kind === 1 && (s.d - s.e) % 2 !== 0) return "C 가 격자점이 아니다";
      return (
        (!chosen(...x) && "조건으로 두 점이 갈리지 않는다") ||
        (!s.axisLine &&
          Math.abs(s.p) !== 1 &&
          Math.abs(s.q) !== 1 &&
          "대입한 식에 분수가 나온다") ||
        (s.C.some((t) => t[0] === 0 || t[1] === 0) &&
          "C 가 좌표축 위에 있다") ||
        (s.C.some((t) => Math.abs(t[0]) > 9 || Math.abs(t[1]) > 9) &&
          "C 가 멀다") ||
        (s.N > 50 && "변이 길다") ||
        (kind === 0 && s.N < 5 && "변이 짧다") ||
        // 축에 나란한 일차식의 고정된 값이 A 의 좌표와 같으면 «0의 제곱»이 나온다
        (s.axisLine &&
          s.C[0]![1 - s.fi] === s.A[1 - s.fi] &&
          "고정된 좌표가 A 의 좌표와 같다") ||
        // 재검토 5: 답의 두 좌표가 같으면 구한 x, y 를 뒤바꿔 적어도 정답이다
        (sameXY(...x) && "답의 두 좌표가 같다") ||
        false
      );
    },
    twin: (...x) => keyOf(...x),
    same: (...x) => [keyOf(...x)],
    count: 10,
    audit: (...x) => {
      // 다른 길: 고른 점에서 직각(두 변의 내적 0)과 같은 두 변을 다시 확인
      const s = partsOf(...x);
      const C = chosen(...x)!;
      const [V, U, W] = x[4] === 0 ? [s.A, s.B, C] : [C, s.A, s.B];
      const dot = (U[0] - V[0]) * (W[0] - V[0]) + (U[1] - V[1]) * (W[1] - V[1]);
      if (dot !== 0 || d2(V, U) !== d2(V, W))
        return "고른 점이 직각이등변삼각형을 만들지 않는다";
      return false;
    },
  },
  make(...x) {
    const [x1, y1, x2, y2, kind, axis] = x;
    const s = partsOf(...x);
    const C = chosen(...x)!;
    const { p, q, c, free, fi, r2, s2, N } = s;
    const other = free === "x" ? "y" : "x";
    const ab2 = [x1 === x2 ? "" : nsq(x2, x1), y1 === y2 ? "" : nsq(y2, y1)]
      .filter(Boolean)
      .join("+");
    const eqA = `${vsq("x", x1)}+${vsq("y", y1)}=${r2}`;
    const eqB = `${vsq("x", x2)}+${vsq("y", y2)}=${s2}`;
    const steps = [
      `점 $${P("C")}$의 좌표를 $(x, y)$라 하면 $\\overline{${P("AB")}}^2=${ab2}=${N}$이다.`,
      kind === 0
        ? `$${angle(0)}$인 직각이등변삼각형이므로 $\\overline{${P("CA")}}=\\overline{${P("AB")}}$이고, 피타고라스 정리에 의하여 $\\overline{${P("CB")}}^2=\\overline{${P("AB")}}^2+\\overline{${P("CA")}}^2=${s2}$이다. 곧 $${eqA}$, $${eqB}$이다.`
        : `$${angle(1)}$인 직각이등변삼각형이므로 $\\overline{${P("CA")}}=\\overline{${P("CB")}}$이고, 피타고라스 정리에 의하여 $\\overline{${P("CA")}}^2+\\overline{${P("CB")}}^2=${N}$이므로 $\\overline{${P("CA")}}^2=\\overline{${P("CB")}}^2=${r2}$이다. 곧 $${eqA}$, $${eqB}$이다.`,
      `두 식을 빼면 $x^2$, $y^2$이 지워져 $${lineText(p, q, c)}$이다.`,
    ];
    const pts = [...s.C].sort((u, v) => u[fi]! - v[fi]!);
    if (s.axisLine) {
      const v0 = pts[0]![1 - fi]!;
      const a0 = s.A[1 - fi]!;
      const af = s.A[fi]!;
      const rest = r2 - (v0 - a0) ** 2;
      const k = Math.sqrt(rest);
      need(Number.isInteger(k), "근이 정수가 아닙니다.");
      steps.push(
        `$${other}=${v0}$를 $${eqA}$에 넣으면 $${vsq(free, af)}=${r2}-${(v0 - a0) ** 2}=${rest}$이므로 $${free}=${pts[0]![fi]}$ 또는 $${free}=${pts[1]![fi]}$이다.`,
      );
    } else {
      const [ca, co] = fi === 0 ? [p, q] : [q, p];
      const alpha = c / co;
      const beta = -ca / co;
      const [s1, t1] = fi === 0 ? [x1, y1] : [y1, x1]; // s1: free 쪽 A 좌표, t1: other 쪽
      // (free − s1)² + (α + β·free − t1)² = r2
      const A2 = 1 + beta * beta;
      const B2 = -2 * s1 + 2 * beta * (alpha - t1);
      const C2 = s1 * s1 + (alpha - t1) ** 2 - r2;
      const g = gcd(gcd(A2, Math.abs(B2)), Math.abs(C2)) || 1;
      const [qa, qb, qc] = [A2 / g, B2 / g, C2 / g];
      const aff = `${other}=${beta === 1 ? free : beta === -1 ? `-${free}` : `${beta}${free}`}${alpha === 0 ? "" : sgn(alpha)}`;
      const quad = `${qa === 1 ? "" : qa}${free}^2${qb === 0 ? "" : `${qb < 0 ? "-" : "+"}${Math.abs(qb) === 1 ? "" : Math.abs(qb)}${free}`}${qc === 0 ? "" : sgn(qc)}=0`;
      const [r1, r2b] = [pts[0]![fi]!, pts[1]![fi]!];
      need(
        qa * r1 * r1 + qb * r1 + qc === 0 &&
          qa * r2b * r2b + qb * r2b + qc === 0,
        "이차방정식의 근이 다릅니다.",
      );
      const fac = (r: number) => (r === 0 ? free : `(${free}${sgn(-r)})`);
      steps.push(
        `$${aff}$를 $${eqA}$에 대입하여 정리하면 $${quad}$이고, ${qa === 1 ? `$${fac(r1)}${fac(r2b)}=0$` : "이 이차방정식을 풀면"}에서 $${free}=${r1}$ 또는 $${free}=${r2b}$이다.`,
        `$${free}=${r1}$일 때 $${other}=${pts[0]![1 - fi]}$, $${free}=${r2b}$일 때 $${other}=${pts[1]![1 - fi]}$이다.`,
      );
    }
    const coord = axis === 0 ? "x" : "y";
    steps.push(
      `점 $${P("C")}$는 $${xy(...pts[0]!)}$ 또는 $${xy(...pts[1]!)}$이고, 이 가운데 $${coord}$좌표가 양수인 것은 $${xy(...C)}$이다.`,
      `따라서 점 $${P("C")}$의 좌표는 $${xy(...C)}$이다.`,
    );
    return {
      branch: BRANCH[branchOf(...x)]!,
      form: kind * 2 + axis,
      slots: [x1, y1, x2, y2],
      answer: `$${xy(...C)}$`,
      steps,
    };
  },
  check(slots, form) {
    const [x1, y1, x2, y2] = slots.map(int);
    const [kind, axis] = [Math.floor(form / 2), form % 2];
    const A: Pt = [x1!, y1!];
    const B: Pt = [x2!, y2!];
    // 다른 길: 격자점마다 직각(내적 0)과 같은 두 변을 본다
    const hits: Pt[] = [];
    for (let x = -15; x <= 15; x++)
      for (let y = -15; y <= 15; y++) {
        const C: Pt = [x, y];
        const [V, U, W] = kind === 0 ? [A, B, C] : [C, A, B];
        const dot =
          (U[0] - V[0]) * (W[0] - V[0]) + (U[1] - V[1]) * (W[1] - V[1]);
        if (dot === 0 && d2(V, U) === d2(V, W) && d2(V, U) > 0) hits.push(C);
      }
    need(hits.length === 2, "꼭짓점이 둘이 아닙니다.");
    const ok = hits.filter((h) => h[axis]! > 0);
    need(ok.length === 1, "조건에 맞는 점이 하나가 아닙니다.");
    const N = d2(A, B);
    return res(`$${xy(...ok[0]!)}$`, [N, kind === 0 ? 2 * N : N / 2]);
  },
});
