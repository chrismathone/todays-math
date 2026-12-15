import { stableStringify } from "../../identity";
import { only, read, requireCondition } from "./foundations/shared";
import { range, response } from "./lessons/shared";
import {
  angle,
  deg,
  mark,
  plane,
  properties,
  roman,
  segment,
  triangle,
} from "./m2Plane/common";

const tex = String.raw;
type Position = [number, number];
const boundary = {
  AB: ["A", "B"],
  BC: ["B", "C"],
  CD: ["C", "D"],
  AD: ["A", "D"],
};
const labels = {
  A: { text: "A", dx: -12, dy: 14 },
  B: { text: "B", dx: 12, dy: 14 },
  C: { text: "C", dx: 12, dy: -14 },
  D: { text: "D", dx: -12, dy: -14 },
};
const style = { padding: 15, font_size: 19 };

function angleFigure(acuteAtA: boolean, nearABIsLarger: boolean) {
  // Four schematic versions preserve both angle comparisons, without
  // encoding the printed numerical measures as ruler/protractor data.
  const full = ((acuteAtA ? 69 : 113) * Math.PI) / 180;
  const part = full / 2 + (nearABIsLarger ? 0.16 : -0.16);
  const width = 185;
  const side = (width * Math.sin(part)) / Math.sin(full - part);
  const x = Math.round(side * Math.cos(full));
  const y = -Math.round(side * Math.sin(full));
  return {
    version: 2,
    style,
    points: { A: [0, 0], B: [width, 0], C: [width + x, y], D: [x, y] },
    labels,
    segments: { ...boundary, AC: ["A", "C"] },
  };
}

function lengthFigure(eFirstHalf: boolean) {
  const width = 190;
  const inset = eFirstHalf ? 62 : 116;
  const skew = 38,
    height = 106;
  const points: Record<string, Position> = {
    A: [0, 0],
    B: [width, 0],
    C: [width + skew, -height],
    D: [skew, -height],
    E: [inset, 0],
    F: [skew + width - inset, -height],
  };
  return {
    version: 2,
    style,
    points,
    labels: {
      ...labels,
      E: { text: "E", dx: 0, dy: 14 },
      F: { text: "F", dx: 0, dy: -14 },
    },
    segments: { ...boundary, AF: ["A", "F"], CE: ["C", "E"] },
  };
}

const [ab, bc, cd, da, ae, be, cf, df, af, ce] = [
  "AB",
  "BC",
  "CD",
  "DA",
  "AE",
  "BE",
  "CF",
  "DF",
  "AF",
  "CE",
].map(segment);
const [dAB, aBC, bAC, dCA, cAD, aCB, aDF, cBE] = [
  "DAB",
  "ABC",
  "BAC",
  "DCA",
  "CAD",
  "ACB",
  "ADF",
  "CBE",
].map(angle);

const angleAnswer = (atA: number, atC: number) =>
  `$${bAC}=${deg(atA)}$, $${aCB}=${deg(atC)}$`;
const lengthAnswer = (remaining: number, joined: number) =>
  `$${df}=${remaining}$, $${ce}=${joined}$`;

function angleProof(content: string) {
  const [neighbor, neighborDirection, cut, cutDirection] = read(
    content,
    /^평행사변형 \$\\mathrm\{ABCD\}\$의 대각선 \$\\overline\{\\mathrm\{AC\}\}\$를 그었다\. \$\\angle\s*\\mathrm\{ABC\}\$의 크기는 \$\\angle\s*\\mathrm\{DAB\}\$의 크기보다 \$(\d+)\^\{\\circ\}\$만큼 (크며|작으며), \$\\angle\s*\\mathrm\{DCA\}\$의 크기는 \$\\angle\s*\\mathrm\{CAD\}\$의 크기보다 \$(\d+)\^\{\\circ\}\$만큼 (크다|작다)\. \$\\angle\s*\\mathrm\{BAC\}\$와 \$\\angle\s*\\mathrm\{ACB\}\$의 크기를 각각 구하고 그 까닭을 설명하시오\. 그림은 위치 관계를 보여 주며 각의 실제 크기와 다를 수 있다\.$/,
  );
  const nearAIsAcute = neighborDirection === "크며";
  const nearABIsLarger = cutDirection === "크다";
  const neighborDifference = Number(neighbor);
  const cutDifference = Number(cut);
  const atA = only(
    range(1, 179).filter(
      (candidate) =>
        180 - 2 * candidate ===
        (nearAIsAcute ? neighborDifference : -neighborDifference),
    ),
  );
  const first = only(
    range(1, atA - 1).filter(
      (candidate) =>
        candidate - (atA - candidate) ===
        (nearABIsLarger ? cutDifference : -cutDifference),
    ),
  );
  const result = { first, last: atA - first, atA, atB: 180 - atA };
  return { ...result, nearAIsAcute, nearABIsLarger };
}

const pairedAngles = plane({
  id: "reasoning-m2-lower-parallelogram-diagonal-angle-differences",
  section: properties,
  geometryPoints: "ABCD",
  directSelectionOnly: true,
  title: "이웃한 각과 대각선 양쪽 각의 차로 두 각 복원",
  difficulty: "심화하",
  insight:
    "평행사변형의 이웃각 합을 먼저 쓰고, 대각선을 가로지르는 엇각으로 다른 꼭짓점에 기록된 각의 차를 한 꼭짓점에 모아 두 부분을 복원한다.",
  cases: [54, 62, 72, 78, 100, 108, 122, 130].flatMap((atA) =>
    [8, 12, 16].flatMap((cut) =>
      [true, false].map((nearABIsLarger) => {
        const atB = 180 - atA;
        const nearAIsAcute = atA < atB;
        const difference = Math.abs(atA - atB);
        const first = (atA + (nearABIsLarger ? cut : -cut)) / 2;
        const last = atA - first;
        return {
          parameters: { atA, cut, nearABIsLarger },
          branch: `${nearAIsAcute ? "작은 이웃각" : "큰 이웃각"}에서 ${nearABIsLarger ? "밑변 쪽이 큰 경우" : "옆변 쪽이 큰 경우"}`,
          figureSpec: angleFigure(nearAIsAcute, nearABIsLarger),
          content: tex`평행사변형 $${roman("ABCD")}$의 대각선 $${segment("AC")}$를 그었다. $${aBC}$의 크기는 $${dAB}$의 크기보다 $${deg(difference)}$만큼 ${nearAIsAcute ? "크며" : "작으며"}, $${dCA}$의 크기는 $${cAD}$의 크기보다 $${deg(cut)}$만큼 ${nearABIsLarger ? "크다" : "작다"}. $${bAC}$와 $${aCB}$의 크기를 각각 구하고 그 까닭을 설명하시오. 그림은 위치 관계를 보여 주며 각의 실제 크기와 다를 수 있다.`,
          ...response(
            angleAnswer(first, last),
            tex`평행사변형에서 $${da}\parallel${bc}$이다. 직선 $\overleftrightarrow{\mathrm{AB}}$가 두 평행선을 가로지르므로 $${dAB}$와 $${aBC}$는 평행한 두 직선의 같은 쪽에 있는 안쪽 각이다. 따라서 크기의 합은 $${deg(180)}$이다.`,
            mark(
              tex`두 각의 크기 차가 $${deg(difference)}$이므로 $${dAB}$의 크기는 $\left((180${nearAIsAcute ? "-" : "+"}${difference})\div 2\right)^{\circ}=${deg(atA)}$이고 $${aBC}$의 크기는 $(180-${atA})^{\circ}=${deg(atB)}$이다.`,
              tex`이웃각의 합이 $${deg(180)}$임을 이유와 함께 썼거나 두 각의 크기 차를 써서 한 각을 바르게 구했다.`,
              tex`작은 각을 문자로 둔 뒤 큰 각을 그 문자와 차로 나타내어 합이 $${deg(180)}$인 식을 세워도 된다.`,
              "이웃하는 두 각을 마주 보는 각으로 보고 크기가 같다고 했다.",
            ),
            tex`$${ab}\parallel${cd}$이고 대각선 $${segment("AC")}$가 두 변을 가로지르므로 엇각인 $${bAC}=${dCA}$이다. 따라서 꼭짓점 $${roman("A")}$에서 $${bAC}$와 $${cAD}$의 합은 $${deg(atA)}$이고, $${bAC}$가 $${cAD}$보다 $${deg(cut)}$만큼 ${nearABIsLarger ? "크다" : "작다"}.`,
            mark(
              tex`합과 차를 이용하면 $${bAC}=\left((${atA}${nearABIsLarger ? "+" : "-"}${cut})\div 2\right)^{\circ}=${deg(first)}$이고 $${cAD}=(${atA}-${first})^{\circ}=${deg(last)}$이다. $${da}\parallel${bc}$에서 엇각이 같으므로 $${aCB}=${cAD}=${deg(last)}$이다.`,
              "대각선 주변의 엇각 한 쌍을 바르게 찾았거나 그 관계로 두 부분 각 중 하나를 구했다.",
              "꼭짓점 C에서 두 부분의 합과 차를 적용한 뒤 엇각으로 꼭짓점 A의 각을 구해도 된다.",
              "대각선이 꼭짓각을 항상 두 등분한다고 보았다.",
            ),
            `따라서 답은 ${angleAnswer(first, last)}이다.`,
          ),
        };
      }),
    ),
  ),
  solve(content, figure) {
    const checked = angleProof(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(
          angleFigure(checked.nearAIsAcute, checked.nearABIsLarger),
        ),
    );
    return angleAnswer(checked.first, checked.last);
  },
  methodEvidence(content) {
    const { atA, atB, first, last } = angleProof(content);
    return [
      [`=${deg(atA)}$`, `=${deg(atB)}$`],
      [`=${deg(first)}$`, `$${aCB}=${cAD}=${deg(last)}$`],
    ];
  },
});

const lengthProfiles = [
  [9, 2, 5],
  [12, 5, 7],
  [11, 7, 9],
  [14, 4, 6],
  [16, 9, 8],
  [15, 8, 7],
  [13, 6, 9],
  [18, 11, 10],
] as const;

function lengthProof(content: string) {
  const [width, inset, total] = read(
    content,
    /^평행사변형 \$\\mathrm\{ABCD\}\$에서 점 \$\\mathrm\{E\}\$는 변 \$\\overline\{\\mathrm\{AB\}\}\$의 내부에, 점 \$\\mathrm\{F\}\$는 변 \$\\overline\{\\mathrm\{CD\}\}\$의 내부에 있다\. \$\\overline\{\\mathrm\{AB\}\}=(\d+)\$, \$\\overline\{\\mathrm\{AE\}\}=\\overline\{\\mathrm\{CF\}\}=(\d+)\$, \$\\overline\{\\mathrm\{AF\}\}\+\\overline\{\\mathrm\{CE\}\}=(\d+)\$이다\. \$\\overline\{\\mathrm\{DF\}\}\$와 \$\\overline\{\\mathrm\{CE\}\}\$의 길이를 각각 구하고 그 까닭을 설명하시오\. 그림은 점과 선분의 위치 관계를 보여 주며 길이의 비례를 나타내지 않는다\.$/,
  ).map(Number);
  requireCondition(width > inset && inset > 0 && total > 0 && total % 2 === 0);
  return { width, inset, total, remaining: width - inset, joined: total / 2 };
}

const equalJoins = plane({
  id: "reasoning-m2-lower-parallelogram-offset-triangle-congruence",
  section: properties,
  geometryPoints: "ABCDEF",
  directSelectionOnly: true,
  title: "대변에서 남은 길이와 맞은편 두 삼각형의 합동",
  difficulty: "심화하",
  insight:
    "같은 대변에서 같은 길이를 빼 대응변을 얻고, 평행사변형의 대각과 나머지 대변을 연결해 새로운 두 삼각형에 합동을 적용한다.",
  cases: lengthProfiles.flatMap(([base, cut, leg]) =>
    [1, 2, 3, 4].map((scale) => {
      const width = base * scale;
      const inset = cut * scale;
      const joined = leg * scale;
      const total = 2 * joined;
      const remaining = width - inset;
      return {
        parameters: { width, inset, total },
        branch:
          inset * 2 < width
            ? "주어진 부분이 남은 부분보다 짧음"
            : "주어진 부분이 남은 부분보다 김",
        figureSpec: lengthFigure(inset * 2 < width),
        content: tex`평행사변형 $${roman("ABCD")}$에서 점 $${roman("E")}$는 변 $${ab}$의 내부에, 점 $${roman("F")}$는 변 $${cd}$의 내부에 있다. $${ab}=${width}$, $${ae}=${cf}=${inset}$, $${af}+${ce}=${total}$이다. $${df}$와 $${ce}$의 길이를 각각 구하고 그 까닭을 설명하시오. 그림은 점과 선분의 위치 관계를 보여 주며 길이의 비례를 나타내지 않는다.`,
        ...response(
          lengthAnswer(remaining, joined),
          tex`평행사변형에서 마주 보는 변의 길이가 각각 같다. 따라서 $${cd}=${ab}=${width}$이고 $${da}=${bc}$이다.`,
          mark(
            tex`$${be}=${ab}-${ae}=${width}-${inset}=${remaining}$이고 $${df}=${cd}-${cf}=${width}-${inset}=${remaining}$이다. 따라서 두 삼각형을 비교할 때 $${df}=${be}$도 사용할 수 있다.`,
            "대변 길이가 같음을 써서 남은 두 길이 중 하나만 구했거나, 같은 길이를 빼면 남은 길이도 같다고 설명했다.",
            "전체 길이와 잘라 낸 길이를 먼저 나란히 표시하고 뺄셈으로 비교해도 된다.",
            "대변 전체를 그 변의 일부와 같은 길이로 보았다.",
          ),
          tex`평행사변형의 마주 보는 두 각 $${angle("CDA")}$와 $${angle("ABC")}$의 크기가 같다. 두 점 $${roman("E")}$, $${roman("F")}$는 변의 내부에 있으므로 $${aDF}=${cBE}$이다.`,
          mark(
            tex`$${da}=${bc}$, $${df}=${be}$이고 그 끼인각 $${aDF}$와 $${cBE}$가 같으므로 $${triangle("ADF")}\equiv${triangle("CBE")}$이다. 대응하는 변이므로 $${af}=${ce}$이고, 두 길이의 합이 $${total}$이므로 $${ce}=${total}\div 2=${joined}$이다.`,
            "같은 두 변과 끼인각을 찾아 합동을 보였거나, 두 선분의 길이가 같다는 근거를 쓰고 합을 반으로 나누었다.",
            "대변의 평행을 이용해 끼인각의 관계를 설명한 뒤 두 변과 끼인각으로 합동임을 보여도 된다.",
            "두 삼각형의 합동 근거 없이 두 선분이 같다고 두었다.",
          ),
          `따라서 답은 ${lengthAnswer(remaining, joined)}이다.`,
        ),
      };
    }),
  ),
  solve(content, figure) {
    const { width, inset, remaining, joined } = lengthProof(content);
    requireCondition(
      stableStringify(figure) ===
        stableStringify(lengthFigure(inset * 2 < width)),
    );
    return lengthAnswer(remaining, joined);
  },
  methodEvidence(content) {
    const { remaining, total, joined } = lengthProof(content);
    return [
      [`=${remaining}$이고`, `=${remaining}$이다.`],
      [
        `$${triangle("ADF")}\\equiv${triangle("CBE")}$`,
        `$${ce}=${total}\\div 2=${joined}$`,
      ],
    ];
  },
});

export const m2LowerParallelogramProperties = [pairedAngles, equalJoins];
