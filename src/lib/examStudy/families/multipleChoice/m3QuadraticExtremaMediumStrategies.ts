import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "이차함수의 최댓값과 최솟값";

export const M3_QUADRATIC_EXTREMA_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "quadratic-extrema-fixed-spacing-absolute-gap",
    title: "간격이 고정된 두 입력의 함숫값 차 최대화",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 입력의 고정 간격으로 제곱의 차를 일차식으로 바꾸고, 부호가 다른 양 끝의 차 중 절댓값이 큰 것을 고른다.",
    make(rng) {
      const a = intBetween(rng, 1, 3);
      const h = intBetween(rng, 7, 12);
      const k = intBetween(rng, 2, 13);
      const d = intBetween(rng, 2, 4);
      const right = h + pick(rng, [-3, -2, -1, 1, 2, 3]);
      const limit = h + right;
      const far = Math.max(h, right);
      const leftGap = a * d * (2 * h - d);
      const rightGap = a * d * (2 * right - d);
      const answer = Math.max(leftGap, rightGap);
      const factor = a * d;
      const quadratic = a === 1 ? "" : a;

      return {
        parameters: { a, h, k, d, limit },
        stem: tex`이차함수 $f(x)=${quadratic}(x-${h})^2+${k}$가 있다. 두 실수 $u$, $v$가 $0\le u<v\le ${limit}$이고 입력 간격이 $v-u=${d}$일 때, 두 함숫값의 차의 절댓값 $|f(v)-f(u)|$의 최댓값을 구하시오.`,
        answer,
        distractors: [
          Math.min(leftGap, rightGap),
          a * far ** 2,
          factor * (far - d),
          factor * (2 * far + d),
        ],
        solution: tex`입력 간격이 $${d}$이므로 $v=u+${d}$이다. $v\le ${limit}$이므로 $0\le u\le ${limit - d}$이고 이 범위의 모든 $u$에 대해 $v=u+${d}$를 고를 수 있다.

두 함숫값을 빼면 상수항 $${k}$가 소거된다. 제곱의 차를 인수분해하면 $f(v)-f(u)=${quadratic}[(v-${h})-(u-${h})][(v-${h})+(u-${h})]$이다. 여기에 $v=u+${d}$를 대입하면 $f(v)-f(u)=${factor}(2u-${2 * h - d})$이다.

이 차는 $u$가 커질수록 커진다. $u=0$에서 $-${leftGap}$, $u=${limit - d}$에서 $${factor}(2\times ${limit - d}-${2 * h - d})=${rightGap}$이므로 차는 $-${leftGap}$ 이상 $${rightGap}$ 이하이다. 이 범위의 음수는 절댓값이 $${leftGap}$ 이하이고, 0 이상인 수는 절댓값이 $${rightGap}$ 이하이다. 두 끝값을 실제로 얻을 수 있으므로 두 수 $${leftGap}$, $${rightGap}$ 중 큰 $${answer}$가 구하는 최댓값이다.`,
      };
    },
    solve(stem) {
      const [coefficient, h, k, limit, spacing] = readNumbers(
        stem,
        /f\(x\)=(\d*)\(x-(\d+)\)\^2\+(\d+)\$.*0\\le u<v\\le (\d+)\$.*v-u=(\d+)/,
      );
      const a = coefficient || 1;
      const f = (x: number) => a * (x - h) ** 2 + k;
      // The signed difference is linear, so its absolute maximum on the real
      // interval is attained at one of these feasible integer inputs.
      return Math.max(
        ...Array.from({ length: limit - spacing + 1 }, (_, u) =>
          Math.abs(f(u + spacing) - f(u)),
        ),
      );
    },
  }),
  nativeNumericChoice({
    key: "quadratic-extrema-divisible-outputs",
    title: "함숫값의 배수 조건으로 허용되는 극값 찾기",
    grade: "중3",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "두 배수 조건을 제곱의 나머지로 바꾸어 허용되는 축까지의 거리를 찾고, 가장 가까운 거리와 먼 거리에서 극값을 구한다.",
    make(rng) {
      const h = intBetween(rng, 4, 20);
      const d = 12 * intBetween(rng, 1, 5) + 2;
      const shorter = intBetween(rng, 1, d - 2);
      const k = 24 * intBetween(rng, 1, 2) + 8;
      const farOnRight = pick(rng, [true, false]);
      const left = h - (farOnRight ? shorter : d);
      const right = h + (farOnRight ? d : shorter);
      const nearest = 4;
      const farthest = d - 6;
      const min = k + nearest ** 2;
      const max = k + farthest ** 2;
      const maxWithRealInputs = Math.floor((k + d ** 2) / 24) * 24;

      return {
        parameters: { h, k, left, right },
        stem: tex`이차함수 $f(x)=(x-${h})^2+${k}$에서 $x$는 $${left}\le x\le ${right}$인 정수이다. $f(x)$가 $8$의 배수이면서 $3$의 배수인 경우만 고른다. 이렇게 고른 함숫값의 최댓값과 최솟값의 차를 구하시오.`,
        answer: max - min,
        distractors: [max, d ** 2 - 1, (d - 2) ** 2, maxWithRealInputs - min],
        solution: tex`꼭짓점의 입력 $${h}$까지의 거리를 $r=|x-${h}|$라 하자. 양 끝에서 꼭짓점까지의 거리는 각각 $${h - left}$, $${right - h}$이다. 꼭짓점과 더 먼 끝 사이에서 $x$를 한 칸씩 움직이면 $r$은 $0$부터 $${d}$까지의 모든 정수가 될 수 있다. 함숫값은 $r^2+${k}$이므로 허용되는 $r$이 작을수록 함숫값도 작다.

$${k}$는 $8$의 배수이므로 $f(x)$가 $8$의 배수가 되려면 $r^2$이 $8$의 배수여야 한다. 홀수의 제곱은 홀수이므로 $r$은 짝수이고, $r=2n$이면 $r^2=4n^2$이다. 이것이 $8$의 배수인 것은 $n^2$이 짝수일 때, 곧 $n$이 짝수일 때뿐이다. 따라서 $r$은 $4$의 배수여야 한다.

$${k}$를 $3$으로 나누면 나머지가 $2$이므로 $r^2$을 $3$으로 나눈 나머지는 $1$이어야 한다. $r$이 $3$의 배수이면 그 제곱의 나머지는 $0$이다. 그 밖의 정수는 $3$의 배수보다 $1$ 크거나 작으며, $(3m\pm1)^2=9m^2\pm6m+1$이므로 그 제곱의 나머지는 $1$이다. 따라서 $r$은 $4$의 배수이면서 $3$의 배수가 아니어야 한다.

가장 작은 허용 거리는 $4$이다. $${d}$ 이하인 $4$의 배수 중 가장 큰 수는 $${d - 2}$인데, 이 수는 $3$의 배수이다. 바로 아래의 $4$의 배수 $${farthest}$는 $3$의 배수가 아니므로 가장 큰 허용 거리이다. 최솟값은 $4^2+${k}=${min}$이고 최댓값은 $${farthest}^2+${k}=${max}$이다. 두 값의 차는 $${max}-${min}=${max - min}$이다.`,
      };
    },
    solve(stem) {
      const [h, k, left, right, firstDivisor, secondDivisor] = readNumbers(
        stem,
        /f\(x\)=\(x-(\d+)\)\^2\+(\d+).*\$(-?\d+)\\le x\\le (-?\d+)\$.*\$(\d+)\$의 배수이면서 \$(\d+)\$의 배수/,
      );
      const valid = Array.from({ length: right - left + 1 }, (_, i) => {
        const x = left + i;
        return x ** 2 - 2 * h * x + h ** 2 + k;
      }).filter((y) => y % firstDivisor === 0 && y % secondDivisor === 0);
      return valid.length ? Math.max(...valid) - Math.min(...valid) : NaN;
    },
  }),
];
