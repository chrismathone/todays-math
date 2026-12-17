import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const stem =
  /^정수 \$a\$가 들어 있는 방정식 \$2x\+a=(\d+)\$(?:과|와) \$3x\+a=(\d+)\$의 해가 둘 다 \$1\$ 이상 \$(\d+)\$ 이하인 자연수가 되어야 한다\. 두 해의 차는 \$(\d+)\$이며 어느 해가 더 큰지는 모른다\. 가능한 \$a\$의 값과 각각에 대응하는 두 해를 방정식이 적힌 순서대로 모두 구하고 풀이를 쓰시오\.$/u;

type Candidate = { a: number; first: number; second: number };

function answerText(rows: Candidate[]) {
  return rows.length
    ? "가능한 경우를 상수, 첫째 해, 둘째 해 순으로 나타내면 " +
        rows
          .map(({ a, first, second }) => `$(${a},${first},${second})$`)
          .join(", ") +
        "이다."
    : "조건을 만족하는 경우가 없다.";
}

function elimination(p: number, q: number) {
  return `첫째 해를 $r$, 둘째 해를 $s$라 하면 $2r+a=${p}$와 $3s+a=${q}$가 성립한다. 둘째 식에서 첫째 식을 빼면 $3s-2r=${q - p}$이다.`;
}

function caseLine(row: Candidate, upper: number) {
  const { a, first, second } = row;
  if ([first, second].some((n) => n < 1 || n > upper))
    return `두 해가 $${first}$, $${second}$인 경우는 범위를 벗어난다.`;
  return `두 해가 $${first}$, $${second}$인 경우에는 $a=${a}$이고, 원래 두 식의 좌변은 차례로 $${2 * first + a}$, $${3 * second + a}$이다.`;
}

function make([p, q, upper, gap]: number[]): ReasoningCase {
  const diff = q - p;
  const forward = diff - 3 * gap;
  const backward = diff + 3 * gap;
  const rows = [
    { a: p - 2 * forward, first: forward, second: forward + gap },
    { a: p - 2 * backward, first: backward, second: backward - gap },
  ];
  const valid = rows.filter(({ first, second }) =>
    [first, second].every((n) => n >= 1 && n <= upper),
  );
  const ordered = `둘째 해가 더 크면 $s=r+${gap}$이므로 $r+${3 * gap}=${diff}$에서 $r=${forward}$이다. 첫째 해가 더 크면 $s=r-${gap}$이므로 $r-${3 * gap}=${diff}$에서 $r=${backward}$이다.`;
  const check = rows.map((row) => caseLine(row, upper)).join(" ");
  const answer = answerText(valid);
  return {
    parameters: { p, q, upper, gap },
    branch: `가능한 순서 ${valid.length}가지`,
    content: `정수 $a$가 들어 있는 방정식 $2x+a=${p}$와 $3x+a=${q}$의 해가 둘 다 $1$ 이상 $${upper}$ 이하인 자연수가 되어야 한다. 두 해의 차는 $${gap}$이며 어느 해가 더 큰지는 모른다. 가능한 $a$의 값과 각각에 대응하는 두 해를 방정식이 적힌 순서대로 모두 구하고 풀이를 쓰시오.`,
    answer,
    steps: [
      elimination(p, q),
      ordered,
      ...rows.map((row) => caseLine(row, upper)),
      answer,
    ],
    methods: [
      mark(
        elimination(p, q),
        "해를 대입하여 얻는 두 등식 중 하나를 바르게 썼다.",
        "두 해에서 복원한 같은 상수의 식을 서로 같다고 놓았다.",
        "두 방정식의 해가 같다고 놓았다.",
      ),
      mark(
        ordered,
        "큰 해가 어느 것인지 한 가지로 가정하여 그 경우의 두 해를 구했다.",
        "부호가 있는 두 해의 차를 양수와 음수로 각각 정해 식을 풀었다.",
        "둘째 방정식의 해가 언제나 더 크다고 가정했다.",
      ),
      mark(
        `${check} ${answer}`,
        "후보 하나에 대해 두 해의 범위를 검사했다.",
        "범위 안의 두 해로 각각 상수를 복원하여 같은 값이 나오는지 확인했다.",
        "상수의 범위를 검사하고 두 해의 범위는 살피지 않았다.",
      ),
    ],
  };
}

function fromPage(content: string, figure?: Record<string, unknown>) {
  const [p, q, upper, gap] = read(content, figure, stem).map(Number);
  const valid: Candidate[] = [];
  for (let first = 1; first <= upper; first++) {
    const a = p - 2 * first;
    for (let second = 1; second <= upper; second++) {
      if (Math.abs(first - second) === gap && 3 * second + a === q)
        valid.push({ a, first, second });
    }
  }
  return { p, q, gap, valid };
}

export const rootOrder: ReasoningFamily = {
  id: "reasoning-m1-phase2-unordered-root-gap",
  grade: "중1",
  section: "일차방정식의 활용(해의 응용)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c3", "m1-03-06-c5"],
  title: "크기 순서를 잃어버린 두 해의 복원",
  insight:
    "공통으로 들어 있는 상수를 없앤 뒤 주어진 해의 차를 두 방향으로 적용하고, 얻은 해가 각각의 범위에 들어오는지 검사한다.",
  cases: [
    [29, 38, 15, 2],
    [26, 30, 12, 2],
    [31, 47, 14, 3],
    [22, 27, 9, 3],
    [32, 43, 19, 2],
    [27, 40, 13, 4],
    [36, 41, 15, 1],
    [29, 31, 11, 3],
  ].map(make),
  solve(content, figure) {
    return answerText(fromPage(content, figure).valid);
  },
  methodEvidence(content, figure) {
    const { p, q, gap, valid } = fromPage(content, figure);
    return [
      [`$2r+a=${p}$`, `$3s+a=${q}$`, `$3s-2r=${q - p}$`],
      [`$s=r+${gap}$`, `$s=r-${gap}$`],
      [answerText(valid)],
    ];
  },
};
