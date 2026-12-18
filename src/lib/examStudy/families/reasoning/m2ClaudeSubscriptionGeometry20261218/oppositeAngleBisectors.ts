import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  ang,
  angleAt,
  area,
  deg,
  dist,
  figure,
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
 * 중2 평행사변형이 되는 조건 · 심화상.
 * A quadrilateral with both pairs of opposite angles equal is a
 * parallelogram. The bisectors of two opposite angles are then parallel, so
 * they cut out a second parallelogram. Whether the long side is BC or AB
 * decides whether the bisector meets BC inside the side or on its extension,
 * which changes both the angle at E and the length EC.
 */
type Given = { theta: number; c: number; a: number };

const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : x);
const angleAEC = ({ theta, c, a }: Given) =>
  a > c ? 90 + theta / 2 : 90 - theta / 2;
const fraction = (num: number, den: number) => {
  const d = gcd(num, den);
  return `\\frac{${num / d}}{${den / d}}`;
};

function prompt(g: Given) {
  return tex`그림과 같이 사각형 $\mathrm{ABCD}$에서 $${ang("A")}=${ang("C")}$, $${ang("B")}=${ang("D")}$이다. $${ang("A")}$의 이등분선이 직선 $${line("BC")}$와 만나는 점을 ${pt("E")}, $${ang("C")}$의 이등분선이 직선 $${line("AD")}$와 만나는 점을 ${pt("F")}라 하자. $${ang("B")}=${deg(g.theta)}$, $${seg("AB")}=${g.c}$, $${seg("BC")}=${g.a}$일 때, $${ang("AEC")}$의 크기를 구하고, 사각형 $\mathrm{AECF}$의 넓이는 사각형 $\mathrm{ABCD}$의 넓이의 몇 배인지 구하시오. 평행사변형이 되는 조건을 이용하여 그 이유를 설명하시오.`;
}

const unit = (p: XY, q: XY): XY => {
  const d = dist(p, q);
  return [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
};
function place({ theta, c, a }: Given) {
  const rad = Math.PI / 180;
  const B: XY = [0, 0];
  const C: XY = [a, 0];
  const A: XY = [c * Math.cos(theta * rad), c * Math.sin(theta * rad)];
  // Equal opposite angles force a parallelogram, so D = A + (C - B).
  const D: XY = [A[0] + a, A[1]];
  const bisA = unit(A, B);
  const bisA2 = unit(A, D);
  const E = meet(
    A,
    [A[0] + bisA[0] + bisA2[0], A[1] + bisA[1] + bisA2[1]],
    B,
    C,
  );
  const bisC = unit(C, B);
  const bisC2 = unit(C, D);
  const F = meet(
    C,
    [C[0] + bisC[0] + bisC2[0], C[1] + bisC[1] + bisC2[1]],
    A,
    D,
  );
  return { A, B, C, D, E, F };
}

function diagram(g: Given) {
  const P = place(g);
  const long = g.a > g.c;
  return figure({
    points: P,
    labelled: "ABCDEF",
    segments: [
      ["A", "B"],
      ["C", "D"],
      ...(long
        ? ([
            ["B", "E"],
            ["E", "C"],
            ["A", "F"],
            ["F", "D"],
          ] as const)
        : ([
            ["B", "C"],
            ["C", "E", { dash: true }],
            ["F", "A", { dash: true }],
            ["A", "D"],
          ] as const)),
      ["A", "E"],
      ["C", "F"],
    ],
    arcs: [
      ["A", "B", "E", 1],
      ["A", "E", long ? "F" : "D", 1],
      ["C", long ? "E" : "B", "F", 2],
      ["C", "F", "D", 2],
    ],
    base: ["B", "C"],
    up: "A",
  });
}

const parallelogramFact = tex`$${ang("A")}+${ang("B")}=${deg(180)}$`;
const isoFact = (g: Given) => tex`$${seg("BE")}=${seg("AB")}=${g.c}$`;
function ecFact(g: Given) {
  return g.a > g.c
    ? tex`$${seg("EC")}=${g.a}-${g.c}=${g.a - g.c}$`
    : tex`$${seg("CE")}=${g.c}-${g.a}=${g.c - g.a}$`;
}
function angleFact(g: Given) {
  const base = (180 - g.theta) / 2;
  return g.a > g.c
    ? tex`$${ang("AEC")}=${deg(180)}-${deg(base)}=${deg(angleAEC(g))}$`
    : tex`$${ang("AEC")}=${ang("AEB")}=${deg(base)}$`;
}
const answerFor = (angle: number, num: number, den: number) =>
  tex`$${ang("AEC")}=${deg(angle)}$이고 사각형 $\mathrm{AECF}$의 넓이는 사각형 $\mathrm{ABCD}$의 넓이의 $${fraction(num, den)}$배이다.`;

function makeCase(g: Given): ReasoningCase {
  const diff = Math.abs(g.a - g.c);
  const base = (180 - g.theta) / 2;
  const answer = answerFor(angleAEC(g), diff, g.a);
  const long = g.a > g.c;
  return {
    parameters: { theta: g.theta, c: g.c, a: g.a },
    branch: long ? "교점이 변 위" : "교점이 변의 연장선 위",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`사각형의 네 내각의 합은 $${deg(360)}$이고 $${ang("A")}=${ang("C")}$, $${ang("B")}=${ang("D")}$이므로 ${parallelogramFact}이다. 따라서 두 쌍의 대각의 크기가 각각 같은 사각형 $\mathrm{ABCD}$는 평행사변형이고, $${seg("AD")}\parallel${seg("BC")}$, $${seg("CD")}=${seg("AB")}=${g.c}$이다.`,
      tex`$${seg("AD")}\parallel${seg("BC")}$이므로 엇각에서 $${ang("AEB")}=${ang("DAE")}=${ang("BAE")}$이고, $${tri("ABE")}$는 이등변삼각형이 되어 ${isoFact(g)}이다. 또 $${ang("AEB")}=\frac{1}{2}${ang("A")}=\frac{1}{2}(${deg(180)}-${deg(g.theta)})=${deg(base)}$이다. 같은 방법으로 $${seg("DF")}=${seg("DC")}=${g.c}$이다.`,
      tex`$${ang("A")}=${ang("C")}$이므로 두 이등분선이 직선 $${line("BC")}$와 이루는 각 $${ang("AEB")}$와 $${ang("FCB")}$는 크기가 같은 동위각이 되어 $${seg("AE")}\parallel${seg("FC")}$이다. $${seg("AF")}\parallel${seg("EC")}$이기도 하므로 두 쌍의 대변이 각각 평행한 사각형 $\mathrm{AECF}$는 평행사변형이다.`,
      long
        ? tex`$${seg("BC")}=${g.a}$가 $${seg("BE")}=${g.c}$보다 길므로 점 ${pt("E")}는 변 $${seg("BC")}$ 위에 있고 ${ecFact(g)}이다. $${ang("AEC")}$는 $${ang("AEB")}$와 이웃한 각이므로 ${angleFact(g)}이다. 점 ${pt("E")}가 연장선 위에 있을 때처럼 $${ang("AEC")}=${ang("AEB")}$로 보면 $${deg(base)}$가 되지만, 그것은 이 위치와 맞지 않는다.`
        : tex`$${seg("BC")}=${g.a}$가 $${seg("BE")}=${g.c}$보다 짧으므로 점 ${pt("E")}는 변 $${seg("BC")}$의 연장선 위에 있고 ${ecFact(g)}이다. 점 ${pt("C")}가 두 점 ${pt("B")}, ${pt("E")} 사이에 있으므로 ${angleFact(g)}이다. 점 ${pt("E")}가 변 위에 있을 때처럼 이웃한 각으로 보면 $${deg(180 - base)}$가 되지만, 그것은 이 위치와 맞지 않는다.`,
      tex`두 평행사변형 $\mathrm{AECF}$와 $\mathrm{ABCD}$는 높이가 두 평행선 $${line("AD")}$, $${line("BC")}$ 사이의 거리로 같으므로 넓이의 비는 밑변 $${seg("EC")}$와 $${seg("BC")}$의 비 $${diff}:${g.a}$이다. ${answer}`,
    ],
    methods: [
      mark(
        tex`내각의 합에서 ${parallelogramFact}을 얻어 두 쌍의 대각이 같은 사각형이 평행사변형임을 밝혔다.`,
        "평행사변형이라고 썼으나 그 근거가 된 조건을 밝히지 않았다.",
        tex`$${ang("A")}+${ang("B")}=${deg(180)}$에서 동측내각으로 두 쌍의 평행을 직접 보여도 인정한다.`,
        "한 쌍의 대각만 같아도 평행사변형이 된다고 보았다.",
      ),
      mark(
        tex`엇각과 이등분선으로 ${isoFact(g)}을 얻고 사각형 $\mathrm{AECF}$가 평행사변형임을 보였다.`,
        tex`$${seg("BE")}$의 길이는 구했으나 $\mathrm{AECF}$가 평행사변형인 근거를 빠뜨렸다.`,
        tex`$${seg("AF")}=${seg("EC")}$, $${seg("AF")}\parallel${seg("EC")}$로 한 쌍의 대변을 이용해도 인정한다.`,
        tex`$${seg("BE")}$를 $${seg("BC")}$의 절반으로 보았다.`,
      ),
      mark(
        tex`점 ${pt("E")}의 위치에 맞게 ${ecFact(g)}, ${angleFact(g)}을 구하고 넓이의 비를 구했다.`,
        "각과 넓이의 비 가운데 하나만 바르게 구했다.",
        tex`$${tri("AEC")}$와 $${tri("ABC")}$의 넓이의 비로 구해도 인정한다.`,
        "점의 위치를 보지 않고 각을 늘 이웃한 각으로 계산했다.",
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [theta, c, a] = printedIntegers(content);
  const g = { theta, c, a };
  const P = place(g);
  if (
    !near(angleAt(P.D, P.A, P.C), theta) ||
    content !== prompt(g) ||
    !sameFigure(spec, diagram(g))
  )
    throw Error("사각형과 두 이등분선의 기록을 확인해야 합니다.");
  return { g, P };
}

export const oppositeAngleBisectors: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-opposite-angle-bisectors",
  grade: "중2",
  section: "평행사변형이 되는 조건",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-05-01-c11", "m2-05-01-c9"],
  geometryPoints: "ABCDEF",
  title: "두 쌍의 대각이 같은 사각형과 마주 보는 두 이등분선",
  insight:
    "두 쌍의 대각이 같다는 조건으로 먼저 평행사변형을 얻고, 같은 크기의 두 각을 나눈 이등분선이 평행하다는 것으로 두 번째 평행사변형을 얻어야 한다. 짧은 변과 긴 변의 순서가 이등분선이 변과 만나는 자리를 정하고, 그 자리가 각과 길이를 모두 바꾼다.",
  cases: (
    [
      [70, 5, 8],
      [70, 8, 5],
      [60, 4, 10],
      [60, 9, 6],
      [80, 6, 9],
      [80, 10, 6],
      [50, 3, 7],
      [110, 7, 4],
      [100, 5, 12],
      [50, 11, 8],
      [40, 7, 10],
      [120, 9, 5],
    ] as const
  ).map(([theta, c, a]) => makeCase({ theta, c, a })),
  solve(content, spec) {
    const { P } = read(content, spec);
    const a = integer(dist(P.B, P.C), "변 BC");
    const ratio = area(P.A, P.E, P.C, P.F) / area(P.A, P.B, P.C, P.D);
    return answerFor(
      integer(angleAt(P.E, P.A, P.C), "각 AEC"),
      integer(ratio * a, "넓이의 비"),
      a,
    );
  },
  methodEvidence(content, spec) {
    const { g } = read(content, spec);
    return [[parallelogramFact], [isoFact(g)], [ecFact(g), angleFact(g)]];
  },
};
