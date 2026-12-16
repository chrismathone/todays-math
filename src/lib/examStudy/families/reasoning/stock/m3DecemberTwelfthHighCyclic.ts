import assert from "node:assert/strict";
import { readNumbers } from "./m3DecemberAlgebra";
import { mark, m3StockTask as m3 } from "./reviewedCase";

const m = String.raw;
const section = "원주각의 활용";

export const diameterDiagonalAcrossTwoLegAssignments = m3({
  code: "m3-cyclic-diameter-diagonals-two-leg-assignments",
  section,
  difficulty: "심화상",
  geometryPoints: "ABCDK",
  title: "한 대각선이 지름인 사각형에서 다른 대각선의 두 길이",
  insight:
    "같은 호를 보는 원주각과 보조점으로 두 닮음 관계를 만들어, 두 직각변의 배치별 대각선 길이를 모두 구한다.",
  content: m`원 위에 서로 다른 네 점 $\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D}$가 이 순서로 있다. $\overline{\mathrm{AC}}$는 지름이며 길이는 $13$이다. 삼각형 $\mathrm{ABC}$에서 $\overline{\mathrm{AB}}=5$, $\overline{\mathrm{BC}}=12$이고, 삼각형 $\mathrm{ADC}$의 두 직각변 길이는 순서를 따지지 않으면 $5$와 $12$이다. 원주각과 삼각형의 닮음을 이용해 $\overline{\mathrm{BD}}$의 가능한 길이를 모두 구하시오.`,
  expected: m`$\overline{\mathrm{BD}}$의 길이는 $\frac{120}{13}$ 또는 $13$이다.`,
  steps: [
    m`$\angle\mathrm{DBC}$가 $\angle\mathrm{ABC}$의 내부에 놓이므로, 선분 $\overline{\mathrm{AC}}$ 위에 $\angle\mathrm{ABK}=\angle\mathrm{DBC}$가 되게 점 $\mathrm{K}$를 잡을 수 있다. 같은 호 $\mathrm{BC}$를 보는 $\angle\mathrm{BAK}$와 $\angle\mathrm{BDC}$가 같으므로 삼각형 $\mathrm{ABK}$와 $\mathrm{DBC}$는 이 순서로 닮았다.`,
    m`대응하는 변의 비에서 $\overline{\mathrm{AK}}\cdot\overline{\mathrm{BD}}=\overline{\mathrm{AB}}\cdot\overline{\mathrm{CD}}$이다. 한편 $\angle\mathrm{KBC}=\angle\mathrm{ABC}-\angle\mathrm{ABK}=\angle\mathrm{ABD}$이다. 같은 호 $\mathrm{AB}$를 보는 각으로 $\angle\mathrm{KCB}=\angle\mathrm{ADB}$이므로 삼각형 $\mathrm{KBC}$와 $\mathrm{ABD}$도 이 순서로 닮았다.`,
    m`둘째 닮음에서 $\overline{\mathrm{KC}}\cdot\overline{\mathrm{BD}}=\overline{\mathrm{BC}}\cdot\overline{\mathrm{AD}}$이다. 두 식을 더하면 $13\overline{\mathrm{BD}}=5\overline{\mathrm{CD}}+12\overline{\mathrm{AD}}$이다.`,
    m`$\overline{\mathrm{AD}}=5$, $\overline{\mathrm{CD}}=12$이면 오른쪽은 $5\cdot12+12\cdot5=120$이어서 $\overline{\mathrm{BD}}=\frac{120}{13}$이다. $\overline{\mathrm{AD}}=12$, $\overline{\mathrm{CD}}=5$이면 $5^2+12^2=169$이어서 $\overline{\mathrm{BD}}=13$이다.`,
    m`빗변이 $13$이고 두 직각변이 $5,12$인 삼각형은 $\overline{\mathrm{AC}}$의 $\mathrm{B}$ 반대쪽에 두 길이를 각각 바꾸어 놓아 그릴 수 있다. 지름에 대한 원주각 성질의 역으로 두 경우의 $\mathrm{D}$는 모두 원 위에 있다. 따라서 가능한 두 길이가 모두 실제로 성립한다.`,
  ],
  methods: [
    mark(
      m`보조점 $\mathrm{K}$에서 두 닮음을 보여 $\overline{\mathrm{AK}}\cdot\overline{\mathrm{BD}}=\overline{\mathrm{AB}}\cdot\overline{\mathrm{CD}}$와 $\overline{\mathrm{KC}}\cdot\overline{\mathrm{BD}}=\overline{\mathrm{BC}}\cdot\overline{\mathrm{AD}}$를 얻는다.`,
      "보조점의 한 닮음을 바르게 찾아 해당 선분의 곱 관계를 세운다.",
      "보조점을 대각선의 다른 쪽에 잡고 두 닮음을 사용해 같은 대각선 곱을 구한다.",
      "대각선이 지름인 경우 두 대각선도 길이가 항상 같다고 본다.",
    ),
    mark(
      m`두 직각변의 배치에서 $13\overline{\mathrm{BD}}=5\overline{\mathrm{CD}}+12\overline{\mathrm{AD}}$를 적용해 $\frac{120}{13}$, $13$을 각각 구하고 둘 다 그릴 수 있음을 확인한다.`,
      "두 배치 중 하나의 값이나 두 직각삼각형의 배치를 올바르게 설명한다.",
      "삼각형의 대칭과 지름 성질을 이용해 두 배치에서 한 값씩 직접 구해도 된다.",
      "두 변의 순서가 정해져 있다고 보아 한 경우만 구한다.",
    ),
  ],
  calculate(text) {
    const [diameter, a, b, c, d] = readNumbers(
      text,
      /지름이며 길이는 \$(\d+)\$.*\\mathrm\{AB\}\}=(\d+)\$.*\\mathrm\{BC\}\}=(\d+)\$.*순서를 따지지 않으면 \$(\d+)\$와 \$(\d+)\$/u,
    );
    assert(a ** 2 + b ** 2 === diameter ** 2 && c === a && d === b);
    // Place the diameter on an axis. The two possible vertices below
    // that axis are each determined by their distances from A and C.
    const xB = (a * a) / diameter;
    const yB = (a * b) / diameter;
    const diagonal = (leg: number) =>
      Math.hypot(xB - (leg * leg) / diameter, 2 * yB);
    assert(Math.abs(diagonal(c) - (2 * a * b) / diameter) < 1e-10);
    assert(Math.abs(diagonal(d) - diameter) < 1e-10);
    return {
      answer: m`$\overline{\mathrm{BD}}$의 길이는 $\frac{${2 * a * b}}{${diameter}}$ 또는 $${diameter}$이다.`,
      facts: [
        [
          m`\overline{\mathrm{AK}}\cdot\overline{\mathrm{BD}}=\overline{\mathrm{AB}}\cdot\overline{\mathrm{CD}}`,
          m`\overline{\mathrm{KC}}\cdot\overline{\mathrm{BD}}=\overline{\mathrm{BC}}\cdot\overline{\mathrm{AD}}`,
        ],
        [
          m`${diameter}\overline{\mathrm{BD}}=${a}\overline{\mathrm{CD}}+${b}\overline{\mathrm{AD}}`,
          m`\frac{${2 * a * b}}{${diameter}}`,
        ],
      ],
    };
  },
});

export const threePerpendicularFeetOnOneLine = m3({
  code: "m3-cyclic-three-feet-two-diameter-circles",
  section,
  difficulty: "심화상",
  geometryPoints: "ABCPXYZ",
  title: "수선의 발 세 개가 한 직선에 놓이는지 판정",
  insight:
    "수선의 발이 들어가는 두 지름의 원에서 같은 호의 각을 각각 찾고, 두 각을 모아 한 직선임을 증명한다.",
  content: m`삼각형 $\mathrm{ABC}$의 외접원에서 $\mathrm{C}$를 포함하지 않는 호 $\mathrm{AB}$ 내부에 점 $\mathrm{P}$가 있다. $\angle\mathrm{BAC}=65^{\circ}$, $\angle\mathrm{ABC}=55^{\circ}$, $\angle\mathrm{PAB}=45^{\circ}$이다. $\mathrm{P}$에서 변 $\overline{\mathrm{BC}},\overline{\mathrm{CA}},\overline{\mathrm{AB}}$가 놓인 직선에 내린 수선의 발을 각각 $\mathrm{X},\mathrm{Y},\mathrm{Z}$라 한다. 세 발이 한 직선 위에 있는지 설명하고 $\angle\mathrm{BZX}$의 크기를 구하시오.`,
  expected: m`$\mathrm{X},\mathrm{Y},\mathrm{Z}$는 한 직선 위에 있고 $\angle\mathrm{BZX}=20^{\circ}$이다.`,
  steps: [
    m`$\mathrm{P},\mathrm{C}$가 직선 $\overleftrightarrow{\mathrm{AB}}$의 반대쪽이므로 $\angle\mathrm{PAC}=45^{\circ}+65^{\circ}=110^{\circ}$이다. 원에 내접한 사각형 $\mathrm{APBC}$의 맞은편 내각 관계에서 $\angle\mathrm{PBC}=70^{\circ}$이다. 또한 $\angle\mathrm{BCP}=\angle\mathrm{BAP}=45^{\circ}$이다.`,
    m`$\angle\mathrm{PBC}$와 $\angle\mathrm{BCP}$가 모두 예각이므로 $\mathrm{X}$는 $\mathrm{B}$와 $\mathrm{C}$ 사이에 있다. $\angle\mathrm{PAC}$는 둔각이어서 $\mathrm{Y}$는 $\mathrm{C}$에서 $\mathrm{A}$를 지나 연장한 쪽에 있고, $\angle\mathrm{PAY}=180^{\circ}-110^{\circ}=70^{\circ}$이다. $\angle\mathrm{PBA}=70^{\circ}-55^{\circ}=15^{\circ}$이고 $\angle\mathrm{PAB}=45^{\circ}$이므로 $\mathrm{Z}$는 $\mathrm{A}$와 $\mathrm{B}$ 사이에 있다.`,
    m`$\angle\mathrm{PXB}$와 $\angle\mathrm{PZB}$는 모두 직각이므로 $\mathrm{P},\mathrm{X},\mathrm{B},\mathrm{Z}$는 지름이 $\overline{\mathrm{PB}}$인 원 위에 있다. $\mathrm{P},\mathrm{Z}$가 직선 $\overleftrightarrow{\mathrm{BX}}$의 같은 쪽이므로 같은 호 $\mathrm{BX}$를 보는 $\angle\mathrm{BZX}=\angle\mathrm{BPX}=90^{\circ}-70^{\circ}=20^{\circ}$이다.`,
    m`마찬가지로 $\angle\mathrm{PYA}$와 $\angle\mathrm{PZA}$가 직각이어서 $\mathrm{P},\mathrm{Y},\mathrm{A},\mathrm{Z}$는 지름이 $\overline{\mathrm{PA}}$인 원 위에 있다. $\mathrm{Z}$와 $\mathrm{P}$가 직선 $\overleftrightarrow{\mathrm{AY}}$의 같은 쪽이므로 $\angle\mathrm{AZY}=\angle\mathrm{APY}=90^{\circ}-70^{\circ}=20^{\circ}$이다.`,
    m`$\mathrm{X}$는 $\mathrm{C}$와 같은 쪽에 있고 $\mathrm{Y}$는 직선 $\overleftrightarrow{\mathrm{AB}}$의 반대쪽이다. $\mathrm{Z}$에서 서로 반대인 반직선 $\overrightarrow{\mathrm{ZB}},\overrightarrow{\mathrm{ZA}}$에 대하여 반직선 $\overrightarrow{\mathrm{ZX}},\overrightarrow{\mathrm{ZY}}$가 만드는 각이 각각 $20^{\circ}$이다. 같은 크기로 양쪽에서 빗겨 있으므로 두 반직선 $\overrightarrow{\mathrm{ZX}},\overrightarrow{\mathrm{ZY}}$는 서로 반대 방향이고, 세 발은 한 직선 위에 있다.`,
  ],
  methods: [
    mark(
      m`원에 내접한 사각형에서 $\angle\mathrm{PAC}=45^{\circ}+65^{\circ}=110^{\circ}$, $\angle\mathrm{PBC}=70^{\circ}$를 구하고 두 지름의 원을 찾아 수선의 발의 위치를 구별한다.`,
      "맞은편 내각의 관계를 바르게 구하거나 수선의 발을 포함하는 원 한 개를 찾는다.",
      "각의 위치를 먼저 표시해 세 수선의 발이 각 변의 내부인지 연장 위인지 판단한다.",
      "세 수선의 발이 처음부터 모두 삼각형의 세 변 위에 있다고 본다.",
    ),
    mark(
      m`두 원에서 $\angle\mathrm{BZX}=\angle\mathrm{BPX}=90^{\circ}-70^{\circ}=20^{\circ}$, $\angle\mathrm{AZY}=\angle\mathrm{APY}=90^{\circ}-70^{\circ}=20^{\circ}$를 얻고, 밑변의 반대쪽에서 두 방향이 평각을 이룸을 보인다.`,
      "두 각 중 하나를 맞히거나 같은 직선이라는 근거를 부분적으로 설명한다.",
      m`직선 한쪽의 세 인접각의 합을 $180^{\circ}$로 계산해 섬세하게 확인한다.`,
      "각 두 개의 수치가 같기만 하면 두 반직선이 서로 반대 방향이라고 단정한다.",
    ),
  ],
  calculate(text) {
    const [A, B, fromA] = readNumbers(
      text,
      /\\angle\\mathrm\{BAC\}=(\d+)\^\{\\circ\}.*\\angle\\mathrm\{ABC\}=(\d+)\^\{\\circ\}.*\\angle\\mathrm\{PAB\}=(\d+)\^\{\\circ\}/u,
    );
    const C = 180 - A - B;
    const atB = C - fromA;
    assert(0 < atB && B + atB < 90 && A + fromA > 90);
    // Point coordinates use AB = 1. Project P independently onto the
    // two side lines by taking dot products with their unit directions.
    const radians = (degrees: number) => (degrees * Math.PI) / 180;
    const p = Math.sin(radians(atB)) / Math.sin(radians(180 - C));
    const P = [p * Math.cos(radians(fromA)), -p * Math.sin(radians(fromA))];
    const directionA = [Math.cos(radians(A)), Math.sin(radians(A))];
    const directionB = [-Math.cos(radians(B)), Math.sin(radians(B))];
    const dotA = P[0] * directionA[0] + P[1] * directionA[1];
    const dotB = (P[0] - 1) * directionB[0] + P[1] * directionB[1];
    const slopeX = (dotB * directionB[1]) / (1 + dotB * directionB[0] - P[0]);
    const slopeY = (dotA * directionA[1]) / (dotA * directionA[0] - P[0]);
    assert(Math.abs(slopeX - slopeY) < 1e-10 && dotA < 0 && dotB > 0);
    const angle = Math.round((Math.atan(slopeX) * 180) / Math.PI);
    const atPBX = 90 - angle;
    return {
      answer: m`$\mathrm{X},\mathrm{Y},\mathrm{Z}$는 한 직선 위에 있고 $\angle\mathrm{BZX}=${angle}^{\circ}$이다.`,
      facts: [
        [
          m`\angle\mathrm{PAC}=${fromA}^{\circ}+${A}^{\circ}=${fromA + A}^{\circ}`,
          m`\angle\mathrm{PBC}=${atPBX}^{\circ}`,
        ],
        [
          m`\angle\mathrm{BZX}=\angle\mathrm{BPX}=90^{\circ}-${atPBX}^{\circ}=${angle}^{\circ}`,
          m`\angle\mathrm{AZY}=\angle\mathrm{APY}=90^{\circ}-${atPBX}^{\circ}=${angle}^{\circ}`,
        ],
      ],
    };
  },
});

export const threeCornerCirclesMeet = m3({
  code: "m3-cyclic-three-corner-circles-common-point",
  section,
  difficulty: "심화상",
  geometryPoints: "ABCDEFP",
  title: "삼각형 세 모서리에서 그린 원의 공통점",
  insight:
    "두 원에서 대각의 보각을 읽고 공통점 둘레의 각을 연결해 세 번째 원에 속하는지 판정한다.",
  content: m`삼각형 $\mathrm{ABC}$에서 $\angle\mathrm{BAC}=65^{\circ}$, $\angle\mathrm{ABC}=55^{\circ}$이다. 각 변 $\overline{\mathrm{BC}},\overline{\mathrm{CA}},\overline{\mathrm{AB}}$의 내부에 각각 $\mathrm{D},\mathrm{E},\mathrm{F}$를 잡는다. 세 점 $\mathrm{A},\mathrm{E},\mathrm{F}$를 지나는 원과 세 점 $\mathrm{B},\mathrm{F},\mathrm{D}$를 지나는 원이 $\mathrm{F}$와 또 다른 점 $\mathrm{P}$에서 만난다. $\mathrm{P}$가 삼각형 $\mathrm{DEF}$의 내부에 있을 때, $\mathrm{P}$가 세 점 $\mathrm{C},\mathrm{D},\mathrm{E}$를 지나는 원에도 놓이는지 설명하고 $\angle\mathrm{DPE}$를 구하시오.`,
  expected: m`$\mathrm{P}$는 세 점 $\mathrm{C},\mathrm{D},\mathrm{E}$를 지나는 원 위에 있고 $\angle\mathrm{DPE}=120^{\circ}$이다.`,
  steps: [
    m`점 $\mathrm{P}$는 삼각형 $\mathrm{DEF}$ 안에 있으므로 직선 $\overleftrightarrow{\mathrm{EF}}$에서 $\mathrm{A}$와 반대쪽에 있고, 직선 $\overleftrightarrow{\mathrm{FD}}$에서 $\mathrm{B}$와 반대쪽에 있다. 따라서 앞의 두 원에서 각각 반대쪽 호를 바라보는 원주각 두 개의 합이 평각이다.`,
    m`첫째 원에서는 $\angle\mathrm{EAF}=65^{\circ}$와 $\angle\mathrm{EPF}$가 서로 마주 보는 각이다. 그러므로 $\angle\mathrm{EPF}=180^{\circ}-65^{\circ}=115^{\circ}$이다. 둘째 원에서는 $\angle\mathrm{FBD}=55^{\circ}$여서 $\angle\mathrm{FPD}=180^{\circ}-55^{\circ}=125^{\circ}$이다.`,
    m`$\mathrm{P}$가 삼각형 내부에 있어 세 꼭짓점으로 향하는 반직선은 한 바퀴를 세 각으로 정확히 나눈다. 따라서 $\angle\mathrm{DPE}=360^{\circ}-115^{\circ}-125^{\circ}=120^{\circ}$이다.`,
    m`삼각형 $\mathrm{ABC}$에서 $\angle\mathrm{DCE}=180^{\circ}-65^{\circ}-55^{\circ}=60^{\circ}$이다. 또 $\mathrm{C},\mathrm{P}$는 직선 $\overleftrightarrow{\mathrm{DE}}$의 반대쪽에 놓인다. 따라서 $\mathrm{C},\mathrm{P}$에서 바라보는 현 $\overline{\mathrm{DE}}$에 대한 두 각의 합이 $60^{\circ}+120^{\circ}=180^{\circ}$이다.`,
    m`두 점이 현의 반대쪽에서 현을 보며 두 각의 합이 평각이므로, 두 점과 현의 양 끝은 한 원 위에 있다. 따라서 $\mathrm{P}$는 $\mathrm{C},\mathrm{D},\mathrm{E}$를 지나는 세 번째 원에 놓인다.`,
  ],
  methods: [
    mark(
      m`첫째 원에서 $\angle\mathrm{EPF}=180^{\circ}-65^{\circ}=115^{\circ}$, 둘째 원에서 $\angle\mathrm{FPD}=180^{\circ}-55^{\circ}=125^{\circ}$를 구한다.`,
      "한 원에서 맞은편 두 각이 보각임을 근거로 한 각을 바르게 구한다.",
      "같은 현에 대해 꼭짓점이 서로 반대쪽인 원주각의 합을 적용한다.",
      "서로 반대쪽에서 현을 봐도 두 원주각이 같다고 본다.",
    ),
    mark(
      m`$360^{\circ}-115^{\circ}-125^{\circ}=120^{\circ}$로 남은 각을 구하고 $60^{\circ}+120^{\circ}=180^{\circ}$ 및 $\mathrm{C},\mathrm{P}$의 위치를 이용해 세 번째 원 위에 있음을 보인다.`,
      "교점에서의 남은 각 또는 세 번째 원에 속하는 이유 중 하나를 옳게 설명한다.",
      "주어진 두 각을 문자로 둔 뒤 맞은편 두 각의 합이 평각임을 일반식으로 보여도 된다.",
      "교점의 세 각의 합을 삼각형의 내각과 같게 둔다.",
    ),
  ],
  calculate(text) {
    const [a, b] = readNumbers(
      text,
      /\\angle\\mathrm\{BAC\}=(\d+)\^\{\\circ\}.*\\angle\\mathrm\{ABC\}=(\d+)\^\{\\circ\}/u,
    );
    const c = 180 - a - b;
    assert(a > 0 && b > 0 && c > 0);
    // The changes in direction of the three rays sum to one turn.
    // Compute the remaining turn directly as 180° minus angle C.
    const angle = 180 - c;
    return {
      answer: m`$\mathrm{P}$는 세 점 $\mathrm{C},\mathrm{D},\mathrm{E}$를 지나는 원 위에 있고 $\angle\mathrm{DPE}=${angle}^{\circ}$이다.`,
      facts: [
        [
          m`\angle\mathrm{EPF}=180^{\circ}-${a}^{\circ}=${180 - a}^{\circ}`,
          m`\angle\mathrm{FPD}=180^{\circ}-${b}^{\circ}=${180 - b}^{\circ}`,
        ],
        [
          m`360^{\circ}-${180 - a}^{\circ}-${180 - b}^{\circ}=${angle}^{\circ}`,
          m`${c}^{\circ}+${angle}^{\circ}=180^{\circ}`,
        ],
      ],
    };
  },
});
