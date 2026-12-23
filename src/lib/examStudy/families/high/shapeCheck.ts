/**
 * 치수선이 있는 도형 그림(`version: 2`)의 검산. 인쇄되는 스펙과 SVG만 읽고 저작 쪽(`shape.ts`)을
 * 가져오지 않는다.
 *
 * 지면의 좌표를 첫 치수선에 적힌 수로 나누어 길이의 단위로 되돌린다. 그래서 적힌 수, 치수선이 닿는
 * 두 꼭짓점, 도형의 모양이 서로 맞지 않으면 어느 하나가 반드시 어긋난다.
 */
import { stripLabels, svgLabels } from "@/lib/figure/svgLabels";
import { glyphFaults } from "./glyphs";

export type Spot = readonly [x: number, y: number];
type Dimension = {
  points: [string, string];
  label: string;
  stroke?: string;
  bow?: number;
  side?: string;
};
type Raw = {
  version: 2;
  canvas: { width: number; height: number };
  points: Record<string, Spot>;
  segments: Record<string, [string, string]>;
  dimensions: Record<string, Dimension>;
  labels?: Record<string, { text: string; position?: string }>;
};
/** 발문과 그림의 수로 다시 구한 도형. 길이의 단위로 적는다. */
export type Outline = {
  polygons: readonly (readonly Spot[])[];
  lines: readonly (readonly [Spot, Spot])[];
  lengths: readonly (readonly [Spot, Spot])[];
  names: readonly { at: Spot; name: string }[];
};

const far = (a: Spot, b: Spot) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** 지면의 좌표는 소수 셋째 자리까지 적는다. */
const NEAR = 0.01;
const lengthOf = (label: string) => {
  const m = /^\$(\d+)\$$/.exec(label);
  if (!m) throw Error(`길이를 읽을 수 없습니다. ${label}`);
  return Number(m[1]);
};

export const isShape = (spec: unknown): boolean =>
  (spec as { version?: unknown } | null | undefined)?.version === 2;

/** 그림에 적힌 길이와 이름, 길이의 단위로 되돌린 점의 자리 */
export function readShape(spec: unknown) {
  const s = spec as Raw;
  const marks = Object.values(s.dimensions ?? {});
  if (!marks.length || !s.points || !s.segments)
    throw Error("풀이에 필요한 그림이 없습니다.");
  const spot = (id: string): Spot => {
    const p = s.points[id];
    if (!p) throw Error("그림에 없는 점입니다.");
    return p;
  };
  const [{ points, label }] = marks;
  const unit = far(spot(points[0]), spot(points[1])) / lengthOf(label);
  const all = Object.values(s.points);
  const left = Math.min(...all.map((p) => p[0]));
  const floor = Math.max(...all.map((p) => p[1]));
  return {
    sides: marks.map((d) => lengthOf(d.label)),
    names: Object.values(s.labels ?? {}).map((l) => l.text),
    points: all.map(([x, y]): Spot => [(x - left) / unit, (floor - y) / unit]),
    unit,
    page: ([x, y]: Spot): Spot => [left + x * unit, floor - y * unit],
    spot,
  };
}

/** 점이 선분 위에 있는지 */
const covers = (a: Spot, b: Spot, p: Spot) =>
  Math.abs(far(a, p) + far(p, b) - far(a, b)) < NEAR;

export function shapeFaults(spec: unknown, want: Outline): string[] {
  const s = spec as Raw;
  const out: string[] = [];
  const read = readShape(s);
  const at = (id: string, p: Spot) => far(read.spot(id), read.page(p)) < NEAR;
  const segments = Object.values(s.segments);
  const edges = [
    ...want.polygons.flatMap((p) =>
      p.map((a, i) => [a, p[(i + 1) % p.length]] as const),
    ),
    ...want.lines,
  ];
  for (const [a, b] of edges)
    if (
      !segments.some(([u, v]) =>
        [a, b].every((p) => covers(read.spot(u), read.spot(v), read.page(p))),
      )
    )
      out.push("도형의 변이 빠졌습니다.");
  for (const [u, v] of segments)
    if (
      !edges.some(([a, b]) => (at(u, a) && at(v, b)) || (at(u, b) && at(v, a)))
    )
      out.push("조건에 없는 선분이 있습니다.");
  /* 치수선. 양 끝이 재는 꼭짓점에 닿고 적힌 수가 두 점 사이의 거리여야 한다. */
  const marks = Object.values(s.dimensions);
  if (marks.length !== want.lengths.length) out.push("치수선의 수가 다릅니다.");
  for (const [a, b] of want.lengths) {
    const hit = marks.filter(
      ({ points: [u, v] }) => (at(u, a) && at(v, b)) || (at(u, b) && at(v, a)),
    );
    if (hit.length !== 1) out.push("치수선의 끝이 꼭짓점과 다릅니다.");
    else if (Math.abs(lengthOf(hit[0].label) - far(a, b)) > 1e-6)
      out.push(`길이와 변이 다릅니다. ${hit[0].label}`);
  }
  for (const d of marks)
    if (
      d.stroke !== "dot" ||
      d.side !== "out" ||
      !(d.bow! >= 0.1 && d.bow! <= 0.3)
    )
      out.push("치수선의 모양이 다릅니다.");
  /* 이름 */
  const labels = Object.entries(s.labels ?? {});
  if (
    labels.length !== want.names.length ||
    !want.names.every((w) =>
      labels.some(([id, l]) => l.text === w.name && at(id, w.at)),
    )
  )
    out.push("점의 이름이 제자리에 없습니다.");
  return out;
}

/* ── 실제 그림 ─────────────────────────────────────────────────────────── */

const attr = (tag: string, name: string) =>
  Number(new RegExp(`\\s${name}="(-?[\\d.]+)"`).exec(tag)?.[1] ?? NaN);
const TOL = 0.8;
type Box = readonly [x0: number, y0: number, x1: number, y1: number];
const steps = (a: Spot, b: Spot, n: number): Spot[] =>
  Array.from({ length: n + 1 }, (_, i) => [
    a[0] + ((b[0] - a[0]) * i) / n,
    a[1] + ((b[1] - a[1]) * i) / n,
  ]);
const bend = (a: Spot, c: Spot, b: Spot, n: number): Spot[] =>
  Array.from({ length: n + 1 }, (_, i): Spot => {
    const t = i / n;
    const [u, v, w] = [(1 - t) ** 2, 2 * t * (1 - t), t * t];
    return [u * a[0] + v * c[0] + w * b[0], u * a[1] + v * c[1] + w * b[1]];
  });
const inside = (b: Box, [x, y]: Spot) =>
  x > b[0] && x < b[2] && y > b[1] && y < b[3];
const between = (p: Spot, a: Spot, b: Spot) => {
  const t =
    ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) /
    far(a, b) ** 2;
  const u = Math.min(1, Math.max(0, t));
  return far(p, [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])]);
};

/** SVG의 변, 치수선, 글자를 다시 읽어 스펙과 견주고 서로 겹치는 것을 찾는다. */
export function shapeSvgFaults(spec: unknown, svg: string): string[] {
  const s = spec as Raw;
  const out: string[] = [];
  if (!svg || !/<\/svg>\s*$/.test(svg)) return ["그림이 비어 있습니다."];
  const view = /viewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  const { width, height } = s.canvas;
  if (!view || Number(view[1]) !== width || Number(view[2]) !== height)
    return ["그림의 크기가 다릅니다."];
  if (/\s(?:clip-path|opacity|visibility|display)=/.test(svg))
    out.push("보이지 않을 수 있는 표시가 있습니다.");
  const { spot } = readShape(s);
  const close = (a: Spot, b: Spot) => far(a, b) <= TOL;
  const body = stripLabels(svg);
  /* 변 */
  const lines = (body.match(/<line\b[^>]*>/g) ?? []).map(
    (tag): [Spot, Spot] => {
      if (/stroke-dasharray/.test(tag)) out.push("점선으로 그린 변입니다.");
      return [
        [attr(tag, "x1"), attr(tag, "y1")],
        [attr(tag, "x2"), attr(tag, "y2")],
      ];
    },
  );
  const segments = Object.values(s.segments).map(
    ([a, b]) => [spot(a), spot(b)] as const,
  );
  if (
    lines.length !== segments.length ||
    !segments.every(([a, b]) =>
      lines.some(([u, v]) => close(u, a) && close(v, b)),
    )
  )
    out.push("변이 빠졌거나 자리가 다릅니다.");
  /* 치수선. 가운데가 끊긴 두 곡선이고, 끊긴 자리에 수가 있다. */
  const labels = svgLabels(svg).map((l) => {
    const w = l.width ?? NaN;
    const box: Box = [
      l.x - w / 2,
      l.baseline - (l.ascent ?? NaN),
      l.x + w / 2,
      l.baseline + (l.descent ?? NaN),
    ];
    if (l.anchor !== "middle" || box.some(Number.isNaN))
      out.push(`이름표를 읽을 수 없습니다. ${l.text}`);
    return { text: l.text, box };
  });
  const paths = body.match(/<path\b[^>]*>/g) ?? [];
  const curves = paths.filter((tag) => / stroke-dasharray="/.test(tag));
  const marks = Object.values(s.dimensions);
  const joins = paths.filter((tag) =>
    /data-figure-role="corner-join"/.test(tag),
  );
  if (
    curves.length !== marks.length ||
    joins.length !== 1 ||
    paths.length !== curves.length + 1
  )
    out.push("치수선이 빠졌습니다.");
  const drawn: { ends: [Spot, Spot]; ink: Spot[] }[] = [];
  marks.forEach(({ points, label, bow }, i) => {
    const tag = curves[i];
    if (!tag) return;
    const [a, b] = points.map(spot) as [Spot, Spot];
    if (
      !/ stroke-dasharray="0 2\.1"/.test(tag) ||
      !/ stroke-linecap="round"/.test(tag) ||
      !/ stroke="#111111"/.test(tag) ||
      attr(tag, "stroke-width") !== 0.9
    )
      out.push("치수선이 가는 점선이 아닙니다.");
    const at = [
      .../ d="([^"]*)"/.exec(tag)![1].matchAll(/(-?[\d.]+) (-?[\d.]+)/g),
    ].map((m): Spot => [Number(m[1]), Number(m[2])]);
    if (at.length !== 6) return out.push("치수선이 끊겼습니다.");
    const halves = [at.slice(0, 3), at.slice(3)] as Spot[][];
    if (!close(halves[0][2], a) || !close(halves[1][2], b))
      out.push(`치수선의 끝이 꼭짓점에 닿지 않습니다. ${label}`);
    // 두 끝과 휜 정도로 정해지는 곡선 하나 위에 있어야 한다.
    const long = far(a, b);
    const mid: Spot = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const normal: Spot = [(b[1] - a[1]) / long, (a[0] - b[0]) / long];
    const ink = halves.flatMap(([u, c, v]) => bend(u, c, v, 60));
    const way = Math.sign(
      (halves[0][0][0] - mid[0]) * normal[0] +
        (halves[0][0][1] - mid[1]) * normal[1],
    );
    const peak = (k: number): Spot => [
      mid[0] + way * normal[0] * k * bow! * long,
      mid[1] + way * normal[1] * k * bow! * long,
    ];
    const ideal = bend(a, peak(2), b, 400);
    if (ink.some((p) => Math.min(...ideal.map((q) => far(p, q))) > TOL))
      out.push(`치수선이 휜 모양이 다릅니다. ${label}`);
    const mine = labels.filter((l) => l.text === label);
    if (
      !mine.some(({ box }) =>
        close([(box[0] + box[2]) / 2, (box[1] + box[3]) / 2], peak(1)),
      )
    )
      out.push(`수가 치수선 위에 있지 않습니다. ${label}`);
    // 수를 비켜 끊긴 자리는 수의 양쪽에서 같은 만큼 떨어져 있다.
    if (Math.abs(far(halves[0][0], peak(1)) - far(halves[1][0], peak(1))) > 2.5)
      out.push(`치수선이 끊긴 자리가 한쪽으로 치우쳤습니다. ${label}`);
    // 도형의 바깥에 있어야 한다. 휜 쪽으로는 도형의 점이 없다.
    if (
      Object.values(s.points).some(
        (p) =>
          way * ((p[0] - mid[0]) * normal[0] + (p[1] - mid[1]) * normal[1]) >
          TOL,
      )
    )
      out.push(`치수선이 도형의 안쪽에 있습니다. ${label}`);
    drawn.push({ ends: [a, b], ink });
  });
  for (const { ends, ink } of drawn)
    for (const p of ink)
      if (
        ends.every((e) => far(e, p) > 14) &&
        lines.some(([a, b]) => between(p, a, b) < 4)
      ) {
        out.push("치수선이 변과 겹칩니다.");
        break;
      }
  /* 글자의 모양, 자리와 겹침 */
  out.push(...glyphFaults(svg));
  const wanted = [
    ...marks.map((d) => d.label),
    ...Object.values(s.labels ?? {}).map((l) => l.text),
  ];
  if (
    wanted.sort().join() !==
    labels
      .map((l) => l.text)
      .sort()
      .join()
  )
    out.push("이름표가 다릅니다.");
  for (const [id, l] of Object.entries(s.labels ?? {})) {
    const p = spot(id);
    // 선을 피해 조금 떨어질 수는 있어도, 다른 점보다 제 점에 가까워야 한다.
    if (
      !labels.some(({ text, box }) => {
        const c: Spot = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
        return (
          text === l.text &&
          far(p, c) < 22 &&
          Object.values(s.points).every((o) => o === p || far(o, c) > far(p, c))
        );
      })
    )
      out.push(`이름이 점에서 멉니다. ${l.text}`);
  }
  const ink = [
    ...lines.flatMap(([a, b]) => steps(a, b, 200)),
    ...drawn.flatMap((d) => d.ink),
  ];
  labels.forEach(({ text, box }, i) => {
    if (box[0] < 0 || box[1] < 0 || box[2] > width || box[3] > height)
      out.push(`이름표가 밖으로 나갑니다. ${text}`);
    if (ink.some((p) => inside(box, p)))
      out.push(`이름표가 선과 겹칩니다. ${text}`);
    for (const o of labels.slice(i + 1))
      if (
        o.box[0] < box[2] + 2 &&
        o.box[2] > box[0] - 2 &&
        o.box[1] < box[3] + 2 &&
        o.box[3] > box[1] - 2
      )
        out.push(`이름표끼리 겹칩니다. ${text} ${o.text}`);
  });
  return [...new Set(out)];
}
