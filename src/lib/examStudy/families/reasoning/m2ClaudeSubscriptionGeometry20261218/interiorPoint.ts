import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  area,
  figure,
  integer,
  mark,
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
 * 중2 평행사변형의 성질 · 심화상.
 * A point inside a parallelogram joined to the four vertices. Opposite sides
 * are equal and parallel, so opposite triangles share half the area. The
 * triangle on the diagonal BD is a difference of pieces, and which way the
 * difference goes depends on the half of the parallelogram that holds P.
 */
type Given = { s1: number; s2: number; s4: number };

const s3 = ({ s1, s2, s4 }: Given) => s2 + s4 - s1;
const onDiagonal = ({ s1, s2 }: Given) => Math.abs(s2 - s1);

function prompt(g: Given) {
  return tex`그림과 같이 평행사변형 $\mathrm{ABCD}$의 내부의 한 점 ${pt("P")}에 대하여 $${tri("PAB")}$, $${tri("PBC")}$, $${tri("PDA")}$의 넓이가 각각 $${g.s1}$, $${g.s2}$, $${g.s4}$일 때, $${tri("PCD")}$의 넓이와 $${tri("PBD")}$의 넓이를 구하시오. 평행사변형의 성질을 이용하여 그 이유를 설명하시오.`;
}

const U: XY = [7, 0];
const V: XY = [2.2, 4.6];
function place(whole: number, g: Given) {
  const at = (x: number, y: number): XY => [
    x * U[0] + y * V[0],
    x * U[1] + y * V[1],
  ];
  // [PDA] is x of half the whole, [PAB] is y of half the whole.
  return {
    A: at(0, 0),
    B: at(1, 0),
    C: at(1, 1),
    D: at(0, 1),
    P: at((2 * g.s4) / whole, (2 * g.s1) / whole),
  };
}

function diagram(g: Given) {
  return figure({
    points: place(2 * (g.s2 + g.s4), g),
    labelled: "ABCDP",
    segments: [
      ["A", "B"],
      ["B", "C"],
      ["C", "D"],
      ["D", "A"],
      ["P", "A"],
      ["P", "B"],
      ["P", "C"],
      ["P", "D"],
      ["B", "D", { dash: true }],
    ],
  });
}

const pairFact = tex`$${tri("PAB")}+${tri("PCD")}=${tri("PBC")}+${tri("PDA")}$`;
const cdFact = (g: Given) =>
  tex`$${tri("PCD")}=${g.s2}+${g.s4}-${g.s1}=${s3(g)}$`;
function bdFact(g: Given) {
  return g.s2 > g.s1
    ? tex`$${tri("PBD")}=${g.s2 + g.s4}-${g.s1}-${g.s4}=${onDiagonal(g)}$`
    : tex`$${tri("PBD")}=${g.s2 + g.s4}-${g.s2}-${s3(g)}=${onDiagonal(g)}$`;
}
const answerFor = (cd: number, bd: number) =>
  tex`$${tri("PCD")}$의 넓이는 $${cd}$이고 $${tri("PBD")}$의 넓이는 $${bd}$이다.`;

function makeCase(g: Given): ReasoningCase {
  const half = g.s2 + g.s4;
  const answer = answerFor(s3(g), onDiagonal(g));
  const nearA = g.s2 > g.s1;
  return {
    parameters: { s1: g.s1, s2: g.s2, s4: g.s4 },
    branch: nearA ? "점 P가 삼각형 ABD 안" : "점 P가 삼각형 CBD 안",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`평행사변형에서 $${seg("AB")}\parallel${seg("DC")}$이고 $${seg("AB")}=${seg("DC")}$이다. 점 ${pt("P")}에서 두 변 $${seg("AB")}$, $${seg("DC")}$까지의 거리의 합은 두 평행한 변 사이의 거리와 같으므로, $${tri("PAB")}$와 $${tri("PCD")}$의 넓이의 합은 평행사변형의 넓이의 절반이다. 두 변 $${seg("AD")}$, $${seg("BC")}$에 대해서도 같으므로 넓이에서 ${pairFact}이다.`,
      tex`따라서 평행사변형의 넓이의 절반은 $${g.s2}+${g.s4}=${half}$이고, ${cdFact(g)}이다.`,
      tex`평행사변형의 대각선 $${seg("BD")}$는 그것을 합동인 두 삼각형 $${tri("ABD")}$, $${tri("CDB")}$로 나누므로 두 삼각형의 넓이는 각각 $${half}$이다.`,
      nearA
        ? tex`$${tri("PBC")}$의 넓이 $${g.s2}$가 $${tri("PAB")}$의 넓이 $${g.s1}$보다 크므로 점 ${pt("P")}는 대각선 $${seg("BD")}$에 대하여 꼭짓점 ${pt("A")} 쪽, 곧 $${tri("ABD")}$ 안에 있다. 이때 $${tri("ABD")}$는 세 삼각형 $${tri("PAB")}$, $${tri("PDA")}$, $${tri("PBD")}$로 나뉘므로 ${bdFact(g)}이다. 점 ${pt("P")}가 $${tri("CDB")}$ 안에 있다고 보면 $${g.s1}-${g.s2}$가 되어 넓이가 될 수 없다.`
        : tex`$${tri("PAB")}$의 넓이 $${g.s1}$가 $${tri("PBC")}$의 넓이 $${g.s2}$보다 크므로 점 ${pt("P")}는 대각선 $${seg("BD")}$에 대하여 꼭짓점 ${pt("C")} 쪽, 곧 $${tri("CDB")}$ 안에 있다. 이때 $${tri("CDB")}$는 세 삼각형 $${tri("PBC")}$, $${tri("PCD")}$, $${tri("PBD")}$로 나뉘므로 ${bdFact(g)}이다. 점 ${pt("P")}가 $${tri("ABD")}$ 안에 있다고 보면 $${g.s2}-${g.s1}$가 되어 넓이가 될 수 없다.`,
      tex`${answer}`,
    ],
    methods: [
      mark(
        tex`대변이 평행하고 길이가 같음을 이용해 넓이에서 ${pairFact}임을 보였다.`,
        "마주 보는 두 삼각형의 넓이의 합이 절반임을 한 쌍에서만 보였다.",
        tex`점 ${pt("P")}를 지나 변에 평행한 두 직선으로 평행사변형을 네 조각으로 나누어 설명하여도 인정한다.`,
        "네 삼각형의 넓이가 모두 같다고 보았다.",
      ),
      mark(
        tex`넓이의 절반을 구하고 ${cdFact(g)}을 얻었다.`,
        tex`평행사변형의 넓이는 구했으나 $${tri("PCD")}$의 넓이를 잘못 계산했다.`,
        tex`평행사변형의 넓이 $${2 * half}$에서 세 넓이를 빼어 구해도 인정한다.`,
        tex`$${tri("PCD")}$의 넓이를 $${tri("PAB")}$의 넓이와 같다고 보았다.`,
      ),
      mark(
        tex`점 ${pt("P")}가 놓인 삼각형을 판단하고 ${bdFact(g)}을 구했다.`,
        tex`$${tri("PBD")}$를 넓이의 차로 나타냈으나 어느 쪽에서 빼는지 근거를 쓰지 못했다.`,
        tex`$${tri("PBD")}$를 $${tri("PBC")}$와 $${tri("PAB")}$의 넓이의 차로 바로 설명하여도 근거가 맞으면 인정한다.`,
        tex`$${tri("PBD")}$를 늘 $${tri("ABD")}$에서 두 삼각형을 뺀 값으로 계산했다.`,
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [s1, s2, s4] = printedIntegers(content);
  const g = { s1, s2, s4 };
  // Find the whole area from the drawing: the only total for which the
  // fourth triangle PBC measures as printed.
  const wholes: number[] = [];
  for (let whole = 1; whole <= 4000; whole++) {
    const P = place(whole, g);
    const scale = whole / area(P.A, P.B, P.C, P.D);
    // P must lie strictly inside and off the diagonal BD.
    const inside = 2 * s4 < whole && 2 * s1 < whole && 2 * (s1 + s4) !== whole;
    if (
      inside &&
      near(area(P.P, P.B, P.C) * scale, s2) &&
      near(area(P.P, P.A, P.B) * scale, s1)
    )
      wholes.push(whole);
  }
  if (
    wholes.length !== 1 ||
    content !== prompt(g) ||
    !sameFigure(spec, diagram(g))
  )
    throw Error("평행사변형과 내부의 점의 기록을 확인해야 합니다.");
  const P = place(wholes[0], g);
  return { g, P, scale: wholes[0] / area(P.A, P.B, P.C, P.D) };
}

export const interiorPoint: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-interior-point",
  grade: "중2",
  section: "평행사변형의 성질",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-05-01-c10", "m2-05-01-c11"],
  geometryPoints: "ABCDP",
  title: "평행사변형 안의 한 점과 대각선 위의 삼각형",
  insight:
    "대변이 평행하고 길이가 같다는 성질로 마주 보는 두 삼각형의 넓이의 합이 전체의 절반임을 끌어내야 한다. 대각선에 걸친 삼각형은 점이 대각선의 어느 쪽에 있는지를 넓이로 판단한 뒤 빼는 순서를 정한다.",
  cases: (
    [
      // P keeps clear of both diagonals so that no two drawn segments line up.
      [20, 28, 8],
      [17, 8, 28],
      [11, 21, 27],
      [19, 14, 10],
      [15, 24, 6],
      [9, 4, 16],
      [8, 20, 22],
      [21, 8, 34],
      [25, 39, 9],
      [28, 19, 17],
      [23, 32, 10],
      [21, 10, 38],
    ] as const
  ).map(([s1, s2, s4]) => makeCase({ s1, s2, s4 })),
  solve(content, spec) {
    const { P, scale } = read(content, spec);
    return answerFor(
      integer(area(P.P, P.C, P.D) * scale, "삼각형 PCD"),
      integer(area(P.P, P.B, P.D) * scale, "삼각형 PBD"),
    );
  },
  methodEvidence(content, spec) {
    const { g } = read(content, spec);
    return [[pairFact], [cdFact(g)], [bdFact(g)]];
  },
};
