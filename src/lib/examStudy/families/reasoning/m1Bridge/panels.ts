import { fraction, tuples } from "../middle/shared";
import { proportionSection, read } from "../m1Depth/shared";
import { mark, medium } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// The perimeter belongs to the whole strip. A legal factor pair for its
// area can put neither, one, or both of its sides along the row of panels.
const givens = [
  [3, 9, 4, 112],
  [3, 6, 8, 80],
  [2, 4, 7, 60],
  [7, 8, 2, 116],
  [4, 6, 2, 98],
  [2, 7, 4, 60],
  [3, 9, 5, 64],
  [4, 8, 3, 70],
  [9, 4, 4, 48],
  [2, 3, 2, 26],
  [6, 2, 5, 46],
  [4, 3, 3, 40],
  [4, 12, 2, 44],
  [5, 6, 3, 66],
  [3, 8, 4, 56],
  [10, 3, 5, 70],
] as const;

function make([a, b, n, perimeter]: (typeof givens)[number]): ReasoningCase {
  const half = perimeter / 2;
  const parts = n * a + b;
  const dx = fraction(half * a, parts);
  const dy = fraction(half * b, parts);
  const direct = (half * a) % parts === 0;
  const area = n * a * b;
  const sums: string[] = [];
  let small = 0;
  let limit = 1;
  for (; limit * limit <= area; limit++) {
    if (area % limit !== 0) continue;
    const other = area / limit;
    sums.push(`$${limit}+${other}=${limit + other}$`);
    if (limit + other === half) small = limit;
  }
  const large = half - small;
  const inverse: number[][] = [];
  const checks: string[] = [];
  for (const width of new Set([small, large])) {
    const x = width / n,
      y = half - width;
    const result = `전체의 가로가 $${width}$이면 $x=${width}\\div ${n}=${fraction(width, n)}$`;
    if (!Number.isInteger(x)) {
      checks.push(`${result}이므로 한 장의 가로가 자연수가 될 수 없다.`);
      continue;
    }
    inverse.push([x, y]);
    checks.push(
      `${result}이고 $y=${half}-${width}=${y}$이다. $${x}\\times ${y}=${a * b}$이고 $2\\times(${n}\\times ${x}+${y})=${perimeter}$이므로 두 조건에 맞는다.`,
    );
  }
  const answer = `정비례 ${direct ? `$(${dx},${dy})$` : "없음"}, 반비례 ${tuples(inverse) || "없음"}`;
  return {
    parameters: { a, b, n, perimeter },
    branch: direct
      ? inverse.length
        ? "두 관계 모두 가능"
        : "두 방향이 모두 탈락"
      : inverse.length === 2
        ? "가로와 세로를 바꾸어도 가능"
        : "반비례 한 쌍만 가능",
    content: `직사각형 도안의 가로와 세로의 길이를 각각 $x\\,\\mathrm{cm}$, $y\\,\\mathrm{cm}$라 한다. 이 도안의 크기를 정할 때 $y$는 $x$에 정비례하거나 반비례한다. 기준 도안에서는 $(x,y)=(${a},${b})$이었다.\n\n이 관계를 따르는 도안을 같은 크기로 $${n}$장 인쇄했다. 이들을 돌리지 않고 세로 변끼리 맞대어 가로로 한 줄에 이어 붙였다. 이렇게 만든 직사각형의 바깥 둘레는 $${perimeter}\\,\\mathrm{cm}$이다. 인쇄한 도안 한 장의 $x$, $y$가 모두 자연수일 때 가능한 $(x,y)$를 두 관계로 나누어 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `바깥 둘레에는 이웃한 두 장이 맞닿는 선분이 들어가지 않는다. 전체의 가로와 세로를 한 번씩 더한 값은 둘레의 절반이므로 $${n}x+y=${perimeter}\\div 2=${half}$이다.`,
      `정비례하면 $y\\div x=${b}\\div ${a}=${fraction(b, a)}$이므로 $x:y=${a}:${b}$이다. 전체의 가로와 세로의 비는 $${n}x:y=(${n}\\times ${a}):${b}=${n * a}:${b}$이다.`,
      `합 $${half}$을 $${n * a}+${b}=${parts}$등분하면 한 장의 가로는 그중 $${a}$몫이므로 $x=${half}\\times\\frac{${a}}{${parts}}=${dx}$이고, 세로는 $y=${half}\\times\\frac{${b}}{${parts}}=${dy}$이다.`,
      direct
        ? `두 값은 모두 자연수이다. $${dy}\\div ${dx}=${fraction(b, a)}$이고 $2\\times(${n}\\times ${dx}+${dy})=${perimeter}$이므로 처음의 비와 바깥 둘레에 맞는다.`
        : `이때 가로 $${dx}$이 자연수가 아니므로 정비례하는 도안은 없다.`,
      `반비례하면 한 장의 넓이를 나타내는 곱은 $xy=${a}\\times ${b}=${a * b}$이다. 따라서 전체의 두 길이는 합이 $${half}$이고 곱이 $${n}\\times ${a * b}=${area}$인 자연수이다.`,
      `두 길이가 모두 $${limit}$ 이상이면 곱은 적어도 $${limit}\\times ${limit}=${limit * limit}$이므로 $${area}$보다 크다. 따라서 $1$부터 $${limit - 1}$까지의 수 중 $${area}$의 약수를 하나씩 짝이 되는 몫과 더하면 빠짐없이 조사할 수 있다.`,
      `각 합은 ${sums.join(", ")}이다. 합이 $${half}$인 두 길이는 $${small}$과 $${large}$뿐이다. ${small === large ? "두 길이가 같아 방향을 바꾸어도 달라지지 않는다." : "어느 쪽이 가로인지에 따라 한 장의 가로가 달라진다."}`,
      ...checks,
      `두 관계에서 가능한 순서쌍을 모두 모으면 답은 ‘${answer}’이다.`,
    ],
    methods: [
      mark(
        `바깥 둘레에서 $${n}x+y=${half}$을 얻고, 정비례일 때의 조건 $x:y=${a}:${b}$에서 $x=${dx}$, $y=${dy}$를 구해 자연수인지 판정했다.`,
        `세로는 한 번만 더하므로 전체의 가로와 세로의 합이 $${n}x+y=${half}$임을 밝혔다.`,
        `$y=\\frac{${b}}{${a}}x$를 둘레의 식에 넣어 $${parts}x=${a * half}$을 풀었다.`,
        `한 장의 둘레를 $${n}$배 하여 맞닿은 세로까지 바깥 둘레에 포함했다.`,
      ),
      mark(
        `반비례일 때 전체 넓이가 $${area}\\,\\mathrm{cm}^2$임을 이용하여 합이 $${half}$인 두 길이를 빠짐없이 찾았다.`,
        `반비례이면 한 장에서 $xy=${a * b}$임을 구했다.`,
        `$${a * b}$의 각 양의 약수를 $x$로 놓고 $y=${a * b}\\div x$를 구하여 $${n}x+y=${half}$인지 대조했다.`,
        `전체의 가로와 세로의 곱을 한 장의 넓이인 $${a * b}$로 놓았다.`,
      ),
      mark(
        `전체의 가로가 될 수 있는 길이를 모두 $${n}$으로 나누어 반비례에서 가능한 순서쌍이 $${inverse.length}$개임을 확인했다.`,
        `전체의 가로가 $${small}$인 경우에 한 장의 가로 $${fraction(small, n)}$를 구했다.`,
        `$1$부터 $${Math.floor((half - 1) / n)}$까지의 모든 자연수 $x$에 대해 $y=${half}-${n}x$와의 곱이 $${a * b}$인지 확인했다.`,
        `전체의 가로가 $${large}$일 때 이를 한 장의 가로로 그대로 사용했다.`,
      ),
    ],
  };
}

export const panels = medium({
  id: "reasoning-m1-bridge-panels",
  section: proportionSection,
  title: "이어 붙인 도안의 바깥 둘레와 비례 관계",
  insight:
    "전체의 가로와 한 장의 가로를 구별한 뒤, 길이의 비가 일정한 경우와 넓이가 일정한 경우에 각각 어느 방향으로 놓아야 한 장의 길이가 자연수가 되는지 따진다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, n, p] = read(
      content,
      figure,
      /^직사각형 도안의 가로와 세로의 길이를 각각 \$x\\,\\mathrm\{cm\}\$, \$y\\,\\mathrm\{cm\}\$라 한다\. 이 도안의 크기를 정할 때 \$y\$는 \$x\$에 정비례하거나 반비례한다\. 기준 도안에서는 \$\(x,y\)=\(([1-9]\d*),([1-9]\d*)\)\$이었다\.\n\n이 관계를 따르는 도안을 같은 크기로 \$([1-9]\d*)\$장 인쇄했다\. 이들을 돌리지 않고 세로 변끼리 맞대어 가로로 한 줄에 이어 붙였다\. 이렇게 만든 직사각형의 바깥 둘레는 \$([1-9]\d*)\\,\\mathrm\{cm\}\$이다\. 인쇄한 도안 한 장의 \$x\$, \$y\$가 모두 자연수일 때 가능한 \$\(x,y\)\$를 두 관계로 나누어 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (n < 2) throw Error("서로 이을 도안이 필요합니다.");
    const sameRatio: number[][] = [],
      sameProduct: number[][] = [];
    // Scan possible widths of ONE panel. No factor pairs or ratio division.
    for (let x = 1; 2 * n * x < p; x++) {
      const y = (p - 2 * n * x) / 2;
      if (!Number.isInteger(y)) continue;
      if (a * y === b * x) sameRatio.push([x, y]);
      if (x * y === a * b) sameProduct.push([x, y]);
    }
    if (!sameRatio.length && !sameProduct.length)
      throw Error("해당하는 도안이 없습니다.");
    return `정비례 ${tuples(sameRatio) || "없음"}, 반비례 ${tuples(sameProduct) || "없음"}`;
  },
});
