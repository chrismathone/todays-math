import { list, mark, medium, read } from "../m1Medium/shared";
import { tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";

// Each row has a different arrangement of repeated magnitudes and a rank
// that actually excludes at least one otherwise possible neighbour.
const givens = [
  [[1, 3, 6, 7, 9, 11, 11], 3, 5],
  [[2, 5, 6, 8, 10, 10, 11], -5, 4],
  [[3, 4, 4, 6, 8, 9, 9], 4, 5],
  [[1, 3, 5, 6, 9, 10, 10], -5, 3],
  [[2, 4, 5, 5, 8, 9, 10], 5, 5],
  [[2, 2, 3, 6, 7, 8, 10], -6, 3],
  [[1, 1, 4, 5, 5, 6, 8, 11, 11], 5, 7],
  [[3, 3, 4, 5, 7, 10, 12, 13], -7, 3],
  [[0, 1, 2, 4, 7, 9, 9], 2, 5],
  [[0, 1, 3, 6, 8, 9, 10, 10], -3, 3],
  [[0, 2, 5, 5, 7, 8, 9], 5, 5],
  [[0, 3, 5, 6, 7, 8, 10, 10], -6, 3],
  [[0, 2, 3, 4, 4, 5, 7, 10, 10], 4, 7],
  [[0, 1, 2, 3, 3, 5, 8, 9, 9, 11], -3, 4],
] as const;

function subsets(values: readonly number[]) {
  let choices: number[][] = [[]];
  for (const v of values)
    choices = choices.concat(choices.map((a) => [...a, v]));
  return choices;
}
const sorted = (ns: number[]) => ns.sort((x, y) => x - y);

function make([
  magnitudes,
  pivot,
  rank,
]: (typeof givens)[number]): ReasoningCase {
  const values: number[] = [...magnitudes];
  const target = Math.abs(pivot);
  const negative = pivot < 0;
  const sign = negative ? -1 : 1;
  const outerSide = negative ? "앞" : "뒤",
    innerSide = negative ? "뒤" : "앞";
  const same = negative ? "음수" : "양수";
  const farther = negative ? rank - 1 : values.length - rank;
  const unique = [...new Set(values)];
  const repeated = unique.filter(
    (n) => values.indexOf(n) !== values.lastIndexOf(n),
  );
  const fixed = sorted(repeated.flatMap((n) => [-n, n]));
  const farFixed = repeated.filter((n) => n > target);
  const outer = unique.filter((n) => n > target && !repeated.includes(n));
  const inner = unique.filter(
    (n) => n > 0 && n < target && !repeated.includes(n),
  );
  const zero = values[0] === 0;
  const nearFixed = [
    ...fixed.filter((n) => Math.abs(n) < target),
    ...(zero ? [0] : []),
  ];
  const quota = farther - farFixed.length;
  const farCases = subsets(outer)
    .filter((picked) => picked.length === quota)
    .map((picked) => {
      const side = sorted([...farFixed, ...picked].map((n) => sign * n));
      const neighbour = sign * Math.min(...farFixed, ...picked);
      const signed = outer.map((n) =>
        picked.includes(n) ? sign * n : -sign * n,
      );
      return { side, neighbour, signed };
    });
  const nearCases = subsets(inner).map((positive) => {
    const signed = sorted([
      ...nearFixed,
      ...inner.map((n) => (positive.includes(n) ? n : -n)),
    ]);
    const neighbour = negative ? signed[0] : signed[signed.length - 1];
    return { signed, neighbour };
  });
  const byPair = new Map<string, { pair: number[]; order: number[] }>();
  for (const far of farCases)
    for (const near of nearCases) {
      const pair = sorted([far.neighbour, near.neighbour]);
      const other = fixed.filter((n) => Math.abs(n) >= target);
      const order = sorted([
        ...far.signed,
        ...near.signed,
        ...other,
        ...(other.includes(pivot) ? [] : [pivot]),
      ]);
      byPair.set(pair.join(","), { pair, order });
    }
  const results = [...byPair.values()].sort(
    (a, b) => a.pair[0] - b.pair[0] || a.pair[1] - b.pair[1],
  );
  const answer = tuples(results.map((r) => r.pair));
  const fartherText = negative ? `${rank}-1` : `${values.length}-${rank}`;
  // Without the rank, only the forced outer values need keep this sign.
  const trap =
    sign * (farFixed.length ? Math.min(...farFixed) : Math.max(...outer));
  return {
    parameters: { magnitudes, pivot, rank },
    branch: zero
      ? "원점이 이웃할 수 있음"
      : nearFixed.length
        ? "두 이웃이 항상 같은 부호"
        : "원점을 건너서 이웃할 수도 있음",
    content: `서로 다른 정수들의 절댓값을 작은 것부터 쓰면 $${values.join(",")}$이다. 원래 정수들을 작은 것부터 나열하면 $${rank}$번째 수가 $${pivot}$이다. 이 수의 바로 앞과 바로 뒤에 오는 수를 이 순서로 짝지어 가능한 경우를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `양수인 절댓값 하나에 해당하는 정수는 부호가 반대인 두 개뿐이다. 따라서 두 번 나온 절댓값 ${list(repeated)}에 해당하는 수는 ${list(fixed)}로 정해진다.${zero ? " 절댓값이 $0$인 수는 $0$뿐이다." : ""}`,
      `양수끼리는 절댓값이 큰 쪽이 크고 음수끼리는 절댓값이 큰 쪽이 작다. $${pivot}$의 ${outerSide}에 놓이는 수는 모두 절댓값이 $${target}$보다 큰 ${same}이다. 그 수는 정확히 $${fartherText}=${farther}$개이다.`,
      `이 중 ${farFixed.length ? `${list(farFixed.map((n) => n * sign))}은 이미 정해져 있다.` : "이미 정해진 수는 없다."} 따라서 절댓값 ${list(outer)} 중 $${farther}-${farFixed.length}=${quota}$개만 ${same}로 정해야 한다. 나머지는 반대 부호이다.`,
      `$${pivot}$의 ${outerSide}에 놓인 수 중 절댓값이 가장 작은 수가 바로 이웃한다. ${farCases.map((c) => `${list(c.side)}이 놓이면 이웃은 $${c.neighbour}$이다.`).join(" ")}`,
      `반대쪽인 바로 ${innerSide}의 수를 찾는다. 절댓값이 $${target}$보다 작은 수는 모두 $${pivot}$의 ${innerSide}에 있고, 부호가 반대이면서 절댓값이 $${target}$ 이상인 수보다 $${pivot}$에 가깝다. 따라서 절댓값이 $${target}$보다 작은 수들 중 가장 ${negative ? "작은" : "큰"} 수가 이웃한다.`,
      `이 안에서 부호가 정해지지 않은 절댓값은 ${list(inner)}이다. ${nearCases.map((c) => `안쪽 수가 ${list(c.signed)}이면 이웃은 $${c.neighbour}$이다.`).join(" ")}`,
      `안쪽 수의 부호를 바꾸어도 $${pivot}$의 ${outerSide}에 놓이는 수의 개수는 달라지지 않는다. 두 쪽에서 얻은 이웃을 자유롭게 짝지을 수 있다. 각 짝에 대해 원래 정수들을 작은 것부터 쓴 예는 다음과 같다.`,
      ...results.map(
        ({ pair, order }) =>
          `$${order.join(",")}$에서 $${rank}$번째 수가 $${pivot}$이고 바로 앞과 뒤는 $(${pair.join(",")})$이다.`,
      ),
      `어느 예나 서로 다른 정수이고 주어진 절댓값이 한 번씩 또는 두 번씩 그대로 나온다. 양쪽 이웃을 모두 조사했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `반복된 절댓값에서 ${list(fixed)}을 복원하고 $${pivot}$의 ${outerSide}에 있는 ${same}가 $${farther}$개임을 밝혔다.`,
        `같은 절댓값 $${repeated[0]}$에서 $${-repeated[0]}$과 $${repeated[0]}$이 모두 필요함을 보였다.`,
        `수직선의 $${pivot}$보다 ${negative ? "왼쪽" : "오른쪽"}에 놓을 수 있는 정수만 표시하여 필요한 자리의 수를 셌다.`,
        `$${repeated[0]}$을 같은 부호로 두 번 써서 서로 다른 정수라는 조건을 놓쳤다.`,
      ),
      mark(
        `절댓값 ${list(outer)} 중 $${quota}$개의 부호가 제한되는 까닭과 안쪽 수에서 바로 ${innerSide}의 수를 고르는 기준을 설명했다.`,
        `$${pivot}$의 바로 ${outerSide}에 $${farCases[0].neighbour}$이 올 수 있음을 보였다.`,
        `$${pivot}$에 가까운 자리부터 채우며 ${outerSide}에 ${same}가 정확히 $${farther}$개 놓일 수 있는 이웃만 골랐다.`,
        `${outerSide}에 $${farther}$개가 있어야 한다는 조건을 무시하고 $${trap}$도 바로 ${outerSide}에 올 수 있다고 했다.`,
      ),
      mark(
        `양쪽 선택이 서로 영향을 주지 않음을 밝히고 서로 다른 $${results.length}$쌍을 실제 배열로 확인했다.`,
        `한 배열 $${results[0].order.join(",")}$에서 양쪽 이웃을 확인했다.`,
        `절댓값마다 가능한 부호를 붙인 뒤 $${results[0].order.join(",")}$처럼 작은 순서로 정렬해 $${rank}$번째 수를 확인하고 중복되는 짝은 한 번만 적었다.`,
        `$${pivot}$의 한쪽 이웃을 정하면 다른 쪽 이웃도 정해진다고 보고 가능한 짝을 누락했다.`,
      ),
    ],
  };
}

export const rankNeighbours = medium({
  id: "reasoning-m1-reach-rank-neighbours",
  section: "수의 대소관계",
  title: "정수 목록에서 이웃한 두 수",
  insight:
    "반복된 절댓값에서 정해지는 두 부호를 먼저 반영한다. 주어진 순위로 원점에서 더 먼 쪽의 수를 정하고 반대쪽 이웃은 다른 부호 선택에 따라 따로 찾아야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [text, position, value] = read(
      content,
      figure,
      /^서로 다른 정수들의 절댓값을 작은 것부터 쓰면 \$((?:0|[1-9]\d?)(?:,(?:0|[1-9]\d?)){2,10})\$이다\. 원래 정수들을 작은 것부터 나열하면 \$([1-9]\d?)\$번째 수가 \$(-?[1-9]\d?)\$이다\. 이 수의 바로 앞과 바로 뒤에 오는 수를 이 순서로 짝지어 가능한 경우를 모두 구하고 그 이유를 설명하시오\.$/,
    );
    const magnitudes = text.split(",").map(Number);
    const index = Number(position) - 1;
    if (
      index < 1 ||
      index >= magnitudes.length - 1 ||
      magnitudes.some((v, i) => i > 0 && v < magnitudes[i - 1])
    )
      throw Error("절댓값 순서와 순위를 확인해야 합니다.");
    const pairs = new Map<string, number[]>();
    // Restore signs independently even on repeated magnitudes, then reject
    // repetitions of the same signed integer. No outer/inner assumption.
    for (let mask = 0; mask < 2 ** magnitudes.length; mask++) {
      const signed = magnitudes.map((n, i) => (mask & (1 << i) ? -n : n));
      if (new Set(signed).size !== signed.length) continue;
      signed.sort((a, b) => a - b);
      if (signed[index] !== Number(value)) continue;
      const pair = [signed[index - 1], signed[index + 1]];
      pairs.set(pair.join(","), pair);
    }
    if (!pairs.size) throw Error("조건을 만족하는 이웃이 없습니다.");
    return tuples([...pairs.values()].sort(([a, b], [c, d]) => a - c || b - d));
  },
});
