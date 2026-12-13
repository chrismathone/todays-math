import type { ReasoningCase } from "../types";
import { fifth, range, pairs, list, read, requireList, mark } from "./common";
const cases = [
  [3, 4, 50, 60, 120],
  [4, 3, 60, 80, 150],
  [3, 2, 60, 70, 140],
  [2, 3, 70, 90, 170],
  [2, 4, 80, 100, 190],
  [3, 3, 110, 140, 260],
  [3, 4, 110, 120, 220],
  [4, 3, 120, 140, 250],
  [3, 2, 130, 140, 260],
  [2, 4, 130, 160, 280],
  [3, 5, 140, 150, 280],
  [3, 3, 160, 170, 320],
];

function make([red, blue, a, b, total]: number[]): ReasoningCase {
  const high = total > a + b;
  const possible = (t: number, d: number) =>
    range(t - 5, t + 4).filter((k) => k % d === 0);
  const xs = possible(a, red),
    ys = possible(b, blue);
  const lower = total - 5,
    upper = total + 4;
  const all = xs.flatMap((x) => ys.map((y) => [x, y]));
  const good = all.filter(([x, y]) => x + y >= lower && x + y <= upper);
  const answer = pairs(good);
  const comparisons = xs.map((x) => {
    const limit = (high ? lower : upper) - x;
    const fits = ys.filter((y) => (high ? y >= limit : y <= limit));
    return `빨간 단추가 $${x}$개이면 파란 단추는 $${high ? lower : upper}-${x}=${limit}$(개) ${high ? "이상이어야" : "이하여야"} 한다. ${fits.length ? `따라서 ${list(fits)}개가 가능하다.` : "파란 단추의 후보 중 이 조건을 만족하는 수는 없다."}`;
  });
  return {
    parameters: { red, blue, a, b, total },
    branch: high ? "larger-rounded-sum" : "smaller-rounded-sum",
    content: `빨간 단추는 한 봉지에 $${red}$개씩, 파란 단추는 한 봉지에 $${blue}$개씩 남김없이 담았다. 단추 수를 반올림하여 십의 자리까지 나타내니 빨간 단추는 $${a}$개, 파란 단추는 $${b}$개였다.\n\n두 색의 실제 단추 수를 더한 뒤 반올림하여 십의 자리까지 나타내면 $${total}$개이다. 실제 개수를 (빨간 단추 수, 파란 단추 수)의 짝으로 모두 구하고, 각각 반올림한 뒤 더한 값과 다른 까닭을 설명하시오.`,
    answer,
    steps: [
      `각각 반올림한 값을 더하면 $${a}+${b}=${a + b}$이다. 이때 두 수의 일의 자리에서 버리거나 올린 양이 있으므로 실제 개수를 더한 값에 다시 반올림을 적용해야 한다.`,
      `십의 자리까지 반올림할 때 일의 자리 숫자가 $5$이면 올리고 $4$이면 버린다. 따라서 $${a}$가 되는 가장 작은 수는 $${a}-5=${a - 5}$, 가장 큰 수는 $${a}+4=${a + 4}$이다.`,
      `빨간 단추는 이 범위에 있는 $${red}$의 배수이므로 ${list(xs)}개 중 하나이다. 같은 방법으로 파란 단추는 $${b - 5}$개부터 $${b + 4}$개까지 중 $${blue}$의 배수인 ${list(ys)}개 중 하나이다.`,
      `합을 반올림한 값이 $${total}$이므로 실제 합은 $${lower}$ 이상 $${upper}$ 이하이다. ${high ? `가능한 가장 큰 합도 $${xs.at(-1)}+${ys.at(-1)}=${xs.at(-1)! + ys.at(-1)!}$이므로 $${lower}$ 이상인지만 확인하면 된다.` : `가능한 가장 작은 합도 $${xs[0]}+${ys[0]}=${xs[0] + ys[0]}$이므로 $${upper}$ 이하인지만 확인하면 된다.`}`,
      ...comparisons,
      `남은 짝에서 합은 ${good.map(([x, y]) => `$${x}+${y}=${x + y}$`).join(", ")}이다. 모두 반올림하면 $${total}$이 된다. ${high ? "따로 반올림하면 일의 자리 숫자가 각각 $4$ 이하라서 모두 버린다. 두 일의 자리의 합은 $5$ 이상 $8$ 이하이므로 합을 반올림할 때는 십의 자리로 하나 올린다." : "따로 반올림할 때는 두 수의 일의 자리 숫자가 각각 $5$ 이상이어서 십의 자리로 하나씩 올린다. 두 일의 자리의 합은 $10$ 이상 $14$ 이하이므로 먼저 더하면 십이 하나 생기고 남은 일의 자리 숫자는 $4$ 이하라서 버린다."} 그래서 두 방법의 결과가 $10$만큼 다르다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `반올림 결과로 각 색의 실제 범위를 정하고 봉지 수 조건으로 ${list(xs)} 및 ${list(ys)}을 찾는다.`,
        "색별 범위 또는 배수 조건을 확인한다.",
        "봉지 수를 하나씩 늘려 실제 개수를 반올림한 결과로 목록을 작성한다.",
        "범위의 위쪽 끝도 반올림한 값보다 다섯 개까지 크다고 본다.",
      ),
      mark(
        `실제 합의 범위를 $${lower}$부터 $${upper}$까지로 정하고 가능한 각 빨간 단추 수에서 파란 단추 수를 좁힌다.`,
        "합의 범위를 올바르게 찾지만 일부 조합은 조사하지 않는다.",
        "두 후보 목록의 합을 표로 만들어 모두 확인한다.",
        "반올림한 두 수를 더한 값만으로 모순이라고 결론짓는다.",
      ),
      mark(
        `합을 먼저 반올림할 때와 따로 반올림할 때의 차가 생기는 이유를 실제 일의 자리로 밝힌다.`,
        "한 가지 가능한 짝의 합을 반올림해 확인한다.",
        "두 색의 어림값과 실제 값의 차를 더해 반올림의 경계를 넘는지 보인다.",
        "가능한 한 가지 결과가 모든 짝이라고 한다.",
      ),
    ],
  };
}
export const roundedFamily = fifth({
  id: "reasoning-g5-rounded-sum",
  section: "2-1-6 반올림 알아보기와 어림의 활용",
  title: "따로 반올림한 합과 함께 반올림한 합",
  insight:
    "세 개의 어림값이 의미하는 실제 범위와 묶음 조건을 결합하고 합에서 올림이 달라지는 까닭을 설명해야 한다.",
  cases: cases.map(make),
  solve(content, figure) {
    const [r, b, a, c, t] = read(
      content,
      /^빨간 단추는 한 봉지에 \$([2-9])\$개씩, 파란 단추는 한 봉지에 \$([2-9])\$개씩 남김없이 담았다\. 단추 수를 반올림하여 십의 자리까지 나타내니 빨간 단추는 \$([1-9]\d{1,2})\$개, 파란 단추는 \$([1-9]\d{1,2})\$개였다\.\n\n두 색의 실제 단추 수를 더한 뒤 반올림하여 십의 자리까지 나타내면 \$([1-9]\d{1,2})\$개이다\. 실제 개수를 \(빨간 단추 수, 파란 단추 수\)의 짝으로 모두 구하고, 각각 반올림한 뒤 더한 값과 다른 까닭을 설명하시오\.$/,
      figure,
    ).map(Number);
    const round = (n: number) => Math.round(n / 10) * 10;
    const hits: number[][] = [];
    for (let x = r; round(x) <= a; x += r)
      for (let y = b; round(y) <= c; y += b) {
        if (round(x) === a && round(y) === c && round(x + y) === t)
          hits.push([x, y]);
      }
    if (t === a + c) throw Error("어림한 두 합이 같습니다.");
    return pairs(requireList(hits));
  },
});
