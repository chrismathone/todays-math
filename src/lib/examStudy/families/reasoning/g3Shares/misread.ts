import type { ReasoningCase } from "../types";
import {
  divide,
  fraction,
  mark,
  minus,
  plus,
  read,
  requireGivens,
  shares,
  times,
  tuple,
  unitShare,
} from "./common";

type Facts = readonly [
  a: number,
  b: number,
  gapA: number,
  gapB: number,
  bound: number,
  more: boolean,
];
const shelves: readonly Facts[] = [
  [5, 7, 3, 1, 66, true],
  [6, 7, 4, 1, 68, true],
  [4, 7, 1, 1, 62, true],
  [5, 7, 2, 3, 63, true],
  [5, 6, 3, 2, 64, false],
  [5, 8, 3, 1, 96, false],
  [4, 6, 1, 2, 60, false],
  [5, 6, 2, 3, 69, false],
  [4, 5, 2, 1, 28, true],
  [6, 8, 3, 2, 66, true],
  [4, 7, 1, 4, 33, true],
  [5, 8, 1, 3, 60, true],
  [4, 7, 2, 1, 80, false],
  [4, 6, 2, 1, 66, false],
  [4, 5, 1, 1, 50, false],
  [3, 4, 1, 1, 32, false],
];

function restore(name: string, d: number, gap: number) {
  const fewer = d - gap,
    more = d + gap;
  return `${name} 상자에서 민우는 ${d}자루를 꺼냈다. 바른 수와 ${gap}자루 차이가 나므로 바른 한 묶음은 ${minus(d, gap)}자루 또는 ${plus(d, gap)}자루이다. 같은 묶음이 ${d}개이므로 처음에는 ${times(fewer, d)}자루 또는 ${times(more, d)}자루였다.`;
}
function make([a, b, gapA, gapB, bound, more]: Facts): ReasoningCase {
  const accepted: number[][] = [],
    trials: string[] = [];
  const lowA = a * (a - gapA),
    highA = a * (a + gapA);
  const lowB = b * (b - gapB),
    highB = b * (b + gapB);
  const rule = more ? "많" : "적";
  for (const x of [lowA, highA])
    for (const y of [lowB, highB]) {
      const valid = more ? x + y > bound : x + y < bound;
      if (valid) accepted.push([x, y]);
      const compare = x + y === bound ? "같" : x + y > bound ? "많" : "적";
      const why =
        compare === "같" ? `${bound}자루와 같` : `${bound}자루보다 ${compare}`;
      trials.push(
        `${tuple([x, y])}이면 모두 ${plus(x, y)}자루로 ${why}으므로 ${valid ? "가능하다" : "맞지 않는다"}.`,
      );
    }
  const answer = accepted.map(tuple).join(", ");
  const check = (v: number, d: number) =>
    v / d > d ? minus(v / d, d) : minus(d, v / d);
  return {
    parameters: { a, b, gapA, gapB, bound, more },
    branch:
      accepted.length === 3
        ? "두 상자에서 한 가지씩 고른 네 짝 중 하나만 제외"
        : accepted[0][0] === accepted[1][0]
          ? "가 상자의 처음 수가 결정"
          : "나 상자의 처음 수가 결정",
    content: `가 상자에 든 연필의 ${fraction(1, a)}, 나 상자에 든 연필의 ${fraction(1, b)}만큼을 꺼내야 합니다. 민우는 각 상자에서 분모만큼 꺼냈습니다. 꺼내야 할 수와의 차는 가에서 ${gapA}자루, 나에서 ${gapB}자루였습니다. 처음 두 상자의 연필을 합하면 ${bound}자루보다 ${more ? "많았습니다" : "적었습니다"}. 처음 연필 수를 가, 나 순서로 짝지어 모두 구하고 민우의 생각이 왜 틀렸는지 설명하세요.`,
    answer,
    steps: [
      `분모는 연필을 같은 수씩 몇 묶음으로 나눌지를 나타낸다. ${fraction(1, a)}만큼은 가의 ${a}묶음 중 한 묶음이고 ${fraction(1, b)}만큼은 나의 ${b}묶음 중 한 묶음이다. 민우는 묶음 수를 한 묶음에 든 연필 수로 잘못 보았다.`,
      restore("가", a, gapA),
      restore("나", b, gapB),
      `차만 알 때에는 바른 수가 더 많은 경우와 더 적은 경우가 모두 있다. 가와 나에서 두 가지 중 하나씩 골라 ${times(2, 2)}가지를 살핀다. 합이 ${bound}자루와 같은 경우는 ${bound}자루보다 ${rule}다는 조건에 맞지 않는다.`,
      ...trials,
      ...accepted.map(
        ([x, y]) =>
          `${tuple([x, y])}을 확인하면 꺼내야 할 연필은 가에서 ${divide(x, a)}자루, 나에서 ${divide(y, b)}자루이다. 민우가 꺼낸 수와의 차는 각각 ${check(x, a)}자루, ${check(y, b)}자루로 맞는다.`,
      ),
      `따라서 처음 연필 수를 가, 나 순서로 짝지으면 ${answer}이다.`,
    ],
    methods: [
      mark(
        `분모 ${a}와 ${b}는 묶음 수이며 한 묶음에 든 수는 각 상자의 처음 수를 그 분모로 나눠야 함을 설명한다.`,
        `가 상자에서 ${fraction(1, a)}은 같은 수씩 나눈 ${a}묶음 중 하나라고 설명한다.`,
        `가 상자에서 민우가 꺼낸 ${a}자루가 맞으려면 처음 ${a * a}자루여야 하며 그러면 ${gapA}자루 차이가 날 수 없음을 보인다.`,
        `민우처럼 분모 ${b}를 나 상자에서 꺼낼 자루 수로 정한다.`,
      ),
      mark(
        `가에서 ${lowA}자루와 ${highA}자루, 나에서 ${lowB}자루와 ${highB}자루가 가능한 까닭을 곱셈으로 설명한다.`,
        `바른 수가 가에서는 ${a - gapA}자루 또는 ${a + gapA}자루일 수 있음을 구한다.`,
        `처음 수를 각 분모만큼씩 늘려 한 묶음의 수와 분모의 차가 ${gapA}와 ${gapB}가 되는 곳을 각각 표시한다.`,
        `민우가 가에서 늘 더 ${accepted[0][0] === highA ? "많이" : "적게"} 꺼냈다고 단정하여 가에서 ${accepted[0][0]}자루인 경우를 살피지 않는다.`,
      ),
      mark(
        `네 짝의 합을 모두 비교해 ${bound}자루보다 ${rule}은 ${accepted.length}짝을 남기고 실제 꺼낼 수의 차를 확인한다.`,
        `${tuple(accepted[0])}의 합이 조건에 맞음을 보인다.`,
        `가 상자의 두 가지 수를 각각 ${bound}에서 뺀 뒤 나의 처음 수가 그 결과보다 ${rule}은지 비교한다.`,
        `두 상자에 꼭 ${bound}자루가 있는 짝도 포함한다.`,
      ),
    ],
  };
}

export const misread = shares({
  id: "reasoning-g3-shares-misread",
  section: unitShare,
  difficulty: "심화중",
  title: "민우가 꺼낸 두 상자의 연필",
  insight:
    "묶음 수와 한 묶음에 든 수를 거꾸로 읽은 실수를 찾아야 한다. 차가 같아도 더 꺼낸 경우와 덜 꺼낸 경우가 있어 두 상자를 함께 살펴야 한다.",
  cases: shelves.map(make),
  solve(content, figure) {
    const [p, q, g, h, t, word] = read(
      content,
      figure,
      /^가 상자에 든 연필의 \$\\frac\{1\}\{([2-9])\}\$, 나 상자에 든 연필의 \$\\frac\{1\}\{([2-9])\}\$만큼을 꺼내야 합니다\. 민우는 각 상자에서 분모만큼 꺼냈습니다\. 꺼내야 할 수와의 차는 가에서 \$([1-9])\$자루, 나에서 \$([1-9])\$자루였습니다\. 처음 두 상자의 연필을 합하면 \$([1-9]\d?)\$자루보다 (많았습니다|적었습니다)\. 처음 연필 수를 가, 나 순서로 짝지어 모두 구하고 민우의 생각이 왜 틀렸는지 설명하세요\.$/,
    );
    // Try all possible initial stocks by actually sharing out the pencils.
    // Above 162 even the smallest possible share exceeds 9+9.
    const stocks = (d: number, gap: number) => {
      const out: number[] = [];
      for (let amount = d; amount <= 162; amount++)
        if (amount % d === 0 && Math.abs(amount / d - d) === gap)
          out.push(amount);
      return out;
    };
    const results: string[] = [];
    for (const x of stocks(+p, +g))
      for (const y of stocks(+q, +h))
        if (word === "많았습니다" ? x + y > +t : x + y < +t)
          results.push(tuple([x, y]));
    requireGivens(results.length > 0);
    return results.join(", ");
  },
});
