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

const cutEnd = tex`큰 삼각형과 잘린 작은 삼각형의 같은 각을 찾아, 자른 선분 $${DE}$의 길이와 남은 사각형의 둘레를 구하시오.`;
const cutPrompt = (leg: number, smallLeg: number, base: number) =>
  tex`$${AB}=${AC}$인 이등변삼각형 $${ABC}$에서 점 $${D}$는 변 $${AB}$의 내부에, 점 $${E}$는 변 $${AC}$의 내부에 있다. 자르는 선분은 $${DE}\parallel${BC}$이다. 세 선분 $${AB}$, $${AD}$, $${BC}$의 길이는 차례로 $${leg}$ 센티미터, $${smallLeg}$ 센티미터, $${base}$ 센티미터이다. ${cutEnd}`;
const cutAnswer = (smallBase: number, perimeter: number) =>
  tex`$${DE}=${cm(smallBase)}$이고 남은 사각형의 둘레는 $${cm(perimeter)}$이다.`;

function makeCut(side: number, base: number, upper: number, lower: number) {
  const leg = side * (upper + lower),
    smallLeg = side * upper;
  const wholeBase = base * (upper + lower),
    smallBase = base * upper;
  const difference = leg - smallLeg,
    perimeter = smallBase + wholeBase + 2 * difference;
  const matching = tex`평행한 두 밑변 때문에 동위각 $${ade}=${abc}$, $${aed}=${acb}$이다. 큰 삼각형의 밑각이 같으므로 작은 삼각형의 밑각도 같다. 따라서 두 삼각형은 각이 각각 같은 닮은 삼각형이고, 작은 삼각형의 두 옆변 길이는 같다.`;
  const scale = tex`큰 삼각형과 작은 삼각형의 대응변 $${AB}$와 $${AD}$의 길이는 $${leg}$ 센티미터, $${smallLeg}$ 센티미터이다. 따라서 밑변도 같은 비로 정해져 $${DE}=${wholeBase}\times\frac{${smallLeg}}{${leg}}=${smallBase}$ 센티미터이다.`;
  const around = tex`남은 두 옆변은 각각 $${leg}-${smallLeg}=${difference}$ 센티미터이다. 두 밑변과 옆변 두 개를 더하면 $${wholeBase}+${smallBase}+2\times${difference}=${perimeter}$ 센티미터이다.`;
  const answer = cutAnswer(smallBase, perimeter);
  return {
    parameters: { leg, smallLeg, wholeBase, fromLengths: true },
    branch: "평행 절단에서 각과 대응변의 비로 경계를 먼저 계산",
    content: cutPrompt(leg, smallLeg, wholeBase),
    ...response(
      answer,
      "남은 사각형의 둘레를 알려면 안쪽과 바깥쪽 밑변을 따로 구별해야 한다.",
      mark(
        matching,
        "평행선의 동위각 한 쌍을 정확히 연결했다.",
        "공통 꼭지각에 동위각 한 쌍을 보태 닮음을 보이고 밑각의 같음을 확인해도 된다.",
        "두 밑변이 평행하므로 두 길이도 같다고 보았다.",
      ),
      mark(
        scale,
        "길이가 주어진 한 쌍으로 두 밑변의 비 또는 잘린 선분을 계산했다.",
        "두 삼각형에서 대응하는 변의 비를 식으로 놓고 비례식으로 풀었다.",
        "큰 삼각형의 남은 옆변 길이를 안쪽 옆변으로 사용했다.",
      ),
      mark(
        around,
        "남은 옆변 하나를 구하고 둘레의 경계를 정확히 표시했다.",
        "큰 삼각형의 둘레에서 두 잘린 옆변을 빼고 새 경계를 한 번 더했다.",
        "남은 도형에서 자른 경계를 두 번 셌다.",
      ),
      answer,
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
  cases: [
    ...range(0, 7).flatMap((i) => [
      make(5 + i, 6 + i, 1 + (i % 3), 3),
      make(6 + i, 9 + i, 3, 1 + (i % 2)),
    ]),
    ...range(0, 7).flatMap((i) => [
      makeCut(7 + i, 5 + i, 2, 3),
      makeCut(9 + i, 8 + i, 3, 2),
    ]),
  ],
  inspect(content) {
    if (content.endsWith(cutEnd)) {
      const [leg, inner, base] = readGivens(content, cutPrompt);
      const cut = only(
        range(1, base - 1).filter((n) => n * leg === base * inner),
      );
      const perimeter = base + cut + 2 * (leg - inner);
      return {
        answer: cutAnswer(cut, perimeter),
        methods: [
          [tex`${ade}=${abc}`, tex`${aed}=${acb}`],
          [tex`${base}\times\frac{${inner}}{${leg}}=${cut}`],
          [tex`${base}+${cut}+2\times${leg - inner}=${perimeter}`],
        ],
      };
    }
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
