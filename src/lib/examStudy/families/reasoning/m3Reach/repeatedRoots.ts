import type { ReasoningCase } from "../types";
import {
  algebra,
  coefficient,
  list,
  mark,
  pairs,
  read,
  sequence,
} from "./shared";

const givens = [
  [3, 2, 22, 2],
  [4, 2, 14, 2],
  [5, 3, 27, 2],
  [6, 3, 24, 2],
  [3, 2, 5, 3],
  [4, 2, 5, 4],
  [5, 3, 7, 3],
  [6, 4, 9, 2],
  [5, 2, 5, 2],
  [7, 3, 11, 3],
  [7, 4, 6, 2],
  [9, 5, 13, 3],
  [6, 2, 6, 2],
  [4, 2, 8, 3],
  [6, 3, 15, 4],
  [8, 4, 12, 3],
] as const;

function make([a, b, h, count]: (typeof givens)[number]): ReasoningCase {
  const slow = a - b,
    fast = a + b;
  const slowTerm = `${coefficient(slow)}j`;
  const start = Math.floor((2 * h) / fast) + 1;
  const skipped: number[] = [],
    double: number[] = [];
  const hits: { k: number; j: number; x: number; first: number }[] = [];
  for (let k = start; hits.length <= count; k++) {
    if (k > 40) throw Error("겹치는 해의 범위 오류");
    const x = fast * k - h,
      j = (x - h) / slow;
    if (!Number.isInteger(j)) skipped.push(k);
    else if (k === j) double.push(k);
    else hits.push({ k, j, x, first: Math.max(k, j) });
  }
  const current = hits.slice(0, count),
    next = hits[count];
  const low = hits[count - 1].first,
    high = next.first - 1;
  const answer = `$${low}\\le n\\le ${high}$, 두 번 나온 해는 ${list(current.map((w) => w.x))}`;
  return {
    parameters: { a, b, h, count },
    branch: skipped.length
      ? "다른 번호가 정수가 아닌 경우 제외"
      : double.length
        ? double[0] > hits[count - 1].k
          ? "다음 겹침 전에 중근 제외"
          : "중간의 중근 제외"
        : "양쪽 번호의 크기 비교",
    content: `자연수 $n$에 대하여 $k=1$부터 $n$까지 각 자연수 $k$마다 방정식 $(x-${a}k)^2=(${b}k-${h})^2$을 풀었다. 서로 다른 두 방정식의 해로 나오는 수가 정확히 $${count}$개이다. 가능한 $n$과 두 번 나온 해를 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `서로 다른 번호에서 같은 해가 나와야 하므로 먼저 번호에 따라 두 해가 어떻게 달라지는지 살핀다. 제곱이 같으면 두 수는 서로 같거나 부호가 반대이다.`,
      `$x-${a}k=${b}k-${h}$이면 $x=${fast}k-${h}$이고, $x-${a}k=-${b}k+${h}$이면 $x=${coefficient(slow)}k+${h}$이다. 각 식은 번호가 커지면 값이 커지므로 같은 식 안에서 해가 겹치지 않는다.`,
      `따라서 한 수는 많아야 두 번 나온다. 첫째 식의 번호를 $k$, 둘째 식의 번호를 $j$라 하면 $${fast}k-${h}=${slowTerm}+${h}$이다. 즉 $${slowTerm}=${fast}k-${2 * h}$이고 $j,k$는 서로 다른 자연수여야 한다.`,
      `$k=${start - 1}$이면 오른쪽이 $${fast * (start - 1)}-${2 * h}=${fast * (start - 1) - 2 * h}$이므로 이 번호 이하에서는 $j$가 양수가 아니다. $k=${start}$부터 차례로 계산한다.`,
      `$k=${start}$부터 $${next.k}$까지 $${fast}k-${2 * h}$의 값은 차례로 ${list(sequence(start, next.k).map((k) => fast * k - 2 * h))}이다. ${skipped.length ? `$k$가 ${list(skipped)}일 때는 $${slow}$로 나누어떨어지지 않아 제외한다. 나머지 값을 $${slow}$로 나눈 몫이 $j$이다.` : slow === 1 ? "이 값이 바로 $j$이다." : `모두 $${slow}$의 배수이므로 $${slow}$로 나누어 $j$를 구한다.`}`,
      ...(double.length
        ? [
            `특히 $k=${double[0]}$이면 $j=${double[0]}$이다. $${b}\\times ${double[0]}-${h}=0$이어서 한 방정식의 중근을 두 번 읽은 것이므로 세지 않는다.`,
          ]
        : []),
      `남은 $(k,j)$는 ${pairs(hits.map((w) => [w.k, w.j]))}이다. 한 쌍이 처음으로 모두 포함되는 $n$은 두 번호 중 큰 수이므로 차례로 ${list(hits.map((w) => w.first))}이다.`,
      `$k$가 커지면 $j$도 커지므로 두 번호 중 큰 수도 계속 커진다. 따라서 $n=${low - 1}$에서는 $${count - 1}$개뿐이고 $n=${low}$부터 $n=${high}$까지는 $${count}$개이다. $n=${next.first}$이면 $x=${next.x}$까지 생겨 $${count + 1}$개가 되며 이후에는 줄지 않는다.`,
      ...current.map(
        ({ k, j, x }) =>
          `$(k,j)=(${k},${j})$에서 $${fast}\\times ${k}-${h}=${x}$이다. 원래 식에 $x=${x}$를 넣으면 번호 $${k}$와 $${j}$에서 양변의 제곱 안에 들어가는 수가 각각 $(${x - a * k},${b * k - h})$, $(${x - a * j},${b * j - h})$이므로 두 등식이 모두 성립한다.`,
      ),
      `그러므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `두 해 $${fast}k-${h}$, $${coefficient(slow)}k+${h}$를 구하고 같은 쪽끼리는 겹치지 않음을 밝혔다.`,
        `$x-${a}k$에 두 부호가 가능함을 적었다.`,
        `양변을 한쪽에 모아 제곱의 차로 인수분해했다.`,
        `제곱한 두 수가 서로 반대인 경우를 놓쳐 $x=${fast}k-${h}$만 적었다.`,
      ),
      mark(
        `$${slowTerm}=${fast}k-${2 * h}$에서 서로 다른 자연수인 두 번호만 골랐다.`,
        `첫째 식과 둘째 식의 번호를 따로 놓았다.`,
        `$j$를 먼저 정하고 $${slowTerm}+${2 * h}$가 $${fast}$의 배수인 경우를 찾았다.`,
        double.length
          ? `$k=${double[0]}$의 중근을 서로 다른 두 방정식에서 나온 수로 세었다.`
          : skipped.length
            ? `$k=${skipped[0]}$에서 $j$가 정수가 아닌 경우를 남겼다.`
            : `$k=${start - 1}$일 때 $j$가 양수가 아님을 놓쳤다.`,
      ),
      mark(
        `두 번호가 모두 들어오는 때를 비교해 $${low}\\le n\\le ${high}$를 확정했다.`,
        `$n=${low}$에서 처음 $${count}$개가 됨을 확인했다.`,
        `$n$을 차례로 키워 처음 $${count}$개와 처음 $${count + 1}$개가 되는 곳을 찾았다.`,
        `다음 해 $${next.x}$가 들어오는 $n=${next.first}$까지 포함했다.`,
      ),
      mark(
        `겹치는 해를 모두 원식에서 확인하고 $n=${next.first}$ 이후를 배제했다.`,
        `$x=${hits[0].x}$가 서로 다른 두 번호에서 나옴을 확인했다.`,
        `각 해에서 출발해 조건을 만족시키는 두 번호를 거꾸로 구했다.`,
        `한번 나온 해가 더 큰 $n$에서 사라질 수 있다고 보았다.`,
      ),
    ],
  };
}

export const repeatedRoots = algebra({
  id: "reasoning-m3-reach-repeated-roots",
  section: "이차방정식의 풀이",
  title: "서로 다른 방정식에서 두 번 나온 해",
  difficulty: "심화상",
  insight:
    "두 부호에서 얻은 해를 서로 다른 번호에 대응시켜야 하며, 한 식의 중근을 제외한 뒤 두 번호가 모두 들어오는 시점과 그다음 시점을 정해야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, h, count] = read(
      content,
      figure,
      /^자연수 \$n\$에 대하여 \$k=1\$부터 \$n\$까지 각 자연수 \$k\$마다 방정식 \$\(x-([2-9])k\)\^2=\(([2-9]?)k-([1-9]\d?)\)\^2\$을 풀었다\. 서로 다른 두 방정식의 해로 나오는 수가 정확히 \$([1-9])\$개이다\. 가능한 \$n\$과 두 번 나온 해를 모두 구하고 그 이유를 설명하시오\.$/,
    ).map((value) => Number(value || 1));
    if (a <= b) throw Error("해가 변하는 방향을 확인해야 합니다.");
    // Add actual roots to a growing multiset, deduplicating within a row.
    // If an overlap is possible the matching index recurs within a-b
    // rows, and at most one such row can be a double root.
    const seen = new Set<number>(),
      twice = new Set<number>();
    let from = 0;
    let values: number[] = [];
    const bound = (a + b) * (2 * h + (count + 2) * (a - b));
    for (let k = 1; k <= bound; k++) {
      const distance = Math.abs(b * k - h);
      for (const x of new Set([a * k - distance, a * k + distance])) {
        if (seen.has(x)) twice.add(x);
        seen.add(x);
      }
      if (twice.size === count && !from) {
        from = k;
        values = [...twice].sort((x, y) => x - y);
      }
      if (twice.size > count) {
        if (!from) break;

        return `$${from}\\le n\\le ${k - 1}$, 두 번 나온 해는 ${list(values)}`;
      }
    }
    throw Error("두 번 나오는 해의 개수 조건을 확인해야 합니다.");
  },
});
