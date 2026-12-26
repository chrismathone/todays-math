/** 중3-2 원주각과 원주각의 활용 — 중학 보강 4차 r21 */
import type { TypeEntry } from "../types";
import { mul, type Rad } from "./midD";
import { type Built, fixedCatalog } from "./midKit";
import { deg, fig, ol, R, leg, div, T, type XY } from "./midV";
import { bw, fit, polar, withCircle } from "./midW";
import { midGapEntry } from "./shared";

type Drawing = Record<string, unknown>;
function circleFig(d: Parameters<typeof fig>[0], on: string) {
  const f = fit(withCircle(fig(d), "O", on)) as Drawing & {
    points: Record<string, object>;
  };

  for (const k of Object.keys(f.labels as object))
    f.points[k] = { ...f.points[k], dot: true };
  return f;
}

// 같은 지름에서 나오는 서로 다른 직각삼각형 두 개. 두 현의 순서를 바꿔도 같은 문항이다.
const FOOT_ROWS = [
  [65, 39, 25],
  [65, 52, 16],
  [85, 75, 51],
  [85, 51, 36],
  [85, 68, 36],
  [65, 56, 39],
] as const;
function footItem([d, c, e]: (typeof FOOT_ROWS)[number]): Built {
  const bc = leg(R(d), R(c)),
    bd = leg(R(d), R(e));
  const product = (p: Rad, q: Rad) => div(mul(p, q), R(d));
  const want = product(bc, bd);
  const point = (k: number, sign: number): XY => [
    (k * k) / d,
    (sign * k * Math.sqrt(d * d - k * k)) / d,
  ];
  const C = point(c, 1),
    D = point(e, -1);
  const u = D[0] - C[0],
    v = D[1] - C[1];
  const t = ((d - C[0]) * u - C[1] * v) / (u * u + v * v);
  const spec = circleFig(
    {
      pts: {
        O: [d / 2, 0],
        A: [0, 0],
        B: [d, 0],
        C,
        D,
        H: [C[0] + t * u, C[1] + t * v],
      },
      segs: ["AB", "AC", "AD", "CH", "HD", "BH"],
      names: "OABCDH",
      sides: { A: 180, B: 0, O: 90, C: 90, D: 270, H: 180 },
      rights: [["C", "H", "B"]],
      size: 224,
    },
    "A",
  );
  if (c === 60)
    spec.labels = {
      ...(spec.labels as object),
      H: { text: "H", dx: -12, dy: 5 },
    };
  const core = "BD 대신 AD를 닮음비에 넣음";
  return bw(
    `foot|${Math.min(c, e) / d}|${Math.max(c, e) / d}`,
    "foot",
    want,
    [
      { name: core, x: product(bc, R(e)) },
      { name: "BC 대신 AC를 씀", x: product(R(c), bd) },
      { name: "두 직각삼각형에서 모두 다른 변을 고름", x: R(c * e, d) },
      { name: "두 직각삼각형을 합동으로 봄", x: bd },
      { name: "위쪽과 아래쪽 삼각형이 같다고 봄", x: product(bc, bc) },
    ],
    core,
    `원 $O$의 지름 $AB$의 길이가 $${d}$이다. 직선 $AB$의 서로 다른 쪽에 있는 원 위의 두 점 $C$, $D$에 대하여 $${ol("AC")}=${c}$, $${ol("AD")}=${e}$이다. 점 $B$에서 현 $CD$에 내린 수선의 발을 $H$라 할 때, 선분 $BH$의 길이를 구하시오.`,
    [
      `두 선분 $BC$, $BD$를 긋자. 지름 $AB$에 대한 원주각은 직각이므로 $\\angle ACB=\\angle ADB=90^\\circ$이다.`,
      `피타고라스 정리에 의하여 $${ol("BC")}=\\sqrt{${d}^{2}-${c}^{2}}=${T(bc)}$, $${ol("BD")}=\\sqrt{${d}^{2}-${e}^{2}}=${T(bd)}$이다.`,
      `$\\angle BCH$와 $\\angle BAD$는 같은 호 $BD$에 대한 원주각이므로 크기가 같다.`,
      `또 $\\angle BHC=\\angle BDA=90^\\circ$이므로 $\\triangle BCH\\sim\\triangle BAD$이다.`,
      `$${ol("BH")}:${ol("BD")}=${ol("BC")}:${ol("BA")}$이므로 $${ol("BH")}=\\dfrac{${T(bd)}\\times${T(bc)}}{${d}}=${T(want)}$이다.`,
    ],
    { fig: spec },
  );
}
export const FOOT_CATALOG = fixedCatalog(FOOT_ROWS, footItem);

type ArcRow = { tag: "ratio" | "cross" | "sum"; a: number; b: number };
const ARC_ROWS: readonly ArcRow[] = [
  { tag: "ratio", a: 32, b: 18 },
  { tag: "ratio", a: 35, b: 22 },
  { tag: "ratio", a: 41, b: 16 },
  { tag: "ratio", a: 30, b: 23 },
  { tag: "cross", a: 77, b: 31 },
  { tag: "cross", a: 85, b: 28 },
  { tag: "cross", a: 99, b: 36 },
  { tag: "cross", a: 94, b: 42 },
  { tag: "sum", a: 31, b: 27 },
  { tag: "sum", a: 32, b: 34 },
  { tag: "sum", a: 36, b: 38 },
  { tag: "sum", a: 28, b: 35 },
];

const xy = (d: number) => polar(1, d);
function crossing(a: XY, b: XY, c: XY, d: XY): XY {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    w = d[0] - c[0],
    z = d[1] - c[1];
  const t = ((c[0] - a[0]) * z - (c[1] - a[1]) * w) / (u * z - v * w);
  return [a[0] + t * u, a[1] + t * v];
}
function arcFig({ tag, a, b }: ArcRow) {
  const O: XY = [0, 0];
  if (tag === "sum") {
    const pts = {
      O,
      A: xy(272 - 2 * a),
      B: xy(272),
      C: xy(272 + 2 * b),
      D: xy(3),
      E: xy(51),
      F: xy(117),
    };
    return circleFig(
      {
        pts,
        segs: ["AD", "DB", "BF", "FC", "AE", "EC"],
        names: "OABCDEF",
        sides: { O: 90, A: 180, B: 270, C: 335, D: 15, E: 60, F: 120 },
        size: 226,
      },
      "A",
    );
  }
  const semi = tag === "ratio",
    x = semi ? 90 : a,
    y = semi ? 90 - a - b : b,
    rot = semi ? b - a : 11;
  const A = xy(270 - x),
    D = xy(270 + x),
    B = xy(90 + y + rot),
    C = xy(90 - y + rot);
  const P = crossing(A, B, D, C),
    E = crossing(A, C, B, D);
  return circleFig(
    {
      pts: { O, A, B, C, D, P, ...(!semi && { E }) },
      segs: semi
        ? ["AD", "AP", "DP", "OB", "OC"]
        : ["AP", "DP", "AE", "EC", "BE", "ED"],
      names: semi ? "OABCDP" : "OABCDEP",
      sides: { A: 205, B: 150, C: 30, D: 330, O: 270, P: 90, E: 90 },
      size: 266,
    },
    "A",
  );
}

function angleProblem(
  key: string,
  tag: string,
  answer: number,
  errors: readonly [string, number][],
  question: string,
  solution: string[],
  drawing?: Drawing,
) {
  const mis = errors.map(([name, v]) => ({
    name,
    x: R(2 * v, 2),
    tex: deg(v),
  }));
  return bw(key, tag, R(answer), mis, mis[0]!.name, question, solution, {
    ansTex: deg(answer),
    ...(drawing && { fig: drawing }),
    opt: { bound: 179 },
  });
}
const arcItem = (row: ArcRow): Built => {
  const { tag, a, b } = row;
  const key = `${tag}|${a}|${b}`;
  const drawing = arcFig(row);
  if (tag === "sum") {
    const n = a + b;
    return angleProblem(
      key,
      tag,
      n,
      [
        ["두 원주각을 더하지 않고 뺌", Math.abs(a - b)],
        ["호의 중심각을 답함", 2 * n],
        ["첫 각만 중심각으로 바꿈", 2 * a + b],
        ["두 번째 각만 중심각으로 바꿈", a + 2 * b],
        ["두 각의 평균을 구함", n / 2],
      ],
      `원 $O$ 위에 여섯 점 $A$, $B$, $C$, $D$, $E$, $F$가 이 순서로 있다. $\\angle ADB=${deg(a)}$, $\\angle BFC=${deg(b)}$일 때, $\\angle AEC$의 크기를 구하시오.`,
      [
        `선분 $BE$를 긋자. 호 $AB$에 대한 원주각이므로 $\\angle AEB=\\angle ADB=${deg(a)}$이다.`,
        `호 $BC$에 대한 원주각이므로 $\\angle BEC=\\angle BFC=${deg(b)}$이다.`,
        `점 $B$가 점 $E$를 포함하지 않는 호 $AC$ 위에 있으므로 $\\angle AEC=\\angle AEB+\\angle BEC=${deg(a)}+${deg(b)}=${deg(n)}$이다.`,
      ],
      drawing,
    );
  }
  const head =
    tag === "ratio"
      ? "지름이 $AD$인 원 $O$의 한 반원 위에 네 점 $A$, $B$, $C$, $D$가 이 순서로 있다."
      : "원 $O$ 위에 네 점 $A$, $B$, $C$, $D$가 이 순서로 있다.";
  const outside =
    "두 현 $AB$, $DC$를 각각 $B$, $C$ 쪽으로 연장하여 만나는 점을 $P$라 하자.";
  if (tag === "ratio") {
    const p = a + b,
      z = 90 - p;
    const core = "중심각을 반으로 두 번 나눔";
    return bw(
      key,
      tag,
      R(z, b),
      [
        { name: core, x: R(2 * z, 2 * p - a) },
        { name: "두 호를 바꾸어 나눔", x: R(b, z) },
        {
          name: "호 BC의 원주각을 중심각으로 잘못 봄",
          x: R(z, 2 * (90 - a) - z),
        },
        {
          name: "호 BC에 대한 중심각과 호 CD에 대한 원주각을 견줌",
          x: R(2 * z, b),
        },
        { name: "호 CD 대신 호 AB로 나눔", x: R(z, a) },
        { name: "두 원주각의 차 대신 합을 씀", x: R(z, p + a) },
        { name: "호 BC의 원주각을 한 번 더 반으로 줄임", x: R(z, 2 * b) },
      ],
      core,
      `${head} ${outside} $\\angle APD=${deg(p)}$, $\\angle AOB=${deg(2 * a)}$일 때, 주어진 반원에서 호 $BC$의 길이는 호 $CD$의 길이의 몇 배인지 구하시오.`,
      [
        `선분 $BD$를 그으면 지름 $AD$에 대한 원주각이므로 $\\angle ABD=90^\\circ$이다.`,
        `$\\angle ABD$는 삼각형 $PBD$의 외각이므로 $\\angle BDC=90^\\circ-${deg(p)}=${deg(z)}$이다.`,
        `$\\angle BDA=\\dfrac{1}{2}\\times${deg(2 * a)}=${deg(a)}$이고 $\\angle CDA=${deg(z)}+${deg(a)}=${deg(z + a)}$이다.`,
        `선분 $AC$를 그으면 지름에 대한 원주각이므로 $\\angle ACD=90^\\circ$이다. 따라서 $\\angle CAD=90^\\circ-${deg(z + a)}=${deg(b)}$이다.`,
        `두 호의 길이의 비는 중심각의 크기의 비와 같고 두 원주각의 크기의 비도 이와 같으므로 호 $BC$의 길이는 호 $CD$의 길이의 $${T(R(z, b))}$배이다.`,
      ],
      { fig: drawing },
    );
  }
  const i = a + b,
    p = a - b;
  return angleProblem(
    key,
    tag,
    b,
    [
      ["두 각을 더해 반으로 나눔", (i + p) / 2],
      ["각의 차를 그대로 답함", i - p],
      ["원 밖의 각만 반으로 나눔", i - p / 2],
      ["두 각의 차를 두 번 이등분함", (i - p) / 4],
      ["원 안의 각만 반으로 나눔", i / 2],
    ],
    `${head} ${outside} 두 현 $AC$, $BD$의 교점을 $E$라 하자. $\\angle AED=${deg(i)}$, $\\angle APD=${deg(p)}$일 때, $\\angle BAC$의 크기를 구하시오.`,
    [
      `$\\angle ABD=x$, $\\angle BAC=y$라 하자.`,
      `삼각형 $ABE$에서 외각의 성질에 의하여 $x+y=${deg(i)}$이다.`,
      `호 $BC$에 대한 원주각의 크기가 같으므로 $\\angle BDP=\\angle BAC=y$이다.`,
      `삼각형 $PBD$에서 외각의 성질에 의하여 $x=${deg(p)}+y$이다.`,
      `두 식에서 $2y=${deg(i)}-${deg(p)}=${deg(2 * b)}$이므로 $y=${deg(b)}$이다.`,
    ],
    drawing,
  );
};
export const ARC_CATALOG = fixedCatalog(ARC_ROWS, arcItem);

export const GAP2_MID_Z: TypeEntry[] = [
  midGapEntry(
    "중3",
    "원주각",
    "M3-155",
    "지름의 두 쪽에 놓인 두 현과 수선의 길이",
    FOOT_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "원주각",
    "M3-156",
    "반원의 두 할선과 두 호의 비 · 원 안팎의 두 각과 같은 호의 원주각",
    ARC_CATALOG.pick,
  ),
];
