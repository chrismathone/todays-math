import { angle, point, segment } from "../challenge/notation";
import { mark, proof, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";
import { ray } from "../m3Cyclic/shared";
import { diagram, illustrated } from "../m3WrittenPhase2Sixth/geometry";

const [A, B, C] = "ABC".split("").map(point);
const AB = segment("AB");
const [CAB, ABC, PQR, UVW] = ["CAB", "ABC", "PQR", "UVW"].map(angle);

function print(total: number, difference: number, aLarger: boolean) {
  return `그림의 선분 $${AB}$를 밑변으로 하여 그 위쪽에 삼각형의 꼭짓점 ${C}를 작도한다. 두 밑각의 크기의 합은 그림의 $${PQR}$와 같은 $${total}^\\circ$이고, 두 밑각의 크기의 차는 그림의 $${UVW}$와 같은 $${difference}^\\circ$이다. 점 ${aLarger ? A : B}에서의 밑각이 더 크다. 그림의 선분과 두 각을 이용하여 눈금 없는 자와 컴퍼스로 ${C}를 정하는 과정을 설명하고 두 밑각의 크기를 구하시오.`;
}

function figure(total: number, difference: number) {
  const tip = (x: number, degrees: number): [number, number] => {
    const radians = (degrees * Math.PI) / 180;
    return [x + 13 * Math.cos(radians), 17 - 13 * Math.sin(radians)];
  };
  return diagram(
    {
      A: [13, 30],
      B: [57, 30],
      P: [29, 17],
      Q: [16, 17],
      R: tip(16, total),
      U: [66, 17],
      V: [53, 17],
      W: tip(53, difference),
    },
    {
      AB: ["A", "B"],
      QP: ["Q", "P"],
      QR: ["Q", "R"],
      VU: ["V", "U"],
      VW: ["V", "W"],
    },
    { A: "W", B: "E", P: "E", Q: "SW", R: "NW", U: "E", V: "SW", W: "N" },
    {},
  );
}

function result(small: number, large: number, aLarger: boolean) {
  return `$${CAB}=${aLarger ? large : small}^\\circ$, $${ABC}=${aLarger ? small : large}^\\circ$이다.`;
}

function make(total: number, difference: number, aLarger: boolean) {
  const small = (total - difference) / 2;
  const large = small + difference;
  const answer = result(small, large, aLarger);
  const [smallerVertex, largerVertex] = aLarger ? [B, A] : [A, B];
  const [smallerAngle, largerAngle] = aLarger ? [ABC, CAB] : [CAB, ABC];
  return {
    parameters: { total, difference, aLarger },
    branch: aLarger ? "왼쪽 밑각이 더 큼" : "오른쪽 밑각이 더 큼",
    content: print(total, difference, aLarger),
    figureSpec: figure(total, difference),
    ...response(
      answer,
      "두 밑각의 합에서 차를 빼면 작은 밑각 두 개의 합이 남는다.",
      mark(
        `각 $${PQR}$의 꼭짓점 ${point("Q")}에서 반직선 $${ray("QP")}$를 한 변으로 삼는다. 그 안쪽에 각 $${UVW}$를 컴퍼스로 옮겨 크기가 $${difference}^\\circ$인 부분을 떼어 낸다. 남은 각의 크기는 $${total}^\\circ-${difference}^\\circ=${total - difference}^\\circ$이다.`,
        "합에서 두 밑각의 차를 빼야 하는 이유를 설명했다.",
        "큰 밑각에서 차만큼 떼어 내면 작은 밑각과 같아짐을 먼저 보여도 된다.",
        "합의 절반을 바로 작은 밑각으로 정했다.",
      ),
      mark(
        `남은 각의 두 변에 꼭짓점에서 같은 거리에 있는 두 점을 컴퍼스로 잡는다. 두 점을 중심으로 같은 벌림의 원호를 각 안쪽에서 만나게 그은 뒤 그 교점과 꼭짓점을 잇는다. 각이 두 등분되어 작은 밑각은 $${total - difference}^\\circ\\div2=${small}^\\circ$이고, 여기에 $${difference}^\\circ$를 더한 큰 밑각은 $${large}^\\circ$이다.`,
        "남은 각을 이등분해야 작은 밑각이 됨을 설명했다.",
        "두 작은 밑각을 포개어 얻는 반직선을 작도해도 된다.",
        "뺄셈으로 얻은 각 전체를 작은 밑각으로 사용했다.",
      ),
      "각을 옮길 때에는 꼭짓점에서 같은 반지름으로 원호를 그은 다음, 원호가 두 변과 만나는 점 사이의 길이를 컴퍼스로 옮긴다.",
      mark(
        `$${smallerAngle}$가 되도록 ${smallerVertex}에서 밑변을 한 변으로 하여 위쪽에 작은 각을 옮긴다. ${largerVertex}에서는 밑변의 위쪽으로 같은 작은 각을 옮기고, 옮긴 반직선에서 바깥쪽으로 각 $${UVW}$를 더 붙여 $${largerAngle}$의 나머지 변을 그린다. 밑변 위쪽의 두 반직선은 밑각의 합이 $${total}^\\circ$로 평각보다 작아서 한 점에서 만난다. 그 교점이 ${C}이다. ${answer}`,
        "작은 각을 옮길 꼭짓점과 큰 각을 옮길 꼭짓점을 구별했다.",
        "별도의 자리에서 큰 각을 먼저 만든 뒤 밑변 끝으로 옮겨도 된다.",
        "큰 각과 작은 각을 바꾸어 놓거나 밑변 아래에서 두 반직선을 만났다.",
      ),
    ),
  };
}

export const baseAngleDifference = illustrated({
  id: "reasoning-m1-lower-base-angle-difference",
  grade: "중1",
  section: "작도",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "밑각의 합과 차를 옮겨 삼각형 작도",
  insight:
    "합을 나타내는 각에서 차를 옮겨 빼고 남은 각을 이등분해 밑변의 양 끝에 놓을 각을 구성한다.",
  geometryPoints: "ABCPQRUVW",
  prerequisites: ["m1-05-02-c1", "m1-05-02-c2"],
  cases: [
    make(98, 24, true),
    make(106, 34, false),
    make(110, 30, true),
    make(126, 16, false),
    make(84, 28, true),
    make(140, 52, false),
    make(112, 38, true),
    make(144, 28, false),
  ],
  inspect(content) {
    const aLarger = content.includes(`점 ${A}에서의 밑각이 더 크다`);
    const [total, difference] = readGivens(content, (total, difference) =>
      print(total, difference, aLarger),
    );
    const a = (total + (aLarger ? difference : -difference)) / 2;
    const b = total - a;
    return {
      figure: figure(total, difference),
      ...proof(
        result(Math.min(a, b), Math.max(a, b), aLarger),
        `$${total}^\\circ-${difference}^\\circ=${total - difference}^\\circ$`,
        [
          `$${total - difference}^\\circ\\div2=${Math.min(a, b)}^\\circ$`,
          `$${Math.max(a, b)}^\\circ$`,
        ],
        [aLarger ? A : B, C, "교점"],
      ),
    };
  },
});
