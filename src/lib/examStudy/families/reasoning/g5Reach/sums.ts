import type { ReasoningCase } from "../types";
import { fraction as reduce } from "../../../reinforcementMath";
import { fraction, firstCommon } from "../g5Bridge/common";
import { fifth, list, mark, read, requireList } from "../g5Depth/common";

const cards = [
  [1, 6, 1, 4, 5, 6, 7],
  [1, 5, 1, 3, 4, 5, 14],
  [1, 4, 1, 3, 3, 4, 5],
  [2, 7, 1, 2, 5, 7, 6],
  [1, 3, 2, 5, 3, 5, 4],
  [3, 7, 4, 7, 2, 3, 10],
  [1, 7, 1, 3, 2, 5, 16],
  [1, 4, 2, 5, 3, 7, 18],
  [1, 5, 2, 3, 3, 4, 5],
  [1, 7, 1, 2, 2, 3, 5],
  [1, 4, 1, 3, 6, 7, 12],
  [4, 7, 3, 5, 2, 3, 12],
];

const pair = (u: number, v: number, d: number) =>
  `$(${fraction(u, d)}, ${fraction(v, d)})$`;

function scale(n: number, d: number, common: number) {
  const k = common / d;
  return k === 1
    ? `$${fraction(n, d)}$`
    : `$${fraction(n, d)}=\\frac{${n}\\times${k}}{${d}\\times${k}}=${fraction(n * k, common)}$`;
}

function difference(x: number, y: number, d: number) {
  const total = x + y;
  return `$${x}+${y}=${total}$이므로 공통분모와의 차는 $${Math.max(d, total)}-${Math.min(d, total)}=${Math.abs(total - d)}$이다.`;
}

function compare([a, b]: number[], [c, d]: number[], gap: number) {
  const original = `$${fraction(a, b)}$와 $${fraction(c, d)}$`;
  const { first, proof } = firstCommon(b, d);
  const x = (first / b) * a,
    y = (first / d) * c;
  const delta = Math.abs(first - x - y);
  const start =
    b === d
      ? `${original}는 분모가 처음부터 $${b}$로 같다. ${difference(a, c, b)}`
      : `${original}를 고른 경우이다. ${proof} ${scale(a, b, first)}, ${scale(c, d, first)}이고, 분자의 합은 ${difference(x, y, first)}`;
  if (!delta)
    return {
      original,
      first,
      delta,
      lines: [
        `${start} 두 분수의 분모와 분자에 똑같이 어떤 자연수를 곱해도 차는 $0$이므로 $${gap}$이 될 수 없다.`,
      ],
    };
  const factor = Math.floor(gap / delta);
  if (gap % delta)
    return {
      original,
      first,
      delta,
      lines: [
        `${start} $${delta}\\times${factor}=${delta * factor}<${gap}<${delta * (factor + 1)}=${delta}\\times${factor + 1}$이다. 연이어 오는 두 배수 사이에 $${gap}$이 있으므로 이 짝은 맞지 않는다.`,
      ],
    };
  const common = first * factor;
  const result = pair(x * factor, y * factor, common);
  const explain = `차가 $${gap}$이 되도록 처음 공통분모에 곱할 수는 $${gap}\\div${delta}=${factor}$로 한 가지뿐이다.`;
  return {
    original,
    first,
    delta,
    result,
    lines: [
      start,
      factor === 1
        ? `${explain} 따라서 지금 얻은 짝은 ${result}이다. 공통분모를 더 키우면 차가 $${gap}$보다 커진다.`
        : `${explain} 공통분모를 $${first}\\times${factor}=${common}$으로 하면 ${scale(x, first, common)}, ${scale(y, first, common)}이다. 두 분자의 합은 ${difference(x * factor, y * factor, common)}`,
    ],
  };
}

function make([a, b, c, d, e, f, gap]: number[]): ReasoningCase {
  const values = [
    [a, b],
    [c, d],
    [e, f],
  ];
  const printed = values.map(([n, m]) => `$${fraction(n, m)}$`).join(", ");
  const rows = [
    compare(values[0], values[1], gap),
    compare(values[0], values[2], gap),
    compare(values[1], values[2], gap),
  ];
  const excluded = rows.find((row) => !row.result)!;
  const valid = rows.filter((row) => row.result);
  const answer = valid.map((row) => row.result).join(", ");
  return {
    parameters: { numerators: [a, c, e], denominators: [b, d, f], gap },
    branch: excluded.delta === 0 ? "equal-to-whole" : "between-multiples",
    content: `세 장의 카드에 적힌 분수는 차례로 ${printed}이다. 두 장을 골라 통분했더니 두 분자의 합과 공통분모 중 큰 수에서 작은 수를 뺀 값이 $${gap}$이다.\n\n통분한 두 분수를 약분하지 말고 카드에 나온 순서대로 짝지어 가능한 경우를 모두 쓰고 그 이유를 설명하시오.`,
    answer,
    steps: [
      "어느 한 장을 남기느냐에 따라 두 장을 고르는 방법은 세 가지이다. 카드에 적힌 분수는 모두 기약분수이다. 통분할 때 각 분수의 분모와 분자에 같은 자연수를 곱하므로 공통분모는 처음 두 분모의 공배수여야 한다.",
      "두 분모의 최소공배수로 먼저 맞추면 다른 공통분모는 모두 그 수의 배수이다. 공통분모를 두 배, 세 배 하면 두 분자도 각각 두 배, 세 배가 된다. 큰 수와 작은 수를 모두 두 배, 세 배 하면 두 수의 차도 두 배, 세 배가 된다. 따라서 처음 통분한 분자의 합과 공통분모의 차가 몇 배 되어야 하는지 살피면 된다.",
      ...rows.flatMap((row) => row.lines),
      `세 짝에서 차가 $${gap}$이 되는 경우를 빠짐없이 찾았으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `첫째와 둘째, 첫째와 셋째, 둘째와 셋째 카드를 통분할 때 가장 작은 공통분모를 각각 ${list(rows.map((r) => r.first))}로 구하고 이때 두 분자의 합과 공통분모의 차를 ${list(rows.map((r) => r.delta))}로 구한다.`,
        `${valid[0].original}를 공통분모 $${valid[0].first}$로 바꾸어 차 $${valid[0].delta}$를 구했다.`,
        `분모에서 분자를 뺀 수를 새 분자로 삼아 $1$에 못 미치는 만큼을 나타낸 뒤 다른 카드와 통분하여 분자의 차를 구한다.`,
        `${valid[0].original}의 분모만 맞추고 분자는 처음의 수로 두어 차를 구한다.`,
      ),
      mark(
        `처음의 차에 공통분모에 곱한 것과 같은 수를 곱해야 함을 설명하고 ${excluded.original}를 ${excluded.delta ? "차가 맞는 배수가 없어" : "차가 늘 $0$이라서"} 제외한다. 나머지 두 짝에서 차가 $${gap}$임을 확인한다.`,
        `한 짝에서 차 $${gap}$을 만드는 공통분모를 찾아 실제 분자까지 구했다.`,
        `공통분모를 가장 작은 공통분모만큼씩 키워 차가 늘지 않거나 $${gap}$을 넘을 때까지 표로 확인한다.`,
        `가장 작은 공통분모에서 곧바로 차가 $${gap}$이 되지 않는 짝은 공통분모를 키워 보지 않고 버린다.`,
      ),
    ],
  };
}

export const sums = fifth({
  id: "reasoning-g5-reach-sums",
  section: "1-4-3 통분",
  title: "세 장의 분수 카드",
  difficulty: "심화중",
  insight:
    "공통분모를 바꿀 때 두 분자의 합과 공통분모의 차도 같은 배수가 됨을 찾아 세 짝 각각에서 가능한 경우를 가린다.",
  cases: cards.map(make),
  solve(content, figure) {
    const [a, b, c, d, e, f, gap] = read(
      content,
      /^세 장의 카드에 적힌 분수는 차례로 \$\\frac\{([1-9])\}\{([2-9])\}\$, \$\\frac\{([1-9])\}\{([2-9])\}\$, \$\\frac\{([1-9])\}\{([2-9])\}\$이다\. 두 장을 골라 통분했더니 두 분자의 합과 공통분모 중 큰 수에서 작은 수를 뺀 값이 \$([1-9]\d?)\$이다\.\n\n통분한 두 분수를 약분하지 말고 카드에 나온 순서대로 짝지어 가능한 경우를 모두 쓰고 그 이유를 설명하시오\.$/,
      figure,
    ).map(Number);
    const cards = [
      [a, b],
      [c, d],
      [e, f],
    ];
    if (
      cards.some(([u, v]) => u >= v || reduce(u, v).d !== v) ||
      new Set(cards.map(([u, v]) => fraction(u, v))).size !== 3
    )
      throw Error("서로 다른 기약분수 카드를 확인합니다.");
    const found: string[] = [];
    for (const [i, [n, m]] of cards.entries())
      for (const [p, q] of cards.slice(i + 1)) {
        // A nonzero gap per unit denominator is at least 1/(m*q).
        // Check every possible denominator directly, without the minimum common multiple.
        for (let den = 1; den <= gap * m * q; den++) {
          if ((den * n) % m || (den * p) % q) continue;
          const x = (den * n) / m,
            y = (den * p) / q;
          if (Math.abs(x + y - den) === gap) found.push(pair(x, y, den));
        }
      }
    return requireList(found).join(", ");
  },
});
