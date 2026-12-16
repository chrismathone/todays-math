import { advanced } from "../m1Bridge/advanced";
import { mark, read } from "../m1Medium/shared";
import { gcd } from "../middle/shared";
import type { ReasoningCase } from "../types";

const ratio = (n: number, d: number) =>
  d === 1 ? `${n}` : `${n < 0 ? "-" : ""}\\frac{${Math.abs(n)}}{${d}}`;
const graphs = (limit: number, sign: number, heights: readonly number[]) =>
  heights
    .map((height) => {
      const divisor = gcd(limit, height);
      return `$y=${ratio((sign * height) / divisor, limit / divisor)}x$`;
    })
    .join(", ");

function examine(limit: number, added: number) {
  const possible = Array.from({ length: gcd(limit, added) }, (_, i) => i + 1)
    .filter((d) => limit % d === 0 && added % d === 0)
    .map((d) => ({ d, height: added + d, actual: gcd(limit, added + d) }));
  return {
    possible,
    heights: possible
      .filter(({ d, actual }) => d === actual)
      .map(({ height }) => height),
  };
}

function make(limit: number, added: number, sign: number): ReasoningCase {
  const { possible, heights } = examine(limit, added);
  const total = limit + added;
  const answer = graphs(limit, sign, heights);
  const signWord = sign > 0 ? "양수" : "음수";
  const records = possible
    .map(
      ({ d, height, actual }) =>
        `$d=${d}$이면 $h=${height}$이고 $${limit}$과 $${height}$의 최대공약수는 $${actual}$이므로 ${actual === d ? "조건에 맞는다" : "겹치는 점 수가 달라 제외한다"}.`,
    )
    .join(" ");
  return {
    parameters: { limit, total, sign },
    branch: sign > 0 ? "양의 비례상수" : "음의 비례상수",
    content: `정비례 그래프 $y=ax$에서 $0<x\\le ${limit}$인 점만 살핀다. $x$좌표가 정수인 점에 가 표시를 하고, $y$좌표가 정수인 점에 나 표시를 한다. 한 점에 두 표시가 있더라도 표시한 점은 한 개로 센다. 표시한 점은 모두 $${total}$개이며, 그중 $x=${limit}$인 점에는 두 표시가 모두 있다. 이 점의 $y$좌표가 ${signWord}일 때, 가능한 정비례식을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `$x=${limit}$인 점의 $y$좌표는 $0$이 아닌 정수이다. 그 절댓값을 $h$라 하면 $x$가 $0$에서 $${limit}$까지 변할 때 세로좌표의 절댓값은 $0$에서 $h$까지 변한다. 그 사이와 오른쪽 끝에서 가 표시가 있는 점은 $${limit}$개이고, 나 표시가 있는 점은 세로좌표의 절댓값이 $1$부터 $h$까지인 $h$개이다.`,
      `두 표시가 겹치는 점 수를 $d$라 하면, 표시한 점의 수는 $${limit}+h-d=${total}$이다. 가 표시만으로 센 수보다 $${added}$개가 늘었으므로 $h=d+${added}$이다.`,
      `비례상수의 절댓값은 $\\frac{h}{${limit}}$이다. $h$와 $${limit}$의 최대공약수를 $g$라 하면 이 분수를 약분한 분모는 $${limit}\\div g$이다. 분자와 분모가 서로소이므로 정수인 가로좌표에 이 비례상수를 곱해 정수가 되려면 가로좌표가 이 분모의 배수여야 한다. $1$부터 $${limit}$까지 그 배수는 $g$개이므로 실제로는 $d=g$이다.`,
      `따라서 $d$는 $${limit}$과 $h$를 나누며, 두 수 $h$와 $d$의 차인 $${added}$도 나눈다. $${limit}$과 $${added}$의 공약수인 ${possible.map(({ d }) => `$${d}$`).join(", ")}가 $d$의 후보 전부이다. 후보마다 $h$를 구하고 최대공약수가 실제로 $d$인지 확인한다.`,
      records,
      `조건을 통과한 세로좌표 절댓값은 ${heights.map((height) => `$${height}$`).join(", ")}이다. $x=${limit}$에서 세로좌표가 ${signWord}인 점을 지나는 그래프이므로 비례상수도 ${signWord}이다. 각 후보에서 두 표시를 세면 $${total}$개가 되고 끝의 점에는 두 표시가 모두 있다. 따라서 가능한 정비례식은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `끝점의 세로좌표 절댓값 $h$에서 나 표시가 $h$개임을 얻고, 겹치는 점을 한 번 빼서 $h=d+${added}$임을 설명했다.`,
        "가 표시가 있는 점과 나 표시가 있는 점을 각각 몇 개 세는지 바르게 나타냈다.",
        "가 표시가 이미 있는 점에 붙은 나 표시를 빼면 새로 세는 점이 몇 개인지 이용했다.",
        "표시가 두 개인 점을 두 번 세었다.",
      ),
      mark(
        `약분한 비례상수로 두 표시가 겹치는 가로좌표가 약분한 분모의 배수임을 밝혀, $d$가 $${limit}$과 $h$의 최대공약수와 같음을 보였다.`,
        "겹치는 점은 가로좌표와 세로좌표가 모두 정수인 점임을 알아냈다.",
        "두 좌표의 비를 가장 작은 자연수의 비로 나타내고 그 정수배를 세었다.",
        "약분하기 전 분모의 배수로만 가로좌표를 골랐다.",
      ),
      mark(
        `$d$가 $${limit}$과 $${added}$의 공약수임을 보이고, 모든 후보에서 $h=d+${added}$를 넣어 실제 최대공약수와 비교했다.`,
        "겹치는 점 수가 두 수의 공약수여야 함을 찾거나 한 후보의 최대공약수를 확인했다.",
        `겹치는 점 수가 $1$ 이상 $${limit}$ 이하이므로 그 범위의 모든 $h$에서 표시 수를 검사했다.`,
        "공약수를 전부 남기고 실제 최대공약수인지 확인하지 않았다.",
      ),
      mark(
        `조건을 통과한 모든 높이에 ${signWord} 부호를 반영하여 가능한 정비례식 ${answer}를 얻었다.`,
        "조건을 통과한 높이 중 하나를 올바른 부호의 정비례식으로 나타냈다.",
        "끝의 점을 각 관계식에 대입해 부호를 확인한 뒤 가 표시와 나 표시의 개수를 검산했다.",
        "가로좌표와 세로좌표의 절댓값으로만 비례상수를 쓰고 주어진 부호를 반영하지 않았다.",
      ),
    ],
  };
}

const widths = [8, 10, 12, 14, 15, 16, 18, 20, 21, 24];
const extras = Array.from({ length: 21 }, (_, i) => i + 4);

export const overlappingMarks = advanced({
  id: "reasoning-m1-phase2-overlapping-marks",
  section: "정비례 관계 y=ax의 그래프",
  directSelectionOnly: true,
  prerequisites: ["m1-04-01-c6", "m1-01-03-c2", "m1-01-03-c4"],
  title: "두 표시가 겹치는 점 수로 정비례 그래프 찾기",
  insight:
    "같은 점을 두 번 센 수를 되돌린 뒤, 약분된 비례상수의 분모로 겹치는 점 수를 설명한다. 그 수를 공약수로 좁히되 실제 최대공약수와 같은 경우를 모두 찾아야 한다.",
  cases: widths.flatMap((limit) =>
    extras.flatMap((added) => {
      const { possible, heights } = examine(limit, added);
      return heights.length >= 2 && heights.length < possible.length
        ? [make(limit, added, 1), make(limit, added, -1)]
        : [];
    }),
  ),
  solve(content, figure) {
    const [limit, total, endpoint, signWord] = read(
      content,
      figure,
      /^정비례 그래프 \$y=ax\$에서 \$0<x\\le (\d+)\$인 점만 살핀다\. \$x\$좌표가 정수인 점에 가 표시를 하고, \$y\$좌표가 정수인 점에 나 표시를 한다\. 한 점에 두 표시가 있더라도 표시한 점은 한 개로 센다\. 표시한 점은 모두 \$(\d+)\$개이며, 그중 \$x=(\d+)\$인 점에는 두 표시가 모두 있다\. 이 점의 \$y\$좌표가 (양수|음수)일 때, 가능한 정비례식을 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const x = Number(limit);
    const count = Number(total);
    const extra = count - x;
    if (x !== Number(endpoint) || extra <= 0)
      throw Error("표시 조건을 확인해야 합니다.");
    // At most x B-marks are duplicates, and at least one (the endpoint) is.
    // Count actual B-marks coinciding with A by direct graph substitution.
    const heights: number[] = [];
    for (let h = extra + 1; h <= count; h++) {
      const intersections = Array.from(
        { length: x },
        (_, i) => (i + 1) * h,
      ).filter((numerator) => numerator % x === 0).length;
      if (x + h - intersections === count) heights.push(h);
    }
    if (!heights.length) throw Error("조건에 맞는 정비례식이 없습니다.");
    return graphs(x, signWord === "양수" ? 1 : -1, heights);
  },
});
