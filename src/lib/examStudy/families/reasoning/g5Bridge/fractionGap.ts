import type { ReasoningCase } from "../types";
import {
  fifth,
  list,
  mark,
  pairs,
  range,
  read,
  requireList,
} from "../g5Depth/common";
import { lcm } from "../upper/shared";
import { fraction } from "./common";

type Gap = [first: number, second: number, part: number, whole: number];
const gaps: Gap[] = [
  [6, 9, 1, 3],
  [6, 9, 1, 2],
  [8, 12, 1, 4],
  [8, 12, 3, 8],
  [8, 12, 1, 2],
  [8, 12, 5, 8],
  [4, 6, 5, 12],
  [6, 8, 7, 12],
  [6, 9, 5, 18],
  [6, 10, 4, 15],
  [6, 15, 2, 5],
  [8, 12, 2, 3],
];

function make([first, second, part, whole]: Gap): ReasoningCase {
  const base = lcm(lcm(first, second), whole);
  const a = base / first;
  const b = base / second;
  const gap = (part * base) / whole;
  const numerators = range(1, second - 1).map((n) => n * b);
  const firstValues = range(1, first - 1).map((n) => n * a);
  const hits: number[][] = [];
  const lost: number[] = [];
  const trials = firstValues.map((n, i) => {
    const check = (up: boolean) => {
      if (!up && n < gap)
        return `$${n}<${gap}$이므로 차만큼 더 작은 진분수는 없다.`;
      const v = n + (up ? gap : -gap);
      const work = `$${n}${up ? "+" : "-"}${gap}=${v}$`;
      if (v === 0) return `${work}이므로 분자가 자연수가 아니다.`;
      if (v >= base)
        return `${work}이므로 분자가 $${base}$ 이상이어서 진분수가 아니다.`;
      if (v % b) {
        lost.push(v);
        return `${work}이지만 $${v}=${b}\\times${Math.floor(v / b)}+${v % b}$이므로 목록에 없다.`;
      }
      hits.push([i + 1, v / b]);
      return `${work}일 때 둘째 분수의 원래 분자는 $${v}\\div${b}=${v / b}$이다.`;
    };
    return `첫째 분수의 분자가 $${i + 1}$이면 통분한 분자는 $${i + 1}\\times${a}=${n}$이다. ${check(false)} ${check(true)}`;
  });
  const answer = pairs(hits);
  const touches = gap % a === 0;
  return {
    parameters: { first, second, part, whole },
    branch: touches ? "zero-and-one" : "cross-boundary",
    content: `두 진분수의 분모는 차례로 $${first}$, $${second}$이고 분자는 모두 자연수이다. 큰 분수에서 작은 분수를 뺀 값은 $${fraction(part, whole)}$이다.\n\n(첫째 분수의 분자, 둘째 분수의 분자)의 짝을 빠짐없이 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 분수 중 어느 것이 더 큰지 주어지지 않았다. 분모를 같게 하면 한 조각의 크기가 같아져 분수의 차를 분자의 차로 알아볼 수 있다.`,
      whole === base
        ? `$${first}\\times${a}=${base}$, $${second}\\times${b}=${base}$이므로 두 분수의 분모를 차 $${fraction(part, whole)}$의 분모인 $${base}$로 맞출 수 있다. 이때 분자의 차는 $${gap}$이다.`
        : `$${first}\\times${a}=${base}$, $${second}\\times${b}=${base}$, $${whole}\\times${base / whole}=${base}$이므로 공통분모를 $${base}$로 정한다. 두 분수의 차는 $${fraction(part, whole)}=\\frac{${part}\\times${base / whole}}{${whole}\\times${base / whole}}=${fraction(gap, base)}$이다.`,
      `첫째 분수의 분자는 $1$부터 $${first - 1}$까지이고 통분할 때 $${a}$를 곱하므로 ${list(firstValues)}가 된다. 둘째 분수의 분자는 $1$부터 $${second - 1}$까지이고 $${b}$를 곱하므로 통분한 분자의 목록은 ${list(numerators)}이다.`,
      `첫째 분수가 더 크면 통분한 첫째 분자에서 $${gap}$을 빼고, 더 작으면 $${gap}$을 더해야 통분한 둘째 분자가 된다. 둘째 분자의 목록에 있는 수만 남기고 $${b}$로 나누어 원래 분자를 구한다.`,
      ...trials,
      ...hits.map(([x, y]) => {
        const high = Math.max(x * a, y * b),
          low = Math.min(x * a, y * b);
        const firstFraction = fraction(x, first);
        const secondFraction = fraction(y, second);
        const larger = x * a > y * b ? firstFraction : secondFraction;
        const smaller = x * a > y * b ? secondFraction : firstFraction;
        return `분자의 짝이 $(${x}, ${y})$이면 $${larger}-${smaller}=${fraction(high, base)}-${fraction(low, base)}=\\frac{${high}-${low}}{${base}}=${fraction(gap, base)}$이다. 차에 뺀 분수를 더하면 $${fraction(gap, base)}+${fraction(low, base)}=\\frac{${gap}+${low}}{${base}}=${fraction(high, base)}=${larger}$이다. 처음의 큰 분수와 일치한다.`;
      }),
      `첫째 분자가 될 수 있는 수마다 두 방향을 모두 확인하였으므로 가능한 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `공통분모 $${base}$에서 분자의 차가 $${gap}$이고 첫째와 둘째 분자에 각각 $${a}$와 $${b}$를 곱해야 함을 설명한다.`,
        whole === base
          ? `차의 분모 $${base}$를 공통분모로 정하고 첫째 분자에 곱할 수 $${a}$만 구한다.`
          : `두 분수의 분모만 $${base}$로 맞추고 차를 같은 분모로 나타내지 않는다.`,
        `$1$을 $${base}$칸으로 나눈 수직선에서 첫째 분수는 $${a}$칸마다, 둘째 분수는 $${b}$칸마다 표시하고 두 눈금의 거리를 비교한다.`,
        `원래 분자끼리 바로 빼서 차가 $${part}$인 경우를 찾는다.`,
      ),
      mark(
        `두 방향에서 분자를 찾아 ${touches ? "분자가 분모와 같거나 영인 경우를" : "진분수의 범위를 벗어나는 경우를"} 제외하고 $${lost[0]}$처럼 $${b}$의 배수가 아닌 수도 제외한다.`,
        `첫째 분수가 더 큰 경우나 둘째 분수가 더 큰 경우 중 한쪽만 빠짐없이 조사한다.`,
        `통분한 둘째 분자 ${list(numerators)}를 차례로 놓고 $${gap}$만큼 떨어진 첫째 분자를 모두 찾는다.`,
        `$${lost[0]}$이 $0$보다 크고 $${base}$보다 작다는 이유만으로 통분한 둘째 분자로 허용한다.`,
      ),
      mark(
        `원래 분자 순서에 맞게 ${answer}를 구하고 각 차에 작은 분수를 더해 큰 분수가 나옴을 확인한다.`,
        `$(${hits[0].join(", ")})$ 등 한 짝의 차를 확인한다.`,
        `원래 두 분수의 차를 각각 계산해 기약분수로 나타내고 $${fraction(part, whole)}$와 비교한다.`,
        `분모가 $${first}$인 분수를 먼저 써야 하는데 두 분수의 크기순으로 분자를 쓴다.`,
      ),
    ],
  };
}

export const fractionGap = fifth({
  id: "reasoning-g5-bridge-fraction-gap",
  section: "1-5-3 진분수의 뺄셈",
  title: "두 분자의 짝",
  difficulty: "심화중",
  insight:
    "같은 차를 만들더라도 어느 쪽에서 빼는지에 따라 다른 분자가 나온다. 통분한 분자가 원래 분모에서 올 수 있는 값인지 확인하고 뺄셈을 덧셈으로 검산한다.",
  cases: gaps.map(make),
  solve(content, figure) {
    const [d, e, p, q] = read(
      content,
      /^두 진분수의 분모는 차례로 \$([1-9]\d?)\$, \$([1-9]\d?)\$이고 분자는 모두 자연수이다\. 큰 분수에서 작은 분수를 뺀 값은 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$이다\.\n\n\(첫째 분수의 분자, 둘째 분수의 분자\)의 짝을 빠짐없이 구하고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    if (p >= q) throw Error("차가 진분수여야 합니다.");
    const answers: number[][] = [];
    for (let i = 1; i < d; i++) {
      for (let j = 1; j < e; j++) {
        if (Math.abs(i * e - j * d) * q === d * e * p) answers.push([i, j]);
      }
    }
    return pairs(requireList(answers));
  },
});
