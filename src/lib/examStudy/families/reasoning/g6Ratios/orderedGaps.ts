import { gcd } from "@/lib/elementary/math";
import { ratioWork } from "./ratioWork";
import { printed } from "../g6Depth/print";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { numbers, range, readPrompt, requireResults } from "../upper/shared";

type Gaps = [span: number, given: number, from: "첫째" | "둘째"];
const records: Gaps[] = [
  [13, 5, "둘째"],
  [14, 4, "둘째"],
  [17, 5, "둘째"],
  [17, 7, "둘째"],
  [18, 6, "둘째"],
  [19, 11, "둘째"],
  [9, 4, "첫째"],
  [9, 5, "첫째"],
  [10, 4, "첫째"],
  [11, 6, "첫째"],
  [11, 7, "첫째"],
  [13, 5, "첫째"],
];

function orderedGaps([span, given, from]: Gaps): ReasoningCase {
  const middle = from === "둘째";
  const remainder = span - given;
  const lastLeft = middle
    ? Math.floor((remainder - 1) / 2)
    : Math.min(given, remainder) - 1;
  const lefts = range(1, lastLeft);
  const bound = middle
    ? `첫째 수와 넷째 수의 차에서 둘째 수와 셋째 수의 차를 빼면 왼쪽 차와 오른쪽 차의 합은 $${span}-${given}=${remainder}$이다. 왼쪽 차가 $${lastLeft + 1}$ 이상이면 오른쪽 차는 적어도 $${lastLeft + 1}+1=${lastLeft + 2}$이고 합은 $${lastLeft + 1}+${lastLeft + 2}=${2 * lastLeft + 3}>${remainder}$이므로 안 된다.`
    : `첫째 수와 셋째 수의 차가 $${given}$이므로 오른쪽 차는 $${span}-${given}=${remainder}$이다. 왼쪽 차는 오른쪽 차 $${remainder}$보다 작아야 한다. 또 둘째 수가 셋째 수보다 작으므로 왼쪽 차는 $${given}$보다도 작아야 한다. 따라서 왼쪽 차는 많아야 $${Math.min(given, remainder)}-1=${lastLeft}$이다.`;

  const excluded: {
    left: number;
    amount: number;
    copies: number;
    rest: number;
  }[] = [];
  const valid: {
    left: number;
    right: number;
    first: number;
    last: number;
    equation: string;
  }[] = [];
  const work = lefts.flatMap((left) => {
    const across = middle ? left + given : given;
    const right = span - across;
    const copies = right - left,
      amount = across * left;
    const first = Math.floor(amount / copies),
      rest = amount % copies;
    const gaps = middle
      ? `오른쪽 차는 $${remainder}-${left}=${right}$이고 첫째 수와 셋째 수의 차는 $${left}+${given}=${across}$이다.`
      : `첫째 수와 셋째 수의 차가 $${given}$이므로 가운데 차는 $${given}-${left}=${given - left}$이다.`;
    const compare = `왼쪽 차가 $${left}$이면 ${gaps} 첫째 수를 $${right}-${left}=${copies}$번 더한 값은 셋째 수와 첫째 수의 차를 $${left}$번 더한 $${across}\\times${left}=${amount}$이다.`;
    if (rest) {
      excluded.push({ left, amount, copies, rest });
      return [
        `${compare} $${amount}=${copies}\\times${first}+${rest}$이고 $0<${rest}<${copies}$이므로 첫째 수가 자연수가 되지 않는다.`,
      ];
    }
    const second = first + left,
      third = first + across,
      last = first + span;
    const equation = `$${first}:${second}=${third}:${last}$`;
    valid.push({ left, right, first, last, equation });
    return [
      `${compare} 첫째 수는 $${amount}\\div${copies}=${first}$이다. 따라서 둘째 수는 $${first}+${left}=${second}$, 셋째 수는 $${first}+${across}=${third}$, 넷째 수는 $${first}+${span}=${last}$이다.`,
      `$${first}<${second}<${third}<${last}$이고 $${last}-${first}=${span}$, $${third}-${middle ? second : first}=${given}$이다. 양 끝의 곱은 $${first}\\times${last}=${first * last}$, 가운데의 곱은 $${second}\\times${third}=${second * third}$이다. 실제로 ${ratioWork(first, second)}, ${ratioWork(third, last)}이므로 ${equation}이 성립한다.`,
    ];
  });
  const biggest = Math.max(...valid.map((x) => x.last));
  const miss = excluded[0],
    example = valid[0];
  const answer = `가능한 비례식은 ${valid.map((x) => x.equation).join(", ")}이고 넷째 수는 가장 클 때 $${biggest}$`;
  return printed({
    parameters: { span, given, from },
    branch: middle
      ? "두 차의 합에서 범위를 좁히는 경우"
      : "고정된 두 차보다 작은 차를 찾는 경우",
    content: `네 자연수를 왼쪽에서 오른쪽으로 갈수록 커지게 적어 비례식을 만들었다. 첫째 수와 넷째 수의 차는 $${span}$이고, ${from} 수와 셋째 수의 차는 $${given}$이다.\n\n가능한 비례식을 모두 구하시오. 넷째 수가 가장 클 때의 값을 구하고 그보다 큰 값은 될 수 없는 까닭을 설명하시오.`,
    answer,
    steps: [
      `둘째 수에서 첫째 수를 뺀 값을 왼쪽 차, 넷째 수에서 셋째 수를 뺀 값을 오른쪽 차라고 한다. 두 차를 비교하려면 비례식에서 같은 두 곱의 공통 부분을 덜어 내면 된다.`,
      `양 끝의 곱은 첫째 수를 넷째 수만큼 더한 값이고, 가운데의 곱은 셋째 수를 둘째 수만큼 더한 값이다. 비례식의 성질에 따라 두 곱은 같다. 두 곱에서 첫째 수와 셋째 수의 곱을 똑같이 빼도 두 값은 같다.`,
      `양 끝의 곱에서는 첫째 수를 셋째 수만큼 빼므로 첫째 수를 오른쪽 차만큼 더한 값이 남는다. 가운데의 곱에서는 셋째 수를 첫째 수만큼 빼므로 셋째 수를 왼쪽 차만큼 더한 값이 남는다.`,
      `첫째 수가 셋째 수보다 작으므로 같은 값을 만들려면 첫째 수를 더 많이 더해야 한다. 따라서 오른쪽 차가 왼쪽 차보다 크다.`,
      `${bound} 왼쪽 차도 자연수이므로 가능한 값은 ${numbers(lefts)}뿐이다.`,
      `남은 두 값에서 다시 첫째 수를 왼쪽 차만큼씩 뺀다. 한쪽에는 첫째 수가 오른쪽 차에서 왼쪽 차를 뺀 개수만큼 남는다. 다른 쪽은 셋째 수 하나마다 첫째 수를 하나씩 빼면 되므로 셋째 수와 첫째 수의 차가 왼쪽 차만큼 남는다. 이 두 합도 같다.`,
      ...work,
      `왼쪽 차를 정하면 네 수가 한 가지로 정해지거나 첫째 수가 자연수가 되지 않는다. 가능한 차를 모두 확인했고 넷째 수는 ${numbers(valid.map((x) => x.last))}뿐이므로 $${biggest}$보다 클 수 없다.`,
      `따라서 ${answer}이다.`,
    ],

    methods: [
      {
        full: `두 곱에서 첫째 수와 셋째 수의 곱을 빼어 왼쪽 차보다 오른쪽 차가 커야 하는 까닭을 보이고 왼쪽 차를 $1$부터 $${lastLeft}$까지로 제한한다.`,
        partial: `두 곱이 같아야 함을 알고 ${middle ? "왼쪽 차와 오른쪽 차의 합이" : "오른쪽 차가"} $${remainder}$임을 구한다.`,
        alternative: `두 번째 비는 첫 번째 비의 두 항을 같은 배로 키운 것이므로 두 항의 차도 더 커짐을 보이고 $${span}$과 $${given}$을 이용하여 범위를 정한다.`,
        error: `첫째 수와 넷째 수의 차가 $${span}$이라는 이유만으로 왼쪽 차와 오른쪽 차가 같다고 본다.`,
      },
      {
        full: `왼쪽 차가 ${numbers(lefts)}일 때마다 첫째 수가 몇 번 더해진 값인지 찾고, 왼쪽 차가 $${miss.left}$일 때처럼 나머지가 생기는 경우를 제외한다.`,
        partial: `왼쪽 차 $${example.left}$와 오른쪽 차 $${example.right}$를 구하고 첫째 수와 셋째 수를 각각 몇 번 더해야 하는지 알아낸다.`,
        alternative: `왼쪽 차가 $${example.left}$인 경우 첫째 수와 셋째 수의 비가 $${example.left}:${example.right}$가 됨을 보이고, 두 항의 차 $${example.right}-${example.left}=${example.right - example.left}$가 실제 차 $${span - example.right}$가 되도록 몇 배 했는지 구해 첫째 수가 $${span - example.right}\\div${example.right - example.left}\\times${example.left}=${example.first}$임을 밝힌다. 나머지 경우도 이 방법으로 확인한다.`,
        error: `왼쪽 차가 $${miss.left}$일 때 $${miss.amount}$을 $${miss.copies}$로 나눈 나머지 $${miss.rest}$을 무시한다.`,
      },
      {
        full: `네 수의 순서와 두 차, 비율을 확인하고 넷째 수 ${numbers(valid.map((x) => x.last))} 외에는 나올 수 없어 가장 큰 값이 $${biggest}$임을 밝힌다.`,
        partial: `첫째 수가 $${example.first}$인 ${example.equation}을 확인하지만 다른 수가 가능한지 끝까지 검토하지 않는다.`,
        alternative: `첫째 수가 가장 큰 경우에 $${span}$을 더한 넷째 수도 가장 크다는 점으로 비교하고 각 식의 두 비를 간단히 하여 확인한다.`,
        error: `왼쪽 차만 맞추고 ${from} 수와 셋째 수의 차 $${given}$을 검산하지 않는다.`,
      },
    ],
  });
}

export const orderedGapsFamily: ReasoningFamily = {
  id: "reasoning-g6-ratios-ordered-gaps",
  grade: "초6",
  section: "2-4-4 비례식의 성질 알아보기",
  difficulty: "심화상",
  title: "크기순으로 적은 비례식",
  insight:
    "두 곱에서 같은 부분을 빼어 수의 크기 순서가 두 차의 크기까지 정함을 찾아야 한다. 남은 차마다 첫째 수가 자연수인지와 원래 비례식에 맞는지를 모두 확인해야 한다.",
  cases: records.map(orderedGaps),
  solve(content, figure) {
    const [distance, from, detail] = readPrompt(
      content,
      /^네 자연수를 왼쪽에서 오른쪽으로 갈수록 커지게 적어 비례식을 만들었다\. 첫째 수와 넷째 수의 차는 \$([1-9]\d?)\$이고, (첫째|둘째) 수와 셋째 수의 차는 \$([1-9]\d?)\$이다\.\n\n가능한 비례식을 모두 구하시오\. 넷째 수가 가장 클 때의 값을 구하고 그보다 큰 값은 될 수 없는 까닭을 설명하시오\.$/,
      figure,
    );
    const span = Number(distance);
    const result: number[][] = [];
    // Instead of differences, rebuild both sides from a primitive u:v
    // and scales t < s. span = (s - t)v + t(v - u) >= v + t.
    for (let v = 2; v < span; v++) {
      for (let u = 1; u < v; u++) {
        if (gcd(u, v) !== 1) continue;
        for (let t = 1; t <= span - v; t++) {
          const a = t * u,
            b = t * v,
            d = a + span;
          if (d % v) continue;
          const c = (d / v) * u;
          if (b < c && c - (from === "첫째" ? a : b) === Number(detail))
            result.push([a, b, c, d]);
        }
      }
    }
    requireResults(result).sort((x, y) => x[0] - y[0]);
    const equations = result.map(([a, b, c, d]) => `$${a}:${b}=${c}:${d}$`);
    return `가능한 비례식은 ${equations.join(", ")}이고 넷째 수는 가장 클 때 $${result.at(-1)![3]}$`;
  },
};
