import { stableStringify } from "../../identity";
import { mark, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { roman } from "./m3Cyclic/shared";
import type { ReasoningFamily } from "./types";

const section = "그래프의 이해";
const tex = String.raw;
const names = ["P", "Q", "R", "S"] as const;
type Point = [number, number];
type Readings = [Point, Point, Point, Point];
type Unit = "높이(m)" | "온도(℃)";
const [P, Q, R, S] = names.map(roman);
const xStep = 30;
const yStep = 23;

function readingFigure(readings: Readings, unit: Unit) {
  const xMax = readings[3][0];
  const yMax = Math.max(...readings.map(([, y]) => y));
  const points: Record<string, Point | { x: number; y: number; dot: true }> = {
    origin: [0, 0],
    time: [(xMax + 1) * xStep, 0],
    value: [0, -(yMax + 1) * yStep],
  };
  const labels: Record<string, { text: string; dx?: number; dy?: number }> = {
    origin: { text: "0", dx: -13, dy: 15 },
    time: { text: "시간(분)", dx: -7, dy: 33 },
    value: { text: unit, dx: 13, dy: -12 },
  };
  const segments: Record<
    string,
    {
      points: [string, string];
      arrows?: "end";
      stroke_width?: number;
      dash?: string;
    }
  > = {
    timeAxis: { points: ["origin", "time"], arrows: "end" },
    valueAxis: { points: ["origin", "value"], arrows: "end" },
  };
  for (const x of range(1, xMax)) {
    const tick = `x${x}`;
    const guide = `top${x}`;
    points[tick] = [x * xStep, 0];
    points[guide] = [x * xStep, -yMax * yStep];
    labels[tick] = { text: String(x), dy: 18 };
    segments["grid" + guide] = {
      points: [tick, guide],
      stroke_width: 0.8,
      dash: "1 4",
    };
  }
  for (const y of range(1, yMax)) {
    const tick = `y${y}`;
    const guide = `right${y}`;
    points[tick] = [0, -y * yStep];
    points[guide] = [xMax * xStep, -y * yStep];
    labels[tick] = { text: String(y), dx: -13 };
    segments["grid" + guide] = {
      points: [tick, guide],
      stroke_width: 0.8,
      dash: "1 4",
    };
  }
  readings.forEach(([x, y], i) => {
    const name = names[i]!;
    points[name] = { x: x * xStep, y: -y * yStep, dot: true };
    labels[name] = { text: name };
    if (i > 0)
      segments[`reading${i}`] = {
        points: [names[i - 1]!, name],
        stroke_width: 2.4,
      };
  });
  return {
    version: 2,
    style: { padding: 16, font_size: 16 },
    points,
    segments,
    labels,
  };
}

function graphReadings(
  figure: Record<string, unknown> | undefined,
  unit: Unit,
) {
  requireCondition(
    figure?.version === 2 &&
      figure.points !== null &&
      typeof figure.points === "object",
  );
  const marked = figure.points as Record<string, { x: number; y: number }>;
  const points = names.map((name) => {
    const entry = marked[name];
    requireCondition(entry !== undefined);
    const x = entry.x / xStep;
    const y = -entry.y / yStep;
    requireCondition(
      Number.isInteger(x) && Number.isInteger(y) && x > 0 && y > 0,
    );
    return [x, y];
  }) as Readings;
  requireCondition(points.every(([x], i) => !i || points[i - 1]![0] < x));
  requireCondition(
    stableStringify(figure) === stableStringify(readingFigure(points, unit)),
  );
  return points;
}

function flatPrompt([p, q, , s]: Readings) {
  return tex`그래프는 무대 장치가 움직이기 시작한 뒤의 시간(분)과 바닥으로부터의 높이($\mathrm{m}$)를 나타낸다. 처음 기록한 높이는 $${p[1]}\,\mathrm{m}$이다. $${q[0]}$분에 다시 기록했고 마지막 기록은 $${s[0]}$분이다. 표시된 네 점을 시간 순서대로 선분으로 이었다. 점 $${P}$에서 점 $${R}$까지와 점 $${R}$에서 점 $${S}$까지는 모두 양 끝의 높이가 같다. 두 구간 중 높이가 줄곧 일정한 구간의 시작 시각과 끝 시각을 쓰고, 다른 구간에서 높이가 같지 않은 두 시각과 그때의 높이를 들어 설명하시오.`;
}

function flatAnswer(p: Point, q: Point, r: Point, s: Point) {
  return tex`높이가 줄곧 일정한 구간은 $${r[0]}$분부터 $${s[0]}$분까지이다. 다른 구간은 $${p[0]}$분에 $${p[1]}\,\mathrm{m}$, $${q[0]}$분에 $${q[1]}\,\mathrm{m}$이므로 높이가 일정하지 않다.`;
}

const flatInterval: ReasoningFamily = {
  id: "reasoning-m1-basic-graph-equal-endpoints",
  grade: "중1",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "PQRS",
  title: "같은 끝 높이와 일정한 구간 구별하기",
  insight:
    "끝 높이가 같은 두 구간 중 중간 값이 달라지는 구간을 찾아 반례를 들고, 수평인 구간의 두 시각을 읽는다.",
  cases: range(0, 15).flatMap((i) =>
    [-1, 1].map((direction) => {
      const base = 3 + (i % 4);
      const offset = direction * (1 + (Math.floor(i / 4) % 2));
      const qTime = 2 + Math.floor(i / 8);
      const lastSpan = direction < 0 ? -offset : offset + 2;
      const points: Readings = [
        [1, base],
        [qTime, base + offset],
        [qTime + 2, base],
        [qTime + 2 + lastSpan, base],
      ];
      const [p, q, r, s] = points;
      const answer = flatAnswer(...points);
      return {
        parameters: { base, offset, qTime },
        branch:
          direction > 0
            ? "가운데 높이가 커졌다 돌아옴"
            : "가운데 높이가 작아졌다 돌아옴",
        content: flatPrompt(points),
        figureSpec: readingFigure(points, "높이(m)"),
        ...response(
          answer,
          "가로 좌표는 움직이기 시작한 뒤의 시간이고, 세로 좌표는 그때 바닥으로부터의 높이이다.",
          "높이가 내내 일정한 구간에서는 두 끝과 그 사이의 모든 점의 세로 좌표가 같다.",
          mark(
            tex`점 $${P}$는 $(${p[0]},${p[1]})$, 점 $${Q}$는 $(${q[0]},${q[1]})$이다. $${p[0]}$분의 높이 $${p[1]}\,\mathrm{m}$와 $${q[0]}$분의 높이 $${q[1]}\,\mathrm{m}$가 서로 다르다. 점 $${R}$에서 처음 높이로 돌아오므로 두 끝의 높이는 같아도 그 사이의 높이는 달라졌다.`,
            "점 하나의 시각과 높이를 바르게 읽거나, 중간의 높이가 두 끝과 다름을 설명했다.",
            tex`점 $${Q}$의 시각과 높이를 점 $${R}$의 값과 비교해도 된다.`,
            "두 끝의 높이를 비교한 것만으로 중간의 높이가 일정하다고 했다.",
          ),
          mark(
            tex`점 $${R}$의 좌표는 $(${r[0]},${r[1]})$, 점 $${S}$의 좌표는 $(${s[0]},${s[1]})$이다. 두 점을 잇는 선분은 수평이므로 $${r[0]}$분부터 $${s[0]}$분까지 높이는 $${r[1]}\,\mathrm{m}$로 일정하다.`,
            "수평인 선분을 찾거나 그 두 끝의 시각을 바르게 읽었다.",
            "두 점을 곧게 이은 선분에서 세로 좌표가 변하지 않음을 설명해도 된다.",
            "수평인 선분의 양 끝 시각을 읽을 때 세로축의 수를 사용했다.",
          ),
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const points = graphReadings(figure, "높이(m)");
    requireCondition(content === flatPrompt(points));
    const [p, q, r, s] = points;
    requireCondition(p[1] === r[1] && r[1] === s[1] && q[1] !== p[1]);
    return flatAnswer(...points);
  },
  methodEvidence(_content, figure) {
    const [p, q, r, s] = graphReadings(figure, "높이(m)");
    return [
      [`$(${p[0]},${p[1]})$`, `$(${q[0]},${q[1]})$`, "서로 다르다"],
      [`$(${r[0]},${r[1]})$`, `$(${s[0]},${s[1]})$`, "수평"],
    ];
  },
};

function spanPrompt(initial: Point, minutes: number, rising: boolean) {
  return tex`그래프는 냉장고의 전원을 켠 뒤의 시간(분)과 내부 온도(섭씨)를 나타낸다. 처음 기록한 시각은 $${initial[0]}$분이고 온도는 섭씨 $${initial[1]}$도이다. 점 $${P}$, $${Q}$, $${R}$, $${S}$는 각 시각에 기록한 온도를 나타낸다. 시간 순서에서 이웃한 기록 두 개 사이의 간격이 $${minutes}$분이고, 그 두 기록을 비교하면 온도가 ${rising ? "높아졌다" : "낮아졌다"}. 두 기록의 시각과 온도가 변한 크기를 구하고, 다른 이웃한 기록 쌍이 조건에 맞지 않는 이유를 설명하시오.`;
}

function spanAnswer(from: Point, to: Point) {
  const change = to[1] - from[1];
  return tex`두 기록의 시각은 $${from[0]}$분과 $${to[0]}$분이며 온도가 섭씨 $${Math.abs(change)}$도 ${change > 0 ? "높아졌다" : "낮아졌다"}.`;
}

function readSpan(
  content: string,
  figure: Record<string, unknown> | undefined,
) {
  const match =
    /간격이 \$(\d+)\$분이고, 그 두 기록을 비교하면 온도가 (높아졌다|낮아졌다)\./.exec(
      content,
    );
  requireCondition(match !== null);
  const [, time, direction] = match;
  const rising = direction === "높아졌다";
  const minutes = Number(time);
  const points = graphReadings(figure, "온도(℃)");
  requireCondition(
    minutes > 0 && content === spanPrompt(points[0], minutes, rising),
  );
  const candidatePairs = points.slice(1).flatMap((to, index) => {
    const from = points[index]!;
    return from[0] + minutes === to[0] &&
      (rising ? from[1] < to[1] : from[1] > to[1])
      ? [{ from, to }]
      : [];
  });
  requireCondition(candidatePairs.length === 1);
  return { points, minutes, ...candidatePairs[0]! };
}

const findSpan: ReasoningFamily = {
  id: "reasoning-m1-basic-graph-reading-gap-and-change",
  grade: "중1",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  geometryPoints: "PQRS",
  title: "시간 간격과 온도 변화로 기록 두 개 고르기",
  insight:
    "이웃한 기록의 가로 좌표 차로 후보를 좁히고, 세로 좌표가 변하는 방향으로 하나를 골라 변화량을 읽는다.",
  cases: range(0, 7).flatMap((i) =>
    [true, false].flatMap((first) =>
      [true, false].map((rising) => {
        const minutes = 2 + Math.floor(i / 4);
        const base = 4 + (i % 4);
        const firstChange = first === rising ? 1 : -1;
        const start = first ? 1 : 2;
        const [p, q, r, s]: Readings = [
          [start, base],
          [start + minutes, base + 2 * firstChange],
          [start + 2 * minutes, base - firstChange],
          [start + 1 + 3 * minutes, base - firstChange + (rising ? 1 : -1)],
        ];
        const [from, to] = first ? [p, q] : [q, r];
        const answer = spanAnswer(from, to);
        const [a, b] = first ? [P, Q] : [Q, R];
        const [c, d] = first ? [Q, R] : [P, Q];
        const [otherFrom, otherTo] = first ? [q, r] : [p, q];
        return {
          parameters: { base, minutes, first, rising },
          branch: rising ? "온도가 높아진 기록 쌍" : "온도가 낮아진 기록 쌍",
          content: spanPrompt(p, minutes, rising),
          figureSpec: readingFigure([p, q, r, s], "온도(℃)"),
          ...response(
            answer,
            "가로축에서 각 기록의 시각을 읽고, 세로축에서 그 시각에 기록한 온도를 읽는다.",
            "시간 간격은 나중 시각에서 먼저 기록한 시각을 빼서 구한다. 온도가 높아졌는지는 나중 온도가 더 큰지 확인한다.",
            mark(
              tex`이웃한 기록 사이의 간격은 각각 $${q[0]}-${p[0]}=${minutes}$분, $${r[0]}-${q[0]}=${minutes}$분, $${s[0]}-${r[0]}=${minutes + 1}$분이다. 따라서 마지막 기록 쌍을 빼고 앞의 두 기록 쌍을 비교한다.`,
              "이웃한 두 점의 가로 좌표를 빼서 간격 하나 이상을 바르게 구했다.",
              "가로축에서 두 기록 사이의 눈금을 세어도 된다.",
              "두 기록의 가로 좌표를 더하거나 세로 좌표의 차를 시간 간격으로 읽었다.",
            ),
            mark(
              tex`점 $${c}$에서 점 $${d}$까지는 온도가 섭씨 $${otherFrom[1]}$도에서 섭씨 $${otherTo[1]}$도로 ${rising ? "낮아졌" : "높아졌"}으므로 조건에 맞지 않는다. 점 $${a}$에서 점 $${b}$까지는 온도가 섭씨 $${from[1]}$도에서 섭씨 $${to[1]}$도로 변해 $${Math.max(from[1], to[1])}-${Math.min(from[1], to[1])}=${Math.abs(to[1] - from[1])}$도 ${rising ? "높아진다" : "낮아진다"}.`,
              "두 후보 중 하나의 변화 방향을 바르게 읽거나 온도가 변한 크기를 바르게 구했다.",
              "두 선분이 오른쪽으로 갈 때 향하는 방향을 비교해도 된다.",
              "시간 간격만으로 앞의 두 기록 쌍이 모두 맞는다고 했다.",
            ),
            answer,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    const { from, to } = readSpan(content, figure);
    return spanAnswer(from, to);
  },
  methodEvidence(content, figure) {
    const { points, from, to } = readSpan(content, figure);
    const gaps = points.slice(1).map(([x], i) => {
      const previous = points[i]![0];
      return `$${x}-${previous}=${x - previous}$`;
    });
    const [lower, upper] = [from[1], to[1]].sort((a, b) => a - b);
    return [gaps, [`$${upper}-${lower}=${upper! - lower!}$`]];
  },
};

export const m1BasicGraphReading = [flatInterval, findSpan];
