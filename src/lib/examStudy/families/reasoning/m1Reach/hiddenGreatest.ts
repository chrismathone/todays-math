import { divisors } from "../m1Depth/shared";
import { list, mark, medium, read } from "../m1Medium/shared";
import type { ReasoningCase } from "../types";
import { factorText, prime } from "./arithmetic";

// Each rank alone is compatible with several different greatest divisors.
// The third entry can pair with another prime or a square.
const givens = [
  [11, 5],
  [15, 9],
  [25, 5],
  [27, 9],
  [33, 11],
  [35, 21],
  [45, 27],
  [49, 35],
  [55, 22],
  [77, 49],
  [75, 50],
  [99, 33],
  [105, 70],
  [145, 29],
] as const;

function make([second, third]: (typeof givens)[number]): ReasoningCase {
  const least = divisors(second)[1];
  const primes = Array.from({ length: least }, (_, i) => i + 1).filter(prime);
  const trials = primes.map((p) => {
    const g = p * second;
    const ds = divisors(g);
    return { p, g, ds, other: ds[2], entry: g / ds[2] };
  });
  const { p, g, ds, other } = trials.find((t) => t.entry === third)!;
  const trap = trials.find((t) => t.entry !== third)!;
  const answer = `최대공약수 $${g}$, 공약수 $${ds.length}$개`;
  const checks = trials.map(
    (t) =>
      `$${second}\\times${t.p}=${t.g}=${factorText(t.g)}$이다. 약수를 작은 것부터 쓰면 ${list(t.ds)}이다. 큰 쪽에서 세 번째 약수는 $${t.g}\\div${t.other}=${t.entry}$이므로 ${t.entry === third ? "조건과 일치한다" : `$${third}$과 달라 제외한다`}.`,
  );
  return {
    parameters: { second, third },
    branch:
      other === p * p
        ? "셋째와 짝인 약수가 제곱수"
        : p === least
          ? "가장 작은 소인수가 한 번 더 등장"
          : "새 소인수가 가장 작은 약수",
    content: `두 자연수의 공약수를 큰 것부터 차례로 썼더니 두 번째 수가 $${second}$이고 세 번째 수가 $${third}$이다. 두 자연수의 최대공약수와 공약수의 개수를 구하고 그 이유를 설명하시오.`,
    answer,
    steps: [
      `두 수의 공약수는 최대공약수의 약수와 정확히 같다. 따라서 목록의 첫 수인 최대공약수를 $g$라 하면 $${second}$은 $g$ 자신을 제외한 가장 큰 약수이다.`,
      `$g$의 약수 하나로 $g$를 나누면 짝이 되는 약수가 나온다. 큰 약수일수록 몫은 작다. $g$의 짝은 $1$이므로 $${second}$의 짝은 $1$보다 큰 약수 중 가장 작은 수이다.`,
      `이 짝이 합성수라면 $1$보다 크고 이 짝보다 작은 인수가 있다. 그 인수도 $g$의 약수이므로 이 짝이 가장 작다는 사실에 어긋난다. 따라서 이 짝은 소수이다.`,
      `${second === least ? `$${second}$은 소수이다.` : `$${second}=${factorText(second)}$이다.`} $${second}$의 가장 작은 소인수 $${least}$도 $g$의 약수이다. 따라서 찾는 짝은 $${least}$보다 클 수 없고 후보는 ${list(primes)}뿐이다.`,
      `각 후보를 $${second}$에 곱해 $g$를 구한다. 소인수별로 하나도 쓰지 않는 경우부터 모두 쓰는 경우까지 골라 약수를 만들고, 작은 쪽에서 세 번째인 약수와 짝을 이루는 수를 확인한다.`,
      ...checks,
      `남은 값은 $g=${g}$이다. 실제로 $${g}$과 $${g * 2}$을 택하면 앞의 수가 뒤의 수의 약수이므로 최대공약수는 $${g}$이다. 공약수를 큰 것부터 쓰면 ${list([...ds].reverse())}이므로 두 번째와 세 번째가 각각 $${second}$, $${third}$이고 모두 $${ds.length}$개이다.`,
      `가능한 첫 수는 하나뿐이므로 구하는 답은 ${answer}이다.`,
    ],
    methods: [
      mark(
        `공약수를 $g$의 약수로 바꾸고 $g$를 $${second}$로 나눈 몫이 $1$보다 큰 약수 중 가장 작음을 보였다.`,
        `가장 큰 공약수가 $${second}$의 배수임을 밝혔다.`,
        `$g$를 $${second}$로 나눈 몫보다 작고 $1$보다 큰 약수가 있으면 그 짝이 $${second}$보다 커짐을 보였다.`,
        `$${second}$이 두 번째라는 점을 놓쳐 가장 큰 공약수라고 보았다.`,
      ),
      mark(
        `몫이 소수여야 하고 $${least}$ 이하임을 보인 뒤 ${list(primes)}을 모두 검사했다.`,
        `$${least}$도 $g$의 약수임을 확인하여 몫의 상한을 구했다.`,
        `$${second}$의 배수를 $${second * least}$까지 조사하면서 합성수인 몫도 직접 더 작은 인수로 나누어 제외했다.`,
        `$${second}$에 $${least + 1}$을 곱하면 $${least}$로 나눈 몫이 $${second}$보다 커지는데도 후보로 남겼다.`,
      ),
      mark(
        `$${g}$의 약수에서 두 순위를 확인하고 실제 공약수의 개수 $${ds.length}$까지 구했다.`,
        `$${g}$의 두 번째와 세 번째 약수를 큰 순서대로 맞게 구했다.`,
        `$${g}$을 두 인수의 곱으로 나타낸 모든 짝을 적고 같은 수는 한 번만 세어 공약수의 개수를 확인했다.`,
        `$${trap.g}$의 세 번째 약수는 큰 것부터 세면 $${trap.entry}$인데 $${third}$이라고 했다.`,
      ),
    ],
  };
}

export const hiddenGreatest = medium({
  id: "reasoning-m1-reach-hidden-greatest",
  section: "공약수와 최대공약수",
  title: "공약수 목록의 두 기록",
  insight:
    "공약수의 순위를 최대공약수의 약수 순위로 바꾸고 짝을 이루는 작은 약수의 범위를 좁힌 다음 다른 순위와 대조한다.",
  cases: givens.map(make),
  solve(content, figure) {
    const [second, third] = read(
      content,
      figure,
      /^두 자연수의 공약수를 큰 것부터 차례로 썼더니 두 번째 수가 \$([1-9]\d{0,2})\$이고 세 번째 수가 \$([1-9]\d{0,2})\$이다\. 두 자연수의 최대공약수와 공약수의 개수를 구하고 그 이유를 설명하시오\.$/,
    ).map(Number);
    // Every multiple with these two proper divisors is tested. If g were
    // greater than second² then its divisor g/second would beat second.
    const found: string[] = [];
    for (let g = 2 * second; g <= second * second; g += second) {
      if (g % third) continue;
      const values: number[] = [];
      for (let d = 1; d * d <= g; d++) {
        if (g % d) continue;
        values.push(d);
        if (d * d !== g) values.push(g / d);
      }
      values.sort((a, b) => b - a);
      if (values[1] === second && values[2] === third)
        found.push(`최대공약수 $${g}$, 공약수 $${values.length}$개`);
    }
    if (found.length !== 1)
      throw Error("두 기록으로 최대공약수가 정해지지 않습니다.");
    return found[0];
  },
});
