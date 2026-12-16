import { point, roman, segment } from "../challenge/notation";
import { mark, proof, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { line } from "../m3Cyclic/shared";
import { diagram, illustrated } from "../m3WrittenPhase2Sixth/geometry";

const [A, B, E, K, O, U, V] = "ABEKOUV".split("").map(point);
const [BD, BO, EK] = ["BD", "BO", "EK"].map(segment);
const [AC, BDLine] = ["AC", "BD"].map(line);
const figure = () =>
  diagram(
    { A: [0, 0], B: [12, 0], C: [12, 12], D: [0, 12], O: [6, 6] },
    {
      AB: ["A", "B"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DA: ["D", "A"],
      AC: ["A", "C"],
      BD: ["B", "D"],
    },
    { A: "NW", B: "NE", C: "SE", D: "SW", O: "S" },
    {},
  );

function print(d: number, roof: number, gap: number) {
  return `그림은 수평인 정사각형 바닥 $${roman("ABCD")}$를 위에서 본 모습이다. 두 대각선은 점 ${O}에서 만나며, 선분 $${BD}$의 길이는 $${d}$ 미터이다. 평면 ${U}는 직선 $${AC}$와 점 ${A}를 지나는 수직선을 포함한다. 평면 ${V}는 바닥에서 $${roof}$ 미터 위에 있는 수평인 평면이다. 점 ${E}는 ${B}의 바로 위이면서 평면 ${V}보다 $${gap}$ 미터 아래에 있다. 점 ${E}에서 평면 ${U}에 내린 수선의 발이 바닥의 어느 점 바로 위에 있는지와 그 높이를 구하시오. 점 ${E}와 두 평면 사이의 거리를 각각 구하여 비교하시오.`;
}

const result = (height: number, distance: number, gap: number) =>
  `수선의 발은 ${O}의 바로 위 $${height}$ 미터 높이에 있다. 평면 ${U}까지는 $${distance}$ 미터, 평면 ${V}까지는 $${gap}$ 미터이다. ${distance === gap ? "두 평면까지의 거리가 같다." : `평면 ${distance < gap ? U : V}가 더 가깝다.`}`;

function make(d: number, roof: number, gap: number) {
  const height = roof - gap;
  const distance = d / 2;
  const answer = result(height, distance, gap);
  return {
    parameters: { d, roof, gap },
    branch:
      distance === gap
        ? "두 거리가 같음"
        : distance < gap
          ? "수직인 평면에 더 가까움"
          : "수평인 평면에 더 가까움",
    content: print(d, roof, gap),
    figureSpec: figure(),
    ...response(
      answer,
      `정사각형의 두 대각선은 ${O}에서 서로 수직으로 만나고 서로를 이등분한다.`,
      mark(
        `점 ${E}의 높이는 $${roof}-${gap}=${height}$ 미터이다. 평면 ${U}는 직선 $${AC}$를 따라 수직으로 서 있으므로 ${O}의 바로 위에서 ${E}와 같은 높이인 점 ${K}를 포함한다.`,
        "점의 높이를 수평인 평면의 높이에서 주어진 차만큼 빼서 구했다.",
        "바닥에서부터 수직 방향으로 높이를 표시해도 된다.",
        "수평인 평면까지의 거리를 바닥에서 잰 높이로 보았다.",
      ),
      mark(
        `직선 $${line("EK")}$는 바닥의 직선 $${BDLine}$와 평행하다. 그래서 ${K}를 지나며 직선 $${AC}$와 평행한 평면 ${U} 위의 직선과 수직이다. 직선 $${line("EK")}$는 수평이어서 ${K}를 지나는 평면 ${U} 위의 수직선에도 수직이다. ${K}에서 만나는 두 직선에 수직이므로 ${K}가 평면 ${U}에 내린 수선의 발이다.`,
        "수선의 발 후보가 대각선의 교점 바로 위에 있음을 밝혔다.",
        `두 평면을 ${E}의 높이에서 자른 수평 단면에서 수선 방향을 찾은 뒤 수직 방향도 확인해도 된다.`,
        "바닥에서 가장 가까운 점이 수직인 평면에서도 그대로 수선의 발이라고 했다.",
      ),
      `$${EK}$와 $${BO}$의 길이는 같다. 평면 ${V}에는 ${E}에서 수직으로 올라가는 직선이 수선이다.`,
      mark(
        `평면 ${U}까지의 거리는 $${BD}$의 절반인 $${d}\\div2=${distance}$ 미터이고 평면 ${V}까지의 거리는 $${gap}$ 미터이다. ${answer}`,
        "한 평면까지의 거리를 대응하는 수선의 길이로 올바르게 구했다.",
        "도면의 중심에서 꼭짓점까지의 거리를 먼저 구해도 된다.",
        "수직인 평면까지의 거리를 대각선 전체 길이로 사용했다.",
      ),
    ),
  };
}

export const raisedFoot = illustrated({
  id: "reasoning-m1-lower-raised-foot",
  grade: "중1",
  section: "공간에서 평면의 위치 관계",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "같은 높이로 옮겨 찾는 수선의 발",
  insight:
    "바닥의 대각선 교점에서 주어진 점과 같은 높이로 올라가 수선을 만든 뒤, 수직으로 잰 거리와 수평으로 잰 거리를 비교한다.",
  geometryPoints: "ABCDEKOUV",
  prerequisites: ["m1-05-01-c10", "m1-05-02-c9", "m1-05-02-c11"],
  cases: [
    make(12, 18, 8),
    make(18, 16, 4),
    make(16, 19, 8),
    make(14, 16, 9),
    make(20, 26, 7),
    make(18, 21, 9),
    make(14, 18, 11),
    make(24, 21, 6),
  ],
  inspect(content) {
    const [d, roof, gap] = readGivens(content, print);
    return {
      figure: figure(),
      ...proof(
        result(roof - gap, d / 2, gap),
        `$${roof}-${gap}=${roof - gap}$`,
        [K, `$${line("EK")}$`, "수선의 발"],
        [`$${d}\\div2=${d / 2}$`, `$${gap}$`],
      ),
    };
  },
});
