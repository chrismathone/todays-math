import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  ang,
  angleAt,
  deg,
  dist,
  figure,
  foot,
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
 * 중2 삼각형의 내심 · 심화상.
 * The touch point D and the foot E of the bisector from A both lie on BC.
 * ∠BIC gives ∠A; the angle between ID and IE is half the difference of
 * ∠B and ∠C, and the order of D and E on BC says which of the two is larger.
 */
type Given = { theta: number; psi: number; bBigger: boolean };

const angleA = (g: Given) => 2 * g.theta - 180;
const angleB = (g: Given) => 180 - g.theta + (g.bBigger ? g.psi : -g.psi);
const angleC = (g: Given) => 180 - g.theta - (g.bBigger ? g.psi : -g.psi);

function prompt(g: Given) {
  const order = g.bBigger ? "B, D, E, C" : "B, E, D, C";
  return tex`그림과 같이 $${tri("ABC")}$의 내심을 ${pt("I")}, 내접원이 변 $${seg("BC")}$와 접하는 점을 ${pt("D")}라 하고, 선분 $${seg("AI")}$의 연장선이 변 $${seg("BC")}$와 만나는 점을 ${pt("E")}라 하자. 네 점이 변 $${seg("BC")}$ 위에 $\mathrm{${order}}$의 순서로 놓여 있고, $${ang("BIC")}=${deg(g.theta)}$, $${ang("DIE")}=${deg(g.psi)}$일 때, $${tri("ABC")}$의 세 내각의 크기를 구하시오. 삼각형의 내심의 성질을 이용하여 그 이유를 설명하시오.`;
}

function place(A: number, B: number) {
  const pB: XY = [0, 0];
  const pC: XY = [1, 0];
  const C = 180 - A - B;
  const pA = meet(
    pB,
    [Math.cos((B * Math.PI) / 180), Math.sin((B * Math.PI) / 180)],
    pC,
    [1 - Math.cos((C * Math.PI) / 180), Math.sin((C * Math.PI) / 180)],
  );
  const [a, b, c] = [dist(pB, pC), dist(pC, pA), dist(pA, pB)];
  const I: XY = [
    (a * pA[0] + b * pB[0] + c * pC[0]) / (a + b + c),
    (a * pA[1] + b * pB[1] + c * pC[1]) / (a + b + c),
  ];
  return { A: pA, B: pB, C: pC, I, D: foot(I, pB, pC), E: meet(pA, I, pB, pC) };
}

function diagram(g: Given) {
  const P = place(angleA(g), angleB(g));
  const [first, second] = g.bBigger ? ["D", "E"] : ["E", "D"];
  return figure({
    points: P,
    labelled: "ABCDEI",
    segments: [
      ["A", "B"],
      ["A", "C"],
      ["B", first],
      [first, second],
      [second, "C"],
      ["A", "I"],
      ["I", "E"],
      ["I", "D", { dash: true }],
      ["B", "I", { dash: true }],
      ["C", "I", { dash: true }],
    ],
    rights: [["D", "I", g.bBigger ? "B" : "C"]],
    circles: [["I", dist(P.I, P.D)]],
    base: ["B", "C"],
    up: "A",
  });
}

const bicFact = tex`$${ang("BIC")}=${deg(90)}+\frac{1}{2}${ang("A")}$`;
const aFact = (g: Given) =>
  tex`$${ang("A")}=2\times${deg(g.theta)}-${deg(180)}=${deg(angleA(g))}$`;
function dieFact(g: Given) {
  return g.bBigger
    ? tex`$${ang("DIE")}=\frac{1}{2}(${ang("B")}-${ang("C")})$`
    : tex`$${ang("DIE")}=\frac{1}{2}(${ang("C")}-${ang("B")})$`;
}
function bcFact(g: Given) {
  const big = g.bBigger ? "B" : "C";
  const sum = 180 - angleA(g);
  return tex`$2${ang(big)}=${deg(sum)}+${deg(2 * g.psi)}=${deg(sum + 2 * g.psi)}$`;
}
const answerFor = (A: number, B: number, C: number) =>
  tex`$${ang("A")}=${deg(A)}$, $${ang("B")}=${deg(B)}$, $${ang("C")}=${deg(C)}$이다.`;

function makeCase(g: Given): ReasoningCase {
  const [A, B, C] = [angleA(g), angleB(g), angleC(g)];
  const answer = answerFor(A, B, C);
  const [big, small] = g.bBigger ? ["B", "C"] : ["C", "B"];
  const near_ = g.bBigger ? "B" : "C";
  return {
    parameters: { theta: g.theta, psi: g.psi, bBigger: g.bBigger ? 1 : 0 },
    branch: g.bBigger ? "접점이 꼭짓점 B 쪽" : "접점이 꼭짓점 C 쪽",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`내심은 세 내각의 이등분선의 교점이므로 $${ang("IBC")}=\frac{1}{2}${ang("B")}$, $${ang("ICB")}=\frac{1}{2}${ang("C")}$이다. $${tri("IBC")}$에서 $${ang("BIC")}=${deg(180)}-\frac{1}{2}(${ang("B")}+${ang("C")})$이고, $${ang("B")}+${ang("C")}=${deg(180)}-${ang("A")}$이므로 ${bicFact}이다. 따라서 ${aFact(g)}이다.`,
      tex`직각삼각형 $${tri("IBD")}$에서 $${ang("BID")}=${deg(90)}-\frac{1}{2}${ang("B")}$이다. 또 $${ang("BIE")}$는 $${tri("ABI")}$의 한 외각이므로 $${ang("BIE")}=\frac{1}{2}${ang("A")}+\frac{1}{2}${ang("B")}$이다.`,
      g.bBigger
        ? tex`점 ${pt("D")}가 두 점 ${pt("B")}, ${pt("E")} 사이에 있으므로 $${ang("DIE")}=${ang("BIE")}-${ang("BID")}$이고, $\frac{1}{2}${ang("A")}=${deg(90)}-\frac{1}{2}(${ang("B")}+${ang("C")})$를 넣어 정리하면 ${dieFact(g)}이다. 이 값이 양수이므로 $${ang("B")}$가 $${ang("C")}$보다 크고, 반대로 $${ang("C")}$가 더 크다고 두면 두 점의 순서가 바뀌어 주어진 순서와 맞지 않는다.`
        : tex`점 ${pt("D")}가 두 점 ${pt("E")}, ${pt("C")} 사이에 있으므로 $${ang("DIE")}=${ang("BID")}-${ang("BIE")}$이고, $\frac{1}{2}${ang("A")}=${deg(90)}-\frac{1}{2}(${ang("B")}+${ang("C")})$를 넣어 정리하면 ${dieFact(g)}이다. 이 값이 양수이므로 $${ang("C")}$가 $${ang("B")}$보다 크고, 반대로 $${ang("B")}$가 더 크다고 두면 두 점의 순서가 바뀌어 주어진 순서와 맞지 않는다.`,
      tex`$${ang("B")}+${ang("C")}=${deg(180 - A)}$이고 $${ang(big)}-${ang(small)}=2\times${deg(g.psi)}$이므로 ${bcFact(g)}, 곧 $${ang(big)}=${deg(Math.max(B, C))}$이고 $${ang(small)}=${deg(Math.min(B, C))}$이다. 접점 ${pt("D")}는 더 큰 각의 꼭짓점 ${pt(near_)} 쪽에 놓인다.`,
      tex`${answer}`,
    ],
    methods: [
      mark(
        tex`내심이 각의 이등분선 위에 있음을 이용해 ${bicFact}을 보이고 ${aFact(g)}을 구했다.`,
        tex`$${ang("BIC")}$와 $${ang("A")}$ 사이의 관계는 썼으나 근거를 밝히지 못했다.`,
        tex`$${tri("ABC")}$와 $${tri("IBC")}$의 내각의 합을 비교하여 구해도 인정한다.`,
        tex`$${ang("BIC")}$를 $2${ang("A")}$로 보았다.`,
      ),
      mark(
        tex`두 각 $${ang("BID")}$, $${ang("BIE")}$를 구하고 점의 순서에 맞게 ${dieFact(g)}을 얻었다.`,
        "두 각은 구했으나 어느 쪽에서 빼는지 순서와 맞추지 못했다.",
        tex`$${ang("IED")}$를 $${tri("ABE")}$의 외각으로 구해 $${ang("DIE")}$를 얻어도 인정한다.`,
        tex`$${ang("DIE")}$를 $${ang("B")}$와 $${ang("C")}$의 차와 같다고 보았다.`,
      ),
      mark(
        tex`두 각의 합과 차에서 ${bcFact(g)}을 구해 세 내각을 모두 정했다.`,
        "두 밑각의 크기를 서로 바꾸어 답했다.",
        "작은 각을 먼저 구한 뒤 큰 각을 구해도 인정한다.",
        "점의 순서를 보지 않고 큰 각을 정했다.",
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [theta, psi] = printedIntegers(content);
  const crossed = content.includes("B, E, D, C");
  const found: [number, number][] = [];
  for (let A = 1; A < 179; A++)
    for (let B = 1; A + B < 180; B++) {
      const P = place(A, B);
      if (
        !near(angleAt(P.I, P.B, P.C), theta) ||
        !near(angleAt(P.I, P.D, P.E), psi)
      )
        continue;
      if (crossed === P.E[0] < P.D[0]) found.push([A, B]);
    }
  const g = { theta, psi, bBigger: !crossed };
  if (
    found.length !== 1 ||
    content !== prompt(g) ||
    !sameFigure(spec, diagram(g))
  )
    throw Error("내심과 접점의 기록을 확인해야 합니다.");
  return { g, triangle: place(...found[0]) };
}

export const touchAndBisector: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-touch-and-bisector",
  grade: "중2",
  section: "삼각형의 내심",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m1-06-02-c1", "m1-06-02-c3"],
  geometryPoints: "ABCDEI",
  title: "내접원의 접점과 각의 이등분선이 밑변에서 벌어진 각",
  insight:
    "내심에서 밑변의 두 끝을 본 각으로 꼭지각을 구하고, 접점과 이등분선의 발 사이의 각은 두 밑각의 차의 절반이라는 것을 이끌어야 한다. 어느 밑각이 더 큰지는 두 점의 순서가 정한다.",
  cases: (
    [
      [125, 15, true],
      [125, 15, false],
      [130, 10, true],
      [110, 20, false],
      [140, 12, true],
      [120, 12, false],
      [115, 25, true],
      [135, 15, false],
      [128, 16, true],
      [118, 30, false],
      [132, 14, true],
      [122, 9, false],
    ] as const
  ).map(([theta, psi, bBigger]) => makeCase({ theta, psi, bBigger })),
  solve(content, spec) {
    const P = read(content, spec).triangle;
    return answerFor(
      integer(angleAt(P.A, P.B, P.C), "각 A"),
      integer(angleAt(P.B, P.A, P.C), "각 B"),
      integer(angleAt(P.C, P.A, P.B), "각 C"),
    );
  },
  methodEvidence(content, spec) {
    const { g } = read(content, spec);
    return [[bicFact, aFact(g)], [dieFact(g)], [bcFact(g)]];
  },
};
