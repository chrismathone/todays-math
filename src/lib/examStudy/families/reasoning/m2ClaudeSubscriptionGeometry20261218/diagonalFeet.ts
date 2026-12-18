import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  ang,
  area,
  deg,
  dist,
  figure,
  integer,
  mark,
  printedIntegers,
  pt,
  sameFigure,
  seg,
  tex,
  tri,
  type XY,
} from "./shared";

/**
 * 중2 평행사변형이 되는 조건 · 심화상.
 * Perpendicular feet from A and C to the diagonal BD. RHA gives equal
 * perpendiculars and equal pieces at the two ends, so AECF has one pair of
 * sides parallel and equal. Whether the feet cross over the middle of BD
 * decides the length EF and so the area.
 */
type Given = { d: number; e: number; h: number };

const gap = ({ d, e }: Given) => Math.abs(d - 2 * e);

function prompt(g: Given) {
  return tex`그림과 같이 평행사변형 $\mathrm{ABCD}$의 두 꼭짓점 ${pt("A")}, ${pt("C")}에서 대각선 $${seg("BD")}$에 내린 수선의 발을 각각 ${pt("E")}, ${pt("F")}라 하자. $${seg("BD")}=${g.d}$, $${seg("BE")}=${g.e}$, $${seg("AE")}=${g.h}$일 때, $${seg("EF")}$의 길이와 사각형 $\mathrm{AECF}$의 넓이를 구하시오. 평행사변형이 되는 조건을 이용하여 그 이유를 설명하시오.`;
}

function place({ d, e, h }: Given) {
  return {
    B: [0, 0] as XY,
    D: [d, 0] as XY,
    A: [e, h] as XY,
    C: [d - e, -h] as XY,
    E: [e, 0] as XY,
    F: [d - e, 0] as XY,
  };
}

function diagram(g: Given) {
  const P = place(g);
  const order = (["B", "E", "F", "D"] as const)
    .slice()
    .sort((u, v) => P[u][0] - P[v][0]);
  return figure({
    points: P,
    labelled: "ABCDEF",
    segments: [
      ["A", "B"],
      ["B", "C"],
      ["C", "D"],
      ["D", "A"],
      ...order.slice(1).map((n, i) => [order[i], n] as [string, string]),
      ["A", "E"],
      ["C", "F"],
      ["A", "F", { dash: true }],
      ["C", "E", { dash: true }],
    ],
    // Each right mark leans on the neighbour along BD, so its ray is one drawn piece.
    rights: [
      ["E", "A", g.e < g.d / 2 ? "F" : "D"],
      ["F", "C", g.e < g.d / 2 ? "E" : "B"],
    ],
    base: ["B", "D"],
    up: "A",
  });
}

const rhaFact = tex`$${tri("ABE")}\equiv${tri("CDF")}$`;
const sideFact = (g: Given) => tex`$${seg("CF")}=${seg("AE")}=${g.h}$`;
function efFact(g: Given) {
  return g.e < g.d / 2
    ? tex`$${seg("EF")}=${g.d}-${g.e}-${g.e}=${gap(g)}$`
    : tex`$${seg("EF")}=${g.e}+${g.e}-${g.d}=${gap(g)}$`;
}
const areaFact = (g: Given) =>
  tex`$\square\mathrm{AECF}=2\times\frac{1}{2}\times${gap(g)}\times${g.h}=${gap(g) * g.h}$`;
const answerFor = (ef: number, s: number) =>
  tex`$${seg("EF")}=${ef}$이고 사각형 $\mathrm{AECF}$의 넓이는 $${s}$이다.`;

function makeCase(g: Given): ReasoningCase {
  const short = g.e < g.d / 2;
  const answer = answerFor(gap(g), gap(g) * g.h);
  return {
    parameters: { d: g.d, e: g.e, h: g.h },
    branch: short ? "두 발이 엇갈리지 않음" : "두 발이 엇갈림",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`$${tri("ABE")}$와 $${tri("CDF")}$에서 $${ang("AEB")}=${ang("CFD")}=${deg(90)}$이고, 평행사변형의 대변이므로 $${seg("AB")}=${seg("CD")}$이다. 또 $${seg("AB")}\parallel${seg("DC")}$이므로 엇각에서 $${ang("ABE")}=${ang("CDF")}$이다. 따라서 빗변의 길이와 한 예각의 크기가 각각 같으므로 ${rhaFact}($\mathrm{RHA}$ 합동)이다.`,
      tex`합동인 두 삼각형의 대응변에서 ${sideFact(g)}이고 $${seg("DF")}=${seg("BE")}=${g.e}$이다. 또 $${seg("AE")}$와 $${seg("CF")}$는 모두 $${seg("BD")}$에 수직이므로 $${seg("AE")}\parallel${seg("CF")}$이다. 한 쌍의 대변이 평행하고 그 길이가 같으므로 사각형 $\mathrm{AECF}$는 평행사변형이다.`,
      short
        ? tex`$${seg("BE")}=${seg("DF")}=${g.e}$가 $${seg("BD")}$의 절반보다 짧으므로 대각선 위의 점은 ${pt("B")}, ${pt("E")}, ${pt("F")}, ${pt("D")}의 순서로 놓이고, ${efFact(g)}이다. 두 발의 순서가 바뀐다고 보면 $${g.e}+${g.e}-${g.d}$가 음수가 되어 길이가 될 수 없다.`
        : tex`$${seg("BE")}=${seg("DF")}=${g.e}$가 $${seg("BD")}$의 절반보다 길므로 대각선 위의 점은 ${pt("B")}, ${pt("F")}, ${pt("E")}, ${pt("D")}의 순서로 놓여 두 발이 엇갈리고, ${efFact(g)}이다. 두 발이 엇갈리지 않는다고 보면 $${g.d}-${g.e}-${g.e}$가 음수가 되어 길이가 될 수 없다.`,
      tex`평행사변형 $\mathrm{AECF}$는 대각선 $${seg("EF")}$에 의해 넓이가 같은 두 삼각형 $${tri("AEF")}$, $${tri("CFE")}$로 나뉘고, $${tri("AEF")}$는 밑변이 $${seg("EF")}$, 높이가 $${seg("AE")}$인 직각삼각형이므로 ${areaFact(g)}이다.`,
      tex`${answer}`,
    ],
    methods: [
      mark(
        tex`대변의 길이와 엇각을 근거로 ${rhaFact}을 보였다.`,
        "두 삼각형이 합동이라고 썼으나 합동 조건의 근거를 빠뜨렸다.",
        tex`$${tri("ABD")}\equiv${tri("CDB")}$에서 넓이가 같고 밑변이 같으므로 높이가 같다고 설명하여도 인정한다.`,
        tex`$${tri("ABE")}$와 $${tri("CDF")}$를 $\mathrm{RHS}$ 합동으로 보면서 같은 변을 밝히지 못했다.`,
      ),
      mark(
        tex`${sideFact(g)}과 두 수선이 평행함으로 사각형 $\mathrm{AECF}$가 평행사변형임을 보였다.`,
        "평행사변형이라고 썼으나 한 쌍의 대변이 평행하고 같다는 근거를 함께 쓰지 못했다.",
        tex`$${seg("AF")}=${seg("CE")}$를 보여 두 쌍의 대변이 같다고 설명하여도 인정한다.`,
        "두 수선의 길이만 같다고 평행사변형이라 보았다.",
      ),
      mark(
        tex`두 발의 순서를 가려 ${efFact(g)}을 구하고 ${areaFact(g)}을 얻었다.`,
        tex`$${seg("EF")}$는 구했으나 넓이를 직사각형처럼 계산했다.`,
        tex`$${tri("AEF")}$와 $${tri("CEF")}$의 넓이를 따로 구해 더하여도 인정한다.`,
        tex`$${seg("EF")}$를 늘 $${seg("BD")}$에서 두 조각을 뺀 값으로 계산했다.`,
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [d, e, h] = printedIntegers(content);
  const g = { d, e, h };
  if (
    2 * e === d ||
    e >= d ||
    content !== prompt(g) ||
    !sameFigure(spec, diagram(g))
  )
    throw Error("평행사변형과 두 수선의 기록을 확인해야 합니다.");
  return { g, P: place(g) };
}

export const diagonalFeet: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-diagonal-feet",
  grade: "중2",
  section: "평행사변형이 되는 조건",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-05-01-c11", "m2-05-02-c4"],
  geometryPoints: "ABCDEF",
  title: "평행사변형의 대각선에 내린 두 수선이 만드는 사각형",
  insight:
    "두 수선을 품은 직각삼각형이 빗변과 한 예각으로 합동이라는 것에서 수선의 길이와 양 끝 조각이 같음을 얻고, 한 쌍의 대변이 평행하고 같다는 조건으로 새 사각형이 평행사변형임을 밝혀야 한다. 양 끝 조각이 대각선의 절반보다 긴지 짧은지에 따라 두 발이 엇갈리는지가 정해지고 가운데 변의 길이가 달라진다.",
  cases: (
    [
      [14, 4, 6],
      [14, 9, 6],
      [20, 6, 5],
      [20, 13, 5],
      [16, 3, 7],
      [16, 11, 4],
      [18, 5, 4],
      [12, 8, 5],
      [22, 7, 6],
      [18, 12, 7],
      [15, 4, 8],
      [22, 15, 4],
    ] as const
  ).map(([d, e, h]) => makeCase({ d, e, h })),
  solve(content, spec) {
    const { P } = read(content, spec);
    return answerFor(
      integer(dist(P.E, P.F), "선분 EF"),
      integer(area(P.A, P.E, P.C, P.F), "사각형 AECF"),
    );
  },
  methodEvidence(content, spec) {
    const { g } = read(content, spec);
    return [[rhaFact], [sideFact(g)], [efFact(g), areaFact(g)]];
  },
};
