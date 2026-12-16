import { divisors } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { eulReul, eunNeun, iGa, waGwa } from "@/lib/middle/m2Josa";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "소수와 거듭제곱";

const scales = [3, 4, 5, 6, 7].flatMap((base) =>
  [3, 4].flatMap((outer) =>
    Array.from({ length: outer - 1 }, (_, index) => index + 1).flatMap(
      (inner) => {
        const middle = base ** inner;
        const right = base ** outer;
        const whole = right - 1;
        const leftGap = middle - 1;
        const rightGap = right - middle;
        const linear = (whole * inner) / outer;
        return new Set([leftGap, rightGap, middle, linear]).size === 4
          ? [
              {
                base,
                inner,
                outer,
                middle,
                right,
                whole,
                leftGap,
                rightGap,
              },
            ]
          : [];
      },
    ),
  ),
);

const primes = Array.from({ length: 96 }, (_, index) => index + 2).filter(
  (value) => divisors(value).length === 2,
);
const sieveCases = primes.slice(0, -1).flatMap((cutoff, index) =>
  primes.slice(1, index).map((skip) => ({
    cutoff,
    skip,
    next: primes[index + 1]!,
  })),
);

export const M1_PRIME_POWERS_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "power-distance-on-a-shared-scale",
    title: "공통인 거듭제곱을 단위로 삼아 두 점의 거리 구하기",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "세 거듭제곱에 공통으로 들어 있는 곱을 기준 길이로 삼아 점의 위치를 간단히 나타낸다. 위치를 그대로 비교하지 않고 차를 구해 두 거리의 비를 읽는다.",
    make(rng) {
      const { base, inner, outer, middle, right, whole, leftGap, rightGap } =
        pick(rng, scales);
      const scale = outer * intBetween(rng, 2, 9);
      const ticks = whole * scale;
      const answer = leftGap * scale;
      return {
        parameters: { base, inner, outer, ticks },
        stem: tex`수직선 위의 세 점 $A$, $B$, $C$가 나타내는 수가 각각 $${base}^n$, $${base}^{n+${inner}}$, $${base}^{n+${outer}}$이다. $n$은 자연수이다. $A$와 $C$ 사이를 같은 길이의 $${ticks}$칸으로 나눌 때, $A$와 $B$ 사이의 거리는 한 칸 길이의 몇 배인가?`,
        answer,
        distractors: [
          rightGap * scale,
          middle * scale,
          (ticks / outer) * inner,
          answer + 1,
        ],
        solution: tex`$${base}^{n+${inner}}$은 $${base}$${eulReul(base)} $n$번 곱한 수에 $${base}$${eulReul(base)} $${inner}$번 더 곱한 수이다. 같은 방법으로 $${base}^{n+${outer}}$은 $${base}^n$에 $${base}^{${outer}}$을 곱한 수이다. 따라서 $${base}^n$을 단위로 삼으면 세 점이 나타내는 수는 각각 $1$, $${base}^{${inner}}=${middle}$, $${base}^{${outer}}=${right}$이다.

이 단위로 잰 $A$와 $C$ 사이의 거리는 $${right}-1=${whole}$이고, $A$와 $B$ 사이의 거리는 $${middle}-1=${leftGap}$이다. $A$와 $C$ 사이의 $${whole}$단위가 $${ticks}$칸이므로 한 단위는 $${ticks}\div${whole}=${scale}$칸이다. 따라서 $A$와 $B$ 사이의 거리는 한 칸 길이의 $${leftGap}\times${scale}=${answer}$배이다.`,
      };
    },
    solve(stem) {
      const [base, middleBase, inner, endBase, outer, ticks] = readNumbers(
        stem,
        /각각 \$(\d+)\^n\$, \$(\d+)\^\{n\+(\d+)\}\$, \$(\d+)\^\{n\+(\d+)\}\$이다\..*같은 길이의 \$(\d+)\$칸/,
      );
      if (base < 2 || middleBase !== base || endBase !== base || inner >= outer)
        return NaN;
      // At n = 1, use literal positions and their distances in tick units.
      const totalGap = base ** (outer + 1) - base;
      return ((base ** (inner + 1) - base) * ticks) / totalGap;
    },
  }),
  nativeNumericChoice({
    key: "second-composite-after-skipping-one-sieve-prime",
    title: "소수 하나를 건너뛴 체에서 두 번째 합성수 찾기",
    grade: "중1",
    section,
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "지워지지 않은 합성수의 약수에는 건너뛴 소수나 아직 지우지 않은 더 큰 소수만 쓰인다. 작은 소수를 세 번 쓰는 경우와 다른 소수와 짝짓는 경우를 비교한다.",
    make(rng) {
      const { cutoff, skip, next } = pick(rng, sieveCases);
      const square = skip ** 2;
      const cube = skip ** 3;
      const mixed = skip * next;
      const answer = Math.min(cube, mixed);
      const intervening = Array.from(
        { length: next - cutoff - 1 },
        (_, index) => cutoff + index + 1,
      ).map((value) => {
        const factor = divisors(value)[1];
        return tex`$${value}=${factor}\times${value / factor}$`;
      });
      const trialPrimes = primes.filter((p) => p * p <= next);
      const aboveTrial = Math.floor(Math.sqrt(next)) + 1;
      return {
        parameters: { cutoff, skip },
        stem: tex`$2$ 이상의 자연수에서 $${cutoff}$ 이하인 각 소수의 배수를 그 소수 자신만 남기고 모두 지운다. 단, 소수 $${skip}$의 배수를 지우는 작업은 건너뛴다. 지우고 남은 합성수 중 두 번째로 작은 수는?`,
        answer,
        distractors: [square, Math.max(cube, mixed), skip * cutoff, next ** 2],
        solution: tex`남은 합성수는 지우는 데 사용한 소수로 나누어떨어지면 안 된다. 합성수는 소수 자신만 남기는 예외에 해당하지 않기 때문이다. 따라서 남은 합성수의 약수가 될 수 있는 소수는 $${skip}$${waGwa(skip)} $${cutoff}$보다 큰 소수뿐이다. $${cutoff}$${waGwa(cutoff)} $${next}$ 사이의 자연수는 ${intervening.join(", ")}처럼 모두 합성수이다. $${aboveTrial}^2>${next}$이므로 $${next}$${iGa(next)} 합성수라면 두 인수 중 하나는 $${aboveTrial}$보다 작아야 하며, 그 인수는 $${trialPrimes.join(", ")}$ 중 하나로 나누어떨어져야 한다. $${next}$${eunNeun(next)} 이 소수들로 나누어떨어지지 않으므로 $${cutoff}$보다 큰 첫 소수이다.

남은 합성수를 $1$보다 큰 두 인수의 곱으로 보자. 두 인수는 각각 $${skip}$ 이상이다. 더 작은 인수가 있다면 그 인수의 소수 약수로 나누는 과정에서 원래 수도 지워졌을 것이다. 따라서 남은 가장 작은 합성수는 $${skip}$${eulReul(skip)} 두 번 곱한 $${skip}^2=${square}$이다.

그보다 큰 합성수에서는 두 인수 중 적어도 하나가 $${skip}$보다 크다. 그 인수가 소수라면 $${next}$ 이상이므로 곱은 최소 $${skip}\times${next}=${mixed}$이다. 그 인수가 합성수라면 그 자체도 지워지지 않은 합성수이므로 $${square}$ 이상이고, 곱은 최소 $${skip}\times${square}=${skip}^3=${cube}$이다. 두 후보 모두 지우는 데 사용한 소수로 나누어떨어지지 않는다. 따라서 $${square}$ 다음으로 남는 합성수는 두 후보 중 작은 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const [cutoff, skip] = readNumbers(
        stem,
        /자연수에서 \$(\d+)\$ 이하인 각 소수의 배수를.*소수 \$(\d+)\$의 배수를 지우는 작업은 건너뛴다/,
      );
      if (skip > cutoff || !primes.includes(skip)) return NaN;
      const erasedBy = primes.filter((p) => p <= cutoff && p !== skip);
      let count = 0;
      for (let n = 4; n <= skip ** 3; n++) {
        if (erasedBy.some((p) => n > p && n % p === 0)) continue;
        for (let d = 2; d * d <= n; d++) {
          if (n % d !== 0) continue;
          if (++count === 2) return n;
          break;
        }
      }
      return NaN;
    },
  }),
];
