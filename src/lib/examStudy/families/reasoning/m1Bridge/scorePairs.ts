import { read, total } from "../m1Depth/shared";
import { mark } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";
import { advanced } from "./advanced";

// Width, first game's four frequencies, second game's first three,
// and the qualifying sum. The final frequency is deliberately not given.
const givens = [
  [4, 3, 1, 5, 2, 2, 3, 5, 15],
  [3, 2, 3, 5, 1, 1, 6, 1, 11],
  [5, 3, 2, 3, 4, 4, 2, 4, 19],
  [6, 1, 6, 3, 2, 2, 6, 2, 23],
  [3, 4, 1, 2, 6, 3, 1, 6, 11],
  [5, 2, 2, 6, 3, 6, 1, 4, 19],
  [4, 3, 1, 6, 4, 4, 3, 6, 15],
  [7, 2, 2, 6, 4, 5, 2, 4, 27],
  [8, 6, 2, 1, 5, 3, 2, 6, 31],
  [5, 5, 2, 5, 2, 4, 1, 3, 19],
  [6, 6, 1, 2, 6, 3, 6, 5, 23],
  [4, 3, 4, 6, 2, 6, 2, 1, 15],
  [5, 6, 1, 4, 5, 1, 5, 6, 19],
  [7, 2, 6, 6, 2, 5, 1, 4, 27],
  [3, 1, 2, 7, 5, 7, 1, 1, 11],
  [6, 3, 4, 1, 7, 2, 7, 3, 23],
] as const;

const people = (ns: number[]) => ns.map((n) => `$${n}$명`).join(", ");
const sumOf = (ns: number[]) =>
  ns.length === 1 ? String(ns[0]) : `${ns.join("+")}=${total(ns)}`;
type Pair = { i: number; j: number; count: number };

function make([
  width,
  a,
  b,
  c,
  d,
  e,
  f,
  g,
  target,
]: (typeof givens)[number]): ReasoningCase {
  const first = [a, b, c, d];
  const n = total(first);
  const second = [e, f, g, n - e - f - g];
  const offsets = [0, 1, 2, 3];
  // Intersect two groups of high scores and two groups of low scores.
  // The strongest two bounds may use different class boundaries.
  const limits = [1, 2, 3].map((i) => {
    const highA = first.slice(i),
      highB = second.slice(4 - i);
    const lowA = first.slice(0, i),
      lowB = second.slice(0, 4 - i);
    return {
      i,
      highA,
      highB,
      lowA,
      lowB,
      yes: total(highA) + total(highB) - n,
      no: total(lowA) + total(lowB) - n,
    };
  });
  const high = limits.reduce((p, q) => (p.yes > q.yes ? p : q));
  const low = limits.reduce((p, q) => (p.no > q.no ? p : q));
  const borders = limits.map(
    ({ i, highA, highB, lowA, lowB }) =>
      `$(${i * width},${(4 - i) * width})$에서 각각 $${total(highA)}+${total(highB)}=${total(highA) + total(highB)}$명과 $${total(lowA)}+${total(lowB)}=${total(lowA) + total(lowB)}$명`,
  );
  const min = high.yes,
    max = n - low.no;
  const ha = high.i * width,
    hb = (4 - high.i) * width;
  const la = low.i * width - 1,
    lb = (4 - low.i) * width - 1;
  const availableA = first.slice(),
    availableB = second.slice();
  const adjustable: Pair[] = [],
    passes: Pair[] = [],
    misses: Pair[] = [];
  const link = (i: number, j: number, rows: Pair[]) => {
    const count = Math.min(availableA[i], availableB[j]);
    if (!count) return;
    rows.push({ i, j, count });
    availableA[i] -= count;
    availableB[j] -= count;
  };
  for (const i of offsets) link(i, 3 - i, adjustable);
  for (const i of offsets)
    for (const j of offsets)
      link(i, j, (i + j) * width >= target ? passes : misses);
  const all = [...adjustable, ...passes, ...misses];
  const show = (pairs: Pair[]) =>
    pairs
      .map(
        ({ i, j, count }) =>
          `$(${i * width},${j * width})$인 사람 $${count}$명`,
      )
      .join(", ");
  const countBy = (axis: "i" | "j") =>
    offsets
      .map(
        (k) =>
          `$${sumOf(all.filter((p) => p[axis] === k).map((p) => p.count))}$명`,
      )
      .join(", ");
  const addPairs = (rows: Pair[]) =>
    rows
      .map(({ i, j }) => `$${i * width}+${j * width}=${(i + j) * width}$`)
      .join(", ");
  if (
    min !== total(passes.map((t) => t.count)) ||
    max !== n - total(misses.map((t) => t.count)) ||
    target !== 4 * width - 1
  )
    throw Error("점수 예시가 두 경곗값에 도달하지 않습니다.");
  const answer = people(
    Array.from({ length: max - min + 1 }, (_, i) => min + i),
  );
  const [sample] = adjustable;
  return {
    parameters: { width, first, second: [e, f, g], target },
    branch:
      high.i > low.i
        ? "첫 경기에서 높은 점수의 범위를 좁혀 최소 인원 확인"
        : "둘째 경기에서 높은 점수의 범위를 좁혀 최소 인원 확인",
    content: `같은 참가자들이 두 경기를 치렀다. 점수는 모두 정수이다. 두 경기 모두 $0$점부터 $${width}$점 간격으로 나눈 네 계급에 모든 점수가 들어 있다. 각 계급은 시작하는 점수 이상, 끝나는 점수 미만이다.\n\n낮은 계급부터 첫째 경기의 도수는 ${people(first)}이다. 둘째 경기에서는 처음 세 계급의 도수가 차례로 ${people([e, f, g])}이고 나머지는 마지막 계급에 속한다. 두 경기의 점수 합이 $${target}$점 이상인 사람 수로 가능한 값을 모두 구하고 각각 가능한 이유를 실제 점수의 예를 들어 설명하시오.`,
    answer,
    steps: [
      `두 경기에서 개인의 두 점수가 어떻게 짝지어지는지 모르므로 점수가 높은 두 무리와 낮은 두 무리에서 각각 반드시 겹치는 인원을 찾는다. 전체는 $${sumOf(first)}$명이고, 둘째 경기의 마지막 도수는 $${n}-${e}-${f}-${g}=${second[3]}$명이다.`,
      `각 계급의 끝값은 그 계급에 포함되지 않으므로 정수인 점수의 범위는 낮은 계급부터 ${offsets.map((i) => `$${width * i}$점부터 $${width * (i + 1) - 1}$점까지`).join(", ")}이다.`,
      `두 점수의 합이 $${target}$점 이상인 인원의 범위를 구하기 위해 두 경기에서 계급의 시작점을 하나씩 골라 합이 $${target}+1=${target + 1}$점이 되게 한다. 두 점수가 각각 그 시작점 이상이면 합이 적어도 $${target + 1}$점이다. 둘 다 시작점 미만이면 각각 적어도 $1$점씩 작아 합이 $${target + 1}-2=${target - 1}$점 이하이다.`,
      `각 경기에서 시작점 이상인 인원끼리 더한 값과 미만인 인원끼리 더한 값을 구한다. 두 시작점을 첫째 경기, 둘째 경기 순서로 쓰면 ${borders.join(", ")}이다. 전체 인원을 초과한 만큼은 적어도 두 번 세었으므로 두 종류의 합이 각각 가장 큰 짝을 살핀다.`,
      `첫째 경기에서 $${ha}$점 이상은 $${sumOf(high.highA)}$명이고 둘째 경기에서 $${hb}$점 이상은 $${sumOf(high.highB)}$명이다. 두 무리의 인원을 더할 때 전체 $${n}$명보다 많아진 만큼은 두 번 세었으므로 적어도 $${total(high.highA)}+${total(high.highB)}-${n}=${min}$명이 두 무리에 모두 속한다. 이들의 합은 적어도 $${ha}+${hb}=${ha + hb}$점이어서 $${target}$점 이상이다.`,
      `반대로 첫째 경기에서 $${la}$점 이하는 $${sumOf(low.lowA)}$명이고 둘째 경기에서 $${lb}$점 이하는 $${sumOf(low.lowB)}$명이다. 두 무리에 모두 속하는 사람은 적어도 $${total(low.lowA)}+${total(low.lowB)}-${n}=${low.no}$명이다. 두 점수를 더해도 최대 $${la}+${lb}=${la + lb}$점이므로 기준에 못 미친다. 따라서 기준을 만족하는 사람은 많아도 $${n}-${low.no}=${max}$명이다.`,
      `이제 두 경기의 도수를 유지하면서 기준을 만족하는 인원을 한 명씩 늘릴 수 있도록 점수를 짝짓는다. 각 계급의 가장 작은 점수부터 쓰고 첫째 경기, 둘째 경기 순서로 나타낸다. 두 점수의 합이 $${3 * width}$점이 되도록 첫째 경기의 계급은 낮은 쪽부터, 둘째 경기의 계급은 높은 쪽부터 짝지으면 ${show(adjustable)}이다. 양쪽 도수 중 작은 수만큼씩 배정했으므로 모두 $${sumOf(adjustable.map((t) => t.count))}$명이다.`,
      `나머지 인원은 ${show(passes)}, ${show(misses)}으로 배정한다. 앞의 $${min}$명은 합이 ${addPairs(passes)}이므로 기준에 맞고, 뒤의 $${low.no}$명은 합이 ${addPairs(misses)}이므로 기준보다 낮다.`,
      `실제로 각 점수 쌍의 인원을 계급별로 모으면 첫째 경기는 ${countBy("i")}이고 둘째 경기는 ${countBy("j")}이다. 두 경기의 도수가 모두 맞고 현재 기준을 만족하는 사람은 $${min}$명뿐이다.`,
      `합이 $${3 * width}$점인 $${max - min}$명은 첫째 점수를 각각 $${width}-1=${width - 1}$점 올려도 같은 계급에 남는다. 예를 들어 두 점수가 $(${sample.i * width},${sample.j * width})$인 사람의 첫째 점수를 이렇게 올리면 두 점수는 $(${sample.i * width + width - 1},${sample.j * width})$이므로 합이 $${3 * width}+${width - 1}=${target}$점이 된다. 누구의 점수를 올리든 한 명씩 새로 기준에 든다.`,
      `올리는 인원을 $0$명부터 $${max - min}$명까지 정하면 기준을 만족하는 인원은 $${min}$명부터 $${min}+${max - min}=${max}$명까지 빠짐없이 나온다. 따라서 가능한 인원은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `마지막 도수 $${second[3]}$명을 구하고 계급의 끝에서 $1$을 뺀 값까지 같은 계급임을 적용했다.`,
        `두 경기의 도수 합이 모두 $${n}$임을 밝혔다.`,
        `둘째 경기의 처음 세 도수 합 $${e + f + g}$를 전체에서 빼고 각 계급의 정수 점수를 나열했다.`,
        `첫 계급에 $${width}$점도 포함된다고 보았다.`,
      ),
      mark(
        `$${ha}$점 이상과 $${hb}$점 이상인 두 무리가 적어도 $${min}$명 겹친다는 점으로 최소 인원을 제한했다.`,
        `각 무리의 가장 낮은 점수를 더한 값 $${ha}+${hb}=${ha + hb}$이 기준 이상임을 보였다.`,
        `첫째 경기의 높은 점수 $${total(high.highA)}$명 중 둘째 경기에서 $${hb}$점 미만인 사람은 많아도 $${n - total(high.highB)}$명임을 이용했다.`,
        `개인별 짝이 없다는 이유만으로 $${target}$점 이상이 한 명도 없을 수 있다고 했다.`,
      ),
      mark(
        `두 경기에서 모두 낮은 점수를 받은 $${low.no}$명 이상은 합이 $${la + lb}$점 이하이므로 $${max}$명을 넘길 수 없음을 보였다.`,
        `첫째 경기에서 $${la}$점 이하인 사람이 $${total(low.lowA)}$명임을 구했다.`,
        `기준에 들려면 첫째 점수가 $${la + 1}$점 이상이거나 둘째 점수가 $${lb + 1}$점 이상이어야 하므로 두 도수의 합으로 제한했다.`,
        `두 계급에서 가능한 최대 합 $${la + lb}$도 $${target}$점 이상인 것처럼 포함했다.`,
      ),
      mark(
        `실제 점수 쌍을 두 경기의 도수에 맞게 배정하고 합이 $${3 * width}$점인 $${max - min}$명의 점수를 한 명씩 바꾸어 모든 인원을 실현했다.`,
        `두 도수에 맞는 자료로 양 끝 인원 중 한 가지를 실현했다.`,
        `기준을 만족하는 $${max}$명부터 구성하고, 정확히 $${target}$점인 사람의 점수를 계급 안에서 한 명씩 낮추어 $${min}$명까지 만들었다.`,
        `두 끝값만 만든 뒤 $${min + 1}$명부터 그 사이의 인원도 모두 가능하다고 근거 없이 단정했다.`,
      ),
    ],
  };
}

export const scorePairs = advanced({
  id: "reasoning-m1-bridge-score-pairs",
  section: "도수분포표",
  title: "두 경기의 도수만 남았을 때 기준을 만족하는 인원",
  insight:
    "두 경기에서 반드시 겹치는 인원을 높은 점수와 낮은 점수에서 각각 찾는다. 이어서 두 도수에 맞게 점수를 짝짓고 계급 안에서 점수를 바꾸어 양 끝과 그 사이의 모든 인원을 실현한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [w, a, b, c, d, e, f, g, target] = read(
      content,
      figure,
      /^같은 참가자들이 두 경기를 치렀다\. 점수는 모두 정수이다\. 두 경기 모두 \$0\$점부터 \$([1-9]\d*)\$점 간격으로 나눈 네 계급에 모든 점수가 들어 있다\. 각 계급은 시작하는 점수 이상, 끝나는 점수 미만이다\.\n\n낮은 계급부터 첫째 경기의 도수는 \$([1-9]\d*)\$명, \$([1-9]\d*)\$명, \$([1-9]\d*)\$명, \$([1-9]\d*)\$명이다\. 둘째 경기에서는 처음 세 계급의 도수가 차례로 \$([1-9]\d*)\$명, \$([1-9]\d*)\$명, \$([1-9]\d*)\$명이고 나머지는 마지막 계급에 속한다\. 두 경기의 점수 합이 \$([1-9]\d*)\$점 이상인 사람 수로 가능한 값을 모두 구하고 각각 가능한 이유를 실제 점수의 예를 들어 설명하시오\.$/,
    ).map(Number);
    const n = a + b + c + d;
    if (n < e + f + g)
      throw Error("두 번째 경기의 도수가 전체 인원보다 큽니다.");
    // Extremise individual records, then match from opposite ends.
    // If the weakest A cannot qualify with the strongest B, discard A.
    // Otherwise pairing them is safe by exchanging their two partners.
    const best = (qualify: boolean) => {
      const values = (counts: number[]) =>
        counts
          .flatMap((count, i) =>
            Array<number>(count).fill(qualify ? (i + 1) * w - 1 : -i * w),
          )
          .sort((x, y) => x - y);
      const first = values([a, b, c, d]),
        second = values([e, f, g, n - e - f - g]);
      const limit = qualify ? target : 1 - target;
      let count = 0;
      for (const v of first) if (v + second[n - count - 1] >= limit) count++;
      return count;
    };
    // One score increment changes the count by at most one. Swapping
    // two partners cannot flip two failures into two successes or vice
    // versa (the combined sum is preserved). All intermediate counts occur.
    const min = n - best(false),
      max = best(true);
    return people(Array.from({ length: max - min + 1 }, (_, i) => min + i));
  },
});
