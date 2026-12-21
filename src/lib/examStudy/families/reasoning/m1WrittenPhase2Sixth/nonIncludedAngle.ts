import { mark, read } from "../m1Medium/shared";
import type { ReasoningCase, ReasoningFamily } from "../types";
import { stableStringify } from "../../../identity";

const tex = String.raw;
const prompt =
  /그림과 같이 한 직선 위에 점 \$\\mathrm\{A,C,H,D\}\$가 이 순서로 있고, 점 \$\\mathrm\{B\}\$는 직선 밖에 있다\. \$\\overline\{\\mathrm\{BH\}\}\$는 직선 \$\\overleftrightarrow\{\\mathrm\{AD\}\}\$에 수직이다\. 길이의 단위는 \$\\mathrm\{cm\}\$이고, \$\\overline\{\\mathrm\{AC\}\}=(\d+)\$, \$\\overline\{\\mathrm\{BH\}\}=(\d+)\$, \$\\overline\{\\mathrm\{CH\}\}=\\overline\{\\mathrm\{HD\}\}=(\d+)\$이다\. 두 변의 길이와 한 각의 크기가 각각 같은 \$\\triangle\\mathrm\{ABC\}\$와 \$\\triangle\\mathrm\{ABD\}\$에서, 같은 두 변과 한 각의 짝을 밝히고 두 삼각형이 합동인지 둘레의 차를 구하여 설명하시오\./u;

const commonSide = tex`$\overline{\mathrm{AB}}$는 공통인 변이다.`;
const derivedSide = tex`$\overline{\mathrm{BC}}=\overline{\mathrm{BD}}$`;
const sharedAngle = tex`$\angle\mathrm{BAC}=\angle\mathrm{BAD}$`;
const sas = tex`$\triangle\mathrm{BHC}\equiv\triangle\mathrm{BHD}$`;
const differences = (delta: number) => tex`$${delta}\,\mathrm{cm}$`;
const conclusion = (delta: number) =>
  tex`같은 짝은 $\overline{\mathrm{AB}}$와 $\overline{\mathrm{AB}}$, $\overline{\mathrm{BC}}$와 $\overline{\mathrm{BD}}$, $\angle\mathrm{BAC}$와 $\angle\mathrm{BAD}$이다. $\triangle\mathrm{ABD}$의 둘레가 $\triangle\mathrm{ABC}$의 둘레보다 ${differences(delta)} 길므로 두 삼각형은 합동이 아니다.`;

function figureFor(ac: number, bh: number, half: number) {
  const scale = 17;
  return {
    version: 2,
    points: {
      A: { x: -scale * (ac + half), y: 0, dot: true },
      C: { x: -scale * half, y: 0, dot: true },
      H: { x: 0, y: 0, dot: true },
      D: { x: scale * half, y: 0, dot: true },
      B: { x: 0, y: -scale * bh, dot: true },
    },
    labels: {
      A: { text: "A", dy: 15 },
      C: { text: "C", dy: 15 },
      H: { text: "H", dy: 15 },
      D: { text: "D", dy: 15 },
      B: { text: "B", dy: -13 },
    },
    segments: {
      base: { points: ["A", "D"] },
      AB: { points: ["A", "B"] },
      BC: { points: ["B", "C"] },
      BD: { points: ["B", "D"] },
      BH: { points: ["B", "H"] },
    },
    angles: {
      foot: { vertex: "H", points: ["B", "D"], right: true, radius: 9 },
    },
    style: { padding: 20, font_size: 15 },
  };
}

function make(ac: number, bh: number, half: number): ReasoningCase {
  const delta = half * 2;
  const proof = tex`$\overline{\mathrm{BH}}$는 공통인 변이고 $\overline{\mathrm{CH}}=\overline{\mathrm{HD}}$이다. 그 사이의 각 $\angle\mathrm{BHC}$와 $\angle\mathrm{BHD}$는 수직인 두 직선이 만드는 직각이다. 따라서 $\mathrm{SAS}$ 합동으로 ${sas}이고, 대응변의 길이는 같으므로 ${derivedSide}이다.`;
  const names = tex`${commonSide} 또 $\mathrm{C}$와 $\mathrm{D}$는 $\mathrm{A}$에서 같은 방향에 있으므로 ${sharedAngle}이다. 두 삼각형에서 같은 길이로 찾은 두 변은 모두 $\mathrm{B}$에서 만나므로, $\mathrm{A}$의 각은 두 변의 끼인각이 아니다.`;
  const perimeter = tex`두 둘레에서 공통인 $\overline{\mathrm{AB}}$와 길이가 같은 $\overline{\mathrm{BC}}$, $\overline{\mathrm{BD}}$를 각각 빼면 $\overline{\mathrm{AD}}-\overline{\mathrm{AC}}=\overline{\mathrm{CH}}+\overline{\mathrm{HD}}=${half}+${half}=${delta}$가 남는다. 둘레가 다르므로 꼭짓점의 대응을 바꾸더라도 합동일 수 없다.`;
  return {
    parameters: { ac, bh, half },
    branch: "작은 삼각형의 SAS로 큰 삼각형의 반례 구성",
    content: tex`그림과 같이 한 직선 위에 점 $\mathrm{A,C,H,D}$가 이 순서로 있고, 점 $\mathrm{B}$는 직선 밖에 있다. $\overline{\mathrm{BH}}$는 직선 $\overleftrightarrow{\mathrm{AD}}$에 수직이다. 길이의 단위는 $\mathrm{cm}$이고, $\overline{\mathrm{AC}}=${ac}$, $\overline{\mathrm{BH}}=${bh}$, $\overline{\mathrm{CH}}=\overline{\mathrm{HD}}=${half}$이다. 두 변의 길이와 한 각의 크기가 각각 같은 $\triangle\mathrm{ABC}$와 $\triangle\mathrm{ABD}$에서, 같은 두 변과 한 각의 짝을 밝히고 두 삼각형이 합동인지 둘레의 차를 구하여 설명하시오.`,
    figureSpec: figureFor(ac, bh, half),
    answer: conclusion(delta),
    steps: [
      proof,
      names,
      tex`따라서 큰 두 삼각형에는 이 정보만으로 $\mathrm{SAS}$ 합동을 적용할 수 없다. 두 삼각형의 둘레를 비교하면 실제로 포개지는지 알 수 있다.`,
      perimeter,
      conclusion(delta),
    ],
    methods: [
      mark(
        proof,
        "작은 두 삼각형에서 공통변과 같은 길이의 두 번째 변을 밝혔거나, 양쪽 끼인각이 직각인 까닭을 설명했다.",
        tex`직선 $\overleftrightarrow{\mathrm{BH}}$를 따라 그림을 접을 때 $\mathrm{C}$와 $\mathrm{D}$가 겹치는 이유를 수직과 등거리로 설명하여 $\overline{\mathrm{BC}}$와 $\overline{\mathrm{BD}}$의 길이가 같음을 보였다.`,
        "작은 두 삼각형에서 대응점의 순서를 바꾸어 적었다.",
      ),
      mark(
        names,
        "공통인 변이나 같은 각 중 하나를 근거와 함께 바르게 밝혔다.",
        tex`반직선 $\overrightarrow{\mathrm{AC}}$, $\overrightarrow{\mathrm{AD}}$가 같음을 보이고, 두 변이 만나는 꼭짓점이 $\mathrm{B}$임을 들어 끼인각을 구별했다.`,
        "같은 각이 주어졌다는 사실만으로 두 변 사이의 끼인각이라고 보았다.",
      ),
      mark(
        perimeter,
        "상쇄되는 변을 확인했거나 두 밑변의 길이 차를 바르게 구했다.",
        tex`각 둘레를 $\overline{\mathrm{AB}}$와 $\overline{\mathrm{BC}}$의 합에 각 밑변을 더해 나타낸 뒤 빼서 비교했다.`,
        "합동 조건을 바로 적용할 수 없다는 사실만으로 두 삼각형이 다르다고 결론지었다.",
      ),
    ],
  };
}

function verify(content: string) {
  const [ac, bh, half] = read(content, undefined, prompt).map(Number);
  if (![ac, bh, half].every((n) => n > 0))
    throw new Error("점의 순서와 길이가 맞아야 합니다.");
  // The two right triangles have the same legs. The lengths that remain
  // after cancelling their equal corresponding sides are AC and AD.
  const ad = ac + half + half;
  return { half, delta: ad - ac };
}

const axisEnd =
  "두 삼각형의 합동 여부를 판단하고, 합동이라면 합동 조건과 공통인 변의 길이를 쓰시오.";
function axisPrompt(ah: number, bh: number, half: number) {
  return tex`그림에서 두 선분 $\overline{\mathrm{AB}}$와 $\overline{\mathrm{CD}}$는 점 $\mathrm{H}$에서 수직으로 만난다. $\mathrm{H}$는 $\overline{\mathrm{CD}}$의 중점이다. 길이의 단위는 $\mathrm{cm}$이고 $\overline{\mathrm{AH}}=${ah}$, $\overline{\mathrm{BH}}=${bh}$, $\overline{\mathrm{CH}}=\overline{\mathrm{DH}}=${half}$이다. $\triangle\mathrm{ABC}$와 $\triangle\mathrm{ABD}$에서 두 변 $\overline{\mathrm{AB}}$, $\overline{\mathrm{BC}}$ 및 $\overline{\mathrm{AB}}$, $\overline{\mathrm{BD}}$의 길이는 각각 같고, $\angle\mathrm{BAC}$와 $\angle\mathrm{BAD}$의 크기도 같다. ${axisEnd}`;
}

function axisFigure(ah: number, bh: number, half: number) {
  const frame = figureFor(ah, bh, half);
  const scale = 30;
  return {
    ...frame,
    points: {
      A: { x: 0, y: scale * ah, dot: true },
      B: { x: 0, y: -scale * bh, dot: true },
      C: { x: -scale * half, y: 0, dot: true },
      D: { x: scale * half, y: 0, dot: true },
      H: { x: 0, y: 0, dot: true },
    },
    labels: {
      ...frame.labels,
      C: { text: "C", dx: -15 },
      D: { text: "D", dx: 15 },
      H: { text: "H", dx: -12, dy: 12 },
    },
    segments: {
      base: { points: ["C", "D"] },
      AB: { points: ["A", "B"] },
      BC: { points: ["B", "C"] },
      BD: { points: ["B", "D"] },
      AC: { points: ["A", "C"] },
      AD: { points: ["A", "D"] },
    },
  };
}

const axisAnswer = (length: number) =>
  tex`$\triangle\mathrm{ABC}$와 $\triangle\mathrm{ABD}$는 $\mathrm{SSS}$ 합동이며, 공통인 변 $\overline{\mathrm{AB}}$의 길이는 ${differences(length)}이다.`;

function makeAxis(ah: number, bh: number, half: number): ReasoningCase {
  const length = ah + bh;
  const symmetric = tex`$\overline{\mathrm{AH}}$는 공통이고 $\overline{\mathrm{CH}}=\overline{\mathrm{DH}}$, $\angle\mathrm{AHC}=\angle\mathrm{AHD}=90^\circ$이다. 따라서 $\triangle\mathrm{AHC}$와 $\triangle\mathrm{AHD}$는 $\mathrm{SAS}$ 합동이고 $\overline{\mathrm{AC}}=\overline{\mathrm{AD}}$이다.`;
  const thirdSide = tex`$\overline{\mathrm{AB}}$가 공통이고 $\overline{\mathrm{BC}}=\overline{\mathrm{BD}}$가 주어져 있으므로 새로 얻은 길이와 함께 세 변이 각각 같다. 따라서 큰 두 삼각형은 $\mathrm{SSS}$ 합동이다. 두 점 $\mathrm{A}$와 $\mathrm{B}$ 사이에 $\mathrm{H}$가 있으므로 $\overline{\mathrm{AB}}=\overline{\mathrm{AH}}+\overline{\mathrm{HB}}=${ah}+${bh}=${length}$이다.`;
  const answer = axisAnswer(length);
  return {
    parameters: { ah, bh, half, perpendicularBisector: true },
    branch: "수직이등분선에서 남은 변을 구해 SSS 합동",
    content: axisPrompt(ah, bh, half),
    figureSpec: axisFigure(ah, bh, half),
    answer,
    steps: [
      tex`주어진 같은 각은 두 변 $\overline{\mathrm{AB}}$와 $\overline{\mathrm{BC}}$ 사이의 끼인각이 아니다.`,
      symmetric,
      "합동 여부를 정하려면 아직 길이를 비교하지 않은 변을 이용할 수 있다.",
      thirdSide,
      answer,
    ],
    methods: [
      mark(
        symmetric,
        "직각 또는 중점 조건을 사용해 작은 두 삼각형의 대응 요소 하나를 설명했다.",
        "수직이등분선을 따라 접었을 때 두 끝점이 겹치므로 그 직선 위의 점에서 두 끝점까지 길이가 같다고 설명했다.",
        "끼인각이 아닌 주어진 각을 곧바로 큰 두 삼각형의 합동에 사용했다.",
      ),
      mark(
        thirdSide,
        "같은 세 쌍을 확인하거나 공통변의 길이를 바르게 구했다.",
        "큰 삼각형에서 두 변이 각각 같고 그 사이의 각도 같음을 새로 증명해 합동을 보였다.",
        "길이가 같다는 사실을 두 쌍만 확인하고 세 변의 길이가 모두 같다고 보았다.",
      ),
    ],
  };
}

function verifyAxis(content: string, figure?: Record<string, unknown>) {
  const [ah, bh, half] = [...content.matchAll(/=(\d+)\$/g)].map(([, n]) =>
    Number(n),
  );
  if (
    ![ah, bh, half].every((n) => n > 0) ||
    content !== axisPrompt(ah, bh, half) ||
    stableStringify(figure ?? null) !==
      stableStringify(axisFigure(ah, bh, half))
  )
    throw Error("수직이등분선의 위치와 선분 길이를 확인해야 합니다.");
  return { ah, bh };
}

export const nonIncludedAngle: ReasoningFamily = {
  id: "reasoning-m1-phase2-non-included-angle",
  grade: "중1",
  section: "합동",
  difficulty: "심화하",
  directSelectionOnly: true,
  prerequisites: ["m1-05-01-c5", "m1-05-01-c8", "m1-05-02-c9"],
  geometryPoints: "ABCDH",
  title: "작은 두 삼각형의 합동으로 끼인각이 아닌 경우의 반례 만들기",
  insight: tex`안쪽에서 $\mathrm{SAS}$ 합동으로 같은 변을 얻되, 바깥쪽에서는 같은 각이 그 두 변 사이에 있지 않음을 판별하고 둘레의 차로 실제 합동 여부를 증명한다.`,
  cases: [
    ...[2, 3, 4].flatMap((ac) =>
      [4, 5].flatMap((bh) => [2, 3, 4].map((half) => make(ac, bh, half))),
    ),
    ...[2, 3, 4].flatMap((ah) =>
      [3, 5, 7].flatMap((bh) => [2, 4].map((half) => makeAxis(ah, bh, half))),
    ),
  ],
  solve(content, figure) {
    if (content.endsWith(axisEnd)) {
      const { ah, bh } = verifyAxis(content, figure);
      return axisAnswer(ah + bh);
    }
    return conclusion(verify(content).delta);
  },
  methodEvidence(content, figure) {
    if (content.endsWith(axisEnd)) {
      const { ah, bh } = verifyAxis(content, figure);
      return [
        [tex`\overline{\mathrm{AC}}=\overline{\mathrm{AD}}`],
        [`${ah}+${bh}=${ah + bh}`, "SSS"],
      ];
    }
    const { half, delta } = verify(content);
    return [[sas, derivedSide], [sharedAngle], [`${half}+${half}=${delta}$`]];
  },
};
