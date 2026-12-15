import { mark, read, requireCondition } from "./foundations/shared";
import { only, range, response } from "./lessons/shared";
import { factor, signed } from "./m2Depth/shared";
import type { ReasoningFamily } from "./types";

const section = "일차함수의 그래프와 연립방정식의 해";
const tex = String.raw;
const names = [tex`\mathrm{P}`, tex`\mathrm{Q}`, tex`\mathrm{R}`];
type Point = { x: number; y: number };

function pointName(index: number) {
  return names[index]!;
}

function pointRecord(point: Point, index: number) {
  return `$${pointName(index)}(${point.x},${point.y})$`;
}

function checkAnswer(point: Point, index: number) {
  return `교점은 점 $${pointName(index)}$이고, 공통해는 $(x,y)=(${point.x},${point.y})$이다.`;
}

function readRecords(content: string) {
  const [m, u, n, v, xP, yP, xQ, yQ, xR, yR] = read(
    content,
    /^첫째 직선의 방정식은 \$(\d+)x\+y=(-?\d+)\$이고, 둘째 직선의 방정식은 \$(\d+)x-y=(-?\d+)\$이다\. 두 직선의 그래프를 그린 뒤 교점으로 기록한 후보는 \$\\mathrm\{P\}\((-?\d+),(-?\d+)\)\$, \$\\mathrm\{Q\}\((-?\d+),(-?\d+)\)\$, \$\\mathrm\{R\}\((-?\d+),(-?\d+)\)\$이다\. 각 후보가 어느 직선 위에 있는지 두 식에 좌표를 각각 대입하여 확인하시오\. 두 직선의 교점과 두 식의 공통해를 쓰시오\.$/,
  ).map(Number);
  requireCondition(m > 0 && n > 0);
  const records = [
    { x: xP, y: yP },
    { x: xQ, y: yQ },
    { x: xR, y: yR },
  ];
  const first = records.map(({ x, y }) => m * x + y);
  const second = records.map(({ x, y }) => n * x - y);
  const answerIndex = only(
    [0, 1, 2].filter((i) => first[i] === u && second[i] === v),
  );
  return { records, first, second, answerIndex };
}

const checkPointRecords: ReasoningFamily = {
  id: "reasoning-m2-basic-graph-system-point-records",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "교점 기록을 두 직선에 대입해 확인하기",
  insight:
    "한 직선 위에 있는 점에도 그 식을 만족하는 좌표가 있을 수 있다. 두 식에 같은 순서쌍을 넣어 모두 만족하는 기록을 교점으로 판정한다.",
  cases: range(1, 16).flatMap((i) =>
    [-1, 1].map((direction) => {
      const m = 2 + (i % 3);
      const n = 2 + (i % 2);
      const x = (i % 3 === 0 ? -1 : 1) * (1 + (i % 5));
      const y = (i % 4 < 2 ? -1 : 1) * (2 + (i % 7));
      const u = m * x + y;
      const v = n * x - y;
      const common = { x, y };
      const step = direction * (1 + (i % 2));
      const points = [
        common,
        { x: x + step, y: y - m * step },
        { x: x + step, y: y + n * step },
      ];
      const offset = (i + Number(direction > 0)) % 3;
      const records = points.map((_, index) => points[(index + offset) % 3]!);
      const commonIndex = records.indexOf(common);
      const onlyFirst = records.indexOf(points[1]);
      const onlySecond = records.indexOf(points[2]);
      const firstValues = records.map(
        ({ x, y }) => tex`${m}\times${factor(x)}${signed(y)}=${m * x + y}`,
      );
      const secondValues = records.map(
        ({ x, y }) => tex`${n}\times${factor(x)}-${factor(y)}=${n * x - y}`,
      );
      const readValues = (values: string[]) =>
        values
          .map((value, index) => `점 $${pointName(index)}$에서 $${value}$`)
          .join(", ");
      const answer = checkAnswer(common, commonIndex);
      const [p, q, r] = records;
      return {
        parameters: {
          m,
          n,
          u,
          v,
          xP: p.x,
          yP: p.y,
          xQ: q.x,
          yQ: q.y,
          xR: r.x,
          yR: r.y,
        },
        branch:
          direction < 0
            ? "한 직선에만 속한 후보가 교점의 왼쪽"
            : "한 직선에만 속한 후보가 교점의 오른쪽",
        content: `첫째 직선의 방정식은 $${m}x+y=${u}$이고, 둘째 직선의 방정식은 $${n}x-y=${v}$이다. 두 직선의 그래프를 그린 뒤 교점으로 기록한 후보는 ${records.map(pointRecord).join(", ")}이다. 각 후보가 어느 직선 위에 있는지 두 식에 좌표를 각각 대입하여 확인하시오. 두 직선의 교점과 두 식의 공통해를 쓰시오.`,
        ...response(
          answer,
          "점의 좌표를 직선의 방정식에 대입했을 때 등식이 성립하면 그 점은 그 직선 위에 있다.",
          mark(
            `첫째 식의 좌변은 ${readValues(firstValues)}이다. 첫째 식의 우변은 $${u}$이므로 점 $${pointName(commonIndex)}$과 점 $${pointName(onlyFirst)}$이 첫째 직선 위에 있다.`,
            "한 후보의 두 좌표를 첫째 식에 대입해 직선 위에 있는지 바르게 판정했다.",
            "첫째 식을 세로 좌표에 대해 정리한 뒤 후보의 세로 좌표와 비교해도 된다.",
            "가로 좌표만 대입하거나 두 좌표의 순서를 바꾸었다.",
          ),
          mark(
            `둘째 식의 좌변은 ${readValues(secondValues)}이다. 둘째 식의 우변은 $${v}$이므로 점 $${pointName(commonIndex)}$과 점 $${pointName(onlySecond)}$이 둘째 직선 위에 있다.`,
            "한 후보의 두 좌표를 둘째 식에 대입해 직선 위에 있는지 바르게 판정했다.",
            "둘째 식을 세로 좌표에 대해 정리한 뒤 후보의 세로 좌표와 비교해도 된다.",
            "세로 좌표 앞의 빼기 부호를 적용하지 않았다.",
          ),
          `두 직선 위에 동시에 있는 점 $${pointName(commonIndex)}$의 좌표가 두 식을 함께 만족한다. 두 직선의 기울기가 $${-m}$과 $${n}$으로 서로 달라 교점은 한 개이다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { records, answerIndex } = readRecords(content);
    return checkAnswer(records[answerIndex]!, answerIndex);
  },
  methodEvidence(content) {
    const { first, second } = readRecords(content);
    return [
      first.map((value) => `=${value}$`),
      second.map((value) => `=${value}$`),
    ];
  },
};

function axisAnswer(y: number, u: number, v: number) {
  return `공통해는 $(x,y)=(0,${y})$이고, 두 우변은 $a=${u}$, $b=${v}$이다.`;
}

function readAxis(content: string) {
  const [m, p, n, q, total] = read(
    content,
    /^두 일차방정식 \$(\d+)x\+(\d+)y=a\$와 \$-(\d+)x\+(\d+)y=b\$의 그래프가 \$y\$축 위에서 만난다\. 두 방정식의 우변에 적힌 수의 합은 \$a\+b=(-?\d+)\$이다\. 교점이 \$y\$축 위에 있다는 사실을 이용해 두 식의 공통해와 \$a,b\$의 값을 구하시오\.$/,
  ).map(Number);
  requireCondition(m > 0 && p > 0 && n > 0 && q > 0 && p !== q);
  const y = only(range(-20, 20).filter((y) => p * y + q * y === total));
  return { p, q, total, y };
}

const recoverFromAxis = {
  id: "reasoning-m2-basic-graph-system-axis-and-sum",
  grade: "중2",
  section,
  difficulty: "기본",
  directSelectionOnly: true,
  title: "세로축 위의 교점과 두 우변의 합으로 공통해 구하기",
  insight:
    "세로축 위에서 만난다면 공통해의 가로 좌표는 영이다. 두 우변을 같은 세로 좌표로 나타내고 주어진 합을 이용해 공통해와 각 우변을 구한다.",
  cases: range(1, 16).flatMap((i) =>
    [-1, 1].map((sign) => {
      const m = 2 + (i % 4);
      const n = 2 + (i % 3);
      const p = 2 + (i % 2);
      const q = p + 1 + (i % 3);
      const y = sign * (1 + (i % 8));
      const u = p * y;
      const v = q * y;
      const total = u + v;
      const answer = axisAnswer(y, u, v);
      return {
        parameters: { m, p, n, q, total },
        branch: sign < 0 ? "교점이 원점 아래" : "교점이 원점 위",
        content: `두 일차방정식 $${m}x+${p}y=a$와 $-${n}x+${q}y=b$의 그래프가 $y$축 위에서 만난다. 두 방정식의 우변에 적힌 수의 합은 $a+b=${total}$이다. 교점이 $y$축 위에 있다는 사실을 이용해 두 식의 공통해와 $a,b$의 값을 구하시오.`,
        ...response(
          answer,
          "직선의 교점은 두 일차방정식을 함께 만족하는 점이다. 세로축 위에 있는 점의 가로 좌표는 영이다.",
          mark(
            tex`따라서 두 식에 $x=0$을 대입한다. 첫째 식은 $${m}\times0+${p}y=a$이므로 $a=${p}y$이고, 둘째 식은 $(-${n})\times0+${q}y=b$이므로 $b=${q}y$이다. 교점의 세로 좌표는 두 식에서 같다.`,
            "교점의 가로 좌표를 영으로 정하거나, 한 식의 우변을 세로 좌표로 나타냈다.",
            "각 식을 세로 좌표에 대해 풀고 세로축 위의 절편이 같다고 두어도 된다.",
            "세로축 위의 점에서 세로 좌표를 영으로 놓았다.",
          ),
          mark(
            tex`두 우변의 합은 $a+b=${p}y+${q}y=${p + q}y$이다. 주어진 합과 같게 놓으면 $${p + q}y=${total}$이므로 $y=${y}$이다. 이를 두 식에 대입하면 $a=${p}\times${factor(y)}=${u}$이고 $b=${q}\times${factor(y)}=${v}$이다.`,
            "두 우변의 합을 미지수 하나의 방정식으로 쓰거나, 그 방정식으로 공통해의 세로 좌표를 구했다.",
            "세로축에서 두 식의 세로 좌표가 같다는 관계를 합의 식과 연립해도 된다.",
            "두 우변의 합을 교점의 세로 좌표로 사용했다.",
          ),
          `두 우변의 합을 확인하면 $${u}${signed(v)}=${total}$이다. 첫째 직선의 기울기는 음수이고 둘째 직선의 기울기는 양수이므로 교점은 이 한 점이다.`,
          answer,
        ),
      };
    }),
  ),
  solve(content, figure) {
    requireCondition(figure === undefined);
    const { p, q, y } = readAxis(content);
    return axisAnswer(y, p * y, q * y);
  },
  methodEvidence(content) {
    const { p, q, total, y } = readAxis(content);
    return [
      [`a=${p}y`, `b=${q}y`],
      [`${p + q}y=${total}`, `y=${y}`],
    ];
  },
} satisfies ReasoningFamily;

export const m2BasicGraphSystems = [checkPointRecords, recoverFromAxis];
