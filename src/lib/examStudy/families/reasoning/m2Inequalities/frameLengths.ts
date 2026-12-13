import type { ReasoningCase } from "../types";
import { advanced, integers, less, mark, read, situations } from "./common";

// Fixed base, height, whether x is the longer base, two area bounds with
// their equality rules, required number of lengths and exact/minimum mode.
const frames = [
  [5, 6, true, 36, false, 75, false, 4, true],
  [15, 4, false, 36, false, 54, false, 6, true],
  [8, 6, true, 57, true, 90, false, 7, false],
  [18, 8, false, 92, true, 132, false, 7, false],
  [4, 8, true, 40, false, 84, true, 7, true],
  [16, 6, false, 63, false, 84, true, 7, true],
  [7, 4, true, 32, true, 48, true, 8, true],
  [19, 6, false, 66, true, 96, true, 10, false],
  [6, 8, true, 68, true, 92, false, 6, true],
  [14, 10, false, 90, false, 130, false, 4, false],
  [9, 6, true, 60, false, 93, true, 10, false],
  [21, 4, false, 58, true, 76, false, 5, true],
] as const;
const intro =
  "길이와 넓이의 단위는 각각 $\\mathrm{cm}$, $\\mathrm{cm}^2$이고 $x$, $k$는 자연수이다";
const triangle =
  "또 두 밑변과 길이가 각각 같은 막대 두 개와 길이가 $k$인 막대 한 개로 삼각형을 만들 수 있어야 한다";
const ask = "가능한 $k$를 모두 구하고 그 이유를 설명하시오";
const span = (l: number, h: number) => `${l}\\le k\\le ${h}`;
function answerFor(values: number[]) {
  if (!values.length) throw Error("조건에 맞는 길이가 없습니다.");
  if (values.length > 1 && values.at(-1)! - values[0] === values.length - 1)
    return `$${span(values[0], values.at(-1)!)}$`;
  return values.map((x) => `$k=${x}$`).join(" 또는 ");
}

function make([
  a,
  h,
  long,
  min,
  left,
  max,
  right,
  n,
  exact,
]: (typeof frames)[number]): ReasoningCase {
  const unit = h / 2,
    lower = min / unit - a,
    upper = max / unit - a;
  const l = lower + Number(!left),
    r = upper - Number(!right),
    size = r - l + 1;
  if (
    !Number.isInteger(lower) ||
    !Number.isInteger(upper) ||
    l < 1 ||
    (long ? l <= a : r >= a)
  )
    throw Error("사다리꼴의 두 밑변을 확인하세요.");
  const area = `${min}${less(left)}S${less(right)}${max}`;
  const width = `${l}\\le x\\le ${r}`;
  const cap = long ? Math.min(size, 2 * a - 1) : size;
  if (n > cap) throw Error("두 조건에 맞는 밑변 길이가 부족합니다.");
  const lo = long ? l + n - a : a - r + n,
    hi = r + a - n;
  const edge = r - n + 1;
  const endpoints = exact && n < cap;
  const answer = answerFor(endpoints ? [lo, hi] : integers(lo, hi));
  const steps = [
    `사다리꼴의 넓이는 두 밑변의 길이의 합에 높이를 곱한 뒤 $2$로 나눈 값이다. $${h}\\div 2=${unit}$이므로 $S=${unit}(${a}+x)$이다.`,
    `$${area}$에 대입하고 각 변을 $${unit}$로 나누어 $${a}$를 빼면 $${lower}${less(left)}x${less(right)}${upper}$이다. $x$가 자연수이므로 $${width}$이다.`,
    `이 범위의 수는 모두 $${a}$보다 ${long ? "크다" : "작다"}. 따라서 아랫변이 더 길고 두 밑변을 주어진 높이만큼 떨어진 평행선 위에 놓아 사다리꼴을 그릴 수 있다. 후보는 $${r}-${l}+1=${size}$개이다.`,
    `삼각형의 각 변의 길이는 나머지 두 변의 길이의 합보다 작아야 한다. 세 막대가 일직선이 되면 삼각형을 만들 수 없으므로 등호는 허용되지 않는다.`,
  ];
  if (long) {
    steps.push(
      `$x>${a}$이므로 $${a}<x+k$는 항상 성립한다. 남은 두 조건은 $x<k+${a}$와 $k<x+${a}$이다. 따라서 $k-${a}<x<k+${a}$이다.`,
      `정수로는 $k-${a - 1}\\le x\\le k+${a - 1}$이다. 양 끝을 포함한 정수의 개수는 $${a - 1}\\times 2+1=${2 * a - 1}$이다.`,
      `이 범위와 $${width}$에 공통인 정수가 적어도 $${n}$개여야 한다. 양쪽 범위에 각각 $${n}$개 이상 있으므로 두 범위의 시작과 끝을 서로 비교한다.`,
      `첫 범위의 시작 $k-${a - 1}$에서 $${n - 1}$을 더해도 $${r}$을 넘을 수 없다. 또 $${l}$에서 $${n - 1}$을 더해도 $k+${a - 1}$을 넘을 수 없다.`,
      `이 두 조건이면 두 시작 중 큰 쪽에서 $${n - 1}$을 더해도 어느 끝도 넘지 않는다. 따라서 그 시작부터 연속된 정수 $${n}$개가 실제로 두 범위에 모두 들어간다.`,
      `$k-${a - 1}+${n - 1}\\le ${r}$에서 $k\\le ${hi}$이고 $${l}+${n - 1}\\le k+${a - 1}$에서 $k\\ge ${lo}$이다. 따라서 $${span(lo, hi)}$이다.`,
    );
  } else {
    steps.push(
      `$x<${a}$이므로 $x<${a}+k$는 항상 성립한다. 나머지 두 조건은 $${a}<x+k$와 $k<x+${a}$이다.`,
      `$k$를 고정하면 $x$가 커질수록 두 부등식의 우변이 함께 커진다. 따라서 어떤 후보로 삼각형을 만들 수 있으면 그보다 큰 후보로도 만들 수 있다.`,
      `적어도 $${n}$개가 가능하려면 큰 쪽에서 $${n}$번째인 $x=${r}-${n}+1=${edge}$가 가능해야 한다. 이 값이 안 되면 더 작은 후보도 모두 안 되기 때문이다.`,
      `반대로 $x=${edge}$가 가능하면 $${edge}$부터 $${r}$까지 $${n}$개가 모두 가능하므로 이 한 값에서 두 부등식을 확인하면 충분하다.`,
      `$${a}<${edge}+k$, $k<${edge}+${a}$를 풀면 $${a - edge}<k<${edge + a}$이다. 정수이므로 $${span(lo, hi)}$이다.`,
    );
  }
  if (endpoints) {
    steps.push(
      long
        ? `두 범위에는 각각 $${n + 1}$개 이상이 있다. 같은 비교에서 $${n - 1}$ 대신 $${n}$을 더하면 적어도 $${n + 1}$개가 가능한 조건은 $${span(lo + 1, hi - 1)}$이다.`
        : `큰 쪽에서 $${n + 1}$번째인 $x=${edge - 1}$을 대입하면 $${a}<${edge - 1}+k$, $k<${edge - 1}+${a}$이다. 따라서 적어도 $${n + 1}$개가 가능한 범위는 $${span(lo + 1, hi - 1)}$이다.`,
      `정확히 $${n}$개가 되려면 이 안쪽 범위는 제외해야 한다. 남는 양 끝에서는 $${n}$개 이상이면서 $${n + 1}$개 미만이므로 답은 ${answer}이다.`,
    );
  } else {
    steps.push(
      exact
        ? `${size === n ? "사다리꼴" : "삼각형"} 조건만으로도 가능한 $x$는 많아야 $${n}$개이다. 따라서 이 범위에서는 정확히 $${n}$개가 되므로 답은 ${answer}이다.`
        : `이 범위 밖에서는 $${n}$개를 채울 수 없고, 안에서는 $${n}$개보다 더 많아도 된다. 따라서 답은 ${answer}이다.`,
    );
  }
  return {
    parameters: { a, h, long, min, left, max, right, n, exact },
    branch: !exact
      ? "최소 개수 충족"
      : endpoints
        ? "한 개 더 가능한 범위 제외"
        : "가능한 개수의 한계",
    content: `${intro}. 아랫변이 윗변보다 긴 사다리꼴의 윗변과 아랫변의 길이는 차례로 $${long ? a : "x"}$, $${long ? "x" : a}$이고 높이는 $${h}$이다. 넓이 $S$의 조건은 $${area}$이다. ${triangle}. $k$를 고정했을 때 두 조건을 모두 만족하는 $x$가 ${exact ? "정확히" : "적어도"} $${n}$개이다. ${ask}.`,
    answer,
    steps,
    methods: [
      mark(
        `넓이 조건과 밑변의 순서에서 $${width}$와 후보 수 $${size}$개를 구했다.`,
        `넓이를 $S=${unit}(${a}+x)$로 나타냈다.`,
        `밑변이 $1$씩 길어질 때 넓이가 $${unit}$씩 커짐을 이용해 양 끝의 정수 $${l}$, $${r}$을 찾았다.`,
        `넓이 $${min}$에서의 등호를 반대로 읽어 처음 가능한 밑변 길이를 잘못 정했다.`,
      ),
      mark(
        `$x$와 $${a}$의 대소를 이용해 필요한 두 삼각형 부등식을 등호 없이 썼다.`,
        `$k<x+${a}$가 필요함을 적었다.`,
        `가장 긴 막대가 $k$인 경우와 $${long ? "x" : a}$인 경우로 나누어 각각 다른 두 길이의 합과 비교했다.`,
        `$k=x+${a}$인 경우도 삼각형이 된다고 보았다.`,
      ),
      mark(
        `${long ? "공통인 연속 정수의 양 끝을 비교하여" : "큰 쪽부터 세어 처음 필요한 길이를 찾아"} 적어도 $${n}$개인 조건이 $${span(lo, hi)}$임을 양쪽 방향으로 설명했다.`,
        long
          ? `$${l}+${n - 1}\\le k+${a - 1}$에서 $k\\ge ${lo}$를 얻었다.`
          : `큰 쪽에서 $${n}$번째 길이 $${edge}$를 구했다.`,
        `$${l}$부터 $${r}$까지 각 길이에 대해 가능한 정수 $k$의 범위를 수직선에 겹쳐 $${n}$번 이상 덮인 부분을 찾았다.`,
        `겹치는 범위의 정수 개수를 셀 때 양 끝의 차에 $1$을 더하지 않았다.`,
      ),
      mark(
        exact
          ? endpoints
            ? `적어도 $${n + 1}$개가 되는 범위를 빼고 두 끝만 남겼다.`
            : `최대 개수가 $${n}$개라서 더 제외할 값이 없음을 밝혔다.`
          : `$${n}$개 이상이라는 조건에 맞게 양 끝과 그 사이 전체를 포함하고 바깥을 배제했다.`,
        `$k=${lo}$에서 가능한 $x$가 $${n}$개임을 확인했다.`,
        `각 $k$에서 $${width}$에 속하는 길이 중 삼각형을 만드는 개수를 세어 최종 조건과 대조했다.`,
        endpoints
          ? `$k=${lo + 1}$에서 $${n + 1}$개 이상이 되는데도 포함했다.`
          : `$k=${lo + 1}$도 가능한데 양 끝값만 답으로 적었다.`,
      ),
    ],
  };
}

export const frameLengths = advanced({
  id: "reasoning-m2-inequalities-frame-lengths",
  section: situations,
  title: "사다리꼴의 넓이와 삼각형을 만드는 막대의 길이",
  insight:
    "넓이로 정한 정수 범위에서 삼각형을 얼마나 많이 만들 수 있는지 거꾸로 따진다. 정확히 정해진 개수만 허용할 때는 한 개를 더 만들 수 있는지도 확인해야 한다.",
  cases: frames.map(make),
  solve(content, figure) {
    const [, [top, bottom, height], [min, left, right, max], , [mode, count]] =
      read(
        content,
        figure,
        intro,
        /아랫변이 윗변보다 긴 사다리꼴의 윗변과 아랫변의 길이는 차례로 \$(x|[1-9]\d?)\$, \$(x|[1-9]\d?)\$이고 높이는 \$([1-9]\d?)\$이다/,
        /넓이 \$S\$의 조건은 \$([1-9]\d{0,2})(<|\\le )S(<|\\le )([1-9]\d{0,2})\$이다/,
        triangle,
        /\$k\$를 고정했을 때 두 조건을 모두 만족하는 \$x\$가 (정확히|적어도) \$([1-9]\d?)\$개이다/,
        ask,
      );
    if ((top === "x") === (bottom === "x") || Number(min) >= Number(max))
      throw Error("밑변과 넓이 조건을 확인하세요.");
    const a = Number(top === "x" ? bottom : top);
    // h(a+x) ≤ 2·max and k < a+x bound both searches. Check the
    // longest rod directly, including ties, without using interval counts.
    const bound = Math.floor((2 * Number(max)) / Number(height));
    const counts = new Map<number, number>();
    for (let x = 1; x + a <= bound; x++) {
      if (top === "x" ? x >= a : x <= a) continue;
      const twice = Number(height) * (a + x);
      if (
        twice < 2 * Number(min) + Number(left === "<") ||
        twice > 2 * Number(max) - Number(right === "<")
      )
        continue;
      for (let k = 1; k < a + x; k++) {
        if (2 * Math.max(a, k, x) < a + x + k)
          counts.set(k, (counts.get(k) ?? 0) + 1);
      }
    }
    const values = [...counts]
      .filter(([, num]) =>
        mode === "정확히" ? num === Number(count) : num >= Number(count),
      )
      .map(([k]) => k)
      .sort((x, y) => x - y);
    return answerFor(values);
  },
});
