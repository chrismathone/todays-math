import { mark, only, written } from "../foundations/shared";
import { range, response } from "../lessons/shared";
import { angle, isosceles, segment, triangle } from "../m2Plane/common";
import { point } from "../m2Medium/geometry";
import { readGivens } from "./readGivens";

const tex = String.raw;
const [D, E] = [..."DE"].map(point);
const [AB, AC, AD, AE, BC, BD, DE] = [
  "AB",
  "AC",
  "AD",
  "AE",
  "BC",
  "BD",
  "DE",
].map(segment);
const [ABC, ADE] = ["ABC", "ADE"].map(triangle);
const [ade, aed, abc, acb] = ["ADE", "AED", "ABC", "ACB"].map(angle);
const strip = point("DBCE");
const cm = (n: number) => tex`${n}\,\mathrm{cm}`;

function prompt(leg: number, outer: number, inner: number, remaining: number) {
  return tex`$${AB}=${AC}$인 이등변삼각형 $${ABC}$에서 변 $${AB}$의 내부에 점 $${D}$를, 변 $${AC}$의 내부에 점 $${E}$를 잡았다. $${DE}\parallel${BC}$이다. 변 $${AB}$의 길이는 $${leg}$ 센티미터이고, $${ABC}$, $${ADE}$, 사각형 $${strip}$의 둘레는 차례로 $${outer}$ 센티미터, $${inner}$ 센티미터, $${remaining}$ 센티미터이다. $${DE}$와 $${BD}$의 길이를 각각 구하고 풀이 과정을 쓰시오.`;
}

function answerFor(base: number, cut: number) {
  return `$${DE}=${cm(base)}$, $${BD}=${cm(cut)}$이다.`;
}

function make(side: number, base: number, before: number, after: number) {
  const leg = side * (before + after);
  const outer = (2 * side + base) * (before + after);
  const inner = (2 * side + base) * before;
  const smallBase = base * before;
  const remaining = outer - inner + 2 * smallBase;
  const smallLeg = side * before;
  const cut = side * after;
  const excess = inner + remaining - outer;
  const answer = answerFor(smallBase, cut);
  return {
    parameters: { leg, outer, inner, remaining },
    branch: "평행 절단과 둘레의 공통 경계",
    content: prompt(leg, outer, inner, remaining),
    ...response(
      answer,
      `사각형 $${strip}$의 둘레는 큰 삼각형을 자른 뒤 남은 네 변의 길이를 더한 값이다.`,
      mark(
        tex`두 부분의 둘레를 더하면 바깥 둘레 $${cm(outer)}$에 공통 경계 $${DE}$의 길이가 두 번 더해진다. 그 차는 $(${inner}+${remaining})-${outer}=${excess}$ 센티미터이므로 $${DE}=\frac{${excess}}{2}\,\mathrm{cm}=${cm(smallBase)}$이다.`,
        "두 부분의 둘레에는 자르는 선분의 길이가 두 번 들어감을 밝혔다.",
        "바깥 둘레에서 잘린 부분의 경계 변화량을 차례로 계산해도 된다.",
        "둘레의 차를 두 부분에 공통인 선분의 길이로 그대로 썼다.",
      ),
      mark(
        `큰 이등변삼각형의 두 밑각 $${abc}$와 $${acb}$는 같다. $${DE}$와 $${BC}$가 평행하므로 동위각이 같아 $${ade}=${abc}$, $${aed}=${acb}$이다. 따라서 $${ade}=${aed}$이고, 두 각에 마주 보는 변도 같으므로 $${AD}=${AE}$이다.`,
        "평행선의 동위각으로 큰 삼각형의 밑각 하나를 작은 삼각형의 밑각에 연결했다.",
        "두 변의 연장선과 평행선이 이루는 각을 정리해 작은 삼각형의 두 밑각이 같음을 보여도 된다.",
        "두 삼각형의 밑변이 평행하다는 사실만으로 작은 삼각형의 두 변이 같다고 말했다.",
      ),
      mark(
        tex`작은 삼각형의 둘레에서 밑변을 빼면 $${AD}+${AE}=(${inner}-${smallBase})\,\mathrm{cm}=${cm(2 * smallLeg)}$이다. 이 두 변의 길이가 같으므로 $${AD}=${cm(smallLeg)}$이고, $${D}$가 $${AB}$의 내부에 있어 $${BD}=${AB}-${AD}=(${leg}-${smallLeg})\,\mathrm{cm}=${cm(cut)}$이다.`,
        "작은 삼각형의 둘레에서 밑변을 빼어 같은 두 변의 길이의 합을 구했다.",
        "사각형의 둘레에서 두 평행한 변의 길이를 빼고 나머지 두 변의 길이가 같다는 사실을 이용해도 된다.",
        "작은 삼각형의 둘레에서 밑변을 뺀 값을 한 변의 길이로 그대로 썼다.",
      ),
      tex`큰 삼각형의 밑변은 $${outer}-2\times${leg}=${outer - 2 * leg}$ 센티미터이다. 사각형의 두 옆변은 각각 $${cut}$ 센티미터이므로 사각형의 둘레를 검산하면 $2\times${cut}+${outer - 2 * leg}+${smallBase}=${remaining}$ 센티미터이다.`,
    ),
  };
}

export const isoscelesParallelTrim = written({
  id: "reasoning-m2-lower-isosceles-parallel-trim",
  grade: "중2",
  section: isosceles,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCDE",
  prerequisites: ["m1-05-05-c3"],
  title: "평행하게 자른 이등변삼각형의 둘레 기록 읽기",
  insight:
    "세 둘레에서 공통 경계를 복원하고, 평행선을 사이에 둔 두 밑각을 비교하여 잘린 양쪽 변의 길이를 정한다.",
  cases: range(0, 7).flatMap((i) => [
    make(5 + i, 6 + i, 1 + (i % 3), 3),
    make(6 + i, 9 + i, 3, 1 + (i % 2)),
  ]),
  inspect(content) {
    const [leg, outer, inner, remaining] = readGivens(content, prompt);
    // Enumerate the possible inner leg lengths. Independently require the
    // inner vertices to lie at the same fraction of the two outer legs.
    const outerBase = outer - 2 * leg;
    const smallLeg = only(
      range(1, leg - 1).filter((candidate) => {
        const base = inner - 2 * candidate;
        const tail = leg - candidate;
        return (
          outerBase > 0 &&
          outerBase < 2 * leg &&
          base > 0 &&
          base * leg === outerBase * candidate &&
          2 * tail + outerBase + base === remaining
        );
      }),
    );
    const base = inner - 2 * smallLeg;
    const cut = leg - smallLeg;
    return {
      answer: answerFor(base, cut),
      methods: [
        [`(${inner}+${remaining})-${outer}=${2 * base}`, cm(base)],
        [`${ade}=${abc}`, `${aed}=${acb}`, `${AD}=${AE}`],
        [cm(2 * smallLeg), cm(smallLeg), cm(cut)],
      ],
    };
  },
});
