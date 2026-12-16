import type { ReasoningCase } from "../types";
import { counts, mark, read, tex, written } from "./shared";

const prompt =
  /두 후보만 있는 투표에서 가 후보의 득표수는 \$(\d+)\$표, 나 후보의 득표수는 \$(\d+)\$표로 집계되었다\. 가 후보 쪽에 잘못 분류된 표들이 서로 겹치지 않는 \$(\d+)\$개 묶음에서 발견되었다\. 한 묶음을 정정할 때마다 가 후보 쪽의 표 중 \$(\d+)\$표는 나 후보에게 옮기고 \$(\d+)\$표는 무효표로 뺀다\. 정정할 묶음 수는 \$0\$부터 전체 묶음 수까지의 정수이다\. 정정 뒤 나 후보가 가 후보보다 앞선 표 수는 \$(\d+)\$표( 이상이어야|보다 많아야) 한다\. 최소 몇 묶음을 정정해야 하는지 부등식을 세워 구하시오\./u;

const answer = (n: number) => tex`최소 $${n}$묶음을 정정해야 한다.`;

function make(base: number, column: number, row: number): ReasoningCase {
  const transferred = 2 + (column % 2);
  const invalid = 1 + Math.floor(column / 2);
  const loss = transferred + invalid;
  const swing = loss + transferred;
  const needed = 3 + ((row + column) % 4);
  const max = needed + 2;
  const margin = 3 + column;
  const closed = column % 2 === 0;
  const bound = swing * (closed ? needed : needed - 1);
  const gap = bound - margin;
  const a = base + gap;
  const b = base;
  const aEnd = a - loss * needed;
  const bEnd = b + transferred * needed;
  const previous = bEnd - aEnd - swing;
  const quantities = tex`정정한 묶음 수를 $x$라 하면 $0\le x\le ${max}$인 정수이다. 한 묶음을 정정할 때 가 후보에서는 옮긴 표와 무효표를 함께 빼므로 $${transferred}+${invalid}=${loss}$표가 줄고, 나 후보에서는 옮겨 온 $${transferred}$표만 늘어난다. 두 득표수는 각각 $${a}-${loss}x$와 $${b}+${transferred}x$이다.`;
  const compare = tex`나 후보가 앞선 표 수는 나 후보의 득표수에서 가 후보의 득표수를 뺀 $(${b}+${transferred}x)-(${a}-${loss}x)=${swing}x-${gap}$이다. 따라서 $${swing}x-${gap}${closed ? "\\ge " : ">"}${margin}$이어야 한다.`;
  const solve = tex`양변에 $${gap}$를 더하면 $${swing}x${closed ? "\\ge " : ">"}${bound}$이다. 양수 $${swing}$으로 나누면 $x${closed ? "\\ge " : ">"}${bound / swing}$이다.`;
  const check = tex`$x=${needed}$는 전체 $${max}$묶음 안에 있는 정수이다. 가 후보는 $${aEnd}$표, 나 후보는 $${bEnd}$표가 되어 차가 $${bEnd - aEnd}$표이므로 조건에 맞는다. 한 묶음 덜 정정하면 차가 $${previous}$표이고, ${closed ? "기준에 미달한다" : "기준과 같아 초과 조건에 맞지 않는다"}. 더 적게 정정하면 나 후보가 앞선 표 수가 더 작아진다.`;
  return {
    parameters: { base, column, row },
    branch: closed ? "같은 표 차를 포함" : "같은 표 차를 제외",
    content: tex`두 후보만 있는 투표에서 가 후보의 득표수는 $${a}$표, 나 후보의 득표수는 $${b}$표로 집계되었다. 가 후보 쪽에 잘못 분류된 표들이 서로 겹치지 않는 $${max}$개 묶음에서 발견되었다. 한 묶음을 정정할 때마다 가 후보 쪽의 표 중 $${transferred}$표는 나 후보에게 옮기고 $${invalid}$표는 무효표로 뺀다. 정정할 묶음 수는 $0$부터 전체 묶음 수까지의 정수이다. 정정 뒤 나 후보가 가 후보보다 앞선 표 수는 $${margin}$표${closed ? " 이상이어야" : "보다 많아야"} 한다. 최소 몇 묶음을 정정해야 하는지 부등식을 세워 구하시오.`,
    answer: answer(needed),
    steps: [quantities, compare, solve, check, answer(needed)],
    methods: [
      mark(
        quantities,
        "두 후보 중 한 사람의 정정 뒤 득표수를 바르게 나타냈다.",
        "표를 옮기면 격차가 두 표, 가 후보의 표를 무효로 하면 격차가 한 표 변함을 설명했다.",
        "무효표도 나 후보의 표에 더했다.",
      ),
      mark(
        compare + " " + solve,
        "옮기는 표와 무효표를 반영한 차의 부등식을 세웠으나 정수 범위를 얻지 못했다.",
        "초기 격차와 목표 격차를 합친 값을 묶음당 격차 변화량의 배수와 비교했다.",
        "득표수 차를 반대로 빼거나 초과의 경계를 포함했다.",
      ),
      mark(
        check,
        "정정할 수 있는 정수 묶음 수 중 첫 번째로 조건에 맞는 값을 찾았다.",
        "묶음 수를 영에서부터 하나씩 늘리며 최초로 조건을 만족하는 득표수를 확인했다.",
        "불가능한 묶음 수를 선택하거나 한 묶음 덜 정정해도 되는지 확인하지 않았다.",
      ),
    ],
  };
}

function solvePrinted(content: string, figure?: Record<string, unknown>) {
  const [a, b, max, transferred, invalid, margin, mode] = read(
    content,
    figure,
    prompt,
  );
  const [first, second, cap, moved, spoiled, goal] = [
    a,
    b,
    max,
    transferred,
    invalid,
    margin,
  ].map(Number);
  if (cap > 100 || cap * (moved + spoiled) > first)
    throw Error("정정 대상 표 수를 확인해야 합니다.");
  for (let n = 0; n <= cap; n++) {
    const asCount = first - n * moved - n * spoiled;
    const bsCount = second + n * moved;
    if (
      mode === " 이상이어야"
        ? bsCount >= asCount + goal
        : bsCount > asCount + goal
    )
      return { n, first, second, moved, spoiled, asCount, bsCount, goal, mode };
  }
  throw Error("득표 조건에 맞는 정정 횟수가 없습니다.");
}

export const ballotAudit = written({
  id: "reasoning-m2-phase2-ballot-audit",
  section: counts,
  title: "옮긴 표와 무효표를 함께 고쳐 최소 묶음 수 구하기",
  insight:
    "표를 옮길 때 양쪽 득표수가 바뀌고 무효표는 한쪽에서만 빠진다. 이를 정정 뒤 격차에 반영해 정수 경계를 검산한다.",
  prerequisites: ["m2-02-04-c1"],
  cases: [24, 30, 36, 42, 48].flatMap((base, row) =>
    [0, 1, 2, 3].map((column) => make(base, column, row)),
  ),
  solve(content, figure) {
    return answer(solvePrinted(content, figure).n);
  },
  methodEvidence(content, figure) {
    const { first, second, moved, spoiled, asCount, bsCount, goal, mode } =
      solvePrinted(content, figure);
    return [
      [tex`$${first}-${moved + spoiled}x$`, tex`$${second}+${moved}x$`],
      [
        tex`$${2 * moved + spoiled}x-${first - second}${mode === " 이상이어야" ? "\\ge " : ">"}${goal}$`,
      ],
      [tex`$${asCount}$표`, tex`$${bsCount}$표`],
    ];
  },
});
