import { mark, requireCondition, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { roman, segment, special, triangle } from "../m2Plane/common";
import { readGivens } from "./readGivens";

const [ABCD, A, B, C, D, M] = ["ABCD", "A", "B", "C", "D", "M"].map(
  (label) => `$${roman(label)}$`,
);
const [ab, bc, cd, da, ac, bd, am, bm, cm, dm] = [
  "AB",
  "BC",
  "CD",
  "DA",
  "AC",
  "BD",
  "AM",
  "BM",
  "CM",
  "DM",
].map((label) => `$${segment(label)}$`);

function prompt(width: number, height: number) {
  return `직사각형 ${ABCD}의 변 ${ab}의 길이는 $${width}$ 센티미터, 변 ${bc}의 길이는 $${height}$ 센티미터이다. 꼭짓점 ${A}가 꼭짓점 ${C}에 포개지도록 종이를 한 번 접는다. 펼쳤을 때 접은 선이 종이의 둘레와 만나는 두 곳을 찾으시오. 변의 내부에서 만날 때는 그 변의 어느 끝점과 중점 사이인지 각각 쓰고, 꼭짓점에서 만날 때는 그 꼭짓점을 각각 쓰시오. 접은 선의 위치를 판단한 이유를 설명하시오.`;
}

function answerFor(relation: number) {
  if (relation === 0) return `꼭짓점 ${B}와 꼭짓점 ${D}에서 만난다.`;
  if (relation > 0)
    return `변 ${ab}의 중점과 ${B} 사이, 변 ${cd}의 중점과 ${D} 사이에서 만난다.`;
  return `변 ${da}의 중점과 ${D} 사이, 변 ${bc}의 중점과 ${B} 사이에서 만난다.`;
}

const fold = `접은 선 위의 점은 접을 때 그대로 있고 ${A}와 ${C}가 포개지므로 두 점까지의 거리가 같다. 접은 선은 대각선 ${ac}의 수직이등분선이다. 이 선 양쪽에서는 각각 그쪽에 있는 꼭짓점까지의 거리가 더 짧다.`;

function make(width: number, height: number) {
  const relation = Math.sign(width - height);
  const wide = relation > 0;
  const midSide = wide ? ab : da;
  const otherSide = wide ? cd : bc;
  const end = wide ? B : D;
  const otherEnd = wide ? D : B;
  const endToA = wide ? ab : da;
  const endToC = wide ? bc : cd;
  const midToEnd = wide ? bm : dm;
  const rightTriangle = `$${triangle(wide ? "MBC" : "MDC")}$`;
  const answer = answerFor(relation);
  return {
    parameters: { width, height },
    branch:
      relation === 0
        ? "맞은편 꼭짓점에서 만나기"
        : wide
          ? "가로변에서 만나기"
          : "세로변에서 만나기",
    content: prompt(width, height),
    ...response(
      answer,
      "접히는 쪽의 종이는 접은 선을 대칭축으로 하여 반대쪽에 포개진다.",
      mark(
        fold,
        "접은 선 위에 놓인 점에서 포개진 두 꼭짓점까지의 거리가 같음을 말했다.",
        "접기의 대칭축이 포개지는 두 꼭짓점을 잇는 선분의 수직이등분선이라고 설명해도 된다.",
        "접은 선이 포개려고 하는 두 점을 지나는 대각선이라고 보았다.",
      ),
      relation === 0
        ? mark(
            `이웃한 두 변의 길이가 같은 직사각형이므로 정사각형이다. 정사각형의 두 대각선이 서로를 수직이등분하므로 대각선 ${bd}가 접은 선 위에 놓인다.`,
            "이웃한 변의 길이가 같아 정사각형임을 밝혔다.",
            `두 꼭짓점 각각에서 ${A}와 ${C}까지의 거리가 같음을 따로 확인해도 된다.`,
            "정사각형에서도 접은 선이 꼭짓점을 지나지 않는다고 보았다.",
          )
        : mark(
            `변 ${endToA}의 길이는 $${Math.max(width, height)}$, 변 ${endToC}의 길이는 $${Math.min(width, height)}$ 센티미터이므로 꼭짓점 ${end}는 ${A}보다 ${C}에 가깝다. 따라서 ${A}와 ${end}는 수직이등분선의 서로 다른 쪽에 놓이므로 변 ${midSide}의 내부를 접은 선이 지난다.`,
            "한 꼭짓점에서 두 거리 중 짧은 것을 찾아 어느 쪽에 더 가까운지 판단했다.",
            "두 끝점이 수직이등분선의 서로 다른 쪽에 놓인다고 직접 설명해도 된다.",
            "이웃한 변의 길이를 바꾸어 읽어 다른 변에서 만난다고 보았다.",
          ),
      relation === 0
        ? mark(
            `대각선 ${bd}의 내부는 직사각형 안에 있으므로 종이의 둘레와 만나는 점은 그 대각선의 두 끝점뿐이다.`,
            "접은 선이 대각선의 두 끝점을 지난다고 말했다.",
            "볼록한 직사각형을 직선이 가로지를 때 양쪽 끝에서만 둘레와 만난다는 설명도 가능하다.",
            "대각선의 중점도 종이 둘레와 만나는 점으로 셌다.",
          )
        : mark(
            `변 ${midSide}의 중점을 ${M}이라 한다. 직각삼각형 ${rightTriangle}에서 빗변 ${cm}의 길이가 선분 ${midToEnd}의 길이보다 길고, 선분 ${midToEnd}의 길이와 선분 ${am}의 길이는 같다. 따라서 ${M}은 ${A}에 더 가까워 접은 선이 ${M}과 ${end} 사이를 지난다. 직사각형의 대각선 교점에 대해 반 바퀴 돌리면 이 가로지르는 위치가 마주 보는 변 ${otherSide}의 중점과 ${otherEnd} 사이에 포개진다. 이때 ${A}와 ${C}도 서로 바뀌므로 수직이등분선은 같은 직선에 포개진다.`,
            "변의 중점에서 한쪽 거리가 직각삼각형의 빗변임을 이용해 어느 쪽에 더 가까운지 밝혔다.",
            "마주 보는 변에서도 양 끝점과 중점의 거리 관계를 각각 비교해도 된다.",
            "한 변의 중점에서 만난다고 보거나 반대편에서도 이름이 같은 쪽 꼭짓점을 골랐다.",
          ),
      answer,
    ),
  };
}

export const rectangleFoldBoundary = written({
  id: "reasoning-m2-lower-rectangle-fold-boundary",
  grade: "중2",
  section: special,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCDM",
  prerequisites: ["m1-05-02-c10", "m2-05-02-c1", "m2-05-05-c7"],
  title: "마주 보는 꼭짓점을 포개는 접은 선",
  insight:
    "대각선의 수직이등분선을 찾아 변의 끝점과 중점에서 거리의 대소를 비교하고, 반 바퀴 대칭으로 반대쪽 교점을 정한다.",
  cases: range(0, 5).flatMap((i) => [
    make(9 + i, 4 + i),
    make(4 + i, 10 + i),
    make(6 + i, 6 + i),
  ]),
  inspect(content) {
    const [width, height] = readGivens(content, prompt);
    requireCondition(width > 0 && height > 0);
    // Solve the coordinate line 2(wx+hy)=w²+h² on the boundary.
    const sum = width ** 2 + height ** 2;
    const xBottomTwiceW = sum;
    const yLeftTwiceH = sum;
    const bottomHalf =
      xBottomTwiceW > width ** 2 && xBottomTwiceW < 2 * width ** 2;
    const leftHalf = yLeftTwiceH > height ** 2 && yLeftTwiceH < 2 * height ** 2;
    const vertex = sum === 2 * width ** 2 && sum === 2 * height ** 2;
    requireCondition(
      Number(bottomHalf) + Number(leftHalf) + Number(vertex) === 1,
    );
    return {
      answer: answerFor(bottomHalf ? 1 : leftHalf ? -1 : 0),
      methods: [
        ["수직이등분선"],
        [vertex ? "정사각형" : "내부를 접은 선이 지난다."],
        [vertex ? "두 끝점뿐이다." : "빗변", ...(vertex ? [] : ["반 바퀴"])],
      ],
    };
  },
});
