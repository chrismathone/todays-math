/** 중3-2 원주각과 원주각의 활용 — 중학 보강 4차 r21 */
import type { TypeEntry } from "../types";
import { mul, type Rad } from "./midD";
import { type Built, fixedCatalog } from "./midKit";
import { deg, fig, ol, R, sqrtQ, leg, div, T, type XY } from "./midV";
import { bw, fit, polar, withCircle } from "./midW";
import { withCircles } from "./midX";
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
    x: R(4 * v, 4),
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

// 접점에서 그은 현이 만드는 각을 다른 꼭짓점의 원주각으로 옮긴다.
function parallelFig(t: number) {
  const A = xy(90 + 2 * t),
    B = xy(90),
    C = xy(270 + 2 * t),
    D = xy(90 - 2 * t);
  const P = crossing(A, C, B, D);
  return circleFig(
    {
      pts: { A, B, C, D, O: [0, 0], X: [-1.28, 1], Y: [1.23, 1], P },
      segs: ["AB", "BC", "CD", "DA", "AO", "OP", "PC", "BP", "PD", "XY"],
      names: "OABCDPX",
      sides: { A: 200, B: 90, C: 20, D: 320, O: 150, P: 270, X: 180 },
      size: 250,
    },
    "A",
  );
}
function innerFig(t: number) {
  const P = xy(2 * t),
    k = 1 / (1 + P[1]);
  const I: XY = [P[0] * k, P[1] * k];
  const spec = fig({
    pts: { A: [-1, 0], B: [1, 0], I, P, O: [0, 0], T: [I[0], 0] },
    segs: ["AO", "OT", "TB", "AP", "PT"],
    names: "OABIPT",
    sides: { A: 180, B: 0, I: 270, P: 45, T: 270, O: 270 },
    size: 231,
  });
  const f = fit(
    withCircles(spec, [
      ["O", "A"],
      ["I", "T"],
    ]),
  ) as Drawing & { points: Record<string, object> };
  for (const k of ["O", "I", "A", "B", "T", "P"])
    f.points[k] = { ...f.points[k], dot: true };
  return f;
}
type TanRow = { tag: "parallel" | "inner"; t: number };
const TAN_ROWS: readonly TanRow[] = [
  { tag: "parallel", t: 55 },
  { tag: "parallel", t: 58 },
  { tag: "parallel", t: 63 },
  { tag: "parallel", t: 67 },
  { tag: "inner", t: 17 },
  { tag: "inner", t: 19 },
  { tag: "inner", t: 23 },
  { tag: "inner", t: 25 },
];
function tangentItem({ tag, t }: TanRow): Built {
  const key = `${tag}|${t}`;
  if (tag === "parallel") {
    const y = 90 - t,
      z = 180 - 2 * t,
      v = 180 - y - z;
    return angleProblem(
      key,
      tag,
      v,
      [
        ["평행선에서 얻은 각을 그대로 교각으로 봄", t],
        ["두 대각선이 이루는 이웃한 각을 답함", 180 - v],
        ["대각선이 접선에 수직이라고 봄", 90],
        ["접선과 현이 이루는 각을 두 배로 봄", 2 * t],
        ["반원에서 구한 각과 접선의 각을 뺌", t - y],
        ["밑각 하나를 답함", z],
      ],
      `지름이 $AC$인 원 $O$ 위에 네 점 $A$, $B$, $C$, $D$가 이 순서로 있다. 점 $B$에서 그은 접선은 변 $AD$와 평행하다. 접선 위에 $\\angle XBA=${deg(t)}$가 되도록 점 $X$를 잡는다. 두 대각선 $AC$, $BD$의 교점을 $P$라 할 때, $\\angle APB$의 크기를 구하시오.`,
      [
        `접선과 현이 이루는 각의 성질에 의하여 $\\angle BCA=${deg(t)}$이다.`,
        `지름 $AC$에 대한 원주각이므로 $\\angle ABC=90^\\circ$이다. 따라서 $\\angle BAC=90^\\circ-${deg(t)}=${deg(y)}$이다.`,
        `두 직선 $BX$, $AD$가 평행하므로 엇각의 크기가 같아 $\\angle BAD=\\angle XBA=${deg(t)}$이다.`,
        `같은 호 $AB$에 대한 원주각이므로 $\\angle ADB=\\angle ACB=${deg(t)}$이다.`,
        `삼각형 $ABD$에서 $\\angle ABD=180^\\circ-2\\times${deg(t)}=${deg(z)}$이다.`,
        `따라서 삼각형 $ABP$에서 $\\angle APB=180^\\circ-${deg(y)}-${deg(z)}=${deg(v)}$이다.`,
      ],
      parallelFig(t),
    );
  }
  const b = 90 - t,
    k = b - t,
    w = 45 + t;
  return angleProblem(
    key,
    tag,
    w,
    [
      ["반원의 원주각을 반으로만 나눔", 45],
      ["다른 밑각을 답함", b],
      ["두 각의 차를 답함", k],
      ["등변삼각형에서 꼭지각을 빼지 않고 반으로 나눔", k / 2],
      ["지름과 소원의 접선을 직각으로 봄", 90],
      ["접선의 각을 반으로 줄임", 45 + t / 2],
    ],
    `지름이 $AB$인 원 $O$의 안쪽에서 원 $I$가 원 $O$와 점 $P$에서 접하고, 두 점 $O$, $B$ 사이의 점 $T$에서 지름 $AB$에 접한다. $\\angle PAB=${deg(t)}$일 때, $\\angle PTB$의 크기를 구하시오.`,
    [
      `두 원이 점 $P$에서 내접하므로 두 중심과 점 $P$는 한 직선 위에 있다. 점 $P$에서 두 원에 그은 공통접선과 직선 $AB$의 교점을 $K$라 하자.`,
      `점 $I$는 선분 $OP$ 위에 있고 $IT$는 $AB$에 수직이므로 $\\angle POB$는 예각이다. 또 $OP$와 $PK$가 수직이므로 $K$는 선분 $OB$를 $B$ 쪽으로 연장한 부분에 있다.`,
      `선분 $BP$를 그으면 지름에 대한 원주각이므로 $\\angle APB=90^\\circ$이고 $\\angle ABP=90^\\circ-${deg(t)}=${deg(b)}$이다.`,
      `원 $O$의 접선과 현 $PB$가 이루는 각은 $\\angle KPB=\\angle PAB=${deg(t)}$이다.`,
      `삼각형 $KPB$에서 외각의 성질에 의하여 $\\angle PKT=${deg(b)}-${deg(t)}=${deg(k)}$이다.`,
      `점 $K$에서 원 $I$에 그은 두 접선의 길이가 같아 $${ol("KP")}=${ol("KT")}$이므로 $\\angle PTB=\\dfrac{180^\\circ-${deg(k)}}{2}=${deg(w)}$이다.`,
    ],
    innerFig(t),
  );
}
export const TAN_CATALOG = fixedCatalog(TAN_ROWS, tangentItem);

const CHAIN_ROWS = [
  [5, 6, 21],
  [5, 6, 23],
  [7, 9, 30],
  [6, 7, 19],
  [8, 9, 14],
] as const;
function chainFig(x: number, y: number) {
  const span = [180 - x, 180 - y, x + y - 180];
  const pts: Record<string, XY> = { P: [0, 0] };
  const sides: Record<string, number> = { P: 188 };
  let start = 8;
  const pairs = [
    ["A", "X", "B", "L"],
    ["C", "Y", "D", "M"],
    ["E", "Z", "F", "N"],
  ] as const;
  for (const [i, [a, b, c, o]] of pairs.entries()) {
    const half = span[i]! / 2,
      mid = start + half;
    pts[o] = polar(1, mid);
    pts[a] = polar(2 * Math.cos((half * Math.PI) / 180), start);
    pts[c] = polar(2 * Math.cos((half * Math.PI) / 180), start + 2 * half);
    pts[b] = polar(2, mid);
    sides[a] = start - 12;
    sides[c] = start + 2 * half + 12;
    sides[b] = mid;
    sides[o] = mid + 90;
    start += 2 * half + span[(i + 2) % 3]!;
  }
  const f = fig({
    pts,
    segs: [
      "PA",
      "AX",
      "XB",
      "BP",
      "PC",
      "CY",
      "YD",
      "DP",
      "PE",
      "EZ",
      "ZF",
      "FP",
    ],
    names: "AXBCYDEZFLMN",
    sides,
    size: 300,
  });
  const s = fit(
    withCircles(f, [
      ["L", "P"],
      ["M", "P"],
      ["N", "P"],
    ]),
  ) as Drawing & { points: Record<string, object> };
  const [dx, dy] = polar(25, 188 - span[1]! / 2);
  s.labels = {
    ...(s.labels as object),
    P: { text: "P", dx, dy: -dy, font_size: 14 },
  };
  for (const n of Object.keys(s.labels as object))
    s.points[n] = { ...s.points[n], dot: true };
  return s;
}
function chainItem([u, v, d]: (typeof CHAIN_ROWS)[number]) {
  const k = d / (v - u),
    x = k * u,
    y = k * v,
    z = 360 - x - y;
  return angleProblem(
    `chain|${x}|${y}`,
    "chain",
    z,
    [
      ["마지막 사각형에서 대각을 그대로 답함", 180 - z],
      ["각 APB와 CPD를 더하지 않고 뺌", 180 - d],
      ["원 L과 원 N에 내접한 사각형을 합동으로 봄", x],
      ["원 M과 원 N에 내접한 사각형을 합동으로 봄", y],
      ["각 APB를 CPD와 같다고 봄", 360 - 2 * y],
      ["각 CPD를 APB와 같다고 봄", 360 - 2 * x],
    ],
    `세 사각형 $PAXB$, $PCYD$, $PEZF$는 각각 서로 다른 세 원 $L$, $M$, $N$에 내접한다. 세 선분 $AD$, $BE$, $CF$는 한 점 $P$에서 만나며 이 점에서 나가는 여섯 반직선은 시계 반대 방향으로 $PA$, $PB$, $PC$, $PD$, $PE$, $PF$의 순서이다. $\\angle AXB:\\angle CYD=${u}:${v}$이고 $\\angle CYD$가 $\\angle AXB$보다 $${deg(d)}$만큼 클 때, $\\angle EZF$의 크기를 구하시오.`,
    [
      `주어진 비에 따라 두 각의 크기를 차례로 $${u}x^\\circ$, $${v}x^\\circ$라 하면 두 각의 차가 $${deg(d)}$이므로 $(${v}-${u})x=${d}$이다. 따라서 $x=${k}$이다.`,
      `그러므로 $\\angle AXB=${deg(x)}$, $\\angle CYD=${deg(y)}$이다.`,
      `원에 내접한 사각형의 두 대각의 크기의 합은 $180^\\circ$이므로 $\\angle APB=180^\\circ-${deg(x)}=${deg(180 - x)}$, $\\angle CPD=180^\\circ-${deg(y)}=${deg(180 - y)}$이다.`,
      `세 점 $A$, $P$, $D$가 한 직선 위에 있으므로 $\\angle BPC=180^\\circ-${deg(180 - x)}-${deg(180 - y)}=${deg(180 - z)}$이다.`,
      `맞꼭지각이므로 $\\angle EPF=\\angle BPC=${deg(180 - z)}$이다. 사각형 $PEZF$는 원 $N$에 내접하므로 $\\angle EZF=180^\\circ-${deg(180 - z)}=${deg(z)}$이다.`,
    ],
    chainFig(x, y),
  );
}
export const CHAIN_CATALOG = fixedCatalog(CHAIN_ROWS, chainItem);

// 넓이를 두 번 주지 않도록 AD, CD는 곱만 준다. 넓이 a√3, AD·CD = 4b.
// AD와 CD의 합의 제곱은 12a이고 곱의 네 배는 16b이므로 3a>4b이면 서로 다른 두 양의 길이가 있다.
const DIAG_ROWS = [
  [5, 1],
  [7, 2],
  [10, 3],
  [9, 1],
  [13, 4],
  [16, 5],
] as const;
function diagItem([a, b]: (typeof DIAG_ROWS)[number]) {
  const t = a - b,
    square = 12 * t;
  const core = "내접사각형의 두 대각이 같다고 보아 ABC를 정삼각형으로 풂";
  const area = (k: number) => T(R(k, 1, 3));
  return bw(
    `diag|${b / a}`,
    "diag",
    sqrtQ(square),
    [
      { name: core, x: sqrtQ(4 * t) },
      { name: "삼각형 ABC의 넓이에서 2로 나누지 않음", x: sqrtQ(square, 2) },
      {
        name: "삼각형 ACD의 넓이에서 2로 나누지 않음",
        x: sqrtQ(12 * (a - 2 * b)),
      },
      { name: "밑변의 절반인 AH의 길이를 답함", x: sqrtQ(square, 4) },
      { name: "사각형 전체를 삼각형 ABC의 넓이로 봄", x: sqrtQ(12 * a) },
    ],
    core,
    `원에 내접하는 사각형 $ABCD$에서 $${ol("AB")}=${ol("BC")}$, $\\angle ADC=60^\\circ$, $${ol("AD")}\\times${ol("CD")}=${4 * b}$이다. 사각형 $ABCD$의 넓이가 $${area(a)}$일 때, 대각선 $AC$의 길이를 구하시오.`,
    [
      `대각선 $AC$를 긋자. 원에 내접한 사각형의 두 대각의 크기의 합은 $180^\\circ$이므로 $\\angle ABC=180^\\circ-60^\\circ=120^\\circ$이다.`,
      `삼각형 $ACD$의 넓이는 $\\dfrac{1}{2}\\times${ol("AD")}\\times${ol("CD")}\\times\\sin 60^\\circ=\\dfrac{1}{2}\\times${4 * b}\\times\\dfrac{\\sqrt{3}}{2}=${area(b)}$이다.`,
      `따라서 삼각형 $ABC$의 넓이는 $${area(a)}-${area(b)}=${area(t)}$이다.`,
      `점 $B$에서 대각선 $AC$에 내린 수선의 발을 $H$라 하자. 이등변삼각형 $ABC$에서 $${ol("AC")}=x$라 하면 $${ol("AH")}=\\dfrac{x}{2}$이고 $\\angle BAH=\\dfrac{180^\\circ-120^\\circ}{2}=30^\\circ$이다.`,
      `직각삼각형 $ABH$에서 $${ol("BH")}=${ol("AH")}\\times\\tan 30^\\circ=\\dfrac{\\sqrt{3}}{6}x$이다.`,
      `삼각형 $ABC$의 넓이로부터 $\\dfrac{1}{2}\\times x\\times\\dfrac{\\sqrt{3}}{6}x=${area(t)}$이므로 $x^2=${square}$이다.`,
      `길이는 양수이므로 $${ol("AC")}=${T(sqrtQ(square))}$이다.`,
    ],
  );
}
export const DIAG_CATALOG = fixedCatalog(DIAG_ROWS, diagItem);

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
  midGapEntry(
    "중3",
    "원주각의 활용",
    "M3-157",
    "접선에 평행한 변과 대각선의 교각 · 두 접점을 잇는 현과 지름의 교각",
    TAN_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "원주각의 활용",
    "M3-158",
    "한 점을 지나는 세 원과 세 내접사각형의 대각",
    CHAIN_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "원주각의 활용",
    "M3-159",
    "내접사각형의 대각과 넓이로 구하는 대각선의 길이",
    DIAG_CATALOG.pick,
  ),
];
