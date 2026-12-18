import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  ang,
  dist,
  figure,
  foot,
  integer,
  line,
  mark,
  meet,
  near,
  printedIntegers,
  pt,
  sameFigure,
  seg,
  tex,
  tri,
  type XY,
} from "./shared";

/**
 * 중2 직각삼각형의 합동 · 심화중.
 * An isosceles triangle with the two feet of perpendiculars from the base
 * vertices. RHA congruence turns the crossing point into the apex of a
 * second isosceles triangle. Where the foot lies decides whether a length
 * is added or subtracted.
 */
type Given = { c: number; m: number; h: number; q: number; outside: boolean };

const where = (outside: boolean) =>
  outside
    ? tex`점 ${pt("E")}는 변 $${seg("BA")}$의 연장선 위에 있다.`
    : tex`점 ${pt("E")}는 변 $${seg("AB")}$ 위에 있다.`;

function prompt({ c, m, h, q, outside }: Given) {
  return tex`그림과 같이 $${seg("AB")}=${seg("AC")}$인 이등변삼각형 $${"\\mathrm{ABC}"}$의 두 꼭짓점 ${pt("B")}, ${pt("C")}에서 직선 $${line("AC")}$, $${line("AB")}$에 내린 수선의 발을 각각 ${pt("D")}, ${pt("E")}라 하고, 두 직선 $${line("BD")}$, $${line("CE")}$의 교점을 ${pt("P")}라 하자. ${where(outside)} $${seg("AB")}=${c}$, $${seg("AE")}=${m}$, $${seg("CE")}=${h}$, $${seg("PE")}=${q}$일 때, $${seg("PB")}$의 길이와 $${tri("PBE")}$의 둘레의 길이를 구하시오. 두 직각삼각형의 합동을 이용하여 그 이유를 설명하시오.`;
}

/** Coordinates from the printed lengths, with E at the origin and AB on the x-axis. */
function place({ c, m, h, outside }: Given) {
  const E: XY = [0, 0];
  const A: XY = [-m, 0];
  const B: XY = outside ? [-m - c, 0] : [c - m, 0];
  const C: XY = [0, h];
  const D = foot(B, A, C);
  const P = meet(B, D, C, E);
  return { A, B, C, D, E, P };
}

function diagram(g: Given) {
  const { A, B, C, D, E, P } = place(g);
  return figure({
    points: { A, B, C, D, E, P },
    labelled: "ABCDEP",
    base: ["B", "C"],
    up: "A",
    segments: g.outside
      ? [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["A", "E", { dash: true }],
          ["A", "D", { dash: true }],
          ["B", "D"],
          ["D", "P"],
          ["C", "E"],
          ["E", "P"],
        ]
      : [
          ["A", "B"],
          ["A", "C"],
          ["B", "C"],
          ["B", "D"],
          ["C", "E"],
        ],
    rights: g.outside
      ? [
          ["E", "A", "C"],
          ["D", "A", "B"],
        ]
      : [
          ["E", "B", "C"],
          ["D", "C", "B"],
        ],
  });
}

const congruent = tex`$${tri("EBC")}\equiv${tri("DCB")}$`;
const isosceles = tex`$${seg("PB")}=${seg("PC")}$`;
const pbFact = ({ h, q, outside }: Given) =>
  outside
    ? tex`$${seg("PB")}=${seg("PC")}=${h}+${q}=${h + q}$`
    : tex`$${seg("PB")}=${seg("PC")}=${h}-${q}=${h - q}$`;
const beFact = ({ c, m, outside }: Given) =>
  outside
    ? tex`$${seg("BE")}=${c}+${m}=${c + m}$`
    : tex`$${seg("BE")}=${c}-${m}=${c - m}$`;
function perimeterFact(g: Given) {
  const pb = g.outside ? g.h + g.q : g.h - g.q;
  const be = g.outside ? g.c + g.m : g.c - g.m;
  return tex`$${pb}+${be}+${g.q}=${pb + be + g.q}$`;
}
function answerFor(g: Given) {
  const pb = g.outside ? g.h + g.q : g.h - g.q;
  const be = g.outside ? g.c + g.m : g.c - g.m;
  return tex`$${seg("PB")}=${pb}$이고 $${tri("PBE")}$의 둘레의 길이는 $${pb + be + g.q}$이다.`;
}

function makeCase(g: Given): ReasoningCase {
  const answer = answerFor(g);
  const order = g.outside
    ? tex`점 ${pt("E")}가 변 $${seg("BA")}$의 연장선 위에 있으면 $${ang("BAC")}$는 둔각이고, 점 ${pt("D")}도 변 $${seg("CA")}$의 연장선 위에 있다. 이때 두 직선 $${line("BD")}$, $${line("CE")}$는 꼭짓점 ${pt("A")} 쪽 삼각형 바깥에서 만나므로 점 ${pt("E")}는 두 점 ${pt("C")}, ${pt("P")} 사이에 있다. 따라서 $${seg("PC")}=${seg("CE")}+${seg("PE")}$이고 ${pbFact(g)}이다. 길이를 빼는 경우인 $${seg("CE")}-${seg("PE")}$는 점 ${pt("P")}가 선분 $${seg("CE")}$ 위에 있을 때의 값이므로 여기에 해당하지 않는다.`
    : tex`두 점 ${pt("D")}, ${pt("E")}가 모두 변 위에 있으므로 두 선분 $${seg("BD")}$, $${seg("CE")}$는 삼각형 안에서 만나고, 점 ${pt("P")}는 두 점 ${pt("C")}, ${pt("E")} 사이에 있다. 따라서 $${seg("PC")}=${seg("CE")}-${seg("PE")}$이고 ${pbFact(g)}이다. 길이를 더하는 경우인 $${seg("CE")}+${seg("PE")}$는 점 ${pt("P")}가 선분 $${seg("CE")}$ 밖에 있을 때의 값이므로 여기에 해당하지 않는다.`;
  return {
    parameters: { c: g.c, m: g.m, h: g.h, q: g.q, outside: g.outside },
    branch: g.outside ? "수선의 발이 연장선 위" : "수선의 발이 변 위",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`두 삼각형 $${tri("EBC")}$와 $${tri("DCB")}$에서 $${ang("BEC")}=${ang("CDB")}=90^{\circ}$이고 빗변 $${seg("BC")}$는 공통이다. 또 $${seg("AB")}=${seg("AC")}$이므로 두 밑각 $${ang("EBC")}$와 $${ang("DCB")}$의 크기가 같다. 따라서 $\mathrm{RHA}$ 합동에 의해 ${congruent}이다.`,
      tex`합동인 두 삼각형의 대응각이므로 $${ang("ECB")}=${ang("DBC")}$, 곧 $${ang("PCB")}=${ang("PBC")}$이다. 두 밑각의 크기가 같으므로 $${tri("PBC")}$는 ${isosceles}인 이등변삼각형이다.`,
      order,
      tex`같은 까닭으로 점 ${pt("A")}와 ${pt("E")}의 위치에서 ${beFact(g)}이다.`,
      tex`따라서 $${tri("PBE")}$의 둘레의 길이는 $${seg("PB")}+${seg("BE")}+${seg("PE")}$, 곧 ${perimeterFact(g)}이다. ${answer}`,
    ],
    methods: [
      mark(
        tex`$\mathrm{RHA}$ 합동으로 ${congruent}을 보이고, 대응각에서 ${isosceles}을 이끌었다.`,
        "두 직각삼각형의 합동은 보였으나 교점에서 생기는 이등변삼각형을 설명하지 못했다.",
        tex`$${tri("EBP")}$와 $${tri("DCP")}$의 합동을 먼저 보인 뒤 ${isosceles}을 얻어도 인정한다.`,
        tex`빗변이 아닌 $${seg("BE")}$와 $${seg("CD")}$를 같다고 먼저 놓고 합동이라 하였다.`,
      ),
      mark(
        tex`점 ${pt("P")}와 ${pt("E")}의 위치를 판단하여 ${pbFact(g)}을 구했다.`,
        "이등변삼각형은 찾았으나 두 길이를 더할지 뺄지 판단하지 못했다.",
        tex`점 ${pt("P")}에서 직선 $${line("CE")}$ 위의 순서를 그림으로 확인하여 같은 식을 세워도 인정한다.`,
        "점의 순서를 보지 않고 두 길이를 늘 빼거나 늘 더하였다.",
      ),
      mark(
        tex`${beFact(g)}를 구하고 둘레의 길이를 ${perimeterFact(g)}로 계산했다.`,
        "둘레의 세 변을 바르게 골랐으나 한 변의 길이를 잘못 계산했다.",
        tex`$${seg("PB")}$, $${seg("BE")}$, $${seg("PE")}$를 차례로 구해 더하는 순서를 바꾸어도 인정한다.`,
        tex`$${seg("BE")}$를 $${seg("AE")}$와 같은 길이로 보았다.`,
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>): Given {
  const [c, m, h, q] = printedIntegers(content);
  const outside = content.includes("의 연장선 위에 있다.");
  const g = { c, m, h, q, outside };
  if (!spec || content !== prompt(g) || !sameFigure(spec, diagram(g)))
    throw Error("이등변삼각형과 두 수선의 기록을 확인해야 합니다.");
  return g;
}

/** Recompute both lengths from coordinates built only from the printed data. */
function measure(g: Given) {
  const { A, B, C, P, E } = place(g);
  if (!near(dist(A, C), g.c) || !near(dist(P, E), g.q))
    throw Error("주어진 길이로 그림이 만들어지지 않습니다.");
  const pb = integer(dist(P, B), "선분 PB");
  const perimeter = integer(dist(P, B) + dist(B, E) + dist(P, E), "둘레");
  return { pb, perimeter };
}

const acute = [
  [10, 6, 8, 3],
  [15, 12, 9, 4],
  [39, 15, 36, 10],
  [20, 12, 16, 6],
  [30, 24, 18, 8],
  [30, 18, 24, 9],
] as const;
const obtuse = [
  [5, 3, 4, 6],
  [26, 10, 24, 15],
  [51, 24, 45, 40],
  [10, 6, 8, 12],
  [75, 21, 72, 28],
  [15, 9, 12, 18],
] as const;

export const altitudeCrossing: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-altitude-crossing",
  grade: "중2",
  section: "직각삼각형의 합동",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m2-05-01-c7", "m2-05-01-c9"],
  geometryPoints: "ABCDEP",
  title: "이등변삼각형의 두 수선이 만나는 점까지의 길이",
  insight:
    "빗변을 공유하는 두 직각삼각형의 합동에서 대응각을 찾아 교점에 새 이등변삼각형이 생김을 보여야 한다. 수선의 발이 변 위에 있는지 연장선 위에 있는지에 따라 길이를 더할지 뺄지가 갈린다.",
  cases: [
    ...acute.map(([c, m, h, q]) => makeCase({ c, m, h, q, outside: false })),
    ...obtuse.map(([c, m, h, q]) => makeCase({ c, m, h, q, outside: true })),
  ],
  solve(content, spec) {
    const g = read(content, spec);
    const { pb, perimeter } = measure(g);
    return tex`$${seg("PB")}=${pb}$이고 $${tri("PBE")}$의 둘레의 길이는 $${perimeter}$이다.`;
  },
  methodEvidence(content, spec) {
    const g = read(content, spec);
    return [[congruent, isosceles], [pbFact(g)], [beFact(g), perimeterFact(g)]];
  },
};
