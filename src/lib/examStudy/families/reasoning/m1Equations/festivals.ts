import { mark, medium, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

// Last year's total, percentage increase and decrease, ratio of the two
// gaps. Changing either rate or the gap multiplier alone can produce a
// different pair of valid whole headcounts in every problem.
const givens = [
  [210, 20, 60, 2],
  [240, 60, 20, 2],
  [440, 50, 25, 3],
  [96, 25, 25, 2],
  [175, 20, 70, 3],
  [225, 10, 60, 3],
  [320, 50, 10, 2],
  [144, 50, 50, 5],
  [78, 25, 50, 2],
  [210, 60, 20, 4],
  [81, 50, 60, 5],
  [99, 40, 50, 4],
  [117, 50, 20, 2],
  [243, 40, 25, 5],
  [385, 30, 60, 3],
] as const;

function make([
  total,
  up,
  down,
  factor,
]: (typeof givens)[number]): ReasoningCase {
  const a = 100 + up,
    b = 100 - down,
    rate = a + b;
  const base = b * total,
    target = 100 * factor * total;
  const trials: string[] = [];
  const pairs: number[][] = [];
  let fractional = false;
  for (const springFirst of [true, false]) {
    const right = springFirst ? target - base : target + base;
    const coefficient = springFirst ? 200 * factor - rate : 200 * factor + rate;
    trials.push(
      springFirst
        ? `지난해 봄에 더 많았다면 지난해 차는 $x-(${total}-x)=x-${total}+x=2x-${total}$이다. 차의 배수 조건에 따라 $${rate}x-${base}=100\\times${factor}(2x-${total})$이다.`
        : `지난해 가을에 더 많았다면 지난해 차는 $(${total}-x)-x=${total}-2x$이다. 따라서 $${rate}x-${base}=100\\times${factor}(${total}-2x)$이다.`,
      springFirst
        ? `오른쪽은 $${100 * factor}(2x-${total})=${100 * factor}\\times2x-${100 * factor}\\times${total}=${200 * factor}x-${target}$이다. 양쪽에서 $${rate}x$를 빼고 $${target}$을 더하면 $(${200 * factor}-${rate})x=${target}-${base}$, 곧 $${coefficient}x=${right}$이다.`
        : `오른쪽은 $${100 * factor}(${total}-2x)=${100 * factor}\\times${total}-${100 * factor}\\times2x=${target}-${200 * factor}x$이다. 양쪽에 $${200 * factor}x$와 $${base}$를 더하면 $(${rate}+${200 * factor})x=${target}+${base}$, 곧 $${coefficient}x=${right}$이다.`,
    );
    if (right % coefficient) {
      trials.push(
        `$${right}=${coefficient}\\times${Math.floor(right / coefficient)}+${right % coefficient}$이므로 나누어떨어지지 않는다. 지난해 봄 입장객 수가 정수가 아니어서 이 경우는 불가능하다.`,
      );
      continue;
    }
    const x = right / coefficient,
      y = total - x;
    const spring = a * x,
      autumn = b * y;
    trials.push(
      `양변을 $${coefficient}$로 나누면 $x=${right}\\div${coefficient}=${x}$이다. 따라서 지난해 가을은 $${total}-${x}=${y}$명이고 $${x}${springFirst ? ">" : "<"}${y}$이므로 가정한 순서와 맞는다.`,
    );
    if (spring % 100) {
      fractional = true;
      trials.push(
        `그러나 올해 봄 입장객 수는 $${a}\\times${x}\\div100=${spring}\\div100=${spring / 100}$이다. 사람 수에 소수 부분이 생기므로 이 경우는 제외한다.`,
      );
      continue;
    }
    const before = Math.abs(x - y),
      after = (spring - autumn) / 100;
    pairs.push([x, y]);
    trials.push(
      `올해 봄은 $${a}\\times${x}\\div100=${spring}\\div100=${spring / 100}$명, 가을은 $${b}\\times${y}\\div100=${autumn}\\div100=${autumn / 100}$명이다. 모두 정수이다.`,
      `지난해 합은 $${x}+${y}=${total}$이고 차는 $${Math.max(x, y)}-${Math.min(x, y)}=${before}$이다. 올해 차는 $${spring / 100}-${autumn / 100}=${after}$이고 $${factor}\\times${before}=${after}$이므로 조건이 맞는다.`,
    );
  }
  pairs.sort(([x], [y]) => x - y);
  const [x, y] = pairs[0];
  const answer = tuples(pairs);
  return {
    parameters: { total, up, down, factor },
    branch:
      pairs.length === 2
        ? "두 순서 모두 가능"
        : fractional
          ? "올해 인원에서 탈락"
          : x > y
            ? "지난해 봄이 더 많음"
            : "지난해 가을이 더 많음",
    content: `지난해 봄 축제와 가을 축제의 입장객 수의 합은 $${total}$명이었다. 지난해에 비해 올해 봄 축제의 입장객 수는 $${up}\\%$ 늘고 가을 축제는 $${down}\\%$ 줄었다. 두 축제의 입장객 수의 차가 지난해의 $${factor}$배가 되었다. 지난해 입장객 수를 봄, 가을 순서로 묶어 가능한 경우를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `올해 가을 입장객 수가 봄보다 많거나 두 계절의 입장객 수가 같다면, 봄에는 늘고 가을에는 줄었으므로 지난해에는 가을에 더 많았고 올해 차는 오히려 작아진다. 차가 $${factor}$배가 되려면 올해는 반드시 봄에 더 많아야 한다. 지난해 두 수가 같았다면 차가 $0$에서 커졌을 것이므로 이 역시 불가능하다.`,
      `지난해 봄에 $x$명이 왔다면 가을에는 $(${total}-x)$명이 왔다. 올해 봄의 인원은 $x+\\frac{${up}}{100}x=\\frac{100+${up}}{100}x=\\frac{${a}}{100}x$이다.`,
      `올해 가을의 인원은 $(${total}-x)-\\frac{${down}}{100}(${total}-x)=\\frac{100-${down}}{100}(${total}-x)=\\frac{${b}}{100}(${total}-x)$이다.`,
      `올해 차에 $100$을 곱하면 $${a}x-${b}(${total}-x)=${a}x-${b}\\times${total}+${b}x=(${a}+${b})x-${base}=${rate}x-${base}$이다. 지난해 어느 쪽이 더 많았는지에 따라 지난해 차를 다르게 나타내야 한다.`,
      ...trials,
      `두 순서를 모두 확인했으므로 가능한 지난해 입장객 수의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `올해 가을이 더 많거나 두 수가 같으면 차가 줄어 $${factor}$배가 될 수 없음을 밝히고 지난해의 두 순서를 나누었다.`,
        `지난해 인원이 같으면 올해 차가 $0$일 수 없음을 밝혔다.`,
        `봄 인원에서 가을 인원을 뺀 값은 늘어난 봄 인원과 줄어든 가을 인원의 합만큼 커지므로, 음수인 채로 절댓값이 $${factor}$배가 될 수 없다고 설명했다.`,
        `봄이 $${up}\\%$ 늘었다는 사실만으로 지난해에도 봄 인원이 더 많았다고 단정했다.`,
      ),
      mark(
        `올해 차의 $100$배를 $${rate}x-${base}$로 나타내고 이 값이 지난해 차의 $${100 * factor}$배임을 이용해 두 식을 풀었다.`,
        `올해 가을의 인원을 $\\frac{${b}}{100}(${total}-x)$로 나타냈다.`,
        `지난해 가을의 인원을 미지수로 두어 봄의 $(100+${up})\\%$와 가을의 $(100-${down})\\%$에 해당하는 인원을 따로 구했다.`,
        `봄에 늘어난 인원을 두 축제 전체의 $${up}\\%$로 보아 $\\frac{${up}}{100}\\times${total}$로 계산했다.`,
      ),
      mark(
        `두 해 모두 정수 인원이 되는 경우만 남기고 ${answer}에서 합과 차의 배수를 확인했다.`,
        `지난해 인원이 $(${x},${y})$일 때 올해 봄의 인원이 $${(a * x) / 100}$명임을 구했다.`,
        `봄의 증가분 $${(up * x) / 100}$명과 가을의 감소분 $${(down * y) / 100}$명처럼 각 변화량을 원래 인원에 반영해 실제 차를 비교했다.`,
        `지난해 봄 인원이 $${x}$명일 때 가을도 그 수를 기준으로 $${down}\\%$를 줄였다.`,
      ),
    ],
  };
}

export const festivals = medium({
  id: "reasoning-m1-equations-festivals",
  section: "일차방정식의 활용(증가와 감소, 원가와 정가)",
  title: "두 축제의 입장객 기록",
  insight:
    "반대 방향으로 변한 두 인원의 차가 커졌다는 사실에서 올해의 대소 관계만 확정한다. 지난해의 두 순서를 각각 가정한 뒤 두 해의 인원이 모두 정수인지 살펴야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [sum, p, q, k] = read(
      content,
      figure,
      /^지난해 봄 축제와 가을 축제의 입장객 수의 합은 \$([1-9]\d{1,2})\$명이었다\. 지난해에 비해 올해 봄 축제의 입장객 수는 \$([1-9]\d?)\\%\$ 늘고 가을 축제는 \$([1-9]\d?)\\%\$ 줄었다\. 두 축제의 입장객 수의 차가 지난해의 \$([2-9])\$배가 되었다\. 지난해 입장객 수를 봄, 가을 순서로 묶어 가능한 경우를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    const candidates: number[][] = [];
    for (let first = 1; first < sum; first++) {
      const second = sum - first;
      const add = (first * p) / 100,
        drop = (second * q) / 100;
      if (
        Number.isInteger(add) &&
        Number.isInteger(drop) &&
        Math.abs(first + add - (second - drop)) === k * Math.abs(first - second)
      )
        candidates.push([first, second]);
    }
    if (!candidates.length) throw Error("인원과 증감률이 맞지 않습니다.");
    return tuples(candidates);
  },
});
