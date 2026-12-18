import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  ang,
  dist,
  figure,
  line,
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
 * 중2 직각삼각형의 합동 · 심화상.
 * RHS moves a leg-length onto the perpendicular at a point of the
 * hypotenuse. The unknown leg then comes from writing one area in two ways,
 * which is a linear equation with a positive solution only because the
 * hypotenuse of the small right triangle is its longest side.
 */
type Given = { b: number; a: number; c: number };

function givens({ b, a, c }: Given) {
  const x = (a * b) / (b + c);
  return { d: c - b, x, y: a - x };
}

function prompt(g: Given) {
  const { d, x, y } = givens(g);
  return tex`그림과 같이 $${ang("C")}=90^{\circ}$인 직각삼각형 $${tri("ABC")}$의 빗변 $${seg("AB")}$ 위에 $${seg("AD")}=${seg("AC")}$가 되도록 점 ${pt("D")}를 잡고, 점 ${pt("D")}를 지나 $${seg("AB")}$에 수직인 직선이 변 $${seg("BC")}$와 만나는 점을 ${pt("E")}라 하자. $${seg("BD")}=${d}$, $${seg("CE")}=${x}$, $${seg("BE")}=${y}$일 때, $${seg("AC")}$의 길이와 $${tri("ABC")}$의 넓이를 구하시오. 직각삼각형의 합동을 이용하여 그 이유를 설명하시오.`;
}

function place({ b, a, c }: Given) {
  const C: XY = [0, 0];
  const B: XY = [a, 0];
  const A: XY = [0, b];
  const D: XY = [(a * b) / c, b - (b * b) / c];
  const E: XY = [givens({ b, a, c }).x, 0];
  return { A, B, C, D, E };
}

function diagram(g: Given) {
  return figure({
    points: place(g),
    labelled: "ABCDE",
    segments: [
      ["A", "C"],
      ["A", "D"],
      ["D", "B"],
      ["C", "E"],
      ["E", "B"],
      ["D", "E"],
      ["A", "E", { dash: true }],
    ],
    rights: [
      ["C", "A", "E"],
      ["D", "E", "B"],
    ],
    base: ["C", "B"],
    up: "A",
  });
}

const deFact = (x: number) => tex`$${seg("DE")}=${seg("CE")}=${x}$`;
function equation(g: Given) {
  const { d, x, y } = givens(g);
  return tex`$${x}(2t+${d})=${x + y}t$`;
}
const solved = (g: Given) => {
  const { d, x, y } = givens(g);
  return tex`$${y - x}t=${d * x}$`;
};
const areaFact = ({ b, a }: Given) => tex`$${b}\times${a}\div2=${(a * b) / 2}$`;
const answerFor = (b: number, s: number) =>
  tex`$${seg("AC")}=${b}$이고 $${tri("ABC")}$의 넓이는 $${s}$이다.`;

function makeCase(g: Given): ReasoningCase {
  const { d, x, y } = givens(g);
  const answer = answerFor(g.b, (g.a * g.b) / 2);
  return {
    parameters: { b: g.b, a: g.a, c: g.c },
    branch: g.b < g.a ? "짧은 직각변에서 출발" : "긴 직각변에서 출발",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`두 삼각형 $${tri("ACE")}$와 $${tri("ADE")}$에서 $${ang("ACE")}=${ang("ADE")}=90^{\circ}$이고 빗변 $${seg("AE")}$는 공통이며 $${seg("AC")}=${seg("AD")}$이다. 따라서 $\mathrm{RHS}$ 합동에 의해 $${tri("ACE")}\equiv${tri("ADE")}$이고, ${deFact(x)}이다.`,
      tex`$${tri("BDE")}$는 $${ang("BDE")}=90^{\circ}$인 직각삼각형이므로 빗변 $${seg("BE")}$가 가장 긴 변이다. 실제로 $${seg("BE")}=${y}$는 $${seg("DE")}=${x}$보다 길다.`,
      tex`$${seg("AC")}=t$라 하면 $${seg("AB")}=${seg("AD")}+${seg("DB")}=t+${d}$이다. 직선 $${line("AE")}$로 나눈 두 삼각형 $${tri("AEC")}$, $${tri("AEB")}$에서 꼭짓점 ${pt("E")}로부터 밑변 $${seg("AC")}$, $${seg("AB")}$까지의 거리는 각각 $${seg("CE")}$, $${seg("DE")}$로 모두 $${x}$이다. 따라서 $${tri("ABC")}$의 넓이의 두 배는 $${x}t+${x}(t+${d})$이고, 이것을 두 직각변의 곱 $t\times${x + y}$과 같다고 놓으면 ${equation(g)}이다.`,
      tex`정리하면 ${solved(g)}이고 $t=${g.b}$이다. 이 일차방정식에서 $t$의 계수 $${y - x}$는 $${seg("BE")}-${seg("DE")}$이므로 앞에서 본 것처럼 양수이고, 따라서 $t$의 값은 하나로 정해진다.`,
      tex`$${tri("ABC")}$의 넓이는 ${areaFact(g)}이다. ${answer} 이때 $${seg("AB")}=${g.c}$이므로 $${seg("AD")}=${g.b}$, $${seg("BD")}=${d}$와도 맞는다.`,
    ],
    methods: [
      mark(
        tex`$\mathrm{RHS}$ 합동으로 $${tri("ACE")}\equiv${tri("ADE")}$를 보이고 ${deFact(x)}을 얻었다.`,
        "합동인 두 삼각형은 찾았으나 합동 조건의 근거를 빠뜨렸다.",
        tex`점 ${pt("E")}가 $${ang("A")}$의 이등분선 위에 있음을 먼저 보인 뒤 같은 길이를 얻어도 인정한다.`,
        tex`$${seg("DE")}$를 $${seg("BD")}$와 같은 길이로 보았다.`,
      ),
      mark(
        tex`넓이를 두 가지로 나타내어 ${equation(g)}을 세웠다.`,
        "넓이를 두 삼각형으로 나누었으나 한 삼각형의 높이를 잘못 골랐다.",
        tex`$${tri("BDE")}$와 사각형 $${"\\mathrm{ACED}"}$의 넓이로 나누어 같은 방정식을 세워도 인정한다.`,
        tex`$${seg("AB")}$를 $${seg("AC")}$와 같은 길이로 놓았다.`,
      ),
      mark(
        tex`${solved(g)}에서 $t=${g.b}$를 구하고 넓이를 ${areaFact(g)}로 계산했다.`,
        tex`$${seg("AC")}$는 구했으나 넓이를 구할 때 밑변이나 높이를 잘못 썼다.`,
        tex`$${seg("AB")}$와 높이 $${seg("CE")}$를 이용한 넓이 합으로 검산해도 인정한다.`,
        "계수의 부호를 잘못 처리하여 음수의 길이를 답으로 썼다.",
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [, d, x, y] = printedIntegers(content);
  // Search the right triangle independently from coordinates: the leg AC is
  // the only free length once BD, CE and BE are printed.
  const found: Given[] = [];
  for (let b = 1; b <= 2000; b++) {
    const a = x + y;
    const c = Math.hypot(a, b);
    if (!near(c, Math.round(c))) continue;
    const g = { b, a, c: Math.round(c) };
    const { A, B, D, E } = place(g);
    if (
      near(dist(B, D), d) &&
      near(dist(A, D), b) &&
      near(dist(D, E), x) &&
      near((D[0] - E[0]) * (B[0] - A[0]) + (D[1] - E[1]) * (B[1] - A[1]), 0)
    )
      found.push(g);
  }
  if (
    found.length !== 1 ||
    content !== prompt(found[0]) ||
    !sameFigure(spec, diagram(found[0]))
  )
    throw Error("직각삼각형과 수선의 기록을 확인해야 합니다.");
  return found[0];
}

export const hypotenuseFoot: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-hypotenuse-foot",
  grade: "중2",
  section: "직각삼각형의 합동",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c5", "m2-05-01-c10"],
  geometryPoints: "ABCDE",
  title: "빗변 위의 점에서 세운 수선과 넓이로 찾는 직각변",
  insight:
    "합동으로 옮긴 길이가 두 삼각형의 공통 높이가 된다는 것을 찾아 넓이를 두 가지로 써야 한다. 그 일차방정식의 계수가 양수인 근거는 작은 직각삼각형에서 빗변이 가장 길다는 사실이다.",
  cases: (
    [
      [6, 8, 10],
      [12, 9, 15],
      [15, 36, 39],
      [24, 18, 30],
      [12, 16, 20],
      [60, 25, 65],
      [24, 32, 40],
      [36, 27, 45],
      [18, 24, 30],
      [60, 32, 68],
      [30, 40, 50],
      [48, 36, 60],
    ] as const
  ).map(([b, a, c]) => makeCase({ b, a, c })),
  solve(content, spec) {
    const g = read(content, spec);
    return answerFor(g.b, (g.a * g.b) / 2);
  },
  methodEvidence(content, spec) {
    const g = read(content, spec);
    return [[deFact(givens(g).x)], [equation(g)], [solved(g), areaFact(g)]];
  },
};
