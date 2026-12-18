import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  ang,
  area,
  deg,
  dist,
  figure,
  foot,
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
 * 중2 삼각형의 내심 · 심화상.
 * A right triangle with its incircle. The touch points near the right angle
 * cut off a square, so the other tangent length is the only unknown. Writing
 * the area once as half the product of the legs and once as the radius times
 * the semiperimeter gives a linear equation for it.
 */
type Given = { a: number; b: number; c: number; leg: boolean };

const inradius = ({ a, b, c }: Given) => (a + b - c) / 2;
const tangentB = (g: Given) => g.a - inradius(g);
const tangentA = (g: Given) => g.b - inradius(g);

function prompt(g: Given) {
  const known = g.leg
    ? tex`$${seg("BC")}=${g.a}$`
    : tex`$${seg("BF")}=${tangentB(g)}$`;
  return tex`그림과 같이 $${ang("C")}=${deg(90)}$인 직각삼각형 $\mathrm{ABC}$의 내접원 ${pt("I")}가 세 변 $${seg("BC")}$, $${seg("CA")}$, $${seg("AB")}$와 접하는 점을 각각 ${pt("D")}, ${pt("E")}, ${pt("F")}라 하자. 내접원의 반지름의 길이가 $${inradius(g)}$이고 ${known}일 때, $${seg("AC")}$의 길이와 $${tri("ABC")}$의 넓이를 구하시오. 삼각형의 내심의 성질을 이용하여 그 이유를 설명하시오.`;
}

function place(a: number, b: number) {
  const C: XY = [0, 0];
  const B: XY = [a, 0];
  const A: XY = [0, b];
  const c = Math.hypot(a, b);
  const r = (a + b - c) / 2;
  const I: XY = [r, r];
  return { A, B, C, I, D: [r, 0] as XY, E: [0, r] as XY, F: foot(I, A, B) };
}

function diagram(g: Given) {
  const P = place(g.a, g.b);
  return figure({
    points: P,
    labelled: "ABCDEFI",
    segments: [
      ["C", "D"],
      ["D", "B"],
      ["C", "E"],
      ["E", "A"],
      ["A", "F"],
      ["F", "B"],
      ["I", "D", { dash: true }],
      ["I", "E", { dash: true }],
      ["I", "F", { dash: true }],
    ],
    rights: [
      ["C", "D", "E"],
      ["F", "I", "B"],
    ],
    circles: [["I", inradius(g)]],
    base: ["C", "B"],
    up: "A",
  });
}

const squareFact = (r: number) => tex`$${seg("CD")}=${seg("CE")}=${r}$`;
const tangentFact = tex`$${seg("BD")}=${seg("BF")}$, $${seg("AE")}=${seg("AF")}$`;
function equation(g: Given) {
  const [r, m] = [inradius(g), tangentB(g)];
  return tex`$${m + r}(t+${r})=${2 * r}(t+${m + r})$`;
}
function solved(g: Given) {
  const [r, m] = [inradius(g), tangentB(g)];
  return tex`$${m - r}t=${r * (m + r)}$`;
}
const areaFact = (g: Given) =>
  tex`$\frac{1}{2}\times${g.a}\times${g.b}=${(g.a * g.b) / 2}$`;
const answerFor = (b: number, s: number) =>
  tex`$${seg("AC")}=${b}$이고 $${tri("ABC")}$의 넓이는 $${s}$이다.`;

function makeCase(g: Given): ReasoningCase {
  const r = inradius(g);
  const m = tangentB(g);
  const n = tangentA(g);
  const answer = answerFor(g.b, (g.a * g.b) / 2);
  const first = g.leg
    ? tex`$${seg("BF")}=${seg("BD")}=${seg("BC")}-${seg("CD")}=${g.a}-${r}=${m}$이다.`
    : tex`$${seg("BD")}=${seg("BF")}=${m}$이므로 $${seg("BC")}=${m}+${r}=${g.a}$이다.`;
  return {
    parameters: { a: g.a, b: g.b, c: g.c, leg: g.leg ? 1 : 0 },
    branch: g.leg ? "직각변이 주어짐" : "접선의 길이가 주어짐",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`내심 ${pt("I")}에서 세 변까지의 거리는 반지름 $${r}$로 같고, 접점에서 그은 반지름은 변과 수직이다. 사각형 $\mathrm{CDIE}$는 네 각이 직각이고 $${seg("ID")}=${seg("IE")}$이므로 정사각형이며, ${squareFact(r)}이다.`,
      tex`빗변을 공통으로 하는 직각삼각형의 $\mathrm{RHS}$ 합동에서 꼭짓점에서 그은 두 접선의 길이는 같으므로 ${tangentFact}이다. 따라서 ${first}`,
      tex`$${seg("AF")}=t$라 하면 $${seg("AC")}=t+${r}$, $${seg("AB")}=t+${m}$이다. $${tri("ABC")}$의 넓이는 두 직각변으로 $\frac{1}{2}\times${g.a}\times(t+${r})$이고, 세 삼각형 $${tri("IBC")}$, $${tri("ICA")}$, $${tri("IAB")}$로 나누면 $\frac{1}{2}\times${r}\times(${g.a}+t+${r}+t+${m})$이다. 두 식을 같게 놓고 양변에 $2$를 곱하여 정리하면 ${equation(g)}이다.`,
      tex`전개하여 정리하면 ${solved(g)}이고 $t=${n}$이다. $t$의 계수 $${m - r}$는 $${seg("BF")}-${seg("CD")}$이므로 양수이고, $t$는 하나로 정해진다. 따라서 $${seg("AC")}=${n}+${r}=${g.b}$이다.`,
      tex`넓이는 ${areaFact(g)}이다. ${answer} 이때 $${seg("AB")}=${n}+${m}=${g.c}$이고, 반지름과 둘레의 절반의 곱 $${r}\times${(g.a + g.b + g.c) / 2}$도 같은 넓이이다.`,
    ],
    methods: [
      mark(
        tex`사각형 $\mathrm{CDIE}$가 정사각형임과 같은 접선의 길이로 ${squareFact(r)}, ${tangentFact}을 보였다.`,
        "같은 접선의 길이는 썼으나 직각 근처의 두 접선의 길이를 반지름과 잇지 못했다.",
        tex`내심에서 변까지의 거리와 $\mathrm{RHS}$ 합동으로 각각 설명하여도 인정한다.`,
        tex`$${seg("CD")}$를 $${seg("BD")}$와 같은 길이로 보았다.`,
      ),
      mark(
        tex`넓이를 두 가지로 나타내어 ${equation(g)}을 세웠다.`,
        "넓이를 세 삼각형으로 나누었으나 한 변의 길이를 잘못 넣었다.",
        tex`둘레의 절반을 먼저 $t$로 나타낸 뒤 같은 식을 세워도 인정한다.`,
        tex`빗변을 $t$에 관한 식으로 나타내지 않고 다른 수로 놓았다.`,
      ),
      mark(
        tex`${solved(g)}을 풀어 $${seg("AC")}$를 구하고 넓이를 ${areaFact(g)}로 구했다.`,
        tex`$${seg("AF")}$만 구하고 $${seg("AC")}$로 바꾸지 않았다.`,
        tex`반지름과 둘레의 절반의 곱으로 넓이를 구해도 인정한다.`,
        "전개할 때 부호를 잘못 처리하여 음수의 길이를 얻었다.",
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [, r, known] = printedIntegers(content);
  const leg = content.includes(`${seg("BC")}=${known}$일 때`);
  const a = leg ? known : known + r;
  const found: number[] = [];
  // Search the other leg and measure the incircle of the drawn triangle.
  for (let b = 1; b <= 5000; b++) {
    const P = place(a, b);
    const s = (a + b + dist(P.A, P.B)) / 2;
    if (near(area(P.A, P.B, P.C) / s, r) && near(dist(P.B, P.F), a - r))
      found.push(b);
  }
  if (found.length !== 1)
    throw Error("직각삼각형과 내접원의 기록을 확인해야 합니다.");
  const b = found[0];
  const g = { a, b, c: Math.round(Math.hypot(a, b)), leg };
  if (content !== prompt(g) || !sameFigure(spec, diagram(g)))
    throw Error("직각삼각형과 내접원의 기록을 확인해야 합니다.");
  return g;
}

export const rightIncircle: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-right-incircle",
  grade: "중2",
  section: "삼각형의 내심",
  difficulty: "심화상",
  directSelectionOnly: true,
  prerequisites: ["m1-03-06-c5", "m2-05-02-c5"],
  geometryPoints: "ABCDEFI",
  title: "직각삼각형의 내접원과 넓이로 세우는 접선의 길이",
  insight:
    "직각 근처의 두 접점이 정사각형을 만든다는 것과 같은 접선의 길이를 쓰면 남는 미지수는 하나다. 넓이를 직각변의 곱과 반지름과 둘레의 곱으로 두 번 쓰면 그 미지수에 관한 일차방정식이 된다.",
  cases: (
    [
      [5, 12, 13, false],
      [12, 5, 13, true],
      [8, 15, 17, false],
      [15, 8, 17, true],
      [16, 12, 20, false],
      [20, 21, 29, true],
      [21, 20, 29, false],
      [20, 15, 25, true],
      [16, 30, 34, false],
      [24, 10, 26, true],
      [12, 16, 20, false],
      [15, 20, 25, true],
    ] as const
  ).map(([a, b, c, leg]) => makeCase({ a, b, c, leg })),
  solve(content, spec) {
    const g = read(content, spec);
    const P = place(g.a, g.b);
    return answerFor(
      integer(dist(P.A, P.C), "변 AC"),
      integer(area(P.A, P.B, P.C), "넓이"),
    );
  },
  methodEvidence(content, spec) {
    const g = read(content, spec);
    return [
      [squareFact(inradius(g)), tangentFact],
      [equation(g)],
      [solved(g), areaFact(g)],
    ];
  },
};
