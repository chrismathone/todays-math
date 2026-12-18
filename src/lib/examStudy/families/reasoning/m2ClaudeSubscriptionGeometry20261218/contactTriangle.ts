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
 * 중2 삼각형의 내심 · 심화중.
 * From the triangle of the three touch points back to the triangle itself.
 * Equal tangent lengths make three isosceles corner triangles, so each angle
 * of the touch triangle is a right angle minus half an angle of ABC. The
 * kind of ABC then needs its largest angle, which may be any of the three.
 */
type Given = { x: number; y: number };

const angles = ({ x, y }: Given) => ({
  A: 180 - 2 * x,
  B: 180 - 2 * y,
  C: 2 * x + 2 * y - 180,
});
function kind(g: Given) {
  const top = Math.max(...Object.values(angles(g)));
  return top > 90 ? "둔각삼각형" : top === 90 ? "직각삼각형" : "예각삼각형";
}

function prompt(g: Given) {
  return tex`그림과 같이 $${tri("ABC")}$의 내접원이 세 변 $${seg("BC")}$, $${seg("CA")}$, $${seg("AB")}$와 접하는 점을 각각 ${pt("D")}, ${pt("E")}, ${pt("F")}라 하자. $${ang("EDF")}=${deg(g.x)}$, $${ang("DEF")}=${deg(g.y)}$일 때, $${tri("ABC")}$의 세 내각의 크기를 구하고 $${tri("ABC")}$가 예각삼각형, 직각삼각형, 둔각삼각형 가운데 어느 것인지 구하시오. 삼각형의 내심의 성질을 이용하여 그 이유를 설명하시오.`;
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
  return {
    A: pA,
    B: pB,
    C: pC,
    I,
    D: foot(I, pB, pC),
    E: foot(I, pC, pA),
    F: foot(I, pA, pB),
  };
}

function diagram(g: Given) {
  const { A, B, C } = angles(g);
  const P = place(A, B);
  // The side opposite the largest angle lies at the bottom.
  const top = Math.max(A, B, C);
  const [base, up]: [[string, string], string] =
    top === A
      ? [["B", "C"], "A"]
      : top === B
        ? [["A", "C"], "B"]
        : [["B", "A"], "C"];
  return figure({
    points: P,
    labelled: "ABCDEFI",
    segments: [
      ["B", "D"],
      ["D", "C"],
      ["C", "E"],
      ["E", "A"],
      ["A", "F"],
      ["F", "B"],
      ["D", "E"],
      ["E", "F"],
      ["F", "D"],
      ["I", "D", { dash: true }],
      ["I", "E", { dash: true }],
      ["I", "F", { dash: true }],
    ],
    rights: [
      ["D", "I", "C"],
      ["E", "I", "A"],
      ["F", "I", "B"],
    ],
    circles: [["I", dist(P.I, P.D)]],
    base,
    up,
  });
}

const tangentFact = tex`$${seg("BD")}=${seg("BF")}$, $${seg("CD")}=${seg("CE")}$, $${seg("AE")}=${seg("AF")}$`;
const xFact = () => tex`$${ang("EDF")}=${deg(90)}-\frac{1}{2}${ang("A")}$`;
const aFact = (g: Given) =>
  tex`$${ang("A")}=${deg(180)}-2\times${deg(g.x)}=${deg(angles(g).A)}$`;
const bFact = (g: Given) =>
  tex`$${ang("B")}=${deg(180)}-2\times${deg(g.y)}=${deg(angles(g).B)}$`;
const cFact = (g: Given) =>
  tex`$${ang("C")}=${deg(180)}-${deg(angles(g).A)}-${deg(angles(g).B)}=${deg(angles(g).C)}$`;
const answerFor = (A: number, B: number, C: number, k: string) =>
  tex`$${ang("A")}=${deg(A)}$, $${ang("B")}=${deg(B)}$, $${ang("C")}=${deg(C)}$이고 $${tri("ABC")}$는 ${k}이다.`;

function judge(g: Given) {
  const { A, B, C } = angles(g);
  const named = [
    ["A", A],
    ["B", B],
    ["C", C],
  ] as const;
  const [name, top] = [...named].sort((p, q) => q[1] - p[1])[0];
  if (top > 90)
    return tex`가장 큰 각은 $${ang(name)}=${deg(top)}$로 $${deg(90)}$보다 크므로 $${tri("ABC")}$는 둔각삼각형이다. 접점이 만드는 삼각형의 세 각은 모두 예각이지만, 그것만으로 $${tri("ABC")}$가 예각삼각형이 되는 것은 아니다.`;
  if (top === 90)
    return tex`가장 큰 각은 $${ang(name)}=${deg(90)}$이므로 $${tri("ABC")}$는 직각삼각형이다. 나머지 두 각은 $${deg(90)}$보다 작으므로 둔각은 없다.`;
  return tex`가장 큰 각인 $${ang(name)}=${deg(top)}$도 $${deg(90)}$보다 작으므로 세 내각이 모두 예각이고, $${tri("ABC")}$는 예각삼각형이다.`;
}

function makeCase(g: Given): ReasoningCase {
  const { A, B, C } = angles(g);
  const answer = answerFor(A, B, C, kind(g));
  return {
    parameters: { x: g.x, y: g.y },
    branch: kind(g),
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`내심 ${pt("I")}에서 세 변까지의 거리는 내접원의 반지름으로 같고, 접점에서 그은 반지름은 변과 수직이다. 따라서 빗변 $${seg("IB")}$를 공통으로 하는 두 직각삼각형 $${tri("IBD")}$, $${tri("IBF")}$는 $\mathrm{RHS}$ 합동이고, 같은 방법으로 ${tangentFact}이다.`,
      tex`$${tri("BDF")}$는 $${seg("BD")}=${seg("BF")}$인 이등변삼각형이므로 $${ang("BDF")}=${deg(90)}-\frac{1}{2}${ang("B")}$이고, 같은 방법으로 $${tri("CDE")}$에서 $${ang("CDE")}=${deg(90)}-\frac{1}{2}${ang("C")}$이다. 따라서 $${ang("EDF")}=${deg(180)}-${ang("BDF")}-${ang("CDE")}=\frac{1}{2}(${ang("B")}+${ang("C")})$, 곧 ${xFact()}이다.`,
      tex`이 식에서 ${aFact(g)}이다. 같은 방법으로 꼭짓점 ${pt("E")}에서 $${ang("DEF")}=${deg(90)}-\frac{1}{2}${ang("B")}$이므로 ${bFact(g)}이다.`,
      tex`삼각형의 세 내각의 합에서 ${cFact(g)}이다. ${judge(g)}`,
      tex`${answer}`,
    ],
    methods: [
      mark(
        tex`내심에서 세 변까지의 거리가 같음을 이용해 ${tangentFact}을 보였다.`,
        "같은 접선의 길이를 한 꼭짓점에서만 밝혔다.",
        tex`세 사각형 $\mathrm{AFIE}$, $\mathrm{BDIF}$, $\mathrm{CEID}$의 각을 이용해 같은 관계를 보여도 인정한다.`,
        "접점을 각 변의 중점으로 보았다.",
      ),
      mark(
        tex`이등변삼각형의 밑각으로 ${xFact()}을 이끌어 ${aFact(g)}을 구했다.`,
        tex`$${ang("A")}$는 구했으나 $${ang("B")}$를 같은 방법으로 구하지 못했다.`,
        tex`$${ang("EIF")}=${deg(180)}-${ang("A")}$와 이등변삼각형 $${tri("IEF")}$를 이용해도 인정한다.`,
        tex`$${ang("EDF")}$를 $\frac{1}{2}${ang("A")}$로 보았다.`,
      ),
      mark(
        tex`${bFact(g)}, ${cFact(g)}을 구하고 가장 큰 각으로 삼각형의 종류를 정했다.`,
        "세 각은 구했으나 삼각형의 종류를 잘못 정했다.",
        tex`$${ang("DFE")}$에서 $${ang("C")}$를 직접 구해도 인정한다.`,
        "접점이 만드는 삼각형의 종류를 그대로 답으로 썼다.",
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [x, y] = printedIntegers(content);
  const found: [number, number][] = [];
  // Search every triangle with integer angles and measure its touch points.
  for (let A = 1; A < 179; A++)
    for (let B = 1; A + B < 180; B++) {
      const P = place(A, B);
      if (near(angleAt(P.D, P.E, P.F), x) && near(angleAt(P.E, P.D, P.F), y))
        found.push([A, B]);
    }
  const g = { x, y };
  if (
    found.length !== 1 ||
    content !== prompt(g) ||
    !sameFigure(spec, diagram(g))
  )
    throw Error("내접원과 세 접점의 기록을 확인해야 합니다.");
  return { g, triangle: place(...found[0]) };
}

export const contactTriangle: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-contact-triangle",
  grade: "중2",
  section: "삼각형의 내심",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m1-06-02-c1", "m2-05-01-c7"],
  geometryPoints: "ABCDEFI",
  title: "세 접점이 만드는 삼각형으로 되짚는 삼각형의 종류",
  insight:
    "같은 접선의 길이가 꼭짓점마다 이등변삼각형을 만든다는 것을 보면 접점이 만드는 삼각형의 각이 원래 삼각형의 한 각의 절반과 이어진다. 세 각을 모두 구한 뒤 가장 큰 각으로 종류를 정해야 한다.",
  cases: (
    [
      [65, 60],
      [60, 75],
      [40, 70],
      [62, 63],
      [45, 70],
      [72, 70],
      [58, 68],
      [70, 65],
      [60, 42],
      [70, 55],
      [75, 45],
      [70, 75],
    ] as const
  ).map(([x, y]) => makeCase({ x, y })),
  solve(content, spec) {
    const P = read(content, spec).triangle;
    const [a, b, c] = [
      integer(angleAt(P.A, P.B, P.C), "각 A"),
      integer(angleAt(P.B, P.A, P.C), "각 B"),
      integer(angleAt(P.C, P.A, P.B), "각 C"),
    ];
    const top = Math.max(a, b, c);
    return answerFor(
      a,
      b,
      c,
      top > 90 ? "둔각삼각형" : top === 90 ? "직각삼각형" : "예각삼각형",
    );
  },
  methodEvidence(content, spec) {
    const { g } = read(content, spec);
    return [[tangentFact], [xFact(), aFact(g)], [bFact(g), cFact(g)]];
  },
};
