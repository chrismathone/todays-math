import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /어떤 자연수 \$N\$은 \$(\d+)\$의 배수이다\. \$(\d+)\$ 이상 \$N\$ 이하인 자연수 중 두 수 \$(\d+)\$, \$(\d+)\$의 공배수가 정확히 \$(\d+)\$개이다\. 가능한 \$N\$을 모두 구하고 더 없는 이유를 설명하시오\./u;
const mathList = (values: number[]) => `$${values.join(",\\ ")}$`;

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [divisor, start, a, b, count] = read(content, figure, prompt).map(
    Number,
  );
  if (!divisor || !start || !a || !b || !count)
    throw new Error("자연수 조건을 확인해야 합니다.");
  const hits: number[] = [];
  const ends: number[] = [];
  for (let n = start; hits.length <= count; n++) {
    if (n % a === 0 && n % b === 0) hits.push(n);
    if (hits.length === count && n % divisor === 0) ends.push(n);
  }
  return { hits, ends };
}

function make(
  a: number,
  b: number,
  period: number,
  atBoundary: boolean,
): ReasoningCase {
  const start = period + (atBoundary ? 0 : Math.floor(a / 2));
  const count = atBoundary ? 2 : 3;
  const first = atBoundary ? period : 2 * period;
  const last = first + (count - 1) * period;
  const next = last + period;
  const ends = Array.from({ length: period / a }, (_, i) => last + a * i);
  const interval = `$${last}\\le N<${next}$`;
  const answer = mathList(ends);
  const series = mathList(
    Array.from({ length: count }, (_, i) => first + i * period),
  );
  const spacing = `$${period}$의 배수`;
  const tested = mathList(
    Array.from({ length: period / a }, (_, i) => a * (i + 1)),
  );
  return {
    parameters: { a, b, start, count },
    branch: atBoundary ? "왼쪽 끝도 셈" : "왼쪽 끝 다음부터 셈",
    content: `어떤 자연수 $N$은 $${a}$의 배수이다. $${start}$ 이상 $N$ 이하인 자연수 중 두 수 $${a}$, $${b}$의 공배수가 정확히 $${count}$개이다. 가능한 $N$을 모두 구하고 더 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `$${a}$의 양의 배수를 ${tested} 순서로 검사하면 $${b}$로 처음 나누어떨어지는 수는 $${period}$이다. 따라서 두 수의 최소공배수는 $${period}$이다.`,
      `두 수의 공배수는 모두 ${spacing}이다. $${start}$ 이상에서 가장 작은 공배수는 $${first}$이므로 처음 $${count}$개는 ${series}이다.`,
      `마지막으로 센 공배수는 $${last}$이다. $N$은 이 공배수를 포함하도록 $${last}$ 이상이어야 한다.`,
      `그다음 공배수는 $${next}$이다. 이 값까지 포함하면 공배수가 하나 더 생기므로 $N$의 범위는 ${interval}이다.`,
      `이 범위에서 $${a}$의 배수를 작은 것부터 쓰면 ${answer}이다. 이 수들은 마지막 공배수를 포함하고 그다음 공배수를 포함하지 않으므로 모두 조건에 맞는다.`,
    ],
    methods: [
      mark(
        `두 수의 공배수가 ${spacing}임을 밝혔다. 범위에 들어오는 처음 $${count}$개의 공배수는 ${series}이다.`,
        "최소공배수 또는 범위에 들어오는 첫 공배수를 바르게 구했다.",
        "작은 쪽의 배수를 차례로 시험하여 첫 공배수부터 필요한 만큼 찾았다.",
        "왼쪽 경계보다 작은 공배수까지 셌다.",
      ),
      mark(
        `마지막과 그다음 공배수로 $N$의 범위 ${interval}를 정했다.`,
        "마지막과 그다음 공배수 중 한 경계의 포함 여부를 옳게 설명했다.",
        "공배수 개수가 변하지 않는 연속된 정수의 범위를 확인했다.",
        "바로 다음 공배수가 되는 값도 범위에 넣었다.",
      ),
      mark(
        `범위 안에서 $${a}$의 배수를 빠짐없이 찾았으며 그 목록은 ${answer}이다.`,
        "구한 범위에서 조건에 맞는 수를 일부 찾았다.",
        "마지막 공배수부터 $N$의 조건에 맞는 간격으로 늘려 확인했다.",
        "범위 안의 모든 정수를 답으로 썼다.",
      ),
    ],
  };
}

export const commonMultipleWindow: ReasoningFamily = {
  id: "reasoning-m1-phase2-common-multiple-window",
  grade: "중1",
  section: "공배수와 최소공배수",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-01-03-c1"],
  title: "공배수의 개수로 범위의 끝 찾기",
  insight:
    "주어진 개수만큼 공배수를 세는 마지막 지점과 개수가 하나 늘어나는 다음 지점으로 범위의 오른쪽 끝을 제한한다.",
  cases: (
    [
      [6, 8, 24],
      [8, 12, 24],
      [9, 12, 36],
      [12, 16, 48],
    ] as const
  ).flatMap(([a, b, period]) =>
    [true, false].map((boundary) => make(a, b, period, boundary)),
  ),
  solve(content, figure) {
    return mathList(fromPage(content, figure).ends);
  },
  methodEvidence(content, figure) {
    const { hits, ends } = fromPage(content, figure);
    const [last, next] = hits.slice(-2);
    return [
      [mathList(hits.slice(0, -1))],
      [`$${last}\\le N<${next}$`],
      [mathList(ends)],
    ];
  },
};
