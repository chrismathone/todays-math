import {
  divisors,
  fifth,
  list,
  mark,
  range,
  read,
  requireList,
  tuple,
} from "../g5Depth/common";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningCase } from "../types";

const data = [
  [30, 72],
  [56, 192],
  [60, 288],
  [80, 300],
  [84, 432],
  [90, 400],
  [28, 48],
  [42, 72],
  [64, 120],
  [66, 180],
  [68, 240],
  [78, 216],
] as const;
type RecordRow = [number, number, number, number];
function result(rows: RecordRow[]) {
  return requireList(rows)
    .sort(([a], [b]) => a - b)
    .map(
      ([a, b, g, l]) =>
        `두 수 ${tuple([a, b])}, 나눈 수 $${g}$, 최소공배수 $${l}$`,
    )
    .join(" / ");
}
function make([s, m]: (typeof data)[number]): ReasoningCase {
  const candidates = divisors(s).filter((g) => g > 1 && m % g === 0);
  const steps = [
    `처음에 고른 공약수에 두 몫을 각각 곱하면 처음 두 수가 된다. 두 식을 더하면 처음 두 수의 합 $${s}$은 공약수와 두 몫의 합을 곱한 수이다. 또 잘못 구한 값 $${m}$은 공약수와 두 몫을 모두 곱한 수이다.`,
    `따라서 나눈 수는 $${s}$와 $${m}$의 공약수이다. $${s}$의 약수 ${list(divisors(s))} 중에서 $1$을 빼고 $${m}$도 나누어떨어지게 하는 수를 고르면 ${list(candidates)}이다.`,
    `각각의 경우에 $${s}$을 나눈 몫이 두 몫의 합이고, $${m}$을 나눈 몫이 두 몫의 곱이다. 곱을 만드는 두 수의 짝을 작은 수부터 찾아 합을 비교한다. 두 몫이 같으면 처음 두 수도 같아지므로 같은 수의 짝은 제외한다.`,
  ];
  const rows: RecordRow[] = [];
  const checks: string[] = [];
  for (const g of candidates) {
    const sum = s / g,
      prod = m / g;
    const pairs = divisors(prod)
      .filter((u) => u * u < prod)
      .map((u) => [u, prod / u]);
    const found = pairs.filter(([u, v]) => u + v === sum);
    const trial = pairs.map(([u, v]) => `$${u}+${v}=${u + v}$`).join(", ");
    steps.push(
      `$${g}$로 나누었다면 두 몫의 합은 $${s}\\div${g}=${sum}$, 곱은 $${m}\\div${g}=${prod}$이다. 곱이 $${prod}$인 서로 다른 두 수의 짝마다 합을 구하면 ${trial}이다. ${found.length ? `따라서 두 몫은 ${tuple(found[0])}이다.` : `합이 $${sum}$인 짝이 없다.`}`,
    );
    for (const [u, v] of found) {
      const a = g * u,
        b = g * v;
      const common = divisors(u).filter((d) => v % d === 0);
      const h = Math.max(...common);
      const why = `$${g}$로 나눈 몫 $${u}$와 $${v}$의 공약수는 ${list(common)}이다.`;
      if (h === 1) {
        checks.push(
          `${why} 이미 $1$ 이외의 공약수가 없으므로 $${g}\\times${u}\\times${v}=${m}$은 바르게 구한 최소공배수이다. 잘못된 값이라는 조건에 맞지 않는다.`,
        );
        continue;
      }
      const l = g * h * (u / h) * (v / h);
      rows.push([a, b, g, l]);
      checks.push(
        `${why} 가장 큰 공약수 $${h}$로 한 번 더 나누면 $${u}\\div${h}=${u / h}$, $${v}\\div${h}=${v / h}$이다. 이제 두 몫의 공약수는 $1$뿐이므로 바른 최소공배수는 $${g}\\times${h}\\times${u / h}\\times${v / h}=${l}$이다. 처음 두 수는 $${g}\\times${u}=${a}$, $${g}\\times${v}=${b}$이고, $${a}+${b}=${s}$이다. 한 번만 나누고 곱한 값 $${g}\\times${u}\\times${v}=${m}$은 $${l}$보다 크므로 조건에 맞는다.`,
      );
    }
  }
  const answer = result(rows);
  return {
    parameters: { s, m },
    branch:
      rows.length === 2
        ? "두 기록이 모두 잘못된 계산"
        : "계산이 맞는 기록을 제외",
    content: reasoningJosa(
      `합이 $${s}$인 서로 다른 두 자연수의 최소공배수를 구하려고 두 수의 공약수 가운데 $1$보다 큰 수 하나를 골라 두 수를 각각 그 수로 한 번씩 나누었다. 더 나누지 않고 나눈 수와 두 몫을 모두 곱하니 $${m}$이 나왔는데, 이 값은 최소공배수가 아니었다. 처음 두 수로 가능한 짝을 모두 찾고, 각 짝에서 나눈 수와 바른 최소공배수를 구하시오. 두 수의 순서만 바뀐 것은 같은 짝으로 보고, 다른 짝이 없는 이유도 설명하시오.`,
    ),
    answer,
    steps: [
      ...steps,
      ...checks,
      `나눈 수와 두 몫의 짝을 모두 조사했으므로 가능한 경우는 ${rows.map(([a, b, g, l]) => `${tuple([a, b])}를 $${g}$로 나누고 최소공배수가 $${l}$인 경우`).join(", ")}뿐이다.`,
    ],
    methods: [
      mark(
        `나눈 수가 $${s}$와 $${m}$의 공약수인 까닭을 보이고 ${list(candidates)}를 빠짐없이 골랐다.`,
        "나눈 수가 처음 두 수의 합을 나누어떨어지게 함을 설명했다.",
        "처음 두 수의 합이 주어졌으므로 작은 수부터 정해 모든 짝을 만들고 각 짝의 공약수를 찾는 방법도 된다.",
        "나눈 수가 처음 두 수의 최대공약수라고 단정했다.",
      ),
      mark(
        "각 공약수에 대해 두 몫의 합과 곱을 함께 이용하여 가능한 짝을 모두 찾았다.",
        "한 가지 공약수에 대해 두 몫의 합과 곱을 구했다.",
        "두 몫의 합을 만드는 짝을 먼저 나열하고 곱을 대조해도 된다.",
        "곱만 확인하고 두 몫의 합을 확인하지 않았다.",
      ),
      mark(
        `두 몫에 $1$ 이외의 공약수가 남아야 함을 확인하고 ${rows.map(([a, b]) => tuple([a, b])).join(", ")}의 바른 최소공배수를 각각 구했다.`,
        "두 몫을 공약수로 더 나누어야 오답이 되는 이유를 설명했다.",
        "처음 두 수의 배수를 차례로 써서 처음 겹치는 수가 주어진 값과 다른지 확인해도 된다.",
        "두 몫에 남은 공약수를 한 번 더 곱하면서 몫은 그대로 썼다.",
      ),
    ],
  };
}
export const unfinishedMultiple = fifth({
  id: "reasoning-g5-unfinished-multiple",
  section: "1-2-6 최소공배수 구하는 방법",
  title: "중간에 멈춘 최소공배수 계산",
  insight:
    "처음 두 수의 합과 틀린 곱으로부터 공약수와 두 몫을 거꾸로 찾고 실제로 틀린 계산인지 구별한다.",
  cases: data.map(make),
  solve(content, figure) {
    const [s, m] = read(
      content,
      /^합이 \$([1-9]\d?)\$인 서로 다른 두 자연수의 최소공배수를 구하려고 두 수의 공약수 가운데 \$1\$보다 큰 수 하나를 골라 두 수를 각각 그 수로 한 번씩 나누었다\. 더 나누지 않고 나눈 수와 두 몫을 모두 곱하니 \$([1-9]\d{1,2})\$[이가] 나왔는데, 이 값은 최소공배수가 아니었다\. 처음 두 수로 가능한 짝을 모두 찾고, 각 짝에서 나눈 수와 바른 최소공배수를 구하시오\. 두 수의 순서만 바뀐 것은 같은 짝으로 보고, 다른 짝이 없는 이유도 설명하시오\.$/,
      figure,
    ).map(Number);
    const rows: RecordRow[] = [];
    for (const a of range(1, Math.floor((s - 1) / 2))) {
      const b = s - a;
      let trueValue = b;
      while (trueValue % a !== 0) trueValue += b;
      if (m === trueValue) continue;
      for (let g = 2; g <= a; g++) {
        if (a % g || b % g) continue;
        if (g * (a / g) * (b / g) === m) rows.push([a, b, g, trueValue]);
      }
    }
    return result(rows);
  },
});
