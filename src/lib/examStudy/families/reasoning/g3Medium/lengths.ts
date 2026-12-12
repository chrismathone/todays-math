import type { ReasoningCase } from "../types";
import { cm, comparison, frac, list, mark, range, read, third } from "./common";

type Facts = readonly [
  whole: number,
  ga: number,
  gaCell: number,
  naCell: number,
  smaller: boolean,
];
// The strict length boundary can fall on or between the marks of strip 나.
const facts: readonly Facts[] = [
  [7, 5, 2, 5, true],
  [8, 6, 2, 4, true],
  [10, 8, 2, 4, true],
  [11, 9, 2, 3, true],
  [5, 4, 2, 5, true],
  [7, 6, 2, 5, true],
  [9, 7, 2, 3, true],
  [11, 8, 3, 5, true],
  [6, 2, 5, 2, false],
  [9, 3, 4, 2, false],
  [12, 6, 5, 3, false],
  [10, 6, 3, 2, false],
  [8, 4, 5, 3, false],
  [9, 5, 3, 2, false],
  [10, 5, 5, 3, false],
  [11, 7, 4, 3, false],
];
function make([whole, ga, gaCell, naCell, smaller]: Facts): ReasoningCase {
  const length = ga * gaCell;
  const equal = length % naCell === 0;
  const low = smaller ? Math.floor(length / naCell) + 1 : ga + 1;
  const high = smaller ? ga - 1 : Math.ceil(length / naCell) - 1;
  const fail = smaller ? low - 1 : high + 1;
  const pass = smaller ? low : high;
  const choices = range(low, high);
  const checked = smaller ? [...choices].reverse() : choices;
  const answer = choices.map((n) => frac(n, whole)).join(", ");
  const relation = smaller ? "작아야" : "커야";
  const distance = smaller ? "길어야" : "짧아야";
  const product = (n: number) => cm(`${naCell}\\times${n}=${naCell * n}`);
  return {
    parameters: { whole, ga, gaCell, naCell, smaller },
    branch: `분수가 더 ${smaller ? "작을" : "클"} 때 ${equal ? "같은 길이인 칸 수 제외" : "한 칸 안에서 길이의 순서가 바뀜"}`,
    content: `두 종이띠를 같은 수의 칸으로 나누었습니다. 한 띠 안에서는 모든 칸의 길이가 같습니다. 한 칸의 길이는 가 띠에서 ${cm(gaCell)}, 나 띠에서 ${cm(naCell)}입니다. 각 띠에서 왼쪽부터 한 칸씩 색칠하고, 전체 칸 수를 분모로, 색칠한 칸 수를 분자로 씁니다. 가 띠의 분수는 ${frac(ga, whole)}입니다. 나 띠는 가 띠보다 분수가 더 ${smaller ? "작지만 색칠한 길이는 더 깁니다" : "크지만 색칠한 길이는 더 짧습니다"}. 나 띠의 분수를 모두 구하고, 분수와 길이의 비교가 달라지는 이유를 써 보세요.`,
    answer,
    steps: [
      `분모 $${whole}$는 두 띠가 각각 $${whole}$칸이라는 뜻이다. 한 칸의 길이가 ${cm(gaCell)}와 ${cm(naCell)}로 다르므로 분수의 크기는 칸 수로, 색칠한 길이는 실제 길이로 따로 비교한다.`,
      `분모가 같은 두 분수는 분자가 큰 쪽이 더 크다. 나 띠의 분수가 ${frac(ga, whole)}보다 ${relation} 하므로 색칠한 칸 수는 ${smaller ? `많아야 $${ga}-1=${ga - 1}$칸` : `적어도 $${ga}+1=${ga + 1}$칸`}이다.`,
      `가 띠에서 색칠한 $${ga}$칸의 길이는 ${cm(`${gaCell}\\times${ga}=${length}`)}이다. 나 띠에서 색칠한 길이는 이보다 ${distance} 한다. 분수 조건에 맞는 $${smaller ? high : low}$칸부터 한 칸씩 ${smaller ? "줄이며" : "늘리며"} 길이를 살핀다.`,
      `나 띠에서 ${list(checked, "칸")}을 칠했을 때 길이는 차례로 ${checked.map(product).join(", ")}이다. 모두 ${cm(length)}보다 ${smaller ? "길다" : "짧다"}.`,
      `$${pass}$칸에서 한 칸 더 ${smaller ? "줄인" : "늘린"} $${fail}$칸의 길이는 ${product(fail)}이다. 이 길이는 가 띠에서 색칠한 길이${equal ? "와 같다" : smaller ? "보다 짧다" : "보다 길다"}. 이 경우와 이보다 칸 수가 더 ${smaller ? "적은" : "많은"} 경우는 모두 제외한다.`,
      `그러므로 두 조건에 모두 맞는 칸 수는 ${list(choices, "칸")}뿐이다. 가 띠보다 ${smaller ? "적은" : "많은"} 칸을 칠해도 한 칸이 더 ${smaller ? "길어" : "짧아"} 색칠한 길이는 오히려 더 ${smaller ? "길다" : "짧다"}.`,
      `전체 $${whole}$칸을 기준으로 쓰면 나 띠의 분수는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `칸의 길이와 분수의 크기를 구별하고 나 띠의 분자가 $${ga}$보다 ${relation} 함을 설명한다.`,
        `두 분모가 모두 $${whole}$이고 가 띠의 분자가 $${ga}$임을 읽는다.`,
        `같은 크기의 칸으로 그린 비교용 띠 두 개에 분자만큼 표시하여 분수의 크기를 먼저 가린다.`,
        `분모가 모두 $${whole}$이므로 두 띠에서 한 칸의 실제 길이도 같다고 본다.`,
      ),
      mark(
        `가 띠에서 색칠한 길이가 ${cm(length)}임을 구하고 나 띠의 $${fail}$칸과 $${pass}$칸을 비교하여 길이 조건의 끝을 찾는다.`,
        `나 띠의 $${fail}$칸이 ${cm(fail * naCell)}여서 허용되지 않음을 보인다.`,
        `두 띠의 왼쪽 끝을 맞추고 나 띠에 ${cm(naCell)}씩 표시하여 가 띠의 색칠한 끝과 비교한다.`,
        equal
          ? `색칠한 길이가 ${cm(length)}로 같은 $${fail}$칸도 포함한다.`
          : `가 띠의 한 칸 길이 ${cm(gaCell)}를 나 띠의 칸 수에 곱한다.`,
      ),
      mark(
        `${list(choices, "칸")}에서 두 조건을 확인하고 분수의 크기와 실제 길이의 순서가 반대인 이유를 밝힌다.`,
        `$${low}$칸일 때의 분수 ${frac(low, whole)}와 길이 ${cm(low * naCell)}를 바르게 구한다.`,
        `나 띠에서 분수 조건에 맞는 칸 수를 하나씩 골라 길이를 구하고 ${cm(length)}와 비교한다.`,
        `나 띠의 $${ga}$칸도 길이 조건에 맞으므로 분수가 같은 경우를 포함한다.`,
      ),
    ],
  };
}
export const lengthsFamily = third({
  id: "reasoning-g3-fraction-lengths",
  title: "분수와 실제 길이의 순서가 다른 두 띠",
  section: comparison,
  insight:
    "분모가 같아도 전체의 길이가 다르면 한 칸의 길이가 다르다. 분자 비교와 실제 길이 비교에서 서로 다른 쪽의 한계를 얻는다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [u, v, a, n, op] = read(
      content,
      /^두 종이띠를 같은 수의 칸으로 나누었습니다\. 한 띠 안에서는 모든 칸의 길이가 같습니다\. 한 칸의 길이는 가 띠에서 \$([1-9])\\,\\mathrm\{cm\}\$, 나 띠에서 \$([1-9])\\,\\mathrm\{cm\}\$입니다\. 각 띠에서 왼쪽부터 한 칸씩 색칠하고, 전체 칸 수를 분모로, 색칠한 칸 수를 분자로 씁니다\. 가 띠의 분수는 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$입니다\. 나 띠는 가 띠보다 분수가 더 (작지만 색칠한 길이는 더 깁니다|크지만 색칠한 길이는 더 짧습니다)\. 나 띠의 분수를 모두 구하고, 분수와 길이의 비교가 달라지는 이유를 써 보세요\.$/,
      figure,
    );
    if (Number(a) >= Number(n))
      throw new Error("가 띠의 칸 수가 맞지 않습니다.");
    const small = op.startsWith("작지만");
    const answers: string[] = [];
    let gaLength = 0,
      naLength = 0;
    for (let i = 0; i < Number(a); i++) gaLength += Number(u);
    for (let i = 1; i <= Number(n); i++) {
      naLength += Number(v);
      if (
        small
          ? i < Number(a) && naLength > gaLength
          : i > Number(a) && naLength < gaLength
      )
        answers.push(frac(i, Number(n)));
    }
    if (!answers.length)
      throw new Error("두 비교에 모두 맞는 분수가 없습니다.");
    return answers.join(", ");
  },
});
