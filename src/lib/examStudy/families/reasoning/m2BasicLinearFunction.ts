import { mark, read, requireCondition } from "./foundations/shared";
import { only, range, response } from "./lessons/shared";
import type { ReasoningFamily } from "./types";

const section = "일차함수의 식 구하기";
const tex = String.raw;
const signed = (n: number) => (n < 0 ? String(n) : `+${n}`);
const factor = (n: number) => (n < 0 ? `(${n})` : String(n));
const equation = (a: number, b: number) => `y=${a}x${signed(b)}`;

function tableAnswer(x: number, a: number, b: number) {
  return `빈칸은 $${x}$이고, 일차함수의 식은 $${equation(a, b)}$이다.`;
}

function readTable(content: string) {
  const [left, right, first, middle, last] = read(
    content,
    /^어떤 일차함수에서 \$x\$가 작은 순서대로 대응하는 값을 표에 적었다\. \$\\begin\{array\}\{c\|rrr\}x&(-?\d+)&\\square&(-?\d+)\\\\ \\hline y&(-?\d+)&(-?\d+)&(-?\d+)\\end\{array\}\$ 빈칸에 들어갈 \$x\$의 값과 이 일차함수의 식을 구하시오\. 가로 간격을 같다고 놓을 수 있는지도 이유와 함께 설명하시오\.$/,
  ).map(Number);
  const width = right - left;
  requireCondition(left < 0 && right > 0 && width < 30 && first !== last);
  const a = (last - first) / width;
  const b = (right * first - left * last) / width;
  const x = only(
    range(left + 1, right - 1).filter(
      (candidate) =>
        (candidate - left) * (last - first) === width * (middle - first),
    ),
  );
  requireCondition(
    Number.isInteger(a) && Number.isInteger(b) && x - left !== right - x,
  );
  return { left, right, first, middle, last, a, b, x };
}

const tableInput: ReasoningFamily = {
  id: "reasoning-m2-basic-linear-unequal-table-input",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "가로 간격이 다른 대응표의 빈칸과 함수 식",
  insight:
    "표 양끝의 두 대응으로 기울기를 정한다. 가운데에 주어진 함숫값의 변화량부터 가로 간격을 거꾸로 구하고, 한 대응을 이용해 절편을 정한다.",
  cases: range(1, 8).flatMap((i) =>
    [-1, 1].flatMap((sign) =>
      [false, true].map((longerFirst) => {
        const left = -(2 + (i % 3));
        const x = 1 + (i % 3);
        const firstWidth = x - left;
        const secondWidth = firstWidth + (longerFirst ? -2 : 2);
        const right = x + secondWidth;
        const a = sign * (2 + (i % 4));
        const b = (longerFirst ? -1 : 1) * (i + 1);
        const first = a * left + b;
        const middle = a * x + b;
        const last = a * right + b;
        const width = right - left;
        const rise = last - first;
        const middleRise = middle - first;
        const table = tex`\begin{array}{c|rrr}x&${left}&\square&${right}\\ \hline y&${first}&${middle}&${last}\end{array}`;
        return {
          parameters: { left, right, first, middle, last },
          branch: longerFirst
            ? "앞 구간의 가로 간격이 더 큼"
            : "뒤 구간의 가로 간격이 더 큼",
          content: tex`어떤 일차함수에서 $x$가 작은 순서대로 대응하는 값을 표에 적었다. $${table}$ 빈칸에 들어갈 $x$의 값과 이 일차함수의 식을 구하시오. 가로 간격을 같다고 놓을 수 있는지도 이유와 함께 설명하시오.`,
          ...response(
            tableAnswer(x, a, b),
            tex`양끝 열에서 $x$의 증가량은 $${right}-${factor(left)}=${width}$이고, 같은 순서로 뺀 $y$의 변화량은 $${last}-${factor(first)}=${rise}$이다.`,
            mark(
              tex`기울기는 $y$의 변화량을 $x$의 증가량으로 나눈 값이므로 $\frac{${rise}}{${width}}=${a}$이다. 첫 열에서 가운데 열까지 $y$의 변화량은 $${middle}-${factor(first)}=${middleRise}$이다.`,
              "양끝 열의 두 변화량으로 기울기를 구하는 식을 바르게 적었다.",
              "양끝 열을 식에 대입하고 두 등식을 빼어 기울기를 구해도 된다.",
              "표의 열 사이에 같은 가로 간격을 가정하고 기울기를 구했다.",
            ),
            tex`기울기가 일정하므로, 가운데 열까지의 $y$의 변화량을 기울기로 나누면 그 구간에서 $x$의 증가량을 얻는다.`,
            mark(
              tex`가운데 열까지의 $x$의 증가량은 $${middleRise}\div ${factor(a)}=${firstWidth}$이다. 빈칸은 $${left}+${firstWidth}=${x}$이고 뒤 구간의 가로 간격은 $${right}-${x}=${secondWidth}$이므로 두 간격은 다르다. $y=${a}x+b$에 첫 열의 값을 넣으면 $${first}=${a}\times ${factor(left)}+b$이므로 $b=${first}-${factor(a * left)}=${b}$이다. $x=${x}$를 넣으면 $${a}\times ${x}${signed(b)}=${middle}$이어서 표와 일치한다.`,
              "가운데 열까지의 가로 간격을 계산했거나, 표의 한 열을 대입하여 절편을 바르게 구했다.",
              "나머지 열이나 뒤 구간의 변화를 사용해 빈칸과 절편을 확인해도 된다.",
              "첫 열의 함숫값을 그대로 절편으로 썼다.",
            ),
            tableAnswer(x, a, b),
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { x, a, b } = readTable(content);
    return tableAnswer(x, a, b);
  },
  methodEvidence(content) {
    const { left, right, first, middle, last, a, b, x } = readTable(content);
    return [
      [tex`\frac{${last - first}}{${right - left}}=${a}`],
      [
        `b=${first}-${factor(a * left)}=${b}`,
        tex`${a}\times ${x}${signed(b)}=${middle}`,
      ],
    ];
  },
};

function sharedAnswer(a: number, b: number) {
  return `둘째 직선의 식은 $${equation(a, b)}$이고, 두 그래프가 $y$축 위에서 만나는 점은 $(0,${b})$이다.`;
}

function readShared(content: string) {
  const [firstSlope, offset, multiplier] = read(
    content,
    /^첫째 일차함수의 그래프는 직선 \$y=(-?\d+)x([+-]\d+)\$이다\. 둘째 일차함수의 그래프는 첫째 그래프와 \$y\$축 위의 같은 점을 지난다\. 같은 \$x\$의 증가량에 대해 둘째의 \$y\$의 변화량은 첫째의 \$y\$의 변화량의 \$(-?\d+)\$배이다\. 둘째 그래프의 식과 두 그래프가 \$y\$축 위에서 만나는 점의 좌표를 구하고, 기울기와 절편을 각각 어떻게 정했는지 설명하시오\.$/,
  ).map(Number);
  requireCondition(
    firstSlope !== 0 && offset !== 0 && Math.abs(multiplier) > 1,
  );
  const firstAt = (x: number) => firstSlope * x + offset;
  const offsetFromMeeting = firstAt(0);
  const secondAtOne =
    offsetFromMeeting + multiplier * (firstAt(1) - firstAt(0));
  return { firstSlope, offset, multiplier, a: secondAtOne - offsetFromMeeting };
}

const sharedAxisPoint: ReasoningFamily = {
  id: "reasoning-m2-basic-linear-shared-axis-scaled-change",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "세로축의 같은 점과 변화량의 배수로 식 구하기",
  insight:
    "세로축 위의 공통점이 절편을 정한다. 같은 가로 증가량에서 두 세로 변화량의 비를 사용해 둘째 기울기를 결정한다.",
  cases: range(1, 8).flatMap((i) =>
    [-1, 1].flatMap((sign) =>
      [-2, 2].map((multiplier) => {
        const firstSlope = sign * (2 + (i % 4));
        const b = (i % 2 === 0 ? -1 : 1) * (i + 1);
        const a = firstSlope * multiplier;
        const scaleEquation = tex`${factor(firstSlope)}\times ${factor(multiplier)}=${a}`;
        return {
          parameters: { firstSlope, b, multiplier },
          branch: multiplier < 0 ? "변화 방향도 바뀜" : "변화 방향은 유지",
          content: tex`첫째 일차함수의 그래프는 직선 $${equation(firstSlope, b)}$이다. 둘째 일차함수의 그래프는 첫째 그래프와 $y$축 위의 같은 점을 지난다. 같은 $x$의 증가량에 대해 둘째의 $y$의 변화량은 첫째의 $y$의 변화량의 $${multiplier}$배이다. 둘째 그래프의 식과 두 그래프가 $y$축 위에서 만나는 점의 좌표를 구하고, 기울기와 절편을 각각 어떻게 정했는지 설명하시오.`,
          ...response(
            sharedAnswer(a, b),
            tex`$y$축 위에서 $x=0$이다. 첫째 식에 $x=0$을 대입하면 $y=${firstSlope}\times 0${signed(b)}=${b}$이다.`,
            mark(
              tex`두 그래프가 $y$축 위의 같은 점을 지나므로 둘째 그래프도 $(0,${b})$을 공통으로 지난다. 따라서 둘째 그래프의 $y$절편은 $${b}$이다.`,
              "첫째 그래프가 세로축과 만나는 점을 찾거나, 두 그래프의 세로 절편이 같음을 설명했다.",
              "첫째 식의 상수항을 읽어 둘째 그래프의 절편을 정해도 된다.",
              "변화량의 배수를 절편에도 곱했다.",
            ),
            tex`$x$가 $1$만큼 증가할 때 첫째의 $y$의 변화량은 기울기와 같은 $${firstSlope}$이다. 둘째의 $y$의 변화량에도 같은 가로 증가량 $1$을 적용한다.`,
            mark(
              tex`주어진 배수를 곱하면 둘째의 $y$의 변화량은 $${scaleEquation}$이다. 가로 증가량이 $1$이므로 둘째 기울기도 $${a}$이다. 둘째 식으로 확인하면 $x=0$일 때 $y=${b}$이고 $x=1$일 때는 $y=${a}${signed(b)}=${a + b}$이다.`,
              "둘째의 세로 변화량을 바르게 계산하거나 그 변화량과 기울기의 관계를 설명했다.",
              "두 그래프에서 같은 양의 가로 증가량을 잡고 세로 변화량의 비를 이용해도 된다.",
              "가로 증가량까지 같은 배수로 바꾸어 두 기울기가 같다고 보았다.",
            ),
            sharedAnswer(a, b),
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { a, offset } = readShared(content);
    return sharedAnswer(a, offset);
  },
  methodEvidence(content) {
    const { a, firstSlope, offset, multiplier } = readShared(content);
    return [
      [`$(0,${offset})$`],
      [tex`${factor(firstSlope)}\times ${factor(multiplier)}=${a}`],
    ];
  },
};

export const m2BasicLinearFunction = [tableInput, sharedAxisPoint];
