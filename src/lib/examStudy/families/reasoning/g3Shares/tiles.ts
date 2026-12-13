import type { ReasoningCase } from "../types";
import {
  fraction,
  kinds,
  list,
  mark,
  n,
  read,
  requireGivens,
  shares,
} from "./common";

type Racks = readonly [tops: readonly number[], bottoms: readonly number[]];
// The first half has an unavoidable numerator. The second half has an
// unavoidable denominator. Each pair of racks has two possible equal labels.
const racks: readonly Racks[] = [
  [
    [3, 4, 5, 6, 11],
    [3, 4, 8, 9, 10],
  ],
  [
    [3, 4, 6, 9, 12],
    [3, 7, 8, 9, 11],
  ],
  [
    [5, 6, 9, 10, 14],
    [5, 7, 9, 11, 12],
  ],
  [
    [3, 4, 6, 9, 12],
    [3, 5, 8, 9, 10],
  ],
  [
    [3, 4, 8, 11, 12],
    [6, 7, 8, 9, 11],
  ],
  [
    [5, 7, 9, 11, 14],
    [6, 7, 9, 10, 12],
  ],
  [
    [3, 5, 7, 10, 12],
    [4, 5, 8, 9, 10],
  ],
  [
    [3, 6, 8, 11, 12],
    [4, 6, 7, 10, 11],
  ],
  [
    [6, 7, 9, 10, 13],
    [5, 6, 9, 11, 14],
  ],
  [
    [3, 4, 5, 8, 9],
    [2, 4, 7, 8, 10],
  ],
  [
    [5, 6, 8, 10, 11],
    [3, 7, 8, 10, 12],
  ],
  [
    [6, 8, 10, 13, 14],
    [5, 9, 11, 13, 14],
  ],
  [
    [3, 4, 8, 9, 11],
    [2, 5, 7, 9, 11],
  ],
  [
    [5, 7, 8, 10, 11],
    [3, 6, 7, 10, 12],
  ],
  [
    [6, 9, 10, 11, 14],
    [5, 8, 10, 13, 14],
  ],
  [
    [4, 7, 9, 10, 12],
    [3, 5, 8, 10, 12],
  ],
];
type Pair = readonly [one: number, top: number, bottom: number];
const print = ([one, top, bottom]: Pair) =>
  n(`(\\frac{${one}}{${one}},\\frac{${top}}{${bottom}})`);

function make([tops, bottoms]: Racks): ReasoningCase {
  const common = tops.filter((v) => bottoms.includes(v));
  const high = tops[4] > bottoms[4];
  const fixed = high ? tops[4] : bottoms[0];
  const place = high ? "분자" : "분모";
  const choices: Pair[] = [];
  const trials: string[] = [];
  for (const eq of common) {
    const others = (high ? bottoms : tops).filter((x) => x !== eq);
    trials.push(
      `${fraction(eq, eq)}을 만들면 ${fixed}와 짝지을 수 있는 ${high ? "분모" : "분자"}는 ${list(others)}이다. 그중 하나를 정하면 나머지 세 분수는 모두 진분수여야 한다.`,
    );
    for (const value of others) {
      const p = high ? fixed : value,
        q = high ? value : fixed;
      const u = tops.filter((x) => x !== p && x !== eq);
      const v = bottoms.filter((x) => x !== q && x !== eq);
      const bad = u.findIndex((x, i) => x >= v[i]);
      const test = `${fraction(p, q)}을 만들면`;
      if (bad >= 0) {
        const need = v.slice(0, bad + 1);
        const free = u.filter((x) => x < v[bad]);
        const reason = free.length
          ? `${v[bad]}보다 작은 분자 카드는 ${list(free)}뿐이어서 ${need.length}장이 되지 않는다.`
          : `남은 분자 중 가장 작은 ${u[0]}도 ${v[bad]}보다 작지 않다.`;
        trials.push(
          `${test} 남은 분자 카드는 ${list(u)}이다. 분모 ${list(need)}에 쓸 분자는 모두 ${v[bad]}보다 작아야 하는데 ${reason} 따라서 이 경우는 불가능하다.`,
        );
      } else {
        const entry = [eq, p, q] as const;
        choices.push(entry);
        const actual = u.map((x, i) => fraction(x, v[i]));
        const compare = u.map((x, i) => n(`${x}<${v[i]}`));
        trials.push(
          `${test} 남은 카드로 ${actual.join(", ")}을 만들 수 있다. 차례로 ${compare.join(", ")}이므로 세 분수는 모두 진분수이다. 따라서 가능한 짝에 ${print(entry)}도 들어간다.`,
        );
      }
    }
  }
  const answer = choices.map(print).join(", ");
  const oneList = common.map((x) => fraction(x, x)).join(", ");
  return {
    parameters: { tops, bottoms },
    branch: high
      ? "가장 큰 분자가 반드시 큰 가분수에 쓰임"
      : "가장 작은 분모가 반드시 큰 가분수에 쓰임",
    content: `분자 카드 ${list(tops)}와 분모 카드 ${list(bottoms)}를 한 장씩 짝지어 모두 한 번씩 썼습니다. 만든 다섯 분수 중 가분수가 두 개이고 그중 하나만 $1$입니다. 가능한 가분수 두 개의 짝을 값이 $1$인 것부터 적어 모두 구하고 이유를 설명하세요.`,
    answer,
    steps: [
      `분자가 분모와 같아도 가분수이고 그 값은 $1$이다. 가분수 두 개 중 하나만 $1$이므로 다른 하나는 분자가 분모보다 크다. 나머지 세 개는 분자가 분모보다 작은 진분수이다.`,
      high
        ? `분자 ${fixed}는 가장 큰 분모 ${bottoms[4]}보다도 크다. 어느 분모와 짝지어도 값이 $1$보다 크므로 값이 $1$보다 큰 가분수의 분자는 반드시 ${fixed}이다.`
        : `분모 ${fixed}는 가장 작은 분자 ${tops[0]}보다도 작다. 어느 분자와 짝지어도 값이 $1$보다 크므로 값이 $1$보다 큰 가분수의 분모는 반드시 ${fixed}이다.`,
      `두 종류의 카드에 공통으로 적힌 수는 ${list(common)}뿐이다. 따라서 값이 $1$인 분수는 ${oneList} 중 하나이다.`,
      `각 카드는 한 번씩만 쓴다. 남은 분모가 작으면 그보다 작은 분자와 짝지어야 하므로 작은 분모부터 쓸 분자가 충분한지 살핀다. 같은 수가 적힌 두 카드로는 진분수를 만들 수 없다.`,
      ...trials,
      `이렇게 하면 값이 $1$인 분수와 ${place} ${fixed}의 짝을 정하는 모든 경우를 살핀 것이다. 가능한 가분수의 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가분수 중 값이 $1$인 분수는 ${oneList} 중 하나이고 나머지 가분수의 ${place}는 ${fixed}임을 설명한다.`,
        `${fraction(common[0], common[0])}처럼 두 카드의 수가 같아도 가분수임을 밝힌다.`,
        `카드에 적힌 수마다 만들 수 있는 진분수를 표시해 ${place} ${fixed}가 어느 진분수에도 들어가지 못하고 같은 수가 적힌 상대 카드도 없음을 찾는다.`,
        `값이 $1$인 분수를 빼고도 분자가 더 큰 분수를 두 개 만들어야 한다고 본다.`,
      ),
      mark(
        `값이 $1$인 두 후보에서 각각 ${fixed}와 짝지을 카드 네 장을 살피고 작은 분모보다 작은 분자가 모자란 경우를 제외한다.`,
        `${fraction(common[0], common[0])}에 쓴 두 카드를 빼고 ${fixed}의 짝을 찾는다.`,
        `두 가분수를 정하고 남은 가장 큰 분자부터 큰 분모와 짝지어 그 분자보다 큰 분모가 부족한 경우를 뺀다.`,
        `분모에 맞는 작은 수가 하나씩 보이기만 하면 같은 분자 카드를 여러 번 쓸 수 있다고 본다.`,
      ),
      mark(
        `남긴 ${choices.length}가지에서 실제로 진분수 세 개를 더 만들어 모든 카드를 한 번씩 쓸 수 있음을 확인한다.`,
        `${print(choices[0])}에 맞는 나머지 진분수 세 개를 만든다.`,
        `분자를 고정하고 분모 카드를 빠짐없이 늘어놓아 값이 $1$인 분수가 하나이고 가분수가 두 개인 줄에서 서로 다른 짝만 남긴다.`,
        `남은 카드로 진분수 세 개를 만들 수 있는지 확인하지 않고 ${fixed}의 짝이 모두 가능하다고 본다.`,
      ),
    ],
  };
}

export const tiles = shares({
  id: "reasoning-g3-shares-tiles",
  section: kinds,
  difficulty: "심화상",
  title: "위아래 카드를 짝지어 만든 분수",
  insight:
    "값이 같은 두 카드와 반드시 분자가 더 큰 분수에 써야 하는 카드를 구별해야 한다. 남긴 카드로 서로 다른 짝을 만들 자리가 충분한지도 밝혀야 한다.",
  cases: racks.map(make),
  solve(content, figure) {
    const row = String.raw`(\$[1-9]\d?\$(?:, \$[1-9]\d?\$){4})`;
    const [up, down] = read(
      content,
      figure,
      new RegExp(
        String.raw`^분자 카드 ${row}(?:과|와) 분모 카드 ${row}(?:을|를) 한 장씩 짝지어 모두 한 번씩 썼습니다\. 만든 다섯 분수 중 가분수가 두 개이고 그중 하나만 \$1\$입니다\. 가능한 가분수 두 개의 짝을 값이 \$1\$인 것부터 적어 모두 구하고 이유를 설명하세요\.$`,
      ),
    );
    const a = up.match(/\d+/g)!.map(Number),
      b = down.match(/\d+/g)!.map(Number);
    requireGivens(new Set(a).size === 5 && new Set(b).size === 5);
    const hits = new Map<string, Pair>();
    // Traverse complete assignments. The reader makes no assumption that
    // either extreme card is forced, or that there are two common labels.
    function fill(
      i: number,
      unused: number[],
      equal?: number,
      large?: [number, number],
    ) {
      if (i === 5) {
        if (equal && large) {
          const answer = [equal, ...large] as const;
          hits.set(print(answer), answer);
        }
        return;
      }
      for (const denominator of unused) {
        const rest = unused.filter((x) => x !== denominator);
        if (a[i] < denominator) fill(i + 1, rest, equal, large);
        else if (a[i] === denominator) {
          if (!equal) fill(i + 1, rest, a[i], large);
        } else if (!large) fill(i + 1, rest, equal, [a[i], denominator]);
      }
    }
    fill(0, b);
    requireGivens(hits.size > 0);
    return [...hits.values()]
      .sort(([a, b, c], [x, y, z]) => a - x || b - y || c - z)
      .map(print)
      .join(", ");
  },
});
