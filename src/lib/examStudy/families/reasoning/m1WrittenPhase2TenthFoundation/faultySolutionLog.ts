import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const labels = ["가", "나", "다", "라", "마"];
type Equation = [a: number, b: number, c: number, d: number];
const prompt =
  /어떤 수는 \$(-?\d+)\$, \$(-?\d+)\$, \$(-?\d+)\$ 중 하나이다\. 그 수가 다음 각 방정식의 해인지 검사했다\.\n((?:[가나다라마] \$\d+x\+\d+=\d+x\+\d+\$\n){5})기록에는 (.+)의 해라고 적혀 있고 나머지의 해는 아니라고 적혀 있다\. 다섯 판정 중 정확히 하나가 잘못되었다\. 검사한 수와 판정을 고쳐야 할 방정식을 구하고 그 이유를 설명하시오\./u;

const named = (positions: number[]) =>
  positions.map((i) => labels[i]).join(", ");

function answerText(x: number, wrong: number, isSolution: boolean) {
  const correct = isSolution ? "해라고" : "해가 아니라고";
  return `검사한 수는 $${x}$이고 ${labels[wrong]}의 판정을 ${correct} 고쳐야 한다.`;
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [first, second, third, equationText, reportedText] = read(
    content,
    figure,
    prompt,
  );
  const equations = [
    ...equationText.matchAll(/(\d+)x\+(\d+)=(\d+)x\+(\d+)/g),
  ].map((match) => match.slice(1).map(Number));
  const reported = reportedText.split(", ");
  const rows = [first, second, third].map((text) => {
    const x = Number(text);
    const hits = equations.flatMap(([a, b, c, d], i) =>
      a * x + b === c * x + d ? [i] : [],
    );
    const errors = labels.flatMap((label, i) =>
      reported.includes(label) !== hits.includes(i) ? [i] : [],
    );
    return { x, hits, errors };
  });
  const possible = rows.filter((row) => row.errors.length === 1);
  if (possible.length !== 1)
    throw new Error("잘못된 판정이 하나인 후보를 확인해야 합니다.");
  return { rows, winner: possible[0] };
}

function shown(x: number, hits: number[]) {
  return `$x=${x}$일 때 성립하는 방정식은 ${named(hits)}이다.`;
}

function mismatches(x: number, errors: number) {
  return `$${x}$에서는 $${errors}$개`;
}

function make(
  xs: [number, number, number],
  rotation: number,
  falsePositive: boolean,
): ReasoningCase {
  const [a, b, c] = xs;
  const pattern = [a, b, a, c, b];
  const roots = [...pattern.slice(rotation), ...pattern.slice(0, rotation)];
  const start = rotation % xs.length;
  const candidates = [...xs.slice(start), ...xs.slice(0, start)];
  const equations = roots.map((x, i): Equation => {
    const left = 2 + (i % 3);
    const right = left + 1 + (i % 2);
    const constant = 18 + 2 * i;
    return [left, constant, right, constant - (right - left) * x];
  });
  const pass = (x: number) => roots.flatMap((r, i) => (r === x ? [i] : []));
  const winning = falsePositive ? a : b;
  const wrong = pass(falsePositive ? c : b)[0];
  const report = falsePositive
    ? [...pass(a), wrong].sort((x, y) => x - y)
    : pass(b).filter((i) => i !== wrong);
  const errors = (x: number) =>
    labels.filter((_, i) => pass(x).includes(i) !== report.includes(i)).length;
  const truthSummary = candidates.map((x) => shown(x, pass(x))).join(" ");
  const errorSummary = candidates
    .map((x) => mismatches(x, errors(x)))
    .join(", ");
  const answer = answerText(winning, wrong, !falsePositive);
  return {
    parameters: { xs, rotation, falsePositive },
    branch: falsePositive
      ? "해가 아닌데 해라고 기록함"
      : "해인데 해가 아니라고 기록함",
    content: `어떤 수는 ${candidates.map((x) => `$${x}$`).join(", ")} 중 하나이다. 그 수가 다음 각 방정식의 해인지 검사했다.\n${equations.map(([p, q, r, s], i) => `${labels[i]} $${p}x+${q}=${r}x+${s}$`).join("\n")}\n기록에는 ${named(report)}의 해라고 적혀 있고 나머지의 해는 아니라고 적혀 있다. 다섯 판정 중 정확히 하나가 잘못되었다. 검사한 수와 판정을 고쳐야 할 방정식을 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "각 후보를 대입해 좌변과 우변의 값이 같은 방정식만 그 후보를 해로 갖는다.",
      ...candidates.map((x) => {
        const pairs = equations
          .map(
            ([p, q, r, s], i) =>
              `${labels[i]} $(${p * x + q},\\ ${r * x + s})$`,
          )
          .join(", ");
        return `$x=${x}$를 넣어 각 방정식의 좌변과 우변을 순서쌍으로 쓰면 ${pairs}이다. ${shown(x, pass(x))}`;
      }),
      `실제 해인지 여부와 기록을 방정식마다 비교하면 ${errorSummary}의 판정이 서로 다르다.`,
      `다른 판정이 정확히 하나인 후보는 $${winning}$뿐이다. 이 후보에서 서로 다른 판정은 ${labels[wrong]}에 있다. ${answer}`,
    ],
    methods: [
      mark(
        `양변에 후보를 대입하여 실제 해 여부를 구했다. ${truthSummary}`,
        "한 후보에 대해 다섯 방정식의 해인지 모두 정확히 판단했다.",
        "각 방정식의 좌변과 우변의 차를 계산하여 차가 영인 후보를 표시했다.",
        "한쪽의 값만 계산해 해인지 판단했다.",
      ),
      mark(
        `기록과 실제 판정이 다른 방정식을 후보마다 세어 ${errorSummary}임을 보이고 ${answer}`,
        "기록과 실제 판정이 다른 자리를 한 후보에 대해 옳게 찾았다.",
        "기록과 다른 방정식 이름을 후보마다 열거하고 이름이 하나뿐인 후보를 골랐다.",
        "해가 맞게 기록된 방정식의 개수가 하나인 후보를 골랐다.",
      ),
    ],
  };
}

export const faultySolutionLog: ReasoningFamily = {
  id: "reasoning-m1-phase2-faulty-solution-log",
  grade: "중1",
  section: "방정식과 그 해",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-01-c3"],
  title: "방정식 해 판정 기록에서 틀린 자리 찾기",
  insight:
    "한 후보를 여러 방정식에 넣어 해 여부의 목록을 만들고, 두 방향의 잘못된 분류를 모두 세어 기록에서 한 자리만 다른 후보를 찾는다.",
  cases: [
    make([-3, 0, 2], 0, true),
    make([-4, -1, 1], 1, false),
    make([0, 2, 4], 2, true),
    make([-2, 1, 5], 3, false),
    make([-5, -2, 3], 4, true),
    make([-1, 2, 5], 0, false),
    make([1, 3, 6], 1, true),
    make([-3, 1, 4], 2, false),
  ],
  solve(content, figure) {
    const { winner } = fromPage(content, figure);
    return answerText(
      winner.x,
      winner.errors[0],
      winner.hits.includes(winner.errors[0]),
    );
  },
  methodEvidence(content, figure) {
    const { rows, winner } = fromPage(content, figure);
    return [
      rows.map(({ x, hits }) => shown(x, hits)),
      [
        ...rows.map(({ x, errors }) => mismatches(x, errors.length)),
        answerText(
          winner.x,
          winner.errors[0],
          winner.hits.includes(winner.errors[0]),
        ),
      ],
    ];
  },
};
