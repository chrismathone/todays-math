import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { angle, roman, segment, trapezoids } from "../m2Plane/common";
import { readGivens } from "./readGivens";

const [ABCD, EFCD, AFCD, EBCD, A, B, D, C, E, F] = [
  "ABCD",
  "EFCD",
  "AFCD",
  "EBCD",
  "A",
  "B",
  "D",
  "C",
  "E",
  "F",
].map(roman);
const [ab, bc, cd, da, af, eb, ef, de, cf] = [
  "AB",
  "BC",
  "CD",
  "DA",
  "AF",
  "EB",
  "EF",
  "DE",
  "CF",
].map(segment);
const [def, efc, abc, dab] = ["DEF", "EFC", "ABC", "DAB"].map(angle);

function prompt(bottom: number, top: number) {
  return `등변사다리꼴 $${ABCD}$의 아랫변 $${ab}$와 윗변 $${cd}$의 길이는 각각 $${bottom}$, $${top}$ 센티미터이다. 점 $${D}$를 지나고 변 $${bc}$와 평행한 직선이 아랫변과 만나는 점을 $${E}$라 한다. 점 $${C}$를 지나고 변 $${da}$와 평행한 직선이 아랫변과 만나는 점을 $${F}$라 한다. 아랫변을 $${A}$에서 $${B}$ 쪽으로 따라갈 때 $${E}$와 $${F}$의 순서 또는 두 점이 일치하는지를 밝히고, 두 점 사이의 거리를 구하시오. 또한 $${E}$, $${F}$, $${C}$, $${D}$를 이 순서로 이은 도형이 등변사다리꼴을 이루는지 설명하시오.`;
}

function answerFor(order: number, distance: number) {
  if (order === 0) {
    return `점 $${E}$와 점 $${F}$는 같은 점이어서 거리는 $0$ 센티미터이고, 네 점을 이은 도형은 등변사다리꼴이 될 수 없다.`;
  }
  return `$${order > 0 ? E : F}$, $${order > 0 ? F : E}$ 순서이며 두 점 사이의 거리는 $${distance}$ 센티미터이다. ${order > 0 ? "주어진 순서로 이으면 등변사다리꼴이다." : "주어진 순서로 이으면 두 선분이 서로 교차하여 등변사다리꼴이 될 수 없다."}`;
}

function make(bottom: number, top: number) {
  const e = bottom - top;
  const order = Math.sign(top - e);
  const distance = Math.abs(top - e);
  const answer = answerFor(order, distance);
  const proof =
    order > 0
      ? `두 선분 $${de}$와 $${cf}$의 양 끝점이 두 평행한 변 위에 각각 왼쪽, 오른쪽 순서로 놓이므로 선분의 내부끼리 만나지 않는다. $${ef}$와 $${cd}$는 평행하다. 아랫변에서 $${def}$와 $${efc}$는 각각 $${abc}$와 $${dab}$의 보각이다. 원래 등변사다리꼴의 두 밑각은 크기가 같으므로 두 보각도 크기가 같다. 따라서 사각형 $${EFCD}$는 등변사다리꼴이다.`
      : order === 0
        ? `$${E}$와 $${F}$가 일치하여 서로 다른 꼭짓점이 세 개뿐이므로 사각형이 될 수 없다.`
        : `윗변은 $${D}$, $${C}$ 순서이고 아랫변은 $${F}$, $${E}$ 순서이다. 따라서 선분 $${de}$와 선분 $${cf}$는 끝점의 왼쪽, 오른쪽 순서가 위와 아래에서 뒤바뀌어 선분의 내부에서 교차한다. 주어진 순서로 이어서는 사다리꼴이 될 수 없다.`;
  return {
    parameters: { bottom, top },
    branch:
      order > 0
        ? "두 선분이 만나지 않음"
        : order === 0
          ? "한 끝점이 일치함"
          : "두 선분이 교차함",
    content: prompt(bottom, top),
    ...response(
      answer,
      "아랫변의 같은 끝에서 두 점까지의 거리를 구하면 순서를 비교할 수 있다.",
      mark(
        `마주 보는 변이 각각 평행하므로 사각형 $${EBCD}$와 $${AFCD}$는 평행사변형이다. 따라서 변 $${eb}$와 변 $${af}$는 각각 윗변 $${cd}$와 길이가 같아 모두 $${top}$ 센티미터이다.`,
        "평행사변형 하나를 찾아 아랫변의 해당 부분이 윗변과 길이가 같음을 밝혔다.",
        "각 평행사변형에 대각선을 그어 두 삼각형의 합동으로 마주 보는 변의 길이를 비교해도 된다.",
        "두 평행선을 그어 얻은 길이를 윗변 대신 아랫변 전체와 같다고 보았다.",
      ),
      mark(
        `아랫변을 $${A}$에서 출발하면 $${E}$까지의 거리는 $${bottom}-${top}=${e}$ 센티미터이고 $${F}$까지의 거리는 $${top}$ 센티미터이다. 두 거리를 비교하면 $${E}$와 $${F}$의 위치를 알 수 있고, 그 차의 절댓값이 두 점 사이의 거리인 $${distance}$ 센티미터이다.`,
        "한 점이 아랫변의 왼쪽 끝에서 얼마나 떨어져 있는지 맞게 구했다.",
        "두 점에서 아랫변의 오른쪽 끝까지의 거리를 같은 방식으로 비교해도 된다.",
        "윗변 길이 두 개를 아랫변에 놓을 때 서로 겹치는 경우에도 단순히 남는 길이라고 보았다.",
      ),
      mark(
        proof,
        order > 0
          ? "두 밑변이 서로 평행하다는 점을 밝혔다."
          : "두 점의 순서나 일치 여부를 이용해 사각형의 모양을 살폈다.",
        order > 0
          ? "두 옆변의 길이가 원래 등변사다리꼴의 옆변과 각각 같음을 이용하고, 밑각이 같다는 사실을 확인해도 된다."
          : "아랫변의 두 점과 윗변의 두 점을 둘레에서 차례로 읽어 주어진 꼭짓점 순서와 비교해도 된다.",
        "평행한 두 변이 있다는 사실만 보고 꼭짓점이 겹치거나 옆변이 교차하는 경우까지 등변사다리꼴이라고 보았다.",
      ),
      answer,
    ),
  };
}

export const trapezoidCrossedParallels = written({
  id: "reasoning-m2-lower-trapezoid-crossed-parallels",
  grade: "중2",
  section: trapezoids,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCDEF",
  prerequisites: ["m1-05-05-c3", "m2-05-05-c4", "m2-05-05-c5"],
  title: "반대쪽 옆변에 평행한 두 선분의 위치",
  insight:
    "평행사변형 두 개가 윗변을 아랫변의 서로 다른 쪽으로 옮긴다는 사실을 이용한다. 아랫변의 두 점을 비교해 평행한 밑변이 있어도 사각형을 만들 수 없는 경우를 가린다.",
  cases: range(0, 5).flatMap((i) => [
    make(16 + 2 * i, 10 + 2 * i),
    make(16 + 2 * i, 8 + i),
    make(16 + 2 * i, 5 + i + (i % 2)),
  ]),
  inspect(content) {
    const [bottom, top] = readGivens(content, prompt);
    requireCondition(bottom > top && top > 0);
    // With doubled horizontal coordinates the four original vertices are
    // (0,0), (2b,0), (b+t,1), (b-t,1); extend both directed lines to y=0.
    const leftTop = bottom - top;
    const rightTop = bottom + top;
    const e = leftTop - (rightTop - 2 * bottom);
    const f = rightTop - leftTop;
    requireCondition(0 < e && e < 2 * bottom && 0 < f && f < 2 * bottom);
    const order = Math.sign(f - e);
    if (order > 0) {
      // The directions going into the two lower angles are mirror images.
      requireCondition(leftTop - e === -(rightTop - f));
    }
    return {
      answer: answerFor(order, Math.abs(f - e) / 2),
      methods: [
        ["평행사변형", "윗변"],
        [`$${bottom}-${top}=${e / 2}$`, `$${Math.abs(f - e) / 2}$ 센티미터`],
        [
          order > 0
            ? "두 보각도 크기가 같다"
            : order === 0
              ? "세 개뿐"
              : "내부에서 교차",
        ],
      ],
    };
  },
});
