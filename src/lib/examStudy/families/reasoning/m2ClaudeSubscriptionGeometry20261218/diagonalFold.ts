import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  ang,
  angleAt,
  deg,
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
 * 중2 평행사변형의 성질 · 심화상.
 * Folding a parallelogram along a diagonal copies one angle at B; the
 * parallel sides copy it again at D, so the crossing point E sits on an
 * isosceles triangle. Where E falls on line AD decides whether the given
 * angle at B is the leftover of ∠ABC or the overshoot past it.
 */
type Given = { gamma: number; p: number; inside: boolean };

const fold = ({ gamma, p, inside }: Given) =>
  inside ? (180 - gamma - p) / 2 : (180 - gamma + p) / 2;
const crossing = (g: Given) => (g.inside ? 2 * fold(g) : 180 - 2 * fold(g));

function prompt(g: Given) {
  const where = g.inside
    ? tex`점 ${pt("E")}는 변 $${seg("AD")}$ 위에 있다.`
    : tex`점 ${pt("A")}는 두 점 ${pt("E")}, ${pt("D")} 사이에 있다.`;
  return tex`그림과 같이 평행사변형 $\mathrm{ABCD}$를 대각선 $${seg("BD")}$를 접는 선으로 하여 접었더니 점 ${pt("C")}가 점 ${pt("F")}로 옮겨졌고, 직선 $${line("BF")}$와 직선 $${line("AD")}$가 만나는 점을 ${pt("E")}라 하자. ${where} $${ang("BCD")}=${deg(g.gamma)}$, $${ang("ABE")}=${deg(g.p)}$일 때, $${ang("DBC")}$와 $${ang("AEB")}$의 크기를 구하시오. 평행사변형의 성질을 이용하여 그 이유를 설명하시오.`;
}

function place(gamma: number, x: number) {
  const rad = Math.PI / 180;
  const B: XY = [0, 0];
  const C: XY = [1, 0];
  // Triangle BCD from its angles: D is where the ray from B at x meets the
  // ray from C at the angle gamma.
  const D = meet(B, [Math.cos(x * rad), Math.sin(x * rad)], C, [
    1 - Math.cos(gamma * rad),
    Math.sin(gamma * rad),
  ]);
  const A: XY = [D[0] - 1, D[1]];
  const m = foot(C, B, D);
  const F: XY = [2 * m[0] - C[0], 2 * m[1] - C[1]];
  const E = meet(B, F, A, D);
  return { A, B, C, D, E, F };
}

/** Join the named points that lie on one line in their order along it. */
function chain(P: Record<string, XY>, names: string[]) {
  const [o, q] = [P[names[0]], P[names[1]]];
  const along = (n: string) =>
    (P[n][0] - o[0]) * (q[0] - o[0]) + (P[n][1] - o[1]) * (q[1] - o[1]);
  const sorted = [...names].sort((u, v) => along(u) - along(v));
  return sorted.slice(1).map((n, i) => [sorted[i], n] as const);
}

/** Whether the piece uv lies inside the segment between the two ends. */
function between(
  P: Record<string, XY>,
  u: string,
  v: string,
  [s, t]: [string, string],
) {
  const inside = (n: string) =>
    near(dist(P[s], P[n]) + dist(P[n], P[t]), dist(P[s], P[t]));
  return inside(u) && inside(v);
}

function diagram(g: Given) {
  const P = place(g.gamma, fold(g));
  const segments: [string, string, { dash?: true }?][] = [
    ["A", "B"],
    ["B", "D"],
    ["D", "F"],
    ["B", "C", { dash: true }],
    ["C", "D", { dash: true }],
  ];
  // A piece that runs past the side AD or past the folded side BF is an
  // extension and is drawn dashed.
  const isExtension = (u: string, v: string, ends: [string, string]) =>
    !(ends.includes(u) && ends.includes(v)) && !between(P, u, v, ends);
  for (const [u, v] of chain(P, ["A", "D", "E"]))
    segments.push(
      isExtension(u, v, ["A", "D"]) ? [u, v, { dash: true }] : [u, v],
    );
  for (const [u, v] of chain(P, ["B", "F", "E"]))
    segments.push(
      isExtension(u, v, ["B", "F"]) ? [u, v, { dash: true }] : [u, v],
    );
  // The ray from B toward F passes through E first when E is nearer.
  const toward = dist(P.B, P.E) < dist(P.B, P.F) ? "E" : "F";
  return figure({
    points: P,
    labelled: "ABCDEF",
    segments,
    arcs: [
      ["B", toward, "D", 1],
      ["B", "D", "C", 1],
    ],
  });
}

const foldFact = tex`$${ang("EBD")}=${ang("DBC")}$`;
const parallelFact = tex`$${ang("EDB")}=${ang("DBC")}$`;
function relation(g: Given) {
  return g.inside
    ? tex`$${deg(g.p)}+2x=${deg(180 - g.gamma)}$`
    : tex`$x=${deg(g.p)}+(${deg(180 - g.gamma)}-x)$`;
}
function eFact(g: Given) {
  return g.inside
    ? tex`$${ang("AEB")}=2\times${deg(fold(g))}=${deg(crossing(g))}$`
    : tex`$${ang("AEB")}=${deg(180)}-2\times${deg(fold(g))}=${deg(crossing(g))}$`;
}
const answerFor = (x: number, e: number) =>
  tex`$${ang("DBC")}=${deg(x)}$이고 $${ang("AEB")}=${deg(e)}$이다.`;

function makeCase(g: Given): ReasoningCase {
  const x = fold(g);
  const other = g.inside
    ? (180 - g.gamma + g.p) / 2
    : (180 - g.gamma - g.p) / 2;
  const answer = answerFor(x, crossing(g));
  return {
    parameters: { gamma: g.gamma, p: g.p, inside: g.inside ? 1 : 0 },
    branch: g.inside ? "교점이 변 위" : "교점이 변의 연장선 위",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`접은 두 삼각형 $${tri("FBD")}$와 $${tri("CBD")}$는 합동이므로 $${ang("FBD")}=${ang("CBD")}$이고, 반직선 $\overrightarrow{\mathrm{BF}}$ 위에 점 ${pt("E")}가 있으므로 ${foldFact}이다.`,
      tex`평행사변형에서 $${seg("AD")}\parallel${seg("BC")}$이므로 엇각에서 ${parallelFact}이다. 따라서 $${tri("EBD")}$는 두 각 $${ang("EBD")}$, $${ang("EDB")}$의 크기가 같은 이등변삼각형이다. 또 평행사변형의 이웃하는 두 각의 합은 $${deg(180)}$이므로 $${ang("ABC")}=${deg(180)}-${deg(g.gamma)}=${deg(180 - g.gamma)}$이다.`,
      g.inside
        ? tex`$${ang("DBC")}=x$라 하면, 점 ${pt("E")}가 변 $${seg("AD")}$ 위에 있으므로 반직선 $\overrightarrow{\mathrm{BE}}$는 $${ang("ABD")}$의 안쪽에 있고, $${ang("ABC")}$는 세 각 $${ang("ABE")}$, $${ang("EBD")}$, $${ang("DBC")}$의 합이다. 따라서 ${relation(g)}이고 $x=${deg(x)}$이다. 점 ${pt("A")}가 두 점 ${pt("E")}, ${pt("D")} 사이에 있을 때의 식을 쓰면 $x=${deg(other)}$가 되는데, 그때는 반직선 $\overrightarrow{\mathrm{BE}}$가 $${ang("ABD")}$의 바깥에 있어야 하므로 주어진 위치와 맞지 않는다.`
        : tex`$${ang("DBC")}=x$라 하면, 점 ${pt("A")}가 두 점 ${pt("E")}, ${pt("D")} 사이에 있으므로 반직선 $\overrightarrow{\mathrm{BE}}$는 $${ang("ABD")}$의 바깥에 있고, $${ang("EBD")}$는 $${ang("EBA")}$와 $${ang("ABD")}$의 합이다. $${ang("ABD")}=${deg(180 - g.gamma)}-x$이므로 ${relation(g)}이고 $x=${deg(x)}$이다. 점 ${pt("E")}가 변 위에 있을 때의 식을 쓰면 $x=${deg(other)}$가 되는데, 그때는 반직선 $\overrightarrow{\mathrm{BE}}$가 $${ang("ABD")}$의 안쪽에 있어야 하므로 주어진 위치와 맞지 않는다.`,
      g.inside
        ? tex`$${ang("AEB")}$는 $${tri("EBD")}$의 꼭짓점 ${pt("E")}에서의 외각이므로 ${eFact(g)}이다.`
        : tex`점 ${pt("A")}가 두 점 ${pt("E")}, ${pt("D")} 사이에 있으므로 $${ang("AEB")}$는 $${tri("EBD")}$의 내각 $${ang("BED")}$와 같고, ${eFact(g)}이다.`,
      tex`${answer}`,
    ],
    methods: [
      mark(
        tex`접은 두 삼각형의 합동과 평행선의 엇각으로 ${foldFact}, ${parallelFact}을 보였다.`,
        "두 각 가운데 하나만 같은 각으로 옮겼다.",
        tex`$${tri("EBD")}$가 이등변삼각형임을 먼저 보이고 같은 각을 얻어도 인정한다.`,
        tex`$${ang("EBD")}$를 $${ang("ABE")}$와 같다고 보았다.`,
      ),
      mark(
        tex`이웃하는 두 각의 합과 점 ${pt("E")}의 위치로 ${relation(g)}을 세웠다.`,
        "식은 세웠으나 반직선의 위치와 맞지 않는 쪽을 골랐다.",
        tex`$${ang("ADC")}=${ang("ABC")}$를 이용해 같은 식을 세워도 인정한다.`,
        tex`$${ang("ABC")}$를 $${ang("BCD")}$와 같다고 보았다.`,
      ),
      mark(
        tex`$${tri("EBD")}$의 각으로 ${eFact(g)}을 구했다.`,
        tex`$${ang("DBC")}$는 구했으나 $${ang("AEB")}$를 외각과 내각 가운데 잘못 골랐다.`,
        tex`$${tri("ABE")}$의 세 내각의 합으로 구해도 인정한다.`,
        tex`$${ang("AEB")}$를 늘 $2x$로 보았다.`,
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [gamma, p] = printedIntegers(content);
  const inside = content.includes("변 $\\overline{\\mathrm{AD}}$ 위에 있다.");
  const found: number[] = [];
  // Search ∠DBC, fold the drawing and measure where the fold line lands.
  for (let x = 1; x < 180 - gamma; x++) {
    const P = place(gamma, x);
    if (!near(angleAt(P.B, P.A, P.E), p)) continue;
    const between = dist(P.A, P.E) + dist(P.E, P.D);
    const onSide = near(between, dist(P.A, P.D));
    const aBetween = near(dist(P.E, P.A) + dist(P.A, P.D), dist(P.E, P.D));
    if ((inside && onSide) || (!inside && aBetween)) found.push(x);
  }
  const g = { gamma, p, inside };
  if (
    found.length !== 1 ||
    content !== prompt(g) ||
    !sameFigure(spec, diagram(g))
  )
    throw Error("접은 평행사변형의 기록을 확인해야 합니다.");
  return { g, P: place(gamma, found[0]) };
}

export const diagonalFold: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-diagonal-fold",
  grade: "중2",
  section: "평행사변형의 성질",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m2-05-01-c11", "m2-05-01-c9"],
  geometryPoints: "ABCDEF",
  title: "대각선을 따라 접은 평행사변형과 겹친 점",
  insight:
    "접어서 생긴 같은 각과 평행선의 엇각이 한 삼각형에 모여 이등변삼각형이 된다는 것을 보아야 한다. 접은 선이 대변과 만나는 점이 변 위인지 연장선 위인지에 따라 주어진 각이 남는 각인지 넘친 각인지가 갈리고, 구하는 각도 외각과 내각으로 달라진다.",
  cases: (
    [
      [70, 30, true],
      [70, 20, false],
      [60, 20, true],
      [80, 10, false],
      [100, 20, true],
      [84, 24, false],
      [110, 30, true],
      [76, 24, false],
      [64, 26, true],
      [60, 20, false],
      [96, 12, true],
      [66, 20, false],
    ] as const
  ).map(([gamma, p, inside]) => makeCase({ gamma, p, inside })),
  solve(content, spec) {
    const { P } = read(content, spec);
    return answerFor(
      integer(angleAt(P.B, P.D, P.C), "각 DBC"),
      integer(angleAt(P.E, P.A, P.B), "각 AEB"),
    );
  },
  methodEvidence(content, spec) {
    const { g } = read(content, spec);
    return [[foldFact, parallelFact], [relation(g)], [eFact(g)]];
  },
};
