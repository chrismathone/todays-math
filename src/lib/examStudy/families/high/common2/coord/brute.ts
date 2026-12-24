/**
 * 공통수학2 HC20101 ~ HC20104 의 **전수 검산**. 발문의 수에서 답을 공식 없이 다시 구한다 — 거리 공식 · 내분점 공식 ·
 * 무게중심 공식 · 꼭짓점 공식을 쓰는 저작 쪽(make)과 다른 길로 가야 서로를 검산한다.
 *
 * - 근: 촘촘한 격자에서 부호가 바뀌는 곳과 |f| 가 0 에 닿는 극소를 찾고 이분법으로 좁힌다(중근도 잡는다).
 * - 최소: 격자를 훑고 가장 작은 곳 둘레를 다시 촘촘히 본다(꼭짓점 공식을 쓰지 않는다).
 * - 정삼각형의 셋째 꼭짓점: 두 거리 조건을 빼는 대신 한 점을 ±60° 돌린다.
 * - 평행사변형의 넷째 꼭짓점: 중점 대신 «마주 보는 변의 길이가 같고 꼬이지 않은 사각형» 을 정수 격자에서 찾는다.
 * - 각의 이등분선의 발: 변의 비 대신 두 각이 같아지는 점을 각으로 찾는다.
 * - 무게중심: 세 좌표의 평균 대신 두 중선의 교점을 푼다.
 *
 * 공용 틀에 기대지 않는다. 여기의 셈(각 · 회전 · 외적)은 해설에 옮기지 않는다.
 */
import { EPS, type P, collinear, cross, d2, mid, near, same } from "./geom";

type F = (t: number) => number;

/** f 의 근을 [lo, hi] 에서 모두(중근 포함). 같은 근은 하나로. */
export function roots(f: F, lo: number, hi: number, steps = 6000): number[] {
  const h = (hi - lo) / steps;
  const out: number[] = [];
  const add = (t: number) => {
    if (!out.some((r) => Math.abs(r - t) < 1e-6 * Math.max(1, Math.abs(t)))) out.push(t);
  };
  const bisect = (a: number, b: number) => {
    let [fa] = [f(a)];
    for (let i = 0; i < 200; i++) {
      const m = (a + b) / 2;
      const fm = f(m);
      if (fm === 0) return m;
      if (Math.sign(fm) === Math.sign(fa)) [a, fa] = [m, fm];
      else b = m;
    }
    return (a + b) / 2;
  };
  let [pt, pv] = [lo, f(lo)];
  if (pv === 0) add(lo);
  for (let i = 1; i <= steps; i++) {
    const t = lo + i * h;
    const v = f(t);
    if (v === 0) add(t);
    else if (pv !== 0 && Math.sign(v) !== Math.sign(pv)) add(bisect(pt, t));
    [pt, pv] = [t, v];
  }
  // 부호가 바뀌지 않는 근(중근): |f| 의 극소가 0 에 닿는 곳
  for (let i = 1; i < steps; i++) {
    const [a, b, c] = [lo + (i - 1) * h, lo + i * h, lo + (i + 1) * h];
    const [fa, fb, fc] = [f(a), f(b), f(c)].map(Math.abs);
    if (fb <= fa && fb <= fc) {
      const t = argmin1((x) => Math.abs(f(x)), a, c, 60).at;
      if (Math.abs(f(t)) < 1e-9 * Math.max(1, Math.abs(f(a)), Math.abs(f(c)))) add(t);
    }
  }
  return out.sort((x, y) => x - y);
}

/** [lo, hi] 에서 f 의 최솟값과 그 자리 — 격자 뒤 둘레를 거듭 좁힌다. */
export function argmin1(f: F, lo: number, hi: number, steps = 4000): { at: number; value: number } {
  let [a, b] = [lo, hi];
  let best = { at: lo, value: f(lo) };
  for (let round = 0; round < 8; round++) {
    const h = (b - a) / steps;
    for (let i = 0; i <= steps; i++) {
      const t = a + i * h;
      const v = f(t);
      if (v < best.value) best = { at: t, value: v };
    }
    [a, b] = [Math.max(lo, best.at - 2 * h), Math.min(hi, best.at + 2 * h)];
  }
  return best;
}
export const argmax1 = (f: F, lo: number, hi: number) => {
  const r = argmin1((t) => -f(t), lo, hi);
  return { at: r.at, value: -r.value };
};

/** 두 변수의 최솟값 — 격자 뒤 둘레를 거듭 좁힌다. */
export function argmin2(
  f: (x: number, y: number) => number,
  [x0, x1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  steps = 240,
): { at: P; value: number } {
  let [ax, bx, ay, by] = [x0, x1, y0, y1];
  let best = { at: [x0, y0] as P, value: f(x0, y0) };
  for (let round = 0; round < 10; round++) {
    const [hx, hy] = [(bx - ax) / steps, (by - ay) / steps];
    for (let i = 0; i <= steps; i++)
      for (let j = 0; j <= steps; j++) {
        const [x, y] = [ax + i * hx, ay + j * hy];
        const v = f(x, y);
        if (v < best.value) best = { at: [x, y], value: v };
      }
    [ax, bx] = [Math.max(x0, best.at[0] - 2 * hx), Math.min(x1, best.at[0] + 2 * hx)];
    [ay, by] = [Math.max(y0, best.at[1] - 2 * hy), Math.min(y1, best.at[1] + 2 * hy)];
  }
  return best;
}

export const rotate = (p: P, about: P, deg: number): P => {
  const r = (deg * Math.PI) / 180;
  const [dx, dy] = [p[0] - about[0], p[1] - about[1]];
  return [about[0] + dx * Math.cos(r) - dy * Math.sin(r), about[1] + dx * Math.sin(r) + dy * Math.cos(r)];
};
/** 선분 AB 를 한 변으로 하는 정삼각형의 셋째 꼭짓점 둘 — B 를 A 둘레로 ±60° 돌린다. */
export const equilateralThird = (a: P, b: P): [P, P] => [rotate(b, a, 60), rotate(b, a, -60)];

/** 세 점에서 같은 거리에 있는 점 — 분모가 den 이하인 유리수 격자에서 거리의 제곱이 같은 점을 찾는다. */
export function equidistantOnGrid(pts: readonly P[], den = 12, bound = 40): P[] {
  const out: P[] = [];
  for (let q = 1; q <= den; q++)
    for (let i = -bound * q; i <= bound * q; i++)
      for (let j = -bound * q; j <= bound * q; j++) {
        const c: P = [i / q, j / q];
        if (out.some((o) => same(o, c))) continue;
        const ds = pts.map((p) => d2(p, c));
        if (ds.every((v) => near(v, ds[0], 1e-12))) out.push(c);
      }
  return out;
}

/** 두 선분이 끝점이 아닌 곳에서 만나는가(꼬인 사각형 가리기) */
const crosses = (a: P, b: P, c: P, d: P) =>
  Math.sign(cross(a, b, c)) * Math.sign(cross(a, b, d)) < 0 && Math.sign(cross(c, d, a)) * Math.sign(cross(c, d, b)) < 0;
/**
 * 세 꼭짓점 A, B, C 와 넷째 점 D 로 평행사변형이 되는 모든 D — 정수 격자에서 «마주 보는 변의 길이가 각각 같고, 변끼리
 * 꼬이지 않으며, 세 점이 한 줄에 있지 않은» 사각형을 찾는다. 꼭짓점 차례가 정해지면 `order` 로 하나만.
 */
export function fourthVertices(a: P, b: P, c: P, bound = 60, order?: "ABCD"): P[] {
  if (collinear(a, b, c)) return [];
  const orders: ((d: P) => readonly [P, P, P, P])[] = [
    (d) => [a, b, c, d],
    (d) => [a, b, d, c],
    (d) => [a, d, b, c],
  ];
  const out: P[] = [];
  for (let x = -bound; x <= bound; x++)
    for (let y = -bound; y <= bound; y++) {
      const d: P = [x, y];
      if ([a, b, c].some((p) => same(p, d))) continue;
      for (const o of order ? orders.slice(0, 1) : orders) {
        const [p, q, r, s] = o(d);
        if (collinear(p, q, r) || collinear(q, r, s) || collinear(r, s, p) || collinear(s, p, q)) continue;
        if (crosses(p, q, r, s) || crosses(q, r, s, p)) continue;
        if (near(d2(p, q), d2(r, s)) && near(d2(q, r), d2(s, p)) && !out.some((e) => same(e, d))) out.push(d);
      }
    }
  return out;
}

const angleAt = (v: P, p: P, q: P) => {
  const [u, w] = [
    [p[0] - v[0], p[1] - v[1]],
    [q[0] - v[0], q[1] - v[1]],
  ];
  return Math.acos(Math.max(-1, Math.min(1, (u[0] * w[0] + u[1] * w[1]) / Math.hypot(...u) / Math.hypot(...w))));
};
/** 꼭짓점 A 의 이등분선이 변 BC 와 만나는 점 — 두 각이 같아지는 점을 각으로 찾는다. */
export function bisectorFoot(a: P, b: P, c: P): P {
  const at = (s: number): P => [b[0] + s * (c[0] - b[0]), b[1] + s * (c[1] - b[1])];
  const [s] = roots((s) => angleAt(a, b, at(s)) - angleAt(a, at(s), c), 1e-9, 1 - 1e-9, 4000);
  if (s === undefined) throw new Error("bisectorFoot: 이등분선의 발을 못 찾았다");
  return at(s);
}
/** 세 각의 이등분선의 교점 — 두 이등분선(꼭짓점과 발을 잇는 선분)의 교점을 푼다. */
export function incenter(a: P, b: P, c: P): P {
  return meet(a, bisectorFoot(a, b, c), b, bisectorFoot(b, c, a));
}
/** 선분 PQ 와 RS 를 품은 두 선의 교점(코드 안에서만 — 해설에 옮기지 않는다) */
export function meet(p: P, q: P, r: P, s: P): P {
  const den = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]);
  if (Math.abs(den) < EPS) throw new Error("meet: 나란하다");
  const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / den;
  return [p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])];
}
/** 무게중심 — 두 중선의 교점 */
export const medianMeet = (a: P, b: P, c: P): P => meet(a, mid(b, c), b, mid(c, a));

/** 정수 [lo, hi] 가운데 조건을 만족하는 것 */
export const intsWhere = (lo: number, hi: number, ok: (n: number) => boolean) => {
  const out: number[] = [];
  for (let n = Math.ceil(lo); n <= hi; n++) if (ok(n)) out.push(n);
  return out;
};

/** 넓이(코드 안에서만 — 좌표로 넓이를 구하는 공식은 교육과정 밖이라 해설에 쓰지 않는다) */
export const area = (pts: readonly P[]) =>
  Math.abs(pts.reduce((s, p, i) => s + p[0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * p[1], 0)) / 2;
