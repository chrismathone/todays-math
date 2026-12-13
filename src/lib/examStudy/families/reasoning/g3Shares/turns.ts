import type { ReasoningCase } from "../types";
import {
  fraction,
  kinds,
  mark,
  minus,
  plus,
  range,
  read,
  requireGivens,
  shares,
  tuple,
} from "./common";

type Facts = readonly [
  total: number,
  before: number,
  turned: number,
  after: number,
];
const changes: readonly Facts[] = [
  [13, 10, 10, 11],
  [14, 8, 12, 11],
  [14, 9, 8, 13],
  [14, 9, 12, 11],
  [14, 9, 9, 12],
  [14, 9, 12, 10],
  [13, 10, 9, 12],
  [16, 10, 13, 12],
  [13, 11, 10, 10],
  [15, 11, 13, 8],
  [14, 13, 8, 9],
  [14, 11, 12, 9],
  [14, 12, 9, 9],
  [14, 10, 12, 9],
  [13, 12, 9, 10],
  [15, 12, 13, 8],
];

function make([total, before, turned, after]: Facts): ReasoningCase {
  const proper = total - before;
  const more = before < after;
  const diff = Math.abs(before - after);
  const minimum = Math.max(turned - before, after - before, 0);
  const possible = range(minimum, proper);
  const pairs: string[] = [];
  const trials = possible.map((p) => {
    const greater = more ? p - diff : p + diff;
    const selected = turned - p;
    const ones = selected - greater;
    const result = tuple([p, ones]);
    pairs.push(result);
    return `처음 진분수였던 카드를 ${p}장 고르면 가분수는 ${minus(turned, p)}장 고른다. 가분수에서 진분수로 바뀌어야 할 카드는 ${more ? minus(p, diff) : plus(p, diff)}장이므로 값이 $1$인 카드는 ${minus(selected, greater)}장이다. 실제로 이대로 고르면 가분수는 ${minus(before, greater)}장이 남고 ${p}장이 보태져 ${plus(before - greater, p)}장이 된다. 따라서 ${result}이 가능하다.`;
  });
  const answer = pairs.join(", ");
  return {
    parameters: { total, before, turned, after },
    branch:
      turned > Math.max(before, after)
        ? "두 종류를 모두 바꾸어야 함"
        : more
          ? "진분수만 가분수로 바뀌어도 가능"
          : "가분수만 진분수로 바뀌어도 가능",
    content: `자연수 두 개를 분자와 분모로 쓴 분수 카드 ${total}장 중 가분수가 ${before}장입니다. ${turned}장을 골라 각각 분자와 분모를 맞바꾸어 쓰니 전체에서 가분수가 ${after}장이 되었습니다. 고른 카드 중 처음에 진분수였던 카드 수와 값이 $1$인 카드 수를 이 순서로 짝지어 가능한 경우를 모두 구하고 이유를 설명하세요.`,
    answer,
    steps: [
      `분자와 분모를 바꾸면 ${fraction(2, 3)}은 ${fraction(3, 2)}가 되듯이 진분수는 가분수가 된다. 분자가 분모보다 큰 가분수는 반대로 진분수가 된다. 하지만 ${fraction(3, 3)}처럼 분자와 분모가 같으면 값이 $1$인 가분수로 그대로 남는다.`,
      `처음 진분수는 ${minus(total, before)}장이다. 가분수가 ${more ? minus(after, before) : minus(before, after)}장 ${more ? "늘었" : "줄었"}으므로 ${more ? "진분수에서 가분수로" : "가분수에서 진분수로"} 바뀐 카드가 반대로 바뀐 카드보다 ${diff}장 많다.`,
      more
        ? `진분수를 ${diff}장보다 적게 고르면 모두 가분수가 되어도 ${diff}장 늘지 못한다. 진분수를 고른 수에서 ${diff}장을 빼면 가분수에서 진분수로 바뀌어야 하는 수가 나온다.`
        : `진분수를 고른 수에 ${diff}장을 더하면 가분수에서 진분수로 바뀌어야 하는 수가 나온다. 진분수를 한 장도 고르지 않는다면 가분수 ${diff}장이 진분수로 바뀌어야 한다.`,
      `처음 가분수는 ${before}장뿐이다. ${turned > before ? `고른 ${turned}장 중 적어도 ${minus(turned, before)}장은 처음에 진분수였다.` : `가분수만으로도 ${turned}장을 고를 수 있으므로 고를 장수 때문에 진분수가 꼭 들어갈 필요는 없다.`} 두 조건을 함께 보면 진분수는 ${minimum}장부터 ${proper}장까지 살피면 된다.`,
      `고른 가분수 중 진분수로 바뀌는 카드를 빼면 값이 $1$인 카드만 남는다. 이 수가 정해지면 고른 세 종류의 카드를 각각 ${fraction(2, 3)}, ${fraction(3, 2)}, ${fraction(3, 3)}과 같은 분수로 채울 수 있다. 고르지 않은 카드는 처음의 종류별 장수에 맞추어 채우면 된다.`,
      ...trials,
      `처음 진분수였던 카드 수마다 값이 $1$인 카드 수가 하나씩 정해진다. 따라서 구하는 짝은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `값이 $1$인 가분수는 바뀌지 않고 나머지 두 종류는 서로 바뀌므로 두 방향으로 바뀐 장수의 차가 ${diff}임을 보인다.`,
        `분자와 분모가 같은 카드가 바꾼 뒤에도 가분수임을 설명한다.`,
        `처음 진분수 ${proper}장과 나중 진분수 ${total - after}장의 차를 이용해 가분수의 변화를 거꾸로 확인한다.`,
        `${before}장의 가분수를 모두 값이 $1$보다 큰 수라고 보고 바꾼 가분수가 전부 진분수가 된다고 본다.`,
      ),
      mark(
        `처음 두 종류의 장수와 ${turned}장을 고른다는 조건으로 처음 진분수였던 카드를 ${minimum}장부터 ${proper}장까지 살핀다.`,
        `처음 진분수는 모두 ${proper}장이라고 구한다.`,
        `고르지 않은 ${total - turned}장에 진분수가 몇 장 남는지에 따라 고른 진분수와 가분수의 수를 구분한다.`,
        `고른 카드 중 처음 진분수가 ${proper + 1}장인 경우까지 넣는다.`,
      ),
      mark(
        `고른 가분수에서 진분수로 바뀐 수를 빼서 ${pairs.length}가지 짝을 구하고 가분수가 ${after}장으로 바뀜을 확인한다.`,
        `${pairs[0]}일 때 두 방향으로 바뀐 장수를 바르게 구한다.`,
        `세 종류 카드의 예를 만든 뒤 실제로 ${turned}장의 분자와 분모를 바꾸어 가분수가 ${after}장인 것만 추린다.`,
        `처음 가분수 ${before}장에서 바뀐 것만 빼고 고르지 않은 카드까지 모두 값이 $1$이라고 본다.`,
      ),
    ],
  };
}

export const turns = shares({
  id: "reasoning-g3-shares-turns",
  section: kinds,
  difficulty: "심화중",
  title: "다시 쓴 분수 카드",
  insight:
    "값이 $1$인 가분수는 분자와 분모를 바꾸어도 같은 분수이다. 두 방향의 변화가 서로 지워지는 부분과 바뀌지 않은 카드를 나누어 세어야 한다.",
  cases: changes.map(make),
  solve(content, figure) {
    const [t, b, k, f] = read(
      content,
      figure,
      /^자연수 두 개를 분자와 분모로 쓴 분수 카드 \$([1-9]\d?)\$장 중 가분수가 \$([1-9]\d?)\$장입니다\. \$([1-9]\d?)\$장을 골라 각각 분자와 분모를 맞바꾸어 쓰니 전체에서 가분수가 \$([1-9]\d?)\$장이 되었습니다\. 고른 카드 중 처음에 진분수였던 카드 수와 값이 \$1\$인 카드 수를 이 순서로 짝지어 가능한 경우를 모두 구하고 이유를 설명하세요\.$/,
    ).map(Number);
    requireGivens(b <= t && k <= t && f <= t);
    // Fill the selected slots with counts of 1/2, 2/2 and 3/2. Count
    // all improper fractions forward before and after the exchange.
    const results: string[] = [];
    for (let small = 0; small <= k; small++)
      for (let equal = 0; equal <= k - small; equal++) {
        const large = k - small - equal;
        const untouched = b - large - equal;
        if (untouched < 0 || untouched > t - k) continue;
        if (untouched + equal + small === f)
          results.push(tuple([small, equal]));
      }
    requireGivens(results.length > 0);
    return results.join(", ");
  },
});
