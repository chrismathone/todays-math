import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Point = readonly [number, number];
const tex = String.raw;
const timeScale = 52;
const heightScale = 22;
const heights = tex`\d+,\d+,\d+,\d+,\d+`;
const prompt = new RegExp(
  tex`^그래프는 물의 높이를 \$1\$분마다 기록한 것이며, 이웃한 기록을 선분으로 이었다\. \$2\$분의 기록과 이에 닿는 두 선분이 지워졌다\. \$2\$분의 높이 후보는 \$(${heights})\$센티미터이다\. 원래 그래프에서 오른쪽 위로 향하는 선분이 모두 \$(\d+)\$개라면, \$2\$분의 높이로 가능한 값을 모두 구하고 나머지 후보를 제외한 이유를 설명하시오\.$`,
);

function figureFor(values: readonly [number, number, number, number]) {
  const points: Record<string, Point | { x: number; y: number; dot: true }> = {
    origin: [0, 0],
    time: [5 * timeScale, 0],
    height: [0, -9 * heightScale],
  };
  const labels: Record<string, { text: string; dx?: number; dy?: number }> = {
    origin: { text: "0", dx: -13, dy: 15 },
    time: { text: "시간(분)", dx: -8, dy: 25 },
    height: { text: "높이(cm)", dx: 10, dy: -10 },
  };
  const segments: Record<
    string,
    {
      points: [string, string];
      arrows?: "end";
      dash?: string;
      stroke_width?: number;
    }
  > = {
    timeAxis: { points: ["origin", "time"], arrows: "end" },
    heightAxis: { points: ["origin", "height"], arrows: "end" },
    before: { points: ["t0", "t1"], stroke_width: 2.6 },
    after: { points: ["t3", "t4"], stroke_width: 2.6 },
  };
  for (let t = 1; t <= 4; t++) {
    const tick = `tick${t}`;
    const guide = `guide${t}`;
    points[tick] = [t * timeScale, 0];
    points[guide] = [t * timeScale, -8 * heightScale];
    labels[tick] = { text: String(t), dy: 16 };
    segments[`timeGuide${t}`] = { points: [tick, guide], dash: "1 4" };
  }
  for (let h = 1; h <= 8; h++) {
    const tick = `height${h}`;
    const guide = `right${h}`;
    points[tick] = [0, -h * heightScale];
    points[guide] = [4 * timeScale, -h * heightScale];
    labels[tick] = { text: String(h), dx: -13 };
    segments[`heightGuide${h}`] = { points: [tick, guide], dash: "1 4" };
  }
  [0, 1, 3, 4].forEach((t, i) => {
    points[`t${t}`] = {
      x: t * timeScale,
      y: -values[i] * heightScale,
      dot: true,
    };
  });
  return {
    version: 2,
    points,
    labels,
    segments,
    style: { padding: 18, font_size: 14 },
  };
}

function verifyReadings(content: string, figure?: Record<string, unknown>) {
  const [given, expected] = read(content, undefined, prompt);
  const drawing = figure as ReturnType<typeof figureFor> | undefined;
  if (
    drawing?.version !== 2 ||
    !drawing.points ||
    !drawing.labels ||
    !drawing.segments
  )
    throw new Error("시간별로 보이는 기록을 확인해야 합니다.");
  const observed = [0, 1, 3, 4].map((t) => {
    const dot = drawing.points[`t${t}`];
    if (!dot || !("dot" in dot) || !dot.dot || dot.x !== t * timeScale)
      throw new Error("기록 시각을 확인해야 합니다.");
    const height = -dot.y / heightScale;
    if (
      !Number.isInteger(height) ||
      drawing.labels[`height${height}`]?.text !== String(height)
    )
      throw new Error("높이 눈금을 확인해야 합니다.");
    return height;
  });
  const [start, left, right, end] = observed;
  const visible = Number(start < left) + Number(right < end);
  const options = given.split(",").map(Number);
  // Restore the whole sequence for each candidate and recalculate every rise.
  const answers = options.filter((height) => {
    const full = [start, left, height, right, end];
    const rises = full.slice(1).filter((next, i) => full[i] < next);
    return rises.length === Number(expected);
  });
  return { left, right, visible, needed: Number(expected) - visible, answers };
}

const conclusion = (answers: readonly number[]) =>
  `가능한 높이는 모두 $${answers.join(",")}$센티미터이다.`;

function make(
  [start, left, right, end]: readonly [number, number, number, number],
  needed: number,
): ReasoningCase {
  const low = Math.min(left, right);
  const high = Math.max(left, right);
  const ascending = left < right;
  const equal = left === right;
  const choices = equal
    ? [low - 2, low - 1, low, low + 1, low + 2]
    : [low - 1, low, low + 1, high, high + 1];
  const visible = Number(start < left) + Number(right < end);
  const expected = visible + needed;
  const inside = ascending ? 2 : 0;
  const isInside = (n: number) =>
    ascending ? low < n && n < high : low <= n && n <= high;
  const answers = choices.filter((n) => (isInside(n) ? inside : 1) === needed);
  const keep = conclusion(answers);
  const outsideCount = tex`그래프에서 $0$분과 $1$분의 높이는 각각 $${start}$, $${left}$센티미터이고, $3$분과 $4$분의 높이는 각각 $${right}$, $${end}$센티미터이다. 보이는 두 선분에서 오른쪽 위로 향하는 것은 $${visible}$개이므로 지워진 두 선분 중 오른쪽 위로 향하는 것은 $${expected}-${visible}=${needed}$개여야 한다.`;
  const rule = ascending
    ? tex`$${low}<h<${high}$이면 두 선분 모두 올라간다. 양 끝의 높이 중 하나와 같으면 한 선분이 수평이고, 두 높이의 범위를 벗어나면 한 선분이 내려간다. 따라서 두 높이 사이에 엄격히 들어갈 때는 $2$개, 그 밖에는 $1$개가 올라간다.`
    : equal
      ? `$h=${low}$이면 두 선분 모두 수평이다. $h$가 그 값과 다르면 한 선분은 올라가고 다른 선분은 내려간다.`
      : tex`$${low}\le h\le${high}$이면 두 선분 모두 내려가거나, 한 선분이 수평이고 다른 선분이 내려간다. 이 범위 밖에서는 한 선분만 올라간다.`;
  const chosen = `조건에 맞는 후보 $${answers.join(",")}$는 지워진 자리에서 오른쪽 위로 향하는 선분을 $${needed}$개 만든다. 나머지 후보는 $${needed === 1 ? inside : 1}$개를 만들므로 제외한다.`;
  return {
    parameters: { start, left, right, end, needed },
    branch: `${ascending ? "오름" : equal ? "같은 양 끝" : "내림"}에서 ${needed}개`,
    content: `그래프는 물의 높이를 $1$분마다 기록한 것이며, 이웃한 기록을 선분으로 이었다. $2$분의 기록과 이에 닿는 두 선분이 지워졌다. $2$분의 높이 후보는 $${choices.join(",")}$센티미터이다. 원래 그래프에서 오른쪽 위로 향하는 선분이 모두 $${expected}$개라면, $2$분의 높이로 가능한 값을 모두 구하고 나머지 후보를 제외한 이유를 설명하시오.`,
    figureSpec: figureFor([start, left, right, end]),
    answer: keep,
    steps: [
      "시간은 오른쪽으로 흐르고 높이가 커질 때만 선분이 오른쪽 위로 향한다.",
      outsideCount,
      `$2$분의 높이를 $h$센티미터라 놓으면 $1$분부터는 $h>${left}$일 때, $3$분까지는 $h<${right}$일 때 올라간다.`,
      rule,
      chosen,
      keep,
    ],
    methods: [
      mark(
        outsideCount,
        "보이는 두 선분 중 오른쪽 위로 향하는 선분의 수를 바르게 셌다.",
        "보이는 두 구간 각각의 세로 좌표를 시간 순서로 비교해 오른쪽 위로 향하는 선분을 셌다.",
        "보이는 선분의 수를 방향과 관계없이 전체에서 뺐다.",
      ),
      mark(
        `${rule} ${chosen}`,
        "후보 하나에 대해 지워진 두 선분 중 오른쪽 위로 향하는 선분의 수를 근거와 함께 바르게 구했다.",
        "다섯 후보를 하나씩 넣어 두 선분의 방향을 표로 나타내고 맞는 후보를 골랐다.",
        "끝 높이와 같은 후보에서 수평인 선분도 오른쪽 위로 향한다고 보았다.",
      ),
    ],
  };
}

export const missingGraphRise: ReasoningFamily = {
  id: "reasoning-m1-phase2-missing-graph-rise",
  grade: "중1",
  section: "그래프의 이해",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c7", "m1-02-02-c5"],
  title: "지워진 높이를 되살려 올라가는 선분의 수 맞추기",
  insight:
    "보이는 선분의 증가 횟수를 빼서 지워진 두 구간의 조건을 얻는다. 빠진 높이와 양옆 높이의 순서가 달라지면 두 구간의 증가 여부가 달라진다.",
  cases: [3, 4, 5].flatMap((middle) =>
    [-1, 1].flatMap((direction) => [
      make([middle + direction, middle - 1, middle + 1, middle - direction], 1),
      make([middle + direction, middle - 1, middle + 1, middle - direction], 2),
      make([middle + direction, middle + 1, middle - 1, middle - direction], 0),
      make([middle + direction, middle + 1, middle - 1, middle - direction], 1),
      make([middle + direction, middle, middle, middle - direction], 0),
      make([middle + direction, middle, middle, middle - direction], 1),
    ]),
  ),
  solve(content, figure) {
    return conclusion(verifyReadings(content, figure).answers);
  },
  methodEvidence(content, figure) {
    const { visible, needed, answers } = verifyReadings(content, figure);
    return [[`-${visible}=${needed}$`], [`$${answers.join(",")}$`]];
  },
};
