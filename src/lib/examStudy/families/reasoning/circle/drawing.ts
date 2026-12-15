import { isDeepStrictEqual } from "node:util";
import { solveFeet } from "./solve";

type Point = [number, number];
type Bearings = Record<"A" | "B" | "C" | "P", number>;

const radius = 150;
const rad = Math.PI / 180;

// Trigonometry can differ in its last bits between JS engines. These
// coordinates are part of the versioned figure specification and its digest.
const drawingNumber = (n: number) => Number(n.toFixed(8)) + 0;
const drawingPoint = (x: number, y: number): Point => [
  drawingNumber(x),
  drawingNumber(y),
];

// v2 measures angles counterclockwise, but the page's y axis points down.
function position(angle: number): Point {
  return drawingPoint(
    radius * Math.cos(angle * rad),
    -radius * Math.sin(angle * rad),
  );
}

function foot(p: Point, a: Point, b: Point): Point {
  const dx = b[0] - a[0],
    dy = b[1] - a[1];
  const t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy);
  // Project onto the whole line. Exactly one of the two feet is past B or C.
  return drawingPoint(a[0] + t * dx, a[1] + t * dy);
}

function scene(bearings: Bearings, D: Point, E: Point, pastB: boolean) {
  const a = position(bearings.A),
    p = position(bearings.P);
  const outside = pastB ? D : E;
  const side = pastB ? 1 : -1;
  // DE cuts through the inward right angle at the outer foot. Continue that
  // same line just far enough to put the square on its other side.
  const dx = outside[0] - a[0],
    dy = outside[1] - a[1];
  const scale = 17 / Math.hypot(dx, dy);
  const rim = (angle: number) => ({ type: "on_circle", circle: "disk", angle });
  const label = (text: string, dx: number, dy: number) => ({
    text,
    dx: drawingNumber(dx),
    dy: drawingNumber(dy),
  });
  // Allow for the lean of AP at the height of the X label.
  const lean = (p[0] - a[0]) / (p[1] - a[1]);
  return {
    version: 2,
    style: {
      padding: 10,
      font_size: 20,
      segment_width: 1.7,
      circle_width: 1.65,
      mark_width: 1.15,
      point_radius: 2.6,
    },
    points: {
      O: [0, 0],
      A: rim(bearings.A),
      B: rim(bearings.B),
      C: rim(bearings.C),
      P: rim(bearings.P),
      D,
      E,
      end: drawingPoint(outside[0] + scale * dx, outside[1] + scale * dy),
      X: { type: "intersection", segments: ["AP", "BC"], dot: true },
    },
    circles: { disk: { center: "O", radius } },
    segments: {
      AB: ["A", pastB ? "end" : "B"],
      AC: ["A", pastB ? "C" : "end"],
      AP: ["A", "P"],
      BC: ["B", "C"],
      PD: { points: ["P", "D"], stroke_width: 1.45 },
      PE: { points: ["P", "E"], stroke_width: 1.45 },
      // The crossing of DE and BC can be very close to X, or coincide with it.
      DE: { points: ["D", "E"], dash: "5 3", stroke_width: 1.6 },
    },
    angles: {
      rightD: {
        vertex: "D",
        points: [pastB ? "end" : "B", "P"],
        right: true,
        radius: 16,
      },
      rightE: {
        vertex: "E",
        points: [pastB ? "C" : "end", "P"],
        right: true,
        radius: 16,
      },
    },
    // Plain capitals typeset as upright point names. The three numeric
    // angles are already in the question. Only the two feet get marks.
    labels: {
      A: label("A", (16 * a[0]) / radius, (16 * a[1]) / radius),
      B: pastB ? label("B", 18, 0) : label("B", 15, 4),
      C: pastB ? label("C", -15, 4) : label("C", -18, 0),
      D: pastB ? label("D", 17, 5) : label("D", 12, -12),
      E: pastB ? label("E", -12, -12) : label("E", -17, 5),
      P: label("P", (16 * p[0]) / radius, (16 * p[1]) / radius + 1),
      X: label("X", 14 * (side - lean), -14),
    },
  };
}

export function feetDrawing(
  abc: number,
  acb: number,
  acute: number,
): Record<string, unknown> {
  // Clockwise from A, the central angle to P is twice ∠ACP. The acute
  // angle between DE and BC leaves two choices, only one on the open arc BC.
  const turns = [180 - 2 * acute, 180 + 2 * acute].filter(
    (turn) => 2 * acb < turn && turn < 360 - 2 * abc,
  );
  if (
    ![abc, acb, acute, 180 - abc - acb].every(
      (v) => Number.isInteger(v) && v > 0 && v < 90,
    ) ||
    turns.length !== 1
  )
    throw new Error("수선의 발을 그릴 점 P가 하나로 정해져야 합니다.");

  // Rotate the whole circle to put BC horizontal with B on the right.
  const A = 90 + acb - abc;
  const bearings = { A, B: A - 2 * acb, C: A + 2 * abc, P: A - turns[0] };
  const a = position(A),
    p = position(bearings.P);
  return scene(
    bearings,
    foot(p, a, position(bearings.B)),
    foot(p, a, position(bearings.C)),
    turns[0] < 180,
  );
}

// Unsigned angle between two directed lines, in degrees.
function angle(a: Point, b: Point, c: Point, d: Point): number {
  const x = b[0] - a[0],
    y = b[1] - a[1];
  const u = d[0] - c[0],
    v = d[1] - c[1];
  return Math.atan2(Math.abs(x * v - y * u), x * u + y * v) / rad;
}

/** Check the supplied geometry against the raw question, without selecting
 * a candidate P or projecting the feet again. Missing drawings fail closed. */
export function verifyFeetDrawing(
  content: string,
  figure?: Record<string, unknown>,
): boolean {
  if (!figure) return false;
  try {
    // The existing solver owns the full wording and uniqueness check.
    const answer = parseInt(solveFeet(content), 10);
    const [abc, acb, acute] = [...content.matchAll(/(\d+)°/g)].map((m) =>
      Number(m[1]),
    );
    const { points } = figure as ReturnType<typeof scene>;
    const { D, E } = points;
    const bearings = {
      A: points.A.angle,
      B: points.B.angle,
      C: points.C.angle,
      P: points.P.angle,
    };
    if (
      !Object.values(bearings).every(Number.isInteger) ||
      ![D, E].every(
        (pt) =>
          Array.isArray(pt) && pt.length === 2 && pt.every(Number.isFinite),
      )
    )
      return false;
    const a = position(bearings.A),
      b = position(bearings.B),
      c = position(bearings.C),
      p = position(bearings.P);
    const close = (x: number, y: number) => Math.abs(x - y) < 1e-7;
    const pastB = D[1] > b[1];
    const pastC = E[1] > c[1];
    const gap = angle(D, E, b, c);
    return (
      // With this orientation the two open arcs BC lie above and below BC.
      close(b[1], c[1]) &&
      b[0] > c[0] &&
      a[1] < b[1] &&
      b[1] < p[1] &&
      close(angle(b, a, b, c), abc) &&
      close(angle(c, a, c, b), acb) &&
      close(angle(a, b, a, D), 0) &&
      close(angle(a, c, a, E), 0) &&
      close(angle(a, b, D, p), 90) &&
      close(angle(a, c, E, p), 90) &&
      pastB !== pastC &&
      close(Math.min(gap, 180 - gap), acute) &&
      close(angle(p, a, c, b), answer) &&
      // Also require every visible stroke, endpoint, label and right-angle
      // square, including X's exact construction. No extra solution ink.
      isDeepStrictEqual(figure, scene(bearings, D, E, pastB))
    );
  } catch {
    return false;
  }
}
