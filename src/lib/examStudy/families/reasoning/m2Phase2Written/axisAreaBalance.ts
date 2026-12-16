import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { coefficient, ratio } from "../m2Depth/shared";
import { isosceles } from "../m2Plane/common";
import { point, segment, triangle } from "../m2Medium/geometry";
import { readGivens } from "./readGivens";

const tex = String.raw;
const [A, D, E, M, P] = [..."ADEMP"].map(point);
const [AB, AC, AE, AM, AP, BC, BD, MP] = [
  "AB",
  "AC",
  "AE",
  "AM",
  "AP",
  "BC",
  "BD",
  "MP",
].map(segment);
const [ABC, ABM, ACM, ABP, AEM, BDP, EPM] = [
  "ABC",
  "ABM",
  "ACM",
  "ABP",
  "AEM",
  "BDP",
  "EPM",
].map(triangle);

function prompt(n: number, d: number, e: number, total: number) {
  return `$${AB}=${AC}$인 $${ABC}$에서 꼭지각의 이등분선이 밑변 $${BC}$와 만나는 점을 $${M}$이라 한다. 두 변 $${AB}$와 $${AC}$를 각각 $${n}$등분했을 때, $${A}$에서 세어 차례로 $${d}$번째와 $${e}$번째인 내부 등분점을 $${D}$와 $${E}$라 한다. $${ABC}$의 넓이는 $${total}$이다. $${AM}$의 내부에서 $${BDP}$와 $${EPM}$의 넓이가 같아지는 점 $${P}$를 잡을 때, $${AP}:${MP}$와 두 삼각형의 공통 넓이를 구하고, 이 점이 하나뿐인 이유를 설명하시오.`;
}

const answerFor = (p: number, m: number, area: string) =>
  `$${AP}:${MP}=${p}:${m}$이고, 두 삼각형의 공통 넓이는 $${area}$이다.`;

function make(n: number, b: number, e: number, total: number) {
  const d = n - b;
  const area = ratio(total * b * e, 2 * n * (b + e));
  const half = total / 2;
  const proportionalB = ratio(total * b, 2 * n);
  const proportionalE = ratio(total * e, 2 * n);
  const answer = answerFor(e, b, area);
  return {
    parameters: { n, d, e, total },
    branch: e < b ? "균형점이 꼭짓점에 가까움" : "균형점이 밑변에 가까움",
    content: prompt(n, d, e, total),
    ...response(
      answer,
      mark(
        `이등변삼각형의 꼭지각의 이등분선은 밑변을 수직이등분한다. $${ABM}$과 $${ACM}$은 길이가 같은 밑변을 쓰고 높이가 같으므로 넓이가 각각 $${half}$이다. 등분 조건에서 $${BD}:${AB}=${b}:${n}$이고 $${AE}:${AC}=${e}:${n}$이다.`,
        "꼭지각의 이등분선이 밑변을 이등분함을 밝히거나 두 큰 삼각형의 넓이를 맞게 구했다.",
        "이등분된 꼭지각과 양쪽 변, 공통변으로 양쪽 삼각형의 합동을 보여 넓이가 같음을 얻을 수 있다.",
        "등분점에서 꼭짓점까지 센 몫을 그대로 밑변 쪽의 남은 선분에 적용했다.",
      ),
      mark(
        tex`$u=\frac{${AP}}{${AM}}$, $v=\frac{${MP}}{${AM}}$라 두면 $u+v=1$이다. $${ABP}$와 $${ABM}$은 $${AM}$이 놓인 직선을 밑변의 직선으로 볼 때 높이가 같아서 $${ABP}$의 넓이는 $${half}u$이다. 이번에는 점 $${P}$에서 $${AB}$가 놓인 직선까지가 같은 높이이므로 $${BDP}$의 넓이는 $${half}u$에 $\frac{${b}}{${n}}$을 곱한 $${proportionalB} \cdot u$이다.`,
        "같은 높이를 한 번 적용해 왼쪽 삼각형의 넓이를 구하는 데 필요한 밑변의 비 하나를 바르게 밝혔다.",
        "점이 꼭짓점에서 밑변까지 이동할 때 왼쪽 삼각형의 넓이가 이동한 길이에 비례함을 설명할 수 있다.",
        "가로 길이의 비와 높이의 비가 함께 변한다고 가정하여 넓이에 비의 제곱을 곱했다.",
      ),
      mark(
        tex`$${AEM}$과 $${ACM}$은 점 $${M}$에서 $${AC}$가 놓인 직선까지가 같은 높이이다. 따라서 $${AEM}$의 넓이는 $${half}$에 $\frac{${e}}{${n}}$을 곱한 $${proportionalE}$이다. $${EPM}$과 $${AEM}$은 점 $${E}$에서 $${AM}$이 놓인 직선까지가 같은 높이이므로 $${EPM}$의 넓이는 $${proportionalE} \cdot v$이다.`,
        "오른쪽 삼각형 쪽에서 높이가 같은 삼각형 한 쌍을 골라 넓이의 비를 맞게 구했다.",
        "오른쪽 삼각형의 넓이가 밑변에서 멀어진 길이에 비례함을 같은 높이인 삼각형의 넓이 비로 설명할 수 있다.",
        "오른쪽 삼각형의 밑변 길이를 꼭짓점에서 떨어진 거리로 잡아 두 넓이가 함께 늘어난다고 보았다.",
      ),
      mark(
        tex`두 넓이가 같으려면 $${coefficient(b)}u=${coefficient(e)}v$여야 한다. $u+v=1$과 함께 풀면 $u=${ratio(e, b + e)}$, $v=${ratio(b, b + e)}$이다. 따라서 $${AP}:${MP}=${e}:${b}$이고 왼쪽 넓이는 $${proportionalB}\times ${ratio(e, b + e)}=${area}$이다. 양의 두 길이의 비와 합이 정해졌으므로 $${AM}$의 내부에서 이 조건을 만족하는 점은 하나이다.`,
        "두 넓이의 식을 같게 두어 거리의 비를 맞게 구했으나 공통 넓이 또는 유일성을 빠뜨렸다.",
        "왼쪽 넓이는 꼭짓점에서 멀수록 늘고 오른쪽 넓이는 줄어듦을 보인 뒤 구한 점에서 실제로 두 넓이가 같음을 확인할 수 있다.",
        "넓이가 같다는 이유로 두 길이도 같다고 판단했다.",
      ),
      tex`오른쪽 넓이도 $${proportionalE}\times ${ratio(b, b + e)}=${area}$이다. 이 비로 나눈 두 선분의 길이가 모두 양수이므로 구한 점은 실제로 $${AM}$의 두 끝점 사이에 있다.`,
    ),
  };
}

export const axisAreaBalance = written({
  id: "reasoning-m2-high-isosceles-axis-area-balance",
  grade: "중2",
  section: isosceles,
  difficulty: "심화상",
  directSelectionOnly: true,
  geometryPoints: "ABCDEMP",
  prerequisites: ["e5-1-6-4-c4"],
  title: "꼭지각의 이등분선 위에서 두 넓이가 같아지는 점 찾기",
  insight:
    "이등분선으로 같은 넓이의 두 부분을 얻고, 같은 높이인 삼각형의 밑변을 차례로 바꿔 한쪽은 늘고 다른 쪽은 줄어드는 넓이를 맞춘다.",
  cases: range(0, 11).flatMap((i) => {
    const n = 5 + (i % 5);
    const small = 1 + (i % 3);
    const large = n - 1;
    return [
      make(n, large, small, 82 + 6 * i),
      make(n, small, large, 96 + 4 * i),
    ];
  }),
  inspect(content) {
    const [n, d, e, total] = readGivens(content, prompt);
    const b = n - d;
    requireCondition(
      n >= 5 &&
        n <= 9 &&
        d > 0 &&
        d < n &&
        e > 0 &&
        e < n &&
        b !== e &&
        total >= 80 &&
        total <= 150 &&
        total % 2 === 0,
    );
    // Choose one valid shape with A=(0,n), B=(-n,0), C=(n,0). The
    // verifier measures twice the areas by determinants on the vertical axis.
    const twiceOnAxis = (
      [x, y]: [number, number],
      [endX, endY]: [number, number],
      height: number,
      scale: number,
    ) => Math.abs((endX - x) * (height - y * scale) + (endY - y) * x * scale);
    const left = (height: number, scale: number) =>
      twiceOnAxis([-n, 0], [-d, n - d], height, scale);
    const right = (height: number, scale: number) =>
      twiceOnAxis([e, n - e], [0, 0], height, scale);
    const at = (right(n, 1) - left(n, 1)) / n;
    const remaining = (left(0, 1) - right(0, 1)) / n;
    const change = at + remaining;
    const height = n * remaining;
    const twiceArea = left(height, change);
    requireCondition(
      at > 0 && remaining > 0 && twiceArea === right(height, change),
    );
    const half = total / 2;
    const area = ratio(total * twiceArea, 2 * n * n * change);
    return {
      answer: answerFor(at, change - at, area),
      methods: [
        [`$${half}$`, `${BD}:${AB}=${b}:${n}`, `${AE}:${AC}=${e}:${n}`],
        [tex`${ratio(half * b, n)} \cdot u`],
        [tex`${ratio(half * e, n)} \cdot v`],
        [`${AP}:${MP}=${at}:${change - at}`, `=${area}$`],
      ],
    };
  },
});
