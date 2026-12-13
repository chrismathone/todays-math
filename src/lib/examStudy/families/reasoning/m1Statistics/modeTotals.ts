import { advanced } from "../m1Bridge/advanced";
import { total } from "../m1Depth/shared";
import { mark, list, read } from "../m1Medium/shared";
import { range, requireList } from "../g5Depth/common";
import type { ReasoningCase } from "../types";

// Number of observations, minimum, maximum, sole mode, mean.
const givens = [
  [8, 5, 10, 7, 8],
  [10, 4, 10, 6, 7.5],
  [10, 7, 14, 10, 11.5],
  [10, 6, 13, 9, 10],
  [12, 8, 15, 10, 12],
  [12, 9, 17, 12, 14],
  [7, 4, 12, 8, 9],
  [8, 5, 11, 8, 8.5],
  [9, 4, 12, 8, 9],
  [9, 6, 15, 11, 12],
  [11, 6, 15, 11, 12],
  [10, 7, 16, 12, 13],
];

// Build just one certificate for each count. Start with the two compulsory
// endpoints, then fill the remaining slots without tying the mode.
function construct(
  n: number,
  lo: number,
  hi: number,
  mode: number,
  k: number,
  sum: number,
) {
  const rest = [lo, hi];
  function fill(limit: number, missing: number): boolean {
    const slots = n - k - rest.length;
    if (slots === 0) return missing === 0;
    if (slots * lo > missing || slots * limit < missing) return false;
    for (let v = limit; v >= lo; v--) {
      if (v === mode || rest.filter((x) => x === v).length >= k - 1) continue;
      rest.push(v);
      if (fill(v, missing - v)) return true;
      rest.pop();
    }
    return false;
  }
  if (!fill(hi, sum - k * mode - lo - hi))
    throw Error("조건을 만족하는 자료를 구성할 수 없습니다.");
  return rest.sort((x, y) => x - y);
}

function make([n, lo, hi, mode, mean]: number[]): ReasoningCase {
  const sum = (Math.round(mean * 10) * n) / 10;
  const span = hi - lo;
  const tooFew = span < n - 2;
  const pool = range(lo, hi).filter((v) => v !== mode);
  const largest = [
    lo,
    ...pool
      .slice(1)
      .reverse()
      .slice(0, n - 3),
  ];
  const twice = 2 * mode + total(largest);
  const ceiling = lo + (n - 1) * hi;
  const gap = ceiling - sum;
  const loss = hi - mode;
  const max = Math.floor(gap / loss);
  if (!Number.isInteger(sum) || max < 3 || (!tooFew && twice >= sum))
    throw Error("최빈값의 횟수 범위를 다시 확인해야 합니다.");
  const examples = range(3, max).map((k) => {
    const rest = construct(n, lo, hi, mode, k, sum);
    const most = Math.max(
      ...rest.map((v) => rest.filter((x) => x === v).length),
    );
    const rem = total(rest);
    const proof = `$${mode}$가 $${k}$번 나오면 그 합은 $${mode}\\times${k}=${mode * k}$이므로 나머지 $${n}-${k}=${rest.length}$개의 합은 $${sum}-${mode * k}=${rem}$이다. 실제로 $${rest.join("+")}=${rem}$과 같이 정하면 최솟값은 $${lo}$, 최댓값은 $${hi}$이다. 다른 수는 많아도 $${most}$번씩 나오므로 $${most}<${k}$에서 최빈값은 $${mode}$뿐이다. 합은 $${mode * k}+${rem}=${sum}$이다.`;
    return { k, rem, proof };
  });
  const remaining = examples.map((c) => c.rem).reverse();
  const answer = list(remaining);
  const bound = tooFew
    ? `$${lo}$부터 $${hi}$까지 자연수는 $${hi}-${lo}+1=${span + 1}$종류이다. $${mode}$를 빼면 $${span + 1}-1=${span}$종류뿐이다. $${n - 2}>${span}$이므로 이를 모두 다르게 채울 수 없다.`
    : `나머지 수 중에는 최솟값 $${lo}$가 꼭 있어야 한다. 이미 쓴 $${lo}$와 $${mode}$를 제외한 뒤 $${n - 2}-1=${n - 3}$개를 큰 수부터 서로 다르게 고르면 그 합과 $${lo}$를 더한 값은 $${largest.join("+")}=${total(largest)}$이다. 전체 합은 많아도 $${mode}\\times2+${total(largest)}=${2 * mode}+${total(largest)}=${twice}<${sum}$이다.`;
  return {
    parameters: { n, lo, hi, mode, mean },
    branch: tooFew
      ? "서로 다른 자연수의 종류가 부족함"
      : "서로 다른 값으로 만든 최대 합이 부족함",
    content: `자연수 $${n}$개로 이루어진 자료의 최솟값은 $${lo}$, 최댓값은 $${hi}$, 평균은 $${mean}$이다. 최빈값은 $${mode}$ 하나뿐이다.\n\n최빈값과 같은 수를 모두 뺀 나머지 수의 합으로 가능한 값을 모두 구하고, 각각에 알맞은 자료를 예로 들어 그 이유를 설명하시오.`,
    answer,
    steps: [
      `평균에 자료의 개수를 곱하면 전체 합은 $${mean}\\times${n}=${sum}$이다. 이 합에서 $${mode}$를 나오는 횟수만큼 빼므로 그 횟수가 어디까지 가능한지 따져야 한다.`,
      `$${lo}$와 $${hi}$도 자료에 있으므로 $${mode}$가 한 번만 나오면 유일한 최빈값일 수 없다. 두 번 나오려면 나머지 $${n}-2=${n - 2}$개의 수가 모두 서로 달라야 한다. 다른 수도 두 번 이상 나오면 주어진 수가 유일한 최빈값일 수 없기 때문이다.`,
      bound,
      `따라서 $${mode}$는 적어도 세 번 나온다. 반대로 너무 많이 나오면 합이 작아진다. 최솟값 $${lo}$ 하나를 남기고 나머지 $${n}-1=${n - 1}$개를 모두 최댓값으로 채운 합은 $${lo}+${hi}\\times${n - 1}=${lo}+${hi * (n - 1)}=${ceiling}$이다.`,
      `목표인 $${sum}$까지 줄일 수 있는 양은 $${ceiling}-${sum}=${gap}$이다. $${hi}$ 하나가 $${mode}$로 바뀔 때마다 $${hi}-${mode}=${loss}$씩 줄고 다른 수로 바꿔도 합이 늘지는 않는다.`,
      `$${loss}\\times${max}=${loss * max}\\le ${gap}$이지만 $${loss}\\times${max + 1}=${loss * (max + 1)}>${gap}$이다. 따라서 $${mode}$는 많아도 $${max}$번 나온다.`,
      ...examples.map((c) => c.proof),
      `각 자료의 평균도 $${sum}\\div${n}=${mean}$으로 맞는다. 가능한 횟수를 빠짐없이 확인했으므로 구하는 합은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `전체 합 $${sum}$과 최빈값이 한두 번만 나타날 수 없는 이유를 ${tooFew ? `나머지 수의 종류 $${span}$개` : `전체 합의 한계 $${twice}$`}로 설명했다.`,
        `최빈값이 두 번 나오면 나머지 $${n - 2}$개가 모두 달라야 함을 밝혔다.`,
        `$${mode}$를 두 번 적고 남은 합 $${sum}-${mode * 2}=${sum - mode * 2}$을 서로 다른 자연수로 채우다가 ${tooFew ? "쓸 수 있는 값이 모자람" : "최솟값을 넣으면 합이 모자람"}을 보였다.`,
        `다른 수가 두 번 나오는 경우에도 $${mode}$ 두 개만으로 유일한 최빈값을 만들 수 있다고 보았다.`,
      ),
      mark(
        `최솟값을 한 번 남기고 $${mode}$가 한 번 나올 때마다 최대 합에서 $${loss}$씩 줄어드는 점으로 $${max}$회 이하임을 보였다.`,
        `최솟값 한 개를 포함할 때 합이 $${ceiling}$을 넘지 못함을 계산했다.`,
        `$${mode}$를 $${max + 1}$번 넣고 나머지를 최대한 크게 채운 합 $${lo}+${mode}\\times${max + 1}+${hi}\\times${n - max - 2}=${ceiling - loss * (max + 1)}$이 부족하며 더 넣어도 부족함을 보였다.`,
        `반드시 들어갈 최솟값 $${lo}$를 빠뜨려 처음에 $${n}$개를 모두 $${hi}$로 채운 합을 기준으로 횟수의 한도를 정했다.`,
      ),
      mark(
        `남은 합 ${answer}을 각각 실현하고 값의 범위, 평균, 최빈값이 모두 맞는지 확인했다.`,
        `$${mode}$를 세 번 포함하고 나머지 합이 $${examples[0].rem}$인 자료 한 가지를 만들었다.`,
        `각 자연수의 출현 횟수를 표로 만들고 횟수의 합이 $${n}$, 수와 횟수의 곱을 더한 값이 $${sum}$이 되는 예를 모두 제시했다.`,
        `전체 합 $${sum}$에서 $${mode}$를 세 번 빼서 $${examples[0].rem}$을 구했지만 이 합을 만드는 자료에서 $${mode}$만 최빈값이 되는지 확인하지 않았다.`,
      ),
    ],
  };
}

export const modeTotals = advanced({
  id: "reasoning-m1-statistics-mode-totals",
  section: "대푯값",
  title: "최빈값을 모두 뺀 자료",
  insight:
    "한 값이 다른 모든 값보다 자주 나오게 하면서 최솟값과 최댓값을 유지해야 한다. 평균에서 구한 합으로 횟수를 제한한 뒤 각 후보를 실제 자료로 만들어야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [n, lo, hi, mean, mode] = read(
      content,
      figure,
      /^자연수 \$([1-9]\d?)\$개로 이루어진 자료의 최솟값은 \$([1-9]\d?)\$, 최댓값은 \$([1-9]\d?)\$, 평균은 \$([1-9]\d?(?:\.[1-9])?)\$이다\. 최빈값은 \$([1-9]\d?)\$ 하나뿐이다\.\n\n최빈값과 같은 수를 모두 뺀 나머지 수의 합으로 가능한 값을 모두 구하고, 각각에 알맞은 자료를 예로 들어 그 이유를 설명하시오\.$/,
    ).map(Number);
    if (
      n < 3 ||
      n > 12 ||
      !(lo < mode && mode < hi) ||
      hi - lo > 12 ||
      mean <= lo ||
      mean >= hi
    )
      throw Error("자료의 범위가 맞지 않습니다.");
    // Accumulate possible (length, sum) pairs by value and multiplicity.
    // No estimate of a maximum count, no constructed example is used here.
    const answers = new Set<number>();
    for (let k = 2; k < n; k++) {
      let sums = Array.from({ length: n + 1 }, () => new Set<number>());
      sums[0].add(0);
      for (let value = lo; value <= hi; value++) {
        if (value === mode) continue;
        const next = Array.from({ length: n + 1 }, () => new Set<number>());
        const min = value === hi || value === lo ? 1 : 0;
        for (let i = 0; i <= n - k; i++)
          for (const s of sums[i]) {
            for (let count = min; count < k && i + count <= n - k; count++)
              next[i + count].add(s + count * value);
          }
        sums = next;
      }
      for (const s of sums[n - k])
        if ((s + k * mode) * 10 === Math.round(mean * 10) * n) answers.add(s);
    }
    return list(requireList([...answers].sort((x, y) => x - y)));
  },
});
