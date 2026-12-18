import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  area,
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
 * 중2 직각삼각형의 합동 · 심화상.
 * A point on two angle bisectors outside the triangle. RHA moves the
 * tangent-like lengths along each side and RHS (the converse of the bisector
 * property) closes the third pair. The area is then the sum of two triangles
 * on AB and AC minus the one on BC, all with the same height.
 */
type Given = { a: number; b: number; c: number; viaA: boolean };

const semi = ({ a, b, c }: Given) => (a + b + c) / 2;
function heron(g: Given) {
  const s = semi(g);
  return Math.sqrt(s * (s - g.a) * (s - g.b) * (s - g.c));
}
const radius = (g: Given) => heron(g) / (semi(g) - g.a);

function prompt(g: Given) {
  const point = g.viaA
    ? tex`$${tri("ABC")}$에서 $\angle \mathrm{A}$의 이등분선과 꼭짓점 ${pt("B")}에서의 외각의 이등분선이 만나는 점을 ${pt("P")}`
    : tex`$${tri("ABC")}$의 두 꼭짓점 ${pt("B")}, ${pt("C")}에서의 외각의 이등분선이 만나는 점을 ${pt("P")}`;
  return tex`그림과 같이 ${point}라 하고, 점 ${pt("P")}에서 세 직선 $${line("AB")}$, $${line("BC")}$, $${line("AC")}$에 내린 수선의 발을 각각 ${pt("D")}, ${pt("E")}, ${pt("F")}라 하자. $${seg("AB")}=${g.c}$, $${seg("AD")}=${semi(g)}$, $${seg("PD")}=${radius(g)}$이고 $${tri("ABC")}$의 넓이가 $${heron(g)}$일 때, $${seg("AC")}$와 $${seg("BC")}$의 길이를 구하시오. 직각삼각형의 합동을 이용하여 그 이유를 설명하시오.`;
}

const unit = (p: XY, q: XY): XY => {
  const d = dist(p, q);
  return [(q[0] - p[0]) / d, (q[1] - p[1]) / d];
};
const along = (p: XY, ...ds: XY[]): XY => [
  p[0] + ds.reduce((s, d) => s + d[0], 0),
  p[1] + ds.reduce((s, d) => s + d[1], 0),
];

function place(g: Given) {
  const B: XY = [0, 0];
  const C: XY = [g.a, 0];
  const A: XY = [
    (g.c * g.c + g.a * g.a - g.b * g.b) / (2 * g.a),
    (2 * heron(g)) / g.a,
  ];
  // The exterior bisector at B runs along BC and along AB beyond B.
  const outB = along(B, unit(B, C), unit(A, B));
  const second = g.viaA
    ? [A, along(A, unit(A, B), unit(A, C))]
    : [C, along(C, unit(C, B), unit(A, C))];
  const P = meet(B, outB, second[0], second[1]);
  return { A, B, C, P, D: foot(P, A, B), E: foot(P, B, C), F: foot(P, A, C) };
}

function diagram(g: Given) {
  return figure({
    points: place(g),
    labelled: "ABCDEFP",
    segments: [
      ["A", "B"],
      ["B", "D"],
      ["A", "C"],
      ["C", "F"],
      ["B", "E"],
      ["E", "C"],
      ["P", "D"],
      ["P", "E"],
      ["P", "F"],
      ["B", "P", { dash: true }],
      [g.viaA ? "A" : "C", "P", { dash: true }],
    ],
    rights: [
      ["D", "P", "B"],
      ["E", "P", "C"],
      ["F", "P", "C"],
    ],
    base: ["B", "C"],
    up: "A",
  });
}

function equalities(g: Given) {
  return g.viaA
    ? tex`$${seg("AD")}=${seg("AF")}$, $${seg("BD")}=${seg("BE")}$, $${seg("CE")}=${seg("CF")}$`
    : tex`$${seg("BD")}=${seg("BE")}$, $${seg("CE")}=${seg("CF")}$, $${seg("AD")}=${seg("AF")}$`;
}
function equation(g: Given) {
  return tex`$${heron(g)}=${radius(g)}(t-${semi(g) - g.c})$`;
}
const solvedFact = (g: Given) =>
  tex`$t=${heron(g) / radius(g) + semi(g) - g.c}$`;
const bcFact = (g: Given) =>
  tex`$${seg("BC")}=${semi(g) - g.c}+${semi(g) - g.b}=${g.a}$`;
const answerFor = (b: number, a: number) =>
  tex`$${seg("AC")}=${b}$이고 $${seg("BC")}=${a}$이다.`;

function makeCase(g: Given): ReasoningCase {
  const s = semi(g);
  const r = radius(g);
  const K = heron(g);
  const answer = answerFor(g.b, g.a);
  const congruences = g.viaA
    ? tex`점 ${pt("P")}는 $\angle \mathrm{A}$의 이등분선 위에 있으므로 빗변 $${seg("AP")}$를 공통으로 하는 두 직각삼각형 $${tri("APD")}$, $${tri("APF")}$는 $\mathrm{RHA}$ 합동이다. 같은 방법으로 점 ${pt("B")}에서의 외각의 이등분선 위의 점 ${pt("P")}에 대하여 $${tri("BPD")}\equiv${tri("BPE")}$이다. 따라서 $${seg("PD")}=${seg("PE")}=${seg("PF")}$이고, 두 직각삼각형 $${tri("CPE")}$, $${tri("CPF")}$는 빗변 $${seg("CP")}$가 공통이고 $${seg("PE")}=${seg("PF")}$이므로 $\mathrm{RHS}$ 합동이다.`
    : tex`점 ${pt("P")}는 꼭짓점 ${pt("B")}에서의 외각의 이등분선 위에 있으므로 빗변 $${seg("BP")}$를 공통으로 하는 두 직각삼각형 $${tri("BPD")}$, $${tri("BPE")}$는 $\mathrm{RHA}$ 합동이다. 같은 방법으로 $${tri("CPE")}\equiv${tri("CPF")}$이다. 따라서 $${seg("PD")}=${seg("PE")}=${seg("PF")}$이고, 두 직각삼각형 $${tri("APD")}$, $${tri("APF")}$는 빗변 $${seg("AP")}$가 공통이고 $${seg("PD")}=${seg("PF")}$이므로 $\mathrm{RHS}$ 합동이다.`;
  return {
    parameters: { a: g.a, b: g.b, c: g.c, viaA: g.viaA ? 1 : 0 },
    branch: g.viaA ? "내각과 외각의 이등분선" : "두 외각의 이등분선",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      congruences,
      tex`대응변에서 ${equalities(g)}이다. 따라서 $${seg("AF")}=${seg("AD")}=${s}$이고, $${seg("BE")}=${seg("BD")}=${seg("AD")}-${seg("AB")}=${s - g.c}$이다.`,
      tex`$${seg("AC")}=t$라 하면 $${seg("CE")}=${seg("CF")}=${seg("AF")}-${seg("AC")}=${s}-t$이므로 $${seg("BC")}=${seg("BE")}+${seg("EC")}=${2 * s - g.c}-t$이다.`,
      tex`세 삼각형 $${tri("PAB")}$, $${tri("PAC")}$, $${tri("PBC")}$의 높이는 모두 $${seg("PD")}=${seg("PF")}=${seg("PE")}=${r}$이다. 점 ${pt("P")}가 변 $${seg("BC")}$에 대하여 꼭짓점 ${pt("A")}의 반대쪽에 있으므로 $${tri("ABC")}$의 넓이는 $${tri("PAB")}$와 $${tri("PAC")}$의 넓이의 합에서 $${tri("PBC")}$의 넓이를 뺀 것이다. 곧 $\frac{1}{2}\times${r}\times\{${g.c}+t-(${2 * s - g.c}-t)\}$가 넓이이고, 이를 정리하면 ${equation(g)}이다.`,
      tex`이 방정식을 풀면 ${solvedFact(g)}이므로 $${seg("AC")}=${g.b}$이고, ${bcFact(g)}이다. ${answer} 넓이를 더하기만 하여 $${tri("PBC")}$를 빼지 않으면 넓이가 $${K}$보다 커지므로 조건에 맞지 않는다.`,
    ],
    methods: [
      mark(
        tex`$\mathrm{RHA}$ 합동과 $\mathrm{RHS}$ 합동으로 ${equalities(g)}을 보였다.`,
        "합동인 직각삼각형은 찾았으나 그중 하나의 합동 조건을 밝히지 못했다.",
        "각의 이등분선 위의 점과 그 역의 성질로 같은 길이를 설명하여도 인정한다.",
        tex`$${seg("PD")}=${seg("PF")}$를 근거 없이 두고 $${seg("AD")}=${seg("AF")}$를 썼다.`,
      ),
      mark(
        tex`넓이를 세 삼각형으로 나타내어 ${equation(g)}을 세웠다.`,
        tex`세 삼각형의 넓이는 구했으나 $${tri("PBC")}$의 넓이를 더했다.`,
        tex`사각형 $\mathrm{ABPC}$의 넓이를 두 가지로 나타내어 같은 식을 세워도 인정한다.`,
        tex`$${seg("PD")}$를 $${tri("ABC")}$의 높이로 보았다.`,
      ),
      mark(
        tex`${solvedFact(g)}에서 $${seg("AC")}$를 구하고 ${bcFact(g)}을 구했다.`,
        tex`$${seg("AC")}$만 구하고 $${seg("BC")}$를 구하지 못했다.`,
        tex`$${seg("BC")}$를 먼저 미지수로 놓고 풀어도 인정한다.`,
        tex`$${seg("CE")}$를 $${seg("AC")}-${seg("AF")}$로 써서 음수의 길이가 나왔다.`,
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [c, s, r, K] = printedIntegers(content);
  const viaA = content.includes("이등분선과 꼭짓점");
  const found: Given[] = [];
  for (let b = 1; b < 4 * s; b++) {
    const a = 2 * s - b - c;
    if (!(a > 0 && a < b + c && b < a + c && c < a + b)) continue;
    const g = { a, b, c, viaA };
    const P = place(g);
    if (
      near(dist(P.A, P.D), s) &&
      near(dist(P.P, P.D), r) &&
      near(area(P.A, P.B, P.C), K)
    )
      found.push(g);
  }
  if (
    found.length !== 1 ||
    content !== prompt(found[0]) ||
    !sameFigure(spec, diagram(found[0]))
  )
    throw Error("두 이등분선과 세 수선의 발의 기록을 확인해야 합니다.");
  return found[0];
}

export const exteriorBisectors: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-exterior-bisectors",
  grade: "중2",
  section: "직각삼각형의 합동",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c5", "m2-05-01-c10"],
  geometryPoints: "ABCDEFP",
  title: "삼각형 밖의 이등분선 교점과 세 수선의 발",
  insight:
    "두 이등분선에서는 각의 크기로, 세 번째 꼭짓점에서는 같은 거리로 직각삼각형의 합동을 보여야 세 쌍의 같은 길이가 모두 나온다. 넓이는 세 삼각형의 합이 아니라 두 삼각형의 합에서 하나를 빼야 한다.",
  cases: (
    [
      // Both tangent lengths BD and CE stay at least a fifth of AD, so the
      // feet near B and C do not crowd the letters.
      [5, 6, 5],
      [13, 10, 13],
      [13, 20, 21],
      [14, 15, 13],
      [15, 13, 14],
      [17, 16, 17],
      [17, 26, 25],
      [13, 5, 12],
      [20, 21, 13],
      [25, 29, 36],
      [26, 30, 28],
      [28, 17, 25],
    ] as const
  ).map(([a, b, c], i) => makeCase({ a, b, c, viaA: i % 2 === 1 })),
  solve(content, spec) {
    const g = read(content, spec);
    const P = place(g);
    return answerFor(
      integer(dist(P.A, P.C), "변 AC"),
      integer(dist(P.B, P.C), "변 BC"),
    );
  },
  methodEvidence(content, spec) {
    const g = read(content, spec);
    return [[equalities(g)], [equation(g)], [solvedFact(g), bcFact(g)]];
  },
};
