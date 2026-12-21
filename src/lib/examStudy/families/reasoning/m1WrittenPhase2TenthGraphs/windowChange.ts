import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { grid, plotted, type Point } from "./grid";

const opening = "그래프는 관찰을 시작한 뒤 통에 든 물의 양을 나타낸다.";
const ending =
  "시작 시각은 정수인 분으로 고르고, 끝 시각도 그래프에 나타난 범위에 있어야 한다. 끝 시각의 물의 양에서 시작 시각의 물의 양을 뺀 값이 가장 큰 구간을 모두 쓰고, 그때의 차도 구하시오. 구간을 고른 까닭을 설명하시오.";
const pattern = new RegExp(
  `^${opening} 길이가 \\$(\\d+)\\$분인 구간을 찾는다\\. ${ending}$`,
);
const balancedEnding =
  "시작 시각은 정수인 분으로 고르고, 끝 시각도 그래프에 나타난 범위에 있어야 한다. 두 끝의 물의 양이 같은 구간을 모두 쓰고, 중간에 물의 양이 바뀌어도 조건을 만족할 수 있는 까닭을 설명하시오.";
const balancedPattern = new RegExp(
  `^${opening} 길이가 \\$(\\d+)\\$분인 구간을 찾는다\\. ${balancedEnding}$`,
);
const tex = String.raw;
const values = (list: number[]) => `$${list.join(",")}$`;
const conclusion = (best: number, starts: number[], width: number) =>
  `가장 큰 차는 $${best}$리터이다. 이에 해당하는 구간은 ${starts.map((start) => `$${start}$분부터 $${start + width}$분까지`).join(", ")}이다.`;
const balancedAnswer = (starts: number[], width: number) =>
  `물의 양이 다시 같은 구간은 ${starts.map((start) => `$${start}$분부터 $${start + width}$분까지`).join(", ")}이다.`;

function make(levels: number[], width: number): ReasoningCase {
  const dots = Object.fromEntries(
    levels.map((level, i) => [`t${i}`, [i, level] as Point]),
  );
  const lastStart = levels.length - 1 - width;
  const changes = levels.slice(width).map((level, i) => level - levels[i]);
  const best = Math.max(...changes);
  const starts = changes.flatMap((change, i) => (change === best ? [i] : []));
  const bounds = `그래프는 $0$분부터 $${levels.length - 1}$분까지이다. 시작 시각에 $${width}$분을 더한 값이 마지막 시각을 넘으면 안 되므로 시작 시각은 $0$분부터 $${lastStart}$분까지의 정수이다.`;
  const readings = `그래프에서 $0$분부터 $${levels.length - 1}$분까지 물의 양을 차례로 읽으면 ${values(levels)}리터이다.`;
  const comparisons = `끝 시각의 물의 양에서 시작 시각의 물의 양을 빼면 다음과 같다. ${changes.map((change, i) => `$${i}$분에 시작한 구간은 $${levels[i + width]}-${levels[i]}=${change}$리터이다.`).join(" ")}`;
  const answer = conclusion(best, starts, width);
  return {
    parameters: { levels: levels.join(","), width },
    branch: starts.length === 1 ? "한 구간" : "여러 구간",
    content: `${opening} 길이가 $${width}$분인 구간을 찾는다. ${ending}`,
    figureSpec: grid(
      [0, 6],
      [0, 9],
      dots,
      ["시간(분)", "물의 양(L)"],
      Object.keys(dots),
    ),
    answer,
    steps: [
      bounds,
      readings,
      comparisons,
      `차가 음수일 때는 물의 양이 줄었다는 뜻이고, 차가 양수일 때는 물의 양이 늘었다는 뜻이다. 비교한 값에는 가능한 시작 시각이 모두 들어 있다.`,
      answer,
    ],
    methods: [
      mark(
        `${bounds} ${readings}`,
        "가능한 시작 시각의 범위를 구하거나 해당 구간의 두 끝 시각에서 물의 양을 바르게 읽었다.",
        "그래프에서 정수 눈금으로 시작하고 끝나는 주어진 길이의 구간을 끝까지 표시했다.",
        "마지막 눈금을 넘기는 구간까지 후보에 포함했다.",
      ),
      mark(
        `${comparisons} ${answer}`,
        "한 구간에서 끝 값과 시작 값의 부호 있는 차를 그 순서대로 바르게 계산했다.",
        "각 구간에 들어가는 일 분마다의 변화를 부호와 함께 더하고 최댓값을 비교했다.",
        "구간 안에서 높거나 가파른 곳을 찾는 것으로 두 끝 값의 차를 대신했다.",
      ),
    ],
  };
}

function balancedCase(levels: number[], width: number): ReasoningCase {
  const source = make(levels, width);
  const changes = levels.slice(width).map((level, i) => level - levels[i]);
  const starts = changes.flatMap((change, i) => (change === 0 ? [i] : []));
  const answer = balancedAnswer(starts, width);
  const relation =
    "중간에 양이 늘거나 줄어도 두 끝에서 읽은 값이 같으면 된다. 따라서 모든 차 중에서 영인 값만 고른다.";
  return {
    ...source,
    parameters: { ...source.parameters, sameLevel: true },
    branch: "평평한 구간과 변화 후 같은 높이로 돌아오는 구간을 구별",
    content: `${opening} 길이가 $${width}$분인 구간을 찾는다. ${balancedEnding}`,
    answer,
    steps: [
      source.steps[0],
      source.steps[1],
      source.steps[2],
      relation,
      answer,
    ],
    methods: [
      source.methods[0],
      mark(
        `${source.steps[2]} ${relation} ${answer}`,
        "한 구간에서 두 끝의 물의 양을 비교해 같은지 바르게 확인했다.",
        "길이가 같은 가능한 구간을 시간순으로 표시한 뒤 양 끝의 그래프 높이만 비교했다.",
        "중간에 물의 양이 달라진 구간은 양 끝의 높이가 같아도 제외했다.",
      ),
    ],
  };
}

function measure(prompt: string, figure: Record<string, unknown> | undefined) {
  const balanced = balancedPattern.test(prompt);
  const [width] = read(
    prompt,
    undefined,
    balanced ? balancedPattern : pattern,
  ).map(Number);
  const drawing = figure as ReturnType<typeof grid> | undefined;
  if (
    !drawing?.segments ||
    drawing.labels.xEnd?.text !== "시간(분)" ||
    drawing.labels.yEnd?.text !== "물의 양(L)"
  )
    throw Error("그래프의 두 축을 확인해야 합니다.");
  const edges = Object.entries(drawing.segments).filter(([key]) =>
    key.startsWith("record"),
  );
  const records = [...new Set(edges.flatMap(([, edge]) => edge.points))]
    .map((name) => ({ name, point: plotted(figure, name, false) }))
    .sort((a, b) => a.point[0] - b.point[0]);
  if (
    !records.length ||
    edges.length !== records.length - 1 ||
    width < 1 ||
    width >= records.length ||
    records.some(
      (r, i) =>
        r.point[0] !== i ||
        (i > 0 &&
          !edges.some(
            ([, edge]) =>
              edge.points.includes(r.name) &&
              edge.points.includes(records[i - 1].name),
          )),
    )
  )
    throw Error("정수 시각 사이의 기록 선분을 확인해야 합니다.");
  const levels = records.map((r) => r.point[1]);
  const steps = levels.slice(1).map((n, i) => n - levels[i]);
  const changes = levels
    .slice(width)
    .map((_, i) =>
      steps.slice(i, i + width).reduce((sum, delta) => sum + delta, 0),
    );
  const best = Math.max(...changes);
  return {
    levels,
    width,
    changes,
    best,
    balanced,
    starts: changes.flatMap((change, i) => (change === best ? [i] : [])),
  };
}

export const windowChange: ReasoningFamily = {
  id: "reasoning-m1-phase2-window-change",
  grade: "중1",
  section: "그래프의 이해",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c7", "m1-02-02-c5"],
  title: "같은 길이로 잰 구간의 최대 순증가량",
  insight:
    "같은 시간 동안 변한 양은 구간 속에서 가장 높았던 값이 아니라 두 끝에서 읽은 값의 차로 정한다. 최대가 되는 구간이 여러 개일 수 있다.",
  cases: [
    ...[
      [2, 4, 3, 6, 4, 7, 5],
      [3, 5, 1, 6, 5, 7, 4],
      [2, 6, 4, 3, 5, 4, 7],
      [4, 2, 5, 5, 3, 7, 6],
      [3, 5, 4, 7, 6, 8, 3],
      [4, 2, 5, 3, 6, 4, 7],
    ].flatMap((levels) => [2, 3].map((width) => make(levels, width))),
    balancedCase([3, 6, 3, 7, 6, 5, 7], 2),
    balancedCase([4, 2, 7, 4, 5, 7, 6], 3),
  ],
  solve(prompt, figure) {
    const { best, starts, width, changes, balanced } = measure(prompt, figure);
    if (balanced)
      return balancedAnswer(
        changes.flatMap((change, i) => (change === 0 ? [i] : [])),
        width,
      );
    return conclusion(best, starts, width);
  },
  methodEvidence(prompt, figure) {
    const { levels, width, changes } = measure(prompt, figure);
    return [
      [values(levels)],
      changes.map(
        (change, i) => tex`$${levels[i + width]}-${levels[i]}=${change}$`,
      ),
    ];
  },
};
