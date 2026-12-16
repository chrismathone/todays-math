import {
  angle,
  checkFigure,
  frac,
  givens,
  m,
  mark,
  middleTwo,
  point,
  s,
  tex,
  tri,
} from "./common";
import type { ReasoningCase, ReasoningFamily } from "../types";

const section = "삼각형에서 평행선 사이의 선분의 길이의 비";
const [A, B, C, D, E, F, G] = [..."ABCDEFG"].map(point);
const [ab, ac, ae, ag, bc, de, df, ec, eg, fb, fg] = [
  "AB",
  "AC",
  "AE",
  "AG",
  "BC",
  "DE",
  "DF",
  "EC",
  "EG",
  "FB",
  "FG",
].map(s);
const abc = m(tri("ABC"));

const mirrorPrompt = (
  side: number,
  base: number,
  lower: number,
  width: number,
) =>
  tex`${abc}에서 점 ${E}는 변 ${m(ac)}의 내부에 있다. 변 ${m(ac)}, 변 ${m(bc)}, 선분 ${m(ec)}의 길이는 각각 ${m(side)}, ${m(base)}, ${m(lower)}이다. 변 ${m(ab)}와 ${m(ac)}가 놓인 두 직선에 각각 점 ${F}, ${G}를 잡는다. ${m(tex`${fg}\parallel${bc}`)}이고 ${m(fg)}의 길이가 ${m(width)}일 때 가능한 점 ${G}의 위치를 모두 밝히고 각 경우에 ${m(eg)}의 길이를 구하시오.`;

function mirrorAnswer(inside: string, outside: string, above: boolean) {
  return tex`점 ${G}가 ${above ? tex`${m(ae)}의 내부` : tex`${m(ec)}의 내부`}에 있을 때 ${m(tex`${eg}=${inside}`)}이고, 점 ${A} 너머의 연장선 위에 있을 때 ${m(tex`${eg}=${outside}`)}이다.`;
}

function mirrorCase(
  side: number,
  base: number,
  lower: number,
  width: number,
): ReasoningCase {
  const anchor = side - lower;
  const distance = (side * width) / base;
  const above = distance < anchor;
  const inside = Math.abs(anchor - distance);
  const outside = anchor + distance;
  const scale = tex`두 선분이 평행이므로 ${m(tex`${angle("AFG")}=${angle("ABC")}`)}이다. 꼭짓점 ${A}의 각은 공통각이거나 맞꼭지각이다. 따라서 ${m(tri("AFG"))}와 ${abc}는 닮음이다. 그 대응변의 비는 ${m(tex`${fg}:${bc}=${ag}:${ac}`)}이고 ${m(tex`${ag}=${side}\times${frac(width, base)}=${distance}`)}이다.`;
  const placements = tex`${m(tex`${ag}=${distance}`)}을 만족하는 점은 직선 위에서 ${A}의 양쪽에 하나씩 있다. ${m(tex`${width}<${base}`)}이므로 ${C} 쪽에서는 ${m(ac)} 내부에 있고, 다른 쪽에서는 ${A} 너머의 연장선 위에 있다. 두 점을 각각 지나 ${m(bc)}에 평행한 직선을 그으면 해당 위치에서 ${F}가 정해지고 닮음비에 따라 ${m(fg)}의 길이가 모두 ${m(width)}가 된다.`;
  const measure = tex`${m(tex`${ae}=${side}-${lower}=${anchor}`)}이다. 두 점이 ${A}의 같은 쪽에 있으면 ${m(tex`${eg}=${Math.max(anchor, distance)}-${Math.min(anchor, distance)}=${inside}`)}이고, ${A}의 양쪽에 하나씩 있으면 ${m(tex`${eg}=${anchor}+${distance}=${outside}`)}이다.`;
  const answer = mirrorAnswer(String(inside), String(outside), above);
  return {
    parameters: { side, base, lower, width },
    branch: above
      ? "안쪽 해가 꼭짓점과 표시점 사이"
      : "안쪽 해가 표시점과 밑변 사이",
    content: mirrorPrompt(side, base, lower, width),
    answer,
    steps: [
      scale,
      placements,
      measure,
      tex`같은 쪽의 두 점은 꼭짓점을 기준으로 거리가 짧은 점이 먼저 온다. ${m(tex`${distance}${above ? "<" : ">"}${anchor}`)}이므로 이 경우 점 ${G}는 ${above ? tex`${m(ae)}의 내부` : tex`${m(ec)}의 내부`}에 있다.`,
      answer,
    ],
    methods: [
      mark(
        scale,
        "평행인 두 선분과 꼭짓점에서 잰 거리의 비를 대응시켰다.",
        "평행선이 만드는 각으로 두 삼각형의 대응을 정했다.",
        "꼭짓점에서 잰 거리 대신 표시점에서 잰 거리를 닮음비에 넣었다.",
      ),
      mark(
        placements,
        "같은 거리에서 안쪽 점과 연장선 위의 점 중 한 위치를 확인했다.",
        "직선 위에서 꼭짓점을 중심으로 대칭인 두 점을 이용했다.",
        "꼭짓점 너머에는 평행선을 그을 수 없다고 보았다.",
      ),
      mark(
        measure,
        "표시점까지의 거리를 구했거나 가능한 길이 하나를 구했다.",
        "직선에 방향을 정해 두 점의 위치 차의 절댓값을 이용했다.",
        "점의 순서와 관계없이 항상 거리를 뺐다.",
      ),
    ],
  };
}

function mirrorData(content: string, figure?: Record<string, unknown>) {
  checkFigure(figure);
  const [side, base, lower, width] = givens(content, mirrorPrompt, 4);
  const anchor = side - lower;
  const insideNumerator = side * width - anchor * base;
  if (anchor <= 0 || width >= base || insideNumerator === 0)
    throw Error("평행선과 표시점의 위치를 확인하세요.");
  return {
    distance: frac(side * width, base),
    inside: frac(Math.abs(insideNumerator), base),
    outside: frac(side * width + anchor * base, base),
    above: insideNumerator < 0,
  };
}

export const parallelAtEitherSide: ReasoningFamily = {
  ...middleTwo,
  section,
  id: "reasoning-m2-phase2-parallel-two-distance-solutions",
  geometryPoints: "ABCEFG",
  title: "같은 길이의 평행선을 놓을 수 있는 모든 위치 찾기",
  insight:
    "평행선 길이로 꼭짓점까지의 거리를 역산한 다음, 꼭짓점 양쪽 위치에서 표시점까지의 길이가 거리의 차인지 합인지 구별한다.",
  prerequisites: ["m2-06-02-c4", "m2-06-01-c5"],
  cases: [
    [15, 20, 9, 4],
    [15, 20, 9, 12],
    [24, 18, 8, 9],
    [24, 18, 8, 15],
  ].flatMap(([side, base, lower, width]) =>
    [1, 2, 3].map((k) => mirrorCase(side * k, base * k, lower * k, width * k)),
  ),
  solve(content, figure) {
    const { inside, outside, above } = mirrorData(content, figure);
    return mirrorAnswer(inside, outside, above);
  },
  methodEvidence(content, figure) {
    const { distance, inside, outside } = mirrorData(content, figure);
    return [
      [tex`=${distance}$`],
      ["양쪽에 하나씩"],
      [tex`=${inside}$`, tex`=${outside}$`],
    ];
  },
};

const bandsPrompt = (base: number, sum: number, p: number, q: number) =>
  tex`${abc}에서 변 ${m(ab)} 위에는 ${A}, ${D}, ${F}, ${B}가, 변 ${m(ac)} 위에는 ${A}, ${E}, ${G}, ${C}가 이 순서로 있다. ${m(tex`${de}\parallel${fg}\parallel${bc}`)}이다. 변 ${m(bc)}의 길이는 ${m(base)}이고 두 선분 ${m(de)}, ${m(fg)}의 길이의 합은 ${m(sum)}이다. 변 ${m(ab)}의 아래쪽 두 조각은 ${m(tex`${df}:${fb}=${p}:${q}`)}이다. 두 평행한 선분 ${m(de)}와 ${m(fg)}의 길이를 각각 구하고, 두 길이가 하나로 정해지는 이유를 설명하시오.`;

const bandsAnswer = (inner: number | string, outer: number | string) =>
  tex`${m(tex`${de}=${inner}`)}, ${m(tex`${fg}=${outer}`)}이다.`;

function bandsFigure(a: number, b: number) {
  const A = [84, -190],
    B = [0, 0],
    C = [270, 0];
  const along = (end: number[], proportion: number) =>
    A.map((start, i) => start + (end[i] - start) * proportion);
  return {
    version: 2,
    style: { padding: 20, font_size: 16 },
    points: {
      A,
      B,
      C,
      D: along(B, a),
      E: along(C, a),
      F: along(B, b),
      G: along(C, b),
    },
    labels: {
      A: { text: "A", dx: 0, dy: -12 },
      B: { text: "B", dx: -9, dy: 11 },
      C: { text: "C", dx: 9, dy: 11 },
      D: { text: "D", dx: -12, dy: 0 },
      E: { text: "E", dx: 12, dy: 0 },
      F: { text: "F", dx: -12, dy: 0 },
      G: { text: "G", dx: 12, dy: 0 },
    },
    segments: {
      AB: ["A", "B"],
      AC: ["A", "C"],
      BC: ["B", "C"],
      DE: ["D", "E"],
      FG: ["F", "G"],
    },
  };
}

function bandsCase(
  base: number,
  p: number,
  q: number,
  unit: number,
): ReasoningCase {
  const first = (p + q) * unit,
    second = q * unit;
  const inner = base - first,
    outer = base - second,
    sum = inner + outer;
  const complement = tex`평행선으로 생긴 작은 두 삼각형은 ${abc}와 닮음이다. 꼭짓점부터 잰 비로 ${m(tex`\frac{${de}}{${bc}}=\frac{${s("AD")}}{${ab}}`)}, ${m(tex`\frac{${fg}}{${bc}}=\frac{${s("AF")}}{${ab}}`)}가 성립한다. 이 비들을 각각 전체 비율 ${m(1)}에서 빼면 두 선분이 밑변보다 짧은 길이의 비는 ${m(tex`(${bc}-${de}):(${bc}-${fg})=${s("DB")}:${fb}=${p + q}:${q}`)}가 된다.`;
  const shares = tex`두 부족분의 합은 밑변 길이의 두 배에서 두 평행한 선분의 길이의 합을 뺀 ${m(tex`2\times${base}-${sum}=${first + second}`)}이다. 비의 총 몫인 ${m(p + 2 * q)}로 나누면 한 몫이 ${m(unit)}이므로 두 부족분은 각각 ${m(first)}, ${m(second)}이다.`;
  const final = tex`부족분의 합과 비가 고정되어 두 부족분이 하나로 정해진다. 각각 밑변에서 빼면 ${m(tex`${de}=${base}-${first}=${inner}`)}이고 ${m(tex`${fg}=${base}-${second}=${outer}`)}이다. 두 길이는 합이 ${m(sum)}이고 ${m(tex`0<${inner}<${outer}<${base}`)}이므로 안쪽부터 주어진 순서를 만족한다.`;
  return {
    parameters: { base, sum, p, q },
    branch: p > q ? "중간 조각이 밑변 쪽보다 김" : "밑변 쪽 조각이 중간보다 김",
    content: bandsPrompt(base, sum, p, q),
    figureSpec: bandsFigure(inner / base, outer / base),
    answer: bandsAnswer(inner, outer),
    steps: [
      tex`같은 밑변과 평행한 두 선분은 꼭짓점에서 멀어질수록 길어진다. 변 ${m(ab)}에서 점 ${D}부터 점 ${B}까지의 거리는 두 조각의 합이다.`,
      complement,
      shares,
      final,
      tex`두 길이의 부족분을 비교하면 그 차이는 ${m(tex`${first}-${second}=${first - second}`)}이다. 이 차와 밑변 쪽 부족분의 비는 ${m(tex`${p}:${q}`)}로 주어진 조각의 비와 일치한다.`,
    ],
    methods: [
      mark(
        complement,
        "작은 삼각형과 큰 삼각형의 대응변의 비를 하나 이상 세웠다.",
        "평행선 사이의 폭 변화가 변 위 간격에 비례함을 먼저 보였다.",
        "꼭짓점부터 잰 비를 아래쪽 조각의 비와 그대로 같다고 두었다.",
      ),
      mark(
        shares,
        "밑변보다 짧은 두 길이의 합을 구했다.",
        "두 부족분을 한 몫의 길이로 표현한 식을 세웠다.",
        "밑변에서 두 평행선 길이의 합을 한 번만 뺐다.",
      ),
      mark(
        final,
        "구한 부족분을 이용해 평행선 한 곳의 길이를 구했다.",
        "알려진 합에서 한 선분 길이를 빼 나머지 선분을 구했다.",
        "밑변보다 짧은 길이를 그대로 평행선의 길이라고 답했다.",
      ),
    ],
  };
}

function bandsData(content: string, figure?: Record<string, unknown>) {
  // The two ratio entries share a math span. Read that span separately.
  const match = /=([1-9]\d*):([1-9]\d*)\$이다\. 두 평행한/u.exec(content);
  if (!match) throw Error("아래쪽 두 조각의 비를 확인하세요.");
  const [p, q] = match.slice(1).map(Number);
  const [base, sum] = givens(content, (b, t) => bandsPrompt(b, t, p, q), 2);
  // Let gap=FG-DE. Then FG=(sum+gap)/2 and
  // q·gap=p·(BC-FG), by subtracting adjacent scale readings.
  const gap = (p * (2 * base - sum)) / (p + 2 * q);
  const inner = (sum - gap) / 2,
    outer = (sum + gap) / 2;
  if (
    !(0 < inner && inner < outer && outer < base) ||
    !Number.isSafeInteger(inner) ||
    !Number.isSafeInteger(outer)
  )
    throw Error("두 평행선 사이의 간격을 확인하세요.");
  checkFigure(figure, bandsFigure(inner / base, outer / base));
  return { base, inner, outer, p, q, sum };
}

export const complementaryWidths: ReasoningFamily = {
  ...middleTwo,
  section,
  id: "reasoning-m2-phase2-parallel-complementary-widths",
  geometryPoints: "ABCDEFG",
  title: "밑변보다 짧은 두 길이의 비로 평행선 복원하기",
  insight:
    "평행선에서 꼭짓점 쪽 닮음비를 밑변 쪽 부족분의 비로 바꾸고, 알려진 두 길이의 합으로 그 부족분을 각각 복원한다.",
  prerequisites: ["m2-06-01-c5", "m2-06-02-c4"],
  cases: [
    [18, 2, 3, 2],
    [23, 3, 2, 3],
    [22, 1, 3, 3],
    [26, 4, 1, 3],
  ].flatMap(([base, p, q, unit]) =>
    [1, 2, 3].map((k) => bandsCase(base * k, p, q, unit * k)),
  ),
  solve(content, figure) {
    const { inner, outer } = bandsData(content, figure);
    return bandsAnswer(inner, outer);
  },
  methodEvidence(content, figure) {
    const { base, inner, outer, p, q, sum } = bandsData(content, figure);
    return [
      [tex`=${p + q}:${q}$`],
      [tex`=${2 * base - sum}$`],
      [tex`=${inner}$`, tex`=${outer}$`],
    ];
  },
};
