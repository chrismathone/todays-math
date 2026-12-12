import type { ReasoningCase } from "../types";
import { bridge, comparison, list, mark, minus, range, read } from "./common";

type Given = readonly [
  parts: number,
  blue: number,
  first: "가" | "나",
  second: "나" | "다",
  more: boolean,
];
// The comparison may constrain the middle count or an end count. If blue
// is smaller, counting white in the opposite order reduces the search.
const givens: readonly Given[] = [
  [8, 14, "가", "다", true],
  [11, 14, "가", "다", false],
  [9, 16, "가", "다", true],
  [11, 13, "가", "다", false],
  [10, 17, "가", "다", true],
  [10, 12, "가", "다", false],
  [17, 30, "가", "나", true],
  [17, 20, "나", "다", false],
  [11, 21, "가", "나", true],
  [12, 13, "나", "다", false],
  [13, 25, "가", "나", true],
  [13, 15, "나", "다", false],
  [14, 26, "가", "나", true],
  [15, 17, "나", "다", false],
  [15, 27, "가", "나", true],
  [16, 19, "나", "다", false],
];
const triple = (values: number[]) => `$(${values.join(", ")})$`;

function make([parts, blue, first, second, more]: Given): ReasoningCase {
  const middle = first === "가" && second === "다";
  const colour = more ? "파란" : "흰";
  const [small, large] = more ? ["가", "다"] : ["다", "가"];
  const target = middle ? "나" : large;
  const paired = middle ? large : "나";
  const total = more ? blue : 3 * parts - blue;
  const upper = total - parts - 1;
  const lower = middle
    ? Math.ceil((total - parts + 2) / 2)
    : Math.ceil((total + 3) / 3);
  const under = lower - 1;
  const cap = middle
    ? [under - 1, under, parts - 1]
    : [under - 2, under - 1, under];
  const limit = cap[0] + cap[1] + cap[2];
  const rows: number[][] = [];
  const deductions = range(lower, upper).flatMap((x) => {
    const sum = total - x;
    const biggest = (middle ? parts : x) - 1;
    const least = sum - biggest;
    const tests: string[] = [];
    for (let a = least; ; a++) {
      const y = sum - a;
      const trial = middle ? [a, x, y] : [a, y, x];
      const ok = trial[0] < trial[1] && trial[1] < trial[2];
      if (!ok) {
        const reason =
          middle && a >= x
            ? `${small} 판이 나 판의 ${x}칸보다 적지 않다`
            : middle
              ? `${paired} 판이 나 판의 ${x}칸보다 많지 않다`
              : `${small} 판이 나 판보다 적지 않다`;
        tests.push(
          `${small} 판이 ${a}칸이면 ${paired} 판은 ${minus(sum, a)}칸으로, ${reason}. ${small} 판이 더 늘면 ${paired} 판은 더 줄어 이 뒤도 모두 안 된다.`,
        );
        break;
      }
      rows.push(
        more ? trial : [parts - trial[2], parts - trial[1], parts - trial[0]],
      );
      tests.push(
        `${small} 판이 ${a}칸이면 ${paired} 판은 ${minus(sum, a)}칸으로 $${trial.join("<")}$이므로 알맞다.`,
      );
    }
    return [
      `${target} 판이 ${x}칸이면 다른 두 판은 합해서 ${minus(total, x)}칸이다. ${paired} 판은 ${middle ? "다른 색도 남겨야" : `${large} 판보다 적어야`} 하므로 많아야 ${minus(middle ? parts : x, 1)}칸이다. 따라서 ${small} 판은 적어도 ${minus(sum, biggest)}칸이다.`,
      tests.join(" "),
    ];
  });
  const fits = rows.sort(([a, b], [c, d]) => a - c || b - d);
  const answer = fits.map(triple).join(", ");
  const [example] = fits;
  const other = parts - example[second === "다" ? 2 : 1];
  const checks = fits.map((row) => {
    const coloured = row[second === "나" ? 1 : 2];
    const convert = more
      ? ""
      : `${row.map((v) => minus(parts, parts - v)).join(", ")}로 `;
    return `${convert}파란 칸 수가 ${triple(row)}이면 $${row.join("<")}$이고 $${row.join("+")}=${blue}$이다. ${second} 판의 흰 칸은 ${minus(parts, coloured)}칸이므로 $${row[first === "가" ? 0 : 1]}${more ? ">" : "<"}${parts - coloured}$도 맞는다.`;
  });
  return {
    // The outside-board comparisons also print the extra two-colour
    // condition. It changes the answer even with all numbers unchanged.
    parameters: { parts, blue, first, second, more, requireBoth: middle },
    branch: `${colour} 칸으로 ${middle ? "가운데" : "가장 큰"} 분자 좁히기`,
    content: `크기가 같은 가, 나, 다 판을 각각 똑같이 ${parts}칸으로 나누고 칸마다 파란색이나 흰색을 칠했습니다. ${middle ? "각 판에 두 색이 모두 있습니다. " : ""}세 판의 파란 칸은 모두 ${blue}칸입니다. 파란 부분의 분수는 가, 나, 다 판 순서로 점점 커집니다. ${first} 판의 파란 부분은 ${second} 판의 흰 부분보다 ${more ? "큽니다" : "작습니다"}. 한 판의 전체 칸 수를 분모로 하여 파란 부분을 나타낼 때, 세 분자를 가, 나, 다 판 순서로 묶어 모두 구하고, 다른 답이 없는 이유를 써 보세요.`,
    answer,

    steps: [
      `세 판은 크기가 같고 분모가 모두 ${parts}이므로 한 칸의 크기도 같다. 분자가 클수록 분수가 크므로 파란 칸 수는 가, 나, 다 판 순서로 늘어난다.${middle ? ` 두 색이 모두 있어 각 색은 적어도 한 칸, 많아야 ${minus(parts, 1)}칸이다.` : ""}`,
      ...(more
        ? []
        : [
            `더 큰 쪽이 흰 부분이므로 흰 칸부터 세면 두 판의 흰 칸을 한데 모아 비교할 수 있다. 파란 칸이 늘어난 만큼 흰 칸은 줄어 흰 칸 수는 다, 나, 가 판 순서로 늘어난다. 세 판의 전체 칸 수는 $${parts}+${parts}+${parts}=${3 * parts}$이고 흰 칸은 모두 ${minus(3 * parts, blue)}칸이다.`,
          ]),
      `${small} 판의 ${colour} 칸은 ${paired} 판의 ${more ? "흰" : "파란"} 칸보다 많다. ${paired} 판의 ${colour} 칸에 ${small} 판의 ${colour} 칸을 보태면 한 판의 ${parts}칸을 채우고도 남는다. 둘을 합하면 적어도 $${parts}+1=${parts + 1}$칸이므로 남은 ${target} 판의 ${colour} 칸은 많아야 ${minus(total, parts + 1)}칸이다.`,
      `반대로 ${target} 판의 ${colour} 칸이 ${under}칸이거나 더 적으면 ${small}, 나, ${large} 판은 차례로 많아야 ${list(cap, "칸")}이다. ${middle ? `${small} 판은 나 판보다 한 칸은 적고 ${large} 판도 한 색으로 다 칠할 수 없기` : "앞의 판으로 갈수록 한 칸씩은 줄어야 하기"} 때문이다. 합이 많아야 $${cap.join("+")}=${limit}$칸으로 ${total}칸에 못 미친다. 따라서 ${target} 판은 ${list(range(lower, upper), "칸")}만 살피면 된다.`,
      ...deductions,
      ...(!more
        ? [
            `흰 칸 수를 가, 나, 다 판 순서로 되돌리고 각각 ${parts}에서 빼면 파란 칸 수가 된다.`,
          ]
        : []),
      ...checks,
      `각 판에 이 수만큼 파란색을 칠하고 나머지를 흰색으로 칠하면 두 색이 모두 들어간다. 따라서 가능한 세 분자는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `분자와 칸 수의 관계로 ${small} 판과 ${paired} 판의 ${colour} 칸을 합하면 적어도 ${parts + 1}칸임을 설명한다.`,
        `${colour} 칸 수가 ${small}, 나, ${large} 순서로 커짐을 보인다.`,
        `${paired} 판에서 ${colour} 칸을 제외한 곳에 ${small} 판의 ${colour} 칸을 하나씩 대면 적어도 한 칸이 남음을 보인다.`,
        `${first} 판의 파란 부분을 ${second} 판의 파란 부분과만 비교하고 흰 부분은 세지 않는다.`,
      ),
      mark(
        `${target} 판의 ${colour} 칸이 ${lower}칸보다 적으면 합이 많아야 ${limit}칸이고 ${upper}칸보다 많으면 다른 두 판을 합해도 ${parts}칸을 넘지 못함을 보인다.`,
        `세 판에 있는 ${colour} 칸의 합 ${total}칸에서 ${parts + 1}칸을 빼서 한쪽 끝을 구한다.`,
        `${target} 판의 ${colour} 칸 수를 한 칸씩 바꾸어 다른 두 판에 더 필요한 칸 수를 표로 정리한다.`,
        `두 색의 크기가 같은 경우도 허용해 ${upper + 1}칸까지 포함한다.`,
      ),
      mark(
        `${target} 판이 ${list(range(lower, upper), "칸")}일 때 남은 두 수를 빠짐없이 짝지어 ${fits.length}가지 모두 파란 칸의 합과 두 색의 비교로 확인한다.`,
        `${triple(example)}에서 ${second} 판의 흰 칸이 ${other}칸임을 구하고 비교가 맞음을 보인다.`,
        `파란 칸이 가장 적은 가 판부터 칸 수를 늘리며 합이 ${blue}인 세 수를 작은 순서로 모두 놓고 흰 칸과의 비교로 가려낸다.`,
        `세 분자의 합만 ${blue}로 맞추고 나란한 두 분자가 같은 경우를 남긴다.`,
      ),
    ],
  };
}

export const panels = bridge({
  id: "reasoning-g3-bridge-fraction-panels",
  title: "두 색을 비교하여 세 판의 분자 되찾기",
  difficulty: "심화상",
  section: comparison,
  insight:
    "다른 색과 비교한 두 판을 모으면 한 판을 넘는다. 남은 판에 들어갈 수 있는 칸 수를 양쪽에서 좁히고, 세 분수의 순서를 지키는 모든 짝을 가려야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [n, both, count, a, b, comparison] = read(
      content,
      figure,
      /^크기가 같은 가, 나, 다 판을 각각 똑같이 \$([1-9]\d?)\$칸으로 나누고 칸마다 파란색이나 흰색을 칠했습니다\. (각 판에 두 색이 모두 있습니다\. )?세 판의 파란 칸은 모두 \$([1-9]\d?)\$칸입니다\. 파란 부분의 분수는 가, 나, 다 판 순서로 점점 커집니다\. ([가나]) 판의 파란 부분은 ([나다]) 판의 흰 부분보다 (큽니다|작습니다)\. 한 판의 전체 칸 수를 분모로 하여 파란 부분을 나타낼 때, 세 분자를 가, 나, 다 판 순서로 묶어 모두 구하고, 다른 답이 없는 이유를 써 보세요\.$/,
    );
    if (a === b) throw new Error("두 판의 조건을 확인하세요.");
    // Search blue populations directly. No white-total conversion or
    // bound from the printed solution is needed.
    const answers: string[] = [];
    for (let x = both ? 1 : 0; x <= +n; x++)
      for (let y = x + 1; y <= +n; y++)
        for (let z = y + 1; z <= (both ? +n - 1 : +n); z++) {
          if (x + y + z !== +count) continue;
          const given = a === "가" ? x : y,
            white = +n - (b === "나" ? y : z);
          if (comparison === "큽니다" ? given > white : given < white)
            answers.push(triple([x, y, z]));
        }
    if (!answers.length) throw new Error("세 판의 분수가 맞지 않습니다.");
    return answers.join(", ");
  },
});
