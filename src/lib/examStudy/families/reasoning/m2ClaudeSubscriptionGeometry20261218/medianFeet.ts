import type { ReasoningCase, ReasoningFamily } from "../types";
import {
  ang,
  area,
  figure,
  integer,
  line,
  mark,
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
 * Perpendiculars from the ends of a side to the median. Vertical angles at
 * the midpoint give RHA congruence, so the midpoint also halves the segment
 * between the two feet. Whether the vertex lies between the feet decides
 * whether the median is half of a sum or half of a difference.
 */
type Given = { a: number; s: number; k: number };

const inside = ({ a, s }: Given) => Math.abs(s) > a;
const lengths = ({ a, s }: Given) => ({
  p: Math.abs(a + s),
  r: Math.abs(a - s),
});

function prompt(g: Given) {
  const { p, r } = lengths(g);
  const where = inside(g)
    ? tex`점 ${pt("A")}는 두 점 ${pt("D")}, ${pt("E")} 사이에 있다.`
    : tex`점 ${pt("A")}는 선분 $${seg("DE")}$ 위에 있지 않다.`;
  return tex`그림과 같이 $${tri("ABC")}$의 변 $${seg("BC")}$의 중점을 ${pt("M")}이라 하고, 두 꼭짓점 ${pt("B")}, ${pt("C")}에서 직선 $${line("AM")}$에 내린 수선의 발을 각각 ${pt("D")}, ${pt("E")}라 하자. ${where} $${seg("AD")}=${p}$, $${seg("AE")}=${r}$, $${seg("BD")}=${g.k}$일 때, $${seg("AM")}$의 길이와 $${tri("ABC")}$의 넓이를 구하시오. 두 직각삼각형의 합동을 이용하여 그 이유를 설명하시오.`;
}

function place({ a, s, k }: Given) {
  return {
    A: [-a, 0] as XY,
    M: [0, 0] as XY,
    D: [s, 0] as XY,
    E: [-s, 0] as XY,
    B: [s, k] as XY,
    C: [-s, -k] as XY,
  };
}

function diagram(g: Given) {
  const P = place(g);
  const onLine = (["A", "M", "D", "E"] as const)
    .map((n) => [n, P[n][0]] as const)
    .sort((x, y) => x[1] - y[1])
    .map(([n]) => n);
  const segments: [string, string, { dash?: true }?][] = [
    ["A", "B"],
    ["A", "C"],
    ["B", "M"],
    ["M", "C"],
    ["B", "D"],
    ["C", "E"],
  ];
  const neighbour: Record<string, string> = {};
  for (let i = 0; i + 1 < onLine.length; i++) {
    const [u, v] = [onLine[i], onLine[i + 1]];
    const median = [u, v].sort().join("") === "AM";
    segments.push([u, v, median ? undefined : { dash: true }]);
    neighbour[u] ??= v;
    neighbour[v] ??= u;
  }
  return figure({
    points: P,
    labelled: "ABCDEM",
    segments,
    rights: [
      ["D", "B", neighbour.D],
      ["E", "C", neighbour.E],
    ],
    base: ["B", "C"],
    up: "A",
  });
}

const congruent = tex`$${tri("BDM")}\equiv${tri("CEM")}$`;
const halves = tex`$${seg("DM")}=${seg("EM")}$`;
function medianFact(g: Given) {
  const { p, r } = lengths(g);
  return inside(g)
    ? tex`$2${seg("AM")}=${Math.max(p, r)}-${Math.min(p, r)}=${2 * g.a}$`
    : tex`$2${seg("AM")}=${p}+${r}=${2 * g.a}$`;
}
const areaFact = (g: Given) =>
  tex`$2\times\frac{1}{2}\times${g.a}\times${g.k}=${g.a * g.k}$`;
const answerFor = (am: number, s: number) =>
  tex`$${seg("AM")}=${am}$이고 $${tri("ABC")}$의 넓이는 $${s}$이다.`;

function makeCase(g: Given): ReasoningCase {
  const { p, r } = lengths(g);
  const [far, near] = p > r ? ["D", "E"] : ["E", "D"];
  const answer = answerFor(g.a, g.a * g.k);
  const position = inside(g)
    ? tex`점 ${pt("A")}가 두 점 ${pt("D")}, ${pt("E")} 사이에 있으므로 $${seg("A" + far)}=${seg("AM")}+${seg("M" + far)}$이고 $${seg("A" + near)}=${seg("M" + near)}-${seg("AM")}$이다. 두 식을 빼면 $${seg("MD")}$와 $${seg("ME")}$가 지워져 ${medianFact(g)}, 곧 $${seg("AM")}=${g.a}$이다. 두 길이를 더하면 $2${seg("M" + far)}$가 되어 $${seg("AM")}$을 구할 수 없으므로 합을 쓰는 경우는 해당하지 않는다.`
    : tex`점 ${pt("A")}가 선분 $${seg("DE")}$ 밖에 있고 점 ${pt(far)}가 ${pt("A")}에서 더 멀리 있으므로 $${seg("A" + far)}=${seg("AM")}+${seg("M" + far)}$이고 $${seg("A" + near)}=${seg("AM")}-${seg("M" + near)}$이다. 두 식을 더하면 ${medianFact(g)}, 곧 $${seg("AM")}=${g.a}$이다. 두 길이의 차는 $${seg("DE")}$의 길이일 뿐이므로 차를 쓰는 경우는 해당하지 않는다.`;
  return {
    parameters: { a: g.a, s: g.s, k: g.k },
    branch: inside(g) ? "꼭짓점이 두 발 사이" : "꼭짓점이 두 발 바깥",
    content: prompt(g),
    figureSpec: diagram(g),
    answer,
    steps: [
      tex`두 삼각형 $${tri("BDM")}$와 $${tri("CEM")}$에서 $${ang("BDM")}=${ang("CEM")}=90^{\circ}$이고, ${pt("M")}이 변 $${seg("BC")}$의 중점이므로 두 빗변 $${seg("BM")}$, $${seg("CM")}$의 길이가 같다. 또 $${ang("BMD")}$와 $${ang("CME")}$는 맞꼭지각이므로 크기가 같다.`,
      tex`따라서 $\mathrm{RHA}$ 합동에 의해 ${congruent}이고, 대응변에서 ${halves}, $${seg("CE")}=${seg("BD")}=${g.k}$이다. 곧 점 ${pt("M")}은 선분 $${seg("DE")}$의 중점이다.`,
      position,
      tex`두 삼각형 $${tri("ABM")}$, $${tri("ACM")}$는 밑변 $${seg("AM")}$을 함께 쓰고, 높이는 각각 $${seg("BD")}$, $${seg("CE")}$로 같다. 따라서 두 넓이는 같고, $${tri("ABC")}$의 넓이는 ${areaFact(g)}이다.`,
      tex`${answer} 이때 $${seg("AD")}=${p}$, $${seg("AE")}=${r}$은 $${seg("AM")}=${g.a}$과 $${seg("DM")}=${seg("EM")}=${Math.abs(g.s)}$에서 다시 얻어지므로 조건과 맞는다.`,
    ],
    methods: [
      mark(
        tex`맞꼭지각과 빗변을 이용해 $\mathrm{RHA}$ 합동 ${congruent}을 보이고 ${halves}을 얻었다.`,
        "합동인 두 삼각형은 찾았으나 합동 조건이나 대응변을 정확히 쓰지 못했다.",
        tex`점 ${pt("M")}에 대한 대칭으로 두 수선의 발이 같은 거리에 있음을 설명하여도 인정한다.`,
        tex`$${seg("BD")}$와 $${seg("CE")}$를 빗변으로 보고 합동 조건을 적용했다.`,
      ),
      mark(
        tex`점 ${pt("A")}의 위치에 맞는 식을 골라 ${medianFact(g)}을 세웠다.`,
        "두 식은 세웠으나 더할지 뺄지 위치에 맞게 판단하지 못했다.",
        tex`$${seg("DE")}$와 $${seg("DM")}$의 길이를 먼저 구한 뒤 $${seg("AM")}$을 구해도 인정한다.`,
        "점의 순서를 보지 않고 두 길이의 평균을 늘 답으로 썼다.",
      ),
      mark(
        tex`두 삼각형의 넓이가 같음을 이용해 넓이를 ${areaFact(g)}로 구했다.`,
        tex`$${tri("ABM")}$의 넓이만 구하고 두 배 하지 않았다.`,
        tex`$${seg("BD")}+${seg("CE")}$를 높이로 하는 넓이 합으로 계산해도 인정한다.`,
        tex`$${seg("BD")}$를 $${tri("ABC")}$의 변 $${seg("AC")}$에 대한 높이로 보았다.`,
      ),
    ],
  };
}

function read(content: string, spec?: Record<string, unknown>) {
  const [p, r, k] = printedIntegers(content);
  const between = content.includes(`사이에 있다.`);
  // Recover the configuration from coordinates alone: A at the origin, the
  // median on the x-axis, each foot on either side of A.
  const found = new Set<string>();
  for (const xd of [p, -p])
    for (const xe of [r, -r]) {
      if (xd === xe) continue;
      const xm = (xd + xe) / 2; // M is the midpoint of BC with B=(xd,k), C=(xe,-k)
      if (between !== (Math.min(xd, xe) < 0 && 0 < Math.max(xd, xe))) continue;
      const a = Math.abs(xm);
      const g = { a, s: xm > 0 ? xd - xm : xm - xd, k };
      if (
        Number.isInteger(g.s) &&
        content === prompt(g) &&
        sameFigure(spec, diagram(g))
      )
        found.add(JSON.stringify(g));
    }
  if (found.size !== 1)
    throw Error("중선과 두 수선의 발의 기록을 확인해야 합니다.");
  return JSON.parse([...found][0]) as Given;
}

export const medianFeet: ReasoningFamily = {
  id: "reasoning-m2-claude-geo-median-feet",
  grade: "중2",
  section: "직각삼각형의 합동",
  difficulty: "심화중",
  directSelectionOnly: true,
  prerequisites: ["m2-05-01-c6", "m2-05-01-c10"],
  geometryPoints: "ABCDEM",
  title: "중선에 내린 두 수선과 중선의 길이",
  insight:
    "맞꼭지각과 같은 빗변으로 두 직각삼각형의 합동을 보이면 중점이 두 수선의 발 사이의 중점이 된다. 꼭짓점이 두 발 사이에 있는지에 따라 두 길이의 합과 차 가운데 하나만 중선의 두 배가 된다.",
  cases: (
    [
      [9, 4, 6],
      [10, -3, 7],
      [12, 5, 4],
      [8, -6, 5],
      [14, 3, 6],
      [11, -7, 8],
      [3, 8, 6],
      [4, -9, 7],
      [5, 7, 6],
      [2, -6, 9],
      [6, 11, 8],
      [5, -8, 9],
    ] as const
  ).map(([a, s, k]) => makeCase({ a, s, k })),
  solve(content, spec) {
    const g = read(content, spec);
    const { A, M, B, C } = place(g);
    const am = integer(Math.hypot(A[0] - M[0], A[1] - M[1]), "중선");
    return answerFor(am, integer(area(A, B, C), "넓이"));
  },
  methodEvidence(content, spec) {
    const g = read(content, spec);
    return [[congruent, halves], [medianFact(g)], [areaFact(g)]];
  },
};
