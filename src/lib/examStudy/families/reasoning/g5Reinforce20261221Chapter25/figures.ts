export type Point = [number, number];
type Segment = [string, string] | { points: [string, string]; dash: string };

export function diagram() {
  const points: Record<string, Point> = {};
  const segments: Record<string, Segment> = {};
  const labels: Record<string, { text: string; dx?: number; dy?: number }> = {};
  function segment(a: string, b: string, dashed = false) {
    const ends: [string, string] = [a, b];
    segments[[...ends].sort().join("_")] = dashed
      ? { points: ends, dash: "5 5" }
      : ends;
  }
  function rectangle(
    x: number,
    y: number,
    w: number,
    h: number,
    label: string,
  ) {
    const corners = [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
    ] as Point[];
    const ids = corners.map(([u, v]) => {
      const id = `P_${u}_${v}`;
      points[id] = [u, v];
      return id;
    });
    ids.forEach((id, i) => segment(id, ids[(i + 1) % 4]));
    if (label) {
      const center = `L_${x}_${y}`;
      points[center] = [x + w / 2, y + h / 2];
      labels[center] = { text: label };
    }
  }
  return {
    points,
    labels,
    segment,
    rectangle,
    spec: {
      version: 2,
      style: { padding: 24, font_size: 17 },
      points,
      segments,
      labels,
    },
  };
}
export const vertices = "ABCDEFGH".split("");
export const coordinates = [
  [0, 0, 1],
  [1, 0, 1],
  [1, 1, 1],
  [0, 1, 1],
  [0, 0, 0],
  [1, 0, 0],
  [1, 1, 0],
  [0, 1, 0],
];
export const widths = ["AB", "CD", "EF", "GH"];
export const depths = ["AD", "BC", "EH", "FG"];
export const heights = ["AE", "BF", "CG", "DH"];
export const directions = [widths, depths, heights];
export const edges = directions.flat();

export function wire(omitted?: string) {
  const fig = diagram();
  const offsets = [
    [-9, -11],
    [0, -11],
    [9, -11],
    [0, -11],
    [-11, 10],
    [0, 12],
    [11, 9],
    [-12, -8],
  ];
  for (const [i, [x, y, z]] of coordinates.entries()) {
    const point = vertices[i];
    fig.points[point] = [155 * x + 58 * y, 100 * (1 - z) - 38 * y + 38];
    fig.labels[point] = { text: point, dx: offsets[i][0], dy: offsets[i][1] };
  }
  for (const edge of edges)
    if (edge !== omitted) fig.segment(edge[0], edge[1], edge.includes("H"));
  return fig.spec;
}

export const cellPitch = 54;
export type Cell = readonly [number, number];
export function grid(cells: readonly Cell[], labels: readonly string[]) {
  const fig = diagram();
  for (const [[x, y], label] of cells.map(
    (cell, i) => [cell, labels[i]] as const,
  ))
    fig.rectangle(x * cellPitch, y * cellPitch, cellPitch, cellPitch, label);
  return fig.spec;
}
