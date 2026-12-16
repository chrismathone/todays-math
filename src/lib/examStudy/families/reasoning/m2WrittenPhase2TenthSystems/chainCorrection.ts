import {
  mark,
  only,
  read,
  requireCondition,
  written,
} from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";

const locations = ["왼쪽", "오른쪽"] as const;
type Location = (typeof locations)[number];
const caseText = (place: Location, h: number, x: number, y: number) =>
  `${place} 식의 최솟값은 $${h}$이고 그때 해는 $(${x},${y})$이다.`;
const verdict = (place: Location) =>
  `${place} 식에 더할 때 필요한 수가 더 작다.`;

function make(a: number, b: number, s: number, c: number) {
  const period = a + b + 1;
  const base = c + b * s;
  const r = base % period;
  const [left, right] = locations.map((place, i) => {
    const step = i === 0 ? a : 1;
    const h = range(1, period).find((n) => (base + step * n) % period === 0)!;
    const t = (base + step * h) / period;
    const x = a * (t - (i === 0 ? h : 0));
    const y = b * (t - s);
    return { place, h, t, x, y, statement: caseText(place, h, x, y) };
  });
  const winner = left.h < right.h ? left.place : right.place;
  const answer = `${left.statement} ${right.statement} ${verdict(winner)}`;
  return {
    parameters: { a, b, s, c },
    branch: `${winner} 식에 더하는 수가 더 작음`,
    content: `세 식 $\\frac{x}{${a}}$, $\\frac{y}{${b}}+${s}$, $${c}-x-y$가 차례로 놓여 있다. 가운데 식은 그대로 두고, 왼쪽이나 오른쪽 중 한 식에만 양의 정수 $h$를 더한다. 이렇게 바꾼 세 식의 값이 모두 같아지고 $x$, $y$가 모두 자연수가 되어야 한다. 왼쪽에 더하는 경우와 오른쪽에 더하는 경우 각각에서 가능한 가장 작은 $h$와 그때의 해 $(x,y)$를 구하고, 어느 쪽에서 더 작은 수가 필요한지 설명하시오.`,
    ...response(
      answer,
      "보정할 식의 위치에 따라 좌표를 공통값으로 나타내는 식이 달라진다.",
      `세 식의 공통값을 $t$라 한다. 오른쪽 식은 그대로 두어도, 정수 $h$를 더해도 자연수인 $x$, $y$에 대해 정수이다. 따라서 두 경우 모두 $t$가 정수여야 한다. 가운데 식에서 $t=\\frac{y}{${b}}+${s}$이므로 $y=${b}(t-${s})$이다.`,
      mark(
        `왼쪽에 더하면 $\\frac{x}{${a}}+h=t$이므로 $x=${a}(t-h)$이다. 이 식과 가운데 식에서 얻은 $y$를 $t=${c}-x-y$에 대입하여 $t=${c}-${a}(t-h)-${b}(t-${s})$를 얻는다. $t$가 있는 항을 모으면 $${period}t=${base}+${a}h$이다. $${base}$를 $${period}$로 나눈 나머지는 $${r}$이다. 따라서 $t$가 정수이려면 $${r}+${a}h$가 $${period}$의 배수여야 한다.`,
        "왼쪽에 더할 경우 공통값으로 $x$와 $y$를 나타냈다.",
        "왼쪽과 가운데, 가운데와 오른쪽을 각각 같게 놓고 소거해도 된다.",
        "왼쪽에 더한 수가 $x$의 분자에 그대로 들어간다고 판단했다.",
      ),
      mark(
        `$h$가 $1$부터 $${left.h}$까지 $1$씩 늘면 $${r}+${a}h$는 차례로 $${range(
          1,
          left.h,
        )
          .map((h) => r + a * h)
          .join(
            ",",
          )}$이다. 그중 처음으로 $${period}$의 배수가 되는 값은 $${r + a * left.h}$이므로 $h=${left.h}$보다 작은 양의 정수는 불가능하다. 이때 $t=(${base}+${a}\\times ${left.h})\\div ${period}=${left.t}$이다. $x=${a}(${left.t}-${left.h})=${left.x}$, $y=${b}(${left.t}-${s})=${left.y}$로 모두 자연수이다. 이 좌표에서 바꾼 세 식의 값은 모두 $${left.t}$이다. ${left.statement}`,
        "왼쪽의 정수 조건에 맞는 최소 후보를 찾거나 그 후보의 해를 구했다.",
        "왼쪽 식을 보정한 연립방정식을 $h=1$부터 풀어 최초의 자연수 해를 찾아도 된다.",
        "정수인 공통값을 찾고도 두 좌표가 자연수인지 확인하지 않았다.",
      ),
      mark(
        `오른쪽에 더하면 $x=${a}t$, $y=${b}(t-${s})$이다. 이를 $t=${c}-x-y+h$에 넣으면 $t=${c}-${a}t-${b}(t-${s})+h$이다. 정리하면 $${period}t=${base}+h$이다. $${base}$의 나머지가 $${r}$이므로 다음 배수까지 $${period}-${r}=${right.h}$를 더해야 한다. 이때 $t=(${base}+${right.h})\\div ${period}=${right.t}$이고 $x=${a}\\times ${right.t}=${right.x}$, $y=${b}(${right.t}-${s})=${right.y}$로 두 값이 자연수이다. 바꾼 세 식의 값은 모두 $${right.t}$이다. ${right.statement} 두 최솟값 $${left.h}$, $${right.h}$를 비교하면 ${verdict(winner)}`,
        "오른쪽에 더할 경우 공통값의 정수 조건부터 구했다.",
        "다음 배수까지의 차를 구하는 대신 $h$가 작은 경우부터 오른쪽을 보정해도 된다.",
        "왼쪽과 오른쪽에 같은 수를 더해야 한다고 판단했다.",
      ),
    ),
  };
}

export const chainCorrection = written({
  id: "reasoning-m2-lower-system-chain-correction",
  grade: "중2",
  section: "여러 가지 연립방정식의 풀이",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m2-03-02-c2", "m2-03-01-c8"],
  title: "세 식을 같게 만드는 양 끝의 최소 보정 비교",
  insight:
    "보정하는 위치에 따라 공통값에 대한 보정량의 계수가 달라진다. 각 위치에서 자연수 해를 만드는 가장 작은 보정량을 구한다.",
  cases: [
    make(2, 4, 1, 36),
    make(3, 4, 2, 37),
    make(2, 6, 3, 37),
    make(4, 6, 1, 40),
    make(2, 4, 1, 35),
    make(3, 4, 2, 35),
    make(2, 6, 3, 35),
    make(4, 6, 1, 37),
  ],
  inspect(content) {
    const [a, b, s, c] = read(
      content,
      /^세 식 \$\\frac\{x\}\{(\d+)\}\$, \$\\frac\{y\}\{(\d+)\}\+(\d+)\$, \$(\d+)-x-y\$가 차례로 놓여 있다\. 가운데 식은 그대로 두고, 왼쪽이나 오른쪽 중 한 식에만 양의 정수 \$h\$(?:를|을) 더한다\. 이렇게 바꾼 세 식의 값이 모두 같아지고 \$x\$, \$y\$가 모두 자연수가 되어야 한다\. 왼쪽에 더하는 경우와 오른쪽에 더하는 경우 각각에서 가능한 가장 작은 \$h\$와 그때의 해 \$\(x,y\)\$(?:를|을) 구하고, 어느 쪽에서 더 작은 수가 필요한지 설명하시오\.$/,
    ).map(Number);
    requireCondition(a > 1 && b > 1 && c < 60);
    // With h no larger than this bound, c+h bounds each positive coordinate.
    // Both minima must be witnessed inside the checked range.
    const bound = a + b + 1;
    const points = range(1, c + bound);
    const results = locations.map((place, i) => {
      const candidates = points.flatMap((x) =>
        points.flatMap((y) => {
          const middle = y / b + s;
          const right = c - x - y;
          const left = x / a;
          const fixedPairMatches = i === 0 ? middle === right : left === middle;
          const h = i === 0 ? middle - left : middle - right;
          return fixedPairMatches && Number.isInteger(h) && h >= 1 && h <= bound
            ? [{ h, x, y }]
            : [];
        }),
      );
      const smallest = Math.min(...candidates.map(({ h }) => h));
      const { h, x, y } = only(
        candidates.filter((item) => item.h === smallest),
      );
      return { place, h, statement: caseText(place, h, x, y) };
    });
    const [left, right] = results;
    requireCondition(left.h !== right.h);
    const final = verdict(left.h < right.h ? left.place : right.place);
    return proof(
      `${left.statement} ${right.statement} ${final}`,
      `$${bound}t=${c + b * s}+${a}h$`,
      left.statement,
      [right.statement, final],
    );
  },
});
