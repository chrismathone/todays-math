import { euroRo } from "@/lib/middle/m2Josa";
import { advanced } from "../m1Bridge/advanced";
import { list, mark, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";

// Negative interval, quota, positive interval, quota. The forced number of
// marks, optimal gap and unused span form a different triple on every page.
const givens = [
  [-9, -2, 7, 4, 12, 7],
  [-14, -6, 6, 3, 12, 9],
  [-12, -4, 7, 5, 11, 6],
  [-15, -7, 7, 5, 14, 7],
  [-12, -2, 8, 5, 15, 10],
  [-13, -5, 7, 3, 15, 9],
  [-14, -4, 8, 6, 16, 9],
  [-15, -6, 7, 5, 14, 9],
  [-15, -2, 10, 5, 14, 7],
  [-15, -4, 8, 3, 13, 9],
  [-15, -4, 9, 6, 16, 9],
  [-18, -8, 7, 5, 19, 11],
  [-13, -2, 8, 3, 15, 10],
  [-17, -5, 9, 3, 15, 11],
  [-17, -4, 10, 5, 16, 7],
  [-19, -7, 10, 5, 18, 9],
] as const;
const range = (lo: number, hi: number) =>
  Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);

function make([
  a,
  b,
  negative,
  c,
  d,
  positive,
]: (typeof givens)[number]): ReasoningCase {
  const lo = Math.min(-b, c),
    hi = Math.max(-a, d);
  const left = Math.max(-b, c),
    right = Math.min(-a, d);
  const room = range(left, right);
  const union = hi - lo + 1;
  const pairs = negative + positive - union;
  const intervals = pairs - 1;
  const span = right - left;
  const gap = Math.floor(span / intervals);
  const last = right - intervals * gap;
  const starts = range(left, last);
  const outside = (v: number) => v < left || v > right;
  const minusOnly = range(-b, -a).filter(outside);
  const plusOnly = range(c, d).filter(outside);
  const forMinus = negative - pairs - minusOnly.length,
    forPlus = positive - pairs - plusOnly.length;
  const answer = `차의 최댓값 $${gap}$, 가장 작은 표시 ${list(starts)}`;
  const examples = starts.map((s) => {
    const marks = Array.from({ length: pairs }, (_, i) => s + gap * i);
    const open = room.filter((n) => !marks.includes(n));
    const first = [...minusOnly, ...marks, ...open.slice(0, forMinus)]
      .map((n) => -n)
      .sort((x, y) => x - y);
    const second = [...plusOnly, ...marks, ...open.slice(forMinus)].sort(
      (x, y) => x - y,
    );
    return `$${s}$부터 $${gap}$씩 띄우면 표시된 수는 ${list(marks)}이다. 음수 $${negative}$개를 $${first.join(",")}$${euroRo(first[first.length - 1])}, 양수 $${positive}$개를 $${second.join(",")}$${euroRo(second[second.length - 1])} 고르면 주어진 범위 안에서 이 절댓값만 두 번씩 나오고, 이웃한 표시의 차가 모두 $${gap}$이다.`;
  });
  const separate = (values: number[], name: string) =>
    values.length
      ? `${name} 쪽에서만 쓸 수 있는 절댓값 ${list(values)}은 모두 그쪽에서 고른다.`
      : `${name} 쪽에서만 쓸 수 있는 절댓값은 없다.`;
  return {
    parameters: { a, b, negative, c, d, positive },
    branch:
      last === left
        ? "양 끝을 모두 써야 함"
        : last === left + 1
          ? "첫 표시가 두 곳"
          : "첫 표시가 세 곳",
    content: `$${a}$ 이상 $${b}$ 이하인 정수 중 $${negative}$개, $${c}$ 이상 $${d}$ 이하인 정수 중 $${positive}$개를 서로 다르게 고른다. 절댓값이 같은 두 수가 있으면 그 절댓값에 표시한다. 적어도 두 곳에 표시됨을 보이고, 표시된 수 중 가장 가까운 두 수의 차가 가장 클 때 그 차와 가장 작은 표시가 될 수 있는 수를 모두 구하시오. 그 이유를 설명하시오.`,
    answer,
    steps: [
      `음수는 원점에서 멀수록 작다. 따라서 음수 쪽 절댓값은 $${-b}$부터 $${-a}$까지, 양수 쪽 절댓값은 $${c}$부터 $${d}$까지이다. 절댓값이 같은 서로 다른 두 수는 부호가 반대이므로 표시는 두 범위가 겹치는 $${left}$부터 $${right}$까지만 가능하다.`,
      `두 범위를 합치면 $${lo}$부터 $${hi}$까지의 $${hi}-${lo}+1=${union}$가지 절댓값이 있다. 고른 정수는 $${negative}+${positive}=${negative + positive}$개이다. 각 절댓값에서 하나씩만 세면 많아야 $${union}$개이므로 적어도 $${negative + positive}-${union}=${pairs}$개가 두 번째로 세어진다.`,
      `한 절댓값에서 고를 수 있는 정수는 음수와 양수 하나씩뿐이다. 따라서 두 번째로 센 수마다 서로 다른 곳에 표시가 생기므로 적어도 $${pairs}$곳에 표시된다.`,
      `표시된 수를 작은 순서로 쓰면 가장 가까운 두 수는 이웃한다. 사이에 다른 표시가 있으면 그 표시와의 차가 더 작기 때문이다. 이웃한 표시 사이의 간격은 적어도 $${pairs}-1=${intervals}$개이고 전체 길이는 $${right}-${left}=${span}$ 이하이다.`,
      `간격이 모두 $${gap + 1}$ 이상이라면 전체 길이가 적어도 $${gap + 1}\\times${intervals}=${(gap + 1) * intervals}$이어서 $${span}$을 넘는다. 따라서 가장 가까운 차는 많아야 $${gap}$이다.`,
      `가장 가까운 차가 $${gap}$이면 첫 표시부터 마지막 표시까지 적어도 $${gap}\\times${intervals}=${gap * intervals}$만큼 필요하다. 마지막이 $${right}$ 이하이므로 첫 표시는 $${right}-${gap * intervals}=${last}$ 이하이다. 첫 표시도 $${left}$ 이상이므로 후보는 ${list(starts)}이다.`,
      `후보마다 첫 표시부터 $${gap}$씩 띄워 $${pairs}$곳을 정하고 그 절댓값의 음수와 양수를 모두 고른다. ${separate(minusOnly, "음수")} ${separate(plusOnly, "양수")}`,
      `더 골라야 하는 음수는 $${negative}-${pairs}-${minusOnly.length}=${forMinus}$개, 양수는 $${positive}-${pairs}-${plusOnly.length}=${forPlus}$개이다. 겹치는 범위에서 표시하지 않은 곳은 $${right}-${left}+1-${pairs}=${room.length - pairs}=${forMinus}+${forPlus}$곳이다. 작은 쪽 $${forMinus}$곳은 음수로, 나머지는 양수로 쓰면 추가 표시가 생기지 않는다.`,
      ...examples,
      `더 큰 차는 불가능하고 첫 표시의 후보를 모두 실현했으므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `가능한 절댓값 $${union}$가지와 고른 수 $${negative + positive}$개를 비교해 $${left}$부터 $${right}$까지 적어도 $${pairs}$곳에 표시됨을 증명했다.`,
        `음수 쪽 절댓값의 범위를 거꾸로 읽어 겹치는 곳이 $${left}$부터 $${right}$까지임을 보였다.`,
        `음수를 고른 뒤 그 절댓값을 모두 피해 고를 수 있는 양수가 많아야 $${union}-${negative}=${positive - pairs}$개임을 보였다.`,
        `한 절댓값에 정수가 세 개 이상 대응할 수 있다고 보아 표시가 $${pairs}$개보다 적어도 된다고 했다.`,
      ),
      mark(
        `$${intervals}$개 이상의 간격을 비교하여 차의 한도 $${gap}$과 첫 표시의 한도 $${last}$를 모두 밝혔다.`,
        `간격이 모두 $${gap + 1}$ 이상일 수 없음을 보였다.`,
        `첫 표시를 $${left}$로 두고 $${gap + 1}$씩 띄운 끝과, 첫 표시를 $${last + 1}$로 두고 $${gap}$씩 띄운 끝이 각각 $${right}$를 넘음을 보였다.`,
        `표시가 $${pairs}$개이면 사이의 간격도 $${pairs}$개라고 보았다.`,
      ),
      mark(
        `첫 표시 ${list(starts)} 각각에서 정확히 $${pairs}$곳만 두 부호로 채우고 나머지를 나눠 두 개수 조건을 확인했다.`,
        `첫 표시 $${left}$부터 $${gap}$씩 띄운 $${pairs}$곳을 찾았으나 두 부호의 수를 채우지 않았다.`,
        `먼저 한쪽 부호에만 쓰는 자리를 정하고 남은 $${pairs}$곳을 양쪽에 쓰는 방식으로 각 첫 표시의 예를 구성했다.`,
        `표시할 $${pairs}$곳만 정하고 남은 $${forMinus}$개와 $${forPlus}$개를 같은 절댓값에 배정해 추가 표시를 만들었다.`,
      ),
    ],
  };
}

export const markedDistances = advanced({
  id: "reasoning-m1-reach-marked-distances",
  section: "수의 대소관계",
  title: "두 범위에서 고른 정수",
  insight:
    "두 부호에 모두 쓰일 절댓값의 최소 개수를 정하고 표시 사이 간격의 한도를 구한다. 첫 표시의 각 후보에서 나머지 부호까지 배정해야 그 한도를 달성할 수 있다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, b, negative, c, d, positive] = read(
      content,
      figure,
      /^\$(-1?\d)\$ 이상 \$(-1?\d)\$ 이하인 정수 중 \$(1?\d)\$개, \$(1?\d)\$ 이상 \$(1?\d)\$ 이하인 정수 중 \$(1?\d)\$개를 서로 다르게 고른다\. 절댓값이 같은 두 수가 있으면 그 절댓값에 표시한다\. 적어도 두 곳에 표시됨을 보이고, 표시된 수 중 가장 가까운 두 수의 차가 가장 클 때 그 차와 가장 작은 표시가 될 수 있는 수를 모두 구하시오\. 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (
      a > b ||
      b >= 0 ||
      c < 1 ||
      d < c ||
      negative < 1 ||
      positive < 1 ||
      negative > b - a + 1 ||
      positive > d - c + 1
    )
      throw Error("정수의 범위와 개수를 확인해야 합니다.");
    // Independent feasibility search. For each magnitude try neither sign,
    // either one, or both. Remember the previous double mark, never the
    // analytic estimate for the number of marks or for the best gap.
    const end = Math.max(-a, d);
    function feasible(gap: number) {
      const possible = new Set<number>();
      const memo = new Map<number, boolean>();
      function visit(
        n: number,
        left: number,
        right: number,
        previous: number,
      ): boolean {
        if (left > Math.max(0, -a - n + 1) || right > Math.max(0, d - n + 1))
          return false;
        if (n > end) {
          if (!previous) possible.add(0);
          return true;
        }
        const key = ((n * 20 + left) * 20 + right) * 20 + previous;
        const hit = memo.get(key);
        if (hit !== undefined) return hit;
        const neg = left > 0 && a <= -n && -n <= b,
          pos = right > 0 && c <= n && n <= d;
        let ok = false;
        if (
          neg &&
          pos &&
          (!previous || n - previous >= gap) &&
          visit(n + 1, left - 1, right - 1, n)
        ) {
          if (!previous) possible.add(n);
          ok = true;
        }
        // Before the first mark, explore every possible start, even after success.
        if (!ok || !previous) {
          const rest = visit(n + 1, left, right, previous);
          ok = ok || rest;
          if (neg && (!previous || !ok))
            ok = visit(n + 1, left - 1, right, previous) || ok;
          if (pos && (!previous || !ok))
            ok = visit(n + 1, left, right - 1, previous) || ok;
        }
        memo.set(key, ok);
        return ok;
      }
      visit(1, negative, positive, 0);
      return [...possible].sort((x, y) => x - y);
    }
    if (feasible(end + 1).length)
      throw Error("모든 선택에서 두 표시가 생기지 않습니다.");
    for (let gap = end; gap >= 1; gap--) {
      const starts = feasible(gap);
      if (starts.length)
        return `차의 최댓값 $${gap}$, 가장 작은 표시 ${list(starts)}`;
    }
    throw Error("두 범위에서 정수를 고를 수 없습니다.");
  },
});
