import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  ang,
  angleAt,
  deg,
  figure,
  integer,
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
 * 중2 삼각형의 외심 · 심화상.
 * The perpendicular bisectors of AB and AC cut BC at D and E. Each point on
 * a perpendicular bisector is as far from both ends, which copies ∠B and ∠C
 * to the vertex A. The order of D and E on BC decides whether the given
 * angle DAE is added to or removed from those copies.
 */
type Given = { phi: number; delta: number; obtuse: boolean };

const angleA = ({ phi, obtuse }: Given) =>
  obtuse ? 90 + phi / 2 : 90 - phi / 2;
const angleB = (g: Given) => (180 - angleA(g) + g.delta) / 2;
const angleC = (g: Given) => (180 - angleA(g) - g.delta) / 2;

function prompt(g: Given) {
  const order = g.obtuse ? "B, D, E, C" : "B, E, D, C";
  return tex`그림과 같이 $${tri("ABC")}$에서 두 변 $${seg("AB")}$, $${seg("AC")}$의 수직이등분선이 변 $${seg("BC")}$와 만나는 점을 각각 ${pt("D")}, ${pt("E")}라 하자. 네 점이 변 $${seg("BC")}$ 위에 $\mathrm{${order}}$의 순서로 놓여 있고, $${ang("DAE")}=${deg(g.phi)}$, $${ang("B")}-${ang("C")}=${deg(g.delta)}$일 때, $${ang("BAC")}$와 $${ang("B")}$의 크기를 구하시오. 선분의 수직이등분선의 성질을 이용하여 그 이유를 설명하시오.`;
}

function place(B: number, C: number) {
  const pB: XY = [0, 0];
  const pC: XY = [1, 0];
  const A = meet(
    pB,
    [Math.cos((B * Math.PI) / 180), Math.sin((B * Math.PI) / 180)],
    pC,
    [1 - Math.cos((C * Math.PI) / 180), Math.sin((C * Math.PI) / 180)],
  );
  const M: XY = [A[0] / 2, A[1] / 2];
  const N: XY = [(A[0] + 1) / 2, A[1] / 2];
  const D = meet(M, [M[0] + A[1], M[1] - A[0]], pB, pC);
  const E = meet(N, [N[0] + A[1], N[1] - (A[0] - 1)], pB, pC);
  return { A, B: pB, C: pC, D, E, M, N };
}

function diagram(g: Given) {
  const P = place(angleB(g), angleC(g));
  const [first, second] = g.obtuse ? ["D", "E"] : ["E", "D"];
  return figure({
    points: P,
    labelled: "ABCDE",
    segments: [
      ["A", "M"],
      ["M", "B"],
      ["A", "N"],
      ["N", "C"],
      ["B", first],
      [first, second],
      [second, "C"],
      ["M", "D"],
      ["N", "E"],
      ["A", "D", { dash: true }],
      ["A", "E", { dash: true }],
    ],
    rights: [
      ["M", "D", "B"],
      ["N", "E", "C"],
    ],
  });
}

const copyFact = tex`$${ang("DAB")}=${ang("B")}$, $${ang("EAC")}=${ang("C")}$`;
function relation(g: Given) {
  return g.obtuse
    ? tex`$${ang("BAC")}=${ang("B")}+${ang("C")}+${deg(g.phi)}$`
    : tex`$${ang("BAC")}=${ang("B")}+${ang("C")}-${deg(g.phi)}$`;
}
function aFact(g: Given) {
  return g.obtuse
    ? tex`$2${ang("BAC")}=${deg(180)}+${deg(g.phi)}$`
    : tex`$2${ang("BAC")}=${deg(180)}-${deg(g.phi)}$`;
}
const bFact = (g: Given) =>
  tex`$2${ang("B")}=${deg(180 - angleA(g))}+${deg(g.delta)}=${deg(2 * angleB(g))}$`;
const answerFor = (a: number, b: number) =>
  tex`$${ang("BAC")}=${deg(a)}$이고 $${ang("B")}=${deg(b)}$이다.`;

function makeCase(g: Given): ReasoningCase {
  const A = angleA(g);
  const B = angleB(g);
  const C = angleC(g);
  const answer = answerFor(A, B);
  const other = g.obtuse ? 90 - g.phi / 2 : 90 + g.phi / 2;
  const split = g.obtuse
    ? tex`네 점이 $\mathrm{B, D, E, C}$의 순서로 놓여 있으므로 두 선분 $${seg("AD")}$, $${seg("AE")}$는 $${ang("BAC")}$를 세 각 $${ang("BAD")}$, $${ang("DAE")}$, $${ang("EAC")}$로 나눈다. 따라서 ${relation(g)}이다.`
    : tex`네 점이 $\mathrm{B, E, D, C}$의 순서로 놓여 있으므로 두 각 $${ang("BAD")}$와 $${ang("EAC")}$는 $${ang("DAE")}$만큼 겹친다. 따라서 ${relation(g)}이다.`;
  return {
    parameters: { phi: g.phi, delta: g.delta, obtuse: g.obtuse ? 1 : 0 },
    branch: g.obtuse ? "두 점이 차례로 놓임" : "두 점의 순서가 엇갈림",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`점 ${pt("D")}는 $${seg("AB")}$의 수직이등분선 위에 있으므로 $${seg("DA")}=${seg("DB")}$이고, $${tri("DAB")}$는 이등변삼각형이다. 같은 방법으로 $${seg("EA")}=${seg("EC")}$이다. 따라서 두 밑각에서 ${copyFact}이다.`,
      split,
      tex`$${ang("B")}+${ang("C")}=${deg(180)}-${ang("BAC")}$를 대입하면 ${aFact(g)}이므로 $${ang("BAC")}=${deg(A)}$이다. 순서가 반대였다면 $${ang("BAC")}=${deg(other)}$가 되지만, 이는 주어진 순서와 맞지 않는다. 실제로 두 점이 차례로 놓이려면 $${ang("B")}+${ang("C")}$가 $${ang("BAC")}$보다 작아야 하고, 엇갈리려면 커야 한다.`,
      tex`$${ang("B")}+${ang("C")}=${deg(180 - A)}$이고 $${ang("B")}-${ang("C")}=${deg(g.delta)}$이므로 ${bFact(g)}, 곧 $${ang("B")}=${deg(B)}$이고 $${ang("C")}=${deg(C)}$이다.`,
      tex`${answer} 이때 $${ang("BAC")}$가 두 각 $${ang("B")}$, $${ang("C")}$보다 크므로 두 점 ${pt("D")}, ${pt("E")}는 실제로 변 $${seg("BC")}$ 위에 놓인다.`,
    ],
    methods: [
      mark(
        tex`수직이등분선 위의 점에서 양 끝까지의 거리가 같음을 이용해 ${copyFact}을 보였다.`,
        "이등변삼각형은 찾았으나 같은 각을 하나만 썼다.",
        tex`점 ${pt("D")}에서 두 직각삼각형의 합동으로 같은 각을 보여도 인정한다.`,
        tex`$${ang("DAB")}$를 $${ang("C")}$와 같다고 보았다.`,
      ),
      mark(
        tex`점의 순서에 맞게 ${relation(g)}을 세우고 ${aFact(g)}을 얻었다.`,
        "식은 세웠으나 더할지 뺄지를 순서와 맞추지 못했다.",
        tex`$${ang("BAD")}+${ang("EAC")}$와 $${ang("BAC")}$의 크기를 비교하여 설명하여도 인정한다.`,
        tex`점의 순서를 보지 않고 $${ang("BAC")}$의 두 후보 가운데 하나를 골랐다.`,
      ),
      mark(
        tex`두 각의 합과 차에서 ${bFact(g)}을 구했다.`,
        tex`$${ang("BAC")}$는 구했으나 $${ang("B")}$를 구하는 식을 잘못 세웠다.`,
        tex`$${ang("C")}$를 먼저 구한 뒤 $${ang("B")}$를 구해도 인정한다.`,
        tex`$${ang("B")}$와 $${ang("C")}$를 바꾸어 답했다.`,
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [phi, delta] = printedIntegers(content);
  const crossed = content.includes("B, E, D, C");
  // Search the triangle by its integer angles and measure the drawing.
  const found: Given[] = [];
  for (let C = 1; C < 180; C++) {
    const B = C + delta;
    if (B + C >= 180) break;
    const P = place(B, C);
    if (!near(angleAt(P.A, P.D, P.E), phi)) continue;
    if (!(P.D[0] > 0 && P.E[0] < 1)) continue;
    if (crossed !== P.E[0] < P.D[0]) continue;
    const obtuse = !crossed;
    const g = { phi, delta, obtuse };
    if (near(angleB(g), B)) found.push(g);
  }
  if (
    found.length !== 1 ||
    content !== prompt(found[0]) ||
    !sameFigure(spec, diagram(found[0]))
  )
    throw Error("두 수직이등분선과 변의 기록을 확인해야 합니다.");
  return found[0];
}

export const bisectorsOnBase: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-bisectors-on-base",
  grade: "중2",
  section: "삼각형의 외심",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m1-06-02-c1", "m2-05-01-c7"],
  geometryPoints: "ABCDE",
  title: "두 수직이등분선이 밑변과 만나는 점과 꼭지각",
  insight:
    "수직이등분선 위의 점이 만드는 이등변삼각형으로 두 밑각을 꼭짓점 쪽에 옮겨야 한다. 두 점이 밑변 위에 차례로 놓이는지 엇갈리는지에 따라 주어진 각을 더하거나 빼며, 두 후보 가운데 하나만 그 순서와 맞는다.",
  cases: (
    [
      [40, 10, true],
      [40, 10, false],
      [20, 20, true],
      [20, 20, false],
      [60, 6, true],
      [30, 15, false],
      [30, 15, true],
      [24, 8, false],
      [50, 5, true],
      [16, 20, false],
      [36, 12, true],
      [36, 4, false],
    ] as const
  ).map(([phi, delta, obtuse]) => makeCase({ phi, delta, obtuse })),
  solve(content, spec) {
    const g = read(content, spec);
    const P = place(angleB(g), angleC(g));
    return answerFor(
      integer(angleAt(P.A, P.B, P.C), "꼭지각"),
      integer(angleAt(P.B, P.A, P.C), "밑각"),
    );
  },
  methodEvidence(content, spec) {
    const g = read(content, spec);
    return [[copyFact], [relation(g), aFact(g)], [bFact(g)]];
  },
};
