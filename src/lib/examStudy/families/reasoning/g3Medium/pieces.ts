import type { ReasoningCase } from "../types";
import { frac, list, mark, range, read, third } from "./common";

type Facts = readonly [
  ga: number,
  changeGa: number,
  changeNa: number,
  smaller: boolean,
];
const facts: readonly Facts[] = [
  [5, 2, -1, true],
  [5, 1, -3, true],
  [6, 3, -1, true],
  [7, 2, -2, true],
  [8, -2, 1, false],
  [9, -1, 3, false],
  [11, -3, 1, false],
  [7, -2, 2, false],
  [4, 4, 1, true],
  [7, 2, 6, false],
  [6, 5, 1, true],
  [8, 2, 5, false],
  [9, -2, -5, true],
  [11, -5, -1, false],
  [8, -2, -6, true],
  [12, -6, -2, false],
];
const change = (base: number, amount: number) =>
  `$${base}${amount > 0 ? "+" : "-"}${Math.abs(amount)}=${base + amount}$`;
const verb = (amount: number) => (amount > 0 ? "늘리고" : "줄이고");

function make([ga, changeGa, changeNa, smaller]: Facts): ReasoningCase {
  const nextGa = ga + changeGa;
  const startEdge = ga + (smaller ? 1 : -1);
  const endEdge = nextGa + (smaller ? -1 : 1);
  const restored = endEdge - changeNa;
  const first = range(
    Math.min(startEdge, restored),
    Math.max(startEdge, restored),
  );
  const answer = first
    .map((n) => `처음 ${frac(1, n)}, 나중 ${frac(1, n + changeNa)}`)
    .join(" 또는 ");
  return {
    parameters: { ga, changeGa, changeNa, smaller },
    branch:
      changeGa > 0
        ? changeNa > 0
          ? "두 장 모두 더 많이 나누기"
          : "가의 조각 수만 늘리기"
        : changeNa < 0
          ? "두 장 모두 더 적게 나누기"
          : "나의 조각 수만 늘리기",
    content: `크기가 같은 색종이 (가)와 (나)에 각각 선을 그어 똑같이 나누었습니다. 처음에 (가)는 $${ga}$조각이고 (나)의 한 조각이 (가)의 한 조각보다 ${smaller ? "작았습니다" : "컸습니다"}. 선을 지운 뒤 (가)의 조각 수는 $${Math.abs(changeGa)}$개 ${verb(changeGa)}, (나)의 조각 수는 $${Math.abs(changeNa)}$개 ${changeNa > 0 ? "늘려" : "줄여"} 각각 다시 똑같이 나누었습니다. 이번에는 (나)의 한 조각이 (가)의 한 조각보다 더 ${smaller ? "컸습니다" : "작았습니다"}. (나)의 한 조각을 나타내는 단위분수를 처음과 나중 순서로 짝지어 모두 구하고, 다른 짝이 없는 이유를 써 보세요.`,
    answer,
    steps: [
      `두 색종이의 크기가 같으므로 더 많이 나눈 쪽의 한 조각이 더 작다. 한 조각을 나타내는 단위분수도 분모가 클수록 작다. 처음에 (가)의 한 조각은 전체의 ${frac(1, ga)}이다.`,
      `처음에 (나)의 한 조각이 더 ${smaller ? "작으므로" : "크므로"} (나)의 조각 수는 $${ga}$개보다 ${smaller ? "많아야" : "적어야"} 한다. 따라서 ${smaller ? "적어도" : "많아야"} ${change(ga, smaller ? 1 : -1)}개이다.`,
      `다시 나눈 (가)는 ${change(ga, changeGa)}조각이고 한 조각은 ${frac(1, nextGa)}이다. 이번에는 (나)의 한 조각이 (가)의 한 조각보다 더 ${smaller ? "크므로" : "작으므로"} (나)는 ${smaller ? "많아야" : "적어도"} ${change(nextGa, smaller ? -1 : 1)}조각이다.`,
      `(나)는 처음보다 $${Math.abs(changeNa)}$조각 ${changeNa > 0 ? "늘렸" : "줄였"}으므로 처음 수로 돌아가려면 $${Math.abs(changeNa)}$를 ${changeNa > 0 ? "빼야" : "더해야"} 한다. 따라서 처음 (나)는 ${smaller ? "많아야" : "적어도"} ${change(endEdge, -changeNa)}조각이다.`,
      `두 조건을 함께 보면 처음 (나)의 조각 수는 ${list(first, "개")}뿐이다. 처음에는 모두 $${ga}$개보다 ${smaller ? "많고" : "적고"}, 다시 나누면 차례로 ${first.map((x) => `${change(x, changeNa)}개`).join(", ")}가 된다.`,
      `다시 나눈 수는 모두 $${nextGa}$개보다 ${smaller ? "적어" : "많아"} (나)의 한 조각이 더 ${smaller ? "크다" : "작다"}. 한 번이라도 두 종이의 조각 수가 같으면 한 조각의 크기도 같으므로 제외한다.`,
      `각 조각 수를 분모로 하고 분자를 $1$로 쓰면 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `처음 한 조각의 크기를 비교해 (나)의 조각 수가 $${ga}$개보다 ${smaller ? "많아야" : "적어야"} 함을 밝힌다.`,
        `(가)의 한 조각이 처음에 ${frac(1, ga)}임을 나타낸다.`,
        `같은 크기의 종이 두 장을 먼저 $${ga}$조각씩 나누어 보고 한쪽을 더 잘게 나눌 때 한 조각이 작아짐을 설명한다.`,
        `(나)의 한 조각이 더 ${smaller ? "작으므로" : "크므로"} 처음 분모도 $${ga}$보다 ${smaller ? "작다" : "크다"}고 한다.`,
      ),
      mark(
        `나중에 (나)의 조각 수가 ${smaller ? "많아야" : "적어도"} $${endEdge}$개임을 구하고 거꾸로 계산해 처음 수의 다른 끝 $${restored}$개를 찾는다.`,
        `나중에 (가)의 조각 수가 $${nextGa}$개로 바뀜을 계산한다.`,
        `처음 두 종이의 조각 수가 같다고 생각한 뒤 한 조각씩 차이를 키워 가며 두 번째 비교에서 크기 순서가 바뀌는지 확인한다.`,
        `(나)의 나중 조각 수에서 처음으로 돌아갈 때도 $${Math.abs(changeNa)}$를 다시 ${changeNa > 0 ? "더한다" : "뺀다"}.`,
      ),
      mark(
        `처음의 ${list(first, "개")}에 각각 변화를 적용하고 한 조각의 크기가 두 번 다 맞는지 확인한다.`,
        `(나)가 처음 $${first[0]}$조각인 경우에 처음과 나중의 단위분수를 바르게 쓴다.`,
        `나중의 ${list(
          first.map((n) => n + changeNa),
          "개",
        )}에서 거꾸로 계산해 대응하는 처음의 단위분수를 확인한다.`,
        `나중에 두 종이가 모두 $${nextGa}$조각이 되어 크기가 같은 경우까지 넣는다.`,
      ),
    ],
  };
}

export const piecesFamily = third({
  id: "reasoning-g3-unit-fraction-redraw",
  title: "두 색종이를 다시 나눈 뒤 한 조각 비교",
  section: "1-6-5 단위분수의 크기 비교",
  insight:
    "같은 크기의 전체에서 한 조각의 크기와 조각 수의 순서가 반대임을 두 번 이용한다. 다시 나눈 뒤의 조건을 처음 조각 수에 맞게 되돌린다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [a, first, u, wayA, v, wayB, last] = read(
      content,
      /^크기가 같은 색종이 \(가\)와 \(나\)에 각각 선을 그어 똑같이 나누었습니다\. 처음에 \(가\)는 \$([1-9]\d?)\$조각이고 \(나\)의 한 조각이 \(가\)의 한 조각보다 (작았습니다|컸습니다)\. 선을 지운 뒤 \(가\)의 조각 수는 \$([1-9])\$개 (늘리고|줄이고), \(나\)의 조각 수는 \$([1-9])\$개 (늘려|줄여) 각각 다시 똑같이 나누었습니다\. 이번에는 \(나\)의 한 조각이 \(가\)의 한 조각보다 더 (작았습니다|컸습니다)\. \(나\)의 한 조각을 나타내는 단위분수를 처음과 나중 순서로 짝지어 모두 구하고, 다른 짝이 없는 이유를 써 보세요\.$/,
      figure,
    );
    const ga = Number(a),
      later = wayA === "늘리고" ? ga + Number(u) : ga - Number(u);
    if (ga < 2 || later < 2 || first === last)
      throw new Error("서로 다른 두 비교가 필요합니다.");
    // Evaluate both unit portions at each possible starting size. One of
    // the two observations bounds the count because the rankings reverse.
    const pairs: string[] = [];
    for (let n = 2; n <= ga + Number(u) + Number(v); n++) {
      const changed = wayB === "늘려" ? n + Number(v) : n - Number(v);
      if (changed < 2) continue;
      if (first === "작았습니다" ? 1 / n >= 1 / ga : 1 / n <= 1 / ga) continue;
      if (
        last === "작았습니다"
          ? 1 / changed >= 1 / later
          : 1 / changed <= 1 / later
      )
        continue;
      pairs.push(`처음 ${frac(1, n)}, 나중 ${frac(1, changed)}`);
    }
    if (!pairs.length) throw new Error("조각 수가 두 비교와 맞지 않습니다.");
    return pairs.join(" 또는 ");
  },
});
