import { stableStringify } from "@/lib/examStudy/identity";
import { requireCondition } from "../foundations/shared";

export type Graph = {
  labels: readonly string[];
  unit: string;
  step: number;
  top: number;
};

const horizontal = 42;
const vertical = 20;

function validHeights(graph: Graph, values: readonly number[]) {
  return (
    values.length === graph.labels.length &&
    values.every(
      (value) =>
        Number.isSafeInteger(value) &&
        value >= 0 &&
        value <= graph.top &&
        value % graph.step === 0,
    )
  );
}

export function chart(graph: Graph, heights: readonly number[]) {
  requireCondition(validHeights(graph, heights));
  const levels = graph.top / graph.step;
  const height = levels * vertical;
  const width = graph.labels.length * horizontal;
  const points: Record<
    string,
    [number, number] | { x: number; y: number; dot: true }
  > = {};
  const labels: Record<string, { text: string; dx?: number; dy?: number }> = {};
  const segments: Record<
    string,
    { points: [string, string]; dash?: string; stroke_width?: number }
  > = {};
  for (let level = 0; level <= levels; level++) {
    const key = `Y${level}`;
    const y = height - level * vertical;
    points[key] = [0, y];
    points[`Right${level}`] = [width, y];
    segments[`GuideY${level}`] = {
      points: [key, `Right${level}`],
      ...(level > 0 && { dash: "2 4", stroke_width: 0.65 }),
    };
    if (levels <= 10 || level % 2 === 0) {
      labels[key] = { text: String(level * graph.step), dx: -17 };
    }
  }
  graph.labels.forEach((label, i) => {
    const x = (i + 0.5) * horizontal;
    points[`Day${i}`] = [x, height];
    points[`Top${i}`] = [x, 0];
    points[`Data${i}`] = {
      x,
      y: height - (heights[i] / graph.step) * vertical,
      dot: true,
    };
    segments[`GuideX${i}`] = {
      points: [`Day${i}`, `Top${i}`],
      dash: "2 4",
      stroke_width: 0.65,
    };
    labels[`Day${i}`] = { text: label, dy: 17 };
    if (i > 0) {
      segments[`Trace${i}`] = {
        points: [`Data${i - 1}`, `Data${i}`],
        stroke_width: 2.4,
      };
    }
  });
  segments.AxisY = { points: ["Y0", `Y${levels}`] };
  points.Unit = [0, -17];
  labels.Unit = { text: graph.unit === "L" ? "리터" : graph.unit, dx: -8 };
  return {
    version: 2,
    points,
    labels,
    segments,
    style: { padding: 22, font_size: 13 },
  };
}

export function readChart(graph: Graph, figure?: Record<string, unknown>) {
  const points = figure?.points as
    ReturnType<typeof chart>["points"] | undefined;
  requireCondition(figure?.version === 2 && Boolean(points));
  const heights = graph.labels.map((_, i) => {
    const point = points?.[`Data${i}`];
    requireCondition(
      point !== undefined && !Array.isArray(point) && point.dot === true,
    );
    return graph.top - (point.y * graph.step) / vertical;
  });
  requireCondition(
    validHeights(graph, heights) &&
      stableStringify(chart(graph, heights)) === stableStringify(figure),
  );
  return heights;
}
