import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const section = "해가 특수한 연립방정식";
const tex = String.raw;

type Row = readonly [x: number, y: number, right: number];

function commonSolutions(first: Row, second: Row) {
  const [a, b, c] = first;
  const [d, e, f] = second;
  const firstConstant = a === 0 && b === 0;
  const secondConstant = d === 0 && e === 0;
  if ((firstConstant && c !== 0) || (secondConstant && f !== 0)) return "none";
  if (firstConstant || secondConstant) return "many";
  if (a * e !== b * d) return "one";
  return a * f === c * d && b * f === c * e ? "many" : "none";
}

const sumProfiles = [
  { yFactor: 2, xFactor: 2, right: 3 },
  { yFactor: 2, xFactor: 3, right: 4 },
  { yFactor: 3, xFactor: 2, right: 5 },
  { yFactor: 3, xFactor: 3, right: 4 },
];
const windows = [
  { start: 0, after: 1 },
  { start: 0, after: 2 },
  { start: 1, after: 0 },
  { start: 1, after: 1 },
  { start: 1, after: 2 },
  { start: 2, after: 0 },
  { start: 2, after: 1 },
  { start: 2, after: 2 },
  { start: 3, after: 0 },
  { start: 3, after: 1 },
  { start: 3, after: 2 },
];

export const M2_ADVANCED_SPECIAL_SYSTEMS_MCQ = [
  nativeNumericChoice({
    key: "infer-two-exceptional-settings-from-the-unique-setting-sum",
    title: "한 쌍의 해를 갖는 설정값의 합으로 해가 없는 설정 복원",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "한 식 전체가 항등식이 되는 설정과 두 식을 빼 모순이 생기는 설정을 구별하고, 나머지 정수들의 합에서 두 설정값을 복원한다.",
    make(rng) {
      const { yFactor, xFactor, right } = pick(rng, sumProfiles);
      const { start: a, after } = pick(rng, windows);
      const gap = intBetween(rng, 3, 5);
      const b = a + gap;
      const difference = gap + xFactor * yFactor;
      const answer = a + difference;
      const max = answer + after;
      const individualSum = (max * (max + 1)) / 2;
      const observed = individualSum - a - answer;
      return {
        parameters: { yFactor, xFactor, right, gap, max, observed },
        stem: tex`두 정수 $a,b$는 $b-a=${gap}$를 만족한다. $0\le t\le${max}$인 각 정수 $t$에 대하여 두 식 $(t-a)(x+${yFactor}y)=${right}(t-a)$, $${xFactor}x+(t-b)y=${xFactor * right + 1}$을 함께 만족하는 해 $(x,y)$를 살폈다. 이 범위에서 해가 무수히 많은 $t$와 해가 없는 $t$가 각각 있다. 해가 한 쌍인 모든 $t$의 합이 $${observed}$일 때, 해가 없는 $t$의 값을 구하시오.`,
        answer,
        distractors: [a, b, b + 1, answer - 1],
        solution: tex`$t=a$일 때 첫째 식은 $0=0$이다. 둘째 식에서 $x$의 계수는 $${xFactor}$로 $0$이 아니므로, $y$를 아무 수로 정할 때 $x$가 정해져 해가 무수히 많다. $t\ne a$일 때는 첫째 식의 양변을 $t-a$로 나눌 수 있으므로 $x+${yFactor}y=${right}$로 정리된다.

둘째 식에서 이 식의 $${xFactor}$배를 빼면 $(t-b-${xFactor * yFactor})y=${xFactor * right + 1}-${xFactor * right}=1$이다. $t=b+${xFactor * yFactor}$이면 $0=1$이 되어 해가 없다. 그 밖에는 $y$가 하나로 정해지고 첫째 식에 대입해 $x$도 하나로 정해진다. $b-a=${gap}>0$이므로 $a$와 $b+${xFactor * yFactor}$는 서로 다르다. 따라서 $0$부터 $${max}$까지에서 이 두 값만 빼면 해가 한 쌍인 설정값이 된다.

$0$부터 $${max}$까지의 정수의 합은 $\dfrac{${max}\times${max + 1}}{2}=${individualSum}$이다. 그중 해가 한 쌍인 값의 합은 $${observed}$이므로 나머지 두 값의 합은 $a+(b+${xFactor * yFactor})=${individualSum}-${observed}=${a + answer}$이다. 또한 $(b+${xFactor * yFactor})-a=${gap}+${xFactor * yFactor}=${difference}$이다. 두 식을 더하면 $2(b+${xFactor * yFactor})=${a + answer}+${difference}=${2 * answer}$이므로 해가 없는 $t$는 $${answer}$이다.`,
      };
    },
    solve(stem) {
      const [gap, max, c, right, factor, secondRight, observed] = readNumbers(
        stem,
        /b-a=(\d+).*t\\le(\d+).*\(t-a\)\(x\+(\d+)y\)=(\d+)\(t-a\).*\$(\d+)x\+\(t-b\)y=(\d+)\$.*모든 \$t\$의 합이 \$(\d+)\$/,
      );
      const matches: number[] = [];
      for (let a = 0; a <= max; a++) {
        const b = a + gap;
        let uniqueSum = 0;
        let many = 0;
        const none: number[] = [];
        for (let t = 0; t <= max; t++) {
          const multiplicity = commonSolutions(
            [t - a, (t - a) * c, (t - a) * right],
            [factor, t - b, secondRight],
          );
          if (multiplicity === "one") uniqueSum += t;
          if (multiplicity === "many") many++;
          if (multiplicity === "none") none.push(t);
        }
        if (many === 1 && none.length === 1 && uniqueSum === observed)
          matches.push(none[0]!);
      }
      return matches.length === 1 ? matches[0]! : NaN;
    },
  }),
  nativeNumericChoice({
    key: "count-contradictory-integer-coefficient-pairs-inside-two-bounds",
    title: "두 범위가 겹치는 계수쌍 중 해가 없는 경우 세기",
    grade: "중2",
    section,
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "식의 차에서 x+y의 계수가 사라지는 조건을 얻고, 두 정수 범위를 함께 적용한 뒤 우변까지 0인 경우를 제외한다.",
    make(rng) {
      const aLimit = intBetween(rng, 4, 6);
      const lowerFromB = pick(rng, [false, true]);
      const half = lowerFromB ? aLimit - 2 : aLimit + 2;
      const fromUpperB = lowerFromB ? aLimit + 2 : aLimit - 2;
      const bLimit = 2 * (half + fromUpperB) + intBetween(rng, 0, 1);
      const shift = 2 * half;
      const equalAt = pick(rng, [-2, 0, 1]);
      const right = pick(rng, [3, 5]);
      const secondRight = 2 * right - equalAt;
      const lo = Math.max(-aLimit, -half);
      const hi = Math.min(aLimit, fromUpperB);
      const aligned = hi - lo + 1;
      const answer = aligned - 1;
      const reducedRight =
        equalAt < 0 ? `a+${-equalAt}` : equalAt > 0 ? `a-${equalAt}` : "a";
      return {
        parameters: { aLimit, bLimit, right, shift, secondRight },
        stem: tex`정수 $a,b$가 $-${aLimit}\le a\le${aLimit}$, $0\le b\le${bLimit}$를 만족한다. 두 식 $ax+(a+2)y=${right}$, $(b-${shift})x+(b-${shift}+4)y=${secondRight}+a$를 연립한다. 이 연립방정식의 해가 없도록 하는 순서쌍 $(a,b)$의 개수를 구하시오.`,
        answer,
        distractors: [aligned, 2 * aLimit, answer - 1, answer - 2],
        solution: tex`둘째 식에서 첫째 식의 두 배를 빼면 $(b-${shift}-2a)(x+y)=${reducedRight}$이다. $b-${shift}-2a$가 $0$이 아니면 $x+y$가 하나로 정해진다. 첫째 식을 $a(x+y)+2y=${right}$로 쓰면 $y$의 계수 $2$로 나눌 수 있으므로 $y$와 $x$가 각각 하나로 정해진다. 이 과정에서는 $a$나 $a+2$가 $0$이어도 나눗셈에 문제가 없다.

$b=2a+${shift}$이면 두 식을 뺀 결과는 $0=${reducedRight}$이다. $a=${equalAt}$이면 $0=0$이어서 첫째 식만 남는다. 그 식의 왼쪽 두 계수는 차가 $2$라 동시에 $0$이 되지 않으므로 해가 무수히 많다. 반대로 $a\ne${equalAt}$이면 두 식을 뺀 결과가 모순이므로 해가 없다.

$b$의 범위에 $b=2a+${shift}$를 대입하면 $0\le 2a+${shift}\le${bLimit}$, 즉 $-${shift}\le 2a\le${bLimit - shift}$이다. $a$가 정수이고 $${2 * fromUpperB}\le ${bLimit - shift}<${2 * (fromUpperB + 1)}$이므로 $-${half}\le a\le${fromUpperB}$이다. 여기에 원래 범위 $-${aLimit}\le a\le${aLimit}$를 함께 적용하면 $${lo}\le a\le${hi}$이다. 이 $${aligned}$개의 $a$마다 $b$가 하나씩 정해진다.

그중 $a=${equalAt}$, $b=2\times(${equalAt})+${shift}=${2 * equalAt + shift}$인 한 쌍에서는 해가 무수히 많다. 이를 빼면 해가 없는 경우는 $${aligned}-1=${answer}$개이다. 그 밖의 $(a,b)$는 해가 한 쌍이다.`,
      };
    },
    solve(stem) {
      const [
        limit,
        printedLimit,
        bMax,
        right,
        shift,
        repeatedShift,
        secondRight,
      ] = readNumbers(
        stem,
        /\$-(\d+)\\le a\\le(\d+)\$, \$0\\le b\\le(\d+)\$.*\$ax\+\(a\+2\)y=(\d+)\$, \$\(b-(\d+)\)x\+\(b-(\d+)\+4\)y=(\d+)\+a\$/,
      );
      if (limit !== printedLimit || shift !== repeatedShift) return NaN;
      let none = 0;
      for (let a = -limit; a <= limit; a++) {
        for (let b = 0; b <= bMax; b++) {
          if (
            commonSolutions(
              [a, a + 2, right],
              [b - shift, b - shift + 4, secondRight + a],
            ) === "none"
          )
            none++;
        }
      }
      return none;
    },
  }),
];
