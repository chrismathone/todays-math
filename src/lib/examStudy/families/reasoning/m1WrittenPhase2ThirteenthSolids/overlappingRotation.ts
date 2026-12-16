import { point, segment } from "../challenge/notation";
import { mark, proof, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { illustrated } from "../m3WrittenPhase2Sixth/geometry";
import { withPointMarkers } from "../m1WrittenPhase2TwelfthGeometry/pointMarkers";

const tex = String.raw;
const [P, Q, R, S] = "PQRS".split("").map(point);
const [PQ, QR, RS, PR, QS, PS] = ["PQ", "QR", "RS", "PR", "QS", "PS"].map(
  segment,
);

function print(
  left: number,
  right: number,
  upper: number,
  middle: number,
  lower: number,
) {
  return `그림의 점선은 회전축이다. 축 위에 점 ${P}, ${Q}, ${R}, ${S}가 위에서부터 이 순서로 놓여 있다. 왼쪽 직사각형은 선분 $${PR}$을 한 변으로 하고 가로 폭은 $${left}$ 센티미터이다. 오른쪽 직사각형은 선분 $${QS}$를 한 변으로 하고 가로 폭은 $${right}$ 센티미터이다. $${PQ}$, $${QR}$, $${RS}$의 길이는 각각 $${upper}$, $${middle}$, $${lower}$ 센티미터이다. 두 직사각형을 함께 한 바퀴 돌린다. 선분 $${PQ}$, $${QR}$, $${RS}$의 중점을 각각 지나고 축에 수직인 세 평면으로 자를 때, 각 단면의 반지름을 위에서부터 구하시오. 축을 포함하는 평면으로 자를 때의 단면의 둘레도 구하시오.`;
}

function figure(
  left: number,
  right: number,
  upper: number,
  middle: number,
  lower: number,
) {
  const x = left + 3;
  const q = 3 + upper;
  const r = q + middle;
  const s = r + lower;
  const positions = {
    P: [x, 3],
    Q: [x, q],
    R: [x, r],
    S: [x, s],
    axisTop: [x, 0],
    axisBottom: [x, s + 3],
    leftTop: [3, 3],
    leftBottom: [3, r],
    rightTop: [x + right, q],
    rightBottom: [x + right, s],
  };
  return withPointMarkers(
    {
      version: 2,
      style: { padding: 18, font_size: 20 },
      points: Object.fromEntries(
        Object.entries(positions).map(([label, [px, py]]) => [
          label,
          [px * 10, py * 10],
        ]),
      ),
      segments: {
        topLeft: ["leftTop", "P"],
        farLeft: ["leftTop", "leftBottom"],
        bottomLeft: ["leftBottom", "R"],
        topRight: ["Q", "rightTop"],
        farRight: ["rightTop", "rightBottom"],
        bottomRight: ["S", "rightBottom"],
        axis: { points: ["axisTop", "axisBottom"], dash: "5 4" },
      },
      labels: {
        P: { text: "P", position: "NE" },
        Q: { text: "Q", position: "NW" },
        R: { text: "R", position: "SE" },
        S: { text: "S", position: "SW" },
      },
    },
    "P",
    "Q",
    "R",
    "S",
  );
}

function result(
  left: number,
  middle: number,
  right: number,
  perimeter: number,
) {
  return `위에서부터 반지름은 $${left}$, $${middle}$, $${right}$ 센티미터이고, 축을 포함하는 단면의 둘레는 $${perimeter}$ 센티미터이다.`;
}

function make(
  left: number,
  right: number,
  upper: number,
  middle: number,
  lower: number,
) {
  const radius = Math.max(left, right);
  const height = upper + middle + lower;
  const step = Math.abs(left - right);
  const perimeter = 2 * height + 2 * (left + right + step);
  const answer = result(left, radius, right, perimeter);
  return {
    parameters: { left, right, upper, middle, lower },
    branch:
      left === right
        ? "폭이 같음"
        : left > right
          ? "위쪽이 더 넓음"
          : "아래쪽이 더 넓음",
    content: print(left, right, upper, middle, lower),
    figureSpec: figure(left, right, upper, middle, lower),
    ...response(
      answer,
      "축에 수직인 단면은 그 높이에서 축을 중심으로 한 원판이다. 각 직사각형이 그 높이에서 축에 닿는 부분부터 바깥쪽 변까지 모두 돌기 때문이다.",
      mark(
        `$${PQ}$의 중점을 지나는 곳에는 왼쪽 직사각형만 있으므로 반지름이 $${left}$ 센티미터이다. $${RS}$의 중점을 지나는 곳에는 오른쪽 직사각형만 있으므로 반지름이 $${right}$ 센티미터이다.`,
        "위와 아래에서 어느 한쪽 직사각형만 단면을 만든다는 점을 밝혔다.",
        "축과 바깥쪽 변의 거리를 그림에 표시해 위와 아래의 반지름을 읽어도 된다.",
        "두 곳의 반지름을 각 직사각형의 세로 길이로 보았다.",
      ),
      mark(
        `$${QR}$의 중점을 지나는 곳에는 두 직사각형이 모두 있다. 두 원판의 중심은 모두 축 위의 같은 점이므로 그 합친 단면은 반지름이 큰 쪽의 원판과 같다. 가운데 반지름은 $${radius}$ 센티미터이다.`,
        "가운데 높이에서 두 원판이 같은 중심을 가진다는 점을 밝혔다.",
        "축에서 두 바깥쪽 변 중 더 먼 쪽까지 그어 단면의 반지름을 표시해도 된다.",
        "양쪽 직사각형의 폭을 더한 것을 가운데 반지름으로 보았다.",
      ),
      `축을 포함하는 단면은 축 양쪽으로 대칭이다. 전체 높이는 선분 $${PS}$의 길이인 $${height}$ 센티미터이다.`,
      mark(
        tex`둘레의 세로 길이 합은 왼쪽과 오른쪽에서 전체 높이만큼씩이므로 $2\times ${height}$ 센티미터이다. 가장 위와 아래의 가로 길이는 각각 $2\times ${left}$, $2\times ${right}$ 센티미터이다. ${step ? `폭이 바뀌는 곳에서는 두 반지름의 차인 $${step}$ 센티미터만큼 가로 경계가 양쪽에 생긴다.` : "반지름이 모든 높이에서 같으므로 중간에 가로 경계가 생기지 않는다."} 따라서 둘레는 $${perimeter}$ 센티미터이다.`,
        "둘레의 세로 길이 합 또는 가장 위와 아래의 가로 길이 합을 구했다.",
        "축 단면의 바깥선을 그려 축 양쪽의 모든 바깥 변을 더해도 된다.",
        "반지름이 바뀌는 곳에서 단면의 내부를 지나는 가로선을 둘레에 포함했다.",
      ),
    ),
  };
}

export const overlappingRotation = illustrated({
  id: "reasoning-m1-lower-overlapping-rotation",
  grade: "중1",
  section: "회전체",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "축 양쪽 도형의 회전이 겹치는 높이",
  insight:
    "높이에 따라 어느 직사각형이 회전에 참여하는지 나눈 뒤, 가운데에서는 같은 중심을 가진 두 원판의 합친 경계를 찾는다.",
  geometryPoints: "PQRS",
  prerequisites: ["m1-07-03-c4"],
  cases: [
    make(7, 4, 5, 4, 6),
    make(4, 9, 4, 7, 3),
    make(5, 5, 6, 4, 5),
    make(8, 5, 3, 6, 8),
    make(5, 8, 6, 3, 5),
    make(6, 6, 4, 5, 8),
    make(9, 6, 7, 4, 5),
    make(6, 10, 5, 7, 4),
  ],
  inspect(content) {
    const [left, right, upper, middle, lower] = readGivens(content, print);
    const radius = left > right ? left : right;
    const perimeter = 2 * (upper + middle + lower) + 4 * radius;
    return {
      figure: figure(left, right, upper, middle, lower),
      ...proof(
        result(left, radius, right, perimeter),
        [left, right],
        ["두 원판의 중심", radius],
        [perimeter, "가로 경계"],
      ),
    };
  },
});
