import { gcd2, pick } from "../HC20119/kit";

import { lineOf, pt } from "../HC20119/kit";
export {
  minusText,
  par,
  plusText,
  poly,
  pt,
  span,
  scrub,
  lineOf,
  readLine,
  rootText,
} from "../HC20119/kit";

/** 좌표평면을 함께 옮기고 뒤집거나 늘여도 같은 방향이다. HC20103의 end 열쇠와 같은 꼴. */
export function direction(x: number, y: number) {
  const g = gcd2(x, y);
  return [Math.abs(x) / g, Math.abs(y) / g].sort((a, b) => a - b).join(":");
}

/** 각 갈래 안에서도 묻는 것과 조건을 번갈아 낸다. */
export function interleave<T>(key: string, groups: T[][]) {
  const lanes = groups.map((g, i) => pick(g, `${key}:${i}`, 30));
  const out: T[] = [];
  for (let i = 0; lanes.some((row) => i < row.length); i++)
    for (const row of lanes) if (i < row.length) out.push(row[i]!);
  return out;
}

export { gcd2 } from "../HC20119/kit";
export { ft } from "../HC20110/kit";

import { need } from "../../check";
export type Point = [x: number, y: number];
export type Line = [d: number, e: number, c: number];

export function readPoint(t: string): Point {
  const m = /^\((-?\d+),\s*(-?\d+)\)$/.exec(t.trim());
  need(!!m, "점의 좌표를 확인한다.");
  return [Number(m![1]), Number(m![2])];
}

export const side = ([d, e, c]: Line, [x, y]: Point) => d * x + e * y + c;

/** 점에서 직선에 수선을 내린다. 발과 그 점이 이루는 선분을 같은 길이만큼 더 잇는다. */
export function image([x, y]: Point, [d, e, c]: Line) {
  const t = (d * x + e * y + c) / (d * d + e * e);
  const h = x - t * d,
    k = y - t * e;
  return { h, k, u: 2 * h - x, v: 2 * k - y };
}

/** 검산은 중점 조건과 기울기 조건을 각각 식으로 세워 소거한다. */
export function readImage([x, y]: Point, [d, e, c]: Line): Point {
  const r = -2 * c - d * x - e * y,
    s = e * x - d * y;
  const m = d * d + e * e;
  need(m > 0 && r !== d * x + e * y, "주어진 점이 대칭축 위에 있습니다.");
  return [(d * r + e * s) / m, (e * r - d * s) / m];
}

/** 점과 축을 함께 옮기면 수선의 방향만 남는다. 축과 그 위 조건이 같은 문항을 유형을 건너 거른다. */
export const footKey = (d: number, e: number) =>
  `h2f20:foot:${direction(d, e)}`;

/** 거치는 직선의 방향과 두 끝점의 상대 위치. 수직 거리 둘과 축을 따른 차를 같은 단위로 약분한다. */
export function pathKey(axis: Line, A: Point, B: Point) {
  const [d, e] = axis;
  const z = Math.abs(e * (A[0] - B[0]) - d * (A[1] - B[1]));
  const [u, v] = [Math.abs(side(axis, A)), Math.abs(side(axis, B))].sort(
    (x, y) => x - y,
  );
  const g = gcd2(gcd2(u!, v!), z);
  return `h2f20:route:${direction(d, e)}:${u! / g}:${v! / g}:${z / g}`;
}

export function fracText(a: number, b: number) {
  const s = b < 0 ? -1 : 1;
  const g = gcd2(a, b) || 1;
  return a % b === 0
    ? String(a / b)
    : `${a * s < 0 ? "-" : ""}\\dfrac{${Math.abs(a) / g}}{${Math.abs(b) / g}}`;
}

/** 학생 풀이에서는 축과 수선의 식을 연립한다. */
export function unfold(p: Point, L: Line) {
  const [x, y] = p,
    [d, e] = L;
  const { h, k, u, v } = image(p, L);
  const sig = Math.sign(e);
  const perp = lineOf(Math.abs(e), -d * sig, (d * y - e * x) * sig);
  return `점 $\\mathrm{A}${pt(x, y)}$를 지나고 직선 $${lineOf(...L)}$에 수직인 직선은 $${perp}$이다. 두 식을 연립하면 수선의 발은 $${pt(h, k)}$이다. 이 점이 처음 점과 대칭점을 잇는 선분의 중점이므로 대칭점은 $\\mathrm{A'}${pt(u, v)}$이다.`;
}
