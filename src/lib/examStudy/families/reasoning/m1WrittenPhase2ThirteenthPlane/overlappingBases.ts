import { angle, point, roman, segment } from "../challenge/notation";
import { mark, proof, response } from "../lessons/shared";
import { ray } from "../m3Cyclic/shared";
import { diagram, illustrated } from "../m3WrittenPhase2Sixth/geometry";
import { readGivens } from "../m2Phase2Written/readGivens";

const [AB, BC, CD, AC, DB, AP, DQ, CP, BQ, PB, QC] = [
  "AB",
  "BC",
  "CD",
  "AC",
  "DB",
  "AP",
  "DQ",
  "CP",
  "BQ",
  "PB",
  "QC",
].map(segment);
const equal = (left: string, right: string) => `$${left}=${right}$`;
const congruent = (left: string, right: string) =>
  `$\\triangle ${roman(left)}\\equiv\\triangle ${roman(right)}$`;
const outer = congruent("APC", "DQB");
const inner = congruent("CPB", "BQC");
const outside = equal(angle("PAC"), angle("QDB"));
const inside = equal(angle("PCA"), angle("QBD"));
const included = equal(angle("PCB"), angle("QBC"));

function print(end: number, middle: number, slant: number) {
  return `그림과 같이 한 직선 위에 점 ${"ABCD".split("").map(point).join(", ")}가 이 순서로 있고, 점 ${point("P")}와 점 ${point("Q")}는 직선의 같은 쪽에 있다. $${AB}=${CD}$이고 ${outside}, ${inside}이다. 길이의 단위가 $\\mathrm{cm}$일 때 $${AB}$의 길이는 $${end}$, $${BC}$의 길이는 $${middle}$, $${AP}$의 길이는 $${slant}$이다. $\\triangle ${roman("APC")}$와 $\\triangle ${roman("CPB")}$ 각각에 대하여 $\\triangle ${roman("DQB")}$와 $\\triangle ${roman("BQC")}$ 중 합동인 삼각형을 찾아 합동식과 근거를 쓰고, $${DB}$와 $${DQ}$의 길이를 구하시오.`;
}

function figure(end: number, middle: number, slant: number) {
  const right = 2 * end + middle;
  return diagram(
    {
      A: [0, 22],
      B: [end, 22],
      C: [end + middle, 22],
      D: [right, 22],
      P: [slant * 0.6, 22 - slant * 0.8],
      Q: [right - slant * 0.6, 22 - slant * 0.8],
    },
    {
      AD: ["A", "D"],
      AP: ["A", "P"],
      BP: ["B", "P"],
      CP: ["C", "P"],
      BQ: ["B", "Q"],
      CQ: ["C", "Q"],
      DQ: ["D", "Q"],
    },
    { A: "SW", B: "S", C: "S", D: "SE", P: "N", Q: "N" },
    {},
  );
}

function conclusion(base: number, slant: number) {
  return `${outer}, ${inner}이고, $${DB}=${base}\\,\\mathrm{cm}$, $${DQ}=${slant}\\,\\mathrm{cm}$이다.`;
}

function make(end: number, middle: number, slant: number) {
  const base = end + middle;
  const answer = conclusion(base, slant);
  return {
    parameters: { end, middle, slant },
    branch: "겹친 밑변으로 두 번 합동",
    content: print(end, middle, slant),
    figureSpec: figure(end, middle, slant),
    ...response(
      answer,
      "밑변 끝의 대응은 바깥쪽 점끼리, 공통 부분 끝의 점끼리 이루어진다.",
      mark(
        `$${AC}$는 $${AB}$와 $${BC}$의 길이를 더한 것이고, $${DB}$는 $${CD}$와 $${BC}$의 길이를 더한 것이다. 양 끝의 길이가 같으므로 ${equal(AC, DB)}이다. 두 길이는 각각 $${end}+${middle}=${base}\\,\\mathrm{cm}$이다.`,
        "두 밑변 가운데 하나를 두 선분의 합으로 나타냈다.",
        "두 밑변에서 공통 부분을 빼면 같은 길이가 남음을 이용해도 된다.",
        "두 밑변에 공통 부분이 있다는 사실만으로 길이가 같다고 했다.",
      ),
      mark(
        `같은 길이의 두 밑변 양 끝 각은 각각 ${outside}, ${inside}이다. 따라서 $\\mathrm{ASA}$ 합동으로 ${outer}이다. 대응변의 성질에서 ${equal(CP, BQ)}이고, $${DQ}$는 $${AP}$와 길이가 같아서 $${slant}\\,\\mathrm{cm}$이다.`,
        "같은 길이의 밑변 양 끝에서 각의 짝을 올바르게 밝혔다.",
        "꼭짓점의 대응 순서를 거꾸로 쓰되 양쪽 순서를 함께 맞추어도 된다.",
        "같다고 주어진 두 각을 다른 변의 양 끝 각으로 보았다.",
      ),
      mark(
        `반직선 $${ray("CA")}$와 $${ray("CB")}$는 같은 방향이고, 반직선 $${ray("BD")}$와 $${ray("BC")}$도 같은 방향이므로 ${included}이다. ${equal(CP, BQ)}이고 $${BC}$가 공통이므로 이 각은 두 쌍의 대응변 사이의 끼인각이다. 따라서 $\\mathrm{SAS}$ 합동으로 ${inner}이고 대응변의 성질에서 ${equal(PB, QC)}이다.`,
        "앞의 합동에서 얻은 변의 짝과 공통인 변을 찾았다.",
        "같은 방향인 반직선 대신 같은 밑변 위에 놓인 각의 두 변을 밝혀도 된다.",
        "두 삼각형이 같은 밑변을 공유한다는 사실만으로 합동이라고 했다.",
      ),
      `삼각형 $\\mathrm{ABP}$에서 $${AB}$와 $${AP}$의 길이의 합은 $${PB}$보다 크다. 따라서 $\\triangle \\mathrm{APC}$의 둘레는 $\\triangle \\mathrm{CPB}$의 둘레보다 크고, 오른쪽의 두 삼각형을 바꾸어 짝지을 수 없다.`,
    ),
  };
}

export const overlappingBases = illustrated({
  id: "reasoning-m1-lower-overlapping-bases",
  grade: "중1",
  section: "합동",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "겹치는 밑변의 두 합동 관계",
  insight:
    "겹치는 밑변의 끝 조각을 이용해 바깥 삼각형에서 합동을 얻고, 그 대응변과 공통 밑변을 이용해 안쪽 삼각형의 합동을 증명한다.",
  geometryPoints: "ABCDPQ",
  prerequisites: ["m1-05-01-c5", "m1-05-02-c1", "m1-05-06-c6"],
  cases: [
    make(5, 12, 10),
    make(7, 14, 15),
    make(7, 17, 10),
    make(10, 15, 20),
    make(6, 15, 15),
    make(9, 17, 20),
    make(8, 13, 10),
    make(10, 19, 15),
  ],
  inspect(content) {
    const [end, middle, slant] = readGivens(content, (e, m, s) =>
      print(e, m, s),
    );
    return {
      figure: figure(end, middle, slant),
      ...proof(
        conclusion(end + middle, slant),
        [equal(AC, DB), `$${end}+${middle}=${end + middle}\\,\\mathrm{cm}$`],
        [outside, inside, "$\\mathrm{ASA}$", outer, equal(CP, BQ)],
        [included, equal(CP, BQ), "$\\mathrm{SAS}$", inner],
      ),
    };
  },
});
