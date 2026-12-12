import { eulReul, euroRo, iGa, waGwa } from "@/lib/middle/m2Josa";
import { gcd, tuples } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { divisorSection, divisors, read } from "./shared";

// Each ordered list of factor pairs has a different pattern of coprimality.
// In half of them the nearest factor pair is coprime. In the other half
// the closest pair is inadmissible.
const givens = [
  [5, 120],
  [3, 120],
  [3, 288],
  [3, 528],
  [7, 336],
  [5, 360],
  [8, 432],
  [5, 420],
  [3, 180],
  [2, 624],
  [9, 720],
  [4, 360],
  [5, 540],
  [2, 252],
  [2, 300],
  [2, 900],
] as const;

function make([common, multiple]: (typeof givens)[number]): ReasoningCase {
  const product = common * multiple;
  const reduced = multiple / common;
  const limit = Math.floor(Math.sqrt(reduced));
  const pairs = divisors(reduced)
    .filter((a) => a <= limit)
    .map((a) => [a, reduced / a] as const);
  const right = pairs.filter(([a, b]) => gcd(a, b) === 1);
  const wrong = pairs.filter(([a, b]) => gcd(a, b) > 1);
  // For a fixed product, increasing the smaller factor decreases the larger.
  const [p, q] = right[right.length - 1];
  const [r, s] = wrong[wrong.length - 1];
  const x = p * common,
    y = q * common,
    u = r * common,
    v = s * common;
  const extra = gcd(r, s);
  const answer = `조건에 맞는 쌍 $(${x},${y})$, 반례 $(${u},${v})$`;
  const rejects = wrong
    .map(([a, b]) => `$(${a},${b})$의 최대공약수는 $${gcd(a, b)}$`)
    .join(", ");
  return {
    parameters: { common, multiple },
    branch: p > r ? "closest-coprime" : "closest-shares-factor",
    content: `두 자연수의 최대공약수는 $${common}$, 최소공배수는 $${multiple}$이다. 정우는 두 수가 모두 주어진 최대공약수의 배수이고 두 수의 곱이 주어진 두 값의 곱과 같으면 충분하다고 한다. 정우의 기준을 통과한 쌍을 실제 조건에 맞는 쌍과 반례로 나누어, 각각 두 수의 차가 가장 작은 쌍을 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 자연수의 곱은 최대공약수와 최소공배수의 곱이므로 $${common}\\times${multiple}=${product}$이다. 정우가 고르는 두 수는 모두 $${common}$의 배수이므로 각각 $${common}$${euroRo(common)} 나눈 몫을 비교한다.`,
      `두 몫을 작은 것부터 $a$, $b$라 하면 원래 두 수는 $${common}a$, $${common}b$이다. 두 몫의 곱은 $ab=${product}\\div${common}\\div${common}=${multiple}\\div${common}=${reduced}$이다.`,
      `작은 쪽의 몫이 $${limit + 1}$ 이상이면 곱이 $${limit + 1}\\times${limit + 1}=${(limit + 1) ** 2}$ 이상이 된다. $1$부터 $${limit}$까지의 수 중 $${reduced}$의 약수를 찾아 각각 그 짝이 되는 약수와 함께 쓰면 $(a,b)$는 ${tuples(pairs)}이다.`,
      `두 몫에 $1$보다 큰 공약수가 있으면 원래 두 수의 최대공약수는 $${common}$보다 커진다. 반대로 두 몫이 서로소이면 최대공약수는 정확히 $${common}$이고 최소공배수도 $${product}\\div${common}=${multiple}$이다.`,
      `서로소인 쌍은 ${tuples(right)}이다. 나머지는 ${rejects}이므로 모두 반례가 된다.`,
      `곱이 같을 때 작은 쪽의 몫이 커질수록 큰 쪽의 몫은 작아져 차가 줄어든다. 두 수의 차는 두 몫의 차의 $${common}$배이므로 각 무리에서 작은 쪽의 몫이 가장 큰 $(${p},${q})$${waGwa(q)} $(${r},${s})$${eulReul(s)} 고른다.`,
      `첫 쌍은 $${common}\\times${p}=${x}$, $${common}\\times${q}=${y}$이다. 최대공약수는 $${common}$, 최소공배수는 $${common}\\times${p}\\times${q}=${multiple}$이고 차는 $${y}-${x}=${y - x}$이다.`,
      `다른 쌍은 $${common}\\times${r}=${u}$, $${common}\\times${s}=${v}$이다. 곱은 $${u}\\times${v}=${product}$이지만 최대공약수가 $${common}\\times${extra}=${common * extra}$이고 차는 $${v}-${u}=${v - u}$이다. 따라서 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `두 수의 곱 $${product}$에서 두 몫의 곱 $${reduced}$까지 구하고, 두 몫이 서로소여야 하는 이유를 밝혔다.`,
        partial: `최대공약수와 최소공배수를 곱해 두 수의 곱 $${product}$${eulReul(product)} 구했다.`,
        alternative: `$${common}$의 배수를 두 수씩 곱해 $${product}$${iGa(product)} 되는 짝을 찾고, 각 짝의 공약수를 직접 조사했다.`,
        error: `한 수만 $${common}$${euroRo(common)} 나누어 두 몫의 곱을 $${multiple}$${euroRo(multiple)} 계산했다.`,
      },
      {
        full: `작은 몫의 범위를 $${limit}$ 이하로 좁혀 약수 쌍을 모두 구하고 서로소인 $${right.length}$쌍과 나머지 $${wrong.length}$쌍을 구별했다.`,
        partial: `$(${p},${q})$의 두 몫이 서로소임을 확인했으나 모든 쌍을 분류하지 못했다.`,
        alternative: `$${reduced}$${eulReul(reduced)} 소인수분해한 뒤 같은 소인수를 양쪽에 나누어 준 경우와 한쪽에만 준 경우를 모두 나열했다.`,
        error: `$${r}$${waGwa(r)} $${s}$의 공약수 $${extra}$${eulReul(extra)} 놓쳐 $(${u},${v})$도 실제 조건에 맞는다고 보았다.`,
      },
      {
        full: `각 무리에서 차가 최소임을 보이고 두 쌍의 최대공약수가 각각 $${common}$, $${common * extra}$임을 검산했다.`,
        partial: `두 쌍의 차 $${y - x}$, $${v - u}$까지 계산했으나 더 작은 차가 없다는 근거를 제시하지 못했다.`,
        alternative: `모든 약수 쌍에 $${common}$씩 곱한 뒤 두 무리에서 차를 하나씩 계산해 최솟값을 따로 비교했다.`,
        error: `차가 더 작은 $(${p > r ? x : u},${p > r ? y : v})$만 남겨 다른 무리의 최솟값을 빠뜨렸다.`,
      },
    ],
  };
}

export const coprimeGap: ReasoningFamily = {
  id: "reasoning-m1-coprime-gap",
  grade: "중1",
  section: divisorSection,
  title: "곱이 맞는 두 수에서 찾는 가장 가까운 반례",
  difficulty: "심화상",
  insight:
    "곱을 맞춘 뒤에도 두 몫의 공약수에 따라 성립 여부가 달라진다. 차가 최소인 쌍을 두 무리에서 따로 찾아야 한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [g, l] = read(
      content,
      figure,
      /^두 자연수의 최대공약수는 \$([1-9]\d*)\$, 최소공배수는 \$([1-9]\d*)\$이다\. 정우는 두 수가 모두 주어진 최대공약수의 배수이고 두 수의 곱이 주어진 두 값의 곱과 같으면 충분하다고 한다\. 정우의 기준을 통과한 쌍을 실제 조건에 맞는 쌍과 반례로 나누어, 각각 두 수의 차가 가장 작은 쌍을 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // Work with the original numbers. Find the first common multiple by
    // stepping, and the greatest common divisor by trial division.
    const best: number[][] = [[], []];
    for (let x = g; x * x <= g * l; x += g) {
      if ((g * l) % x) continue;
      const y = (g * l) / x;
      if (y % g) continue;
      let d = x;
      while (x % d || y % d) d--;
      let first = y;
      while (first % x) first += y;
      const group = d === g && first === l ? 0 : 1;
      const [a, b] = best[group];
      if (!a || y - x < b - a) best[group] = [x, y];
    }
    if (best.some((pair) => !pair.length))
      throw new Error("실제 해와 반례가 모두 필요합니다.");
    return `조건에 맞는 쌍 $(${best[0].join(",")})$, 반례 $(${best[1].join(",")})$`;
  },
};
