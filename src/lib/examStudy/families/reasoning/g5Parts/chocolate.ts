import { lcm } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import {
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  requireList,
  tuple,
} from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import { expand, proper, reduce, type Part } from "./common";

const amounts: Part[] = [
  [1, 3],
  [2, 5],
  [1, 4],
  [2, 7],
  [1, 5],
  [2, 9],
  [3, 8],
  [3, 10],
  [7, 24],
  [5, 18],
  [11, 30],
  [11, 28],
];

function make([n, d]: Part): ReasoningCase {
  const goal = fraction(n, d);
  const unit = (k: number) => fraction(1, k);
  // Show the first impossible denominator at either side. This bounds
  // infinitely many partitions without asking a child to divide by a fraction.
  const low = Math.floor(d / n);
  const high = Math.floor((2 * d) / n) + 1;
  const lower = lcm(low, d);
  const upper = lcm(high, d);
  const equal = low * n === d;
  const choices = range(low + 1, high - 1);
  const hits: number[][] = [];
  const misses: number[] = [];
  const work = choices.map((first) => {
    const base = lcm(d, first);
    const total = n * (base / d);
    const known = base / first;
    const needed = total - known;
    const start = `한 판을 $${first}$조각으로 나누면 $${expand([1, first], base)}$이고 목표는 $${expand([n, d], base)}$이다. 두 분자의 합이 $${total}$이어야 하므로 다른 분자는 $${total}-${known}=${needed}$이다.`;
    if (base % needed === 0) {
      const second = base / needed;
      hits.push([first, second]);
      const restore =
        needed === 1
          ? `다른 한 조각은 $${unit(second)}$`
          : `다른 한 조각은 $${reduce(needed, base)}$`;
      return `${start} ${restore}이므로 다른 판을 $${second}$조각으로 나누면 된다.`;
    }
    misses.push(first);
    const below = Math.floor(base / needed);
    const above = below + 1;
    return `${start} $${needed}\\times${below}=${needed * below}<${base}$, $${needed}\\times${above}=${needed * above}>${base}$이다. 분자가 같으면 분모가 클수록 작으므로 $${unit(below)}=${fraction(needed, needed * below)}>${fraction(needed, base)}>${fraction(needed, needed * above)}=${unit(above)}$이다. $${below}$와 $${above}$ 사이에는 자연수가 없어 이런 한 조각은 만들 수 없다.`;
  });
  const same = hits.some(([p, q]) => p === q);
  const answer = pairs(hits);
  return {
    parameters: { amount: [n, d] },
    branch: same ? "equal-cuts-possible" : "all-unequal",
    content: `크기가 같은 초콜릿 두 판을 각각 여러 조각으로 나누었다. 한 판 안에서는 조각의 크기가 모두 같다. 두 판에서 한 조각씩 꺼내 합했더니 한 판의 $${goal}$만큼이었다.\n\n각 판을 몇 조각으로 나누었는지 두 조각 수를 작은 것부터 짝지어 모두 구하고, 다른 짝은 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `나눈 조각 수가 적은 판의 한 조각이 더 크다. 조각 수가 같으면 한 조각의 크기도 같다. 조각 수가 더 적거나 같은 쪽을 첫째 판으로 정하면 두 번째 조각은 첫 번째 조각보다 클 수 없다.`,
      equal
        ? `첫째 판을 $${low}$조각으로 나누면 한 조각만으로 이미 목표 $${goal}$이 된다. 둘째 판의 한 조각을 더해야 하므로 첫째 판의 조각 수는 $${low}$보다 커야 한다.`
        : `첫째 판을 $${low}$조각으로 나누면 $${expand([1, low], lower)}$이고 목표는 $${expand([n, d], lower)}$이다. $${lower / low}>${n * (lower / d)}$이므로 한 조각만으로도 너무 크다. 조각 수가 더 적어도 불가능하다.`,
      `첫째 판을 $${high}$조각으로 나누면 둘째 판도 적어도 $${high}$조각이므로 두 조각의 합은 커도 $${unit(high)}+${unit(high)}=\\frac{1+1}{${high}}=${fraction(2, high)}$이다.`,
      `$${expand([2, high], upper)}$이고 $${expand([n, d], upper)}$인데 $${2 * (upper / high)}<${n * (upper / d)}$이다. 더 잘게 나누면 더욱 작아져서 첫째 판의 조각 수는 ${list(choices)}만 남는다.`,
      `각 경우에 한 조각과 목표의 분모를 같게 맞춘다. 같은 크기의 조각끼리 더할 때는 분모는 그대로 두고 분자끼리 더하므로 둘째 판의 한 조각이 얼마여야 하는지 알 수 있다.`,
      ...work,
      ...hits.map(([x, y]) => {
        const base = lcm(x, y),
          p = base / x,
          q = base / y;
        const converted =
          x === y
            ? ""
            : `$${expand([1, x], base)}$, $${expand([1, y], base)}$이다. `;
        return `${tuple([x, y])}일 때 ${converted}두 조각의 합은 $${fraction(p, base)}+${fraction(q, base)}=\\frac{${p}+${q}}{${base}}=${reduce(p + q, base)}$로 목표와 같다.`;
      }),
      `첫째 판의 조각 수마다 둘째 판의 한 조각이 정해지고, 한 조각이 같으면 조각 수도 같다. ${same ? "두 판의 조각 수가 같은 경우까지 포함한" : "두 판의 조각 수가 같은 경우는 없으므로"} 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `한 조각과 두 조각의 합을 각각 $${goal}$과 비교하여 첫째 판의 조각 수가 $${low + 1}$부터 $${high - 1}$까지임을 보인다.`,
        `$${low}$조각이나 $${high}$조각 중 한쪽에서만 불가능함을 설명한다.`,
        `둘째 판의 조각을 첫째 판과 같게 할 때의 합을 차례로 적어 $${high}$조각에서 처음으로 부족해짐을 보이고, 한 조각만으로 목표에 닿거나 초과하는 경우도 지운다.`,
        `첫째 판을 $${high}$조각으로 나누고 둘째 판의 조각을 더 크게 잡아 두 판의 순서를 어긴다.`,
      ),
      mark(
        `각 첫 조각을 $${goal}$과 같은 분모로 바꾸어 필요한 둘째 조각을 정하고 $${misses[0]}$조각인 경우처럼 단위분수가 될 수 없는 것을 모두 뺀다.`,
        `${tuple(hits[0])}에서 필요한 둘째 조각 $${unit(hits[0][1])}$을 구하지만 다른 첫째 조각을 다 살피지 않는다.`,
        `첫째 판을 $${misses[0]}$조각으로 나누었을 때 둘째 판을 점점 잘게 나누며 더해 보고 합이 목표를 건너뛰는 이웃한 두 경우를 보인다.`,
        `첫째 판이 $${misses[0]}$조각일 때 분자의 합만 맞추고 둘째 판의 여러 조각을 한 조각처럼 센다.`,
      ),
      mark(
        `${answer}에서 두 단위분수를 더해 $${goal}$이 됨을 확인하고 두 번째 조각 수가 하나씩만 정해짐을 설명한다.`,
        `$${unit(hits[0][0])}$과 $${unit(hits[0][1])}$을 더해 한 짝만 확인한다.`,
        `한 판을 $${lcm(hits[0][0], hits[0][1])}$등분한 것처럼 각 짝마다 같은 크기의 칸을 정해 두 조각을 나란히 채워 확인한다.`,
        same
          ? `두 판을 다르게 나누어야 한다고 생각하여 ${tuple(hits.at(-1)!)}인 경우를 빠뜨린다.`
          : `${tuple(hits[0])}에서 두 수의 순서만 바꾼 짝을 두 번 센다.`,
      ),
    ],
  };
}

export const chocolate = fifth({
  id: "reasoning-g5-parts-chocolate",
  section: "1-5-1 진분수의 덧셈",
  title: "두 판의 초콜릿",
  insight:
    "한 조각을 더해도 모자라는 경계와 한 조각만으로도 너무 큰 경계 사이를 찾고, 합에 필요한 나머지 부분이 한 조각으로 만들어지는지 단위분수 사이에서 판단한다.",
  cases: amounts.map(make),
  solve(text, figure) {
    const [a, b] = read(
      text,
      /^크기가 같은 초콜릿 두 판을 각각 여러 조각으로 나누었다\. 한 판 안에서는 조각의 크기가 모두 같다\. 두 판에서 한 조각씩 꺼내 합했더니 한 판의 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$만큼이었다\.\n\n각 판을 몇 조각으로 나누었는지 두 조각 수를 작은 것부터 짝지어 모두 구하고, 다른 짝은 없는 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    proper(a, b);
    const solutions: number[][] = [];
    // In increasing order of cuts the sum only decreases. Compare the two
    // pieces directly, stopping each search after it drops below the goal.
    for (let x = 2; b * (x + x) >= a * x * x; x++) {
      if (b >= a * x) continue;
      for (let y = x; b * (x + y) >= a * x * y; y++) {
        if (b * (x + y) === a * x * y) solutions.push([x, y]);
      }
    }
    return pairs(requireList(solutions));
  },
});
