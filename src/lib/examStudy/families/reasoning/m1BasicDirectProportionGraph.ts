import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { coefficient, factor, ratio } from "./m2Depth/shared";
import type { ReasoningFamily } from "./types";

const section = "정비례 관계 y=ax의 그래프";
const tex = String.raw;
const P = tex`\mathrm{P}`;
const Q = tex`\mathrm{Q}`;

type Verdict = "valid" | "origin" | "ratio" | "zero";

function verdict(left: number, origin: number, right: number): Verdict {
  if (origin !== 0) return "origin";
  if (left !== right) return "ratio";
  return left === 0 ? "zero" : "valid";
}

function tableAnswer(kind: Verdict, a: number) {
  const failure = {
    origin: "가로 좌표가 영일 때 세로 좌표도 영이어야 한다.",
    ratio:
      "가로 좌표가 영이 아닌 두 기록에서 세로 좌표를 가로 좌표로 나눈 값이 서로 다르다.",
    zero: tex`일정한 비율이 영이어서 정비례 관계식의 조건 $a\ne0$을 만족하지 않는다.`,
  };
  if (kind === "valid")
    return `세 점을 모두 지나는 정비례 그래프의 식은 $y=${coefficient(a)}x$이다.`;
  return `세 점을 모두 지나는 정비례 그래프는 없다. ${failure[kind]}`;
}

function readTable(content: string) {
  const [leftX, rightX, leftY, originY, rightY] = read(
    content,
    /^좌표평면에 찍은 세 점의 좌표를 표에 기록했다\. \$\\begin\{array\}\{c\|rrr\}x&(-\d+)&0&(\d+)\\\\ \\hline y&(-?\d+)&(-?\d+)&(-?\d+)\\end\{array\}\$ 세 점을 모두 지나는 정비례 그래프가 있는지 판단하시오\. 가로 좌표가 영이 아닌 두 기록의 비율과 가로 좌표가 영인 기록을 각각 확인하시오\. 그 그래프가 있으면 관계식을 쓰고, 없으면 맞지 않는 조건을 설명하시오\.$/,
  ).map(Number);
  requireCondition(leftX < 0 && rightX > 0);
  const leftRatio = leftY / leftX;
  const rightRatio = rightY / rightX;
  requireCondition(Number.isInteger(leftRatio) && Number.isInteger(rightRatio));
  const kind = verdict(leftRatio, originY, rightRatio);
  return { leftRatio, rightRatio, originY, kind };
}

const explainOriginRecord: ReasoningFamily = {
  id: "reasoning-m1-basic-direct-proportion-origin-record",
  grade: "중1",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "원점 기록과 두 비율로 정비례 판단하기",
  insight:
    "가로 좌표가 영이 아닌 두 점에서는 세로 좌표와 가로 좌표의 비율을 비교하고, 가로 좌표가 영인 점은 원점과 일치하는지 확인한다.",
  cases: range(1, 16).flatMap((i) =>
    [-1, 1].map((sign) => {
      const a = i % 4 === 3 ? 0 : sign * (2 + (i % 3));
      const left = -(i + 1);
      const right = i + (sign < 0 ? 5 : 2);
      const origin = i % 4 === 1 ? sign * (2 + (i % 3)) : 0;
      const other = i % 4 === 2 ? a + sign : a;
      const leftY = left * a;
      const rightY = right * other;
      const kind = verdict(a, origin, other);
      const branches = {
        valid: "원점과 같은 비율을 만족",
        origin: "가로 좌표가 영인 기록에서 어긋남",
        ratio: "두 비율이 서로 다름",
        zero: "두 비율이 모두 영",
      };
      const table = tex`\begin{array}{c|rrr}x&${left}&0&${right}\\ \hline y&${leftY}&${origin}&${rightY}\end{array}`;
      const answer = tableAnswer(kind, a);
      const ratioReason =
        kind === "ratio"
          ? "두 몫이 서로 다르다."
          : kind === "zero"
            ? "두 몫은 같지만 모두 영이다."
            : "두 몫은 같고 영이 아니다.";
      return {
        parameters: { left, right, leftY, origin, rightY },
        branch: branches[kind],
        content: `좌표평면에 찍은 세 점의 좌표를 표에 기록했다. $${table}$ 세 점을 모두 지나는 정비례 그래프가 있는지 판단하시오. 가로 좌표가 영이 아닌 두 기록의 비율과 가로 좌표가 영인 기록을 각각 확인하시오. 그 그래프가 있으면 관계식을 쓰고, 없으면 맞지 않는 조건을 설명하시오.`,
        ...response(
          answer,
          tex`정비례 관계는 $y=ax\,(a\ne0)$ 꼴이다. $x\ne0$인 점에서는 몫 $y\div x$가 일정하고 영이 아니어야 하며, $x=0$일 때는 $y=0$이어야 한다.`,
          mark(
            tex`가로 좌표가 영이 아닌 기록에서 몫을 구하면 $${factor(leftY)}\div${factor(left)}=${a}$, $${factor(rightY)}\div${right}=${other}$이다. ${ratioReason}`,
            "가로 좌표가 영이 아닌 두 기록 중 하나의 비율을 바르게 구했다.",
            "한 기록으로 정한 비례상수를 다른 기록에 곱해 세로 좌표를 비교해도 된다.",
            "가로 좌표에서 세로 좌표를 빼거나 영으로 나누었다.",
          ),
          mark(
            `관계식에 $x=0$을 대입하면 $y=a\\times0=0$이므로 원점을 지나야 한다. 가운데 기록은 $(0,${origin})$이므로 ${origin === 0 ? "원점 조건에 맞는다." : "원점 조건에 맞지 않는다."}`,
            "정비례 그래프가 원점을 지난다고 쓰거나 가운데 기록이 원점인지 판정했다.",
            "가로 좌표가 영이면 비례상수와 관계없이 세로 좌표가 영임을 설명해도 된다.",
            "가로 좌표가 영인 점은 세로 좌표에 관계없이 원점이라고 보았다.",
          ),
          kind === "valid"
            ? `식 $y=${coefficient(a)}x$에 표의 세 가로 좌표를 넣으면 세로 좌표가 각각 $${leftY}$, $0$, $${rightY}$가 되어 세 점을 모두 지난다.`
            : "세 점을 모두 지나려면 두 조건을 동시에 만족해야 한다.",
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { kind, leftRatio } = readTable(content);
    return tableAnswer(kind, leftRatio);
  },
  methodEvidence(content) {
    const { leftRatio, rightRatio, originY } = readTable(content);
    return [
      [`=${leftRatio}$`, `=${rightRatio}$`],
      [`(0,${originY})`, "원점"],
    ];
  },
};

function coordinateAnswer(x: number, y: number) {
  return `점 $${Q}$의 좌표는 $(${x},${y})$이다.`;
}

function readSpan(content: string) {
  const [x, y, span] = read(
    content,
    /^정비례 그래프 위에 점 \$\\mathrm\{P\}\$와 점 \$\\mathrm\{Q\}\$가 있다\. 점 \$\\mathrm\{P\}\$의 좌표는 \$\((-?\d+),(-?\d+)\)\$이다\. 두 점은 \$y\$축을 사이에 두고 서로 반대쪽에 있다\. 두 점의 가로 좌표의 차의 절댓값은 \$(\d+)\$이다\. 점 \$\\mathrm\{Q\}\$의 좌표를 구하시오\. 가로 좌표의 부호를 정한 근거와 가로 좌표의 배율을 세로 좌표에도 적용할 수 있는 이유를 설명하시오\.$/,
  ).map(Number);
  requireCondition(x !== 0 && y !== 0 && span > Math.abs(x));
  const qx = x > 0 ? x - span : x + span;
  const qy = (qx * y) / x;
  requireCondition(Number.isInteger(qy));
  return { x, y, span, qx, qy };
}

const signedHorizontalSpan: ReasoningFamily = {
  id: "reasoning-m1-basic-direct-proportion-signed-horizontal-span",
  grade: "중1",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "세로축 양쪽의 가로 간격으로 다른 점의 좌표 구하기",
  insight:
    "세로축 양쪽에 있다는 조건으로 반대 부호인 가로 좌표를 복원한다. 부호를 포함한 가로 좌표의 배율은 세로 좌표에도 그대로 적용된다.",
  cases: range(1, 16).flatMap((i) =>
    [-1, 1].map((sign) => {
      const unit = 2 + (i % 2);
      const parts = i % 3 === 0 ? 5 : 3;
      const x = sign * 2 * unit;
      const qx = -sign * parts * unit;
      const base = (i % 4 < 2 ? 1 : -1) * (i + 1);
      const y = sign * 2 * base;
      const qy = -sign * parts * base;
      const span = Math.abs(qx - x);
      const scale = ratio(qx, x);
      const answer = coordinateAnswer(qx, qy);
      return {
        parameters: { x, y, span },
        branch:
          sign < 0 ? "다른 점이 세로축의 오른쪽" : "다른 점이 세로축의 왼쪽",
        content: `정비례 그래프 위에 점 $${P}$와 점 $${Q}$가 있다. 점 $${P}$의 좌표는 $(${x},${y})$이다. 두 점은 $y$축을 사이에 두고 서로 반대쪽에 있다. 두 점의 가로 좌표의 차의 절댓값은 $${span}$이다. 점 $${Q}$의 좌표를 구하시오. 가로 좌표의 부호를 정한 근거와 가로 좌표의 배율을 세로 좌표에도 적용할 수 있는 이유를 설명하시오.`,
        ...response(
          answer,
          `점 $${P}$의 가로 좌표는 $${x}$이므로 세로축의 ${x > 0 ? "오른쪽" : "왼쪽"}에 있다. 점 $${Q}$는 세로축을 사이에 두고 반대쪽에 있으므로 가로 좌표가 ${x > 0 ? "음수" : "양수"}이다.`,
          mark(
            `두 점이 세로축의 반대쪽에 있으므로 가로 좌표의 차의 절댓값은 각 점에서 세로축까지의 거리의 합이다. 점 $${P}$에서 세로축까지의 거리가 $${Math.abs(x)}$이므로 점 $${Q}$에서 세로축까지의 거리는 $${span}-${Math.abs(x)}=${Math.abs(qx)}$이다. 따라서 점 $${Q}$의 가로 좌표는 $x=${qx}$이다.`,
            "다른 점의 가로 좌표 부호를 바르게 정했거나 세로축까지의 거리를 바르게 구했다.",
            "왼쪽 점과 오른쪽 점을 구별하고 가로 좌표의 차로 바로 계산해도 된다.",
            "두 점이 세로축의 같은 쪽에 있는 것처럼 계산했다.",
          ),
          mark(
            tex`점 $${P}$에서 점 $${Q}$로 갈 때 가로 좌표의 배율은 $${factor(qx)}\div${factor(x)}=${scale}$이다. 같은 정비례 그래프에서는 $y=ax$로 같은 $a$를 사용하므로 가로 좌표에 어떤 수를 곱하면 세로 좌표에도 같은 수가 곱해진다. 따라서 점 $${Q}$의 세로 좌표는 $${factor(y)}\times\left(${scale}\right)=${qy}$이다.`,
            "부호를 포함한 가로 좌표의 배율을 바르게 구했거나, 동일한 비례상수로 세로 좌표를 바르게 구했다.",
            "점의 좌표에서 비례상수를 구한 뒤 다른 점의 가로 좌표를 대입해도 된다.",
            "가로 좌표의 배율에서 음의 부호를 빼고 곱했다.",
          ),
          tex`두 점은 실제로 세로축의 반대쪽에 있고 가로 좌표의 차의 절댓값은 $${Math.abs(qx)}+${Math.abs(x)}=${span}$이다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { qx, qy } = readSpan(content);
    return coordinateAnswer(qx, qy);
  },
  methodEvidence(content) {
    const { x, span, qx, qy } = readSpan(content);
    return [
      [`${span}-${Math.abs(x)}=${Math.abs(qx)}`, `x=${qx}`],
      [`=${ratio(qx, x)}$`, `=${qy}$`],
    ];
  },
};

export const m1BasicDirectProportionGraph = [
  explainOriginRecord,
  signedHorizontalSpan,
];
