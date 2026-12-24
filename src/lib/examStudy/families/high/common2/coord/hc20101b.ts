/**
 * HC20101 두 점 사이의 거리(1) — 심화 칸 유형의 순수한 짝(설계 §7.1 · §10.3). ★ 는 공통수학1 의 판단(근의 공식 ·
 * 판별식 · 이차부등식)을 빼면 답이 정해지지 않는 것이다. 해설은 거리 공식과 그 판단으로만 쓴다.
 */
import { argmin1, rotate, roots } from "./brute";
import { type Lin, type Q, type Surd, at, d2Lin, q, qval, quadRoots, rational, seq, ssum, sub3, sval } from "./exact";
import { type P, collinear, cross, d2, discSign, isInt } from "./geom";
import { itemKey } from "./key";
import { AXIS, type Kit, grid } from "./kit";

const pairs = (pts: readonly P[]) => pts.flatMap((a, i) => pts.slice(i + 1).map((b) => [a, b] as const));
const sideOf = (A: P, B: P) => (A[1] === 0 || B[1] === 0 ? "한 점이 축 위" : Math.sign(A[1]) === Math.sign(B[1]) ? "두 점이 축의 같은 쪽" : "두 점이 축의 반대쪽");
const onX = { u: [1, 0], v: [0, 0] } as const satisfies Lin;

/* 1-7 하단 두 점까지 거리의 비가 m:n 인 x축 위의 점 — 가능한 x좌표의 합 */
type RatioArgs = readonly [A: P, B: P, m: number, n: number];
const ratioCoef = ([A, B, m, n]: RatioArgs) =>
  sub3(d2Lin(A, onX).map((c) => n * n * c), d2Lin(B, onX).map((c) => m * m * c)); // n²PA² - m²PB²
export const ratioOnAxis: Kit<RatioArgs, Q> = {
  id: "1-7",
  domain: () =>
    pairs(grid(-4, 6)).flatMap(([A, B]) =>
      ([[1, 2], [2, 1], [1, 3], [2, 3]] as const).map(([m, n]) => [A, B, m, n] as const),
    ),
  solve: (r) => {
    const rs = quadRoots(...ratioCoef(r));
    if (rs.length !== 2) throw new Error("두 점이 아니다");
    return ssum(rs).a;
  },
  brute: ([A, B, m, n]) => [
    roots((p) => n * Math.sqrt(d2([p, 0], A)) - m * Math.sqrt(d2([p, 0], B)), -80, 80, 4000).reduce((s, v) => s + v, 0),
  ],
  num: (r) => [qval(r)],
  branch: ([A, B]) => sideOf(A, B),
  key: ([A, B, m, n]) =>
    itemKey("C", "ratio-axis", [
      { groups: [{ pts: [A] }, { pts: [B] }, { pts: AXIS.x, ordered: false }], extra: [`${m}:${n}`] },
      { groups: [{ pts: [B] }, { pts: [A] }, { pts: AXIS.x, ordered: false }], extra: [`${n}:${m}`] },
    ], { translate: false }),
};

/* 1-13 상단 PA = r 이고 PB² = k 인 점 P 가 하나뿐인 k 의 모든 값의 합 ★ 10208 */
type OneArgs = readonly [A: P, B: P, r2: number];
export const uniquePoint: Kit<OneArgs, number> = {
  id: "1-13",
  domain: () => {
    const out: OneArgs[] = [];
    for (const B of grid(-3, 5)) if (d2([0, 0], B)) for (const r2 of [1, 2, 4, 5, 8, 9, 10, 13]) out.push([[0, 0], B, r2]);
    return out;
  },
  // 빼서 일차식 → 대입한 이차방정식의 판별식 = 0 이 k 의 이차방정식(k - AB² - r²)² = 4AB²r² 가 된다 → 두 k 의 합 2(AB² + r²)
  solve: ([A, B, r2]) => {
    if (r2 === d2(A, B)) throw new Error("한 k 가 0");
    return 2 * (d2(A, B) + r2);
  },
  brute: ([A, B, r2]) => {
    const r = Math.sqrt(r2);
    const g = (th: number) => d2([A[0] + r * Math.cos(th), A[1] + r * Math.sin(th)], B);
    return [argmin1(g, 0, 2 * Math.PI).value + -argmin1((t) => -g(t), 0, 2 * Math.PI).value];
  },
  num: (r) => [r],
  branch: ([A, B, r2]) => (d2(A, B) > r2 ? "B 가 거리 r 보다 멀다" : "B 가 거리 r 보다 가깝다") + (A[0] === B[0] || A[1] === B[1] ? " · 축에 나란함" : ""),
  key: ([A, B, r2]) => itemKey("F", "unique-k", [{ groups: [{ pts: [A] }, { pts: [B] }], extra: [r2] }]),
};

/* 1-19 하서 삼각형 ABP 가 직각삼각형이 되는 x축 위의 점 P 의 개수 ★ 10208 */
const rightOnAxis = (A: P, B: P) => {
  const [ap, bp, ab] = [d2Lin(A, onX), d2Lin(B, onX), d2(A, B)];
  const eqs = [
    sub3(bp, [ap[0], ap[1], ap[2] + ab]), // A 가 직각
    sub3(ap, [bp[0], bp[1], bp[2] + ab]), // B 가 직각
    sub3([0, 0, ab], [ap[0] + bp[0], ap[1] + bp[1], ap[2] + bp[2]]), // P 가 직각
  ];
  const bad = (() => {
    const [c0, c1] = [cross(A, B, [0, 0]), cross(A, B, [1, 0])];
    return c1 - c0 ? q(-c0, c1 - c0) : undefined;
  })();
  const kept: Surd[] = [];
  for (const [a, b, c] of eqs) for (const v of a === 0 && b === 0 ? [] : quadRoots(a, b, c)) if (!(bad && seq(v, rational(bad))) && !kept.some((k) => seq(k, v))) kept.push(v);
  return { kept, disc: discSign(eqs[2][0], eqs[2][1], eqs[2][2]) };
};
export const rightCountOnAxis: Kit<readonly [P, P], number> = {
  id: "1-19",
  // 한 점이 x축 위면 그 점이 직각인 P 가 축 전체라 뺀다
  domain: () => pairs(grid(-3, 5)).filter(([A, B]) => A[1] !== 0 && B[1] !== 0),
  solve: ([A, B]) => rightOnAxis(A, B).kept.length,
  brute: ([A, B]) => {
    const f = (i: number) => (p: number) => {
      const s = [d2(B, [p, 0]), d2(A, [p, 0]), d2(A, B)];
      return s[i] - (s[0] + s[1] + s[2] - s[i]);
    };
    const vs = [0, 1, 2].flatMap((i) => roots(f(i), -80, 80, 3200)).filter((p) => !collinear(A, B, [p, 0]));
    return [vs.filter((v, i) => vs.findIndex((w) => Math.abs(w - v) < 1e-6) === i).length];
  },
  num: (r) => [r],
  branch: ([A, B]) => ({ [-1]: "P 가 직각인 경우 없음", 0: "P 가 직각인 경우 하나(중근)", 1: "P 가 직각인 경우 둘" })[rightOnAxis(A, B).disc],
  key: ([A, B]) => itemKey("H", "right-count-axis", [{ groups: [{ pts: [A, B], ordered: false }, { pts: AXIS.x, ordered: false }] }], { translate: false }),
};

/* 1-21 하객 ∠C 가 둔각이 되는 정수 a 의 개수 ★ 10226 */
type Moving = readonly [A: P, B: P, C: Lin];
const LINS: readonly Lin[] = [
  { u: [1, 0], v: [0, 1] },
  { u: [1, 0], v: [0, 2] },
  { u: [0, 1], v: [1, 0] },
  { u: [1, 1], v: [0, 0] },
  { u: [1, -1], v: [1, 0] },
];
const obtuseAtC = ([A, B, C]: Moving) => sub3([d2Lin(A, C)[0] + d2Lin(B, C)[0], d2Lin(A, C)[1] + d2Lin(B, C)[1], d2Lin(A, C)[2] + d2Lin(B, C)[2]], [0, 0, d2(A, B)]); // AC²+BC²-AB² < 0
export const obtuseCount: Kit<Moving, number> = {
  id: "1-21",
  domain: () => pairs(grid(-3, 5)).filter(([A, B]) => d2(A, B) >= 9).flatMap(([A, B]) => LINS.map((C) => [A, B, C] as const)),
  solve: (m) => {
    const rs = quadRoots(...obtuseAtC(m));
    if (rs.length < 2) throw new Error("둔각이 되는 a 가 없다");
    const [lo, hi] = rs.map(sval);
    let n = 0;
    for (let a = Math.floor(lo) + 1; a < hi; a++) if (!(a === lo || a === hi) && !collinear(m[0], m[1], at(m[2], a))) n++;
    if (n < 1) throw new Error("정수가 없다");
    return n;
  },
  brute: ([A, B, C]) => {
    let n = 0;
    for (let a = -100; a <= 100; a++) {
      const X = at(C, a);
      if (!collinear(A, B, X) && d2(A, X) + d2(B, X) < d2(A, B)) n++;
    }
    return [n];
  },
  num: (r) => [r],
  branch: (m) => {
    const rs = quadRoots(...obtuseAtC(m));
    const anyLine = (() => {
      const [lo, hi] = rs.map(sval);
      for (let a = Math.ceil(lo); a <= hi; a++) if (collinear(m[0], m[1], at(m[2], a))) return true;
      return false;
    })();
    return anyLine ? "범위 안에 일직선이 되는 a" : rs.every((r) => isInt(sval(r))) ? "끝이 정수(등호를 뺀다)" : "끝이 무리수";
  },
  key: ([A, B, C]) => itemKey("I", "obtuse-count", [{ groups: [{ pts: [A, B], ordered: false }, { pts: [at(C, 0), at(C, 1)] }] }]),
};

/* 1-24 하객 AB ≤ k 가 되는 정수 a 의 개수 ★ 10226 */
type LeArgs = readonly [A: P, B: Lin, k2: number];
export const withinCount: Kit<LeArgs, number> = {
  id: "1-24",
  domain: () => {
    const out: LeArgs[] = [];
    for (const A of grid(-2, 3)) for (const B of LINS) for (const k2 of [9, 10, 13, 16, 20, 25, 29]) out.push([A, B, k2]);
    return out;
  },
  solve: ([A, B, k2]) => {
    const [a, b, c] = d2Lin(A, B);
    const rs = quadRoots(a, b, c - k2);
    if (rs.length < 2) throw new Error("범위가 없다");
    const [lo, hi] = rs.map(sval);
    return Math.floor(hi + 1e-9) - Math.ceil(lo - 1e-9) + 1;
  },
  brute: ([A, B, k2]) => {
    let n = 0;
    for (let a = -100; a <= 100; a++) if (d2(A, at(B, a)) <= k2) n++;
    return [n];
  },
  num: (r) => [r],
  branch: ([A, B, k2]) => {
    const [a, b, c] = d2Lin(A, B);
    const rs = quadRoots(a, b, c - k2);
    return B.u[0] && B.u[1] ? "두 좌표가 함께 움직임" : rs.every((r) => isInt(sval(r))) ? "끝이 정수(등호를 넣는다)" : "끝이 무리수";
  },
  key: ([A, B, k2]) => itemKey("-", "within", [{ groups: [{ pts: [A] }, { pts: [at(B, 0), at(B, 1)] }], extra: [k2] }]),
};

/* 1-25 중객 PA² = PB² + PC² 인 x축 위의 점 P 의 개수 ★ 10208 */
type ThreeArgs = readonly [A: P, B: P, C: P];
const pythCoef = ([A, B, C]: ThreeArgs) => {
  const [a, b, c] = [d2Lin(A, onX), d2Lin(B, onX), d2Lin(C, onX)];
  return sub3(a, [b[0] + c[0], b[1] + c[1], b[2] + c[2]]);
};
export const pythOnAxis: Kit<ThreeArgs, number> = {
  id: "1-25",
  domain: () => {
    const out: ThreeArgs[] = [];
    const pts = grid(-3, 4);
    for (const A of [[0, 3], [1, -2], [-2, 1]] as P[]) for (const [B, C] of pairs(pts)) if (!collinear(A, B, C)) out.push([A, B, C]);
    return out;
  },
  solve: (t) => quadRoots(...pythCoef(t)).length,
  brute: ([A, B, C]) => [roots((p) => d2([p, 0], A) - d2([p, 0], B) - d2([p, 0], C), -80, 80, 3200).length],
  num: (r) => [r],
  branch: (t) => ["점이 없다", "점이 하나", "점이 둘"][quadRoots(...pythCoef(t)).length],
  key: ([A, B, C]) =>
    itemKey("-", "pyth-axis", [{ groups: [{ pts: [A] }, { pts: [B, C], ordered: false }, { pts: AXIS.x, ordered: false }] }], { translate: false }),
};

/* 1-29 하객 정삼각형의 넓이(두 꼭짓점이 주어짐) */
export const equilateralArea: Kit<readonly [P, P], Surd> = {
  id: "1-29",
  domain: () => pairs(grid(-3, 5)),
  solve: ([A, B]) => ({ a: q(0), b: q(d2(A, B), 4), r: 3 }),
  brute: ([A, B]) => {
    const C = rotate(B, A, 60);
    return [Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0])) / 2];
  },
  num: (r) => [sval(r)],
  branch: ([A, B]) => {
    const [dx, dy] = [Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1])];
    return dx === 0 || dy === 0 ? "한 변이 축에 나란함" : (dx * dx + dy * dy) % 4 === 0 ? "넓이가 정수 배의 √3" : "넓이가 분수 배의 √3";
  },
  key: ([A, B]) => itemKey("F", "equilateral-area", [{ groups: [{ pts: [A, B], ordered: false }] }]),
};

/* 1-31 하단 직각이등변삼각형의 셋째 꼭짓점 — 직각인 꼭짓점이 주어짐 */
type RiArgs = readonly [A: P, B: P, right: "A" | "C"];
export const rightIsosceles: Kit<RiArgs, P[]> = {
  id: "1-31",
  domain: () => pairs(grid(-3, 5)).flatMap(([A, B]) => (["A", "C"] as const).map((r) => [A, B, r] as const)),
  // 직각이 A: AC = AB 이고 BC² = 2AB² 인 점 둘 · 직각이 C: CA = CB 이고 CA² + CB² = AB² 인 점 둘(두 거리 조건의 연립)
  solve: ([A, B, right]) => {
    const [dx, dy] = [B[0] - A[0], B[1] - A[1]];
    const out: P[] =
      right === "A"
        ? [[A[0] - dy, A[1] + dx], [A[0] + dy, A[1] - dx]]
        : [[(A[0] + B[0] - dy) / 2, (A[1] + B[1] + dx) / 2], [(A[0] + B[0] + dy) / 2, (A[1] + B[1] - dx) / 2]];
    if (!out.flat().every(Number.isInteger)) throw new Error("정수가 아닌 꼭짓점");
    return out.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  },
  brute: ([A, B, right]) => {
    const pts = right === "A" ? [rotate(B, A, 90), rotate(B, A, -90)] : [rotate(B, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], 90), rotate(B, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], -90)];
    return pts.sort((u, v) => (Math.abs(u[0] - v[0]) > 1e-6 ? u[0] - v[0] : u[1] - v[1])).flat();
  },
  num: (r) => r.flat(),
  branch: ([A, B, right]) => (right === "A" ? "직각이 주어진 점" : "빗변이 주어진 선분") + (A[0] === B[0] || A[1] === B[1] ? " · 축에 나란함" : " · 비스듬함"),
  key: ([A, B, right]) =>
    itemKey("H", `right-isosceles-${right}`, right === "A" ? [{ groups: [{ pts: [A] }, { pts: [B] }] }] : [{ groups: [{ pts: [A, B], ordered: false }] }]),
};

export const HC20101B_KITS = [ratioOnAxis, uniquePoint, rightCountOnAxis, obtuseCount, withinCount, pythOnAxis, equilateralArea, rightIsosceles] as const;
