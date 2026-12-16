import { point, roman, segment } from "../challenge/notation";
import { requireCondition } from "../foundations/shared";
import { mark, proof, response } from "../lessons/shared";
import { withPointMarkers } from "../m1WrittenPhase2TwelfthGeometry/pointMarkers";
import { diagram, illustrated } from "../m3WrittenPhase2Sixth/geometry";
import { reasoningJosa } from "../reasoningJosa";

const tex = String.raw;
const [P, Q, T] = "PQT".split("").map(point);
const [AB, BC, CD, BP, DQ, AP, AQ, AD] = [
  "AB",
  "BC",
  "CD",
  "BP",
  "DQ",
  "AP",
  "AQ",
  "AD",
].map(segment);

function print(
  w: number,
  d: number,
  h: number,
  a: number,
  b: number,
  c: number,
) {
  return `높이가 $${h}$ 센티미터인 사각뿔의 밑면은 그림의 직사각형 $${roman("ABCD")}$이다. 선분 $${AB}$의 길이는 $${w}$ 센티미터이고 선분 $${BC}$의 길이는 $${d}$ 센티미터이다. 점 ${P}는 선분 $${BC}$의, 점 ${Q}는 선분 $${CD}$의 양 끝 사이에 있다. 사각뿔의 꼭대기 ${T}와 선분 $${AP}$를 지나는 평면, 그리고 ${T}와 선분 $${AQ}$를 지나는 평면으로 사각뿔을 자른다. 세 조각의 부피의 비가 밑면 $${roman("ABP")}$, $${roman("ADQ")}$, $${roman("APCQ")}$ 순서로 $${a}:${b}:${c}$가 되도록 두 점을 잡는다. 선분 $${BP}$와 $${DQ}$의 길이와 사각형을 밑면으로 하는 조각의 부피를 구하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`;
}

function figure() {
  return withPointMarkers(
    diagram(
      {
        A: [0, 15],
        B: [24, 15],
        C: [24, 0],
        D: [0, 0],
        P: [24, 8],
        Q: [10, 0],
      },
      {
        AB: ["A", "B"],
        BC: ["B", "C"],
        CD: ["C", "D"],
        DA: ["D", "A"],
        AP: ["A", "P"],
        AQ: ["A", "Q"],
      },
      { A: "SW", B: "SE", C: "NE", D: "NW", P: "E", Q: "N" },
      {},
    ),
    "P",
    "Q",
  );
}

function result(bp: number, dq: number, volume: number) {
  return `선분 $${BP}$의 길이는 $${bp}$ 센티미터, 선분 $${DQ}$의 길이는 $${dq}$ 센티미터이다. 사각형을 밑면으로 하는 조각의 부피는 $${volume}$ 세제곱센티미터이다.`;
}

function make(
  w: number,
  d: number,
  h: number,
  a: number,
  b: number,
  c: number,
) {
  const shares = a + b + c;
  const base = w * d;
  const areaABP = (base * a) / shares;
  const areaADQ = (base * b) / shares;
  const areaAPCQ = base - areaABP - areaADQ;
  const bp = (2 * areaABP) / w;
  const dq = (2 * areaADQ) / d;
  const volume = (areaAPCQ * h) / 3;
  return {
    parameters: { w, d, h, a, b, c },
    branch:
      a === b
        ? "두 삼각형 밑넓이가 같음"
        : a < b
          ? "ABP가 더 좁음"
          : "ADQ가 더 좁음",
    content: print(w, d, h, a, b, c),
    figureSpec: figure(),
    ...response(
      result(bp, dq, volume),
      `두 절단면이 모두 꼭대기 ${T}를 지난다. 밑면의 세 조각은 모두 원래 밑면과 같은 평면 위에 있어, 잘라 낸 세 뿔의 높이는 공통으로 $${h}$ 센티미터이다.`,
      mark(
        tex`뿔의 부피는 밑넓이와 높이의 곱의 $\frac{1}{3}$이다. 높이가 모두 같으므로 세 부피의 비는 세 밑넓이의 비와 같다. 전체 밑넓이가 $${w}\times ${d}=${base}$ 제곱센티미터이므로, 세 밑넓이는 각각 $${areaABP}$, $${areaADQ}$, $${areaAPCQ}$ 제곱센티미터이다.`,
        "세 조각의 높이가 같아 부피의 비를 밑넓이의 비로 옮길 수 있음을 밝혔다.",
        "전체 부피를 세 조각으로 나눈 뒤 각 부피를 공통 높이로 나누고 세 배 해도 된다.",
        "밑면의 변의 길이를 주어진 부피의 비로 나누었다.",
      ),
      mark(
        tex`삼각형 $${roman("ABP")}$에서 $${BP}$를 밑변으로 보면 높이는 선분 $${AB}$의 길이이다. 삼각형 $${roman("ADQ")}$에서 $${DQ}$를 밑변으로 보면 높이는 선분 $${AD}$의 길이이고, 이는 $${BC}$의 길이와 같다. 따라서 두 밑변의 길이는 각각 $2\times ${areaABP}\div ${w}=${bp}$, $2\times ${areaADQ}\div ${d}=${dq}$ 센티미터이다.`,
        "한 삼각형에서 직각을 이루는 두 변을 짝지어 미지의 길이를 구했다.",
        "각 삼각형 넓이가 직사각형 밑넓이에서 차지하는 비율을 이용해 두 변의 길이를 구해도 된다.",
        "삼각형의 높이로 직각을 이루지 않는 변을 사용했다.",
      ),
      `두 길이는 각각 $${d}$, $${w}$ 센티미터보다 작고 양수이므로 두 점은 주어진 변의 양 끝 사이에 있다. 각 삼각형의 높이를 고정하면 넓이에 따라 밑변의 길이가 하나로 정해져 두 점의 위치도 각각 하나로 정해진다.`,
      mark(
        tex`사각형을 밑면으로 하는 조각도 높이는 $${h}$ 센티미터이다. 따라서 부피는 $\frac{1}{3}\times ${areaAPCQ}\times ${h}=${volume}$ 세제곱센티미터이다.`,
        "가운데 조각의 밑넓이와 높이를 올바르게 사용했다.",
        "원래 사각뿔의 부피에서 두 삼각뿔의 부피를 빼도 된다.",
        "높이를 밑면의 변의 길이로 바꾸거나 기둥의 부피 공식을 사용했다.",
      ),
    ),
  };
}

export const sharedApex = illustrated({
  id: "reasoning-m1-lower-pyramid-shared-apex-cuts",
  grade: "중1",
  section: "뿔의 겉넓이와 부피",
  difficulty: "심화하",
  directSelectionOnly: true,
  title: "부피의 비를 맞추는 두 절단선 찾기",
  insight:
    "꼭대기를 함께 쓰는 뿔의 높이가 같음을 이용해 부피 조건을 밑면의 넓이 조건으로 바꾸고, 삼각형의 변 위에서 절단 위치를 되찾는다.",
  geometryPoints: "ABCDPQT",
  prerequisites: ["m1-07-01-c5", "e5-1-6-2-c2", "e5-1-6-4-c4"],
  cases: [
    make(12, 9, 6, 1, 1, 1),
    make(15, 20, 9, 1, 2, 2),
    make(15, 10, 12, 2, 1, 2),
    make(16, 24, 6, 3, 2, 3),
    make(18, 12, 9, 1, 1, 4),
    make(20, 15, 12, 2, 1, 2),
    make(18, 27, 6, 2, 3, 4),
    make(21, 14, 15, 3, 1, 3),
  ],
  inspect(content) {
    const [h, w, d] = [...content.matchAll(/\$(\d+)\$/g)].map(([, value]) =>
      Number(value),
    );
    const ratio = content.match(/\$(\d+):(\d+):(\d+)\$/);
    requireCondition(ratio !== null);
    const [a, b, c] = ratio.slice(1).map(Number);
    requireCondition(reasoningJosa(print(w, d, h, a, b, c)) === content);
    const shares = a + b + c;
    const bp = (2 * d * a) / shares;
    const dq = (2 * w * b) / shares;
    const volume = (w * d * h * c) / (3 * shares);
    return {
      figure: figure(),
      ...proof(
        result(bp, dq, volume),
        [(w * d * a) / shares, (w * d * b) / shares, (w * d * c) / shares],
        [tex`=${bp}$`, tex`=${dq}$`],
        tex`=${volume}$`,
      ),
    };
  },
});
