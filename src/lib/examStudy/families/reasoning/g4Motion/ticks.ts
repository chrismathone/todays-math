import { degrees as deg, range, only } from "../g4Depth/shared";
import { check, mark, read } from "../g4Medium/common";
import { degreeDiff, degreeSum } from "../g4Reach/angles";
import type { ReasoningCase, ReasoningFamily } from "../types";

type Reading = readonly [
  red: number,
  blue: number,
  between: number,
  from: "빨간" | "파란" | "왼쪽" | "오른쪽",
  toward: boolean,
  steps: number,
  zero: "왼쪽" | "오른쪽",
];
// Red and blue are read from opposite ends. No ordering of them is given.
const readings: readonly Reading[] = [
  [40, 90, 4, "빨간", true, 3, "왼쪽"],
  [102, 126, 7, "파란", true, 5, "오른쪽"],
  [36, 90, 5, "파란", false, 2, "오른쪽"],
  [110, 100, 5, "빨간", false, 4, "왼쪽"],
  [48, 104, 6, "빨간", true, 9, "오른쪽"],
  [108, 108, 2, "파란", true, 4, "왼쪽"],
  [63, 78, 12, "파란", false, 4, "왼쪽"],
  [105, 120, 2, "빨간", false, 2, "오른쪽"],
  [30, 94, 27, "왼쪽", true, 8, "왼쪽"],
  [144, 126, 9, "오른쪽", true, 3, "오른쪽"],
  [66, 54, 9, "왼쪽", false, 4, "오른쪽"],
  [140, 100, 5, "오른쪽", false, 2, "왼쪽"],
];

function make([
  red,
  blue,
  between,
  from,
  toward,
  steps,
  zero,
]: Reading): ReasoningCase {
  const blueLeft = 180 - blue,
    redFirst = red < blueLeft;
  const low = Math.min(blueLeft, red),
    high = Math.max(blueLeft, red);
  const distance = high - low,
    intervals = between + 1,
    unit = distance / intervals;
  const fromRed =
    from === "빨간" ||
    (from === "왼쪽" && redFirst) ||
    (from === "오른쪽" && !redFirst);
  const origin = fromRed ? red : blueLeft;
  const moveRight = (origin === low) === toward;
  const amount = steps * unit;
  const green = moveRight ? origin + amount : origin - amount;
  const angle = zero === "왼쪽" ? green : 180 - green;
  const answer = deg(angle);
  const direction = toward ? "다른 색 금 쪽" : "다른 색 금과 반대쪽";
  const start = from.endsWith("쪽") ? `두 금 중 ${from} 금` : `${from} 금`;
  const move = moveRight ? "오른쪽" : "왼쪽";
  const verify = moveRight
    ? degreeDiff(green, amount)
    : degreeSum(green, amount);
  check(
    Number.isInteger(unit) &&
      !(180 % unit) &&
      green > 0 &&
      green < 180 &&
      green !== 90 &&
      green !== red &&
      green !== blueLeft,
  );
  return {
    parameters: { red, blue, between, from, toward, steps, zero },
    branch: redFirst ? "빨간 금이 왼쪽" : "파란 금이 왼쪽",
    content: `반원 각도기에 양 끝을 포함하여 같은 간격으로 굵은 금을 긋고 그중 두 금에 색을 칠했다. 왼쪽 $0$에서 읽은 빨간 금은 ${deg(red)}, 오른쪽 $0$에서 읽은 파란 금은 ${deg(blue)}이다. 그 사이에 굵은 금이 ${between}개 더 있다.\n\n굵은 금 한 간격을 한 칸으로 하여 ${start}에서 ${direction}으로 ${steps}칸 간 곳에 초록색 점을 찍었다. 각도기의 중심에 꼭짓점을 맞추고 한 변은 ${zero} $0$에, 다른 변은 초록색 점에 맞춘 각의 크기를 구하고 이유를 설명하시오.`,
    answer,
    steps: [
      `반원의 양 끝에서 같은 금까지 잰 두 각을 붙이면 ${deg(180)}가 된다. 두 금의 자리를 비교하려면 같은 쪽의 $0$에서 읽은 값으로 바꾸어야 한다.`,
      `왼쪽 $0$에서 읽으면 파란 금은 ${degreeDiff(180, blue)}이고 빨간 금은 ${deg(red)}이다. ${deg(low)}가 ${deg(high)}보다 작으므로 ${redFirst ? "빨간" : "파란"} 금이 왼쪽에 있다.`,
      `두 금 사이는 ${degreeDiff(high, low)}이다. 사이의 금 ${between}개를 지나 끝의 금까지 가므로 간격은 $${between}+1=${intervals}$칸이다. 따라서 한 칸의 크기는 $${distance}^\\circ\\div${intervals}=${unit}^\\circ$이다.`,
      `${start}은 왼쪽에서 읽으면 ${deg(origin)}인 금이다. 여기서 ${direction}은 ${move}이다. ${steps}칸은 $${unit}^\\circ\\times${steps}=${amount}^\\circ$이다.`,
      `왼쪽을 기준으로 ${move}으로 갈수록 눈금이 ${moveRight ? "커지" : "작아지"}므로 초록색 점은 ${moveRight ? degreeSum(origin, amount) : degreeDiff(origin, amount)}이다.${toward && steps > intervals ? ` ${steps}칸이 두 금 사이의 ${intervals}칸보다 많아 다른 금을 지나간다.` : ""}`,
      `초록색 점에서 온 만큼 되짚으면 ${verify}로 출발한 금에 닿는다. 두 금 사이도 $${unit}^\\circ\\times${intervals}=${distance}^\\circ$이고 파란 금을 오른쪽에서 읽으면 ${degreeDiff(180, blueLeft)}로 맞는다.`,
      `한 변이 ${zero} $0$에 있으므로 ${zero === "왼쪽" ? "왼쪽에서 구한 눈금을 그대로 읽는다" : `오른쪽에서 이어지는 눈금 ${degreeDiff(180, green)}를 읽는다`}. 따라서 구하는 각의 크기는 ${answer}이다.`,
    ],
    methods: [
      mark(
        `파란 금을 왼쪽에서 읽은 ${deg(blueLeft)}와 ${deg(red)}를 비교하고 금 사이의 ${intervals}칸으로 한 칸이 ${deg(unit)}임을 구했다.`,
        `빨간 금과 파란 금 사이의 각도가 ${deg(distance)}임을 구했다.`,
        `오른쪽을 기준으로 빨간 금을 ${degreeDiff(180, red)}로 바꾸고 파란 금 ${deg(blue)}와의 차를 ${intervals}칸으로 나누었다.`,
        `사이에 있는 금 ${between}개를 그대로 ${between}칸으로 세었다.`,
      ),
      mark(
        `${deg(origin)}인 자리에서 ${move}으로 ${deg(amount)}만큼 옮겨 ${zero}의 $0$에서부터 읽은 각도를 구했다.`,
        `초록색 점까지 옮길 각도가 ${deg(amount)}임을 밝혔다.`,
        `${zero}에서 이어지는 눈금에서 출발한 금의 값 ${deg(zero === "왼쪽" ? origin : 180 - origin)}에 한 칸씩 ${deg(unit)}를 ${steps}번 ${(zero === "왼쪽") === moveRight ? "더했다" : "뺐다"}.`,
        `한 변이 맞닿은 쪽과 반대쪽에서 읽은 ${deg(180 - angle)}를 답으로 썼다.`,
      ),
    ],
  };
}

export const ticks: ReasoningFamily = {
  id: "reasoning-g4-motion-ticks",
  grade: "초4",
  section: "1-2-2 각의 크기 재기",
  difficulty: "심화중",
  title: "각도기의 초록색 점",
  insight:
    "양쪽에서 읽은 두 금의 실제 순서를 찾고, 금의 수와 간격의 수를 구별하여 한 변에 맞춘 쪽에서 초록색 점을 읽는다.",
  cases: readings.map(make),
  solve(content, figure) {
    const [red, blue, between, from, direction, steps, zero] = read(
      content,
      /^반원 각도기에 양 끝을 포함하여 같은 간격으로 굵은 금을 긋고 그중 두 금에 색을 칠했다\. 왼쪽 \$0\$에서 읽은 빨간 금은 \$([1-9]\d{0,2})\^\\circ\$, 오른쪽 \$0\$에서 읽은 파란 금은 \$([1-9]\d{0,2})\^\\circ\$이다\. 그 사이에 굵은 금이 \$([1-9]\d?)\$개 더 있다\.\n\n굵은 금 한 간격을 한 칸으로 하여 (빨간|파란|두 금 중 왼쪽|두 금 중 오른쪽) 금에서 (다른 색 금 쪽|다른 색 금과 반대쪽)으로 \$([1-9]\d?)\$칸 간 곳에 초록색 점을 찍었다\. 각도기의 중심에 꼭짓점을 맞추고 한 변은 (왼쪽|오른쪽) \$0\$에, 다른 변은 초록색 점에 맞춘 각의 크기를 구하고 이유를 설명하시오\.$/,
      figure,
    );
    check(+red < 180 && +blue < 180);
    // Draw every possible whole-degree scale, count the actual marks
    // between colours, then walk the printed number of spaces on that scale.
    const possible: number[] = [];
    for (let spacing = 1; spacing <= 90; spacing++) {
      if (180 % spacing) continue;
      const marks = range(0, 180 / spacing).map((i) => i * spacing);
      const r = marks.indexOf(+red),
        b = marks.findIndex((x) => 180 - x === +blue);
      if (r < 0 || b < 0 || Math.abs(r - b) !== +between + 1) continue;
      const start =
        from === "빨간"
          ? r
          : from === "파란"
            ? b
            : from.endsWith("왼쪽")
              ? Math.min(r, b)
              : Math.max(r, b);
      const next = start === r ? b : r;
      let at = start;
      for (let step = 0; step < +steps; step++)
        at += (direction.endsWith("반대쪽") ? -1 : 1) * Math.sign(next - start);
      if (at <= 0 || at >= marks.length - 1 || at === next) continue;
      possible.push((zero === "왼쪽" ? marks : marks.reverse())[at]);
    }
    return deg(only(possible));
  },
};
