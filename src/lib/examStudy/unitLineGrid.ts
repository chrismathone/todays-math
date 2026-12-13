import { stripLabels, svgLabels } from "@/lib/figure/svgLabels";

type Spec = Record<string, unknown>;
type Line = { slope: number; yIntercept: number };

export const isLineGrid = (spec: Spec) =>
  spec.version === "elem-1" && spec.kind === "linearGraph";

/**
 * A ten by ten unit grid. No hidden coordinates, point labels or hints.
 * These graphs are givens in their own right, not decorative supplements.
 */
export function unitLineGrid(...lines: Line[]): Spec {
  return {
    version: "elem-1",
    kind: "linearGraph",
    lines,
    grid: true,
    marks: [],
    xRange: [-5, 5],
    yRange: [-5, 5],
  };
}

export function readGridLines(spec: Spec | undefined, count: number): Line[] {
  const validRange = (pair: unknown) =>
    Array.isArray(pair) && pair.length === 2 && pair[0] === -5 && pair[1] === 5;
  if (
    !spec ||
    !isLineGrid(spec) ||
    Object.keys(spec).length !== 7 ||
    spec.grid !== true ||
    !validRange(spec.xRange) ||
    !validRange(spec.yRange) ||
    !Array.isArray(spec.lines) ||
    spec.lines.length !== count ||
    count < 1 ||
    count > 2 ||
    !Array.isArray(spec.marks) ||
    spec.marks.length !== 0
  )
    throw Error("좌표평면의 범위와 눈금을 확인하세요.");
  const lines = spec.lines.map((line: unknown) => {
    if (
      !line ||
      typeof line !== "object" ||
      Object.keys(line).length !== 2 ||
      !("slope" in line) ||
      !("yIntercept" in line) ||
      typeof line.slope !== "number" ||
      typeof line.yIntercept !== "number" ||
      ![0.5, 1, 1.5, 2, 3].includes(Math.abs(line.slope)) ||
      !Number.isInteger(line.yIntercept) ||
      Math.abs(line.yIntercept) > 4
    )
      throw Error("좌표평면의 직선을 읽을 수 없습니다.");
    return { slope: line.slope, yIntercept: line.yIntercept };
  });
  if (
    count === 2 &&
    lines[0].slope === lines[1].slope &&
    lines[0].yIntercept === lines[1].yIntercept
  )
    throw Error("두 직선이 겹칩니다.");
  return lines;
}

const near = (x: number, y: number) => Math.abs(x - y) < 0.035;
function number(tag: string, key: string) {
  return Number(new RegExp(" " + key + '="(-?[0-9.]+)"').exec(tag)?.[1]);
}

/** Independently check the ink that the strict engine actually returned.
 * Derive the original scale from the vertical and horizontal grid strokes.
 * Do not depend on a particular viewport size, line order or padding. */
export function matchesLineGrid(spec: Spec, svg: string): boolean {
  let lines: Line[];
  try {
    lines = readGridLines(
      spec,
      Array.isArray(spec.lines) ? spec.lines.length : 0,
    );
  } catch {
    return false;
  }
  const art = stripLabels(svg);
  const bounds = /\bviewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(art);
  if (
    !bounds ||
    /\s(?:transform|opacity|clip-path|visibility|display|style|stroke-dasharray)=|<(?!\/?svg\b|line\b|polygon\b)/.test(
      art,
    )
  )
    return false;
  const segments = (art.match(/<line\b[^>]*>/g) ?? []).map((tag) => ({
    x: number(tag, "x1"),
    y: number(tag, "y1"),
    u: number(tag, "x2"),
    v: number(tag, "y2"),
    sw: number(tag, "stroke-width"),
    good:
      /\sstroke="#[a-f0-9]{6}"/i.test(tag) && !/\sstroke="#ffffff"/i.test(tag),
  }));
  if (
    segments.some(
      (l) =>
        !l.good ||
        !(l.sw > 0) ||
        ![l.x, l.u].every((x) => x > 0 && x < +bounds[1]) ||
        ![l.y, l.v].every((y) => y > 0 && y < +bounds[2]),
    )
  )
    return false;
  const axes = segments.filter((l) => l.sw === 1),
    grid = segments.filter((l) => l.sw === 0.7),
    ticks = segments.filter((l) => l.sw === 0.9),
    graphs = segments.filter((l) => l.sw > 1.5);
  if (
    segments.length !== 42 + lines.length ||
    axes.length !== 2 ||
    grid.length !== 20 ||
    ticks.length !== 20 ||
    graphs.length !== lines.length ||
    (art.match(/<polygon\b/g) ?? []).length !== 2
  )
    return false;
  const horizontal = axes.find((l) => l.y === l.v),
    vertical = axes.find((l) => l.x === l.u);
  if (!horizontal || !vertical) return false;
  const ox = vertical.x,
    oy = horizontal.y;
  const unit =
    (Math.max(...grid.map((l) => l.x)) - Math.min(...grid.map((l) => l.x))) /
    10;
  if (!(
    unit >= 10 &&
    horizontal.x < ox - 5 * unit &&
    horizontal.u > ox + 5 * unit &&
    vertical.y > oy + 5 * unit &&
    vertical.v < oy - 5 * unit
  ))
    return false;
  const labels = svgLabels(svg);
  if (
    labels.length !== 3 ||
    !labels.some(
      (l) => l.text === "x" && l.x > ox + 5 * unit && Math.abs(l.y - oy) < unit,
    ) ||
    !labels.some(
      (l) => l.text === "y" && l.y < oy - 5 * unit && Math.abs(l.x - ox) < unit,
    ) ||
    !labels.some(
      (l) => l.text === "O" && Math.hypot(l.x - ox, l.y - oy) < unit,
    ) ||
    labels.some(
      (l) => !(l.x > 0 && l.y > 0 && l.x < +bounds[1] && l.y < +bounds[2]),
    )
  )
    return false;
  for (let i = -5; i <= 5; i++) {
    if (!i) continue;
    const x = ox + i * unit,
      y = oy + i * unit;
    if (
      !grid.some(
        (l) =>
          near(l.x, x) &&
          near(l.u, x) &&
          near(l.y, oy - 5 * unit) &&
          near(l.v, oy + 5 * unit),
      ) ||
      !grid.some(
        (l) =>
          near(l.y, y) &&
          near(l.v, y) &&
          near(l.x, ox - 5 * unit) &&
          near(l.u, ox + 5 * unit),
      ) ||
      !ticks.some(
        (l) =>
          near(l.x, x) &&
          near(l.u, x) &&
          l.y < oy &&
          l.v > oy &&
          l.v - l.y < unit,
      ) ||
      !ticks.some(
        (l) =>
          near(l.y, y) &&
          near(l.v, y) &&
          l.x < ox &&
          l.u > ox &&
          l.u - l.x < unit,
      )
    )
      return false;
  }
  return lines.every(({ slope, yIntercept }) => {
    function endpoint(x: number, y: number) {
      return (
        near(Math.max(Math.abs(x - ox), Math.abs(y - oy)), 5 * unit) &&
        near(oy - y, (x - ox) * slope + yIntercept * unit)
      );
    }
    return graphs.some(
      (l) =>
        Math.hypot(l.x - l.u, l.y - l.v) > 4 * unit &&
        endpoint(l.x, l.y) &&
        endpoint(l.u, l.v),
    );
  });
}
