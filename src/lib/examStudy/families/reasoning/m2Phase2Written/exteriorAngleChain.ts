import { mark, requireCondition, written } from "../foundations/shared";
import { response, range } from "../lessons/shared";
import { isosceles } from "../m2Plane/common";
import { angle, point, segment, triangle } from "../m2Medium/geometry";
import { readGivens } from "./readGivens";

const deg = (n: number) => `${n}^\\circ`;
const [D, B, C, E, F] = [..."DBCEF"].map(point);
const [BD, AB, CE, AC, EF, AE, BC] = [
  "BD",
  "AB",
  "CE",
  "AC",
  "EF",
  "AE",
  "BC",
].map(segment);
const [ADB, AFE, DAF, ABC, BCA, BAC, AEC] = [
  "ADB",
  "AFE",
  "DAF",
  "ABC",
  "BCA",
  "BAC",
  "AEC",
].map(angle);
const [triABC, triABD, triACE, triAEF, triDAF] = [
  "ABC",
  "ABD",
  "ACE",
  "AEF",
  "DAF",
].map(triangle);

function prompt(outer: number, gap: number) {
  return `$${triABC}$에서 직선 $\\overleftrightarrow{${point("BC")}}$ 위에 점 $${D}$, $${E}$, $${F}$를 잡는다. 직선 위의 점은 $${D}$, $${B}$, $${C}$, $${E}$, $${F}$ 순서로 놓인다. $${BD}=${AB}$, $${CE}=${AC}$, $${EF}=${AE}$이다. $${DAF}$의 크기는 $${deg(outer)}$이고, $${ADB}$는 $${AFE}$보다 $${deg(gap)}$ 크다. $${triABC}$의 세 내각의 크기를 구하고, 같은 길이의 변이 있는지 판정하시오. 있다면 모두 밝히고 그 이유를 설명하시오.`;
}

function equality(a: number, b: number, c: number) {
  if (a === b && b === c)
    return `세 내각의 크기가 같으므로 $${AB}=${AC}=${BC}$이다.`;
  if (a === b)
    return `꼭짓점 $${point("A")}$와 $${B}$의 내각이 같으므로 $${BC}=${AC}$이다.`;
  if (a === c)
    return `꼭짓점 $${point("A")}$와 $${C}$의 내각이 같으므로 $${BC}=${AB}$이다.`;
  if (b === c)
    return `꼭짓점 $${B}$와 $${C}$의 내각이 같으므로 $${AC}=${AB}$이다.`;
  return "세 내각의 크기가 서로 다르므로 길이가 같은 두 변은 없다.";
}

const angleRow = (a: number, b: number, c: number) =>
  `$${BAC}=${deg(a)}$, $${ABC}=${deg(b)}$, $${BCA}=${deg(c)}$이다.`;
const conclusion = (a: number, b: number, c: number) =>
  `${angleRow(a, b, c)} ${equality(a, b, c)}`;

function make(d: number, f: number) {
  const outer = 180 - d - f;
  const gap = d - f;
  const b = 2 * d;
  const c = 4 * f;
  const a = 180 - b - c;
  return {
    parameters: { outer, gap },
    branch:
      new Set([a, b, c]).size === 3
        ? "세 변의 길이가 서로 다름"
        : "같은 길이의 변이 있음",
    content: prompt(outer, gap),
    ...response(
      conclusion(a, b, c),
      mark(
        `점의 순서 때문에 $${triDAF}$의 양 끝 내각은 $${ADB}$와 $${AFE}$이다. 각의 크기를 각각 $d^{\\circ}$, $f^{\\circ}$라 두면 두 각의 합에서 $d+f=180-${outer}=${d + f}$이고 관측한 차에서 $d-f=${gap}$이다. 두 식을 더하면 $2d=${2 * d}$이므로 $d=${d}$이고, 합에 대입하면 $f=${f}$이다.`,
        "두 각이 큰 삼각형의 양 끝 내각임을 알아보고 그 합 또는 그 차에 관한 식을 바르게 세웠다.",
        "각의 차를 먼저 이용해 작은 각을 한 문자로 놓고, 내각의 합을 이용해 두 각을 구할 수 있다.",
        "큰 삼각형의 꼭짓점 각을 주어진 양 끝 내각의 차에 더해 두 각의 합으로 삼았다.",
      ),
      mark(
        `$${triABD}$에서는 $${BD}=${AB}$이므로 밑각 $${ADB}$와 $${angle("BAD")}$가 같다. $${ABC}$는 이 삼각형에서 점 $${B}$의 외각이다. 따라서 서로 떨어진 두 내각의 합과 같아서 $${ABC}=(2\\times ${d})^\\circ=${deg(b)}$이다.`,
        "왼쪽 이등변삼각형에서 같은 두 밑각을 올바르게 짝지었다.",
        `$${angle("ABD")}$를 두 밑각의 합으로부터 구한 다음 평각에서 빼도 된다.`,
        `$${ABC}$를 왼쪽 삼각형의 밑각 중 하나로 보아 두 배 관계를 놓쳤다.`,
      ),
      mark(
        `$${triAEF}$에서는 $${EF}=${AE}$이므로 밑각 $${angle("EAF")}$와 $${AFE}$가 같아 각각 $${deg(f)}$이다. $${AEC}$는 점 $${E}$의 외각이다. 따라서 두 밑각을 더하면 $${AEC}=(2\\times ${f})^\\circ=${deg(2 * f)}$이다. $${triACE}$에서는 $${CE}=${AC}$이므로 밑각 $${angle("CAE")}$와 $${AEC}$가 같아 각각 $${deg(2 * f)}$이다. 이제 $${BCA}$는 점 $${C}$의 외각이므로 두 밑각을 더해 $${BCA}=(2\\times ${2 * f})^\\circ=${deg(c)}$를 얻는다.`,
        "오른쪽 두 이등변삼각형 중 하나에서 밑각을 짝지어 외각을 맞게 구했다.",
        "오른쪽 각 두 곳에서 모두 내각의 합으로 꼭지각을 구한 후 평각을 이용할 수 있다.",
        "오른쪽에서 이등변삼각형 한 개만 고려해 마지막 밑각을 두 배만 했다.",
      ),
      mark(
        `남은 내각은 $${BAC}=(180-${b}-${c})^\\circ=${deg(a)}$이다. 삼각형에서 크기가 같은 각의 맞은편에 있는 변의 길이는 같고, 변의 길이가 같으면 그 맞은편 각의 크기도 같다. ${equality(a, b, c)}`,
        "남은 내각을 구했으나 길이가 같은 변을 모두 확인하지 못했거나, 각에서 대응하는 맞은편 변을 바르게 연결했다.",
        "세 맞은편 변을 각과 나란히 놓고, 각의 크기가 같은 짝을 모두 비교해도 된다.",
        "길이가 같은 변을 같은 각의 맞은편이 아닌 각을 이루는 변에서 골랐다.",
      ),
      angleRow(a, b, c),
    ),
  };
}

export const exteriorAngleChain = written({
  id: "reasoning-m2-high-isosceles-exterior-angle-chain",
  grade: "중2",
  section: isosceles,
  difficulty: "심화상",
  directSelectionOnly: true,
  geometryPoints: "ABCDEF",
  prerequisites: ["m1-06-02-c3", "m2-03-02-c3"],
  title: "밑변의 양쪽에서 이어지는 외각으로 이등변 여부 판정하기",
  insight:
    "큰 삼각형에서 양 끝 각을 복원한 뒤, 이등변삼각형이 한 개 있는 쪽과 두 개 이어진 쪽의 외각을 각각 되짚어 가운데 삼각형의 같은 변을 판정한다.",
  cases: [
    ...range(7, 14).map((f) => make(2 * f, f)),
    ...range(8, 15).map((f, i) => make(2 * f + 3 + (i % 3), f)),
    ...range(8, 12).map((f, i) => make(2 * f - 2 - (i % 3), f)),
    make(32, 13),
    make(34, 14),
    make(30, 15),
  ],
  inspect(content) {
    const [outer, gap] = readGivens(content, prompt);
    requireCondition(outer >= 115 && outer <= 165 && gap > 0 && gap < 40);
    // Search possible interior angles at B and C in the original triangle.
    // At each added vertex, take the supplement and halve the remaining angle sum.
    const endAngle = (at: number) => (180 - (180 - at)) / 2;
    const matches = range(1, 178).flatMap((b) =>
      range(1, 179 - b).flatMap((c) => {
        const d = endAngle(b);
        const f = endAngle(endAngle(c));
        return 180 - d - f === outer && d - f === gap ? [{ b, c, d, f }] : [];
      }),
    );
    requireCondition(matches.length === 1);
    const [{ b, c, d, f }] = matches;
    requireCondition(Number.isInteger(d) && Number.isInteger(f));
    const a = 180 - b - c;
    return {
      answer: conclusion(a, b, c),
      methods: [
        [`d+f=180-${outer}=${d + f}`, `d-f=${gap}`, `d=${d}`, `f=${f}`],
        [`=${deg(b)}$`],
        [`=${deg(2 * f)}$`, `=${deg(c)}$`],
        [`=${deg(a)}$`, equality(a, b, c)],
      ],
    };
  },
});
