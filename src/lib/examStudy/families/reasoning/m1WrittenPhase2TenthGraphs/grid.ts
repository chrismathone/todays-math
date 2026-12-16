export type Point = readonly [number, number];
type Dot = { x: number; y: number; dot: true };
type Label = { text: string; dx?: number; dy?: number };
type Segment = {
  points: [string, string];
  arrows?: "end";
  dash?: string;
  stroke_width?: number;
};

export function grid(
  [left, right]: Point,
  [bottom, top]: Point,
  dots: Record<string, Point>,
  axes: readonly [string, string] = ["x", "y"],
  trace: readonly string[] = [],
) {
  const width = axes[0] === "x" ? 38 : 43;
  const height = axes[0] === "x" ? 34 : 24;
  const points: Record<string, Point | Dot> = {};
  const labels: Record<string, Label> = {};
  const segments: Record<string, Segment> = {};
  for (let x = left; x <= right; x++) {
    const key = `xTick${x}`;
    points[key] = [x * width, 0];
    labels[key] = { text: String(x), dy: -bottom * height + 16 };
    points[`xBottom${x}`] = [x * width, -bottom * height];
    points[`xTop${x}`] = [x * width, -top * height];
    if (x !== 0)
      segments[`xGuide${x}`] = {
        points: [`xBottom${x}`, `xTop${x}`],
        dash: "1 4",
      };
  }
  for (let y = bottom; y <= top; y++) {
    const key = `yTick${y}`;
    points[key] = [0, -y * height];
    labels[key] = { text: String(y), dx: left * width - 13 };
    points[`yLeft${y}`] = [left * width, -y * height];
    points[`yRight${y}`] = [right * width, -y * height];
    if (y === 0 && left === 0) delete labels[key];
    if (y !== 0)
      segments[`yGuide${y}`] = {
        points: [`yLeft${y}`, `yRight${y}`],
        dash: "1 4",
      };
  }
  points.xEnd = [(right + 0.7) * width, 0];
  points.yEnd = [0, -(top + 0.7) * height];
  labels.xEnd = { text: axes[0], dx: 5, dy: 17 };
  labels.yEnd = { text: axes[1], dx: 2, dy: -9 };
  segments.xAxis = { points: [`xTick${left}`, "xEnd"], arrows: "end" };
  segments.yAxis = { points: [`yTick${bottom}`, "yEnd"], arrows: "end" };
  for (const [name, [x, y]] of Object.entries(dots)) {
    points[name] = { x: x * width, y: -y * height, dot: true };
    if (!trace.length) labels[name] = { text: name, dx: 12, dy: -12 };
  }
  trace.slice(1).forEach((next, i) => {
    segments[`record${i}`] = { points: [trace[i], next], stroke_width: 2.8 };
  });
  return {
    version: 2,
    points,
    labels,
    segments,
    style: { padding: 20, font_size: 13 },
  };
}

/** Project a visible dot onto the labelled axes. Zero is their intersection. */
export function plotted(
  figure: Record<string, unknown> | undefined,
  name: string,
  labelled: boolean,
): Point {
  const spec = figure as ReturnType<typeof grid> | undefined;
  const dot = spec?.points?.[name];
  if (
    spec?.version !== 2 ||
    !dot ||
    !("dot" in dot) ||
    !dot.dot ||
    (labelled && spec.labels[name]?.text !== name)
  )
    throw Error("그래프에 표시된 점을 확인해야 합니다.");
  return ["x", "y"].map((axis) => {
    const dimension = axis === "x" ? 0 : 1;
    const coordinate = dot[axis as "x" | "y"];
    if (coordinate === 0) return 0;
    const tick = Object.keys(spec.labels).find((key) => {
      const position = spec.points[key];
      return (
        key.startsWith(`${axis}Tick`) &&
        Array.isArray(position) &&
        position[dimension] === coordinate
      );
    });
    const number = tick && spec.labels[tick].text;
    if (!number || !/^-?\d+$/.test(number))
      throw Error("축 눈금을 확인해야 합니다.");
    return Number(number);
  }) as [number, number];
}

export const nameOf = (name: string) => `$\\mathrm{${name}}$`;
export const pointOf = ([x, y]: Point) => `$(${x},${y})$`;
