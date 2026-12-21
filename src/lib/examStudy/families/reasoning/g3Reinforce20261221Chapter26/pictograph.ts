import { stableStringify } from "@/lib/examStudy/identity";
import { requireCondition } from "../foundations/shared";

export type Graph = {
  title: string;
  unitName: string;
  labels: readonly string[];
};

const rowHeight = 32;
const rowY = (index: number) => 42 + rowHeight * index;
const big = 7;
const small = 4;

// Use the native vector primitives supported by written-question adoption.
// The same circle sizes in every row and in the legend carry the quantities.
export function graphSpec(graph: Graph, counts: readonly number[]) {
  requireCondition(counts.length === graph.labels.length);
  const points: Record<string, [number, number]> = {};
  const labels: Record<string, { text: string; dx: number; dy: number }> = {};
  const circles: Record<string, { center: string; radius: number }> = {};
  const segments: Record<string, [string, string]> = {};
  function label(key: string, text: string, x: number, y: number) {
    points[key] = [x, y];
    labels[key] = { text, dx: 0, dy: 0 };
  }
  function circle(key: string, x: number, y: number, radius: number) {
    const center = key + "Center";
    points[center] = [x, y];
    circles[key] = { center, radius };
  }
  function line(key: string, start: [number, number], end: [number, number]) {
    points[key + "a"] = start;
    points[key + "b"] = end;
    segments[key] = [key + "a", key + "b"];
  }

  label("title", graph.title, 155, -15);
  const top = rowY(0) - rowHeight / 2;
  const bottom = rowY(counts.length) - rowHeight / 2;
  for (let i = 0; i <= counts.length; i++) {
    const y = top + rowHeight * i;
    line(`horizontal${i}`, [8, y], [302, y]);
  }
  line("left", [8, top], [8, bottom]);
  line("column", [69, top], [69, bottom]);
  line("right", [302, top], [302, bottom]);
  for (const [row, amount] of counts.entries()) {
    const y = rowY(row);
    label(`row${row}`, graph.labels[row], 39, y);
    const tens = Math.floor(amount / 10);
    for (let i = 0; i < tens + (amount % 10); i++)
      circle(`item${row}_${i}`, 86 + i * 19, y, i < tens ? big : small);
  }
  const legendY = rowY(counts.length) + 2;
  circle("legendBig", 104, legendY, big);
  label("bigValue", `10${graph.unitName}`, 133, legendY);
  circle("legendSmall", 198, legendY, small);
  label("smallValue", `1${graph.unitName}`, 224, legendY);
  return {
    version: 2,
    style: { font_size: 13, segment_width: 1, circle_width: 1.4, padding: 8 },
    points,
    segments,
    circles,
    labels,
  };
}

export function readGraph(
  graph: Graph,
  figure: Record<string, unknown> | undefined,
) {
  const points = figure?.points;
  const circles = figure?.circles;
  requireCondition(points !== null && typeof points === "object");
  requireCondition(circles !== null && typeof circles === "object");
  const locations = points as Record<string, unknown>;
  const counts = graph.labels.map(() => 0);
  for (const [key, circle] of Object.entries(circles)) {
    if (key === "legendBig" || key === "legendSmall") continue;
    requireCondition(circle !== null && typeof circle === "object");
    const { center, radius } = circle;
    requireCondition(typeof center === "string");
    const point = locations[center];
    requireCondition(Array.isArray(point) && typeof point[1] === "number");
    const row = (point[1] - rowY(0)) / rowHeight;
    requireCondition(Number.isInteger(row) && row >= 0 && row < counts.length);
    requireCondition(radius === big || radius === small);
    counts[row] += radius === big ? 10 : 1;
  }
  requireCondition(counts.every((count) => count > 0 && count < 100));
  requireCondition(
    stableStringify(figure) === stableStringify(graphSpec(graph, counts)),
  );
  return counts;
}
