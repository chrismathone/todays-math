/**
 * 수직선 그림의 검산. 인쇄되는 `graph-1`(좌표축 없음) 스펙만 읽고 저작 쪽(`line.ts`)을 가져오지 않는다.
 *
 * 학생이 그림에서 읽는 것은 수직선 아래에 적힌 수와, 높이마다 그은 해의 끝점과 그 채움이다.
 * 끝점의 값은 그 자리에 적힌 수로만 읽는다. 적힌 수가 없는 끝점, 꺾은 선에 붙지 않은 점이나 세로선,
 * 수직선의 끝에 닿지 않은 끝없는 해는 그림의 흠으로 거절한다.
 */

type Pt = readonly [number, number];
type Seg = { from: Pt; to: Pt; arrow?: boolean; dashed?: boolean };
type Raw = {
  version: string;
  axes?: boolean;
  xRange: Pt;
  yRange: Pt;
  curves?: unknown[];
  polygons?: unknown[];
  segments?: Seg[];
  points?: { at: Pt; open?: boolean }[];
  labels?: { at: Pt; text: string; dx?: number; dy?: number }[];
};
/** 수직선에서 읽은 해 하나. 끝이 없으면 그 쪽의 값이 없다. */
export type ReadSpan = {
  from?: number;
  to?: number;
  fromIn: boolean;
  toIn: boolean;
};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const same = (a: Pt, b: Pt) => near(a[0], b[0]) && near(a[1], b[1]);
const numeric = (text: string) => {
  const m = /^\$(-?\d+)\$$/.exec(text);
  return m ? Number(m[1]) : null;
};

/** 좌표축이 없고 첫 선분이 화살표가 있는 가로선이면 수직선이다. */
export function isLine(spec: unknown): boolean {
  const s = spec as Raw | null | undefined;
  const axis = s?.segments?.[0];
  return (
    !!s &&
    s.version === "graph-1" &&
    s.axes === false &&
    !!axis?.arrow &&
    near(axis.from[1], 0) &&
    near(axis.to[1], 0)
  );
}

/** 적힌 수와 높이마다의 해를 읽는다. 읽을 수 없는 그림은 던진다. */
export function readLine(spec: unknown): { x: number[]; spans: ReadSpan[] } {
  const s = spec as Raw;
  if (!isLine(s)) throw Error("수직선이 아닙니다.");
  if (s.curves?.length || s.polygons?.length)
    throw Error("수직선에 곡선이나 도형이 있습니다.");
  const [axis, ...rest] = s.segments!;
  if (!near(axis.from[0], s.xRange[0]) || !near(axis.to[0], s.xRange[1]))
    throw Error("수직선이 그림의 양 끝까지 가지 않습니다.");
  if (rest.some((g) => g.dashed)) throw Error("수직선에 점선이 있습니다.");
  const x: number[] = [];
  for (const l of s.labels ?? []) {
    const v = numeric(l.text);
    if (v === null)
      throw Error(`수직선에 수가 아닌 글자가 있습니다. ${l.text}`);
    if (!near(l.at[1], 0) || !near(l.at[0], v) || (l.dy ?? 0) <= 0)
      throw Error(`수직선의 수가 제자리에 없습니다. ${l.text}`);
    x.push(v);
  }
  if (new Set(x).size !== x.length) throw Error("같은 수가 두 번 적혔습니다.");
  const dots = s.points ?? [];
  for (const d of dots)
    if (!near(d.at[1], 0)) throw Error("수직선 밖에 점이 있습니다.");
  const upright = rest.filter((g) => near(g.from[0], g.to[0]));
  const level = rest.filter((g) => near(g.from[1], g.to[1]));
  if (upright.length + level.length !== rest.length)
    throw Error("기울어진 선분이 있습니다.");
  for (const g of upright)
    if (g.arrow || !near(Math.min(g.from[1], g.to[1]), 0))
      throw Error("세로선이 수직선에서 시작하지 않습니다.");
  const used = new Set<Seg>();
  const valueAt = (at: number) => {
    const v = x.find((w) => near(w, at));
    if (v === undefined) throw Error("끝점에 수가 적혀 있지 않습니다.");
    return v;
  };
  const dotAt = (at: number) => {
    const d = dots.find((p) => near(p.at[0], at));
    if (!d) throw Error("끝점에 점이 없습니다.");
    return !d.open;
  };
  const heights = level.map((g) => g.from[1]);
  if (heights.some((h) => !(h > 0)) || new Set(heights).size !== heights.length)
    throw Error("해를 나타낸 가로선의 높이가 겹칩니다.");
  const spans = [...level]
    .sort((a, b) => a.from[1] - b.from[1])
    .map((g): ReadSpan => {
      const h = g.from[1];
      const [left, right] =
        g.from[0] < g.to[0] ? [g.from, g.to] : [g.to, g.from];
      const side = (p: Pt, edge: number, outward: boolean) => {
        const riser = upright.find(
          (u) =>
            near(u.from[0], p[0]) &&
            near(Math.max(u.from[1], u.to[1]), h) &&
            !used.has(u),
        );
        if (riser) {
          if (g.arrow && same(g.to, p))
            throw Error("끝이 있는 쪽에 화살표가 있습니다.");
          used.add(riser);
          return { v: valueAt(p[0]), in: dotAt(p[0]) };
        }
        if (!near(p[0], edge) || !g.arrow || !same(g.to, p) || !outward)
          throw Error("끝없는 해가 수직선의 끝까지 가지 않습니다.");
        return undefined;
      };
      const a = side(left, s.xRange[0], g.to[0] < g.from[0]);
      const b = side(right, s.xRange[1], g.to[0] > g.from[0]);
      if (!a && !b) throw Error("양쪽 끝이 모두 없는 해입니다.");
      return {
        ...(a && { from: a.v }),
        ...(b && { to: b.v }),
        fromIn: !!a?.in,
        toIn: !!b?.in,
      };
    });
  if (used.size !== upright.length)
    throw Error("해에 붙지 않은 세로선이 있습니다.");
  const tips = spans.flatMap((p) => [
    ...(p.from === undefined ? [] : [p.from]),
    ...(p.to === undefined ? [] : [p.to]),
  ]);
  for (const d of dots)
    if (!tips.some((t) => near(t, d.at[0])))
      throw Error("해의 끝이 아닌 자리에 점이 있습니다.");
  if (new Set(dots.map((d) => d.at[0])).size !== dots.length)
    throw Error("한 자리에 점이 둘 있습니다.");
  return { x: [...x].sort((a, b) => a - b), spans };
}

const text = (p: ReadSpan) =>
  `${p.from ?? "-"}${p.fromIn ? "[" : "("}${p.to ?? "+"}${p.toIn ? "]" : ")"}`;
/** 그림의 해와 적힌 수가, 발문과 그림에서 다시 구한 것과 같은가 */
export function lineFaults(
  spec: unknown,
  want: { spans?: readonly ReadSpan[]; x?: readonly number[] },
): string[] {
  let read: ReturnType<typeof readLine>;
  try {
    read = readLine(spec);
  } catch (e) {
    return [e instanceof Error ? e.message : "수직선을 읽을 수 없습니다."];
  }
  const out: string[] = [];
  const wanted = (want.spans ?? []).map(text);
  if (read.spans.map(text).join() !== wanted.join())
    out.push(`수직선의 해가 다릅니다. ${read.spans.map(text)} / ${wanted}`);
  const xs = [...(want.x ?? [])].sort((a, b) => a - b);
  if (read.x.join() !== xs.join())
    out.push(`수직선에 적힌 수가 다릅니다. ${read.x} / ${xs}`);
  return out;
}
