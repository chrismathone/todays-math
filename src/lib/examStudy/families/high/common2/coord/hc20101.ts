/**
 * HC20101 두 점 사이의 거리(1) — 기본 · 응용 칸 유형의 순수한 짝(설계 §7.1 · §10.3).
 * 해설은 거리 공식과 «거리의 제곱이 같다» 로만 쓴다. brute 의 돌림 · 격자 · 각은 해설에 옮기지 않는다.
 */
import { equidistantOnGrid, equilateralThird, roots } from "./brute";
import {
  type Lin,
  type Q,
  type Surd,
  at,
  d2Lin,
  q,
  qadd,
  qval,
  quadRoots,
  rational,
  seq,
  ssum,
  sub3,
  sval,
} from "./exact";
import { type P, collinear, cross, d2, isInt, kind, surd } from "./geom";
import { itemKey } from "./key";
import { AXIS, type Kit, grid } from "./kit";
import { isosceles } from "./pick";

const pairs = (pts: readonly P[]) => pts.flatMap((a, i) => pts.slice(i + 1).map((b) => [a, b] as const));
const ANCHORS: readonly P[] = [[0, 0], [1, -2]];
const triples = (lo: number, hi: number) =>
  ANCHORS.flatMap((A) => pairs(grid(lo, hi)).map(([B, C]) => [A, B, C] as const)).filter(([A, B, C]) => !collinear(A, B, C));
const surdOf = (n: number): Surd => {
  const [k, r] = surd(n);
  return r === 1 ? rational(q(k)) : { a: q(0), b: q(k), r };
};
const sumNum = (s: ReturnType<typeof ssum>) => qval(s.a) + s.parts.reduce((t, p) => t + qval(p.b) * Math.sqrt(p.r), 0);

/* 1-1 기객 두 점 사이의 거리 */
export const distance: Kit<readonly [P, P], Surd> = {
  id: "1-1",
  domain: () => pairs(grid(-4, 6)),
  solve: ([A, B]) => surdOf(d2(A, B)),
  brute: ([A, B]) => [Math.hypot(A[0] - B[0], A[1] - B[1])],
  num: (r) => [sval(r)],
  branch: ([A, B]) =>
    A[0] === B[0] || A[1] === B[1] ? "축에 나란함" : surd(d2(A, B))[1] === 1 ? "정수인 거리" : "근호가 남음",
  key: ([A, B]) => itemKey("A", "distance", [{ groups: [{ pts: [A, B], ordered: false }] }]),
};

/* 1-2 기단 세 꼭짓점이 주어진 삼각형의 둘레 */
export const perimeter: Kit<readonly [P, P, P], ReturnType<typeof ssum>> = {
  id: "1-2",
  domain: () => triples(-3, 5),
  solve: ([A, B, C]) => ssum([d2(A, B), d2(B, C), d2(C, A)].map(surdOf)),
  brute: ([A, B, C]) => [Math.hypot(A[0] - B[0], A[1] - B[1]) + Math.hypot(B[0] - C[0], B[1] - C[1]) + Math.hypot(C[0] - A[0], C[1] - A[1])],
  num: (s) => [sumNum(s)],
  branch: (t) => {
    if (kind(...t).isosceles) return "이등변";
    const n = perimeter.solve(t).parts.length;
    return n === 0 ? "세 변이 정수" : n === 1 ? "근호 한 가지" : "근호 두 가지 이상";
  },
  key: ([A, B, C]) => itemKey("A", "perimeter", [{ groups: [{ pts: [A, B, C], ordered: false }] }]),
};

/* 1-4 기단 두 점에서 같은 거리에 있는 x축(y축) 위의 점 */
type AxisArgs = readonly [A: P, B: P, axis: "x" | "y"];
const along = (axis: "x" | "y") => (axis === "x" ? 0 : 1);
export const axisEquidistant: Kit<AxisArgs, Q> = {
  id: "1-4",
  domain: () => pairs(grid(-4, 6)).flatMap(([A, B]) => (["x", "y"] as const).map((ax) => [A, B, ax] as const)),
  solve: ([A, B, axis]) => {
    const k = along(axis);
    if (A[k] === B[k]) throw new Error("축 방향 좌표가 같으면 점이 없거나 축 전체");
    // (p - A_k)² + A_o² = (p - B_k)² + B_o²
    return q(B[0] ** 2 + B[1] ** 2 - A[0] ** 2 - A[1] ** 2, 2 * (B[k] - A[k]));
  },
  brute: ([A, B, axis]) => {
    const pt = (p: number): P => (axis === "x" ? [p, 0] : [0, p]);
    // 거리의 제곱의 차는 p 의 일차식이라 근은 하나 — 성긴 격자로 충분하다
    return roots((p) => d2(pt(p), A) - d2(pt(p), B), -61, 61, 1220);
  },
  num: (r) => [qval(r)],
  branch: ([A, B, axis]) => {
    const o = 1 - along(axis);
    return A[o] === 0 || B[o] === 0 ? "한 점이 축 위" : Math.sign(A[o]) === Math.sign(B[o]) ? "두 점이 축의 같은 쪽" : "두 점이 축의 반대쪽";
  },
  key: ([A, B, axis]) =>
    itemKey("B", "axis-point", [{ groups: [{ pts: [A, B], ordered: false }, { pts: AXIS[axis], ordered: false }] }], {
      translate: false,
    }),
};

/* 1-5 응단 그런 x축 위의 점 P 와 y축 위의 점 Q 사이의 거리 */
export const axisPQ: Kit<readonly [P, P], Surd> = {
  id: "1-5",
  domain: () => pairs(grid(-4, 6)),
  solve: ([A, B]) => {
    const [p, s] = [axisEquidistant.solve([A, B, "x"]), axisEquidistant.solve([A, B, "y"])];
    // PQ² = p² + s² = (n₁²d₂² + n₂²d₁²)/(d₁d₂)² → √(분자)/(d₁d₂)
    const num = p[0] ** 2 * s[1] ** 2 + s[0] ** 2 * p[1] ** 2;
    const [k, r] = surd(num);
    const den = p[1] * s[1];
    return r === 1 ? rational(q(k, den)) : { a: q(0), b: q(k, den), r };
  },
  brute: ([A, B]) => {
    const [[p], [s]] = [axisEquidistant.brute([A, B, "x"]), axisEquidistant.brute([A, B, "y"])];
    return [Math.hypot(p, s)];
  },
  num: (r) => [sval(r)],
  branch: ([A, B]) => {
    if (A.includes(0) || B.includes(0)) return "한 점이 축 위";
    const quad = ([x, y]: P) => (x > 0 ? (y > 0 ? 1 : 4) : y > 0 ? 2 : 3);
    return quad(A) === quad(B) ? "같은 사분면" : "다른 사분면";
  },
  key: ([A, B]) =>
    itemKey("B", "PQ", [{ groups: [{ pts: [A, B], ordered: false }, { pts: [...AXIS.x, ...AXIS.y], ordered: false }] }], {
      translate: false,
    }),
};

/* 1-6 기서 거리가 주어질 때 좌표 — 조건으로 한 값 · 1-26 기객 가능한 값의 곱 */
/** A(x₁, y₁), B(a, y₂), AB² = (y₂-y₁)² + e² → a = x₁ ± e. cond: «a>0» 또는 «a>c»(c 는 두 근 사이) */
type ByDist = readonly [x1: number, dy: number, e: number, cond: "pos" | "between"];
const byDistDomain = (): ByDist[] => {
  const out: ByDist[] = [];
  for (let x1 = -6; x1 <= 6; x1++)
    for (let dy = 0; dy <= 6; dy++)
      for (let e = 1; e <= 8; e++) {
        const [lo, hi] = [x1 - e, x1 + e];
        if (lo < 0 && hi > 0) out.push([x1, dy, e, "pos"]);
        else if (lo > 0) out.push([x1, dy, e, "between"]);
      }
  return out;
};
export const coordByDistance: Kit<ByDist, number> = {
  id: "1-6",
  domain: byDistDomain,
  // 조건 «a > x₁» 은 큰 근만 남긴다(between) · «a > 0» 은 양의 근만(pos) — 둘 다 큰 근
  solve: ([x1, , e]) => x1 + e,
  brute: ([x1, dy, e, cond]) => {
    const k = dy * dy + e * e;
    const rs = roots((a) => (a - x1) ** 2 + dy * dy - k, -30.5, 30.5, 2440);
    return rs.filter((a) => (cond === "pos" ? a > 0 : a > x1));
  },
  num: (r) => [r],
  branch: ([, dy, , cond]) => (dy === 0 ? "같은 높이(거리가 좌표의 차)" : cond === "pos" ? "부호가 다른 두 근" : "같은 부호의 두 근"),
  key: ([x1, dy, e, cond]) => `C/coord: ${x1}|${dy}|${e}|${cond}`,
};
export const productByDistance: Kit<ByDist, number> = {
  id: "1-26",
  domain: () => byDistDomain().filter(([, dy, , cond]) => dy > 0 && cond === "pos"),
  solve: ([x1, , e]) => x1 * x1 - e * e,
  brute: ([x1, dy, e]) => {
    const k = dy * dy + e * e;
    const rs = roots((a) => (a - x1) ** 2 + dy * dy - k, -30.5, 30.5, 2440);
    return [rs.reduce((p, r) => p * r, 1)];
  },
  num: (r) => [r],
  branch: ([x1, , e]) => (x1 === 0 ? "두 근이 서로 반대수" : Math.abs(x1) * 2 > e ? "곱이 작은 수" : "곱이 큰 수"),
  key: ([x1, dy, e]) => `C/product: ${Math.abs(x1)}|${dy}|${e}`,
};

/* 1-8 응객 · 1-27 응서 세 점이 이루는 삼각형의 모양 */
export type ShapeAnswer = { right?: 0 | 1 | 2; iso?: 0 | 1 | 2; obtuse: boolean };
const apexOf = (A: P, B: P, C: P): 0 | 1 | 2 | undefined => {
  const s = [d2(B, C), d2(A, C), d2(A, B)];
  // 꼭짓점 i 에서 만나는 두 변이 같다
  if (s[1] === s[2]) return 0;
  if (s[0] === s[2]) return 1;
  if (s[0] === s[1]) return 2;
  return undefined;
};
export const shapeKind: Kit<readonly [P, P, P], ShapeAnswer> = {
  id: "1-8",
  domain: () => triples(-3, 5),
  solve: ([A, B, C]) => {
    const k = kind(A, B, C);
    return { ...(k.angle === "right" && { right: k.at }), ...(apexOf(A, B, C) !== undefined && { iso: apexOf(A, B, C) }), obtuse: k.angle === "obtuse" };
  },
  brute: ([A, B, C]) => {
    // 각을 직접 잰다
    const ang = (v: P, p: P, w: P) => {
      const [u, x] = [[p[0] - v[0], p[1] - v[1]], [w[0] - v[0], w[1] - v[1]]];
      return (Math.acos((u[0] * x[0] + u[1] * x[1]) / Math.hypot(...u) / Math.hypot(...x)) * 180) / Math.PI;
    };
    const as = [ang(A, B, C), ang(B, A, C), ang(C, A, B)];
    const right = as.findIndex((a) => Math.abs(a - 90) < 1e-7);
    const iso = [Math.abs(as[1] - as[2]), Math.abs(as[0] - as[2]), Math.abs(as[0] - as[1])].findIndex((d) => d < 1e-7);
    return [right, iso, as.some((a) => a > 90 + 1e-7) ? 1 : 0];
  },
  num: (r) => [r.right ?? -1, r.iso ?? -1, r.obtuse ? 1 : 0],
  branch: (t) => {
    const r = shapeKind.solve(t);
    return r.right !== undefined ? (r.iso !== undefined ? "직각이등변" : "직각") : r.iso !== undefined ? "이등변" : r.obtuse ? "둔각" : "예각";
  },
  key: ([A, B, C]) => itemKey("D", "shape", [{ groups: [{ pts: [A, B, C], ordered: false }] }]),
};

/* 1-10 응서 · 1-28 응단 세 점에서 같은 거리에 있는 점 */
export const circumcenter: Kit<readonly [P, P, P], P> = {
  id: "1-10",
  domain: () => triples(-2, 4),
  solve: ([A, B, C]) => {
    // PA² = PB², PB² = PC² 를 전개한 일차식 둘: 2(B-A)·P = |B|²-|A|², 2(C-B)·P = |C|²-|B|²
    const [a1, b1, c1] = [2 * (B[0] - A[0]), 2 * (B[1] - A[1]), B[0] ** 2 + B[1] ** 2 - A[0] ** 2 - A[1] ** 2];
    const [a2, b2, c2] = [2 * (C[0] - B[0]), 2 * (C[1] - B[1]), C[0] ** 2 + C[1] ** 2 - B[0] ** 2 - B[1] ** 2];
    const det = a1 * b2 - a2 * b1;
    const P0: P = [(c1 * b2 - c2 * b1) / det, (a1 * c2 - a2 * c1) / det];
    // 지면에 낼 수 있는 수만(정수 또는 반 정수, 범위 안)
    if (!P0.every((v) => isInt(2 * v) && Math.abs(v) <= 12)) throw new Error("지저분한 점");
    return P0;
  },
  brute: (t) => equidistantOnGrid(t, 2, 12).flat(),
  num: (r) => [...r],
  branch: (t) => ({ acute: "예각(점이 삼각형 안)", right: "직각(빗변의 중점)", obtuse: "둔각(점이 삼각형 밖)" })[kind(...t).angle],
  key: ([A, B, C]) => itemKey("E", "circumcenter", [{ groups: [{ pts: [A, B, C], ordered: false }] }]),
};

/* 1-12 응객 정삼각형의 셋째 꼭짓점(두 경우) */
export const equilateral: Kit<readonly [P, P], readonly [readonly [Surd, Surd], readonly [Surd, Surd]]> = {
  id: "1-12",
  domain: () => pairs(grid(-4, 5)),
  solve: ([A, B]) => {
    const [mx, my] = [q(A[0] + B[0], 2), q(A[1] + B[1], 2)];
    const [dx, dy] = [B[0] - A[0], B[1] - A[1]];
    // 중점에서 AB 에 수직으로 (√3/2)·AB 만큼 — 두 경우
    const pt = (s: 1 | -1) => [
      { a: mx, b: q(-s * dy, 2), r: 3 },
      { a: my, b: q(s * dx, 2), r: 3 },
    ] as const;
    const ps = [pt(1), pt(-1)].sort((u, v) => sval(u[0]) - sval(v[0]) || sval(u[1]) - sval(v[1]));
    return [ps[0], ps[1]];
  },
  brute: ([A, B]) =>
    equilateralThird(A, B)
      .sort((u, v) => u[0] - v[0] || u[1] - v[1])
      .flat(),
  num: (r) => r.flatMap(([x, y]) => [sval(x), sval(y)]),
  // 평행이동이 쌍둥이라 «밑변이 축 위» 는 «축에 나란함» 과 같은 갈래다. 비스듬한 밑변은 x, y 의 차가 같은지로 가른다
  // (같으면 두 좌표에 √3 이 같은 꼴로 붙는다).
  branch: ([A, B]) => {
    const [dx, dy] = [Math.abs(B[0] - A[0]), Math.abs(B[1] - A[1])];
    return dx === 0 || dy === 0 ? "밑변이 축에 나란함" : dx === dy ? "밑변이 비스듬함 · 두 차가 같음" : "밑변이 비스듬함 · 두 차가 다름";
  },
  key: ([A, B]) => itemKey("F", "equilateral", [{ groups: [{ pts: [A, B], ordered: false }] }]),
};

/* 1-15 응단 이등변삼각형이 되도록 하는 a 의 값의 합 · 1-18 응단 직각삼각형이 되도록 하는 a 의 값의 합 */
type Moving = readonly [A: P, B: P, C: Lin];
const LINS: readonly Lin[] = [
  { u: [1, 0], v: [0, 2] },
  { u: [1, 0], v: [0, -3] },
  { u: [0, 1], v: [3, 0] },
  { u: [1, 1], v: [0, 1] },
  { u: [1, -1], v: [2, 0] },
  { u: [1, 2], v: [0, -1] },
];
const movingDomain = (): Moving[] =>
  ANCHORS.flatMap((A) => grid(-3, 5).filter((B) => d2(A, B) > 0).flatMap((B) => LINS.map((C) => [A, B, C] as const)));
/** 세 점이 한 줄에 서는 a(정확히) — cross(A, B, C(a)) 는 a 의 일차식. 늘 한 줄이면 던진다. */
const degenerateA = ([A, B, C]: Moving): Q | undefined => {
  const [c0, c1] = [cross(A, B, at(C, 0)), cross(A, B, at(C, 1))];
  const slope = c1 - c0;
  if (slope === 0) {
    if (c0 === 0) throw new Error("C 가 늘 직선 AB 위");
    return undefined;
  }
  return q(-c0, slope);
};
const keepRoots = (m: Moving, values: Surd[]) => {
  const bad = degenerateA(m);
  const kept: Surd[] = [];
  for (const v of values) {
    if (bad && seq(v, rational(bad))) continue;
    if (!kept.some((k) => seq(k, v))) kept.push(v);
  }
  return kept;
};
const caseRoots = (m: Moving, eq: (s: readonly [number[], number[], number]) => number[]) => {
  const [A, B, C] = m;
  return eq([d2Lin(A, C), d2Lin(B, C), d2(A, B)]);
};
/** 꼭짓점 A · B · C 에서 같은 두 변이 만나는 세 경우의 방정식 계수 */
const isoEqs = (m: Moving) => [
  caseRoots(m, ([ac, , ab]) => sub3([0, 0, ab], ac)), // AB = AC
  caseRoots(m, ([, bc, ab]) => sub3([0, 0, ab], bc)), // BA = BC
  caseRoots(m, ([ac, bc]) => sub3(ac, bc)), // CA = CB
];
const rightEqs = (m: Moving) => [
  caseRoots(m, ([ac, bc, ab]) => sub3(bc, [ac[0], ac[1], ac[2] + ab])), // A 가 직각: BC² = AB² + AC²
  caseRoots(m, ([ac, bc, ab]) => sub3(ac, [bc[0], bc[1], bc[2] + ab])), // B 가 직각
  caseRoots(m, ([ac, bc, ab]) => sub3([0, 0, ab], [ac[0] + bc[0], ac[1] + bc[1], ac[2] + bc[2]])), // C 가 직각
];
const sumKit = (id: string, bundle: string, eqs: (m: Moving) => number[][]): Kit<Moving, Q> => ({
  id,
  domain: movingDomain,
  solve: (m) => {
    const all = eqs(m).flatMap(([a, b, c]) => {
      if (a === 0 && b === 0) {
        if (c === 0) throw new Error("늘 성립");
        return [];
      }
      return quadRoots(a, b, c);
    });
    const kept = keepRoots(m, all);
    if (kept.length < 2) throw new Error("값이 하나 이하");
    const s = ssum(kept);
    if (s.parts.length) throw new Error("합이 유리수가 아니다");
    return s.a;
  },
  brute: (m) => {
    const [A, B, C] = m;
    const vals =
      bundle === "G"
        ? isosceles(A, B, (a) => at(C, a), -80, 80).kept
        : [0, 1, 2].flatMap((i) =>
            roots((a) => {
              const X = at(C, a);
              const s = [d2(B, X), d2(A, X), d2(A, B)];
              return s[i] - (s[0] + s[1] + s[2] - s[i]);
            }, -80, 80).filter((a) => !collinear(A, B, at(C, a))),
          ).filter((v, i, xs) => xs.findIndex((w) => Math.abs(w - v) < 1e-6) === i);
    return [vals.reduce((t, v) => t + v, 0)];
  },
  num: (r) => [qval(r)],
  branch: (m) => {
    const all = eqs(m).flatMap(([a, b, c]) => (a === 0 && b === 0 ? [] : quadRoots(a, b, c)));
    const kept = keepRoots(m, all);
    const counts = eqs(m).map(([a, b, c]) => (a === 0 && b === 0 ? 0 : quadRoots(a, b, c).length));
    return kept.length < all.length
      ? "버리는 값이 있음(일직선 · 겹침)"
      : counts.includes(0)
        ? "근이 없는 경우가 있음"
        : "세 경우 모두 값";
  },
  key: ([A, B, C]) =>
    itemKey(bundle, "sum-of-a", [{ groups: [{ pts: [A, B], ordered: false }, { pts: [at(C, 0), at(C, 1)] }] }]),
});
export const isoscelesSum = sumKit("1-15", "G", isoEqs);
export const rightSum = sumKit("1-18", "H", rightEqs);

/* 1-30 응서 두 점까지 거리가 각각 r, s 인 점 */
type TwoDist = readonly [A: P, B: P, r2: number, s2: number];
export const twoDistances: Kit<TwoDist, P[]> = {
  id: "1-30",
  domain: () => {
    const out: TwoDist[] = [];
    const A: P = [0, 0];
    for (const B of grid(-2, 4)) if (d2(A, B)) for (const X of grid(-2, 4)) if (d2(A, X) && d2(B, X)) out.push([A, B, d2(A, X), d2(B, X)]);
    return out;
  },
  solve: ([A, B, r2, s2]) => {
    // 두 식을 빼면 일차식 αx + βy = γ, 그것을 첫 식에 넣는다
    const [al, be] = [2 * (B[0] - A[0]), 2 * (B[1] - A[1])];
    const ga = r2 - s2 - A[0] ** 2 - A[1] ** 2 + B[0] ** 2 + B[1] ** 2;
    const out: P[] = [];
    if (be !== 0) {
      // y = (γ - αx)/β → β²(x - A₀)² + (γ - αx - βA₁)² = β² r²
      const [a, b, c] = [be * be + al * al, -2 * be * be * A[0] - 2 * al * (ga - be * A[1]), be * be * A[0] ** 2 + (ga - be * A[1]) ** 2 - be * be * r2];
      for (const x of quadRoots(a, b, c)) {
        if (x.b[0] && x.r !== 1) throw new Error("근호가 있는 점");
        const xv = qval(qadd(x.a, x.b));
        out.push([xv, (ga - al * xv) / be]);
      }
    } else {
      const xv = ga / al;
      for (const y of quadRoots(1, -2 * A[1], A[1] ** 2 + (xv - A[0]) ** 2 - r2)) {
        if (y.b[0] && y.r !== 1) throw new Error("근호가 있는 점");
        out.push([xv, qval(qadd(y.a, y.b))]);
      }
    }
    if (!out.every((p) => p.every((v) => isInt(2 * v)))) throw new Error("지저분한 점");
    return out.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
  },
  brute: ([A, B, r2, s2]) => {
    const r = Math.sqrt(r2);
    const pt = (th: number): P => [A[0] + r * Math.cos(th), A[1] + r * Math.sin(th)];
    return roots((th) => d2(pt(th), B) - s2, 0, 2 * Math.PI - 1e-9, 3000)
      .map(pt)
      .filter((p, i, xs) => xs.findIndex((w) => Math.hypot(w[0] - p[0], w[1] - p[1]) < 1e-6) === i)
      .sort((u, v) => (Math.abs(u[0] - v[0]) > 1e-6 ? u[0] - v[0] : u[1] - v[1]))
      .flat();
  },
  num: (r) => r.flat(),
  branch: (t) => {
    const [A, B] = t;
    const n = twoDistances.solve(t).length;
    return n === 1 ? "한 점(선분 AB 위 또는 그 연장 위)" : A[0] === B[0] || A[1] === B[1] ? "두 점 · AB 가 축에 나란함" : "두 점 · AB 가 비스듬함";
  },
  key: ([A, B, r2, s2]) =>
    itemKey("F", "two-distance", [
      { groups: [{ pts: [A] }, { pts: [B] }], extra: [r2, s2] },
      { groups: [{ pts: [B] }, { pts: [A] }], extra: [s2, r2] },
    ]),
};

export const HC20101_KITS = [distance, perimeter, axisEquidistant, axisPQ, coordByDistance, productByDistance, shapeKind, circumcenter, equilateral, isoscelesSum, rightSum, twoDistances] as const;
