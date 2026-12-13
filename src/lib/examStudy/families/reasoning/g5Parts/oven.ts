import { fmtFrac, lcm } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";
import { fifth, mark, read } from "../g5Depth/common";
import type { ReasoningCase } from "../types";
import { expand, proper, reduce, type Part } from "./common";

type Recipe = [nutBake: Part, nutCool: Part, beanBake: Part, beanCool: Part];
const times: Recipe[] = [
  [
    [1, 12],
    [1, 2],
    [1, 4],
    [1, 6],
  ],
  [
    [1, 3],
    [1, 15],
    [1, 5],
    [2, 15],
  ],
  [
    [1, 9],
    [1, 3],
    [1, 6],
    [1, 2],
  ],
  [
    [1, 4],
    [3, 10],
    [1, 5],
    [1, 10],
  ],
  [
    [1, 12],
    [1, 6],
    [1, 8],
    [1, 2],
  ],
  [
    [4, 15],
    [1, 5],
    [2, 15],
    [3, 10],
  ],
  [
    [5, 12],
    [1, 3],
    [1, 12],
    [2, 9],
  ],
  [
    [1, 5],
    [1, 8],
    [9, 20],
    [1, 4],
  ],
  [
    [1, 6],
    [3, 14],
    [5, 14],
    [3, 7],
  ],
  [
    [1, 8],
    [7, 12],
    [1, 12],
    [9, 16],
  ],
  [
    [1, 6],
    [4, 15],
    [1, 12],
    [7, 15],
  ],
  [
    [1, 8],
    [2, 9],
    [4, 9],
    [1, 3],
  ],
];

const hours = (q: Part) => `$${fraction(...q)}$시간`;
function make(recipe: Recipe): ReasoningCase {
  const [nutBake, nutCool, beanBake, beanCool] = recipe;
  const base = recipe.map((q) => q[1]).reduce(lcm);
  const [a, b, c, d] = recipe.map(([n, m]) => n * (base / m));
  const nut = Math.max(a + b, a + c + d);
  const bean = Math.max(c + d, c + a + b);
  if (nut === bean || Math.max(nut, bean) >= base)
    throw Error("굽고 식히는 시간을 확인하세요.");
  const first = nut < bean ? "잣과자" : "콩과자";
  const answer = `잣과자부터 $${fmtFrac(nut, base)}$시간, 콩과자부터 $${fmtFrac(bean, base)}$시간, 먼저 구울 것은 ${first}`;
  const f = (n: number) => fraction(n, base);
  const add = (x: number, y: number) =>
    `$${f(x)}+${f(y)}=\\frac{${x}+${y}}{${base}}=${f(x + y)}$`;
  const compare = (x: number, y: number) => {
    const who =
      x === y
        ? "두 판이 동시에"
        : x > y
          ? "먼저 구운 판이 더 늦게"
          : "두 번째 판이 더 늦게";
    return `$${f(x)}${x === y ? "=" : x > y ? ">" : "<"}${f(y)}$이므로 ${who} 다 식는다. 총 걸리는 시간은 $${reduce(Math.max(x, y), base)}$시간이다.`;
  };
  const wait = b > c + d || d > a + b;
  const simultaneous = b === c + d || d === a + b;
  return {
    parameters: { nutBake, nutCool, beanBake, beanCool },
    branch: wait ? "first-last" : "second-or-simultaneous",
    content: `오븐 한 대로 잣과자와 콩과자를 한 판씩 굽는다. 굽는 시간과 식히는 시간은 차례로 잣과자가 ${hours(nutBake)}, ${hours(nutCool)}이고 콩과자가 ${hours(beanBake)}, ${hours(beanCool)}이다. 한 판을 꺼내자마자 다음 판을 굽고, 꺼낸 즉시 오븐 밖에서 각각 식힌다.\n\n두 순서에서 굽기 시작한 뒤 두 판이 모두 식을 때까지 걸리는 시간을 각각 구하고, 더 빨리 끝내려면 어느 과자부터 구워야 하는지 설명하시오.`,
    answer,
    steps: [
      "먼저 구운 판은 다음 판을 굽는 동안에도 식는다. 따라서 굽기 시작한 때부터 각 판이 다 식을 때까지의 시간을 따로 구하고, 두 시간 중 더 긴 시간까지 기다려야 한다.",
      `분모가 다르면 한 조각의 시간이 다르므로 $1$시간을 똑같이 $${base}$조각으로 나누어 나타낸다. 잣과자의 굽는 시간과 식히는 시간은 차례로 $${expand(nutBake, base)}$시간, $${expand(nutCool, base)}$시간이다.`,
      `콩과자의 굽는 시간과 식히는 시간도 차례로 $${expand(beanBake, base)}$시간, $${expand(beanCool, base)}$시간이다. 두 판을 이어서 굽는 데에는 순서와 관계없이 ${add(a, c)}시간이 걸린다.`,
      `잣과자부터 구우면 잣과자는 굽기 시작하고 ${add(a, b)}시간 뒤에 다 식는다. 콩과자는 두 판을 모두 구운 뒤에 식히므로 처음부터 ${add(a + c, d)}시간이 걸린다.`,
      compare(a + b, a + c + d),
      `콩과자부터 구우면 콩과자는 굽기 시작하고 ${add(c, d)}시간 뒤에 다 식는다. 잣과자는 두 판을 모두 구운 뒤에 식히므로 처음부터 ${add(a + c, b)}시간이 걸린다.`,
      compare(c + d, a + c + b),
      `실제로 ${first}부터 구우면 먼저 구운 판이 식는 데 $${f(nut < bean ? b : d)}$시간이 걸린다. 바로 이어서 굽는 다른 판은 굽기 시작해서 다 식기까지 ${nut < bean ? add(c, d) : add(a, b)}시간이 걸린다. ${simultaneous ? "두 시간이 같아 함께 끝난다." : wait ? "두 번째 판이 다 식어도 첫 번째 판을 더 기다려야 한다." : "첫 번째 판이 다 식어도 두 번째 판을 더 기다려야 한다."}`,
      `두 순서를 모두 비교하면 $${f(Math.min(nut, bean))}<${f(Math.max(nut, bean))}$이므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `네 시간을 분모 $${base}$로 통분하고 오븐을 쓰는 시간의 합 $${f(a + c)}$시간을 구한다.`,
        `두 판을 굽는 시간만 분모 $${base}$로 맞춘다.`,
        `한 시간을 $${base * 2}$칸으로 그려 오븐을 쓰는 구간의 끝을 $${2 * (a + c)}$번째 칸에 표시한다.`,
        `두 판을 굽는 시간 ${hours(nutBake)}, ${hours(beanBake)}의 분모끼리도 더한다.`,
      ),
      mark(
        `잣과자가 먼저이면 $${f(a + b)}$시간과 $${f(a + c + d)}$시간, 콩과자가 먼저이면 $${f(c + d)}$시간과 $${f(a + c + b)}$시간을 비교해 각 순서에서 두 판이 다 식는 때를 찾는다.`,
        `잣과자가 먼저인 순서에서만 $${fmtFrac(nut, base)}$시간을 바르게 구한다.`,
        `첫 판을 꺼낸 때를 기준으로 첫 판을 식히는 시간과 다음 판을 굽고 식히는 시간을 비교한 뒤 처음 굽는 시간을 더한다. 먼저 굽는 과자가 ${first}인 경우와 반대인 경우를 비교한다.`,
        wait
          ? `${first}부터 구우면 두 번째 판이 먼저 다 식는데도 그때 끝난다고 본다.`
          : `두 판을 차례로 굽는 시간 $${f(a + c)}$시간에 두 판을 식히는 시간까지 차례로 더한다.`,
      ),
    ],
  };
}

export const oven = fifth({
  id: "reasoning-g5-parts-oven",
  section: "1-5-1 진분수의 덧셈",
  title: "오븐 한 대와 과자 두 판",
  difficulty: "심화중",
  insight:
    "통분한 시간으로 같은 때에 진행되는 일을 구별하고, 한 판이 먼저 나와도 나중에 다 식을 수 있으므로 두 순서에서 각각 두 시각을 비교한다.",
  cases: times.map(make),
  solve(text, figure) {
    const data = read(
      text,
      /^오븐 한 대로 잣과자와 콩과자를 한 판씩 굽는다\. 굽는 시간과 식히는 시간은 차례로 잣과자가 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$시간, \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$시간이고 콩과자가 \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$시간, \$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$시간이다\. 한 판을 꺼내자마자 다음 판을 굽고, 꺼낸 즉시 오븐 밖에서 각각 식힌다\.\n\n두 순서에서 굽기 시작한 뒤 두 판이 모두 식을 때까지 걸리는 시간을 각각 구하고, 더 빨리 끝내려면 어느 과자부터 구워야 하는지 설명하시오\.$/,
      figure,
    ).map(Number);
    const parts = [0, 2, 4, 6].map((i) => proper(data[i], data[i + 1]));
    const scale = parts.reduce((s, p) => s * p[1], 1);
    const [a, b, c, d] = parts.map(([x, y]) => (scale / y) * x);
    // At the second oven bell only the unfinished part of the first cooling remains.
    function elapsed(
      first: number,
      cooling: number,
      next: number,
      other: number,
    ) {
      const remaining = cooling > next ? cooling - next : 0;
      return first + next + (remaining > other ? remaining : other);
    }
    const nut = elapsed(a, b, c, d);
    const bean = elapsed(c, d, a, b);
    if (nut === bean) throw Error("두 순서가 같은 때에 끝납니다.");
    return `잣과자부터 $${fmtFrac(nut, scale)}$시간, 콩과자부터 $${fmtFrac(bean, scale)}$시간, 먼저 구울 것은 ${nut < bean ? "잣과자" : "콩과자"}`;
  },
});
