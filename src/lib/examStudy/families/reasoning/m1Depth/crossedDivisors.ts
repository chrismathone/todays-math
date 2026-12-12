import { eulReul, eunNeun, euroRo, iGa, waGwa } from "@/lib/middle/m2Josa";
import { gcd } from "../middle/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { divisorSection, divisors, primeFactors, read } from "./shared";

// Each l/g has a different pattern even after renaming the primes.
// Multiplicities can be forbidden, required in full or freely selectable.
const givens = [
  [6, 3, 60, 180],
  [20, 4, 120, 360],
  [6, 2, 150, 300],
  [8, 4, 96, 480],
  [9, 3, 252, 504],
  [10, 2, 80, 240],
  [6, 3, 180, 540],
  [9, 3, 360, 720],
  [6, 2, 96, 672],
  [9, 3, 108, 756],
  [25, 5, 300, 900],
  [6, 3, 210, 630],
  [4, 2, 168, 840],
  [6, 2, 420, 840],
  [10, 2, 280, 840],
] as const;

function make([a, g, b, l]: (typeof givens)[number]): ReasoningCase {
  const p = a / g,
    r = l / b,
    ratio = l / g;
  const factors = primeFactors(ratio);
  const powerOf = (prime: number) =>
    prime ** factors.filter((f) => f === prime).length;
  const forbidden = powerOf(p);
  const needed = powerOf(r);
  const free = ratio / forbidden / needed;
  const choices = divisors(free);
  const ks = choices.map((d) => needed * d);
  const numbers = ks.map((k) => g * k);
  const product = factors.join("\\times");
  const copies = (prime: number, power: number) =>
    power === prime
      ? String(prime)
      : `${factors.filter((f) => f === prime).join("\\times")}=${power}`;
  const answer = `$${numbers.join(",")}$`;
  return {
    parameters: { a, g, b, l },
    branch:
      forbidden !== p && needed !== r
        ? "two-repeated-primes"
        : forbidden !== p
          ? "exclude-whole-power"
          : needed !== r
            ? "require-whole-power"
            : "free-exponent",
    content: `자연수 $n$과 $${a}$의 최대공약수는 $${g}$이고, $n$과 $${b}$의 최소공배수는 $${l}$이다. 가능한 $n$의 값을 모두 구하고, 다른 값이 있을 수 없는 이유를 설명하시오.`,
    answer,
    steps: [
      `최대공약수는 $n$의 약수이고 최소공배수는 $n$의 배수이다. 따라서 $n$은 $${g}$의 배수이면서 $${l}$의 약수이다. $n$을 $${g}$${euroRo(g)} 나눈 몫을 $k$라 하면 $n=${g}k$이다.`,
      `$${l}\\div${g}=${ratio}$이므로 $k$는 $${ratio}$의 약수이다. 소인수분해하면 $${ratio}=${product}$이다.`,
      `$${a}\\div${g}=${p}$이고 $${p}$${eunNeun(p)} 소수이다. 두 수를 최대공약수로 나눈 몫은 서로소여야 하므로 $k$에는 소인수 $${p}$${iGa(p)} 하나도 들어갈 수 없다. 들어가면 $${g}\\times${p}=${a}$까지 공약수가 된다.`,
      `$${l}\\div${b}=${r}$이고 $${r}$도 소수이다. $n$과 $${b}$의 최소공배수는 $${b}$의 배수이면서 공배수 $${l}$의 약수이므로 $${b}$ 또는 $${l}$뿐이다. 따라서 $n$이 $${b}$의 약수가 되는 경우만 제외하면 된다.`,
      `$${b}\\div${g}=${b / g}$이므로 $k$는 $${b / g}$의 약수이면 안 된다. $${b / g}=${ratio}\\div${r}$이므로 $${ratio}$의 소인수 중 $${r}$${eulReul(r)} 한 번이라도 덜 쓰면 $k$가 $${b / g}$의 약수가 된다. 따라서 $k$에는 소인수 $${r}$${iGa(r)} $${ratio}$에 들어 있는 만큼 모두 들어가야 한다. 이때 반드시 들어가는 소인수의 곱은 $${copies(r, needed)}$이므로 $k$는 $${needed}$의 배수이다.`,
      `넣을 수 없는 소인수의 곱은 $${copies(p, forbidden)}$이다. $${ratio}$${eulReul(ratio)} 먼저 $${forbidden}$${euroRo(forbidden)}, 다시 $${needed}$${euroRo(needed)} 나누면 $${ratio}\\div${forbidden}\\div${needed}=${free}$이다. 나머지 부분은 $${free}$의 약수 $${choices.join(",")}$ 중 하나이다. 따라서 ${choices.map((d, i) => `$k=${needed}\\times${d}=${ks[i]}$`).join(", ")}이고 ${ks.map((k, i) => `$n=${g}\\times${k}=${numbers[i]}$`).join(", ")}이다.`,
      `이렇게 구한 $k$는 모두 $${p}$${waGwa(p)} 서로소이므로 원래 최대공약수는 $${g}$이다. $n$은 $${b}$의 약수가 아니지만 $n$을 소수 $${r}$${euroRo(r)} 나누면 $${b}$의 약수가 된다. 두 수의 최대공약수는 이 약수의 배수이면서 $n$의 약수이다. $n$을 이 약수로 나눈 몫이 소수 $${r}$이므로 $n$ 자체를 빼면 이 약수만 남는다. 따라서 최대공약수는 각각 ${numbers.map((n) => `$${n}\\div${r}=${gcd(n, b)}$`).join(", ")}이다.`,
      `두 수의 곱을 최대공약수로 나누면 ${numbers.map((n) => `$${n}\\times${b}\\div${gcd(n, b)}=${l}$`).join(", ")}이므로 최소공배수도 모두 맞는다. 따라서 가능한 값은 ${answer}이다.`,
    ],
    methods: [
      {
        full: `$n=${g}k$에서 $k$가 $${ratio}$의 약수이고 $${p}$의 배수가 아닌 이유를 설명했다.`,
        partial: `$n$이 $${g}$의 배수이면서 $${l}$의 약수라는 사실을 밝혔다.`,
        alternative: `$${l}$의 약수를 모두 쓴 뒤 $${a}$${waGwa(a)} 짝지어 최대공약수가 $${g}$인 수만 남겼다.`,
        error: `$${g * needed * p}$도 $${g}$의 배수라는 이유로 남겼지만 $${a}$까지 공약수가 된다.`,
      },
      {
        full: `$${l}\\div${b}=${r}$에서 최소공배수가 가질 수 있는 두 값을 찾고, $k$가 $${needed}$의 배수여야 함을 밝혔다.`,
        partial: `$n$이 $${b}$의 약수이면 최소공배수가 $${b}$에 그친다고 설명했다.`,
        alternative: `$${b}$${waGwa(b)} $${l}$의 소인수별 개수를 비교하여 $n$이 채워야 하는 소인수 $${r}$의 개수를 구했다.`,
        error: `$${numbers[0] / r}$${eulReul(numbers[0] / r)} 남겨 $${b}$의 약수까지 답에 넣었다.`,
      },
      {
        full: `$${free}$의 약수를 빠짐없이 이용해 $${numbers.length}$개를 구하고 두 조건을 각각 확인했다.`,
        partial: `$k=${needed}$일 때 $n=${numbers[0]}$${iGa(numbers[0])} 가능함을 확인했다.`,
        alternative: `$${g}$의 배수를 차례로 두 수와 짝지어 직접 최대공약수와 최소공배수를 확인하고 $${l}$보다 큰 수는 불가능함을 보였다.`,
        error: `$${free}$${eulReul(free)} 전부 곱해야 한다고 보아 $n=${numbers[0]}$인 경우를 놓쳤다.`,
      },
    ],
  };
}

export const crossedDivisors: ReasoningFamily = {
  id: "reasoning-m1-crossed-divisors",
  grade: "중1",
  section: divisorSection,
  title: "서로 다른 수와 짝지어 알아낸 자연수",
  difficulty: "심화상",
  insight:
    "한 조건에서 금지하는 소인수와 다른 조건에서 빠짐없이 요구하는 소인수를 구별해야 남은 인수의 선택 범위가 정해진다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [a, g, b, l] = read(
      content,
      figure,
      /^자연수 \$n\$과 \$([1-9]\d*)\$의 최대공약수는 \$([1-9]\d*)\$이고, \$n\$과 \$([1-9]\d*)\$의 최소공배수는 \$([1-9]\d*)\$이다\. 가능한 \$n\$의 값을 모두 구하고, 다른 값이 있을 수 없는 이유를 설명하시오\.$/,
    ).map(Number);
    // Test the printed definitions directly, including for unseen inputs
    // without any prime or square restrictions from the worked examples.
    const possible: number[] = [];
    for (let n = 1; n <= l; n++) {
      if (l % n || l % b) continue;
      let largest = Math.min(a, n);
      while (a % largest || n % largest) largest--;
      if (largest !== g) continue;
      let first = b;
      while (first % n) first += b;
      if (first === l) possible.push(n);
    }
    if (!possible.length)
      throw new Error("두 조건을 만족하는 자연수가 없습니다.");
    return `$${possible.join(",")}$`;
  },
};
