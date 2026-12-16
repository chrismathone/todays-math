import { gcd } from "@/lib/elementary/math";
import { eulReul } from "@/lib/middle/m2Josa";
import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "방정식과 그 해";

function fraction(numerator: number, denominator: number) {
  return tex`${numerator < 0 ? "-" : ""}\dfrac{${Math.abs(numerator)}}{${denominator}}`;
}

function parenthesize(value: number) {
  return value < 0 ? `(${value})` : String(value);
}

export const M1_EQUATION_SOLUTIONS_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "recover-constant-from-equal-magnitudes-and-false-equation",
    title: "절댓값은 같지만 거짓인 등식에서 상수 복원",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "절댓값이 같고 원래 등식은 거짓이라는 두 조건을 연결하여, 한 수를 대입한 양변의 값이 서로 반대임을 판단한다. 앞에서 배운 분수 대입과 부호를 이용해 상수를 정한다.",
    make(rng) {
      const denominator = pick(rng, [3, 4, 5, 6, 7]);
      const numerator = pick(
        rng,
        [4, 5, 6, 7, 8, 9, 10, 11].filter(
          (value) => gcd(value, denominator) === 1,
        ),
      );
      const offset = intBetween(rng, 4, 7);
      const magnitude = intBetween(rng, 2, 5);
      const rightValue = intBetween(rng, 0, 1) ? magnitude : -magnitude;
      const rightConstant = 2 * numerator + rightValue;
      const base = -numerator - denominator * offset;
      const answer = base + rightValue;
      const input = fraction(-numerator, denominator);
      return {
        parameters: { denominator, numerator, offset, rightConstant },
        stem: tex`$x$에 대한 등식 $${denominator}(x-${offset})-a=${2 * denominator}x+${rightConstant}$이 있다. $x=${input}$일 때 좌변의 값과 우변의 값은 절댓값이 서로 같지만 등식은 거짓이다. 상수 $a$의 값은?`,
        answer,
        distractors: [base - rightValue, -answer, base, rightValue],
        solution: tex`등식의 해는 대입했을 때 좌변과 우변의 값이 같은 수이다. 여기서는 두 값의 절댓값이 같지만 등식이 거짓이므로 두 값 자체는 서로 다르다. 절댓값이 같은 서로 다른 두 수는 원점에서 같은 거리만큼 반대쪽에 있으므로 좌변의 값은 우변의 값에 부호를 바꾼 수이다.

$x=${input}$일 때 우변의 값은 $${2 * denominator}\times\left(${input}\right)+${rightConstant}=-${2 * numerator}+${rightConstant}=${rightValue}$이다. 따라서 좌변의 값은 $${-rightValue}$이다.

좌변에서 $a$를 빼기 전의 값은 $${denominator}\times\left(${input}-${offset}\right)=-${numerator}-${denominator}\times${offset}=${base}$이다. 이 값에서 $a$를 빼면 $${-rightValue}$가 되어야 하므로 $a=${base}-${parenthesize(-rightValue)}=${answer}$이다. 이 값을 넣으면 좌변과 우변이 각각 $${-rightValue}$와 $${rightValue}$가 되어 절댓값이 같고 등식은 거짓이다.`,
      };
    },
    solve(stem) {
      const [scale, offset, coefficient, constant, magnitude, denominator] =
        readNumbers(
          stem,
          /등식 \$(\d+)\(x-(\d+)\)-a=(\d+)x\+(\d+)\$.*\$x=-\\dfrac\{(\d+)\}\{(\d+)\}\$/,
        );
      if (scale !== denominator || coefficient % denominator !== 0) return NaN;
      const fixed = -magnitude - scale * offset;
      const right = constant - (coefficient / denominator) * magnitude;
      return right === 0 ? NaN : fixed + right;
    },
  }),
  nativeNumericChoice({
    key: "exactly-one-of-two-multiplied-equations",
    title: "같은 등식에서 만든 두 식 중 하나만 참이 되는 수",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "대입했을 때 양변에 곱하는 값이 0이면 처음 등식의 참거짓과 관계없이 참이 됨을 이용한다. 두 등식을 각각 참이 되게 하는 수를 나누어 보고, 공통으로 참이 되는 수를 빼야 한다.",
    make(rng) {
      const denominator = pick(rng, [4, 5, 6, 7, 8, 9]);
      const first = intBetween(rng, 2, 6);
      const second = 2 * first + intBetween(rng, 1, 5);
      const same = Boolean(intBetween(rng, 0, 1));
      const original = same ? first : first + intBetween(rng, 1, 4);
      const constant = intBetween(rng, 4, 12);
      const rhs = constant - original;
      const answer = same ? second : second - first;
      const f = (numerator: number) => fraction(numerator, denominator);
      return {
        parameters: { denominator, first, second, original, constant },
        stem: tex`등식 $${denominator}x+${constant}=${rhs}$의 양변에 $${denominator}x+${first}$${eulReul(first)} 곱해 등식 가를 만들고, 처음 등식의 양변에 $${denominator}x-${second}$${eulReul(second)} 곱해 등식 나를 만든다. 가와 나 중 정확히 한 등식만 참이 되게 하는 모든 수를 각각 분모가 $${denominator}$인 분수로 나타낼 때, 그 분자들의 합은?`,
        answer,
        distractors: same
          ? [second - first, -first, -second, first + second]
          : [second - first - original, -original, second, first + second],
        solution: tex`어떤 수를 대입해 처음 등식의 양변 값이 같으면, 두 값에 같은 수를 곱한 결과도 같다. 처음의 두 값이 다르면 그 차는 $0$이 아니다. 이 차에 $0$이 아닌 수를 곱해도 $0$이 되지 않으므로, 처음 등식이 거짓인 값을 대입해 곱한 등식이 참이 되려면 곱하는 수가 $0$이어야 한다.

처음 등식에서 $${denominator}x=${parenthesize(rhs)}-${constant}=-${original}$이므로 $x=${f(-original)}$일 때 가와 나는 모두 참이다. 가에서 곱하는 수는 $${denominator}x+${first}$이므로 $${denominator}x=-${first}$, 즉 $x=${f(-first)}$일 때도 가가 참이다. 나에서 곱하는 수는 $${denominator}x-${second}$이므로 $${denominator}x=${second}$, 즉 $x=${f(second)}$일 때도 나가 참이다.

${same ? tex`$${f(-first)}$는 처음 등식의 해와 같으므로 가와 나가 모두 참인 값이다. $${f(second)}$에서는 처음 등식이 거짓이고 나에서 곱하는 수만 $0$이므로 나만 참이다. 따라서 구하는 분자의 합은 $${second}$이다.` : tex`세 수가 서로 다르므로 $${f(-first)}$에서는 가만, $${f(second)}$에서는 나만 참이다. 처음 등식의 해 $${f(-original)}$는 가와 나를 모두 참으로 만들므로 제외한다. 따라서 분자들의 합은 $-${first}+${second}=${answer}$이다.`}`,
      };
    },
    solve(stem) {
      const [scale, constant, right, scaleA, first, scaleB, second, unit] =
        readNumbers(
          stem,
          /등식 \$(\d+)x\+(\d+)=(-?\d+)\$의 양변에 \$(\d+)x\+(\d+)\$.*양변에 \$(\d+)x-(\d+)\$.*분모가 \$(\d+)\$/,
        );
      if (scale !== scaleA || scale !== scaleB || scale !== unit) return NaN;
      const candidates = new Set([right - constant, -first, second]);
      let sum = 0;
      for (const numerator of candidates) {
        const leftValue = numerator + constant;
        const a =
          leftValue * (numerator + first) === right * (numerator + first);
        const b =
          leftValue * (numerator - second) === right * (numerator - second);
        if (a !== b) sum += numerator;
      }
      return sum;
    },
  }),
];
