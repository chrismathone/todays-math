import { z } from "zod";
import { list, mark, valuesSection } from "../m2Functions/common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const cell = z.string().regex(/^(?:0|-?[1-9]\d?)$/);
const pairTable = z.strictObject({
  version: z.literal("elem-1"),
  kind: z.literal("table"),
  headers: z.tuple([z.literal("입력값"), z.literal("출력값")]),
  rows: z.array(z.tuple([cell, cell])).length(8),
});
const ruleTable = z.strictObject({
  version: z.literal("elem-1"),
  kind: z.literal("table"),
  headers: z.tuple([
    z.literal("입력값"),
    z.literal("첫째 함숫값"),
    z.literal("둘째 함숫값"),
  ]),
  rows: z.array(z.tuple([cell, cell, cell])).length(5),
});

const repairPrompt =
  "표의 각 줄은 같은 함수에 대한 입력값과 출력값의 기록이다. 입력값은 모두 맞고 출력값만 바꿀 수 있다. 표에 나온 입력값에서 각각 함숫값이 하나로 정해지도록 출력값을 고친다. 고쳐야 하는 칸의 최소 개수와, 그만큼만 고쳤을 때 입력값별로 가능한 함숫값을 모두 구하고 그 이유를 설명하시오.";

type Choices = readonly (readonly [number, number[]])[];

function repairAnswer(count: number, choices: Choices) {
  return `최소 $${count}$칸이며, 가능한 함숫값은 ${choices
    .map(([x, ys]) => `$x=${x}$에서 ${list(ys)}`)
    .join(", ")}이다.`;
}

function repairCase(
  start: number,
  first: number,
  tied: boolean,
): ReasoningCase {
  const middle = start + 2;
  const end = start + 4;
  const next = first + 2;
  const last = first - 1;
  const rows = [
    [middle, last],
    [start, first],
    [end, first],
    [start, next],
    [middle, next],
    [end, first],
    [start, first],
    [middle, tied ? first : next],
  ];
  const middleValues = tied ? [last, first, next] : [next];
  const count = tied ? 3 : 2;
  const firstGroup = `$x=${start}$에서 $${first}$은 두 번, $${next}$은 한 번 나온다.`;
  const middleGroup = tied
    ? `$x=${middle}$에서 ${list(middleValues)}은 각각 한 번씩 나온다.`
    : `$x=${middle}$에서 $${next}$은 두 번, $${last}$은 한 번 나온다.`;
  const endGroup = `$x=${end}$에서 $${first}$은 두 번 나온다.`;
  const counts = `입력값별로 적어도 $${tied ? "1,2,0" : "1,1,0"}$칸을 고쳐야 한다.`;
  const answer = repairAnswer(count, [
    [start, [first]],
    [middle, middleValues],
    [end, [first]],
  ]);
  return {
    parameters: { rows },
    branch: tied ? "가장 자주 나온 값이 여럿" : "가장 자주 나온 값이 하나씩",
    content: repairPrompt,
    figureSpec: {
      version: "elem-1",
      kind: "table",
      headers: ["입력값", "출력값"],
      rows: rows.map((row) => row.map(String)),
    },
    answer,
    steps: [
      "함수에서는 같은 입력값을 가진 줄의 출력값이 모두 같아야 한다. 서로 다른 입력값의 함숫값은 같아도 되므로 입력값별로 따로 살핀다.",
      `${firstGroup} ${middleGroup} ${endGroup}`,
      "한 입력값의 함숫값을 정하면 그 값과 다른 칸을 모두 고쳐야 한다. 가장 많이 나온 값으로 정할 때 그대로 둘 수 있는 칸이 가장 많다.",
      `${counts} 각 묶음에서 가장 많이 나온 값으로 맞추면 이 개수만큼만 고칠 수 있다. 표에 없던 값으로 맞추려면 그 묶음을 모두 고쳐야 한다.`,
      `각 묶음에서 최소 개수만 고쳐야 전체 개수도 최소가 된다. 따라서 ${answer}`,
    ],
    methods: [
      mark(
        `${firstGroup} ${middleGroup} ${endGroup}`,
        "한 입력값을 골라 그 입력값을 가진 줄의 출력값을 모두 읽었다.",
        "출력값별로 줄 수를 세되 같은 입력값의 줄끼리만 모았다.",
        "서로 다른 입력값에서 출력값이 같다는 이유로 고쳐야 한다고 판단했다.",
      ),
      mark(
        `${counts} 최다 기록을 보존해 이 최소를 달성한다.`,
        "한 입력값에서 남길 수 있는 칸이 가장 많은 함숫값을 찾았다.",
        "각 묶음에서 가능한 출력값을 하나씩 골라 바꿀 칸을 세고 최소의 합을 구했다.",
        "동률인 함숫값 중 하나를 꼭 선택해야만 최소가 된다고 판단했다.",
      ),
    ],
  };
}

function repair(content: string, figure: Record<string, unknown> | undefined) {
  if (content !== repairPrompt) throw Error("기록을 고치는 조건이 다릅니다.");
  const rows = pairTable.parse(figure).rows.map((row) => row.map(Number));
  const groups = [...Map.groupBy(rows, ([x]) => x)].sort(([x], [y]) => x - y);
  const counts = groups.map(([, group]) =>
    [...new Set(group.map(([, y]) => y))]
      .sort((a, b) => a - b)
      .map((value) => ({
        value,
        changes: group.filter(([, y]) => y !== value).length,
      })),
  );
  const minimums = counts.map((group) =>
    Math.min(...group.map(({ changes }) => changes)),
  );
  const choices: Choices = groups.map(([x], i) => [
    x,
    counts[i]
      .filter(({ changes }) => changes === minimums[i])
      .map(({ value }) => value),
  ]);
  return { choices, minimums };
}

export const repairFunctionRecords: ReasoningFamily = {
  id: "reasoning-m2-phase2-minimum-function-record-repair",
  grade: "중2",
  section: valuesSection,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c6"],
  title: "함수가 되도록 기록을 가장 적게 고치기",
  insight:
    "충돌하는 입력값끼리 묶고 가장 자주 나온 값을 보존하여 전체 수정 횟수의 최솟값과 동률인 함숫값을 찾는다.",
  cases: [0, 2, 4].flatMap((start) =>
    [1, 4].flatMap((first) =>
      [false, true].map((tied) => repairCase(start, first, tied)),
    ),
  ),
  solve(content, figure) {
    const { minimums, choices } = repair(content, figure);
    return repairAnswer(
      minimums.reduce((sum, n) => sum + n, 0),
      choices,
    );
  },
  methodEvidence(content, figure) {
    const { choices, minimums } = repair(content, figure);
    return [
      choices.map(([x]) => `$x=${x}$에서`),
      [`$${minimums.join(",")}$칸을 고쳐야 한다`],
    ];
  },
};

const replayPrompt = (goal: number) =>
  `표에서 첫째 함숫값은 함수 $f$의 값이고, 둘째 함숫값은 함수 $g$의 값이다. 표의 입력값 중 하나를 골라 함수 $f$의 함숫값을 읽고, 그 수를 함수 $g$의 입력값으로 넣는다. 마지막에 읽은 함숫값은 $${goal}$이다. 처음에 고를 수 있는 입력값과 그때 각각 $g$에 넣은 입력값을 모두 구하고 그 이유를 설명하시오.`;
const replayPattern =
  /^표에서 첫째 함숫값은 함수 \$f\$의 값이고, 둘째 함숫값은 함수 \$g\$의 값이다\. 표의 입력값 중 하나를 골라 함수 \$f\$의 함숫값을 읽고, 그 수를 함수 \$g\$의 입력값으로 넣는다\. 마지막에 읽은 함숫값은 \$(-?\d+)\$이다\. 처음에 고를 수 있는 입력값과 그때 각각 \$g\$에 넣은 입력값을 모두 구하고 그 이유를 설명하시오\.$/;

const pathList = (paths: readonly (readonly [number, number])[]) =>
  paths.map(([x, y]) => `$${x}$에서 시작하여 $g$에 $${y}$ 입력`).join(", ");

function replayCase(offset: number, layout: readonly number[]): ReasoningCase {
  const inputs = [0, 2, 3, 5, 8].map((x) => offset + x);
  const outputs = layout.map((i) => inputs[i]);
  const [, b, , d, e] = inputs;
  const goal = offset + 10;
  const wanted = layout[0] === 1 ? [b, e] : [b, d, e];
  const gOutputs = inputs.map((x) => (wanted.includes(x) ? goal : x - 1));
  const paths = outputs.flatMap((value, i) =>
    wanted.includes(value) ? [[inputs[i], value] as const] : [],
  );
  const reverse = `아래로 읽어 $g$의 함숫값이 $${goal}$인 줄을 모두 고르면 그 입력값은 ${list(wanted)}이다.`;
  const matching = wanted
    .map((value) => {
      const starts = paths.filter(([, y]) => y === value).map(([x]) => x);
      return starts.length
        ? `$f$의 함숫값이 $${value}$인 입력값은 ${list(starts)}이다.`
        : `$f$의 함숫값에 $${value}$이 없으므로 그 수는 $g$에 넣을 수 없다.`;
    })
    .join(" ");
  return {
    parameters: { inputs, outputs, gOutputs, goal },
    branch: wanted.includes(d)
      ? "도달하지 못하는 중간값 있음"
      : "중간값 모두 도달",
    content: replayPrompt(goal),
    figureSpec: {
      version: "elem-1",
      kind: "table",
      headers: ["입력값", "첫째 함숫값", "둘째 함숫값"],
      rows: inputs.map((x, i) => [x, outputs[i], gOutputs[i]].map(String)),
    },
    answer: pathList(paths),
    steps: [
      "처음 넣은 수가 무엇이든 $f$에서 나온 수를 다시 $g$에 넣는다. 따라서 마지막 결과를 만드는 $g$의 입력값부터 찾을 수 있다.",
      reverse,
      `가운데 열에서 이 수들을 함숫값으로 갖는 줄을 찾는다. ${matching}`,
      "찾은 줄은 각각 $f$를 거쳐 위에서 찾은 $g$의 입력값에 이른다. 그 밖의 줄에서는 $g$에 넣는 수가 달라 마지막 결과가 조건과 다르다.",
      `가능한 경우는 ${pathList(paths)}이다.`,
    ],
    methods: [
      mark(
        reverse,
        `$g$의 함숫값이 $${goal}$인 줄을 하나 이상 바르게 읽었다.`,
        "처음 넣는 수마다 두 열을 순서대로 찾아 마지막 값을 비교했다.",
        "$g$의 함숫값 열에서 찾은 수를 그대로 처음 입력값이라고 썼다.",
      ),
      mark(
        matching,
        "찾은 중간값 중 하나에 대해 그 값을 만드는 처음 입력값을 하나 이상 찾았다.",
        "처음부터 마지막까지 이어지는 표의 줄을 모두 대조해 맞는 두 입력값을 짝지었다.",
        "$f$에서 같은 값이 나오는 줄 중 한 줄만 남겼다.",
      ),
    ],
  };
}

function readFunctionRecords(
  content: string,
  figure: Record<string, unknown> | undefined,
) {
  const target = replayPattern.exec(content);
  if (!target) throw Error("함숫값을 읽는 순서나 목표값이 다릅니다.");
  const rows = ruleTable.parse(figure).rows.map((row) => row.map(Number));
  const g = new Map(rows.map(([x, , y]) => [x, y]));
  if (g.size !== rows.length || rows.some(([, value]) => !g.has(value)))
    throw Error("두 함수의 입력값과 함숫값 범위를 확인해야 합니다.");
  return { goal: Number(target[1]), rows, g };
}

export const reverseFunctionRecords: ReasoningFamily = {
  id: "reasoning-m2-phase2-reverse-function-records",
  grade: "중2",
  section: valuesSection,
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c6"],
  title: "두 함숫값 표에서 마지막 값부터 거꾸로 찾기",
  insight:
    "목표 함숫값에서 거꾸로 읽으면 중간 입력값이 여럿일 수 있고, 각 중간값을 만드는 처음 입력값도 여럿이거나 없을 수 있다.",
  cases: [1, 3, 5].flatMap((offset) =>
    [
      [1, 4, 1, 2, 0],
      [4, 0, 1, 2, 1],
      [1, 1, 0, 4, 2],
      [2, 1, 4, 0, 1],
    ].map((layout) => replayCase(offset, layout)),
  ),
  solve(content, figure) {
    const { goal, rows, g } = readFunctionRecords(content, figure);
    const paths = rows.flatMap(([x, value]) =>
      g.get(value) === goal ? [[x, value] as const] : [],
    );
    if (paths.length < 2)
      throw Error("가능한 첫 입력값이 둘 이상이어야 합니다.");
    return pathList(paths);
  },
  methodEvidence(content, figure) {
    const { goal, rows } = readFunctionRecords(content, figure);
    const inputs = rows.filter(([, , y]) => y === goal).map(([x]) => x);
    return [
      [`입력값은 ${list(inputs)}`],
      inputs.map((x) => {
        const starts = rows.filter(([, y]) => y === x).map(([n]) => n);
        return starts.length
          ? `입력값은 ${list(starts)}`
          : "$g$에 넣을 수 없다";
      }),
    ];
  },
};
