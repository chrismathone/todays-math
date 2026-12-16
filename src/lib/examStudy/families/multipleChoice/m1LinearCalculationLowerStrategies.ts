import { intBetween } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;

function linear(coefficient: number, constant: number) {
  const part =
    coefficient === 1 ? "x" : coefficient === -1 ? "-x" : `${coefficient}x`;
  return constant === 0
    ? part
    : `${part}${constant < 0 ? constant : `+${constant}`}`;
}

export const M1_LINEAR_CALCULATION_LOWER_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "group-difference-from-directed-linear-comparisons",
    title: "비교 기록에서 두 일차식 묶음의 차 구하기",
    grade: "중1",
    section: "일차식의 뜻Ⅱ",
    difficulty: "심화하",
    directSelectionOnly: true,
    basis:
      "두 묶음의 차를 공통으로 주어진 비교를 이용해 나눈다. 가운데 두 식의 차를 두 번 쓰며, 주어진 비교가 필요한 방향과 반대이면 뺄셈의 앞뒤를 바꾸어 두 동류항의 부호를 모두 바꾼다.",
    make(rng) {
      const middleGap = intBetween(rng, 3, 9);
      const leftGap = intBetween(rng, middleGap, 2 * middleGap);
      const outerGap = 5 * middleGap + intBetween(rng, 1, 8);
      const rightGap = outerGap - leftGap;
      const p0 = -leftGap - intBetween(rng, 2, 9);
      const q0 = intBetween(rng, 2, 9);
      const r0 = intBetween(rng, 1, 9);
      const p1 = p0 + leftGap;
      const q1 = q0 + middleGap;
      const r1 = r0 + rightGap;
      const p = linear(p1, p0);
      const q = linear(q1, q0);
      const r = linear(r1, r0);
      const coefficient = p1 - 2 * q1 + r1;
      const constant = p0 - 2 * q0 + r0;
      const showSigned = (value: number) =>
        value < 0 ? `(${value})` : String(value);
      const showExpression =
        coefficient === 0 ? String(constant) : linear(coefficient, constant);
      return {
        parameters: { p0, p1, q0, q1, r0, r1 },
        stem: tex`$x$에 대한 네 일차식 $A$, $B$, $C$, $D$를 두 개씩 비교한 결과는 $A-B=${p}$, $C-B=${q}$, $C-D=${r}$이다. $(A+B)-(C+D)$를 정리하고, $x$의 계수에서 상수항을 뺀 값을 구하시오.`,
        answer: coefficient - constant,
        distractors: [
          outerGap + 2 * middleGap,
          outerGap - middleGap,
          outerGap,
          constant - coefficient,
        ],
        solution: tex`$(A+B)-(C+D)=(A-C)+(B-D)$이다. 첫 번째 차는 $A-C=(A-B)+(B-C)$이고, 두 번째 차는 $B-D=(B-C)+(C-D)$이다. 따라서 두 차를 더하면 $(A-B)+2(B-C)+(C-D)$가 된다.

가운데 차는 두 번 들어가며, 기록에 주어진 $C-B$와 뺄셈 방향이 반대이다. 따라서 $2(B-C)=-2(C-B)$를 이용하면 정리할 식은 $(${p})-2(${q})+(${r})$이다.

$x$의 계수는 $${showSigned(p1)}-2\times${showSigned(q1)}+${showSigned(r1)}=${coefficient}$이고, 상수항은 $${showSigned(p0)}-2\times${showSigned(q0)}+${showSigned(r0)}=${constant}$이다. 따라서 정리한 식은 $${showExpression}$이고, 구하는 값은 $${coefficient}-${showSigned(constant)}=${coefficient - constant}$이다.`,
      };
    },
    solve(stem) {
      const [p1, p0, q1, q0, r1, r0] = readNumbers(
        stem,
        /A-B=(-?\d+)x([+-]\d+)\$, \$C-B=(-?\d+)x([+-]\d+)\$, \$C-D=(-?\d+)x([+-]\d+)\$/,
      );
      const at = (x: number) => {
        // Use one set of values with B at zero. The differences uniquely
        // determine A, C, and D relative to that common reference.
        const a = p1 * x + p0;
        const c = q1 * x + q0;
        const d = c - (r1 * x + r0);
        return a - (c + d);
      };
      return at(1) - 2 * at(0);
    },
  }),
];
