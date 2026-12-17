import { gcd } from "@/lib/generator/retryTwinMath";
import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";

const prompt =
  /그림과 같은 직사각형 \$\\mathrm\{ABCD\}\$에서 \$\\mathrm\{G\}\$는 변 \$\\overline\{\\mathrm\{BC\}\}\$ 위의 점이고 \$\\mathrm\{H\}\$는 변 \$\\overline\{\\mathrm\{CD\}\}\$ 위의 점이다\. 두 점은 변의 끝점과 겹치지 않는다\. 종이의 일부를 잘라 내어 직사각형 \$\\mathrm\{FGCH\}\$만 남겼다\. \$\\overline\{\\mathrm\{BC\}\}=(\d+)\\,\\mathrm\{cm\}\$, \$\\overline\{\\mathrm\{BG\}\}=(\d+)\\,\\mathrm\{cm\}\$, \$\\overline\{\\mathrm\{DH\}\}=(\d+)\\,\\mathrm\{cm\}\$이다\. 남은 부분의 넓이가 잘라 낸 부분의 넓이의 \$\\frac\{(\d+)\}\{(\d+)\}\$배일 때, \$\\overline\{\\mathrm\{AB\}\}\$의 길이와 잘라 낸 부분의 넓이를 구하고, 두 넓이의 관계를 식으로 설명하시오\./u;
const answer = (width: number, removed: number) =>
  `$\\overline{\\mathrm{AB}}=${width}\\,\\mathrm{cm}$이고, 잘라 낸 부분의 넓이는 $${removed}\\,\\mathrm{cm}^2$이다.`;

function drawing(width: number, height: number, top: number, left: number) {
  const unit = 14;
  return {
    version: 2,
    points: {
      A: { x: 0, y: 0 },
      B: { x: width * unit, y: 0 },
      C: { x: width * unit, y: height * unit },
      D: { x: 0, y: height * unit },
      F: { x: left * unit, y: top * unit },
      G: { x: width * unit, y: top * unit },
      H: { x: left * unit, y: height * unit },
    },
    labels: {
      A: { text: "A", dx: -10, dy: -11 },
      B: { text: "B", dx: 10, dy: -11 },
      C: { text: "C", dx: 10, dy: 13 },
      D: { text: "D", dx: -10, dy: 13 },
      F: { text: "F", dx: 11, dy: 14 },
      G: { text: "G", dx: 13 },
      H: { text: "H", dy: 15 },
    },
    segments: {
      AB: { points: ["A", "B"] },
      BG: { points: ["B", "G"] },
      GC: { points: ["G", "C"] },
      CH: { points: ["C", "H"] },
      HD: { points: ["H", "D"] },
      DA: { points: ["D", "A"] },
      HF: { points: ["H", "F"] },
      FG: { points: ["F", "G"] },
    },
    regions: {
      remaining: {
        boundary: [
          { seg: ["F", "G"] },
          { seg: ["G", "C"] },
          { seg: ["C", "H"] },
          { seg: ["H", "F"] },
        ],
        fill: "#e5ebf2",
      },
    },
    style: { padding: 24, font_size: 14 },
  };
}

function make(
  height: number,
  top: number,
  left: number,
  width: number,
): ReasoningCase {
  const innerHeight = height - top;
  const remaining = innerHeight * (width - left);
  const removed = height * width - remaining;
  const divisor = gcd(remaining, removed);
  const p = remaining / divisor;
  const q = removed / divisor;
  const coefficient = (p + q) * innerHeight - p * height;
  const dimensions = `$\\overline{\\mathrm{AB}}=x\\,\\mathrm{cm}$라 하면, 남은 직사각형의 가로는 $\\overline{\\mathrm{HC}}=(x-${left})\\,\\mathrm{cm}$이고 세로는 $\\overline{\\mathrm{GC}}=(${height}-${top})\\,\\mathrm{cm}=${innerHeight}\\,\\mathrm{cm}$이다. 따라서 $x>${left}$이다.`;
  const areas = `원래 넓이는 $${height}x$, 남은 넓이는 $${innerHeight}(x-${left})$이다. 잘라 낸 넓이는 원래 넓이에서 남은 넓이를 뺀 값이다. 두 넓이의 단위는 모두 $\\mathrm{cm}^2$이다.`;
  const equation = `잘라 낸 넓이를 $\\frac{${p}}{${q}}$배 하면 남은 넓이가 되므로 $${innerHeight}(x-${left})=\\frac{${p}}{${q}}\\left( ${height}x-${innerHeight}(x-${left}) \\right)$이다. 양변에 $${q}$를 곱하고 정리하면 $${coefficient}x=${(p + q) * innerHeight * left}$이므로 $x=${width}$이다.`;
  const check = `$x=${width}$는 $${left}$보다 크다. 원래 넓이는 $${height * width}\\,\\mathrm{cm}^2$, 남은 넓이는 $${remaining}\\,\\mathrm{cm}^2$이므로 잘라 낸 넓이는 $${height * width}-${remaining}=${removed}$제곱센티미터이다. $${removed}\\times\\frac{${p}}{${q}}=${remaining}$이므로 주어진 넓이 관계도 성립한다.`;
  return {
    parameters: { height, top, left, p, q },
    branch: remaining >= removed ? "남은 넓이가 더 큼" : "남은 넓이가 더 작음",
    content: `그림과 같은 직사각형 $\\mathrm{ABCD}$에서 $\\mathrm{G}$는 변 $\\overline{\\mathrm{BC}}$ 위의 점이고 $\\mathrm{H}$는 변 $\\overline{\\mathrm{CD}}$ 위의 점이다. 두 점은 변의 끝점과 겹치지 않는다. 종이의 일부를 잘라 내어 직사각형 $\\mathrm{FGCH}$만 남겼다. $\\overline{\\mathrm{BC}}=${height}\\,\\mathrm{cm}$, $\\overline{\\mathrm{BG}}=${top}\\,\\mathrm{cm}$, $\\overline{\\mathrm{DH}}=${left}\\,\\mathrm{cm}$이다. 남은 부분의 넓이가 잘라 낸 부분의 넓이의 $\\frac{${p}}{${q}}$배일 때, $\\overline{\\mathrm{AB}}$의 길이와 잘라 낸 부분의 넓이를 구하고, 두 넓이의 관계를 식으로 설명하시오.`,
    figureSpec: drawing(width, height, top, left),
    answer: answer(width, removed),
    steps: [dimensions, areas, equation, check, answer(width, removed)],
    methods: [
      mark(
        dimensions,
        "남은 직사각형의 가로 또는 세로를 바르게 나타냈다.",
        "평행한 반대편 변을 이용하여 남은 부분의 두 길이를 구했다.",
        "원래 직사각형의 한 변을 남은 직사각형의 대응하는 변으로 그대로 사용했다.",
      ),
      mark(
        areas + " " + equation,
        "남은 넓이와 잘라 낸 넓이를 바르게 나타냈다.",
        "잘라 낸 부분을 겹치지 않는 직사각형 두 개로 나누어 그 넓이의 합으로 식을 세웠다.",
        "남은 넓이와 원래 넓이에 주어진 배율을 적용했다.",
      ),
      mark(
        check,
        "넓이 관계 또는 잘라 내고도 길이가 양수라는 조건을 바르게 확인했다.",
        "두 넓이의 합과 비를 각각 구하여 원래 넓이와 주어진 비에 일치함을 확인했다.",
        "넓이비에서 남은 부분과 잘라 낸 부분의 순서를 바꾸었다.",
      ),
    ],
  };
}

function solvePrinted(content: string) {
  const [height, top, left, p, q] = read(content, undefined, prompt).map(
    Number,
  );
  const innerHeight = height - top;
  // The remaining fraction of the original area is p/(p+q).
  const coefficient = innerHeight * (p + q) - height * p;
  const width = (left * innerHeight * (p + q)) / coefficient;
  if (
    top <= 0 ||
    top >= height ||
    left <= 0 ||
    p <= 0 ||
    q <= 0 ||
    coefficient <= 0 ||
    width <= left ||
    !Number.isSafeInteger(width)
  )
    throw Error("잘라 낸 직사각형의 길이와 넓이비를 확인해야 합니다.");
  const remaining = innerHeight * (width - left);
  const removed = (remaining * q) / p;
  return { height, top, left, p, q, width, removed, remaining };
}

export const cornerMat: ReasoningFamily = {
  id: "reasoning-m1-phase2-corner-mat",
  grade: "중1",
  section: "일차방정식의 활용(도형, 농도, 일)",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c2", "m1-03-06-c7"],
  geometryPoints: "ABCDFGH",
  title: "남은 넓이와 잘라 낸 넓이의 비로 원래 길이 찾기",
  insight:
    "안쪽 직사각형과 원래 직사각형의 가로를 하나의 미지수로 표현한다. 한쪽 넓이가 원래 넓이에서 남은 넓이를 뺀 값이라는 조건을 넓이비와 함께 사용한다.",
  cases: [
    make(10, 2, 3, 9),
    make(12, 3, 4, 16),
    make(12, 4, 4, 10),
    make(15, 5, 3, 18),
    make(12, 3, 6, 12),
    make(14, 2, 4, 16),
    make(9, 3, 3, 15),
    make(16, 4, 5, 20),
  ],
  solve(content) {
    const { width, removed } = solvePrinted(content);
    return answer(width, removed);
  },
  methodEvidence(content) {
    const { height, top, left, p, q, width, remaining, removed } =
      solvePrinted(content);
    return [
      [`(x-${left})\\,\\mathrm{cm}`, `(${height}-${top})\\,\\mathrm{cm}`],
      [`${height}x-${height - top}(x-${left})`, `x=${width}`],
      [
        `${height * width}-${remaining}=${removed}`,
        `${removed}\\times\\frac{${p}}{${q}}=${remaining}`,
      ],
    ];
  },
};
