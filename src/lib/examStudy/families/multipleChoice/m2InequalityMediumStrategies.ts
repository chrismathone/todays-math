import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "부등식";

export const M2_INEQUALITY_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "integer-shifts-that-fit-a-signed-band",
    title: "음수로 나눈 범위 전체를 옮길 수 있는 두 경계",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "음수 배로 원래 범위를 되찾고, 열린 끝과 닫힌 끝에서 목표 범위를 벗어나는지 따로 판단해 이동량의 범위를 정한다.",
    make(rng) {
      const low = -intBetween(rng, 3, 9);
      const high = intBetween(rng, 2, 8);
      const divisor = intBetween(rng, 2, 5);
      const xLow = -divisor * high;
      const xHigh = -divisor * low;
      const least = intBetween(rng, -8, 1);
      const firstExcluded = least + intBetween(rng, 3, 7);
      const targetLow = xLow + least;
      const targetHigh = xHigh + firstExcluded;
      const answer = least + firstExcluded - 1;
      return {
        parameters: { low, high, divisor, targetLow, targetHigh },
        stem: tex`$${low}\le\dfrac{x}{-${divisor}}<${high}$를 만족하는 모든 실수 $x$에 대하여 $${targetLow}<x+k<${targetHigh}$가 성립한다. 조건을 만족하는 정수 $k$ 중 가장 작은 값과 가장 큰 값의 합을 구하시오.`,
        answer,
        distractors: [
          answer + 1,
          answer + 2,
          answer - 1,
          answer + xHigh - xLow,
        ],
        solution: tex`$${low}\le\dfrac{x}{-${divisor}}<${high}$의 각 변을 $-${divisor}$배한다. 곱하는 수가 음수이므로 부등호의 방향이 반대로 바뀐다. 작은 수부터 쓰면 $${xLow}<x\le${xHigh}$이므로 $(${xLow})+k<x+k\le${xHigh}+k$이다.

왼쪽에서는 $(${xLow})+k=${targetLow}$이더라도 실제 $x+k$는 이 값보다 크다. 따라서 $(${xLow})+k\ge${targetLow}$, 즉 $k\ge${least}$이면 모든 $x$에서 왼쪽 부등식이 성립한다. 반대로 정수 $k$가 $${least}$보다 작으면 $k\le${least - 1}$이다. 이때 허용되는 $x=${xLow}+\dfrac12$를 넣으면 $x+k\le${xLow}+\dfrac12+(${least - 1})=${targetLow}-\dfrac12$이므로 왼쪽 부등식이 성립하지 않는다.

오른쪽에서는 $x=${xHigh}$가 허용되므로 $${xHigh}+k<${targetHigh}$이어야 한다. 이 조건이 성립하면 나머지 모든 $x$에서도 $x+k\le${xHigh}+k<${targetHigh}$이다. 따라서 $k<${firstExcluded}$이고, 두 조건을 합치면 $${least}\le k<${firstExcluded}$이다. 정수 $k$ 중 가장 작은 값은 $${least}$, 가장 큰 값은 $${firstExcluded}-1=${firstExcluded - 1}$이므로 합은 $(${least})+(${firstExcluded - 1})=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [low, divisor, high, targetLow, targetHigh] = readNumbers(
        stem,
        /^\$(-?\d+)\\le\\dfrac\{x\}\{-(\d+)\}<(-?\d+)\$.*\$(-?\d+)<x\+k<(-?\d+)\$/,
      );
      // All truth changes in x are at integers. Half-steps cover those points and every open cell.
      const edge = 2 * divisor * Math.max(Math.abs(low), Math.abs(high));
      const doubled: number[] = [];
      for (let t = -edge; t <= edge; t++) {
        const reading = -t / (2 * divisor);
        if (low <= reading && reading < high) doubled.push(t);
      }
      const witness = doubled[0] / 2;
      const allowed: number[] = [];
      for (
        let k = Math.floor(targetLow - witness) + 1;
        k < targetHigh - witness;
        k++
      ) {
        if (
          doubled.every(
            (t) => 2 * targetLow < t + 2 * k && t + 2 * k < 2 * targetHigh,
          )
        )
          allowed.push(k);
      }
      return allowed.length ? allowed[0] + allowed[allowed.length - 1] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "recover-interval-from-universal-and-existential-reports",
    title: "모든 값과 한 값에 대한 판단으로 두 끝값 복원하기",
    grade: "중2",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "모든 값이 만족하는 검사와 반례가 있는 검사를 구별해 정수인 왼쪽 끝을 복원하고, 음수로 나눈 검사에서 포함된 오른쪽 끝을 찾는다.",
    make(rng) {
      const low = -intBetween(rng, 3, 9);
      const high = intBetween(rng, 3, 11);
      const positiveScale = intBetween(rng, 2, 5);
      const negativeScale = intBetween(rng, 2, 6);
      const first = positiveScale * low;
      const second = first + 1;
      const last = -negativeScale * high;
      const answer = low + high;
      return {
        parameters: { low, high, positiveScale, negativeScale },
        stem: tex`두 정수 $a,b$는 $a<b$를 만족한다. $a<x\le b$인 실수 $x$만 살핀다. $${positiveScale}x>${first}$는 모든 $x$에서 성립하지만, $${positiveScale}x\ge${second}$가 성립하지 않는 $x$가 있다. 또 $-${negativeScale}x<${last}$가 성립하는 $x$는 없고, $-${negativeScale}x\le${last}$가 성립하는 $x$는 있다. $a+b$의 값을 구하시오.`,
        answer,
        distractors: [answer - 1, answer + 1, high - low, low - high],
        solution: tex`주어진 두 검사에서 양수인 $${positiveScale}$로 나누어도 부등호의 방향은 그대로이다. $${positiveScale}x>${first}$는 $x>${low}$와 같다. $a<${low}$라면 $a,b$가 정수이고 $a<b$이므로 $x=a+\dfrac12$가 원래 범위에 속하면서 $x<${low}$이다. 모든 $x$에서 $x>${low}$이어야 하므로 $a\ge${low}$이다.

$${positiveScale}x\ge${second}$가 성립하지 않는 $x$에서는 $${positiveScale}x<${second}$이다. $${positiveScale}$로 나누면 $a<x<\dfrac{${second}}{${positiveScale}}=${low}+\dfrac1{${positiveScale}}$이다. $0<\dfrac1{${positiveScale}}<1$이고 $a$는 정수이므로 $a\le${low}$이다. 앞서 얻은 조건과 합치면 $a=${low}$이다.

$-${negativeScale}x<${last}$와 $-${negativeScale}x\le${last}$의 양변을 각각 음수인 $-${negativeScale}$로 나누면 부등호의 방향이 바뀌어 $x>${high}$와 $x\ge${high}$가 된다. $x>${high}$인 값이 없고 $x=b$는 범위에 들어 있으므로 $b\le${high}$이다. 한편 $x\ge${high}$인 값이 하나 이상 있고 모든 $x$는 $b$ 이하이므로 $b\ge${high}$이다. 따라서 $b=${high}$이고 $a+b=(${low})+${high}=${answer}$이다.

실제로 $x=${low}+\dfrac1{${positiveScale * 2}}$에서는 $${positiveScale}x=${first}+\dfrac12<${second}$이고, $x=${high}$에서는 $-${negativeScale}x=${last}$이다. 복원된 범위에서는 모든 $x$가 $${low}$보다 크고 $${high}$ 이하이다. 위의 두 예와 함께 네 조건이 모두 성립한다.`,
      };
    },
    solve(stem) {
      const [
        factor,
        first,
        repeatedFactor,
        second,
        divisor,
        last,
        repeatedDivisor,
        lastAgain,
      ] = readNumbers(
        stem,
        /\$(\d+)x>(-?\d+)\$.*\$(\d+)x\\ge(-?\d+)\$.*\$-(\d+)x<(-?\d+)\$.*\$-(\d+)x\\le(-?\d+)\$/,
      );
      const leftCut = first / factor;
      const rightCut = -last / divisor;
      if (
        factor !== repeatedFactor ||
        divisor !== repeatedDivisor ||
        last !== lastAgain ||
        second !== first + 1 ||
        !Number.isInteger(leftCut) ||
        !Number.isInteger(rightCut)
      )
        return NaN;
      const scale = 2 * factor;
      const answers: number[] = [];
      // Farther integer ends fail the same claim as the neighboring end on that side.
      for (let a = leftCut - 1; a <= leftCut + 1; a++) {
        for (let b = rightCut - 1; b <= rightCut + 1; b++) {
          if (a >= b) continue;
          let allFirst = true;
          let failsSecond = false;
          let anyThird = false;
          let anyFourth = false;
          for (let t = a * scale + 1; t <= b * scale; t++) {
            allFirst &&= factor * t > first * scale;
            failsSecond ||= factor * t < second * scale;
            anyThird ||= -divisor * t < last * scale;
            anyFourth ||= -divisor * t <= last * scale;
          }
          if (allFirst && failsSecond && !anyThird && anyFourth)
            answers.push(a + b);
        }
      }
      return answers.length === 1 ? answers[0]! : NaN;
    },
  }),
];
