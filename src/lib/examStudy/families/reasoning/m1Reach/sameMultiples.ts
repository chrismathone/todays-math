import { medium, mark, read, list } from "../m1Medium/shared";
import { gcd, tuples } from "../middle/shared";
import type { ReasoningCase } from "../types";
import { factors, factorText } from "./arithmetic";

// Each number belongs to an optimal choice. No number divides another.
// The incidences of maximal prime powers differ even after relabelling.
const givens = [
  [10, 15, 28, 33, 35],
  [20, 30, 42, 77, 105],
  [14, 21, 22, 33, 60],
  [12, 15, 18, 28, 35],
  [14, 15, 20, 21, 24],
  [12, 15, 21, 25, 28],
  [18, 60, 63, 140],
  [15, 20, 21, 28],
  [12, 28, 30, 105],
  [60, 70, 84, 105],
  [18, 45, 60, 63, 140],
  [24, 30, 40, 56, 105],
] as const;

function make(values: (typeof givens)[number]): ReasoningCase {
  const peaks = new Map<number, number>();
  for (const n of values)
    for (const [p, e] of factors(n))
      peaks.set(p, Math.max(p ** e, peaks.get(p) ?? 1));
  const parts = [...peaks.entries()]
    .sort(([x], [y]) => x - y)
    .map(([, v]) => v);
  const total = parts.reduce((x, y) => x * y, 1);
  const must: number[] = [];
  const suppliers = parts.map((r) => {
    const from = values.filter((n) => n % r === 0);
    if (from.length === 1 && !must.includes(from[0])) must.push(from[0]);
    return `$${r}$의 배수는 ${list(from)}이다.`;
  });
  must.sort((a, b) => a - b);
  const available = values.filter((n) => !must.includes(n));
  const missing = (chosen: number[]) =>
    parts.filter((r) => chosen.every((n) => n % r !== 0));
  const initial = missing(must);
  const singles = available.map((n) => ({ n, needed: missing([...must, n]) }));
  const one = singles.some((s) => s.needed.length === 0);
  const solutions: number[][] = [];
  const trials = singles.map(({ n, needed }, i) => {
    if (one) {
      if (!needed.length) solutions.push([...must, n].sort((a, b) => a - b));
      return needed.length
        ? `$${n}$을 더 골라도 ${list(needed)}이 빠진다.`
        : `$${n}$을 더 고르면 빠진 수가 없다.`;
    }
    const more = available
      .slice(i + 1)
      .filter((v) => needed.every((t) => v % t === 0));
    for (const v of more) solutions.push([...must, n, v].sort((a, b) => a - b));
    const rest = more.length
      ? `이 조건을 채우는 수 중 $${n}$보다 큰 수는 ${list(more)}이다.`
      : `이 조건을 채우는 수 중 $${n}$보다 큰 수가 없다.`;
    return `$${n}$을 고르면 ${list(needed)}이 더 필요하다. ${rest}`;
  });
  const start = must.length
    ? `한 수에서만 얻을 수 있는 부분이 있으므로 ${list(must)}은 꼭 남긴다. 그래도 ${list(initial)}이 빠진다.`
    : `어느 한 수에서만 얻을 수 있는 부분은 없으므로 첫 수로는 어느 것이나 살펴야 한다.`;
  const size = solutions[0].length;
  const answer = `최소 $${size}$개, ${tuples(solutions)}`;
  const sample = solutions[0];
  const removed = values.filter((n) => !sample.includes(n));
  const less = sample.slice(0, -1);
  const lost = missing(less)[0];
  const earlier = total / factors(lost)[0][0];
  const verify = solutions.map((choice) => {
    const quotient = choice.map((n) => `$${total}\\div${n}=${total / n}$`);
    return `$(${choice.join(",")})$에서는 ${quotient.join(", ")}이고 필요한 $${parts.length}$개 부분이 모두 남아 있다.`;
  });
  return {
    parameters: { values },
    branch:
      must.length === 2
        ? "두 수가 반드시 남음"
        : must.length
          ? "한 수가 반드시 남음"
          : "어느 수도 혼자 필수는 아님",
    content: `자연수 $${values.join(",")}$ 중 일부를 남긴다. 남은 수들의 공배수와 처음 수들의 공배수가 정확히 같아야 한다. 하나만 남기면 그 수의 배수를 뜻한다. 가장 적게 남길 때의 개수와 그때 남길 수 있는 묶음을 모두 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `공배수는 최소공배수의 배수 전체이다. 그러므로 최소공배수가 같으면 공배수가 모두 같고, 달라지면 가장 작은 공배수부터 달라진다.`,
      `처음 수들을 소인수분해하면 ${values.map((n) => `$${n}=${factorText(n)}$`).join(", ")}이다. 소인수마다 가장 많이 들어 있는 경우를 택하면 최소공배수는 $${parts.join("\\times")}=${total}$이다.`,
      `$${total}$을 만드는 $${parts.length}$개 부분 ${list(parts)}을 살핀다. 어느 한 부분의 배수가 하나도 남지 않으면 그 소인수의 개수가 모자란다. 반대로 각 부분의 배수가 하나씩이라도 남아 있으면 소인수마다 가장 큰 지수가 그대로이므로 충분하다.`,
      suppliers.join(" "),
      start,
      one
        ? `더 고를 수 있는 수는 ${list(available)}이다. 하나만 더 골라 부족한 부분이 모두 채워지는지 확인한다. ${trials.join(" ")}`
        : `${must.length ? "필수인 수에 더할" : "남길"} 두 수를 작은 것부터 고른다. ${list(available)} 중 하나로는 부족한 부분이 남는다. 두 번째 수는 그 부분을 모두 채워야 하고, 순서만 바뀐 짝은 제외한다.`,
      ...(one ? [] : trials),
      `따라서 $${size}$개보다 적게 남기면 빠지는 부분이 있고, $${size}$개를 남겨 모든 부분을 갖추는 선택은 ${tuples(solutions)}이다.`,
      ...verify,
      `모든 묶음의 최소공배수가 $${total}$으로 유지되므로 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `공배수 전체가 같은 조건을 최소공배수가 $${total}$인 조건으로 바꾸고 양쪽 이유를 설명했다.`,
        `소인수분해하여 처음 수들의 최소공배수 $${total}$을 구했다.`,
        `${list(sample)}을 남겼을 때처럼 남은 수들의 최소공배수 $${total}$이 지운 수 ${list(removed)} 모두의 배수이면 원래 공배수가 유지됨을 이용했다.`,
        `남은 수들이 모두 $${total}$의 약수라는 사실만으로 최소공배수도 같다고 했다.`,
      ),
      mark(
        `${list(parts)}을 모두 남겨야 하므로 $${size - 1}$개로는 부족하다는 근거를 제시했다.`,
        `${list(less)}만 남기면 $${lost}$의 배수가 빠진다는 점을 확인했다.`,
        `$${size - 1}$개씩 고르는 경우를 모두 나누어 최소공배수가 늘 $${total}$보다 작음을 보였다.`,
        `${list(less)}만 남겨도 된다고 했으나 $${total}$보다 작은 $${earlier}$도 그때의 공배수이다.`,
      ),
      mark(
        `$${size}$개씩 고른 ${tuples(solutions)}에서 소인수별 개수를 확인하고 이 $${solutions.length}$가지가 전부임을 보였다.`,
        `${list(removed)}을 지우고 ${list(sample)}을 남기면 공배수 전체가 보존됨을 확인했다.`,
        `$${size}$개씩 고른 모든 묶음의 최소공배수를 직접 계산하여 $${total}$과 대조했다.`,
        `${list(sample)}의 순서만 바꿔 두 번 세고도 ${list(solutions[1])}을 남기는 방법은 빠뜨렸다.`,
      ),
    ],
  };
}

export const sameMultiples = medium({
  id: "reasoning-m1-reach-same-multiples",
  section: "공배수와 최소공배수",
  title: "수를 덜어 낸 뒤의 공배수",
  insight:
    "공배수 전체를 그대로 두려면 각 소인수의 가장 큰 지수를 내는 수가 적어도 하나씩 남아야 한다. 한 수가 여러 조건을 함께 만족할 수 있으므로 선택의 최소 개수와 모든 묶음을 구별한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const values = read(
      content,
      figure,
      /^자연수 \$([1-9]\d{0,2}(?:,[1-9]\d{0,2}){3,4})\$ 중 일부를 남긴다\. 남은 수들의 공배수와 처음 수들의 공배수가 정확히 같아야 한다\. 하나만 남기면 그 수의 배수를 뜻한다\. 가장 적게 남길 때의 개수와 그때 남길 수 있는 묶음을 모두 구하고 그 이유를 설명하시오\.$/,
    )[0]
      .split(",")
      .map(Number);
    if (new Set(values).size !== values.length)
      throw Error("수의 중복을 확인해야 합니다.");
    // Test each nonempty subset. The smallest multiple of those retained
    // must pass every original divisibility test, including the deleted ones.
    values.sort((a, b) => a - b);
    let size = values.length;
    const matches: number[][] = [];
    for (let mask = 1; mask < 2 ** values.length; mask++) {
      const kept = values.filter((_, i) => mask & (1 << i));
      if (kept.length > size) continue;
      const first = kept.reduce((x, y) => (x / gcd(x, y)) * y, 1);
      if (values.some((n) => first % n)) continue;
      if (kept.length < size) {
        matches.length = 0;
        size = kept.length;
      }
      matches.push(kept);
    }
    matches.sort((a, b) => {
      for (let i = 0; i < size; i++) if (a[i] !== b[i]) return a[i] - b[i];
      return 0;
    });
    return `최소 $${size}$개, ${tuples(matches)}`;
  },
});
