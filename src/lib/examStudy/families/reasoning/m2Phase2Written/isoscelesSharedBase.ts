import { mark, only, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { angle, deg, isosceles, segment, triangle } from "../m2Plane/common";
import { point } from "../m2Medium/geometry";
import { readGivens } from "./readGivens";

const tex = String.raw;
const [A, D] = [..."AD"].map(point);
const [AB, AC, AD, BC, BD, CD] = ["AB", "AC", "AD", "BC", "BD", "CD"].map(
  segment,
);
const [ABC, DBC] = ["ABC", "DBC"].map(triangle);
const [bac, bdc, abd, abc, cbd] = ["BAC", "BDC", "ABD", "ABC", "CBD"].map(
  angle,
);

function prompt(total: number, difference: number) {
  return `공통 밑변 $${BC}$를 가진 이등변삼각형 $${ABC}$와 $${DBC}$의 꼭짓점 $${A}$와 $${D}$는 그 밑변이 놓인 직선의 서로 반대쪽에 있다. 두 삼각형에서 $${AB}=${AC}$, $${BD}=${CD}$이다. $${abd}$의 크기는 $${total}$도이고 $${bac}$는 $${bdc}$보다 $${difference}$도 크다. $${bac}$와 $${bdc}$의 크기를 각각 구하고, 선분 $${AD}$가 두 각을 모두 이등분함을 설명하시오.`;
}

function answerFor(first: number, second: number) {
  return `$${bac}=${deg(first)}$, $${bdc}=${deg(second)}$이고, $${AD}$는 두 각을 모두 이등분한다.`;
}

function make(left: number, right: number) {
  const total = left + right;
  const difference = 2 * (right - left);
  const first = 180 - 2 * left;
  const second = 180 - 2 * right;
  const answer = answerFor(first, second);
  return {
    parameters: { total, difference },
    branch: "공통 밑변의 두 꼭지각과 이등분선",
    content: prompt(total, difference),
    ...response(
      answer,
      `공통 밑변은 각 $${abd}$의 내부를 지나므로 이 각을 두 삼각형의 밑각으로 나눌 수 있다.`,
      mark(
        tex`두 삼각형의 밑각은 각각 서로 같다. $${abc}=x^\circ$, $${cbd}=y^\circ$라 하면 점 $${A}$와 $${D}$가 밑변의 서로 반대쪽에 있으므로 $x+y=${total}$이다. 삼각형의 내각의 합에 따라 $${bac}=(180-2x)^\circ$, $${bdc}=(180-2y)^\circ$이다.`,
        "이등변삼각형의 밑각이 같다는 성질로 두 꼭지각 중 하나를 밑각으로 나타냈다.",
        "두 꼭지각으로 미지수를 두고 각각의 밑각을 나타내도 된다.",
        "한 삼각형의 밑각이 다른 삼각형의 밑각과도 같다고 보았다.",
      ),
      mark(
        tex`두 꼭지각의 차는 $${difference}^\circ$이므로 $(180-2x)-(180-2y)=2(y-x)=${difference}$이다. 따라서 $y-x=${difference / 2}$이다. 밑각의 합과 차를 이용하면 $x=${left}$, $y=${right}$이고, 이에 따라 $${bac}=${deg(first)}$, $${bdc}=${deg(second)}$이다.`,
        "두 꼭지각의 차에서 밑각의 차를 올바른 순서로 구했다.",
        "두 꼭지각의 합과 차를 각각 얻어 두 값을 바로 구해도 된다.",
        "두 꼭지각의 차를 밑각의 차로 그대로 썼다.",
      ),
      mark(
        `두 이등변삼각형에서 꼭지각의 이등분선은 각각 공통 밑변 $${BC}$를 수직이등분한다. 한 점에서 한 직선에 수직인 직선은 하나이므로 두 이등분선은 밑변의 중점을 지나는 같은 직선 위에 있다. 점 $${A}$와 $${D}$는 밑변의 서로 반대쪽에 있으므로 선분 $${AD}$가 그 중점을 지나 두 꼭지각을 모두 이등분한다.`,
        "두 꼭지각의 이등분선이 공통 밑변의 같은 중점을 지난다고 밝혔다.",
        "공통 밑변의 중점과 각 꼭짓점을 이은 뒤 각 이등변삼각형에서 두 작은 삼각형의 세 변에 의한 합동을 보일 수 있다.",
        "공통 밑변이 있다는 사실만으로 두 꼭지각이 서로 같다고 판단했다.",
      ),
      `구한 두 꼭지각의 차는 $${first}-${second}=${difference}$도이고, 그 맞은편 두 밑각의 합은 $${left}+${right}=${total}$도이므로 두 기록에 맞는다.`,
    ),
  };
}

export const isoscelesSharedBase = written({
  id: "reasoning-m2-lower-isosceles-shared-base-angles",
  grade: "중2",
  section: isosceles,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCD",
  prerequisites: ["m1-05-02-c10", "m1-06-02-c1", "m2-03-02-c3"],
  title: "공통 밑변에서 두 꼭지각과 이등분선 찾기",
  insight:
    "한 밑변 끝의 각을 두 이등변삼각형에 나누고, 꼭지각의 차를 밑각의 차로 바꾸어 각을 복원한 뒤 두 이등분선이 놓인 직선을 확인한다.",
  cases: range(0, 7).flatMap((i) => [
    make(31 + i, 48 + 2 * i),
    make(47 + i, 63 + 2 * i),
  ]),
  inspect(content) {
    const [total, difference] = readGivens(content, prompt);
    // The triangles' angle sums give the four base angles a combined size
    // of twice the observed corner. Enumerate apex angles using that total.
    const first = only(
      range(1, 179).filter((candidate) => {
        const other = candidate - difference;
        return (
          other > 0 &&
          difference > 0 &&
          360 - candidate - other === 2 * total &&
          candidate % 2 === 0 &&
          other % 2 === 0
        );
      }),
    );
    const second = first - difference;
    const left = (180 - first) / 2;
    const right = (180 - second) / 2;
    requireCondition(left + right === total);
    return {
      answer: answerFor(first, second),
      methods: [
        [`x+y=${total}`, "(180-2x)", "(180-2y)"],
        [
          `y-x=${right - left}`,
          `$x=${left}$`,
          `$y=${right}$`,
          deg(first),
          deg(second),
        ],
        [
          `공통 밑변 $${BC}$를 수직이등분`,
          "같은 직선",
          `선분 $${AD}$가 그 중점을 지나`,
        ],
      ],
    };
  },
});
