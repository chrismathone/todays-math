import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { fraction } from "../middle/shared";
import { readGivens } from "./readGivens";

function prompt(total: number, red: number, blue: number) {
  return `번호가 서로 다른 추첨권 $${total}$장 중 $${red}$장에는 빨간 표지를 붙이고 $${blue}$장에는 파란 표지를 붙인다. 한 장에 두 색을 모두 붙여도 되고, 어느 색도 붙이지 않아도 된다. 각 추첨권이 뽑힐 가능성이 같도록 한 장을 뽑는다. 표지가 딱 한 색 붙은 추첨권을 뽑을 확률의 최솟값과 최댓값을 구하고, 각 값이 되는 표지 붙이기 방법을 설명하시오.`;
}

function answerFor(minimum: number, maximum: number, total: number) {
  return `최솟값 $${fraction(minimum, total)}$, 최댓값 $${fraction(maximum, total)}$`;
}

function make(total: number, red: number, blue: number) {
  const sum = red + blue;
  const lower = Math.max(0, sum - total);
  const upper = Math.min(red, blue);
  const minimum = sum - 2 * upper;
  const maximum = sum - 2 * lower;
  const answer = answerFor(minimum, maximum, total);
  return {
    parameters: { total, red, blue },
    branch:
      sum > total
        ? "일부 겹침이 반드시 필요함"
        : sum === total
          ? "두 표지 수의 합이 추첨권 수와 같음"
          : "어느 표지도 없는 추첨권을 남길 수 있음",
    content: prompt(total, red, blue),
    ...response(
      answer,
      "전체 추첨권의 수는 그대로이므로 표지가 딱 한 색 붙은 추첨권 수를 가장 작게 또는 크게 만드는 배치를 찾으면 된다.",
      mark(
        `두 색이 모두 붙은 추첨권이 $x$장이라면 빨강만 있는 것은 $${red}-x$장, 파랑만 있는 것은 $${blue}-x$장이다. 따라서 딱 한 색인 추첨권은 $${sum}-2x$장이다. $x$가 커질수록 딱 한 색인 추첨권의 수는 줄어든다.`,
        "한 색만 붙은 두 부류를 구별하고 두 색이 겹친 추첨권을 따로 세었다.",
        "색으로 나뉜 네 부류를 표에 놓아 딱 한 색인 두 부류의 합을 나타내도 된다.",
        "빨간 표지 수와 파란 표지 수를 그대로 더했다.",
      ),
      mark(
        `두 색인 추첨권 수는 표지 수가 적은 색의 $${upper}$장보다 클 수 없다. 표지 수가 적은 색의 표지를 다른 색의 표지가 붙은 추첨권에만 붙이면 $x=${upper}$가 가능하다. 이때 딱 한 색인 추첨권은 $${sum}-2\\times${upper}=${minimum}$장으로 가장 적다.`,
        "두 색이 붙은 추첨권의 최대 개수를 맞게 찾았다.",
        "표지 수가 적은 색에서 한 색인 추첨권을 하나도 남기지 않는 배치를 찾아도 된다.",
        "표지 수가 더 큰 쪽의 개수를 두 색인 추첨권의 최대 개수로 보았다.",
      ),
      mark(
        `표지가 하나라도 붙은 추첨권은 $${sum}-x$장이며 전체 $${total}$장을 넘을 수 없다. ${lower === 0 ? `두 색의 표지를 서로 다른 추첨권에 붙일 수 있으므로 $x$의 최솟값은 $0$이다.` : `그러므로 $x\\ge ${sum}-${total}=${lower}$이다. 빨간 표지를 먼저 붙이고 파란 표지를 빨간 표지가 없는 추첨권 $${total - red}$장에 모두 붙이면, 남은 파란 표지 $${lower}$장만 겹치므로 이 값이 가능하다.`} 이때 딱 한 색인 추첨권은 $${sum}-2\\times${lower}=${maximum}$장으로 가장 많다.`,
        "표지가 붙은 추첨권 수가 전체 추첨권 수를 넘지 않는다는 조건을 이용했다.",
        "파란 표지를 먼저 붙인 뒤 빨간 표지를 빈 추첨권에 가능한 한 많이 붙여도 된다.",
        "표지 수가 전체 추첨권 수를 넘는 경우에도 두 색을 모두 떼어 놓을 수 있다고 보았다.",
      ),
      `각 추첨권은 뽑힐 가능성이 같다. 같은 분모 $${total}$로 딱 한 색인 추첨권 수를 나누므로 구하는 확률은 ${answer}이다.`,
    ),
  };
}

export const twoLabelProbabilityBounds = written({
  id: "reasoning-m2-lower-two-label-probability-bounds",
  section: "확률의 뜻과 성질",
  grade: "중2",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-09-01-c4", "m2-09-01-c7"],
  title: "표지 배치에 따라 바뀌는 확률의 범위",
  insight:
    "두 색이 겹친 추첨권을 하나 늘릴 때마다 딱 한 색인 추첨권은 두 장 줄어든다. 겹침의 양 끝이 실제로 가능한지 확인하고 같은 분모로 확률을 구한다.",
  cases: range(0, 4).flatMap((i) => {
    const total = 12 + i;
    const red = 4 + (i % 3);
    return [-2, 0, 2].map((gap) => make(total, red, total - red + gap));
  }),
  inspect(content) {
    const [total, red, blue] = readGivens(content, prompt);
    requireCondition(
      total > 0 &&
        total <= 100 &&
        red > 0 &&
        red <= total &&
        blue > 0 &&
        blue <= total,
    );
    const candidates = [];
    // Each quadruple can be assigned to distinct physical tickets in order.
    for (const redOnly of range(0, red)) {
      for (const blueOnly of range(0, blue)) {
        const both = red - redOnly;
        if (blueOnly + both !== blue || redOnly + blueOnly + both > total)
          continue;
        candidates.push({ either: redOnly + blueOnly, both });
      }
    }
    const minimum = Math.min(...candidates.map((c) => c.either));
    const maximum = Math.max(...candidates.map((c) => c.either));
    return {
      answer: answerFor(minimum, maximum, total),
      methods: [
        [`$${red + blue}-2x$장`, "줄어든다"],
        [
          `$x=${candidates.find((c) => c.either === minimum)!.both}$`,
          `=${minimum}$장`,
        ],
        ["넘을 수 없다", `=${maximum}$장`],
      ],
    };
  },
});
