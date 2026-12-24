/**
 * 공통수학2 HC20101 ~ HC20104 의 **수를 고르는 조건**과 갈래 가르기. 유형 id 는 설계 문서 §7 · §10 의 것이다.
 *
 * 원칙(설계 §0.3a-3): 앞 단원의 판단을 쓴다고 하는 유형(★)은 그 판단이 필요 없는 특수한 경우를 거른다 — 축이 늘 범위
 * 안에 드는 수, 늘 실근인 수, t 의 부호가 하나로 정해지는 수. 여기의 함수는 «경우가 실제로 갈리는가» 를 돌려준다.
 * 근은 `brute.roots` 로 찾는다(저작 쪽의 근의 공식과 다른 길). 공용 틀에 기대지 않는다.
 */
import { argmin1, roots } from "./brute";
import { type P, axisIn, collinear, d2, kind, near } from "./geom";

/* ── HC20101 G 묶음(1-15 · 1-16 · 1-17 · 1-33): 이등변삼각형의 세 경우 ── */
export type IsoCase = {
  /** 같은 두 변이 만나는 꼭짓점(0 · 1 · 2 = A · B · C) */
  apex: 0 | 1 | 2;
  /** 그 경우의 방정식의 근 전부 */
  values: number[];
};
export type Iso = {
  cases: IsoCase[];
  /** 삼각형이 되는 값(일직선을 버리고 겹친 값을 하나로) */
  kept: number[];
  /** 세 점이 한 줄에 서서 버린 값 */
  degenerate: number[];
  /** 두 경우에서 함께 나와 하나로 센 값(정삼각형 또는 우연) */
  merged: number[];
};
/** A, B 는 정해진 점, C 는 a 에 따라 움직이는 점. a 는 [lo, hi] 안에서만 찾는다. */
export function isosceles(a0: P, b0: P, c: (a: number) => P, lo = -60, hi = 60): Iso {
  const sides = (a: number) => {
    const C = c(a);
    // 꼭짓점 i 에서 만나는 두 변
    return [
      [d2(a0, b0), d2(a0, C)],
      [d2(b0, a0), d2(b0, C)],
      [d2(C, a0), d2(C, b0)],
    ] as const;
  };
  const cases: IsoCase[] = ([0, 1, 2] as const).map((apex) => ({
    apex,
    values: roots((a) => sides(a)[apex][0] - sides(a)[apex][1], lo, hi),
  }));
  const all = cases.flatMap((k) => k.values);
  const uniq: number[] = [];
  const merged: number[] = [];
  for (const v of all) {
    if (uniq.some((u) => near(u, v, 1e-6))) {
      if (!merged.some((u) => near(u, v, 1e-6))) merged.push(v);
    } else uniq.push(v);
  }
  const degenerate = uniq.filter((v) => collinear(a0, b0, c(v)));
  return { cases, kept: uniq.filter((v) => !degenerate.includes(v)), degenerate, merged };
}
/** 이등변 유형의 갈래: 버리는 것이 없음 · 일직선 · 겹침(정삼각형 포함) */
export const isoBranch = (r: Iso) =>
  r.degenerate.length ? "일직선을 버림" : r.merged.length ? "겹친 값" : "버리는 값 없음";

/* ── HC20101 H 묶음(1-18 · 1-19 · 1-20 · 1-31 · 1-32): 직각삼각형의 세 경우 ── */
export function rightAt(a0: P, b0: P, c: (a: number) => P, lo = -60, hi = 60) {
  const sq = (a: number) => {
    const C = c(a);
    return [d2(b0, C), d2(a0, C), d2(a0, b0)] as const; // 꼭짓점 i 의 맞은편 변
  };
  return ([0, 1, 2] as const).map((at) => ({
    at,
    values: roots((a) => {
      const s = sq(a);
      return s[at] - (s[0] + s[1] + s[2] - s[at]);
    }, lo, hi).filter((v) => !collinear(a0, b0, c(v))),
  }));
}

/* ── HC20101 I 묶음(1-21 · 1-22 · 1-23): 각의 판정 → 이차부등식 ── */
export function angleInts(a0: P, b0: P, c: (a: number) => P, want: "acute" | "right" | "obtuse", lo = -60, hi = 60) {
  const out: number[] = [];
  for (let a = lo; a <= hi; a++) {
    const C = c(a);
    if (collinear(a0, b0, C)) continue;
    if (kind(a0, b0, C).angle === want) out.push(a);
  }
  return out;
}

/* ── HC20102 J · K 묶음: 축 위의 점 P 에 대한 Σ w·PXᵢ² ── */
/** x축(또는 y축) 위의 P(t, 0) 에 대한 Σ wᵢ·PXᵢ² 의 이차식 계수 [t², t, 1] */
export function weightedOnAxis(pts: readonly P[], axis: "x" | "y", w: readonly number[] = pts.map(() => 1)): [number, number, number] {
  const k = axis === "x" ? 0 : 1;
  return pts.reduce<[number, number, number]>(
    ([a, b, c], p, i) => [a + w[i], b - 2 * w[i] * p[k], c + w[i] * (p[0] ** 2 + p[1] ** 2)],
    [0, 0, 0],
  );
}
/** 범위 [lo, hi] 에서의 최댓값 · 최솟값을 격자로(꼭짓점 공식을 쓰지 않는다) */
export function rangeExtremes(f: (t: number) => number, lo: number, hi: number) {
  const min = argmin1(f, lo, hi);
  const max = argmin1((t) => -f(t), lo, hi);
  return { min: min.value, minAt: min.at, max: -max.value, maxAt: max.at };
}
/** K 묶음의 갈래 — 축이 범위의 왼쪽 · 안 · 오른쪽. ★ 유형은 세 갈래가 다 나오게 고른다. */
export const rangeBranch = ([a, b]: readonly [number, number, number], lo: number, hi: number) => axisIn(a, b, lo, hi);

/* ── HC20103 S 묶음: 내분점이 사분면에 있을 t ── */
/** 선분 AB 위의 점 A + t(B - A) 가운데 0<t<1 이고 조건을 만족하는 t 의 구간(끝은 열림) — 격자로 찾는다. */
export function tIntervals(a: P, b: P, ok: (p: P) => boolean, steps = 20000): [number, number][] {
  const out: [number, number][] = [];
  let start: number | undefined;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const p: P = [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])];
    if (ok(p)) start ??= t;
    else if (start !== undefined) {
      out.push([start, (i - 1) / steps]);
      start = undefined;
    }
  }
  if (start !== undefined) out.push([start, (steps - 1) / steps]);
  return out;
}
export const quadrant = (q: 1 | 2 | 3 | 4) => ([x, y]: P) =>
  q === 1 ? x > 0 && y > 0 : q === 2 ? x < 0 && y > 0 : q === 3 ? x < 0 && y < 0 : x > 0 && y < 0;

/** HC20103 S 묶음(3-13): 내분의 비 m:n(양의 정수, m+n ≤ cap) 가운데 조건을 만족하는 쌍 — 배수는 하나로 센다 */
export function ratioPairs(a: P, b: P, ok: (p: P) => boolean, cap = 12) {
  const out: [number, number][] = [];
  for (let m = 1; m < cap; m++)
    for (let n = 1; m + n <= cap; n++) {
      const g = gcdInt(m, n);
      if (g !== 1) continue;
      const t = m / (m + n);
      if (ok([a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])])) out.push([m, n]);
    }
  return out;
}
const gcdInt = (x: number, y: number): number => (y ? gcdInt(y, x % y) : x);

/* ── ★ 의 «그 판단이 필요한가» ── */
/** 판별식 유형: 상수 k 를 바꾸면 근의 개수가 0 · 1 · 2 로 갈리는가 */
export const discVaries = (count: (k: number) => number, ks: readonly number[]) => new Set(ks.map(count)).size >= 2;
/** 절댓값 유형: 최솟값이 t ≥ 0 쪽과 t < 0 쪽 가운데 어디서 나오는지가 수에 따라 갈리는가 */
export function absSide(f: (t: number) => number, lo: number, hi: number): "plus" | "minus" | "zero" {
  const { at } = argmin1(f, lo, hi);
  return Math.abs(at) < 1e-6 ? "zero" : at > 0 ? "plus" : "minus";
}
