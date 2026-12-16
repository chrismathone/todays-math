import { mark, requireCondition } from "./foundations/shared";
import { response } from "./lessons/shared";
import { fraction } from "./middle/shared";
import type { ReasoningFamily } from "./types";

const section = "유리수의 나눗셈";
const tex = String.raw;
type Readings = readonly [
  inputA: number,
  outputA: number,
  inputB: number,
  outputB: number,
];

function rawFraction(numerator: number, denominator: number) {
  return tex`${numerator < 0 ? "-" : ""}\frac{${Math.abs(numerator)}}{${denominator}}`;
}

function multiplier(output: number, input: number) {
  const sign = Math.sign(output) === Math.sign(input) ? "" : "-";
  return sign + fraction(Math.abs(output), Math.abs(input));
}

function nearer(first: number, second: number) {
  requireCondition(first !== second);
  return first < second ? "가" : "나";
}

function prompt(readings: Readings, d: number) {
  const [a, b, c, e] = readings.map((n) => rawFraction(n, d));
  return tex`두 장치 가와 나에 수를 입력하면, 각 장치는 입력에 일정한 수를 곱해 출력한다. 가의 입력은 $${a}$이고 출력은 $${b}$이다. 나의 입력은 $${c}$이고 출력은 $${e}$이다.
각 장치가 곱한 수를 구하시오. 입력과 출력의 차의 절댓값이 더 작은 장치가 $1$에 더 가까운 수를 곱했다는 주장이 이 기록에서 맞는지 판단하시오. 두 기준에서 각각 어느 장치가 더 가까운지 비교하고 이유를 설명하시오.`;
}

function answer(
  [a, b, c, e]: Readings,
  byReading: string,
  byMultiplier: string,
) {
  return tex`가에서 곱한 수는 $${multiplier(b, a)}$이고 나에서 곱한 수는 $${multiplier(e, c)}$이다. 입력과 출력의 차의 절댓값이 더 작은 장치는 ${byReading}이고, 곱한 수가 $1$에 더 가까운 장치는 ${byMultiplier}이다. 주장은 ${byReading === byMultiplier ? "맞다" : "틀리다"}.`;
}

function readPrompt(content: string) {
  const records = [...content.matchAll(/\$(-?)\\frac\{(\d+)\}\{(\d+)\}\$/g)];
  requireCondition(records.length === 4);
  const d = Number(records[0][3]);
  const [a, b, c, e] = records.map(([, sign, num, den]) => {
    requireCondition(Number(den) === d && Number(num) > 0 && Number(num) <= 30);
    return (sign === "-" ? -1 : 1) * Number(num);
  });
  const readings: Readings = [a, b, c, e];
  requireCondition(d >= 2 && d <= 9 && content === prompt(readings, d));
  return readings;
}

function divide(output: number, input: number, d: number) {
  return tex`$${rawFraction(output, d)}\div(${rawFraction(input, d)})=${rawFraction(output, d)}\times(${multiplier(d, input)})=${multiplier(output, input)}$`;
}

function readingDifference(input: number, output: number, d: number) {
  return tex`$\left|${rawFraction(output, d)}-(${rawFraction(input, d)})\right|=${rawFraction(Math.abs(output - input), d)}$`;
}

const compareNormalizedChanges: ReasoningFamily = {
  id: "reasoning-m1-lower-rational-division-input-relative-multipliers",
  grade: "중1",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "입출력 차와 배율이 1에 가까운 정도 비교하기",
  insight:
    "출력을 입력으로 나누어 부호가 있는 배율을 구한다. 배율이 $1$에서 떨어진 정도는 입출력 차의 절댓값을 입력의 절댓값으로 나눈 값이므로 두 기준의 판단이 달라질 수 있다.",
  cases: [2, 3, 4, 5].flatMap((small) => {
    const big = 3 * small + 2;
    const d = small + 1;
    const cases: readonly Readings[] = [
      [-small, -(small + 1), big, big - 2],
      [-big, -(big - 2), small, small + 1],
      [-small, -(small + 1), big, 1],
      [-big, -1, small, small + 1],
      [-small, 1, big, big - small - 2],
      [-big, -(big - small - 2), small, -1],
      [-big, 1, small, small - 1],
      [-small, -(small - 1), big, -1],
    ];
    return cases.map((readings) => {
      const [a, b, c, e] = readings;
      const changeA = Math.abs(b - a);
      const changeB = Math.abs(e - c);
      const byReading = nearer(changeA, changeB);
      const byMultiplier = nearer(changeA / Math.abs(a), changeB / Math.abs(c));
      const found = answer(readings, byReading, byMultiplier);
      return {
        parameters: { readings, d },
        branch:
          byReading === byMultiplier
            ? "두 비교 기준의 판단이 같음"
            : "두 비교 기준의 판단이 다름",
        content: prompt(readings, d),
        ...response(
          found,
          "장치의 출력은 입력에 어떤 수를 곱한 결과이다. 따라서 장치가 곱한 수는 출력을 입력으로 나눈 몫이다.",
          mark(
            tex`가에서 곱한 수는 ${divide(b, a, d)}이고, 나에서 곱한 수는 ${divide(e, c, d)}이다. 곱한 수의 부호는 입력과 출력의 부호가 같으면 양수이고, 다르면 음수이다.`,
            "한 장치의 배율을 바르게 구했거나, 두 배율의 부호를 바르게 구분했다.",
            "입력에 구한 배율을 곱해 출력과 같은지 확인해도 된다.",
            "입력을 출력으로 나누거나 나누는 수의 역수에서 부호를 바꾸었다.",
          ),
          mark(
            tex`가와 나의 입력과 출력 사이의 차의 절댓값은 차례로 ${readingDifference(a, b, d)}, ${readingDifference(c, e, d)}이다. 같은 분모로 보면 분자는 각각 $${changeA}$와 $${changeB}$이므로 ${byReading}의 차가 더 작다.`,
            "입력과 출력 사이의 차의 절댓값을 한 장치에서 정확히 구했다.",
            "수직선에서 입력과 출력이 얼마나 떨어져 있는지 비교하는 방법도 인정한다.",
            "입력과 출력의 부호가 다를 때에도 두 절댓값의 차를 거리라고 판단했다.",
          ),
          mark(
            tex`입력을 입력으로 나누면 $1$이므로, 곱한 수와 $1$의 차는 같은 입력으로 나눈 두 몫의 차이다. 공통 분모인 입력은 그대로 두고 두 분자인 출력과 입력의 차를 구한다. 따라서 차의 절댓값은 입출력 차의 절댓값을 입력의 절댓값으로 나눈 값이다. 가에서는 $${fraction(changeA, d)}\div${fraction(Math.abs(a), d)}=${fraction(changeA, Math.abs(a))}$이고, 나에서는 $${fraction(changeB, d)}\div${fraction(Math.abs(c), d)}=${fraction(changeB, Math.abs(c))}$이다. 두 값을 비교하면 ${byMultiplier}에서 곱한 수가 $1$에 더 가깝다.`,
            "한 장치의 배율이 $1$에서 떨어진 정도를 바르게 구했거나, 입출력 차를 입력의 크기로 나누어 비교해야 함을 밝혔다.",
            "두 배율에서 각각 $1$을 빼고 절댓값을 구한 뒤 비교해도 된다.",
            "두 입력의 크기가 다른데도 입출력 차의 절댓값만 보고 배율이 $1$에 가까운 쪽을 정했다.",
          ),
          found,
        ),
      };
    });
  }),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const readings = readPrompt(content);
    const [a, b, c, e] = readings;
    const changeA = Math.abs(b - a);
    const changeB = Math.abs(e - c);
    return answer(
      readings,
      nearer(changeA, changeB),
      nearer(changeA * Math.abs(c), changeB * Math.abs(a)),
    );
  },
  methodEvidence(content) {
    readPrompt(content);
    return [
      [tex`\div`, tex`\times`, "입력과 출력의 부호"],
      ["차의 절댓값", "분자는 각각"],
      ["입력의 절댓값으로 나눈 값", "$1$에 더 가깝다"],
    ];
  },
};

export const m1LowerRationalDivision = [compareNormalizedChanges];
