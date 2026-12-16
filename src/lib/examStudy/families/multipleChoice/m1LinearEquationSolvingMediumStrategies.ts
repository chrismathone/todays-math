import { gcd } from "@/lib/elementary/math";
import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const tex = String.raw;
const section = "일차방정식의 풀이";
const integers = (first: number, last: number) =>
  Array.from({ length: last - first + 1 }, (_, index) => first + index);

function rational(num: number, den: number) {
  const divisor = gcd(Math.abs(num), Math.abs(den));
  const numerator = num / divisor;
  const denominator = den / divisor;
  return denominator === 1
    ? String(numerator)
    : tex`${numerator < 0 ? "-" : ""}\dfrac{${Math.abs(numerator)}}{${denominator}}`;
}

const trials = integers(-10, 10).flatMap((first) =>
  integers(-18, 18).flatMap((second) => {
    if (!first || Math.abs(second) <= Math.abs(first)) return [];
    const alternate = (2 * first * second) / (first + second);
    const midpoint = (first + second) / 2;
    const wrongSign = 2 * first;
    const wrongAnchor = second - first;
    const offsets = [0, alternate, midpoint, wrongSign, wrongAnchor];
    return offsets.every(Number.isInteger) && new Set(offsets).size === 5
      ? [{ first, second, alternate, midpoint, wrongSign, wrongAnchor }]
      : [];
  }),
);

const fractions = integers(2, 7).flatMap((den) =>
  integers(1, 8)
    .filter((num) => gcd(num, den) === 1)
    .map((num) => ({ num, den })),
);

const numeratorTransferCases = integers(2, 6).flatMap((leftDen) =>
  integers(leftDen + 1, 7).flatMap((rightDen) =>
    integers(2, 7).flatMap((leftCoef) =>
      integers(1, 7).flatMap((rightCoef) =>
        integers(2, 15).flatMap((shift) => {
          const multiplier = rightDen * leftCoef - leftDen * rightCoef;
          const difference = multiplier * shift;
          const answer = difference / (leftDen + rightDen);
          const distractors = [
            -answer,
            difference / rightDen,
            difference / (rightDen - leftDen),
            difference / 2,
          ] as const;
          const options = [answer, ...distractors];
          return options.every(
            (value) => Number.isInteger(value) && Math.abs(value) <= 120,
          ) && new Set(options).size === 5
            ? [
                {
                  leftDen,
                  rightDen,
                  leftCoef,
                  rightCoef,
                  shift,
                  multiplier,
                  answer,
                  distractors,
                },
              ]
            : [];
        }),
      ),
    ),
  ),
);

export const M1_LINEAR_EQUATION_SOLVING_MEDIUM_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "linear-equation-solving-signed-gap-from-two-trials",
    title: "두 대입 기록에서 양변 차의 부호를 정해 해 구하기",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "양변의 차를 일차식으로 보고 계수의 대소로 절댓값만 알려진 기록의 부호를 정한 뒤, 차가 0인 값을 구한다.",
    make(rng) {
      const { first, second, alternate, midpoint, wrongSign, wrongAnchor } =
        pick(rng, trials);
      const validFractions = fractions.filter(
        ({ den }) => first % den !== 0 || second % den !== 0,
      );
      const { num: magnitude, den } = pick(rng, validFractions);
      const num = pick(rng, [magnitude, -magnitude]);
      const root = intBetween(rng, -14, 14);
      const u = root + first;
      const v = root + second;
      const leftGap = num * first;
      const rightGap = num * second;
      const span = v - u;
      const rising = num * span > 0;
      const direction = num > 0 ? "크다" : "작다";
      const gap = rational(Math.abs(rightGap), den);
      const firstReading = rational(leftGap, den);
      const secondReading = rational(rightGap, den);
      const slope = rational(num, den);

      return {
        parameters: {
          u,
          v,
          leftGap,
          gapNumerator: Math.abs(rightGap),
          den,
          direction,
        },
        stem: tex`한 일차방정식의 양변을 각각 정리했을 때 $x$의 계수는 좌변이 우변보다 ${direction}. $x$의 값이 $${u}$일 때 좌변에서 우변을 뺀 값은 $${firstReading}$이다. $x$의 값이 $${v}$일 때 양변의 차의 절댓값은 $${gap}$이다. 이 일차방정식의 해를 구하시오.`,
        answer: root,
        distractors: [
          root + alternate,
          root + midpoint,
          root + wrongSign,
          root + wrongAnchor,
        ],
        solution: tex`좌변에서 우변을 뺀 식을 $ax+b$라 하자. $a$는 좌변의 $x$ 계수에서 우변의 $x$ 계수를 뺀 값이므로 $a${num > 0 ? ">" : "<"}0$이다. $x$가 $${u}$에서 $${v}$로 바뀔 때 이 식의 값은 $a\{${v}-(${u})\}=a\times(${span})$만큼 변한다. 이 수가 ${rising ? "양수" : "음수"}이므로 두 번째 값은 첫 번째 값 $${firstReading}$보다 ${rising ? "커야" : "작아야"} 한다.

두 번째 값의 후보는 $-${gap}$과 $${gap}$이고, $-${gap}<${firstReading}<${gap}$이다. 따라서 두 번째 값은 $${secondReading}$이다. 두 대입 결과를 식으로 쓰면 $a\times(${u})+b=${firstReading}$, $a\times(${v})+b=${secondReading}$이다. 뒤의 등식에서 앞의 등식을 빼면 $(${span})a=(${secondReading})-(${firstReading})=${rational(rightGap - leftGap, den)}$이다. 따라서 $a=${slope}$이다.

어떤 $x$에서의 양변 차는 첫 번째 차에 $a\{x-(${u})\}$를 더한 값이다. 양변의 값이 같으려면 이 차가 $0$이어야 하므로 $(${firstReading})+(${slope})\{x-(${u})\}=0$이다. 따라서 $x-(${u})=\dfrac{${-leftGap}}{${num}}=${-first}$이고, 구하는 해는 $x=${root}$이다.`,
      };
    },
    solve(stem, choices) {
      const readings =
        /계수는 좌변이 우변보다 (크다|작다).*x\$의 값이 \$(-?\d+)\$일 때.*뺀 값은 \$(.+?)\$이다.*x\$의 값이 \$(-?\d+)\$일 때.*절댓값은 \$(.+?)\$이다/.exec(
          stem,
        );
      if (!readings) return NaN;
      const [, direction, left, firstText, right, secondText] = readings;
      const asPair = (value: string): [number, number] => {
        const fraction = /^(-?)\\dfrac\{(\d+)\}\{(\d+)\}$/.exec(value);
        return fraction
          ? [Number(fraction[1] + fraction[2]), Number(fraction[3])]
          : [Number(value), 1];
      };
      const [firstNum, firstDen] = asPair(firstText);
      const [secondNum, secondDen] = asPair(secondText);
      const u = Number(left);
      const v = Number(right);
      const hits = choices.filter(
        (root) =>
          root !== u &&
          Math.sign(firstNum / (u - root)) ===
            (direction === "크다" ? 1 : -1) &&
          Math.abs(firstNum * secondDen * (v - root)) ===
            Math.abs(secondNum * firstDen * (u - root)),
      );
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
  nativeNumericChoice({
    key: "linear-equation-solving-root-shift-after-numerator-transfer",
    title: "두 분자를 고쳐 해를 옮기는 데 사용한 수",
    grade: "중1",
    section,
    difficulty: "심화중",
    directSelectionOnly: true,
    basis:
      "분자의 서로 반대인 변화를 통분해 해의 이동과 연결하고, 두 방정식을 비교해 처음 해에 관한 항을 없앤다.",
    make(rng) {
      const {
        leftDen,
        rightDen,
        leftCoef,
        rightCoef,
        shift,
        multiplier,
        answer,
        distractors,
      } = pick(rng, numeratorTransferCases);
      const originalRoot = intBetween(rng, -8, -1);
      const commonValue = intBetween(rng, 1, 8);
      const leftConstant = leftDen * commonValue - leftCoef * originalRoot;
      const rightConstant = rightDen * commonValue - rightCoef * originalRoot;
      const left = tex`\dfrac{${leftCoef}x+${leftConstant}}{${leftDen}}`;
      const right = tex`\dfrac{${rightCoef}x+${rightConstant}}{${rightDen}}`;
      const commonDen = leftDen * rightDen;
      const constant = leftDen * rightConstant - rightDen * leftConstant;
      const transferCoef = rightDen + leftDen;
      const shiftEffect = multiplier * shift;
      const constantTerm = constant >= 0 ? `+${constant}` : String(constant);
      return {
        parameters: {
          leftCoef,
          rightCoef,
          leftConstant,
          rightConstant,
          leftDen,
          rightDen,
          shift,
        },
        stem: tex`일차방정식 $${left}=${right}$이 있다. 왼쪽 분자에서 수 $t$를 빼고 오른쪽 분자에 $t$를 더하여 새 일차방정식을 만들었다. 새 방정식의 해에서 처음 방정식의 해를 뺀 값이 $${shift}$일 때, $t$의 값을 구하시오.`,
        answer,
        distractors,
        solution: tex`처음 방정식의 해를 $r$이라 하면 새 방정식의 해는 $r+${shift}$이다. 처음 방정식에 $r$을 대입하고 양변에 $${commonDen}$을 곱하면 $${rightDen}(${leftCoef}r+${leftConstant})=${leftDen}(${rightCoef}r+${rightConstant})$이다. $r$이 있는 항은 좌변으로, 상수항은 우변으로 모으면 $(${rightDen * leftCoef}-${leftDen * rightCoef})r=${leftDen * rightConstant}-${rightDen * leftConstant}$이므로 $${multiplier}r=${constant}$이다.

새 방정식에 $r+${shift}$를 대입하고 양변에 같은 수를 곱하면 $${rightDen}\{${leftCoef}(r+${shift})+${leftConstant}-t\}=${leftDen}\{${rightCoef}(r+${shift})+${rightConstant}+t\}$이다. $r+${shift}$가 들어 있는 항을 좌변으로 모으면 $${multiplier}(r+${shift})=(${leftDen}+${rightDen})t${constantTerm}$이다. 분자에서 조정한 $t$는 두 분모를 없앨 때 서로 다른 수가 곱해지므로 우변에서 그 계수가 $${transferCoef}$이 된다.

새 등식에서 처음 등식 $${multiplier}r=${constant}$을 변끼리 빼면 $\left(${multiplier}\right)\times${shift}=${transferCoef}t$이다. 따라서 $${transferCoef}t=${shiftEffect}$이고, 양변을 $t$의 계수로 나누면 $t=${answer}$이다.`,
      };
    },
    solve(stem, choices) {
      const [
        leftCoef,
        leftConstant,
        leftDen,
        rightCoef,
        rightConstant,
        rightDen,
        shift,
      ] = readNumbers(
        stem,
        /\\dfrac\{(\d+)x\+(\d+)\}\{(\d+)\}=\\dfrac\{(\d+)x\+(\d+)\}\{(\d+)\}.*뺀 값이 \$(\d+)\$/,
      );
      const slope = leftCoef * rightDen - rightCoef * leftDen;
      if (!slope) return NaN;
      const root = (rightConstant * leftDen - leftConstant * rightDen) / slope;
      const shifted = root + shift;
      const hits = choices.filter(
        (t) =>
          (leftCoef * shifted + leftConstant - t) * rightDen ===
          (rightCoef * shifted + rightConstant + t) * leftDen,
      );
      return hits.length === 1 ? hits[0] : NaN;
    },
  }),
];
