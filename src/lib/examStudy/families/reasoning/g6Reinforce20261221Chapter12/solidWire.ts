type Point = [number, number];
type SolidKind = "prism" | "pyramid";
type Segment = string[] | { points: string[]; dash: string };

const cabinet = { x: 52, depthX: 21, depthY: 20, height: 52 };

function solidWire(kind: SolidKind, base: readonly Point[], height: number) {
  const points: Record<string, Point> = {};
  const segments: Record<string, Segment> = {};
  const labels: Record<string, { text: string; dx: number; dy: number }> = {};
  const n = base.length;
  const isPyramid = kind === "pyramid";
  const bottom = (i: number) => `B${i}`;
  const top = (i: number) => `T${i}`;
  const project = (x: number, y: number, z: number): Point => [
    cabinet.x * x + cabinet.depthX * y,
    cabinet.depthY * y - cabinet.height * z,
  ];
  // A cabinet view ray towards the reader. A convex solid's edge is hidden
  // only when both incident faces point away from the reader.
  const cameraX = -cabinet.depthX / cabinet.x;
  const cameraZ = cabinet.depthY / cabinet.height;
  const sideVisible = base.map(([x, y], i) => {
    const [nextX, nextY] = base[(i + 1) % n];
    const nx = nextY - y;
    const ny = x - nextX;
    const nz = isPyramid ? (x * nextY - y * nextX) / height : 0;
    return nx * cameraX + ny + nz * cameraZ >= 0;
  });
  const add = (id: string, a: string, b: string, hidden: boolean) => {
    const edge = [a, b];
    segments[id] = hidden ? { points: edge, dash: "4 4" } : edge;
  };
  for (const [i, [x, y]] of base.entries()) {
    const next = (i + 1) % n;
    const prev = (i + n - 1) % n;
    points[bottom(i)] = project(x, y, 0);
    if (!isPyramid) {
      points[top(i)] = project(x, y, height);
      add(`U${i}`, top(i), top(next), false);
    }
    add(`R${i}`, bottom(i), bottom(next), !sideVisible[i]);
    add(
      `V${i}`,
      bottom(i),
      isPyramid ? "P" : top(i),
      !sideVisible[i] && !sideVisible[prev],
    );
  }
  if (isPyramid) {
    points.P = project(0, 0, height);
    labels.P = { text: "P", dx: 0, dy: -12 };
  } else {
    const front = base.reduce(
      (best, _, i) =>
        points[bottom(i)][1] > points[bottom(best)][1] ? i : best,
      0,
    );
    labels[bottom(front)] = { text: "A", dx: 0, dy: 15 };
  }
  return {
    version: 2,
    style: { padding: 20, font_size: 17 },
    points,
    segments,
    labels,
  };
}

export function solid(kind: SolidKind, sides: number) {
  const base = Array.from({ length: sides }, (_, i): Point => {
    const angle = 0.23 + (2 * Math.PI * i) / sides;
    return [Math.cos(angle), Math.sin(angle)];
  });
  return solidWire(kind, base, 1.45);
}

export function cuboid(w: number, d: number, h: number) {
  const x = 1;
  const y = d / w;
  return solidWire(
    "prism",
    [
      [-x, -y],
      [x, -y],
      [x, y],
      [-x, y],
    ],
    (2 * h) / w,
  );
}

export function solidBaseSides(figure?: Record<string, unknown>) {
  return Object.keys(
    (figure?.points as Record<string, unknown> | undefined) ?? {},
  ).filter((key) => key.startsWith("B")).length;
}
