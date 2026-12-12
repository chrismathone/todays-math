import type { ReasoningCase } from "../types";
import { fifth, mark, list, range, read } from "../g5Depth/common";
const inputs = [
  [9, 15, 2, 4],
  [8, 22, 4, 2],
  [9, 21, 1, 2],
  [8, 20, 4, 3],
  [9, 24, 6, 2],
  [10, 16, 5, 4],
  [10, 18, 5, 3],
  [10, 22, 3, 2],
  [8, 18, 1, 3],
  [10, 24, 5, 2],
  [6, 15, 1, 3],
  [6, 16, 3, 2],
  [8, 14, 1, 3],
  [6, 14, 3, 2],
  [7, 21, 2, 2],
  [8, 16, 3, 4],
];
function make([d, e, p, v]: number[], i: number): ReasoningCase {
  const add = i % 2 === 0;
  const denom = range(1, d)
    .map((n) => n * e)
    .find((n) => n % d === 0)!;
  const x = denom / d,
    y = denom / e;
  const m = p * x,
    n = (p + v) * x;
  const low = Math.floor(m / y) + 1,
    high = Math.ceil(n / y) - 1;
  const start = add ? low : low + v,
    stop = add ? high - v : high;
  const valid = range(start, stop);
  if (
    valid.length < 2 ||
    high >= e ||
    low <= 0 ||
    p + v >= d ||
    d >= e ||
    (m % y && n % y)
  )
    throw Error("비교 경계 확인");
  const answer = list(valid);
  const inequality = (u: number, w: number) =>
    u === w ? "=" : u < w ? "<" : ">";
  const lower = `첫째 분수가 더 작으려면 둘째 분수의 통분한 분자가 $${m}$보다 커야 한다. $${low - 1}\\times ${y}${inequality((low - 1) * y, m)}${m}$이고 $${low}\\times ${y}>${m}$이므로 분모가 $${e}$일 때 둘째 분수의 분자는 $${low}$ 이상이다.`;
  const upper = `첫째 분수가 더 크려면 둘째 분수의 통분한 분자가 $${n}$보다 작아야 한다. $${high}\\times ${y}<${n}$이고 $${high + 1}\\times ${y}${inequality((high + 1) * y, n)}${n}$이므로 분모가 $${e}$일 때 둘째 분수의 분자는 $${high}$ 이하이다.`;
  const original = add ? p : p + v,
    changed = add ? p + v : p;
  const before = add ? m : n,
    after = add ? n : m;
  const op = add ? "+" : "-";
  return {
    parameters: { d, e, original, v, add },
    branch: add ? "두 분자에 같은 수 더하기" : "두 분자에서 같은 수 빼기",
    content: `두 분수 $\\dfrac{${original}}{${d}}$, $\\dfrac{\\square}{${e}}$ 중 처음에는 첫째 분수가 더 ${add ? "작았다" : "컸다"}. 분모는 그대로 두고 ${add ? "두 분자에" : "두 분자에서"} 각각 $${v}$만큼 ${add ? "더했더니" : "뺐더니"} 첫째 분수가 더 ${add ? "컸다" : "작았다"}. 바꾸기 전과 후의 네 분수는 모두 분자가 자연수인 진분수이다.\n\n$\\square$ 안에 들어갈 수 있는 자연수를 모두 쓰고, 다른 수는 들어갈 수 없는 까닭을 설명하세요.`,
    answer,
    steps: [
      `두 분모의 공배수 $${d}\\times ${x}=${e}\\times ${y}=${denom}$을 공통분모로 잡는다. 첫째 분수의 분자에는 $${x}$, 둘째 분수의 분자에는 $${y}$를 곱하므로 같은 수를 ${add ? "더해도" : "빼도"} 통분한 뒤의 분자는 서로 다른 만큼 변한다.`,
      `처음의 첫째 분수는 $\\dfrac{${original}}{${d}}=\\dfrac{${before}}{${denom}}$이다. ${add ? lower : upper} 따라서 처음의 빈칸에는 $${add ? start : stop}$ ${add ? "이상" : "이하"}의 수가 들어간다.`,
      `바꾼 뒤의 첫째 분수는 $\\dfrac{${original}${op}${v}}{${d}}=\\dfrac{${changed}}{${d}}=\\dfrac{${after}}{${denom}}$이다. ${add ? upper : lower}`,
      `이때 둘째 분자의 범위는 $${v}$만큼 ${add ? "더한" : "뺀"} 다음의 범위이다. 처음 값으로 되돌리면 빈칸의 수는 $${add ? high : low}${add ? "-" : "+"}${v}=${add ? stop : start}$ ${add ? "이하여야" : "이상이어야"} 한다. 두 조건을 함께 만족하는 수는 $${start}$ 이상 $${stop}$ 이하이다.`,
      `실제로 이 수들을 넣으면 둘째 분수의 통분한 분자는 처음에 $${start * y}$부터 $${stop * y}$ 사이에 있어 모두 $${before}$보다 ${add ? "크다" : "작다"}. 바꾼 뒤에는 $${(start + (add ? v : -v)) * y}$부터 $${(stop + (add ? v : -v)) * y}$ 사이에 있어 모두 $${after}$보다 ${add ? "작다" : "크다"}.`,
      `둘째 분자의 가장 작은 값은 바꾸기 전후를 통틀어 $${low}$이고, 가장 큰 값은 $${high}$이다. 모두 $0$보다 크고 $${e}$보다 작아 진분수 조건도 맞는다. 따라서 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `분모를 같게 하여 처음에는 빈칸의 수가 $${add ? start : stop}$ ${add ? "이상" : "이하"}임을 보인다.`,
        "통분하는 방법은 맞지만 두 분수가 같아지는 경우를 구별하지 못했다.",
        "같은 분모로 고친 뒤 가능한 분자를 표에 적어 처음의 비교 조건을 확인한다.",
        "두 분자의 변화량이 같으므로 크기 순서는 바뀌지 않는다고 본다.",
      ),
      mark(
        `변경 뒤의 분자 제한을 처음의 수로 되돌려 $${start}$ 이상 $${stop}$ 이하인 수가 모두 가능함을 설명한다.`,
        "바꾼 뒤의 경계는 맞게 구했으나 처음의 수로 되돌리지 못했다.",
        "둘째 분수의 모든 가능한 분자에 대해 바꾸기 전·후의 대소 관계를 각각 확인한다.",
        "통분한 두 분자에 원래의 변화량을 그대로 더하거나 뺀다.",
      ),
    ],
  };
}
export const reversal = fifth({
  id: "reasoning-g5-fraction-reversal",
  section: "1-4-4 분수의 크기 비교",
  difficulty: "심화중",
  title: "두 분자의 변화로 뒤집히는 순서",
  insight:
    "분자에 같은 변화를 주어도 통분 후의 변화량은 다르다. 두 시점의 엄격한 대소 조건을 원래 분자 하나의 범위로 환산한다.",
  cases: inputs.map(make),
  solve(text, figure) {
    const [p, d, e, first, where, v, how, last] = read(
      text,
      /^두 분수 \$\\dfrac\{(\d+)\}\{(\d+)\}\$, \$\\dfrac\{\\square\}\{(\d+)\}\$ 중 처음에는 첫째 분수가 더 (작았다|컸다)\. 분모는 그대로 두고 (두 분자에|두 분자에서) 각각 \$(\d+)\$만큼 (더했더니|뺐더니) 첫째 분수가 더 (컸다|작았다)\. 바꾸기 전과 후의 네 분수는 모두 분자가 자연수인 진분수이다\.\n\n\$\\square\$ 안에 들어갈 수 있는 자연수를 모두 쓰고, 다른 수는 들어갈 수 없는 까닭을 설명하세요\.$/,
      figure,
    );
    const plus = how === "더했더니",
      change = plus ? +v : -v;
    if (
      [first === "작았다", where === "두 분자에", last === "컸다"].some(
        (b) => b !== plus,
      ) ||
      !(
        +v > 0 &&
        +d < +e &&
        +e <= 100 &&
        +p > 0 &&
        +p < +d &&
        +p + change > 0 &&
        +p + change < +d
      )
    )
      throw Error("분수와 비교 조건");
    const solutions = [];
    for (let j = 1; j < +e; j++) {
      if (j + change < 1 || j + change >= +e) continue;
      const before = +p * +e - j * +d,
        after = (+p + change) * +e - (j + change) * +d;
      if (plus ? before < 0 && after > 0 : before > 0 && after < 0)
        solutions.push(j);
    }
    if (!solutions.length) throw Error("크기 조건 불일치");
    return list(solutions);
  },
});
