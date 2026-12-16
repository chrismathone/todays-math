import { gcd, lcm } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "공배수와 최소공배수";
const basePairs = [
  [2, 3],
  [2, 5],
  [3, 4],
  [3, 5],
  [3, 7],
  [4, 5],
] as const;
const sumCases = [3, 5, 7, 11].flatMap((oddPrime) =>
  [1, 2, 3].flatMap((twos) =>
    [1, 2].flatMap((odds) => {
      const sum = 2 ** twos * oddPrime ** odds;
      const smallerLimit = sum / 2 - 1;
      if (sum > 100 || smallerLimit < 2 * oddPrime) return [];
      return [{ oddPrime, twos, odds, sum, smallerLimit }];
    }),
  ),
);
const reconstructionCases = [2, 3, 5, 7].flatMap((p) =>
  [2, 3, 5]
    .filter((q) => q !== p)
    .flatMap((q) =>
      [2, 3, 5, 7, 11]
        .filter((r) => r !== p && r !== q)
        .flatMap((r) =>
          [1, 2, 3].flatMap((u) =>
            [2, 3, 4]
              .filter((v) => p ** u * q ** v * r <= 20_000)
              .map((v) => ({ p, q, r, u, v })),
          ),
        ),
    ),
);
const primePower = (prime: number, exponent: number) =>
  exponent === 1 ? String(prime) : `${prime}^{${exponent}}`;

export const M1_COMMON_MULTIPLE_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "common-multiple-pairs-with-fixed-sum-and-gcd",
    title: "합과 최대공약수가 정해진 두 공배수의 짝 세기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "공배수를 최소공배수의 배수로 나타낸 뒤 최대공약수 조건을 배수의 번호가 서로소라는 조건으로 바꾸어 짝을 센다.",
    make(rng) {
      const [left, right] = pick(rng, basePairs);
      const scale = intBetween(rng, 2, 12);
      const a = scale * left;
      const b = scale * right;
      const multiple = lcm(a, b);
      const { oddPrime, twos, odds, sum, smallerLimit } = pick(rng, sumCases);
      const total = multiple * sum;
      const evens = Math.floor(smallerLimit / 2);
      const oddPrimeMultiples = Math.floor(smallerLimit / oddPrime);
      const common = Math.floor(smallerLimit / (2 * oddPrime));
      const answer = smallerLimit - evens - oddPrimeMultiples + common;
      return {
        parameters: { a, b, total },
        stem: tex`두 자연수 $${a}$, $${b}$의 양의 공배수 중에서 서로 다른 두 수를 고른다. 고른 두 수의 합은 $${total}$이고, 고른 두 수의 최대공약수는 $${2 * multiple}$보다 작다. 고르는 순서만 다른 경우를 같은 방법으로 셀 때, 가능한 방법은 모두 몇 가지인가?`,
        answer,
        distractors: [
          smallerLimit,
          smallerLimit - evens,
          smallerLimit - oddPrimeMultiples,
          smallerLimit - evens - oddPrimeMultiples,
        ],
        solution: tex`두 수를 $${a}=${scale}\times${left}$, $${b}=${scale}\times${right}$로 나타내면 $${left}$와 $${right}$는 서로소이다. 두 몫의 최소공배수는 두 몫의 곱이다. 원래 두 수의 공배수는 두 몫의 공배수에 나누었던 수를 다시 곱한 것이므로, $${a}$와 $${b}$의 최소공배수는 $${scale}\times${left}\times${right}=${multiple}$이다. 두 공배수는 각각 $${multiple}u$, $${multiple}v$로 나타낼 수 있다. 두 수의 합은 $${multiple}(u+v)=${total}$이므로 $u+v=${total}\div${multiple}=${sum}$이다. 고른 두 수가 모두 $${multiple}$의 배수이므로 두 수의 최대공약수도 $${multiple}$의 배수이다. 이 최대공약수가 $${2 * multiple}$보다 작으므로 $${multiple}$이다. 따라서 공통인 수 $${multiple}$을 나눈 $u$와 $v$는 서로소이다.

$u$와 $v$의 공약수는 $u$와 $u+v$의 공약수와 같다. 두 수를 모두 나누는 수는 그 합도 나누고, 합과 한 수를 나누는 수는 그 차인 다른 수도 나누기 때문이다. 따라서 $u$와 $${sum}$이 서로소여야 한다. $${sum}=${primePower(2, twos)}\times${primePower(oddPrime, odds)}$이므로 $u$는 $2$의 배수도, $${oddPrime}$의 배수도 아니어야 한다.

작은 쪽의 번호를 $u$로 정하면 $u<v$이므로 $u$는 $1$부터 $${smallerLimit}$까지이다. 이 중 $2$의 배수는 $${evens}$개, $${oddPrime}$의 배수는 $${oddPrimeMultiples}$개이다. 두 목록에 모두 들어 있는 $${2 * oddPrime}$의 배수 $${common}$개는 두 번 빼게 되므로 한 번 다시 더한다. 따라서 가능한 방법은 $${smallerLimit}-${evens}-${oddPrimeMultiples}+${common}=${answer}$가지이다.`,
      };
    },
    solve(stem) {
      const [a, b, sum, gcdLimit] = readNumbers(
        stem,
        /두 자연수 \$(\d+)\$, \$(\d+)\$의 양의 공배수.*고른 두 수의 합은 \$(\d+)\$.*최대공약수는 \$(\d+)\$보다 작다/,
      );
      const multiple = lcm(a, b);
      let count = 0;
      for (let x = multiple; x < sum - x; x += multiple) {
        const y = sum - x;
        if (y % a === 0 && y % b === 0 && gcd(x, y) < gcdLimit) count++;
      }
      return count;
    },
  }),
  nativeNumericChoice({
    key: "common-multiple-restore-from-two-prime-multiplications",
    title: "두 번 곱해 본 최소공배수의 변화로 원래 수 복원",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "같은 수에 서로 다른 소수의 거듭제곱을 곱했을 때 바뀐 최소공배수의 지수를 비교해 가려진 소인수의 지수를 각각 복원한다.",
    make(rng) {
      const { p, q, r, u, v } = pick(rng, reconstructionCases);
      const base = tex`${p}^{${u}}\times${q}^{${v}}`;
      const original = tex`${base}\times${r}`;
      const first = tex`${p}^{${u + 1}}\times${q}^{${v}}\times${r}`;
      const second = tex`${p}^{${u}}\times${q}^{${v + 1}}\times${r}`;
      const answer = p ** u * q ** (v - 1) * r;
      return {
        parameters: { p, q, r, u, v },
        stem: tex`자연수 $${base}$와 $x$의 최소공배수는 $${original}$이다. $x$ 대신 $${p}x$를 쓰면 두 수의 최소공배수는 처음의 $${p}$배가 된다. 처음의 $x$ 대신 $${q}^{2}x$를 쓰면 두 수의 최소공배수는 처음의 $${q}$배가 된다. 처음의 자연수 $x$를 구하시오.`,
        answer,
        distractors: [answer / p, answer / q, answer * q, answer / r],
        solution: tex`처음 최소공배수 $${original}$은 $x$의 배수이다. 따라서 $x$에는 $${p}$, $${q}$, $${r}$ 이외의 소인수가 들어갈 수 없다. 주어진 수의 소인수는 $${p}$와 $${q}$뿐이다. 따라서 처음 최소공배수에 들어 있는 소인수 $${r}$의 지수는 $x$에서도 $1$이어야 한다.

$x$ 대신 $${p}x$를 쓰면 최소공배수가 $${first}$이 된다. 주어진 수에서 $${p}$의 지수는 $${u}$이므로, 이때 더 큰 지수 $${u + 1}$은 $${p}x$에서 나와야 한다. $${p}$를 한 번 곱해서 얻은 지수이므로 처음 $x$에서 $${p}$의 지수는 $${u + 1}-1=${u}$이다.

처음의 $x$ 대신 $${q}^{2}x$를 쓰면 최소공배수가 $${second}$이 된다. 주어진 수보다 큰 지수 $${v + 1}$은 $${q}^{2}x$에서 나와야 한다. $${q}$를 두 번 곱해서 얻은 지수이므로 처음 $x$에서 $${q}$의 지수는 $${v + 1}-2=${v - 1}$이다. 따라서 처음 수는 $x=${primePower(p, u)}\times${primePower(q, v - 1)}\times${r}=${answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [
        p,
        u,
        q,
        v,
        firstPrime,
        firstExponent,
        secondPrime,
        secondExponent,
        r,
        firstMultiplier,
        firstScale,
        secondMultiplier,
        exponent,
        secondScale,
      ] = readNumbers(
        stem,
        /자연수 \$(\d+)\^\{(\d+)\}\\times(\d+)\^\{(\d+)\}\$와 \$x\$의 최소공배수는 \$(\d+)\^\{(\d+)\}\\times(\d+)\^\{(\d+)\}\\times(\d+)\$이다.*x\$ 대신 \$(\d+)x\$를 쓰면.*처음의 \$(\d+)\$배가 된다.*x\$ 대신 \$(\d+)\^\{(\d+)\}x\$를 쓰면.*처음의 \$(\d+)\$배가 된다/,
      );
      const base = p ** u * q ** v;
      const original =
        firstPrime ** firstExponent * secondPrime ** secondExponent * r;
      const hits = choices.filter(
        (x) =>
          lcm(base, x) === original &&
          lcm(base, firstMultiplier * x) === firstScale * original &&
          lcm(base, secondMultiplier ** exponent * x) ===
            secondScale * original,
      );
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
];
