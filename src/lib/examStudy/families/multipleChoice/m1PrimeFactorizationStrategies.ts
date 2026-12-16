import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "소인수분해";
type Exponents = readonly [number, number, number];
const factorization = ([a, b, c]: Exponents) =>
  `2^{${a}}\\times3^{${b}}\\times5^{${c}}`;
const valueOf = ([a, b, c]: Exponents) => 2 ** a * 3 ** b * 5 ** c;
const product = (a: Exponents, b: Exponents): Exponents => [
  a[0] + b[0],
  a[1] + b[1],
  a[2] + b[2],
];

const primePairs = [
  [2, 3],
  [2, 5],
  [2, 7],
  [3, 5],
] as const;
const counts = Array.from({ length: 4 }, (_, i) => i + 3).flatMap((a) =>
  Array.from({ length: 4 }, (_, i) => i + 3)
    .filter((b) => a !== b && 2 * a > b && 2 * b > a)
    .map((b) => [a, b] as const),
);

function divideToStop(value: bigint, divisor: bigint) {
  let count = 0;
  while (value % divisor === BigInt(0)) {
    count++;
    value /= divisor;
  }
  return { count, remainder: value };
}

export const M1_PRIME_FACTORIZATION_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "prime-factors-unlabeled-pair-products",
    title: "이름이 빠진 두 곱을 구별하고 카드에 적힌 수 복원",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "홀수인 인수를 이용해 소인수 2의 지수로 두 곱을 구별하고, 겹쳐 곱해진 소인수의 지수를 빼어 원래 수를 복원한다.",
    make(rng) {
      const x: Exponents = [
        intBetween(rng, 1, 4),
        intBetween(rng, 1, 3),
        intBetween(rng, 0, 1),
      ];
      const z: Exponents = [0, intBetween(rng, 1, 3), intBetween(rng, 1, 2)];
      const y: Exponents = [
        intBetween(rng, 1, 3),
        intBetween(rng, 0, 3),
        x[2] + z[2] + intBetween(rng, 1, 2),
      ];
      const xz = product(x, z);
      const xy = product(x, y);
      const yz = product(y, z);
      const reverseOrder = intBetween(rng, 0, 1) === 1;
      const first = reverseOrder ? yz : xy;
      const second = reverseOrder ? xy : yz;
      const doubleX = product(x, x);
      const xFactors =
        x[2] === 0 ? `2^{${x[0]}}\\times3^{${x[1]}}` : factorization(x);
      const answer = valueOf(x);
      return {
        parameters: { xz, first, second },
        stem: `세 카드에 자연수 $x,y,z$가 각각 적혀 있다. 두 카드씩 골라 곱해 보니 $xz=${factorization(xz)}$이었다. 나머지 두 곱 $xy$와 $yz$는 $${factorization(first)}$, $${factorization(second)}$이다. 이 두 값이 어느 곱에 해당하는지는 따로 적지 않았다. $z$가 홀수일 때, $x$의 값은?`,
        answer,
        distractors: [valueOf(y), valueOf(z), 2 * answer, valueOf(xz)],
        solution: `$z$는 홀수이므로 $z$에는 소인수 $2$가 없다. 따라서 $xz$에 있는 소인수 $2$는 모두 $x$에서 왔고, $x$에서 $2$의 지수는 $${xz[0]}$이다. $yz$에서 $2$의 지수는 $y$에서 온 지수와 같고, $xy$에서 $2$의 지수는 그보다 $${x[0]}$만큼 더 크다. 나머지 두 곱의 소인수 $2$의 지수를 순서대로 쓰면 $${first[0]},${second[0]}$이다. 따라서 $xy=${factorization(xy)}$이고 $yz=${factorization(yz)}$이다.\n\n$xy$와 $xz$를 곱하면 $x$는 두 번, $y$와 $z$는 한 번씩 곱해져 $x^2\\times yz$가 된다. 따라서 두 곱을 곱한 뒤 $yz$로 나누어 $x^2$의 소인수 지수를 구할 수 있다. $2$의 지수는 $${xy[0]}+${xz[0]}-${yz[0]}=${doubleX[0]}$, $3$의 지수는 $${xy[1]}+${xz[1]}-${yz[1]}=${doubleX[1]}$, $5$의 지수는 $${xy[2]}+${xz[2]}-${yz[2]}=${doubleX[2]}$이다.\n\n$x^2$는 $x$를 두 번 곱한 것이므로 이 지수들을 각각 $2$로 나누면 $x$에서의 지수를 얻는다. ${x[2] === 0 ? "$5$의 지수는 $0$이므로 $x$에는 소인수 $5$가 없다. " : ""}따라서 $x=${xFactors}=${answer}$이다.`,
      };
    },
    solve(stem) {
      const exponents = [
        ...stem.matchAll(/2\^\{(\d+)\}\\times3\^\{(\d+)\}\\times5\^\{(\d+)\}/g),
      ];
      if (exponents.length !== 3 || !stem.includes("$z$가 홀수")) return NaN;
      const [xz, first, second] = exponents.map((match) =>
        valueOf([Number(match[1]), Number(match[2]), Number(match[3])]),
      );
      const possible = new Set<number>();
      for (let d = 1; d * d <= xz; d++) {
        if (xz % d) continue;
        for (const x of [d, xz / d]) {
          const z = xz / x;
          if (z % 2 === 0) continue;
          for (const [xy, yz] of [
            [first, second],
            [second, first],
          ]) {
            if (xy % x === 0 && (xy / x) * z === yz) possible.add(x);
          }
        }
      }
      return possible.size === 1 ? [...possible][0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "prime-factors-two-division-stops",
    title: "반복 나눗셈이 멈춘 횟수와 마지막 수로 지수 복원",
    grade: "중1",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "다른 방법에서 성공한 횟수로 멈춘 원인이 된 소인수를 구별하고, 마지막 수의 배수 여부로 두 지수를 확정한다.",
    make(rng) {
      const [p, q] = pick(rng, primePairs);
      const [k, l] = pick(rng, counts);
      const pLeft = intBetween(rng, 0, 1);
      const qLeft = intBetween(rng, 0, 1);
      const a = 2 * k + pLeft;
      const b = 2 * l + qLeft;
      const aOther = 2 * k + 1 - pLeft;
      const bOther = 2 * l + 1 - qLeft;
      const firstDivisor = p * p * q;
      const secondDivisor = p * q * q;
      const divisorDescription = (count: number) =>
        count ? "배수이다" : "배수가 아니다";
      return {
        parameters: { p, q, k, l, pLeft, qLeft },
        stem: `자연수 $N=${p}^a\\times${q}^b$에서 $a,b$는 자연수이다. 가 방법의 나누는 수는 $${firstDivisor}$이고, 나 방법의 나누는 수는 $${secondDivisor}$이다. 두 방법 모두 처음의 $N$에서 시작하여 지정한 수로 나누어떨어질 때마다 몫을 그 수로 다시 나눈다. 나누어떨어지지 않으면 멈춘다. 가 방법에서는 $${k}$번, 나 방법에서는 $${l}$번 나누어떨어졌다. 가 방법의 마지막 수는 $${p}$의 ${divisorDescription(pLeft)}. 나 방법의 마지막 수는 $${q}$의 ${divisorDescription(qLeft)}. $a\\times b$의 값은?`,
        answer: a * b,
        distractors: [
          aOther * b,
          a * bOther,
          aOther * bOther,
          (2 * k + 2) * (2 * l + 2),
        ],
        solution: `$${firstDivisor}=${p}^2\\times${q}$이므로 가 방법은 한 번 나눌 때마다 $${p}$의 지수를 $2$, $${q}$의 지수를 $1$씩 줄인다. $${secondDivisor}=${p}\\times${q}^2$이므로 나 방법은 반대로 $${p}$의 지수를 $1$, $${q}$의 지수를 $2$씩 줄인다. 가 방법이 $${k}$번 성공했으므로 $a\\geq2\\times${k}=${2 * k}$이고, 나 방법이 $${l}$번 성공했으므로 $b\\geq2\\times${l}=${2 * l}$이다.\n\n가 방법으로 $${k}$번 나눈 뒤에도 $${q}$의 지수는 $b-${k}\\geq${2 * l}-${k}=${2 * l - k}$이다. 따라서 소인수 $${q}$가 적어도 하나 남는다. 그런데 더 나눌 수 없으므로 $${p}$의 지수가 $2$보다 작아야 한다. 즉 남은 지수 $a-${2 * k}$의 값은 $0$ 또는 $1$이다. 가 방법의 마지막 수는 $${p}$의 ${divisorDescription(pLeft)}. 따라서 남은 $${p}$의 지수는 $${pLeft}$이고 $a=${2 * k}+${pLeft}=${a}$이다.\n\n나 방법으로 $${l}$번 나눈 뒤에도 $${p}$의 지수는 $a-${l}\\geq${2 * k}-${l}=${2 * k - l}$이다. 따라서 소인수 $${p}$가 적어도 하나 남는다. 더 나눌 수 없으므로 $${q}$의 지수가 $2$보다 작다. 즉 남은 지수 $b-${2 * l}$의 값은 $0$ 또는 $1$이다. 나 방법의 마지막 수는 $${q}$의 ${divisorDescription(qLeft)}. 따라서 남은 $${q}$의 지수는 $${qLeft}$이고 $b=${2 * l}+${qLeft}=${b}$이다. 따라서 $a\\times b=${a}\\times${b}=${a * b}$이다.`,
      };
    },
    solve(stem) {
      const [p, q, first, second, k, l] = readNumbers(
        stem,
        /N=(\d+)\^a\\times(\d+)\^b.*가 방법의 나누는 수는 \$(\d+)\$이고, 나 방법의 나누는 수는 \$(\d+)\$이다\..*가 방법에서는 \$(\d+)\$번, 나 방법에서는 \$(\d+)\$번/,
      );
      const tail = stem.match(
        /가 방법의 마지막 수는 \$(\d+)\$의 (배수이다|배수가 아니다)\. 나 방법의 마지막 수는 \$(\d+)\$의 (배수이다|배수가 아니다)/,
      );
      if (!tail || Number(tail[1]) !== p || Number(tail[3]) !== q) return NaN;
      const pDivides = tail[2] === "배수이다";
      const qDivides = tail[4] === "배수이다";
      const results = [];
      for (let a = 1; a <= 2 * k + 2; a++) {
        for (let b = 1; b <= 2 * l + 2; b++) {
          const number = BigInt(p) ** BigInt(a) * BigInt(q) ** BigInt(b);
          const left = divideToStop(number, BigInt(first));
          if (
            left.count !== k ||
            (left.remainder % BigInt(p) === BigInt(0)) !== pDivides
          )
            continue;
          const right = divideToStop(number, BigInt(second));
          if (
            right.count === l &&
            (right.remainder % BigInt(q) === BigInt(0)) === qDivides
          )
            results.push(a * b);
        }
      }
      return results.length === 1 ? results[0] : NaN;
    },
  }),
];
