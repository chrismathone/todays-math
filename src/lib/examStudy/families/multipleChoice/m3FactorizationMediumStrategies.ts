import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { reasoningJosa } from "../reasoning/reasoningJosa";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "인수분해";
const integers = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, i) => first + i);

const scaleCases = [2, 3].flatMap((ratio) =>
  integers(3, 14).flatMap((scale) => {
    const leading = ratio * scale ** 2;
    const otherAllocations = integers(1, Math.floor(Math.sqrt(leading))).filter(
      (low) => leading % low === 0 && low ** 2 < leading && low !== scale,
    );
    return integers(2, 7).flatMap((u) =>
      integers(ratio * u + 1, ratio * u + 16).flatMap((v) => {
        if (
          v + 1 === ratio * (u + 1) ||
          !otherAllocations.some((low) => low * v > (leading / low) * u)
        ) {
          return [];
        }
        return [{ ratio, scale, u, v, leading }];
      }),
    );
  }),
);

export const M3_FACTORIZATION_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "factorization-square-with-balanced-terms",
    title: "이차식의 제곱에서 가려진 두 계수 복원",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "제곱의 삼차항으로 괄호 속 일차항을 고정하고, 상수항과 교차항의 부호로 나머지 두 계수를 결정한다.",
    make(rng) {
      const a = intBetween(rng, 2, 18);
      const magnitude = intBetween(rng, 2, 21);
      const negative = pick(rng, [true, false]);
      const constant = negative ? -magnitude : magnitude;
      const sign = negative ? "음수" : "양수";
      const squared = constant ** 2;
      const b = 2 * constant;
      const c = 2 * a * constant;
      const answer = b + c;

      return {
        parameters: { a, squared, negative },
        stem: tex`다항식 $P=(x^2+${a}x)^2+bx^2+cx+${squared}$에서 $b$, $c$는 상수이다. $P$를 $x^2$의 계수가 $1$인 이차식의 제곱으로 인수분해할 수 있고, $P$의 일차항의 계수 $c$는 ${sign}이다. $b+c$의 값을 구하시오.`,
        answer,
        distractors: [-answer, b, c, answer / 2],
        solution: tex`$P=(x^2+mx+n)^2$으로 놓자. 이 제곱에서 $x^3$항은 $x^2$과 $mx$를 두 번 곱해 얻는 $2mx^3$이다. 주어진 식에서 $x^3$항은 $(x^2+${a}x)^2$에서만 나오며 그 계수는 $${2 * a}$이다. 따라서 $2m=${2 * a}$에서 $m=${a}$이다.

이제 $P=(x^2+${a}x+n)^2$로 쓸 수 있다. 이 식에서 $(x^2+${a}x)^2$을 빼면 $2n(x^2+${a}x)+n^2=2nx^2+${2 * a}nx+n^2$이다. 계수를 비교하면 $b=2n$, $c=${2 * a}n$, $n^2=${squared}$이다.

$n^2=${squared}$이므로 $n$은 $${magnitude}$ 또는 $-${magnitude}$이다. $${2 * a}>0$이므로 $c=${2 * a}n$이 ${sign}가 되려면 $n=${constant}$이어야 한다. 따라서 $b=2\times(${constant})=${b}$, $c=${2 * a}\times(${constant})=${c}$이고, $b+c=${b}+(${c})=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [a, squared] = readNumbers(
        stem,
        /P=\(x\^2\+(\d+)x\)\^2\+bx\^2\+cx\+(\d+)/,
      );
      const sign = stem.includes("계수 $c$는 음수") ? -1 : 1;
      const n = Math.sqrt(squared) * sign;
      // At x=1, b+c is the remaining value after removing the
      // original square block and the constant term.
      return (1 + a + n) ** 2 - (1 + a) ** 2 - squared;
    },
  }),
  nativeNumericChoice({
    key: "factorization-distribute-common-content-between-factors",
    title: "최대공약수 조건으로 두 일차식에 나뉜 수 인수 복원",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "공통인 수를 묶고 두 일차인수를 찾은 뒤, 최대공약수의 비로 수 인수를 배분하고 상수항의 대소로 짝을 결정한다.",
    make(rng) {
      const { ratio, scale, u, v, leading } = pick(rng, scaleCases);
      const larger = ratio * scale;
      const answer = larger * (1 + u);
      const linear = leading * (u + v);
      const constant = leading * u * v;

      return {
        parameters: { ratio, scale, u, v },
        stem: reasoningJosa(
          tex`다항식 $${leading}x^2+${linear}x+${constant}$를 $x$의 계수와 상수항이 모두 양의 정수인 두 일차식의 곱으로 인수분해했다. 각 일차식에서 $x$의 계수와 상수항의 최대공약수를 구했더니 큰 값이 작은 값의 $${ratio}$배였다. 또 $x$의 계수가 큰 일차식의 상수항은 다른 일차식의 상수항보다 작았다. $x$의 계수가 큰 일차식에서 $x$의 계수와 상수항의 합을 구하시오.`,
        ),
        answer,
        distractors: [larger * (1 + v), scale * (1 + v), 1 + u, larger * u],
        solution:
          reasoningJosa(tex`세 항에서 $${leading}$를 묶으면 $${leading}(x^2+${u + v}x+${u * v})$이다. $${u}+${v}=${u + v}$, $${u}\times ${v}=${u * v}$이므로 $${leading}(x+${u})(x+${v})$로 인수분해된다.

두 일차식의 곱에 $x=-${u}$를 대입하면 값이 $0$이다. 따라서 둘 중 한 일차식의 값이 $0$이고, 그 식은 어떤 양의 정수 $a$에 대해 $ax+${u}a=a(x+${u})$ 꼴이다. $x=-${v}$를 대입하면 다른 일차식의 값이 $0$이어야 한다. 한 일차식의 값이 서로 다른 두 입력에서 모두 $0$일 수 없기 때문이다. 따라서 다른 식의 꼴은 $b(x+${v})$이다.

첫째 식의 두 계수 $a$, $${u}a$의 최대공약수는 $a$이고, 둘째 식의 두 계수 $b$, $${v}b$의 최대공약수는 $b$이다. 작은 쪽을 $s$라 하면 큰 쪽은 $${ratio}s$이고, 두 일차식의 $x$의 계수의 곱이 원래 식의 $x^2$의 계수 $${leading}$이므로 $${ratio}s^2=${leading}$이다. 따라서 $s^2=${scale ** 2}$이고 $s$는 양수이므로 $s=${scale}$이다. 두 일차식의 $x$의 계수는 $${scale}$과 $${larger}$이다.

$${larger}$를 $x+${v}$에 곱하면 그 상수항 $${larger * v}$가 나머지 상수항 $${scale * u}$보다 크므로 조건에 맞지 않는다. 따라서 $x$의 계수가 큰 식은 $${larger}(x+${u})=${larger}x+${larger * u}$이다. 실제로 상수항 $${larger * u}$가 다른 식의 상수항 $${scale * v}$보다 작다. 따라서 두 계수의 합은 $${larger}+${larger * u}=${answer}$이다.`),
      };
    },
    solve(stem) {
      const [leading, linear, constant, ratio] = readNumbers(
        stem,
        /다항식 \$(\d+)x\^2\+(\d+)x\+(\d+)\$.*큰 값이 작은 값의 \$(\d+)\$배/,
      );
      // Enumerate positive coefficient quadruples directly and compare the
      // original polynomial's three coefficients and both extra conditions.
      const hits = [];
      for (let low = 1; low ** 2 < leading; low++) {
        if (leading % low !== 0) continue;
        const high = leading / low;
        for (
          let smallConstant = 1;
          smallConstant ** 2 < constant;
          smallConstant++
        ) {
          if (constant % smallConstant !== 0) continue;
          const largeConstant = constant / smallConstant;
          const g1 = gcd(high, smallConstant);
          const g2 = gcd(low, largeConstant);
          if (
            low * smallConstant + high * largeConstant === linear &&
            Math.max(g1, g2) === ratio * Math.min(g1, g2)
          ) {
            hits.push(high + smallConstant);
          }
        }
      }
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
];
