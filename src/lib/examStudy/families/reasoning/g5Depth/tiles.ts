import type { ReasoningCase } from "../types";
import { fifth, list, divisors, read, mark } from "./common";
const facts = [
  [18, 12],
  [24, 16],
  [30, 12],
  [70, 30],
  [32, 24],
  [40, 16],
  [36, 24],
  [48, 18],
  [45, 30],
  [54, 24],
  [60, 18],
  [50, 30],
];
function make([width, height]: number[]): ReasoningCase {
  const common = divisors(height).filter((n) => width % n === 0);
  const table = common
    .slice()
    .reverse()
    .map((side) => {
      const w = width / side,
        h = height / side,
        total = w * h,
        inner = (w - 2) * (h - 2),
        border = total - inner;
      return { w, h, total, inner, border, side };
    });
  const first = table.findIndex((t) => t.inner > t.border);
  const { side, border, inner, total, w, h } = table[first];
  const answer = `한 변 $${side}$ cm, 흰색 $${inner}$장, 파란색 $${border}$장`;
  if (first <= 0 || table.some((t) => t.h < 2)) throw Error("색 조건 무관");
  return {
    parameters: { width, height },
    branch: first === 1 ? "skip-largest" : "skip-several",
    content: `가로 $${width}$ cm, 세로 $${height}$ cm인 직사각형 판을 크기가 모두 같은 정사각형 타일로 빈틈없이 덮으려고 한다. 타일 한 변의 길이는 cm 단위로 자연수이다. 타일의 변을 판의 변과 나란히 놓고 타일을 자르거나 겹치지 않는다.\n\n한 변이라도 판의 가장자리에 놓인 타일은 파란색, 나머지는 흰색으로 한다. 흰색 타일을 파란색 타일보다 더 많이 쓰면서 타일을 가장 크게 만들 때, 타일 한 변의 길이와 색깔별 타일 수를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `가로와 세로의 양 끝에 빈틈이 없어야 하므로 타일 한 변의 길이로 $${width}$와 $${height}$이 모두 나누어떨어져야 한다. 거꾸로 두 수의 공약수를 쓰면 가로와 세로에 각각 타일이 꼭 맞는다.`,
      `$${height}$의 약수는 ${list(divisors(height))}이다. 이 중 $${width}$도 나누어떨어지게 하는 수만 남기면 ${list(common)}이다. 큰 것부터 차례로 두 색의 수를 비교한다.`,
      "파란색은 맨 위와 맨 아래의 두 줄, 맨 왼쪽과 맨 오른쪽의 두 줄에 놓인다. 가장자리의 네 줄을 따로 더하면 모서리에 놓인 타일을 두 번 세게 된다.",
      "흰색만 남기려면 양쪽 끝을 한 줄씩 빼면 된다. 가로와 세로의 타일 수에서 각각 두 개를 뺀 뒤 두 수를 곱하면 흰색 타일 수이고, 전체에서 이를 빼면 파란색 타일 수이다.",
      ...table
        .slice(0, first + 1)
        .map(
          (t) =>
            `한 변이 $${t.side}$ cm이면 가로 $${width}\\div ${t.side}=${t.w}$(장), 세로 $${height}\\div ${t.side}=${t.h}$(장)이다. 흰색은 $(${t.w}-2)\\times (${t.h}-2)=${t.inner}$(장)이고 파란색은 $${t.w}\\times ${t.h}-${t.inner}=${t.border}$(장)이다. ${t.inner > t.border ? "흰색이 더 많다." : t.inner === t.border ? "두 색의 수가 같아 조건에 맞지 않는다." : "흰색이 더 적어 조건에 맞지 않는다."}`,
        ),
      `$${side}$ cm보다 큰 공약수는 모두 확인했다. 이때 파란색 타일을 직접 세어도 위아래 두 줄은 $${w}\\times 2=${2 * w}$(장), 양옆에서 모서리를 뺀 나머지는 $(${h}-2)\\times 2=${(h - 2) * 2}$(장)이므로 모두 $${2 * w}+${(h - 2) * 2}=${border}$(장)이다.`,
      `두 색을 합하면 $${inner}+${border}=${total}$(장)으로 판을 덮는 타일 전체와 같다. 따라서 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가로, 세로에 타일이 꼭 맞는 조건을 공약수로 해석해 ${list(common)}을 찾는다.`,
        "최대공약수를 한 가지 후보로 제시한다.",
        "가로와 세로를 모두 자투리 없이 나눌 수 있는 길이를 하나씩 시험한다.",
        "가장자리의 색 조건을 확인하지 않고 최대공약수를 그대로 답으로 쓴다.",
      ),
      mark(
        `가로, 세로에서 두 줄씩 빼어 $${side}$ cm일 때 흰색 $${inner}$장과 파란색 $${border}$장을 구한다.`,
        "전체 타일 수와 안쪽의 가로 또는 세로의 타일 수를 구한다.",
        "테두리 네 줄을 센 뒤 네 모서리의 중복을 뺀다.",
        "모서리 타일을 두 번 센다.",
      ),
      mark(
        `$${side}$보다 큰 공약수에서 흰색이 더 많지 않음을 빠짐없이 확인한다.`,
        `$${side}$일 때 흰색이 더 많다는 사실만 보인다.`,
        "공약수별로 전체 타일 수와 흰색 타일 수의 두 배를 비교한다.",
        "두 색의 장수가 같은 경우도 허용한다.",
      ),
    ],
  };
}
export const tileFamily = fifth({
  id: "reasoning-g5-border-tiles",
  section: "1-2-3 공약수와 최대공약수",
  title: "가장자리 타일의 색과 가장 큰 한 변",
  insight:
    "두 길이의 최대공약수가 색의 조건을 만족하지 않는다는 점을 발견하고 테두리 중복을 피하며 가장 큰 가능한 공약수를 증명한다.",
  cases: facts.map(make),
  solve(content, figure) {
    const [w, h] = read(
      content,
      /^가로 \$([1-9]\d?)\$ cm, 세로 \$([1-9]\d?)\$ cm인 직사각형 판을 크기가 모두 같은 정사각형 타일로 빈틈없이 덮으려고 한다\. 타일 한 변의 길이는 cm 단위로 자연수이다\. 타일의 변을 판의 변과 나란히 놓고 타일을 자르거나 겹치지 않는다\.\n\n한 변이라도 판의 가장자리에 놓인 타일은 파란색, 나머지는 흰색으로 한다\. 흰색 타일을 파란색 타일보다 더 많이 쓰면서 타일을 가장 크게 만들 때, 타일 한 변의 길이와 색깔별 타일 수를 구하고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    let best = "";
    for (let s = 1; s <= Math.min(w, h); s++) {
      if (w % s || h % s) continue;
      let white = 0,
        blue = 0;
      for (let x = 0; x < w; x += s)
        for (let y = 0; y < h; y += s) {
          if (x === 0 || y === 0 || x + s === w || y + s === h) blue++;
          else white++;
        }
      if (white > blue)
        best = `한 변 $${s}$ cm, 흰색 $${white}$장, 파란색 $${blue}$장`;
    }
    if (!best) throw Error("덮을 수 없는 판입니다.");
    return best;
  },
});
