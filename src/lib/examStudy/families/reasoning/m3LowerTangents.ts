import { stableStringify } from "../../identity";
import { mark, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import { angle, line, roman, segment } from "./m3Cyclic/shared";
import type { ReasoningFamily } from "./types";

const section = "원의 접선";
const tex = String.raw;
const [A, B, C, O, P] = Array.from("ABCOP", roman);
const [oa, ob, op, pa, pb, pc, bc] = [
  "OA",
  "OB",
  "OP",
  "PA",
  "PB",
  "PC",
  "BC",
].map(segment);
const [pab, oab, abo, aob, apo, bpo] = [
  "PAB",
  "OAB",
  "ABO",
  "AOB",
  "APO",
  "BPO",
].map(angle);
const deg = (n: number) => tex`${n}^{\circ}`;
const tri = (names: string) => tex`\triangle${roman(names)}`;
const style = { padding: 16, font_size: 18 };

function chordFigure(observed: number) {
  const acute = observed < 90;
  const radius = 68;
  const chordDirection = ((acute ? observed : 180 - observed) * Math.PI) / 180;
  const bx = radius * Math.sin(2 * chordDirection);
  const by = radius * (Math.cos(2 * chordDirection) - 1);
  return {
    version: 2,
    style,
    circles: { c: { center: "O", radius } },
    points: {
      A: [0, 0],
      B: [bx, by],
      O: [0, -radius],
      P: { x: acute ? 103 : -92, y: 0, dot: true },
      left: [-117, 0],
      right: [130, 0],
    },
    labels: {
      A: { text: "A", dx: 0, dy: 15 },
      B: {
        text: "B",
        dx: (17 * bx) / radius,
        dy: (17 * (by + radius)) / radius,
      },
      O: { text: "O", dx: -14, dy: -4 },
      P: { text: "P", dx: 2, dy: 14 },
    },
    segments: {
      tangent: ["left", "right"],
      AB: ["A", "B"],
      OA: ["O", "A"],
      OB: ["O", "B"],
    },
    angles: {
      rightA: { vertex: "A", points: ["O", "left"], right: true, radius: 12 },
    },
  };
}

function bisectorFigure(nearerC: boolean) {
  // Points A and B are the perpendicular feet from O to the two rays.
  // Vary which side of B contains C without putting numerical lengths on the drawing.
  const distance = nearerC ? 72 : 177;
  return {
    version: 2,
    style,
    circles: { c: { center: "O", radius: 96 } },
    points: {
      P: [0, 0],
      A: [102.4, -76.8],
      B: [102.4, 76.8],
      C: { x: 0.8 * distance, y: 0.6 * distance, dot: true },
      O: [160, 0],
      top: [166.4, -124.8],
      bottom: [166.4, 124.8],
    },
    labels: {
      P: { text: "P", dx: -15, dy: 0 },
      A: { text: "A", dx: -9, dy: -15 },
      B: { text: "B", dx: -9, dy: 15 },
      C: { text: "C", dx: -4, dy: 16 },
      O: { text: "O", dx: 13, dy: -10 },
    },
    segments: {
      upperRay: ["P", "top"],
      lowerRay: ["P", "bottom"],
      OP: { points: ["O", "P"], dash: "4 3" },
      OA: ["O", "A"],
      OB: ["O", "B"],
    },
    angles: {
      rightA: { vertex: "A", points: ["O", "top"], right: true, radius: 12 },
      rightB: { vertex: "B", points: ["O", "bottom"], right: true, radius: 12 },
    },
  };
}

function chordAnswer(base: number, central: number) {
  return `$${abo}=${deg(base)}$, $${aob}=${deg(central)}$`;
}

function readChord(content: string) {
  const [observed] = read(
    content,
    /^중심이 \$\\mathrm\{O\}\$인 원 위의 서로 다른 두 점을 \$\\mathrm\{A\}\$, \$\\mathrm\{B\}\$라 한다\. 점 \$\\mathrm\{A\}\$에서 원에 접하는 직선 위에 \$\\mathrm\{A\}\$와 다른 점 \$\\mathrm\{P\}\$가 있다\. \$\\angle\s*\\mathrm\{PAB\}=(\d+)\^\{\\circ\}\$일 때 \$\\angle\s*\\mathrm\{ABO\}\$와 \$\\angle\s*\\mathrm\{AOB\}\$의 크기를 구하고 그 까닭을 설명하시오\. 그림은 점과 선분의 위치 관계를 나타낸다\.$/,
  ).map(Number);
  requireCondition(observed > 0 && observed < 180 && observed !== 90);
  // Intersect the chord ray with a unit circle centered one unit above
  // the contact. Recover the central angle from its two radius vectors.
  const bearing = (observed * Math.PI) / 180;
  const chord = 2 * Math.sin(bearing);
  const projection = 1 - chord * Math.sin(bearing);
  const central = Math.round(
    (Math.acos(Math.max(-1, Math.min(1, projection))) * 180) / Math.PI,
  );
  const base = (180 - central) / 2;
  requireCondition(Number.isInteger(base) && base > 0 && central > 0);
  return { observed, base, central };
}

const chordCenterAngle: ReasoningFamily = {
  id: "reasoning-m3-lower-tangent-chord-center-angle",
  grade: "중3",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABOP",
  title: "접선에서 재는 방향을 구별해 중심각 구하기",
  insight:
    "접선과 현이 만든 각이 예각인지 둔각인지 판단하고, 반지름에 수직인 접선에서 이등변삼각형의 밑각으로 옮겨 중심각을 구한다.",
  cases: range(24, 39).flatMap((small) =>
    [false, true].map((acute) => {
      const observed = acute ? small : 180 - small;
      const base = 90 - small;
      const central = 180 - 2 * base;
      return {
        parameters: { observed },
        branch: acute ? "주어진 각이 예각" : "주어진 각이 둔각",
        figureSpec: chordFigure(observed),
        content: tex`중심이 $${O}$인 원 위의 서로 다른 두 점을 $${A}$, $${B}$라 한다. 점 $${A}$에서 원에 접하는 직선 위에 $${A}$와 다른 점 $${P}$가 있다. $${pab}=${deg(observed)}$일 때 $${abo}$와 $${aob}$의 크기를 구하고 그 까닭을 설명하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`,
        ...response(
          chordAnswer(base, central),
          tex`접점 $${A}$를 지나는 접선은 반지름 $${oa}$와 수직이다. 원 위의 다른 점인 $${B}$는 이 접선에서 중심 쪽에 있다.`,
          acute
            ? tex`주어진 $${pab}$가 예각이므로 $${line("AP")}$를 따라 $${P}$ 쪽으로 뻗은 반직선은 직선 $${line("OA")}$를 기준으로 $${B}$와 같은 쪽에 있고 반지름과 수직이다.`
            : tex`주어진 $${pab}$가 둔각이므로 접선에서 $${P}$의 반대 방향과 반직선 $\overrightarrow{\mathrm{AB}}$가 이루는 각이 $${deg(180)}-${deg(observed)}=${deg(small)}$인 예각이다.`,
          mark(
            tex`$${B}$ 쪽 접선 방향에서 반지름 방향까지는 직각이고, 그 사이에 $${A}$에서 $${B}$로 향하는 반직선이 놓인다. 따라서 $${oab}=${deg(90)}-${deg(small)}=${deg(base)}$이다.`,
            "반지름과 접선이 수직임을 밝히고 주어진 각을 쓸 접선의 방향을 바르게 골랐거나, 밑각을 바르게 구했다.",
            tex`접선 방향과 반지름 방향을 한 평각 안에서 나누어 $${oab}$를 직접 구해도 된다.`,
            "주어진 둔각의 방향을 그대로 사용하여 밑각을 음수로 계산했다.",
          ),
          mark(
            tex`$${oa}=${ob}$이므로 $${tri("AOB")}$는 이등변삼각형이고 두 밑각은 같다. 그러므로 $${abo}=${deg(base)}$이고, 내각의 합에서 $${aob}=${deg(180)}-2\times${deg(base)}=${deg(central)}$이다.`,
            "두 반지름이 같아 두 밑각이 같다고 설명했거나, 한 요구 각을 바르게 계산했다.",
            "두 밑각을 각각 빼는 식으로 중심각을 설명해도 된다.",
            "접선과 현이 이룬 각을 그대로 중심각으로 사용했다.",
          ),
          tex`구한 두 밑각과 중심각의 합은 $2\times${deg(base)}+${deg(central)}=${deg(180)}$이다.`,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { observed, base, central } = readChord(content);
    requireCondition(
      stableStringify(figure) === stableStringify(chordFigure(observed)),
    );
    return chordAnswer(base, central);
  },
  methodEvidence(content) {
    const { base, central } = readChord(content);
    return [[`=${deg(base)}$`], [`=${deg(base)}$`, `=${deg(central)}$`]];
  },
};

const bisectorAnswer = (paLength: number, pcLength: number) =>
  `점 $${B}$에서 접하고, $${bc}=${Math.abs(paLength - pcLength)}$이다.`;

function readBisector(content: string) {
  const [first, second] = read(
    content,
    /^예각 \$\\angle\s*\\mathrm\{APC\}\$의 이등분선 위에 점 \$\\mathrm\{O\}\$가 있다\. 중심이 \$\\mathrm\{O\}\$인 원은 반직선 \$\\overrightarrow\{\\mathrm\{PA\}\}\$에 점 \$\\mathrm\{A\}\$에서 접한다\. 점 \$\\mathrm\{O\}\$에서 직선 \$\\overleftrightarrow\{\\mathrm\{PC\}\}\$에 내린 수선의 발을 \$\\mathrm\{B\}\$라 한다\. \$\\overline\{\\mathrm\{PA\}\}=(\d+)\$, \$\\overline\{\\mathrm\{PC\}\}=(\d+)\$일 때, 이 원이 반직선 \$\\overrightarrow\{\\mathrm\{PC\}\}\$에 접하는지 판단하고 \$\\overline\{\\mathrm\{BC\}\}\$의 길이를 구하시오\. 그림은 점과 선분의 위치 관계를 나타낸다\.$/,
  ).map(Number);
  requireCondition(first > 0 && second > 0 && first !== second);
  return { first, second };
}

const bisectorFoot: ReasoningFamily = {
  id: "reasoning-m3-lower-tangent-bisector-foot",
  grade: "중3",
  section,
  difficulty: "심화하",
  directSelectionOnly: true,
  geometryPoints: "ABCOP",
  title: "이등분선 위의 중심에서 두 번째 접점 판정하기",
  insight:
    "한 접점에서의 직각과 같은 예각을 이용해 두 직각삼각형의 합동을 확인한다. 수선의 발이 원 위의 접점인지 판단하고 같은 접선 길이로 다른 점과의 거리를 계산한다.",
  cases: range(8, 23).flatMap((first, i) =>
    [-1, 1].map((direction) => {
      const second = first + direction * (3 + (i % 4));
      const nearerC = second < first;
      return {
        parameters: { first, second },
        branch: nearerC
          ? "다른 표시점이 접점보다 가까움"
          : "다른 표시점이 접점 너머에 있음",
        figureSpec: bisectorFigure(nearerC),
        content: tex`예각 $${angle("APC")}$의 이등분선 위에 점 $${O}$가 있다. 중심이 $${O}$인 원은 반직선 $\overrightarrow{\mathrm{PA}}$에 점 $${A}$에서 접한다. 점 $${O}$에서 직선 $${line("PC")}$에 내린 수선의 발을 $${B}$라 한다. $${pa}=${first}$, $${pc}=${second}$일 때, 이 원이 반직선 $\overrightarrow{\mathrm{PC}}$에 접하는지 판단하고 $${bc}$의 길이를 구하시오. 그림은 점과 선분의 위치 관계를 나타낸다.`,
        ...response(
          bisectorAnswer(first, second),
          tex`$${O}$는 예각 $${angle("APC")}$의 이등분선 위에 있으므로 $${op}$가 반직선 $\overrightarrow{\mathrm{PC}}$와 이루는 각도 예각이다. 따라서 수선의 발 $${B}$는 그 반직선 위에 있다.`,
          mark(
            tex`접점 $${A}$에서는 $${oa}\perp${pa}$이고, 수선의 발 $${B}$에서는 $${ob}\perp${pb}$이다. 두 직각삼각형 $${tri("PAO")}$와 $${tri("PBO")}$는 빗변 $${op}$가 공통이고 $${apo}=${bpo}$이므로 합동이다. 따라서 $${oa}=${ob}$이고 $${pa}=${pb}$이다.`,
            "두 삼각형의 공통 빗변과 같은 예각을 찾았거나, 합동 조건을 세워 대응하는 길이 하나를 바르게 짝지었다.",
            "이등분선 위의 점에서 각의 두 변까지의 수직 거리가 같다는 성질을 이용해도 된다.",
            "각이 같다는 이유만으로 공통 빗변을 확인하지 않고 두 삼각형의 크기도 같다고 했다.",
          ),
          tex`두 점 $${B}$, $${C}$는 $${P}$에서 같은 방향에 있다. 합동에서 $${pb}=${pa}=${first}$이므로 주어진 $${pc}=${second}$와 비교하여 점의 순서를 정할 수 있다.`,
          mark(
            tex`$${ob}$는 반지름 $${oa}$와 길이가 같으므로 $${B}$는 원 위에 있다. 또한 $${ob}\perp${pb}$이므로 반직선 $\overrightarrow{\mathrm{PC}}$는 점 $${B}$에서 이 원에 접한다. 반직선 위의 점은 ${nearerC ? `$${P}$, $${C}$, $${B}$` : `$${P}$, $${B}$, $${C}$`}의 순서이다. 따라서 $${bc}=${Math.max(first, second)}-${Math.min(first, second)}=${Math.abs(first - second)}$이다.`,
            tex`$${B}$가 접점임을 원 위의 점과 수직 조건을 함께 써서 설명했거나, 같은 접선 길이로 $${pb}$를 바르게 구했다.`,
            tex`접점 $${B}$를 확인한 뒤 한 외부점에서 그은 두 접선분의 길이가 같음을 사용해도 된다.`,
            tex`$${B}$와 $${C}$가 $${P}$에서 같은 방향에 있는데 두 거리를 더했다.`,
          ),
          tex`$${nearerC ? pc : pb}+${bc}=${Math.min(first, second)}+${Math.abs(first - second)}=${Math.max(first, second)}$이므로 점의 순서와 거리도 서로 맞는다.`,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { first, second } = readBisector(content);
    // Reflection across the printed angle bisector fixes P and O and sends
    // the first contact to the perpendicular foot on the other ray.
    requireCondition(
      stableStringify(figure) ===
        stableStringify(bisectorFigure(second < first)),
    );
    return bisectorAnswer(first, second);
  },
  methodEvidence(content) {
    const { first, second } = readBisector(content);
    return [
      [`$${oa}=${ob}$`, `$${pa}=${pb}$`],
      ["에서 이 원에 접한다", `=${Math.abs(first - second)}$`],
    ];
  },
};

export const m3LowerTangents = [chordCenterAngle, bisectorFoot];
