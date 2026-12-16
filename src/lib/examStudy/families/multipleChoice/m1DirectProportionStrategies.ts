import { intBetween, pick } from "@/lib/elementary/rng";
import { nativeNumericChoice, readNumbers } from "./shared";

const fraction = (n: number, d: number) =>
  `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${d}}`;

export const M1_DIRECT_PROPORTION_STRATEGIES_MCQ = [
  nativeNumericChoice({
    key: "direct-proportion-signed-ordinates-with-offset",
    title: "두 정비례 그래프에서 세로좌표의 절댓값으로 가로좌표 복원",
    grade: "중1",
    section: "정비례 관계 y=ax의 그래프",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "서로 다른 가로좌표의 부호가 바뀌는 범위를 나누고, 정비례식과 유리수의 절댓값을 일차방정식으로 연결한다.",
    make(rng) {
      const p = intBetween(rng, 2, 5);
      const q = p + intBetween(rng, 1, 3);
      const d = pick(rng, [11, 13, 17]);
      const extra = intBetween(rng, 2, 4);
      const shift = (p + q) * extra;
      const positive = intBetween(rng, 2, 9);
      const negative = -positive - 2 * q * extra;
      const sumNumerator = (p + q) * positive + q * shift;
      const answer = positive * negative;
      return {
        parameters: { p, q, d, shift, sumNumerator },
        stem: `점 $\\mathrm{P}$는 정비례 그래프 $y=-\\dfrac{${p}x}{${d}}$ 위에 있고, 점 $\\mathrm{Q}$는 정비례 그래프 $y=\\dfrac{${q}x}{${d}}$ 위에 있다. 점 $\\mathrm{P}$의 가로좌표가 $t$일 때 점 $\\mathrm{Q}$의 가로좌표는 $t+${shift}$이다. 두 점의 세로좌표의 절댓값의 합은 $\\dfrac{${sumNumerator}}{${d}}$이다. 가능한 두 $t$의 곱은?`,
        answer,
        distractors: [
          -positive * (positive + q * extra),
          -positive * (positive + shift),
          -answer,
          -(positive ** 2),
        ],
        solution: `두 정비례식에 가로좌표를 넣으면 세로좌표는 $-\\dfrac{${p}t}{${d}}$와 $\\dfrac{${q}(t+${shift})}{${d}}$이다. 절댓값의 합을 나타낸 식의 양변을 $${d}$배 하면 $${p}|t|+${q}|t+${shift}|=${sumNumerator}$이 된다. $-${shift}\\leq t\\leq0$이면 좌변은 $(${q}-${p})t+${q * shift}$이다. 이 값은 $${q * shift}$ 이하이고 $${sumNumerator}$보다 작으므로 이 범위에는 해가 없다.\n\n$t>0$이면 두 절댓값 안의 수가 양수여서 $${p + q}t+${q * shift}=${sumNumerator}$이다. 따라서 $t=(${sumNumerator}-${q * shift})\\div${p + q}=${positive}$이다. $t<-${shift}$이면 두 수 모두 음수여서 $-${p + q}t-${q * shift}=${sumNumerator}$이다. 따라서 $t=-(${sumNumerator}+${q * shift})\\div${p + q}=${negative}$이다. 두 값이 각 범위에 들어 있으므로 가능한 두 값의 곱은 $${positive}\\times(${negative})=${answer}$이다.`,
      };
    },
    solve(stem) {
      const [p, d, q, e, offset, sum, denominator] = readNumbers(
        stem,
        /y=-\\dfrac\{(\d+)x\}\{(\d+)\}.*y=\\dfrac\{(\d+)x\}\{(\d+)\}.*가로좌표는 \$t\+(\d+)\$.*합은 \$\\dfrac\{(\d+)\}\{(\d+)\}/,
      );
      if (d !== e || d !== denominator) return NaN;
      const values = new Set<number>();
      for (const firstSign of [-1, 1])
        for (const secondSign of [-1, 1]) {
          const coefficient = firstSign * p + secondSign * q;
          if (!coefficient) continue;
          const input = (sum - secondSign * q * offset) / coefficient;
          if (firstSign * input >= 0 && secondSign * (input + offset) >= 0)
            values.add(input);
        }
      return values.size === 2
        ? [...values].reduce((product, n) => product * n, 1)
        : NaN;
    },
  }),
  nativeNumericChoice({
    key: "direct-proportion-order-with-shared-correction",
    title: "중간에 같은 수를 더한 두 읽기에서 처음 수 복원",
    grade: "중1",
    section: "정비례 관계 y=ax의 그래프",
    difficulty: "심화상",
    directSelectionOnly: true,
    basis:
      "정비례 그래프를 읽을 때마다 비례상수를 곱한다. 중간에 더한 수에 곱해지는 비례상수만 달라짐을 이용해 미지의 비례상수와 처음 입력을 차례로 복원한다.",
    make(rng) {
      const d = pick(rng, [3, 5, 7]);
      const bSign = pick(rng, [-1, 1]),
        aSign = pick(rng, [-1, 1]);
      const b = bSign * intBetween(rng, 2, d - 1);
      const a = aSign * (Math.abs(b) + intBetween(rng, 1, 4));
      const inputSign = pick(rng, [-1, 1]);
      const start = inputSign * d * d * intBetween(rng, 4, 9);
      const correction =
        pick(rng, [-1, 1]) * Math.abs(b) * d * intBetween(rng, 1, 3);
      const common = (a * b * start) / (d * d);
      const addedA = (a * correction) / d,
        addedB = (b * correction) / d;
      const correctionAsInput = (correction * d) / b;
      const first = common + addedA,
        second = common + addedB;
      const known = fraction(b, d);
      return {
        parameters: { b, d, correction, first, second },
        stem: `정비례 그래프 가의 식은 $y=${known}x$이고, 나의 식은 $y=ax$이다. 두 경우 모두 같은 정수 $t$에서 출발한다. 가에서 $x=t$인 점의 $y$좌표에 $(${correction})$을 더해 나의 가로좌표로 넣으면 마지막 세로좌표는 $${first}$이다. 반대로 나에서 $x=t$인 점의 $y$좌표에 같은 수를 더해 가의 가로좌표로 넣으면 마지막 세로좌표는 $${second}$이다. 처음 수 $t$는?`,
        answer: start,
        distractors: [
          -start,
          start + correctionAsInput,
          start - correctionAsInput,
          start / d,
        ],
        solution: `정비례 그래프의 세로좌표는 가로좌표에 비례상수를 곱한 값이다. 가를 먼저 읽을 때 마지막 값은 $a\\left(${known}t+(${correction})\\right)=${known}at+(${correction})a$이다. 나를 먼저 읽을 때 마지막 값은 $\\left(${known}\\right)(at+(${correction}))=${known}at+(${addedB})$이다. 앞의 값에서 뒤의 값을 빼면 두 식의 $t$가 들어간 항이 없어져 $(${correction})a-(${addedB})= ${first}-${second < 0 ? "(" + second + ")" : second}=${first - second}$이다. 따라서 $a=(${first - second}+(${addedB}))\\div(${correction})=${fraction(a, d)}$이다.\n\n나를 먼저 읽었을 때의 식에 이 값을 넣으면 $\\left(${fraction(a * b, d * d)}\\right)t+(${addedB})=${second}$이다. 따라서 $t=(${second}-(${addedB}))\\div\\left(${fraction(a * b, d * d)}\\right)=${start}$이다.`,
      };
    },
    solve(stem) {
      const known = stem.match(
        /가의 식은 \$y=(-?)\\dfrac\{(\d+)\}\{(\d+)\}x\$/,
      );
      if (!known) return NaN;
      const b = Number(known[1] + known[2]),
        d = Number(known[3]);
      const [correction, first, second] = readNumbers(
        stem,
        /\$\((-?\d+)\)\$을 더해 나의 가로좌표로 넣으면 마지막 세로좌표는 \$(-?\d+)\$이다\. 반대로 .*지막 세로좌표는 \$(-?\d+)\$/,
      );
      const afterUnknown = (second * d) / b - correction;
      const firstAdded = first - (b * afterUnknown) / d;
      return (afterUnknown * correction) / firstAdded;
    },
  }),
];
