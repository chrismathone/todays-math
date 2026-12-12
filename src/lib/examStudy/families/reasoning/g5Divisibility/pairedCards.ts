import { fifth, list, mark, read, requireList, tuple } from "../g5Depth/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

const sets = [
  [5, 15, 20, 25, 42, 75, 80, 84],
  [3, 6, 7, 14, 18, 25, 75, 90],
  [3, 4, 8, 9, 20, 40, 42, 72],
  [3, 5, 6, 12, 20, 21, 66, 84],
  [3, 6, 10, 18, 30, 80, 81, 90],
  [3, 4, 5, 6, 12, 20, 32, 72],
  [3, 4, 9, 18, 36, 45, 75, 90],
  [3, 5, 9, 10, 18, 20, 80, 84],
  [5, 8, 12, 16, 36, 40, 50, 80],
  [3, 14, 15, 30, 45, 70, 75, 90],
  [3, 7, 9, 15, 24, 48, 63, 90],
  [2, 5, 6, 7, 18, 35, 60, 72],
];
const add = (ns: readonly number[]) => ns.reduce((a, b) => a + b, 0);
const order = (a: number, b: number) => a - b;
const text = (outcomes: number[]) =>
  `$${outcomes.length}$가지, 합은 ${list([...new Set(outcomes)].sort(order))}`;
function create(cards: number[]): ReasoningCase {
  // A pupil's account of all possible partners, taking forced pairs first.
  const possible = (n: number, remaining: number[]) =>
    remaining.filter((b) => b !== n && Math.max(b, n) % Math.min(b, n) === 0);
  const products = cards.flatMap((s) =>
    cards
      .filter((b) => b > s && b % s === 0)
      .map((b) => `$${s}\\times${b / s}=${b}$`),
  );
  const intro = cards.map(
    (v) => `$${v}$의 짝이 될 수 있는 수는 ${list(possible(v, cards))}이다.`,
  );
  const trace: string[] = [];
  const complete: number[][][] = [];
  function pair(remaining: number[], chosen: number[][]) {
    if (!remaining.length) {
      complete.push(chosen);
      return;
    }
    const options = remaining
      .map((n) => ({ n, other: possible(n, remaining) }))
      .sort((a, b) => a.other.length - b.other.length);
    const { n, other } = options[0];
    const prefix = chosen.length
      ? `${chosen.map(tuple).join(", ")}을 골랐을 때`
      : "처음에";
    if (!other.length) {
      trace.push(
        `${prefix} $${n}$과 짝지을 수 있는 카드가 남아 있지 않으므로 이 경우는 불가능하다.`,
      );
      return;
    }
    if (remaining.length > 2)
      trace.push(
        `${prefix} $${n}$의 짝으로 남아 있는 수는 ${list(other)}${other.length === 1 ? "뿐이다." : "이다. 각각의 경우를 따로 살핀다."}`,
      );
    for (const b of other)
      pair(
        remaining.filter((v) => v !== n && v !== b),
        [...chosen, [n, b].sort(order)],
      );
  }
  pair(cards, []);
  const sums = complete.map((rows) => add(rows.map((r) => r[0])));
  const pivot = cards.find((a) => possible(a, cards).length === 1)!;
  const mate = possible(pivot, cards)[0];
  const example = complete[0].map(tuple).join(", ");
  const answer = text(sums);
  if (!pivot || sums.length < 2 || new Set(sums).size < 2)
    throw Error("강제되는 짝과 서로 다른 합이 필요합니다.");
  return {
    parameters: { cards },
    branch:
      complete.length === 2
        ? "두 가지로 갈리는 짝"
        : "서로 얽힌 세 가지 이상의 짝",
    content: reasoningJosa(
      `${list(cards)}이 하나씩 적힌 카드 여덟 장을 모두 사용하여 두 장씩 네 쌍으로 나눈다. 어느 쌍에서나 두 수의 최대공약수가 그 쌍의 작은 수와 같아야 한다.\n\n짝을 짓는 방법이 몇 가지인지 구하고, 네 쌍에서 작은 수만 하나씩 골라 더한 값이 될 수 있는 수를 모두 구하시오. 짝이 같으면 놓은 순서가 달라도 같은 방법으로 센다.`,
    ),
    answer,
    steps: [
      "두 수의 최대공약수가 작은 수와 같으면 큰 수가 작은 수로 나누어떨어진다. 거꾸로 큰 수가 작은 수의 배수이면 작은 수 자체가 공약수이고, 작은 수보다 큰 공약수는 없으므로 조건에 맞는다.",
      `적힌 수가 작은 카드부터 차례로 그 수의 배수인 더 큰 카드를 모두 찾는다. 확인한 곱셈식은 ${products.join(", ")}이다.`,
      ...[0, 4].map((i) => intro.slice(i, i + 4).join(" ")),
      ...trace,
      `마지막 두 장도 위 목록에서 서로 짝이 될 때만 남긴다. 이미 쓴 카드를 빼고 매번 한 카드의 짝을 빠짐없이 조사했으므로 순서만 바꾼 방법이 다시 세어지지 않는다.`,
      ...complete.map(
        (rows, i) =>
          `${rows.map(tuple).join(", ")}로 짝을 지으면 작은 수의 합은 $${rows.map((r) => r[0]).join("+")}=${sums[i]}$이다.`,
      ),
      `${new Set(sums).size < sums.length ? "짝을 다르게 지어도 작은 수의 합이 같은 경우가 있으므로 같은 합은 한 번만 적는다. " : ""}따라서 짝을 짓는 방법은 $${sums.length}$가지이고 가능한 합은 ${list([...new Set(sums)].sort(order))}이다.`,
    ],
    methods: [
      mark(
        "최대공약수가 작은 수인 조건과 큰 수가 작은 수의 배수인 조건이 서로 같음을 양쪽으로 설명했다.",
        `$${pivot}$의 짝이 $${mate}$뿐임을 확인했다.`,
        "각 두 수의 약수를 나열하여 공통인 약수 중 가장 큰 수가 작은 카드와 같은지 확인해도 된다.",
        "공약수가 하나라도 있으면 짝이 될 수 있다고 판단했다.",
      ),
      mark(
        `${tuple([pivot, mate].sort(order))}처럼 반드시 고르는 짝을 반영하고 카드의 중복 없이 가능한 $${complete.length}$가지 방법을 모두 보였다.`,
        `${example}처럼 조건에 맞는 한 가지 방법을 제시했다.`,
        "큰 카드부터 나누어떨어지는 카드와 차례로 연결하고 이미 쓴 짝을 지워도 된다.",
        "같은 네 쌍을 만드는 순서만 바꾼 경우를 다시 세었다.",
      ),
      mark(
        `모든 짝짓기에서 네 쌍의 작은 수를 각각 더하고 가능한 합 ${list([...new Set(sums)].sort(order))}을 전부 구했다.`,
        `한 가지 방법에서 작은 수의 합 $${sums[0]}$을 구했다.`,
        "카드 전체의 합에서 각 쌍의 큰 수 네 개를 더한 값을 빼도 된다.",
        "짝을 먼저 정하지 않고 카드 전체에서 가장 작은 수 네 개만 더했다.",
      ),
    ],
  };
}
export const pairedCards = fifth({
  id: "reasoning-g5-paired-cards",
  section: "1-2-4 최대공약수 구하는 방법",
  title: "여덟 장을 나눈 기록과 작은 수의 합",
  insight:
    "최대공약수 조건을 배수 관계로 바꾸고 한 카드의 짝을 정할 때마다 사라지는 선택지를 추적하여 모든 묶음과 합을 증명한다.",
  cases: sets.map(create),
  solve(content, figure) {
    const [data] = read(
      content,
      /^((?:\$[1-9]\d?\$, ){7}\$[1-9]\d?\$)[이가] 하나씩 적힌 카드 여덟 장을 모두 사용하여 두 장씩 네 쌍으로 나눈다\. 어느 쌍에서나 두 수의 최대공약수가 그 쌍의 작은 수와 같아야 한다\.\n\n짝을 짓는 방법이 몇 가지인지 구하고, 네 쌍에서 작은 수만 하나씩 골라 더한 값이 될 수 있는 수를 모두 구하시오\. 짝이 같으면 놓은 순서가 달라도 같은 방법으로 센다\.$/,
      figure,
    );
    const numbers = [...data.matchAll(/\d+/g)].map((m) => Number(m[0]));
    if (new Set(numbers).size !== 8) throw Error("카드 확인");
    // All 105 unlabelled partitions are independent of the proof's forced choices.
    function partitions(rest: number[]): number[][][] {
      if (!rest.length) return [[]];
      const [a, ...items] = rest;
      return items.flatMap((b) =>
        partitions(items.filter((v) => v !== b)).map((p) => [[a, b], ...p]),
      );
    }
    const valid = partitions(numbers).filter((rows) =>
      rows.every(([a, b]) => {
        for (let g = Math.min(a, b); g > 0; g--)
          if (a % g === 0 && b % g === 0) return g === Math.min(a, b);
        return false;
      }),
    );
    return text(
      requireList(
        valid.map((rows) => rows.reduce((sum, p) => sum + Math.min(...p), 0)),
      ),
    );
  },
});
