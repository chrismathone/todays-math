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

const section = "삼각형의 닮음 조건";
const [A, B, C, D, E, F] = [..."ABCDEF"].map(point);
const [ab, ac, ad, bd, dc, af, df] = [
  "AB",
  "AC",
  "AD",
  "BD",
  "DC",
  "AF",
  "DF",
].map(s);
const [abd, acd, abc, ade] = ["ABD", "ACD", "ABC", "ADE"].map(tri);

const splitPrompt = (a: number, b: number, p: number, q: number, r: number) =>
  tex`삼각형 ${m(abc)}의 변 ${m(s("BC"))} 안에 점 ${D}가 있다. ${m(ab)}와 ${m(ac)}의 길이는 각각 ${m(a)}, ${m(b)}이다. ${m(abc)}, ${m(abd)}, ${m(acd)}의 둘레는 각각 ${m(p)}, ${m(q)}, ${m(r)}이다. ${m(ad)}, ${m(bd)}, ${m(dc)}의 길이를 각각 구하시오. 두 작은 삼각형이 닮음인지 대응변의 비를 근거로 판단하고, 닮으면 대응하는 꼭짓점 순서도 밝히시오.`;

const splitLengths = (x: number, y: number, z: number) =>
  tex`${m(tex`${ad}=${x}`)}, ${m(tex`${bd}=${y}`)}, ${m(tex`${dc}=${z}`)}이다.`;
const matching = (order?: string) =>
  order
    ? tex`${m(tex`${abd}\sim${tri(order)}`)}이다.`
    : "두 작은 삼각형은 닮지 않는다.";

function splitCase(
  a: number,
  b: number,
  y: number,
  z: number,
  x: number,
  similar: boolean,
): ReasoningCase {
  const p = a + b + y + z,
    q = a + y + x,
    r = b + z + x;
  const shared = tex`두 작은 삼각형의 둘레를 합하면 원래 둘레에 선분 ${m(ad)}의 길이가 두 번 더해진다. 따라서 ${m(tex`${ad}=(${q}+${r}-${p})\div2=${x}`)}이다.`;
  const sections = tex`${m(abd)}의 둘레에서 ${m(ab)}와 ${m(ad)}의 길이를 빼고, ${m(acd)}의 둘레에서 ${m(ac)}와 ${m(ad)}의 길이를 뺀다. 따라서 ${m(tex`${bd}=${q}-${a}-${x}=${y}`)}이고 ${m(tex`${dc}=${r}-${b}-${x}=${z}`)}이다.`;
  const first = [a, x, y].sort((u, v) => u - v);
  const second = [b, x, z].sort((u, v) => u - v);
  const ratios = first.map((v, i) => tex`${v}:${second[i]}`).join(", ");
  const compare = tex`닮은 삼각형이라면 짧은 변부터 긴 변까지 순서대로 길이의 비가 같아야 한다. 그 순서로 짝지은 비는 ${m(ratios)}이다. ${
    similar
      ? tex`세 비가 모두 같아 ${m(tex`\mathrm{SSS}`)} 닮음이다. ${m(bd)}는 ${m(ad)}에, ${m(ad)}는 ${m(dc)}에, ${m(ab)}는 ${m(ac)}에 대응하므로 ${matching("CAD")}`
      : "세 비가 모두 같지는 않으므로 두 작은 삼각형은 닮지 않는다."
  }`;
  const answer =
    splitLengths(x, y, z) + " " + matching(similar ? "CAD" : undefined);
  return {
    parameters: { a, b, p, q, r },
    branch: similar ? "세 비가 일치함" : "대응변 비가 서로 다름",
    content: splitPrompt(a, b, p, q, r),
    answer,
    steps: [
      tex`원래 삼각형의 세 변 중 밑변 ${m(s("BC"))}는 두 조각 ${m(bd)}와 ${m(dc)}로 나뉜다.`,
      shared,
      sections,
      tex`구한 두 밑변 조각을 더하면 ${m(tex`${y}+${z}=${y + z}`)}이다. 원래 둘레에서 두 옆변을 뺀 길이와 일치한다.`,
      compare,
    ],
    methods: [
      mark(
        shared,
        "두 작은 둘레의 합에 공통변이 두 번 들어감을 설명했다.",
        "세 둘레에서 각 변이 세어진 횟수를 따로 비교했다.",
        "두 작은 둘레의 합에서 공통변이 한 번만 더해졌다고 보았다.",
      ),
      mark(
        sections,
        "구한 공통변으로 밑변의 조각 하나를 구했다.",
        "밑변 전체를 구하고 한 조각을 빼서 나머지 조각을 구했다.",
        "두 작은 삼각형의 둘레를 그대로 밑변 조각의 길이로 사용했다.",
      ),
      mark(
        compare,
        "각 삼각형의 변을 길이순으로 정리했다.",
        "길이순으로 짝지은 뒤 비례식을 교차곱으로 확인했다.",
        "길이가 같은 한 변만 보고 두 삼각형이 닮았다고 판정했다.",
      ),
    ],
  };
}

function splitData(content: string, figure?: Record<string, unknown>) {
  checkFigure(figure);
  const [a, b, p, q, r] = givens(content, splitPrompt, 5);
  const base = p - a - b;
  // The difference of the small perimeters cancels the cevian.
  const y = (q - r - a + b + base) / 2;
  const z = base - y;
  const x = r - b - z;
  const left = [
    ["AB", a],
    ["AD", x],
    ["BD", y],
  ] as const;
  const right = [
    ["AC", b],
    ["AD", x],
    ["CD", z],
  ] as const;
  const u = [...left].sort((l, r) => l[1] - r[1]);
  const v = [...right].sort((l, r) => l[1] - r[1]);
  const twiceArea = (l: number, m: number, n: number) =>
    (l + m + n) * (-l + m + n) * (l - m + n) * (l + m - n);
  const areaLeft = twiceArea(a, x, y),
    areaRight = twiceArea(b, x, z);
  if (
    y <= 0 ||
    z <= 0 ||
    x <= 0 ||
    areaLeft <= 0 ||
    areaRight <= 0 ||
    areaLeft * z ** 2 !== areaRight * y ** 2
  )
    throw Error("한 밑변 위에 놓인 두 삼각형의 길이가 아닙니다.");
  const order = u.every((edge, i) => edge[1] * v[0][1] === v[i][1] * u[0][1])
    ? [..."ABD"]
        .map((name) => {
          const partners = v.filter((_, i) => u[i][0].includes(name));
          return [...partners[0][0]].find((letter) =>
            partners[1][0].includes(letter),
          );
        })
        .join("")
    : undefined;
  return { x, y, z, u, v, order };
}

export const splitPerimeters: ReasoningFamily = {
  ...middleTwo,
  section,
  id: "reasoning-m2-phase2-cevian-perimeter-sss",
  geometryPoints: "ABCD",
  title: "세 둘레에서 잘린 삼각형의 닮음 판정하기",
  insight:
    "전체와 두 조각의 둘레에서 공통변의 중복을 없애고, 두 조각의 밑변을 복원한 뒤 세 쌍의 변을 길이순으로 대응시킨다.",
  prerequisites: ["m2-06-01-c3", "m2-06-01-c4"],
  // Feet of integer right triangles on their hypotenuse, and a displacement
  // on the same hypotenuse that keeps the new cevian integral.
  cases: [1, 2, 3].flatMap((k) => [
    splitCase(15 * k, 20 * k, 9 * k, 16 * k, 12 * k, true),
    splitCase(15 * k, 20 * k, 14 * k, 11 * k, 13 * k, false),
    splitCase(65 * k, 156 * k, 25 * k, 144 * k, 60 * k, true),
    splitCase(65 * k, 156 * k, 36 * k, 133 * k, 61 * k, false),
  ]),
  solve(content, figure) {
    const { x, y, z, order } = splitData(content, figure);
    return splitLengths(x, y, z) + " " + matching(order);
  },
  methodEvidence(content, figure) {
    const { x, y, z, u, v } = splitData(content, figure);
    return [
      [tex`=${x}$`],
      [tex`=${y}$`, tex`=${z}$`],
      [m(u.map((edge, i) => tex`${edge[1]}:${v[i][1]}`).join(", "))],
    ];
  },
};

const walkPrompt = (first: number, second: number) =>
  tex`한 예각의 꼭짓점이 ${A}인 두 반직선 위에 점들을 잡는다. 첫째 반직선 위에는 꼭짓점에서부터 ${F}, ${D}, ${B}가, 둘째 반직선 위에는 꼭짓점에서부터 ${E}, ${C}가 차례로 놓인다. ${m(tex`${s("BC")}\perp${s("AC")}`)}, ${m(tex`${s("CD")}\perp${ab}`)}, ${m(tex`${s("DE")}\perp${s("AC")}`)}, ${m(tex`${s("EF")}\perp${ab}`)}이다. ${m(bd)}와 ${m(df)}의 길이는 각각 ${m(first)}, ${m(second)}이다. 반복해서 생기는 직각삼각형의 대응 관계를 설명하고 ${m(af)}의 길이를 구하시오.`;

function walkFigure(k: number) {
  const cosine = Math.sqrt(k),
    sine = Math.sqrt(1 - k);
  const reach = 290;
  const horizontal = (f: number) => [reach * f, 0];
  const slanted = (f: number) => [reach * f * cosine, -reach * f * sine];
  return {
    version: 2,
    style: { padding: 23, font_size: 18 },
    points: {
      A: [0, 0],
      B: horizontal(1),
      C: slanted(cosine),
      D: horizontal(k),
      E: slanted(k * cosine),
      F: horizontal(k * k),
    },
    labels: {
      A: { text: "A", dx: -9, dy: 11 },
      B: { text: "B", dx: 9, dy: 12 },
      C: { text: "C", dx: 5, dy: -12 },
      D: { text: "D", dx: 0, dy: 15 },
      E: { text: "E", dx: -7, dy: -12 },
      F: { text: "F", dx: 0, dy: 15 },
    },
    segments: {
      AB: ["A", "B"],
      AC: ["A", "C"],
      BC: ["B", "C"],
      CD: ["C", "D"],
      DE: ["D", "E"],
      EF: ["E", "F"],
    },
    angles: {
      atC: { vertex: "C", points: ["A", "B"], right: true, radius: 9 },
      atD: { vertex: "D", points: ["A", "C"], right: true, radius: 9 },
      atE: { vertex: "E", points: ["A", "D"], right: true, radius: 9 },
      atF: { vertex: "F", points: ["A", "E"], right: true, radius: 9 },
    },
  };
}

const walkAnswer = (length: number | string) =>
  tex`${m(tex`${af}=${length}`)}이다.`;
// A is first, the non-right vertex is second, and the right vertex is last.
const walkOrder = m(tex`${abc}\sim${tri("ACD")}\sim${ade}\sim${tri("AEF")}`);

function walkCase(p: number, q: number, scale: number): ReasoningCase {
  const first = p * (p - q) * scale,
    second = q * (p - q) * scale,
    length = q * q * scale;
  const k = frac(q, p);
  const compare = tex`네 직각삼각형은 각각 꼭짓점 ${C}, ${D}, ${E}, ${F}에서 직각을 이루고 ${m(angle("BAC"))}를 공유한다. 따라서 ${m(tex`\mathrm{AA}`)} 닮음으로 ${walkOrder}이다. 각 삼각형에서 이 예각에 붙은 직각변이 다음 삼각형의 빗변이다.`;
  const repeat = tex`빗변에 대한 이 예각 쪽 직각변의 비가 일정하다. 이 비를 두 번 곱한 값이 ${m(tex`\frac{${ad}}{${ab}}=\frac{${af}}{${ad}}`)}의 공통값이다. 첫째 반직선 위에서 ${m(ab)}가 ${m(ad)}로 줄 때와 ${m(ad)}가 ${m(af)}로 줄 때 같은 비율이 적용되므로 남은 차인 ${m(bd)}와 ${m(df)}도 같은 비율로 줄어든다. 그 비율은 ${m(tex`${second}\div${first}=${k}`)}이다.`;
  const recover = tex`${m(ad)}와 ${m(af)}는 ${m(tex`${p}:${q}`)}이다. 두 길이의 차인 ${m(df)}의 길이 ${m(second)}가 그 비에서 ${m(p - q)}에 해당하므로 ${m(af)}의 길이는 ${m(tex`${second}\div${p - q}\times${q}=${length}`)}이다.`;
  return {
    parameters: { first, second },
    branch: q * 2 < p ? "남은 간격이 절반보다 작음" : "남은 간격이 절반보다 큼",
    content: walkPrompt(first, second),
    figureSpec: walkFigure(second / first),
    answer: walkAnswer(length),
    steps: [
      compare,
      tex`예를 들어 ${m(abc)}의 빗변은 ${m(ab)}이고 예각 쪽 직각변은 ${m(s("AC"))}이다. 그 직각변은 ${m(tri("ACD"))}의 빗변이고, 이 삼각형의 예각 쪽 직각변은 ${m(ad)}이다.`,
      repeat,
      recover,
      tex`구한 길이에 간격을 차례로 더하면 ${m(tex`${ad}=${length + second}`)}, ${m(tex`${ab}=${length + second + first}`)}이다. 두 거리의 비와 안쪽 두 거리의 비가 모두 ${m(tex`${p}:${q}`)}로 일치한다.`,
    ],
    methods: [
      mark(
        compare,
        "공통인 예각과 직각을 근거로 이웃한 두 직각삼각형이 닮음임을 밝혔다.",
        "직각 이외의 나머지 예각도 같음을 내각의 합으로 설명했다.",
        "직각끼리만 같다는 근거로 대응을 결정했다.",
      ),
      mark(
        repeat,
        "한 반직선의 연속한 꼭짓점 거리들이 같은 비로 줄어드는 것을 설명했다.",
        "꼭짓점 거리를 문자로 두고 두 간격의 차 식에서 공통비를 얻었다.",
        "옆 반직선으로 한 번 옮길 때의 비율을 간격의 비율로 사용했다.",
      ),
      mark(
        recover,
        "두 꼭짓점 거리의 비와 그 길이 차의 관계를 세웠다.",
        "두 꼭짓점 거리의 차에 앞에서 얻은 비가 적용된다고 보고 다음 간격을 먼저 구했다.",
        "두 거리의 합이 주어진 간격이라고 보았다.",
      ),
    ],
  };
}

function walkData(content: string, figure?: Record<string, unknown>) {
  const [first, second] = givens(content, walkPrompt, 2);
  if (second >= first) throw Error("안쪽 간격이 작아지는 조건을 확인하세요.");
  checkFigure(figure, walkFigure(second / first));
  // From AD² = AB·AF with AD = AF+DF and AB = AF+DF+BD,
  // the square terms cancel and leave (BD-DF)·AF = DF².
  return { k: frac(second, first), length: frac(second ** 2, first - second) };
}

export const alternatingFeet: ReasoningFamily = {
  ...middleTwo,
  section,
  id: "reasoning-m2-phase2-alternating-perpendicular-gaps",
  geometryPoints: "ABCDEF",
  title: "두 반직선의 수선에서 간격의 비로 끝점 찾기",
  insight:
    "직각삼각형들의 대응을 차례로 이어 한 반직선으로 돌아오는 축소비를 구하고, 꼭짓점 거리의 차에도 같은 비를 적용한다.",
  prerequisites: ["m1-05-02-c9", "m2-06-01-c5"],
  cases: [
    [5, 2],
    [5, 3],
    [7, 3],
    [7, 4],
  ].flatMap(([p, q]) => [1, 2, 3].map((scale) => walkCase(p, q, scale))),
  solve(content, figure) {
    return walkAnswer(walkData(content, figure).length);
  },
  methodEvidence(content, figure) {
    const { k, length } = walkData(content, figure);
    return [[walkOrder], [tex`=${k}$`], [tex`=${length}$`]];
  },
};
