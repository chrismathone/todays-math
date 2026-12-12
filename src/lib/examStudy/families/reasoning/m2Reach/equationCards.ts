import type { ReasoningCase } from "../types";
import {
  coefficient,
  factor,
  mark,
  medium,
  ratio,
  read,
  special,
} from "./common";

type Row = readonly [number, number, number];
// The rows are the actual ink on the given cards, with no grouping data.
const packs: readonly [readonly Row[], number, number, number][] = [
  [
    [
      [1, 2, 2],
      [-2, 6, -8],
      [3, 6, 6],
      [2, -6, 2],
      [-1, -2, 3],
    ],
    4,
    2,
    5,
  ],
  [
    [
      [-2, -2, -4],
      [3, 9, -12],
      [2, 2, 10],
      [-1, -3, -3],
      [4, 12, 12],
    ],
    -2,
    2,
    4,
  ],
  [
    [
      [3, -3, 27],
      [2, 4, 6],
      [-1, 1, 5],
      [4, 8, 24],
      [-3, 3, -12],
    ],
    -4,
    1,
    6,
  ],
  [
    [
      [2, -4, 8],
      [-1, -3, -5],
      [4, -8, 16],
      [3, 9, 15],
      [1, 3, -6],
      [-2, -6, -20],
    ],
    -3,
    4,
    7,
  ],
  [
    [
      [-1, -1, -9],
      [4, -16, 20],
      [3, 3, -9],
      [1, -4, 5],
      [-2, -2, -12],
      [-3, 12, -6],
      [2, 2, 12],
    ],
    3,
    4,
    9,
  ],
  [
    [
      [4, -12, 12],
      [3, -6, 30],
      [1, -3, 6],
      [-2, 4, 8],
      [-3, 9, -18],
      [2, -4, 14],
      [-1, 2, -7],
    ],
    6,
    3,
    10,
  ],
  [
    [
      [3, 6, 6],
      [1, 3, 1],
      [-2, -4, -4],
      [-3, -9, -12],
      [2, 4, -10],
      [-1, -3, -4],
      [4, 8, 36],
    ],
    6,
    3,
    9,
  ],
  [
    [
      [1, 2, -8],
      [-2, 6, -20],
      [3, 6, 6],
      [2, -6, -12],
      [-1, -2, -5],
      [4, -12, 12],
      [-3, 9, -9],
    ],
    -4,
    2,
    10,
  ],
  [
    [
      [-2, -8, 6],
      [3, -3, 18],
      [2, 8, -6],
      [-1, 1, 1],
      [4, 16, 16],
      [-3, -12, -21],
      [1, -1, 3],
    ],
    16,
    2,
    11,
  ],
  [
    [
      [3, 6, 3],
      [2, 2, 10],
      [-1, -2, -4],
      [4, 4, 20],
      [-3, -6, -12],
      [1, 1, -4],
      [-2, -2, 8],
    ],
    -1,
    5,
    8,
  ],
  [
    [
      [2, 4, -10],
      [-1, 1, -2],
      [4, 8, 24],
      [3, -3, 15],
      [1, 2, 6],
      [-2, -4, -12],
    ],
    -3,
    4,
    5,
  ],
  [
    [
      [-1, -1, -3],
      [4, -8, -24],
      [3, 3, 18],
      [1, -2, 7],
      [-2, -2, -12],
      [-3, 6, -21],
      [2, -4, 14],
    ],
    6,
    5,
    8,
  ],
];
const equation = (p: number, q: number, c: number) =>
  `${coefficient(p)}x${q > 0 ? "+" : ""}${coefficient(q)}y=${c}`;
const choose = (n: number) => (n * (n - 1)) / 2;
const ask = "가능한 순서쌍 $(a,b)$를 모두 구하고 그 이유를 설명하시오";

function make([
  cards,
  d,
  infinite,
  none,
]: (typeof packs)[number]): ReasoningCase {
  const last = `ax${d > 0 ? "+" : ""}${coefficient(d)}y=b`;
  const rows = cards.map(([p, q, c]) => equation(p, q, c));
  const groups = new Map<number, number[]>();
  const steps = [
    `마지막 카드를 넣기 전부터 생기는 쌍과 마지막 카드가 새로 만드는 쌍을 구별해야 한다. 먼저 주어진 카드에서 $x$의 계수는 모두 $0$이 아니므로 각 식의 양변을 그 계수로 나누어 $x$의 계수를 $1$로 맞춘다.`,
  ];
  const normalized = [];
  for (const [p, q, c] of cards) {
    const s = q / p,
      v = c / p;
    groups.set(s, [...(groups.get(s) ?? []), v]);
    normalized.push(equation(1, s, v));
    if (p !== 1)
      steps.push(
        `$${equation(p, q, c)}$의 양변을 $${p}$로 나누면 $${q}\\div${factor(p)}=${s}$, $${c}\\div${factor(p)}=${v}$이므로 $${equation(1, s, v)}$이다.`,
      );
  }
  const entries = [...groups.entries()].sort(
    (a, b) => b[1].length - a[1].length,
  );
  const [g, h] = entries.map(([s]) => s);
  const [first, second] = entries.map(([, v]) => v.length);
  steps.push(
    `순서대로 쓰면 ${normalized.map((s) => `$${s}$`).join(", ")}이다. 좌변이 같은 두 식을 빼면 좌변은 $0$이다. 우변도 같으면 $0=0$이 되어 $y$를 아무 수로 골라도 $x$가 정해지므로 해가 무수히 많다. 우변이 다르면 $0$이 아닌 수가 $0$과 같아야 하므로 해가 없다.`,
    `좌변이 다른 두 식을 빼면 $y$의 계수가 $${g}-${factor(h)}=${g - h}\\ne0$이므로 $y$와 $x$가 하나씩 정해진다. 그러므로 좌변이 같은 카드끼리만 세면 된다. 한 쌍을 어느 순서로 골라도 같으므로 서로 다른 두 장을 차례로 고르는 수를 $2$로 나눈다.`,
  );
  let equalCount = 0,
    conflicts = 0;
  for (const [s, values] of entries) {
    const n = values.length;
    const frequencies = [...new Set(values)].map((v) => ({
      v,
      count: values.filter((x) => x === v).length,
    }));
    const equals = frequencies.reduce((sum, z) => sum + choose(z.count), 0);
    equalCount += equals;
    conflicts += choose(n) - equals;
    const copies = frequencies.filter((z) => z.count > 1);
    steps.push(
      `$x${s > 0 ? "+" : ""}${coefficient(s)}y$가 좌변인 카드 $${n}$장의 우변은 $${values.join(",")}$이다. 두 장을 고르는 수는 $${n}\\times${n - 1}\\div2=${choose(n)}$이다. ${copies.length ? copies.map(({ v, count }) => `우변이 $${v}$인 $${count}$장에서 같은 식을 고르는 수는 $${count}\\times${count - 1}\\div2=${choose(count)}$이다.`).join(" ") : "우변이 모두 달라 같은 식은 없다."} 따라서 해가 무수히 많은 쌍은 $${equals}$쌍, 해가 없는 쌍은 $${choose(n)}-${equals}=${choose(n) - equals}$쌍이다.`,
    );
  }
  const agree = infinite - equalCount,
    disagree = none - conflicts,
    size = agree + disagree;
  const [s, values] = entries.find(([, v]) => v.length === size)!;
  const a = d / s;
  if (!(agree > 0 && disagree > 0 && first !== second && Number.isInteger(a)))
    throw Error("두 가지 기록이 모두 필요합니다.");
  const answerValues = [...new Set(values)]
    .filter((v) => values.filter((x) => x === v).length === agree)
    .sort((u, v) => a * (u - v));
  const answer = answerValues.map((v) => `$(${a},${a * v})$`).join(", ");
  const lhs = `x${s > 0 ? "+" : ""}${coefficient(s)}y`;
  steps.push(
    `처음 카드끼리는 해가 무수히 많은 쌍이 $${equalCount}$쌍이고 해가 없는 쌍이 $${conflicts}$쌍이다. 마지막 카드로 새로 생긴 것은 각각 $${infinite}-${equalCount}=${agree}$쌍, $${none}-${conflicts}=${disagree}$쌍이다.`,
    `$a=0$이면 $${coefficient(d)}y=b$에서 $y$가 하나로 정해지고 어느 카드와 짝지어도 $x$까지 하나로 정해진다. 새로 생긴 두 기록을 설명할 수 없으므로 $a\\ne0$이다. $${last}$의 양변을 $a$로 나누면 $x${d > 0 ? "+" : "-"}\\frac{${Math.abs(d)}}{a}y=\\frac{b}{a}$이다.`,
    `이렇게 $x$의 계수를 맞춘 뒤 마지막 카드와 좌변이 같은 카드는 정확히 $${agree}+${disagree}=${size}$장이다. 두 무리의 크기가 $${first}$장과 $${second}$장이므로 $${lhs}$인 무리만 가능하다. 따라서 $\\frac{${d}}{a}=${s}$에서 $${coefficient(s)}a=${d}$이므로 $a=${d}\\div${factor(s)}=${a}$이다.`,
    `이 무리의 우변 $${values.join(",")}$ 중 정확히 $${agree}$번 나오는 수는 $${answerValues.join(",")}$뿐이다. 이 중 어느 하나가 $\\frac{b}{${a}}$와 같아야 하며 다른 수를 택하면 해가 무수히 많은 쌍의 수가 달라진다.`,
    ...answerValues.map(
      (v) =>
        `$\\frac{b}{${a}}=${v}$이면 $b=${a}\\times${factor(v)}=${a * v}$이다. 실제로 마지막 식 $${equation(a, d, a * v)}$의 양변을 $${a}$로 나누면 $${equation(1, s, v)}$이다. 이 식과 같은 카드가 $${agree}$장, 좌변만 같고 우변이 다른 카드가 $${size}-${agree}=${disagree}$장이므로 두 기록은 각각 $${equalCount}+${agree}=${infinite}$쌍, $${conflicts}+${disagree}=${none}$쌍이 된다.`,
    ),
    `두 기록에 맞는 무리와 그 안의 모든 우변을 확인했으므로 답은 ${answer}이다.`,
  );
  return {
    parameters: { cards, d, infinite, none },
    branch:
      answerValues.length === 1
        ? "한 식만 가능"
        : answerValues.length === 2
          ? "두 식이 가능"
          : "세 식이 가능",
    content: `각 카드에 적힌 방정식은 ${rows.map((v) => `$${v}$`).join(", ")}이다. 여기에 $${last}$가 적힌 카드를 한 장 더했다. 서로 다른 두 장을 순서 없이 골라 연립하면 해가 무수히 많은 경우는 $${infinite}$가지이고 해가 없는 경우는 $${none}$가지이다. ${ask}.`,
    answer,
    steps,

    methods: [
      mark(
        `좌변이 같은 카드 $${first}$장과 $${second}$장으로 나누고 처음에 해가 무수히 많은 $${equalCount}$쌍과 해가 없는 $${conflicts}$쌍을 구했다.`,
        `각 식의 $x$ 계수를 맞추어 $y$ 계수가 $${g}$인 카드와 $${h}$인 카드를 분류했다.`,
        `$${rows[0]}$과 $${rows[1]}$부터 모든 카드 쌍에서 상대 식의 $x$ 계수를 양변에 곱하고 빼어 남는 $y$ 계수와 상수항이 각각 $0$인지 조사했다.`,
        `처음부터 해가 없는 쌍이 $${conflicts}$쌍인데 이를 빼지 않고 마지막 카드만으로 $${none}$쌍이 생긴다고 보았다.`,
      ),
      mark(
        `새로 생긴 두 종류의 쌍을 합한 $${size}$로 $y$ 계수를 정하고 $a=0$을 배제해 $a=${a}$를 얻었다.`,
        `새로 생긴 쌍 중 해가 무수히 많은 경우가 $${infinite}-${equalCount}=${agree}$가지임을 구했다.`,
        `마지막 카드와 짝지을 때 해가 한 쌍뿐인 카드가 $${cards.length - size}$장임을 이용하여 마지막 식과 좌변이 다른 무리를 찾았다.`,
        `좌변이 같은 카드를 셀 때 해가 없는 $${disagree}$쌍만 세고 해가 무수히 많은 $${agree}$쌍을 빠뜨렸다.`,
      ),
      mark(
        `$${lhs}$인 무리에서 정확히 $${agree}$번 나오는 각 수를 찾아 $b$로 바꾼 뒤 두 기록을 확인했다.`,
        `우변이 $${answerValues[0]}$인 카드에서 가능한 $b=${a * answerValues[0]}$를 하나 얻었다.`,
        `무리의 각 식을 $${a}$배 하여 $${last}$와 같은 식이 몇 번 생기는지 세고, 새로운 우변을 써서는 같은 식이 생기지 않음을 보였다.`,
        `$\\frac{b}{${a}}=${answerValues[0]}$에서 양변에 $${a}$를 곱하지 않고 $b=${answerValues[0]}$로 보았다.`,
      ),
    ],
  };
}

export const equationCards = medium({
  id: "reasoning-m2-reach-equation-cards",
  section: special,
  title: "한 장을 더한 방정식 카드",
  insight:
    "카드 수와 방정식의 종류 수가 다를 수 있다. 두 기록에서 원래 있던 쌍을 빼고 나면 새 식과 좌변이 같은 카드 수와 우변까지 같은 카드 수를 구분할 수 있다.",
  cases: packs.map(make),
  solve(content, figure) {
    const [[given], [last], [many, none]] = read(
      content,
      figure,
      /각 카드에 적힌 방정식은 ((?:\$[^$]{5,16}\$, ){4,6}\$[^$]{5,16}\$)이다/,
      /여기에 \$ax([+-](?:[2-9]|[1-9]\d)?)y=b\$가 적힌 카드를 한 장 더했다/,
      /서로 다른 두 장을 순서 없이 골라 연립하면 해가 무수히 많은 경우는 \$([1-9]\d?)\$가지이고 해가 없는 경우는 \$([1-9]\d?)\$가지이다/,
      ask,
    );
    const signedOne = (v: string) => Number(v.length === 1 ? v + "1" : v);
    const rows = given.split(", ").map((eq): Row => {
      const parts =
        /^\$(-?[2-9]?)x([+-](?:[2-9]|[1-9]\d)?)y=(-?[1-9]\d?)\$$/.exec(eq);
      if (!parts) throw Error("카드에 적힌 식의 계수를 확인하세요.");
      return [
        parts[1] === "-" ? -1 : Number(parts[1] || 1),
        signedOne(parts[2]),
        Number(parts[3]),
      ];
    });
    const d = signedOne(last);
    function tally(data: readonly Row[]) {
      let both = 0,
        neither = 0;
      for (const [i, [x, y, c]] of data.entries())
        for (let j = 0; j < i; j++) {
          const [u, v, w] = data[j];
          if (x * v !== y * u) continue;
          if (y * w === v * c) both++;
          else neither++;
        }
      return { both, neither };
    }
    if (tally(rows).both >= Number(many))
      throw Error("마지막 식의 우변이 정해지지 않습니다.");
    // A new infinite pair must exist. Try each known card as that pair's
    // partner and count every pair again by cross multiplication.
    const found = new Map<string, number>();
    for (const row of rows) {
      const { both, neither } = tally([...rows, row]);
      if (both !== Number(many) || neither !== Number(none)) continue;
      const [x, y, c] = row;
      found.set(`$(${ratio(x * d, y)},${ratio(c * d, y)})$`, (c * d) / y);
    }
    if (!found.size) throw Error("두 기록에 맞는 카드가 없습니다.");
    return [...found.keys()]
      .sort((a, b) => found.get(a)! - found.get(b)!)
      .join(", ");
  },
});
