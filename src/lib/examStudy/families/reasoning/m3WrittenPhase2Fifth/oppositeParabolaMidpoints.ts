import {
  fraction,
  polynomialTex,
  tex,
} from "@/lib/examStudy/reinforcementMath";
import { mark, read, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { signed } from "../m3Reach/shared";

function result(slope: number, twiceIntercept: number, level: number) {
  const equation = `$y=${polynomialTex([fraction(twiceIntercept, 2), fraction(slope)])}$`;
  const crossing =
    slope === 0 ? null : tex(fraction(2 * level - twiceIntercept, 2 * slope));
  const conclusion =
    crossing !== null
      ? `직선 $y=${level}$ 위에 찍히는 점은 $(${crossing},${level})$ 하나이다.`
      : 2 * level === twiceIntercept
        ? `직선 $y=${level}$ 위의 모든 점이 찍힌다.`
        : `직선 $y=${level}$ 위에 찍히는 점은 없다.`;
  return {
    equation,
    conclusion,
    answer: `찍히는 점의 그래프의 식은 ${equation}이다. ${conclusion}`,
  };
}

function make(
  a: number,
  p: number,
  q: number,
  r: number,
  s: number,
  d: number,
  level: number,
) {
  const u = p + d;
  const v = r - d;
  const slope = a * (v - u);
  const twiceIntercept = a * (u ** 2 - v ** 2) + q + s;
  const { equation, conclusion, answer } = result(slope, twiceIntercept, level);
  const square = (axis: number) =>
    axis === 0 ? "x^2" : `(x${signed(-axis)})^2`;
  return {
    parameters: { a, p, q, r, s, d, level },
    branch:
      slope !== 0
        ? "한 점이 찍힘"
        : 2 * level === twiceIntercept
          ? "모든 점이 찍힘"
          : "찍히는 점 없음",
    content: `함수 $f(x)=${a}(x-${p})^2+${q}$와 $g(x)=-${a}(x-${r})^2+${s}$를 생각한다. 함수 $f$의 입력보다 $${2 * d}$만큼 큰 수를 함수 $g$에 넣는다. 두 입력의 평균을 가로 좌표로, 두 함숫값의 평균을 세로 좌표로 하는 점을 찍는다. 함수 $f$의 입력이 모든 실수를 움직일 때 찍히는 점의 그래프의 식을 구하시오. 그중 직선 $y=${level}$ 위에 찍히는 점을 모두 설명하시오.`,
    ...response(
      answer,
      "가로 좌표가 정해지면 입력의 평균과 간격이 모두 정해진다.",
      mark(
        `평균 입력을 $x$라 하면 두 함수의 입력은 각각 $x-${d}$와 $x+${d}$이다. 함수 $f$의 입력이 모든 실수를 움직이므로 평균 입력 $x$도 모든 실수를 움직인다.`,
        "평균 입력과 각 입력의 차가 처음 간격의 절반임을 설명했으나 두 입력을 모두 쓰지 못했다.",
        "함수 $f$의 입력을 $t$로 두고 먼저 평균 입력을 구해도 된다.",
        "두 입력의 차 전체를 평균 입력에 더하거나 빼었다.",
      ),
      mark(
        `점의 $y$좌표는 두 함숫값의 평균이므로 $y=\\frac{${a}(${square(u)}-${square(v)})+${q + s}}{2}$이다. 두 제곱식을 빼면 이차항이 소거되므로 정리한 식은 ${equation}이다.`,
        "두 입력에서 구한 함숫값의 평균을 식으로 세웠으나 이차항의 소거나 남는 항을 계산하지 못했다.",
        "두 제곱의 차를 합과 차의 곱으로 바꾸어 점의 높이를 정리해도 된다.",
        "두 함수에 같은 입력 $x$를 넣고 함숫값을 평균 냈다.",
      ),
      `평균 입력마다 두 입력이 하나씩 정해진다. 따라서 방정식 ${equation}을 만족하는 모든 점을 찍을 수 있다.`,
      mark(
        `${slope === 0 ? `찍히는 점의 높이는 항상 $${tex(fraction(twiceIntercept, 2))}$이다.` : `그래프의 식에 $y=${level}$을 대입하면 $x$에 대한 일차방정식이 되어 해가 하나이다.`} ${conclusion}`,
        "찍히는 점의 높이와 직선의 높이를 비교했으나 해당하는 점을 모두 제시하지 못했다.",
        "찍히는 점이 이루는 직선과 주어진 수평선이 교차하는지, 평행한지, 일치하는지 판단해도 된다.",
        "찍히는 점의 높이가 일정할 때에도 수평선 위의 점이 꼭 하나라고 보았다.",
      ),
    ),
  };
}

export const oppositeParabolaMidpoints = written({
  id: "reasoning-m3-lower-graph-opposite-parabola-midpoints",
  grade: "중3",
  section: "이차함수와 그래프",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-04-01-c3", "m3-02-01-c2", "m2-04-02-c4"],
  title: "두 포물선의 평균 입력과 평균 출력이 그리는 그래프 구하기",
  insight:
    "평균 입력에서 원래의 두 입력을 복원한다. 서로 반대인 계수를 이용해 평균 출력의 제곱항을 없애고 주어진 수평선 위에 찍히는 점을 구한다.",
  cases: [
    [2, 2, 5, 9, 7, 2, 8],
    [3, 4, 2, 2, 5, 3, 7],
    [2, 1, 4, 3, 8, 1, 6],
    [4, 2, 3, 6, 7, 2, 9],
    [3, 3, 9, 7, 5, 2, 7],
    [2, 2, 4, 8, 9, 3, 6],
    [5, 1, 4, 8, 6, 1, 5],
    [3, 5, 2, 1, 6, 2, 3],
  ].map(([a, p, q, r, s, d, level]) => make(a, p, q, r, s, d, level)),
  inspect(content) {
    const [a, p, q, otherA, r, s, gap, level] = read(
      content,
      /^함수 \$f\(x\)=(\d+)\(x-(\d+)\)\^2\+(\d+)\$(?:와|과) \$g\(x\)=-(\d+)\(x-(\d+)\)\^2\+(\d+)\$(?:를|을) 생각한다\. 함수 \$f\$의 입력보다 \$(\d+)\$만큼 큰 수를 함수 \$g\$에 넣는다\. 두 입력의 평균을 가로 좌표로, 두 함숫값의 평균을 세로 좌표로 하는 점을 찍는다\. 함수 \$f\$의 입력이 모든 실수를 움직일 때 찍히는 점의 그래프의 식을 구하시오\. 그중 직선 \$y=(\d+)\$ 위에 찍히는 점을 모두 설명하시오\.$/,
    ).map(Number);
    requireCondition(a === otherA && gap > 0 && gap % 2 === 0);
    const d = gap / 2;
    const twiceHeight = (x: number) =>
      a * (x - d - p) ** 2 + q - a * (x + d - r) ** 2 + s;
    const { equation, conclusion, answer } = result(
      (twiceHeight(1) - twiceHeight(0)) / 2,
      twiceHeight(0),
      level,
    );
    return proof(answer, [`$x-${d}$`, `$x+${d}$`], equation, conclusion);
  },
});
