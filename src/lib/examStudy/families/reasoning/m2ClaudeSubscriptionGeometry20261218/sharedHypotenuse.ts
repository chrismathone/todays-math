import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  ang,
  angleAt,
  deg,
  figure,
  foot,
  integer,
  line,
  mark,
  printedIntegers,
  pt,
  ray,
  sameFigure,
  seg,
  tex,
  tri,
  type XY,
} from "./shared";

/**
 * 중2 삼각형의 외심 · 심화상.
 * Two right triangles on one hypotenuse share their circumcentre, the
 * midpoint of the hypotenuse. Each base-angle pair gives a central angle of
 * twice the given angle; how the two central angles combine depends on the
 * side of AB and on whether the two given angles add up past a right angle.
 */
type Given = { alpha: number; beta: number; opposite: boolean };

type Kind = "same-narrow" | "same-wide" | "opposite";
const kind = ({ alpha, beta, opposite }: Given): Kind =>
  opposite ? "opposite" : alpha + beta < 90 ? "same-narrow" : "same-wide";
function central({ alpha, beta, opposite }: Given) {
  if (opposite) return 180 - 2 * Math.abs(alpha - beta);
  return Math.abs(180 - 2 * alpha - 2 * beta);
}
const base = (g: Given) => (180 - central(g)) / 2;

function prompt(g: Given) {
  const side = g.opposite
    ? tex`두 점 ${pt("C")}, ${pt("D")}는 직선 $${line("AB")}$에 대하여 서로 반대쪽에 있다.`
    : tex`두 점 ${pt("C")}, ${pt("D")}는 직선 $${line("AB")}$에 대하여 같은 쪽에 있다.`;
  return tex`그림과 같이 선분 $${seg("AB")}$를 빗변으로 하는 두 직각삼각형 $\mathrm{ACB}$, $\mathrm{ADB}$에서 $${ang("ACB")}=${ang("ADB")}=${deg(90)}$이고, ${side} 선분 $${seg("AB")}$의 중점을 ${pt("M")}이라 하자. $${ang("CAB")}=${deg(g.alpha)}$, $${ang("DBA")}=${deg(g.beta)}$일 때, $${ang("CMD")}$와 $${ang("MCD")}$의 크기를 구하시오. 삼각형의 외심의 성질을 이용하여 그 이유를 설명하시오.`;
}

function place(g: Given) {
  const A: XY = [-1, 0];
  const B: XY = [1, 0];
  // C is the foot from B to the ray from A at the given angle; D likewise.
  const C = foot(B, A, [
    A[0] + Math.cos((g.alpha * Math.PI) / 180),
    Math.sin((g.alpha * Math.PI) / 180),
  ]);
  const sign = g.opposite ? -1 : 1;
  const D = foot(A, B, [
    B[0] - Math.cos((g.beta * Math.PI) / 180),
    sign * Math.sin((g.beta * Math.PI) / 180),
  ]);
  return { A, B, C, D, M: [0, 0] as XY };
}

function diagram(g: Given) {
  return figure({
    points: place(g),
    labelled: "ABCDM",
    segments: [
      ["A", "M"],
      ["M", "B"],
      ["A", "C"],
      ["C", "B"],
      ["A", "D"],
      ["D", "B"],
      ["M", "C", { dash: true }],
      ["M", "D", { dash: true }],
      ["C", "D"],
    ],
    rights: [
      ["C", "A", "B"],
      ["D", "A", "B"],
    ],
    arcs: [
      ["A", "C", "M", 1],
      ["B", "D", "M", 2],
    ],
  });
}

const equalFact = tex`$${seg("MA")}=${seg("MB")}=${seg("MC")}=${seg("MD")}$`;
const cmbFact = (g: Given) =>
  tex`$${ang("CMB")}=2\times${deg(g.alpha)}=${deg(2 * g.alpha)}$`;
const dmaFact = (g: Given) =>
  tex`$${ang("DMA")}=2\times${deg(g.beta)}=${deg(2 * g.beta)}$`;
function cmdFact(g: Given) {
  const [a2, b2] = [2 * g.alpha, 2 * g.beta];
  switch (kind(g)) {
    case "same-narrow":
      return tex`$${ang("CMD")}=${deg(180)}-${deg(a2)}-${deg(b2)}=${deg(central(g))}$`;
    case "same-wide":
      return tex`$${ang("CMD")}=${deg(a2)}+${deg(b2)}-${deg(180)}=${deg(central(g))}$`;
    default:
      return tex`$${ang("CMD")}=${deg(180)}-${deg(Math.max(a2, b2))}+${deg(Math.min(a2, b2))}=${deg(central(g))}$`;
  }
}
const mcdFact = (g: Given) =>
  tex`$${ang("MCD")}=(${deg(180)}-${deg(central(g))})\div2=${deg(base(g))}$`;
const answerFor = (cmd: number, mcd: number) =>
  tex`$${ang("CMD")}=${deg(cmd)}$이고 $${ang("MCD")}=${deg(mcd)}$이다.`;

function combine(g: Given) {
  const [a2, b2] = [2 * g.alpha, 2 * g.beta];
  switch (kind(g)) {
    case "same-narrow":
      return tex`두 점 ${pt("C")}, ${pt("D")}가 같은 쪽에 있고 $${deg(a2)}+${deg(b2)}=${deg(a2 + b2)}$가 $${deg(180)}$보다 작으므로, 반직선 $${ray("MC")}$는 $${ang("DMB")}$의 안쪽에 있다. 따라서 평각 $${ang("AMB")}$에서 두 각을 빼어 ${cmdFact(g)}이다. 두 각의 합에서 $${deg(180)}$를 빼는 경우는 합이 $${deg(180)}$보다 클 때이므로 여기에 해당하지 않는다.`;
    case "same-wide":
      return tex`두 점 ${pt("C")}, ${pt("D")}가 같은 쪽에 있고 $${deg(a2)}+${deg(b2)}=${deg(a2 + b2)}$가 $${deg(180)}$보다 크므로, 두 각 $${ang("CMB")}$, $${ang("DMA")}$는 두 반직선 $${ray("MC")}$, $${ray("MD")}$ 사이에서 겹친다. 따라서 ${cmdFact(g)}이다. 평각에서 두 각을 빼면 음수가 되므로 그 경우는 해당하지 않는다.`;
    default:
      return tex`두 점 ${pt("C")}, ${pt("D")}가 직선 $${line("AB")}$의 서로 반대쪽에 있으므로 $${ang("CMA")}=${deg(180)}-${deg(a2)}=${deg(180 - a2)}$와 $${ang("AMD")}=${deg(b2)}$가 이웃한다. 두 각의 합 $${deg(180 - a2 + b2)}$와 $${ang("CMB")}+${ang("BMD")}=${deg(a2 + 180 - b2)}$ 가운데 $${deg(180)}$ 이하인 쪽이 $${ang("CMD")}$이므로 ${cmdFact(g)}이다. 같은 쪽에 있을 때의 식은 여기에 쓸 수 없다.`;
  }
}

function makeCase(g: Given): ReasoningCase {
  const answer = answerFor(central(g), base(g));
  return {
    parameters: { alpha: g.alpha, beta: g.beta, opposite: g.opposite ? 1 : 0 },
    branch: {
      "same-narrow": "같은 쪽 · 두 중심각의 합이 평각보다 작음",
      "same-wide": "같은 쪽 · 두 중심각이 겹침",
      opposite: "서로 반대쪽",
    }[kind(g)],
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`직각삼각형의 외심은 빗변의 중점이므로 점 ${pt("M")}은 두 직각삼각형 $\mathrm{ACB}$, $\mathrm{ADB}$의 외심이다. 따라서 ${equalFact}이다.`,
      tex`$${tri("MAC")}$는 $${seg("MA")}=${seg("MC")}$인 이등변삼각형이므로 $${ang("MCA")}=${ang("MAC")}=${deg(g.alpha)}$이고, $${ang("CMB")}$는 이 삼각형의 한 외각이므로 ${cmbFact(g)}이다.`,
      tex`같은 방법으로 $${tri("MBD")}$에서 $${ang("MDB")}=${ang("MBD")}=${deg(g.beta)}$이고 ${dmaFact(g)}이다.`,
      combine(g),
      tex`$${tri("MCD")}$도 $${seg("MC")}=${seg("MD")}$인 이등변삼각형이므로 ${mcdFact(g)}이다. ${answer}`,
    ],
    methods: [
      mark(
        tex`직각삼각형의 외심이 빗변의 중점임을 이용하여 ${equalFact}을 밝혔다.`,
        tex`$${seg("MC")}=${seg("MA")}$만 밝히고 $${seg("MD")}$에 대해서는 근거를 쓰지 못했다.`,
        tex`두 직각삼각형의 외접원이 같은 원임을 들어 설명하여도 인정한다.`,
        tex`점 ${pt("M")}을 $${tri("ACD")}$의 무게중심처럼 다루었다.`,
      ),
      mark(
        tex`이등변삼각형의 밑각과 외각으로 ${cmbFact(g)}, ${dmaFact(g)}을 구했다.`,
        "중심각 가운데 하나만 구했다.",
        tex`$${ang("CMA")}=${deg(180)}-2\times${ang("CAM")}$으로 구해도 인정한다.`,
        "외각을 밑각과 같은 크기로 보았다.",
      ),
      mark(
        tex`두 점의 위치에 맞게 두 각을 합쳐 ${cmdFact(g)}과 ${mcdFact(g)}을 구했다.`,
        tex`$${ang("CMD")}$는 구했으나 $${ang("MCD")}$를 구하지 못했다.`,
        tex`$${ang("MCD")}$를 $${ang("MCA")}$와 $${ang("ACD")}$로 나누어 구해도 인정한다.`,
        "점의 위치를 보지 않고 두 중심각을 늘 더하거나 늘 뺐다.",
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [, alpha, beta] = printedIntegers(content);
  const g = { alpha, beta, opposite: content.includes("서로 반대쪽에 있다.") };
  if (content !== prompt(g) || !sameFigure(spec, diagram(g)))
    throw Error("두 직각삼각형과 중점의 기록을 확인해야 합니다.");
  return g;
}

export const sharedHypotenuse: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-shared-hypotenuse",
  grade: "중2",
  section: "삼각형의 외심",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m1-06-02-c3", "m2-05-01-c7"],
  geometryPoints: "ABCDM",
  title: "빗변을 함께 쓰는 두 직각삼각형과 외심",
  insight:
    "빗변의 중점이 두 직각삼각형의 공통 외심이라는 것을 보아야 네 점까지의 거리가 모두 같아진다. 두 중심각을 더할지 뺄지는 두 꼭짓점이 빗변의 같은 쪽에 있는지와 두 각의 합이 평각을 넘는지로 정해진다.",
  cases: (
    [
      [20, 30, false],
      [50, 60, false],
      [20, 50, true],
      [25, 40, false],
      [65, 40, false],
      [40, 25, true],
      [35, 20, false],
      [62, 58, false],
      [60, 35, true],
      [12, 33, false],
      [72, 43, false],
      [15, 70, true],
    ] as const
  ).map(([alpha, beta, opposite]) => makeCase({ alpha, beta, opposite })),
  solve(content, spec) {
    const g = read(content, spec);
    const { C, D, M } = place(g);
    return answerFor(
      integer(angleAt(M, C, D), "중심각"),
      integer(angleAt(C, M, D), "밑각"),
    );
  },
  methodEvidence(content, spec) {
    const g = read(content, spec);
    return [[equalFact], [cmbFact(g), dmaFact(g)], [cmdFact(g), mcdFact(g)]];
  },
};
