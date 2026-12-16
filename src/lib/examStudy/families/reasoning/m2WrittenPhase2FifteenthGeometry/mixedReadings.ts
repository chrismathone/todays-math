import { printedNumbers } from "./printedNumbers";
import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  checkFigure,
  frac,
  givens,
  m,
  mark,
  middleTwo,
  tex,
} from "../m2WrittenPhase2ThirteenthSimilarity/common";

function prompt(short: number, long: number, sum: number, difference: number) {
  return tex`가로가 세로보다 긴 직사각형 원본의 세로와 가로는 각각 ${m(short)}, ${m(long)} 센티미터이다. 원본을 같은 모양으로 축소한 사본과 같은 모양으로 확대한 사본을 한 장씩 만들었다. 두 사본의 세로 길이의 합은 ${m(sum)} 센티미터이고, 확대 사본과 축소 사본의 가로 길이의 차는 ${m(difference)} 센티미터이다. 원본에서 축소 사본으로, 원본에서 확대 사본으로 바뀐 닮음비를 각각 원본 : 사본의 순서로 구하고 풀이를 쓰시오.`;
}

function ratio(a: number, b: number) {
  const divisor = (x: number, y: number): number =>
    y === 0 ? x : divisor(y, x % y);
  const common = divisor(a, b);
  return m(tex`${a / common}:${b / common}`);
}

function conclusion(short: number, small: number, large: number) {
  return tex`원본과 축소 사본의 닮음비는 ${ratio(short, small)}이고, 원본과 확대 사본의 닮음비는 ${ratio(short, large)}이다.`;
}

function build(
  short: number,
  long: number,
  small: number,
  large: number,
): ReasoningCase {
  const sum = small + large;
  const gap = large - small;
  const difference = (gap * long) / short;
  const convert = tex`닮은 도형의 대응변 길이의 비에 따라 두 사본에서 가로와 세로의 비는 모두 ${m(tex`${long}:${short}`)}이다. 세로가 각각 ${m("u")}, ${m("v")} 센티미터이면 가로는 각각 ${m(tex`${frac(long, short)}u`)}, ${m(tex`${frac(long, short)}v`)} 센티미터이다.`;
  const recover = tex`두 가로의 차도 두 세로의 차의 ${m(frac(long, short))}배이다. 따라서 ${m(tex`v-u=${difference}\times${frac(short, long)}=${gap}`)}이고, 주어진 세로 길이의 합은 ${m(tex`u+v=${sum}`)}이다. 두 식을 더하면 ${m(tex`2v=${sum}+${gap}`)}이므로 ${m(tex`v=${large}`)}이고, 합에서 이를 빼면 ${m(tex`u=${small}`)}이다.`;
  const compare = tex`원본의 세로 길이 ${m(short)}를 앞에 쓰고, 각 사본의 세로 길이를 뒤에 쓰면 ${m(tex`${short}:${small}`)}과 ${m(tex`${short}:${large}`)}이다.`;
  const answer = conclusion(short, small, large);
  return {
    parameters: { short, long, small, large },
    branch:
      sum === 2 * short
        ? "세로 길이의 합이 원본 세로의 두 배"
        : "세로 길이의 합이 원본 세로의 두 배와 다름",
    content: prompt(short, long, sum, difference),
    answer,
    steps: [
      tex`두 사본은 원본의 가로와 세로를 각각 같은 비율로 바꾼 것이다. 가로에 대응하는 길이는 가로, 세로에 대응하는 길이는 세로이다.`,
      convert,
      recover,
      compare,
      answer,
    ],
    methods: [
      mark(
        convert,
        "두 사본에서 가로와 세로의 비가 각각 원본과 같음을 밝혔다.",
        "각 사본의 가로와 세로를 그 사본에 적용한 배율과 원본 길이의 곱으로 나타냈다.",
        "두 사본에 같은 확대 배율을 적용했다.",
      ),
      mark(
        recover,
        "가로의 차를 세로의 차로 바꾸었거나 세로의 합·차 식을 세웠다.",
        "두 배율의 합과 차를 직접 계산하고 그 값으로 배율을 각각 구했다.",
        "가로의 차가 세로의 차와 같다고 두었다.",
      ),
      mark(
        compare,
        "원본과 한 사본의 대응변을 비교해 올바른 순서로 비를 세웠다.",
        "원본과 각 사본의 가로 길이로 닮음비를 구했다.",
        "사본을 앞에 놓고 원본을 뒤에 놓았다.",
      ),
    ],
  };
}

export const resizeFromMixedReadings: ReasoningFamily = {
  ...middleTwo,
  id: "reasoning-m2-phase2-resize-from-mixed-readings",
  section: "닮은 도형",
  title: "서로 다른 방향의 합과 차에서 닮음비 복원",
  insight:
    "서로 다른 방향으로 주어진 합과 차를 한 방향의 길이로 맞춰 두 사본의 닮음비를 각각 복원한다.",
  prerequisites: ["m2-03-02-c3"],
  cases: [
    [12, 18, 8, 16],
    [10, 15, 6, 18],
    [12, 20, 9, 15],
    [15, 25, 9, 21],
    [12, 21, 8, 20],
    [16, 28, 12, 20],
    [12, 16, 6, 21],
    [15, 20, 12, 24],
    [18, 27, 10, 26],
    [15, 27, 10, 25],
    [16, 20, 8, 24],
    [18, 24, 9, 24],
  ].map(([short, long, small, large]) => build(short, long, small, large)),
  solve(content, figure) {
    checkFigure(figure);
    const [short, long, sum, difference] = givens(content, prompt, 4);
    const scaleTotal = sum * long;
    const scaleGap = difference * short;
    const small = (scaleTotal - scaleGap) / (2 * long);
    const large = (scaleTotal + scaleGap) / (2 * long);
    if (
      ![small, large].every(Number.isInteger) ||
      small <= 0 ||
      small >= short ||
      large <= short ||
      long <= short
    )
      throw Error("사본의 길이 조건이 잘못되었습니다.");
    return conclusion(short, small, large);
  },
  methodEvidence(content) {
    const [short, long, sum, difference] = printedNumbers(content);
    const gap = (difference * short) / long;
    return [
      [m(tex`${long}:${short}`)],
      [tex`=${gap}$`, m(tex`u+v=${sum}`)],
      [
        m(tex`${short}:${(sum - gap) / 2}`),
        m(tex`${short}:${(sum + gap) / 2}`),
      ],
    ];
  },
};
