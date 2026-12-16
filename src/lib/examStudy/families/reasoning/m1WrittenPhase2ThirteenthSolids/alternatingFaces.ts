import { written } from "../foundations/shared";
import { mark, proof, response } from "../lessons/shared";
import { readGivens } from "../m2Phase2Written/readGivens";

const tex = String.raw;
const stock = (balance: number) =>
  balance > 0
    ? `파란 스티커가 $${balance}$장 남는다.`
    : balance < 0
      ? `파란 스티커가 $${-balance}$장 모자란다.`
      : "파란 스티커 수가 꼭 맞는다.";

function print(models: number, blue: number) {
  return `한 종류의 정다면체 모형을 $${models}$개 준비해 각 면에 빨간 스티커나 파란 스티커를 한 장씩 붙이려고 한다. 모서리를 공유하는 두 면의 색이 항상 달라야 한다. 이 규칙을 지킬 수 있는 정다면체의 이름을 쓰고, 다른 종류에서는 왜 불가능한지와 그 정다면체에서는 어떻게 붙이면 되는지 설명하시오. 빨간 스티커는 충분하고 파란 스티커는 $${blue}$장 있을 때, 파란 스티커가 남는지 모자라는지도 구하시오.`;
}

function result(balance: number) {
  return `규칙을 지킬 수 있는 것은 정팔면체뿐이다. 한 모형에 파란 스티커가 $4$장 필요하다. ${stock(balance)}`;
}

function make(models: number, blue: number) {
  const needed = 4 * models;
  const balance = blue - needed;
  return {
    parameters: { models, blue },
    branch: balance > 0 ? "남음" : balance < 0 ? "모자람" : "딱 맞음",
    content: print(models, blue),
    ...response(
      result(balance),
      "한 꼭짓점에 모인 면을 둘레를 따라 차례로 보면 이웃한 두 면은 그 꼭짓점에서 뻗은 모서리를 함께 가진다.",
      mark(
        "꼭짓점 둘레에서는 두 색이 번갈아 나와야 하며 마지막 면과 처음 면도 색이 달라야 한다. 따라서 모이는 면의 수가 짝수여야 한다. 정사면체·정육면체·정십이면체는 꼭짓점마다 세 면, 정이십면체는 다섯 면이 모이므로 불가능하다. 네 면이 모이는 정팔면체만 후보로 남는다.",
        "한 꼭짓점 둘레의 홀수 개 면에는 두 색을 번갈아 붙일 수 없음을 밝혔다.",
        "세 면이나 다섯 면에 차례로 색을 붙여 처음과 마지막에 같은 색이 나오는 것을 보여도 된다.",
        "한 꼭짓점 둘레에서 첫 면과 마지막 면이 공유하는 모서리를 확인하지 않았다.",
      ),
      mark(
        "정팔면체는 같은 정사각형 밑면을 맞댄 두 사각뿔처럼 볼 수 있다. 위쪽의 네 삼각형에 빨간색과 파란색을 번갈아 붙이고, 아래쪽에서는 정사각형의 각 변을 사이에 두고 만나는 위쪽 면과 반대 색을 붙인다. 그러면 아래쪽끼리도 두 색이 번갈아 나오고 위아래가 만나는 네 모서리에서도 색이 다르다.",
        "한 사각뿔의 네 옆면에 두 색을 번갈아 붙였다.",
        "정팔면체의 각 모서리 양쪽 면에 다른 색이 오게 전개도에 표시해도 된다.",
        "위쪽과 아래쪽 각각에서 색을 번갈아 붙였지만 맞댄 경계의 색은 확인하지 않았다.",
      ),
      "위쪽 네 면은 둘씩 두 색으로 나뉜다. 아래쪽도 색만 서로 바뀌므로 두 색이 두 면씩이다.",
      mark(
        tex`한 모형에 파란 스티커가 $4$장 필요하므로 전체에는 $4\times ${models}=${needed}$장이 필요하다. 가지고 있는 파란 스티커는 $${blue}$장이다. ${stock(balance)}`,
        "한 모형에 필요한 파란 스티커의 수를 구했다.",
        "정팔면체의 모든 면을 합한 수의 절반을 파란 스티커의 필요량으로 구해도 된다.",
        "한 모형의 전체 면 수를 파란 스티커 수로 계산했다.",
      ),
    ),
  };
}

export const alternatingFaces = written({
  id: "reasoning-m1-lower-platonic-alternating-faces",
  grade: "중1",
  section: "정다면체",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "이웃한 면의 색을 바꿔 붙일 수 있는 정다면체",
  insight:
    "한 꼭짓점 둘레에는 색을 번갈아 붙일 때 짝수 개의 면이 필요하다. 남은 후보는 모형 전체의 모서리에서 색 조건이 맞는지 확인한다.",
  prerequisites: ["m1-07-01-c2", "m1-07-01-c5"],
  cases: [
    make(2, 7),
    make(2, 8),
    make(3, 15),
    make(3, 10),
    make(4, 16),
    make(5, 26),
    make(5, 17),
    make(6, 23),
  ],
  inspect(content) {
    const [models, blue] = readGivens(content, print);
    const edges = 12;
    const trianglesPerColor = edges / 3;
    return proof(
      result(blue - models * trianglesPerColor),
      ["짝수", "정팔면체"],
      ["반대 색", "아래쪽끼리도 두 색이 번갈아"],
      [
        trianglesPerColor,
        `=${models * trianglesPerColor}$`,
        stock(blue - models * trianglesPerColor),
      ],
    );
  },
});
