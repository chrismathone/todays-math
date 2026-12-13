import { range } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { grid, readGrid } from "./grid";

// The lower row may show the new dots, the empty cells or a second, full flip.
const bandsOnPaper = [
  [
    8,
    [
      [2, 6, 7, 8],
      [2, 3, 7, 8],
    ],
    "뒤집은 뒤의 무늬를 그대로 그렸다",
    "다른 칸으로 옮겨 간 점의 수",
  ],
  [
    10,
    [
      [1, 3, 6, 7, 8],
      [3, 6, 7, 8, 10],
    ],
    "그 뒤 띠 전체를 한 번 더 좌우로 뒤집은 무늬를 그렸다",
    "각 점이 움직인 칸 수의 합계",
  ],
  [
    10,
    [
      [1, 5, 7, 8, 10],
      [1, 4, 5, 7, 10],
    ],
    "뒤집은 뒤의 무늬를 그대로 그렸다",
    "처음에 비어 있던 칸 수",
  ],
  [
    9,
    [
      [2, 3, 6, 8, 9],
      [1, 2, 3, 6, 8],
    ],
    "그 뒤 띠 전체를 한 번 더 좌우로 뒤집은 무늬를 그렸다",
    "다른 칸으로 옮겨 간 점의 수",
  ],
  [
    10,
    [
      [2, 5, 8, 9, 10],
      [2, 3, 6, 9, 10],
    ],
    "뒤집은 뒤의 무늬를 그대로 그렸다",
    "각 점이 움직인 칸 수의 합계",
  ],
  [
    10,
    [
      [1, 3, 5, 6, 7],
      [2, 3, 7, 9, 10],
    ],
    "뒤집은 뒤의 빈칸만 빠짐없이 점으로 표시했다",
    "무늬가 바뀌지 않은 칸 수",
  ],
  [
    10,
    [
      [2, 5, 6, 7, 9],
      [1, 3, 7, 8, 10],
    ],
    "뒤집은 뒤의 빈칸만 빠짐없이 점으로 표시했다",
    "다른 칸으로 옮겨 간 점의 수",
  ],
  [
    10,
    [
      [1, 3, 5, 6, 9],
      [2, 3, 6, 8, 10],
    ],
    "뒤집은 뒤의 빈칸만 빠짐없이 점으로 표시했다",
    "각 점이 움직인 칸 수의 합계",
  ],
  [
    10,
    [
      [4, 5, 8],
      [1, 2, 4, 5, 8, 9, 10],
    ],
    "뒤집은 뒤의 빈칸만 빠짐없이 점으로 표시했다",
    "처음에 비어 있던 칸 수",
  ],
  [
    10,
    [
      [2, 3, 5, 6, 7],
      [3, 4, 5, 7, 8],
    ],
    "뒤집은 뒤의 무늬를 그대로 그렸다",
    "무늬가 바뀌지 않은 칸 수",
  ],
  [
    10,
    [
      [4, 6, 9],
      [3, 5, 8],
    ],
    "그 뒤 띠 전체를 한 번 더 좌우로 뒤집은 무늬를 그렸다",
    "무늬가 바뀌지 않은 칸 수",
  ],
  [
    9,
    [
      [3, 4, 7],
      [2, 3, 6],
    ],
    "그 뒤 띠 전체를 한 번 더 좌우로 뒤집은 무늬를 그렸다",
    "처음에 비어 있던 칸 수",
  ],
] as const;
const tags = (values: readonly number[]) =>
  values.map((n) => `$${n}$번`).join("·");
const pair = (left: number, right: number) => `$(${left},${right})$`;
const unit = (goal: string) =>
  goal === "다른 칸으로 옮겨 간 점의 수" ? "개" : "칸";
const report = (pair: string, value: number, goal: string) =>
  `${pair}일 때 $${value}$${unit(goal)}`;
function make([
  cols,
  lines,
  record,
  goal,
]: (typeof bandsOnPaper)[number]): ReasoningCase {
  const [start, bottom]: readonly [readonly number[], readonly number[]] =
    lines;
  const end = record.startsWith("그 뒤")
    ? bottom.map((n) => cols + 1 - n).reverse()
    : record.includes("빈칸")
      ? range(1, cols).filter((n) => !bottom.includes(n))
      : bottom;
  const decode = record.startsWith("그 뒤")
    ? `띠 전체를 다시 뒤집어 마지막 뒤집기를 되돌린다. 아랫줄의 ${tags(bottom)}을 오른쪽에서 세면 차례로 ${tags([...end].reverse())}이 된다.`
    : record.includes("빈칸")
      ? `아랫줄의 ${tags(bottom)}은 빈칸을 나타내므로 그 밖의 ${tags(end)}에 점이 있다.`
      : `아랫줄의 점을 그대로 읽으면 뒤집은 뒤 ${tags(end)}에 점이 있다.`;
  const changed = range(1, cols).filter(
    (n) => start.includes(n) !== end.includes(n),
  );
  const left = changed[0],
    right = changed.at(-1)!;
  const explain: string[] = [];
  for (let a = left, b = right; a <= b; a++, b--) {
    check(
      start.includes(a) === end.includes(b) &&
        start.includes(b) === end.includes(a),
    );
    if (a === b)
      explain.push(
        `한가운데 ${a}번은 그대로 ${start.includes(a) ? "점이 있다" : "비어 있다"}.`,
      );
    else if (start.includes(a) === start.includes(b))
      explain.push(
        `${a}번과 ${b}번은 모두 ${start.includes(a) ? "점이 있으므로" : "빈칸이므로"} 서로 바뀌어도 무늬가 같다.`,
      );
    else
      explain.push(
        `${start.includes(a) ? a : b}번의 점은 ${start.includes(a) ? b : a}번으로 가고 그 점이 있던 칸은 비게 된다.`,
      );
  }
  const solutions = [pair(left, right)],
    outer: string[] = [];
  let a = left,
    b = right;
  while (a > 1 && b < cols && start.includes(a - 1) === start.includes(b + 1)) {
    outer.push(
      `왼쪽은 $${a}-1=${a - 1}$번, 오른쪽은 $${b}+1=${b + 1}$번까지 넓히면 새로 짝이 된 두 칸은 모두 ${start.includes(a - 1) ? "점이 있다" : "비어 있다"}. 따라서 ${pair(a - 1, b + 1)}도 된다.`,
    );
    a--;
    b++;
    solutions.push(pair(a, b));
  }
  check(solutions.length > 1);
  const stop = a > 1 && b < cols;
  const calculations: string[] = [];
  const results = solutions.map((choice, i) => {
    const lo = left - i,
      hi = right + i;
    const inside = range(lo, hi);
    const points = start.filter((n) => lo <= n && n <= hi);
    const destination = (n: number) => hi - (n - lo);
    const moves = points.map((n) => Math.abs(destination(n) - n));
    let value: number, why: string;
    if (goal === "각 점이 움직인 칸 수의 합계") {
      value = moves.reduce((a, b) => a + b, 0);
      why = `${tags(points)}의 점이 차례로 ${tags(points.map(destination))}으로 가므로 움직인 칸 수의 합은 $${moves.join("+")}${moves.length > 1 ? "=" + value : ""}$칸이다.`;
    } else if (goal === "다른 칸으로 옮겨 간 점의 수") {
      const moved = points.filter((_, j) => moves[j] > 0);
      value = moved.length;
      why = `${tags(moved)}의 점이 차례로 ${tags(moved.map(destination))}으로 간다. 자리를 맞바꾼 점도 하나씩 세면 모두 ${value}개이다.`;
    } else {
      const counted = inside.filter((n) =>
        goal === "처음에 비어 있던 칸 수"
          ? !start.includes(n)
          : !changed.includes(n),
      );
      value = counted.length;
      why = value
        ? `${tags(counted)}이므로 모두 ${value}칸이다.`
        : "해당하는 칸이 없으므로 $0$칸이다.";
    }
    calculations.push(`${choice}일 때에는 ${why}`);
    return report(choice, value, goal);
  });
  const answer = results.join(", ");
  const dot = start.includes(a - 1) ? a - 1 : b + 1,
    empty = dot === a - 1 ? b + 1 : a - 1;
  const edge = a === 1 ? "왼쪽" : "오른쪽";
  return {
    parameters: { cols, lines, record, goal },
    figureSpec: grid(cols, lines),
    branch: stop ? "다른 무늬가 만나서 멈춤" : "띠의 끝에 닿을 때까지 넓어짐",
    content: `윗줄은 투명한 띠의 처음 무늬이다. 연속한 몇 칸을 골라 그 부분만 좌우로 뒤집어 제자리에 놓았다. 아랫줄에는 ${record}.\n\n왼쪽 첫 칸을 $1$번으로 하여 차례로 번호를 붙인다. 고른 부분의 왼쪽 끝과 오른쪽 끝의 번호를 짝지어 모두 쓰시오. 각 경우에 고른 부분만 뒤집을 때 그 안에서 ${goal}도 구하고 이유를 설명하시오.`,
    answer,
    steps: [
      decode,
      `윗줄에서 점이 있는 ${tags(start)}과 뒤집은 뒤 점이 있는 ${tags(end)}을 비교한다. 달라진 칸은 ${tags(changed)}이므로 적어도 ${left}번부터 ${right}번까지는 뒤집었다.`,
      `좌우로 뒤집으면 고른 부분의 양 끝에서 같은 순서에 있는 두 칸이 맞바뀐다. 한쪽에만 점이 있으면 두 칸의 무늬가 모두 달라지고, 두 칸이 같으면 둘 다 달라지지 않는다.`,
      `그래서 바깥에서 안쪽으로 짝을 살필 때 처음으로 무늬가 달라지는 두 칸이 바로 ${left}번과 ${right}번이다. 이 두 칸은 서로 짝이므로 ${left}번 왼쪽과 ${right}번 오른쪽에 넣은 칸 수도 같아야 한다.`,
      `먼저 ${left}번부터 ${right}번까지만 뒤집어 본다. ${explain.join(" ")} 나머지 칸은 그대로 두면 앞에서 찾은 무늬와 일치한다. 따라서 ${solutions[0]}처럼 고를 수 있다.`,
      ...outer,
      stop
        ? `한 칸씩 더 넓히면 $${a}-1=${a - 1}$번과 $${b}+1=${b + 1}$번이 바뀐다. ${dot}번의 점이 빈칸인 ${empty}번으로 가서 앞에서 찾은 무늬와 달라진다. 이보다 더 넓혀도 이 짝은 그대로 바뀌므로 안 된다.`
        : `이미 ${edge} 끝인 ${a === 1 ? a : b}번까지 골랐으므로 양쪽에 한 칸씩 더 넣을 수 없다.`,
      `양쪽에 같은 수만큼 넣는 경우를 모두 확인했으므로 이 ${solutions.length}가지에서 고른 부분만 살펴 ${goal}를 구한다.`,
      ...calculations,
      `따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `아랫줄의 표시를 보고 한 부분만 뒤집은 뒤의 무늬를 알아내어 달라진 ${tags(changed)}을 찾고 양쪽에서 처음으로 바뀐 ${left}번과 ${right}번이 서로 짝이 되는 이유를 밝혔다.`,
        `처음 점이 있는 ${tags(start)}과 나중에 점이 있는 ${tags(end)}을 비교하여 달라진 칸을 찾았다.`,
        `왼쪽 끝을 한 칸씩 다르게 잡고 ${left}번과 ${right}번의 바깥에 한쪽만 더 긴 경우에는 더 바깥 칸까지 바뀜을 보였다.`,
        `달라진 ${tags(changed)}을 모두 넣으면 양끝까지의 칸 수가 달라도 된다고 보고 ${pair(left - 1, right)}까지 골랐다.`,
      ),
      mark(
        `${solutions[0]}부터 ${solutions.at(-1)}까지 가능한 짝을 모두 확인하고 ${stop ? `${dot}번과 ${empty}번이 바뀌어서는 안 됨` : `${edge} 끝을 넘어갈 수 없음`}을 설명했다.`,
        `${solutions[0]}으로 뒤집은 뒤 점의 위치가 ${tags(end)}에 맞는지 확인했다.`,
        `${left}번부터 ${right}번까지를 포함하는 모든 부분을 띠에 표시하고 각각 거꾸로 읽어 ${tags(end)}에만 점이 있는 경우를 골랐다.`,
        `처음 점이 ${tags(start)}에 있을 때 ${solutions[0]}만 답하고 무늬가 그대로인 ${left - 1}번과 ${right + 1}번도 함께 넣을 수 있는 ${solutions[1]}을 놓쳤다.`,
      ),
      mark(
        `고른 부분 안에서 ${goal}를 ${solutions.length}가지 모두에 대해 근거와 함께 구했다.`,
        `가장 짧게 뒤집을 때 ${results[0]}임을 확인했다.`,
        `칸마다 종잇조각을 놓고 번호를 붙여 ${solutions[0]}부터 ${solutions.at(-1)}까지 직접 뒤집어 ${goal}를 셌다.`,
        `끝 번호가 달라졌는데도 ${solutions[0]}과 ${solutions.at(-1)}에서 ${goal}가 같다고 했다.`,
      ),
    ],
  };
}
export const bands: ReasoningFamily = {
  id: "reasoning-g4-motion-bands",
  grade: "초4",
  section: "1-4-3 평면도형 뒤집기",
  difficulty: "심화중",
  title: "투명한 띠의 두 무늬",
  insight:
    "좌우로 뒤집어 모양이 달라진 칸은 양쪽에서 짝을 이룬다. 모양이 그대로인 칸까지 뒤집었을 가능성도 확인해야 한다.",
  cases: bandsOnPaper.map(make),
  solve(content, figure) {
    const [record, goal] = read(
      content,
      /^윗줄은 투명한 띠의 처음 무늬이다\. 연속한 몇 칸을 골라 그 부분만 좌우로 뒤집어 제자리에 놓았다\. 아랫줄에는 (뒤집은 뒤의 무늬를 그대로 그렸다|뒤집은 뒤의 빈칸만 빠짐없이 점으로 표시했다|그 뒤 띠 전체를 한 번 더 좌우로 뒤집은 무늬를 그렸다)\.\n\n왼쪽 첫 칸을 \$1\$번으로 하여 차례로 번호를 붙인다\. 고른 부분의 왼쪽 끝과 오른쪽 끝의 번호를 짝지어 모두 쓰시오\. 각 경우에 고른 부분만 뒤집을 때 그 안에서 (무늬가 바뀌지 않은 칸 수|처음에 비어 있던 칸 수|다른 칸으로 옮겨 간 점의 수|각 점이 움직인 칸 수의 합계)도 구하고 이유를 설명하시오\.$/,
    );
    const { cols, rows, lines } = readGrid(figure);
    check(rows === 2);
    const [first, last] = lines.map((line) =>
      range(1, cols).map((c) => line.includes(c)),
    );
    if (record.includes("빈칸")) last.forEach((v, i) => (last[i] = !v));
    if (record.includes("띠 전체")) last.reverse();
    check(first.some((v, i) => v !== last[i]));
    const answers: string[] = [];
    for (let span = 2; span <= cols; span++)
      for (let l = 0; l + span <= cols; l++) {
        const view = [
          ...first.slice(0, l),
          ...first.slice(l, l + span).reverse(),
          ...first.slice(l + span),
        ];
        if (!view.every((value, i) => value === last[i])) continue;
        let value = 0;
        for (let j = 0; j < span; j++) {
          const from = l + j,
            to = l + span - 1 - j;
          if (goal === "무늬가 바뀌지 않은 칸 수")
            value += Number(view[from] === first[from]);
          else if (goal === "처음에 비어 있던 칸 수")
            value += Number(!first[from]);
          else if (first[from])
            value +=
              goal === "다른 칸으로 옮겨 간 점의 수"
                ? Number(to !== from)
                : Math.abs(to - from);
        }
        answers.push(report(pair(l + 1, l + span), value, goal));
      }
    check(answers.length);
    return answers.join(", ");
  },
};
