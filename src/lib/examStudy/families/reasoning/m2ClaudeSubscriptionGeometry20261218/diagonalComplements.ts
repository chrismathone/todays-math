import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  area,
  figure,
  integer,
  mark,
  near,
  printedIntegers,
  pt,
  quad,
  sameFigure,
  seg,
  tex,
  tri,
  type XY,
} from "./shared";

/**
 * 중2 평행사변형의 성질 · 심화중.
 * Lines through a point P of the diagonal BD, parallel to the sides, cut the
 * parallelogram into four. Each diagonal halves its parallelogram, so the two
 * pieces off the diagonal have equal area. The triangle APC is then half the
 * difference of the two pieces on the diagonal, with the sign fixed by the
 * half of BD on which P lies.
 */
type Given = { whole: number; nearB: number; nearD: number };

const side = ({ whole, nearB, nearD }: Given) => (whole - nearB - nearD) / 2;
const triangleAPC = ({ nearB, nearD }: Given) => Math.abs(nearB - nearD) / 2;

function prompt(g: Given) {
  return tex`그림과 같이 평행사변형 $\mathrm{ABCD}$의 대각선 $${seg("BD")}$ 위의 점 ${pt("P")}를 지나고 변 $${seg("AD")}$에 평행한 직선이 두 변 $${seg("AB")}$, $${seg("CD")}$와 만나는 점을 각각 ${pt("E")}, ${pt("G")}라 하고, 변 $${seg("AB")}$에 평행한 직선이 두 변 $${seg("AD")}$, $${seg("BC")}$와 만나는 점을 각각 ${pt("H")}, ${pt("F")}라 하자. 평행사변형 $\mathrm{ABCD}$의 넓이가 $${g.whole}$이고 $${quad("EBFP")}$의 넓이가 $${g.nearB}$, $${quad("HPGD")}$의 넓이가 $${g.nearD}$일 때, $${quad("AEPH")}$의 넓이와 $${tri("APC")}$의 넓이를 구하시오. 평행사변형의 성질을 이용하여 그 이유를 설명하시오.`;
}

// A fixed slanted frame; only the position of P depends on the record.
const U: XY = [7, 0];
const V: XY = [2.2, 4.6];
function place(t: number) {
  const at = (x: number, y: number): XY => [
    x * U[0] + y * V[0],
    x * U[1] + y * V[1],
  ];
  return {
    A: at(0, 0),
    B: at(1, 0),
    C: at(1, 1),
    D: at(0, 1),
    P: at(t, 1 - t),
    E: at(t, 0),
    G: at(t, 1),
    H: at(0, 1 - t),
    F: at(1, 1 - t),
  };
}
/** P = tB + (1 - t)D, read from the piece at D: its area is t² of the whole. */
const ratio = (g: Given) => Math.sqrt(g.nearD / g.whole);

function diagram(g: Given) {
  return figure({
    points: place(ratio(g)),
    labelled: "ABCDEFGHP",
    segments: [
      ["A", "E"],
      ["E", "B"],
      ["B", "F"],
      ["F", "C"],
      ["C", "G"],
      ["G", "D"],
      ["D", "H"],
      ["H", "A"],
      ["E", "P"],
      ["P", "G"],
      ["H", "P"],
      ["P", "F"],
      ["B", "P"],
      ["P", "D"],
      ["A", "P", { dash: true }],
      ["P", "C", { dash: true }],
    ],
  });
}

const halves = tex`$${tri("ABD")}$, $${tri("EBP")}$, $${tri("HPD")}$의 넓이가 각각 $${tri("CDB")}$, $${tri("FPB")}$, $${tri("GDP")}$의 넓이와 같다`;
const equalFact = tex`$${quad("AEPH")}=${quad("PFCG")}$`;
const sideFact = (g: Given) =>
  tex`$2\times${quad("AEPH")}=${g.whole}-${g.nearB}-${g.nearD}=${2 * side(g)}$`;
function apcFact(g: Given) {
  const [big, small] =
    g.nearD > g.nearB ? [g.nearD, g.nearB] : [g.nearB, g.nearD];
  return tex`$${tri("APC")}=\frac{1}{2}\times(${big}-${small})=${triangleAPC(g)}$`;
}
const answerFor = (x: number, y: number) =>
  tex`$${quad("AEPH")}$의 넓이는 $${x}$이고 $${tri("APC")}$의 넓이는 $${y}$이다.`;

function makeCase(g: Given): ReasoningCase {
  const x = side(g);
  const answer = answerFor(x, triangleAPC(g));
  const towardB = g.nearB < g.nearD;
  const half = g.whole / 2;
  const locate = towardB
    ? tex`$${quad("EBFP")}$의 넓이 $${g.nearB}$가 $${quad("HPGD")}$의 넓이 $${g.nearD}$보다 작으므로 점 ${pt("P")}는 꼭짓점 ${pt("B")} 쪽에 있고, $${tri("ABC")}$ 안에 있다. $${tri("ABP")}$는 밑변 $${seg("AB")}$와 높이가 평행사변형 $\mathrm{ABFH}$와 같으므로 그 넓이는 $\frac{1}{2}\times(${g.nearB}+${x})$이고, 같은 방법으로 $${tri("BPC")}$도 평행사변형 $\mathrm{EBCG}$의 절반인 $\frac{1}{2}\times(${g.nearB}+${x})$이다. 따라서 $${tri("APC")}$의 넓이는 $${half}-(${g.nearB}+${x})$이고, 정리하면 ${apcFact(g)}이다.`
    : tex`$${quad("HPGD")}$의 넓이 $${g.nearD}$가 $${quad("EBFP")}$의 넓이 $${g.nearB}$보다 작으므로 점 ${pt("P")}는 꼭짓점 ${pt("D")} 쪽에 있고, $${tri("ACD")}$ 안에 있다. $${tri("APD")}$는 밑변 $${seg("AD")}$와 높이가 평행사변형 $\mathrm{AEGD}$와 같으므로 그 넓이는 $\frac{1}{2}\times(${g.nearD}+${x})$이고, 같은 방법으로 $${tri("CPD")}$도 평행사변형 $\mathrm{HFCD}$의 절반인 $\frac{1}{2}\times(${g.nearD}+${x})$이다. 따라서 $${tri("APC")}$의 넓이는 $${half}-(${g.nearD}+${x})$이고, 정리하면 ${apcFact(g)}이다.`;
  const excluded = towardB
    ? tex`점 ${pt("P")}가 $${tri("ACD")}$ 안에 있다고 보고 같은 방법으로 계산하면 $${half}-(${g.nearD}+${x})=${half - g.nearD - x}$가 되어 넓이가 될 수 없으므로 그 경우는 해당하지 않는다.`
    : tex`점 ${pt("P")}가 $${tri("ABC")}$ 안에 있다고 보고 같은 방법으로 계산하면 $${half}-(${g.nearB}+${x})=${half - g.nearB - x}$가 되어 넓이가 될 수 없으므로 그 경우는 해당하지 않는다.`;
  return {
    parameters: { whole: g.whole, nearB: g.nearB, nearD: g.nearD },
    branch: towardB ? "점 P가 꼭짓점 B 쪽" : "점 P가 꼭짓점 D 쪽",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`네 사각형 $\mathrm{ABCD}$, $\mathrm{EBFP}$, $\mathrm{HPGD}$, $\mathrm{AEPH}$는 두 쌍의 대변이 각각 평행하므로 평행사변형이다. 평행사변형의 대각선은 그것을 합동인 두 삼각형으로 나누므로 ${halves}.`,
      tex`$${tri("ABD")}$의 넓이에서 $${tri("EBP")}$와 $${tri("HPD")}$를 빼면 $${quad("AEPH")}$이고, $${tri("CDB")}$에서 $${tri("FPB")}$와 $${tri("GDP")}$를 빼면 $${quad("PFCG")}$이다. 따라서 넓이에서 ${equalFact}이다.`,
      tex`평행사변형 $\mathrm{ABCD}$는 네 조각으로 나뉘므로 ${sideFact(g)}이고, $${quad("AEPH")}$의 넓이는 $${x}$이다.`,
      locate,
      tex`${excluded} ${answer}`,
    ],
    methods: [
      mark(
        tex`대각선이 평행사변형의 넓이를 이등분함을 세 번 써서 넓이에서 ${equalFact}임을 보였다.`,
        "넓이가 같다는 결론은 썼으나 어느 삼각형끼리 같은지 근거를 빠뜨렸다.",
        tex`$${tri("ABD")}$와 $${tri("CDB")}$의 합동으로 설명하여도 인정한다.`,
        tex`$${quad("AEPH")}$를 $${quad("EBFP")}$와 같은 넓이로 보았다.`,
      ),
      mark(
        tex`네 조각의 넓이의 합으로 ${sideFact(g)}을 세웠다.`,
        tex`식은 세웠으나 같은 넓이의 조각을 하나만 셌다.`,
        tex`$${tri("ABD")}$의 넓이를 이용해 한 조각을 바로 구해도 인정한다.`,
        "두 작은 평행사변형의 넓이를 곱해 구했다.",
      ),
      mark(
        tex`점 ${pt("P")}의 위치에 맞게 ${apcFact(g)}을 구했다.`,
        tex`$${tri("APC")}$를 삼각형의 차로 나타냈으나 빼는 순서를 위치와 맞추지 못했다.`,
        tex`$${tri("APC")}$를 $${tri("APD")}$와 $${tri("CPD")}$의 넓이로 나타내어 구해도 인정한다.`,
        tex`$${tri("APC")}$의 넓이를 늘 평행사변형의 넓이의 절반으로 보았다.`,
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [whole, nearB, nearD] = printedIntegers(content);
  const g = { whole, nearB, nearD };
  const t = ratio(g);
  const P = place(t);
  const scale = whole / area(P.A, P.B, P.C, P.D);
  if (
    !(t > 0 && t < 1) ||
    !near(area(P.E, P.B, P.F, P.P) * scale, nearB) ||
    content !== prompt(g) ||
    !sameFigure(spec, diagram(g))
  )
    throw Error("평행사변형과 대각선 위의 점의 기록을 확인해야 합니다.");
  return { g, P, scale };
}

export const diagonalComplements: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-diagonal-complements",
  grade: "중2",
  section: "평행사변형의 성질",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m2-05-01-c10", "m2-05-01-c11"],
  geometryPoints: "ABCDEFGHP",
  title: "대각선 위의 점을 지나는 두 평행선과 네 조각의 넓이",
  insight:
    "대각선이 평행사변형을 이등분한다는 성질을 큰 평행사변형과 두 작은 평행사변형에 한꺼번에 쓰면 대각선 밖의 두 조각의 넓이가 같아진다. 두 꼭짓점을 잇는 삼각형의 넓이는 점이 대각선의 어느 쪽 절반에 있는지에 따라 빼는 순서가 정해진다.",
  cases: (
    [
      // P stays between 30% and 70% of BD so no piece collapses.
      [36, 4, 16],
      [100, 36, 16],
      [64, 9, 25],
      [196, 64, 36],
      [100, 16, 36],
      [100, 49, 9],
      [144, 25, 49],
      [64, 25, 9],
      [196, 36, 64],
      [144, 64, 16],
      [100, 9, 49],
      [144, 49, 25],
    ] as const
  ).map(([whole, nearB, nearD]) => makeCase({ whole, nearB, nearD })),
  solve(content, spec) {
    const { P, scale } = read(content, spec);
    return answerFor(
      integer(area(P.A, P.E, P.P, P.H) * scale, "평행사변형 AEPH"),
      integer(area(P.A, P.P, P.C) * scale, "삼각형 APC"),
    );
  },
  methodEvidence(content, spec) {
    const { g } = read(content, spec);
    return [[equalFact], [sideFact(g)], [apcFact(g)]];
  },
};
