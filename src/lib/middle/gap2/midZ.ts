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

// 한 행은 검토서의 한 발문이다. 같은 조건에서 묻는 양이 달라지면 오답도 따로 계산한다.
type Mistakes = readonly (readonly [string, number])[];
function question(
  id: number,
  tag: string,
  answer: number,
  errors: Mistakes,
  content: string,
  solution: string[],
  drawing?: Drawing,
  unit: "각" | "길이" | "호" = "각",
  difficulty: "기본" | "응용" = "응용",
) {
  const tex = (v: number) =>
    unit === "각" ? deg(v) : unit === "호" ? `${v}\\pi` : String(v);
  const mis = errors.map(([name, v]) => ({
    name,
    x: R(v),
    tex: tex(v),
  }));
  return bw(`r21|${id}`, tag, R(answer), mis, mis[0]!.name, content, solution, {
    ansTex: tex(answer),
    difficulty,
    ...(drawing && { fig: drawing }),
  });
}
const FOOT_ROWS = [
  [6, 25, 20, 15],
  [5, 65, 52, 25],
  [3, 85, 51, 36],
  [1, 65, 25, 52],
  [2, 85, 75, 51],
  [4, 65, 39, 25],
] as const;
function footItem([id, d, c, e]: (typeof FOOT_ROWS)[number]): Built {
  const same = id === 5,
    diam = id === 6;
  const bc = leg(R(d), R(c)),
    bd = leg(R(d), R(e));
  const product = (p: Rad, q: Rad) => div(mul(p, q), R(d));
  const want = product(bc, bd);
  const point = (k: number, sign: number): XY => [
    (k * k) / d,
    (sign * k * Math.sqrt(d * d - k * k)) / d,
  ];
  const C = point(c, 1),
    D = point(e, same ? 1 : -1);
  const u = D[0] - C[0],
    v = D[1] - C[1];
  const t = ((d - C[0]) * u - C[1] * v) / (u * u + v * v);
  const spec = circleFig(
    {
      pts: diam
        ? {
            A: [16, 12],
            B: [9, -12],
            O: [12.5, 0],
            C: [0, 0],
            H: [9, 0],
            D: [25, 0],
          }
        : same
          ? { A: [0, 0], B: [d, 0], C, D, O: [d / 2, 0] }
          : {
              O: [d / 2, 0],
              A: [0, 0],
              B: [d, 0],
              C,
              D,
              H: [C[0] + t * u, C[1] + t * v],
            },
      segs: diam
        ? ["AH", "HO", "OB", "AC", "CH", "HD", "DB", "CB", "HB"]
        : same
          ? ["AB", "AC", "AD", "DC"]
          : ["AB", "AC", "AD", "CH", "HD", "BH"],
      names: diam ? "OABCDH" : same ? "ABCD" : "ABCDH",
      sides: diam
        ? { A: 75, B: 260, C: 180, D: 0, O: 270 }
        : same
          ? { A: 180, D: 145, C: 65, B: 0 }
          : { A: 180, B: 0, O: 90, C: 90, D: 270, H: 180 },
      rights: same ? [] : diam ? [["B", "H", "C"]] : [["C", "H", "B"]],
      size: 224,
    },
    "A",
  );

  if (diam)
    spec.labels = {
      ...(spec.labels as object),
      H: { text: "H", dx: -12, dy: -14 },
      O: { text: "O", dx: 13, dy: -13 },
    };
  const lead = `원의 지름 $AB$의 길이가 $${d}$이다. 직선 $AB$의 서로 다른 쪽에 있는 원 위의 두 점 $C$, $D$에 대하여`;
  const drop = "점 $B$에서 현 $CD$에 내린 수선의 발을 $H$라 하자.";
  const right = `두 선분 $BC$, $BD$를 긋자. 지름 $AB$에 대한 원주각은 직각이므로 $\\angle ACB=\\angle ADB=90^\\circ$이다.`;
  const sim = [
    `호 $BD$에 대한 원주각이므로 $\\angle BCD=\\angle BAD$이다. 같은 방법으로 호 $BC$에 대하여 $\\angle BDC=\\angle BAC$이다.`,
    `두 각이 모두 예각이므로 $H$는 $C$와 $D$ 사이에 있다. 따라서 $\\angle BCH=\\angle BCD=\\angle BAD$이다.`,
    `또 $\\angle BHC=\\angle BDA=90^\\circ$이므로 $\\triangle BCH\\sim\\triangle BAD$이다.`,
  ];
  if (id === 1) {
    spec.labels = {
      ...(spec.labels as object),
      H: { text: "H", dx: -15, dy: 0, font_size: 16 },
    };
    return question(
      id,
      "역산",
      e,
      [
        ["BD에서 멈춤", 39],
        ["DH를 답함", 48],
        ["AC와 AD가 같다고 봄", 25],
        ["BH를 그대로 답함", 36],
      ],
      `${lead} $${ol("AC")}=25$이다. ${drop} $${ol("BH")}=36$일 때, 선분 $AD$의 길이를 구하시오.`,
      [
        right,
        `피타고라스 정리에 의하여 $${ol("BC")}=\\sqrt{65^2-25^2}=60$이다.`,
        ...sim,
        `$${ol("BH")}:${ol("BD")}=${ol("BC")}:${ol("BA")}$이므로 $36:${ol("BD")}=60:65$에서 $${ol("BD")}=39$이다.`,
        `따라서 직각삼각형 $ADB$에서 $${ol("AD")}=\\sqrt{65^2-39^2}=52$이다.`,
      ],
      spec,
      "길이",
    );
  }
  if (same)
    return question(
      id,
      "연장선",
      33,
      [
        ["현 대신 BH를 구함", 36],
        ["BC에서 CH를 뺌", 24],
        ["BC에서 멈춤", 39],
        ["DH를 현으로 봄", 48],
      ],
      `지름이 $AB$인 원의 한 반원 위에 네 점 $A$, $D$, $C$, $B$가 이 순서로 있다. $${ol("AB")}=65$, $${ol("AC")}=52$, $${ol("AD")}=25$일 때, 현 $CD$의 길이를 구하시오.`,
      [
        right,
        `피타고라스 정리에 의하여 $${ol("BC")}=\\sqrt{65^2-52^2}=39$, $${ol("BD")}=\\sqrt{65^2-25^2}=60$이다.`,
        `점 $B$에서 직선 $CD$에 내린 수선의 발을 $H$라 하자. 호 $BC$에 대한 원주각 $\\angle BDC=\\angle BAC$는 예각이다.`,
        `두 점 $A$, $C$에서 보는 두 호 $BD$의 중심각의 합이 $360^\\circ$이므로 $\\angle BCD$는 예각 $\\angle BAD$와 합이 $180^\\circ$이다. 따라서 $D$, $C$, $H$가 이 순서로 놓인다.`,
        `그러므로 $\\angle BCH=\\angle BAD$이고 $\\angle BHC=\\angle BDA=90^\\circ$이므로 $\\triangle BCH\\sim\\triangle BAD$이다.`,
        `따라서 $${ol("CH")}=\\dfrac{39\\times25}{65}=15$이다.`,
        `또 $\\angle BDH=\\angle BAC$, $\\angle BHD=\\angle BCA=90^\\circ$이므로 $\\triangle BDH\\sim\\triangle BAC$이다.`,
        `따라서 $${ol("DH")}=\\dfrac{60\\times52}{65}=48$이므로 $${ol("CD")}=48-15=33$이다.`,
      ],
      spec,
      "길이",
    );
  if (diam)
    return question(
      id,
      "두 지름",
      20,
      [
        ["BC를 답함", 15],
        ["높이를 답함", 12],
        ["HD를 답함", 16],
        ["CH를 두 배 함", 18],
      ],
      `원 $O$의 서로 다른 두 지름 $AB$, $CD$에 대하여 ${drop} $${ol("CH")}=9$, $${ol("HD")}=16$일 때, 현 $AC$의 길이를 구하시오.`,
      [
        `지름 $CD$에 대한 원주각이므로 $\\angle CBD=90^\\circ$이고 $${ol("CD")}=9+16=25$이다.`,
        `호 $BC$에 대한 원주각이므로 $\\angle BDC=\\angle BAC$이고, 지름 $AB$에 대한 원주각 $\\angle ACB$는 직각이다.`,
        `$\\angle BDH=\\angle BDC$이고 $\\angle BHD=90^\\circ$이므로 $\\triangle BDH\\sim\\triangle CDB$이다.`,
        `$${ol("BD")}:${ol("CD")}=${ol("HD")}:${ol("BD")}$이므로 $${ol("BD")}^2=16\\times25=400$에서 $${ol("BD")}=20$이다.`,
        `사각형 $ACBD$의 두 대각선은 지름이므로 서로를 이등분한다. 따라서 이 사각형은 평행사변형이고 서로 마주 보는 변의 길이가 같아 $${ol("AC")}=${ol("BD")}=20$이다.`,
      ],
      spec,
      "길이",
    );
  const core = "BD 대신 AD를 닮음비에 넣음";
  return bw(
    `foot|${Math.min(c, e) / d}|${Math.max(c, e) / d}`,
    "foot",
    want,
    [
      { name: core, x: product(bc, R(e)) },
      c === 75
        ? { name: "BD에서 BC를 뺌", x: R(28) }
        : { name: "BC 대신 AC를 씀", x: product(R(c), bd) },
      {
        name: "CD 대신 AB에 내린 삼각형 ABC의 높이를 구함",
        x: product(bc, R(c)),
      },
      { name: "BC와 BD가 같다고 보아 BC²/AB를 구함", x: product(bc, bc) },
    ],
    core,
    `원의 지름 $AB$의 길이가 $${d}$이다. 직선 $AB$의 서로 다른 쪽에 있는 원 위의 두 점 $C$, $D$에 대하여 $${ol("AC")}=${c}$, $${ol("AD")}=${e}$이다. 점 $B$에서 현 $CD$에 내린 수선의 발을 $H$라 할 때, 선분 $BH$의 길이를 구하시오.`,
    [
      `두 선분 $BC$, $BD$를 긋자. 지름 $AB$에 대한 원주각은 직각이므로 $\\angle ACB=\\angle ADB=90^\\circ$이다.`,
      `피타고라스 정리에 의하여 $${ol("BC")}=\\sqrt{${d}^{2}-${c}^{2}}=${T(bc)}$, $${ol("BD")}=\\sqrt{${d}^{2}-${e}^{2}}=${T(bd)}$이다.`,
      ...sim,
      `$${ol("BH")}:${ol("BD")}=${ol("BC")}:${ol("BA")}$이므로 $${ol("BH")}=\\dfrac{${T(bd)}\\times${T(bc)}}{${d}}=${T(want)}$이다.`,
    ],
    { fig: spec },
  );
}
export const FOOT_CATALOG = fixedCatalog(FOOT_ROWS, footItem);

const xy = (d: number) => polar(1, d);
function crossing(a: XY, b: XY, c: XY, d: XY): XY {
  const u = b[0] - a[0],
    v = b[1] - a[1],
    w = d[0] - c[0],
    z = d[1] - c[1];
  const t = ((c[0] - a[0]) * z - (c[1] - a[1]) * w) / (u * z - v * w);
  return [a[0] + t * u, a[1] + t * v];
}

const ARC_ROWS = [10, 11, 13, 17, 8, 12, 15, 16, 14, 18, 7, 9] as const;
function arcItem(id: (typeof ARC_ROWS)[number]): Built {
  const O: XY = [0, 0];
  if ([8, 11, 14, 18].includes(id)) {
    const [a, b] =
      id === 8
        ? [29, 47]
        : id === 11
          ? [28, 35]
          : id === 14
            ? [49, 35]
            : [54, 68];
    const n = a + b;
    const A = xy(270 - 2 * a),
      B = xy(270),
      C = xy(270 + 2 * b);
    const inside = id === 8,
      outside = id === 18;
    const D = xy(outside ? 80 : 26),
      E = xy(inside ? 270 + b : outside ? 130 : 80),
      F = xy(outside ? 270 + b : 130);
    const spec = circleFig(
      {
        pts: { O, A, B, C, D, F, ...(!outside && { E }) },
        segs: [
          "AD",
          "DB",
          "BF",
          "FC",
          ...(outside ? ["AC"] : ["AE", "EC"]),
          ...(id === 14 ? ["OB", "OC"] : outside ? ["OA", "OC"] : []),
        ],
        names:
          id === 14 || outside ? (outside ? "OABCDF" : "OABCDEF") : "ABCDEF",
        sides: {
          O: 90,
          A: 180,
          B: 270,
          C: 335,
          D: outside ? 90 : 20,
          E: 85,
          F: outside ? 345 : 125,
        },
        size: 226,
      },
      "A",
    );
    if (inside)
      spec.labels = {
        ...(spec.labels as object),
        E: { text: "E", dx: 14, dy: 13 },
      };
    if (outside)
      spec.labels = {
        ...(spec.labels as object),
        C: { text: "C", dx: 15, dy: -12 },
        F: { text: "F", dx: 16, dy: 4 },
        D: { text: "D", dx: 0, dy: -14 },
      };
    const order = inside
      ? "A,B,E,C,D,F"
      : outside
        ? "A,B,F,C,D"
        : "A,B,C,D,E,F";
    const head = `원${id === 14 || outside ? " $O$" : ""} 위의 ${outside ? "다섯" : "여섯"} 점은 ${order
      .split(",")
      .map((v) => `$${v}$`)
      .join(", ")}의 순서로 놓여 있다.`;
    if (id === 14)
      return question(
        id,
        "호의 분할",
        2 * b,
        [
          ["호 BC의 원주각에서 멈춤", b],
          ["호 AB의 원주각을 답함", a],
          ["전체 원주각을 답함", n],
          ["비를 뒤집음", 2 * a],
        ],
        `${head} $\\angle ADB:\\angle BFC=7:5$, $\\angle AEC=84^\\circ$일 때, $\\angle BOC$의 크기를 구하시오.`,
        [
          `선분 $BE$를 그으면 같은 호 $AB$, $BC$에 대한 원주각이므로 $\\angle AEB=\\angle ADB$, $\\angle BEC=\\angle BFC$이다.`,
          `따라서 $\\angle AEB:\\angle BEC=7:5$이고 두 각의 합은 $84^\\circ$이므로 $\\angle BEC=84^\\circ\\times\\dfrac{5}{12}=35^\\circ$이다.`,
          `같은 호 $BC$에 대한 중심각은 원주각의 두 배이므로 $\\angle BOC=2\\times35^\\circ=70^\\circ$이다.`,
        ],
        spec,
      );
    const given = `${head} $\\angle ADB=${deg(a)}$, $\\angle BFC=${deg(outside ? 180 - b : b)}$일 때,`;
    if (outside)
      return question(
        id,
        "작은 중심각",
        360 - 2 * n,
        [
          ["주어진 각에서 멈춤", 112],
          ["호 BC만 두 배 함", 2 * b],
          ["호 AB만 두 배 함", 2 * a],
          ["54도와 68도를 더함", n],
        ],
        `${given} $180^\\circ$보다 작은 $\\angle AOC$의 크기를 구하시오.`,
        [
          `같은 호 $AB$에 대한 원주각이므로 $\\angle ACB=\\angle ADB=54^\\circ$이다.`,
          `두 점 $A$, $F$에서 보는 두 호 $BC$의 중심각의 합이 $360^\\circ$이므로 $\\angle BAC=180^\\circ-112^\\circ=68^\\circ$이다.`,
          `삼각형 $ABC$에서 $\\angle ABC=180^\\circ-54^\\circ-68^\\circ=58^\\circ$이다.`,
          `점 $B$를 지나지 않는 호 $AC$에 대한 중심각은 원주각의 두 배이므로 $\\angle AOC=2\\times58^\\circ=116^\\circ$이다.`,
        ],
        spec,
      );
    if (inside)
      return question(
        id,
        "반대 호",
        180 - n,
        [
          ["두 각을 그대로 더함", n],
          ["큰 각의 두 배에서 작은 각을 뺀 값의 보각", 180 - 2 * b + a],
          ["작은 각을 두 배 한 값의 보각", 180 - 2 * a],
          ["차의 보각", 180 - b + a],
        ],
        `${given} $\\angle AEC$의 크기를 구하시오.`,
        [
          `선분 $AF$를 긋자. 호 $AB$에 대한 원주각이므로 $\\angle AFB=\\angle ADB=29^\\circ$이다.`,
          `따라서 $\\angle AFC=29^\\circ+47^\\circ=76^\\circ$이다.`,
          `두 점 $E$, $F$가 현 $AC$의 서로 다른 쪽에 있으므로 두 원주각에 대응하는 호의 중심각의 합은 $360^\\circ$이다.`,
          `따라서 $\\angle AEC=180^\\circ-76^\\circ=104^\\circ$이다.`,
        ],
        spec,
      );
    return question(
      id,
      "원주각의 합",
      n,
      [
        ["큰 각을 두 배 한 뒤 작은 각을 뺌", 2 * b - a],
        ["호 AB의 중심각", 2 * a],
        ["호 BC의 중심각", 2 * b],
        ["다른 쪽 호의 원주각", 180 - n],
      ],
      `${given} $\\angle AEC$의 크기를 구하시오.`,
      [
        `선분 $BE$를 긋자. 같은 호 $AB$에 대한 원주각이므로 $\\angle AEB=\\angle ADB=28^\\circ$이다.`,
        `같은 호 $BC$에 대한 원주각이므로 $\\angle BEC=\\angle BFC=35^\\circ$이다.`,
        `따라서 $\\angle AEC=28^\\circ+35^\\circ=63^\\circ$이다.`,
      ],
      spec,
      "각",
      "기본",
    );
  }
  const semi = [9, 13, 15, 16].includes(id);
  // 호 AB, BC, CD의 중심각으로 점의 순서와 두 할선의 교점을 복원한다.
  const arcs: Record<number, [number, number, number]> = {
    7: [60, 74, 68],
    9: [72, 48, 60],
    10: [60, 76, 52],
    12: [70, 76, 58],
    13: [60, 74, 46],
    15: [68, 70, 42],
    16: [68, 64, 48],
    17: [94, 68, 54],
  };
  const [ab, bc, cd] = arcs[id]!;
  const x = (360 - ab - bc - cd) / 2,
    y = bc / 2,
    rot = 180 - x - y - ab;
  const A = xy(270 - x),
    D = xy(270 + x),
    B = xy(90 + y + rot),
    C = xy(90 - y + rot);
  const P = crossing(A, B, D, C),
    E = crossing(A, C, B, D);
  const spec = circleFig(
    {
      pts: { O, A, B, C, D, P, ...(!semi && { E }) },
      segs: semi
        ? ["AD", "AP", "DP", "OB", "OC"]
        : ["AP", "DP", "AE", "EC", "BE", "ED"],
      names: semi ? "OABCDP" : "ABCDEP",
      sides: { A: 205, B: 150, C: 30, D: 330, O: 270, P: 90, E: 90 },
      size: 266,
    },
    "A",
  );
  if (!semi)
    spec.labels = {
      ...(spec.labels as object),
      E: { text: "E", dx: 0, dy: -19 },
    };
  const ext =
    "두 현 $AB$, $DC$를 각각 $B$, $C$ 쪽으로 연장한 두 반직선의 교점을 $P$라 하자.";
  const head = semi
    ? `${id === 16 ? "반지름의 길이가 $15$이고 지름" : "지름"}이 $AD$인 원 $O$의 한 반원 위에 두 점 $B$, $C$가 $A$에서 $D$까지 이 순서로 있다. ${ext}`
    : `${id === 12 ? "반지름의 길이가 $90$인 원" : "원"} 위의 네 점 $A$, $B$, $C$, $D$에 대하여 ${ext} 두 현 $AC$, $BD$의 교점을 $E$라 하자.`;
  if (semi) {
    const semiProof = [
      `선분 $BD$를 긋자. 지름에 대한 원주각이므로 $\\angle ABD=90^\\circ$이다.`,
      `삼각형 $PBD$에서 외각의 성질에 의하여 $\\angle APD+\\angle BDC=90^\\circ$이다.`,
    ];
    const ratio = (u: number, v: number) =>
      `주어진 반원에서 호 $BC$와 호 $CD$의 길이의 비가 $${u}:${v}$`;
    if (id === 9)
      return question(
        id,
        "호에서 외각",
        x - y,
        [
          ["호 CD의 원주각", 30],
          ["나머지를 반으로 나눔", 54],
          ["호 BC의 중심각", bc],
          ["비를 뒤집음", 60],
        ],
        `${head} $\\angle AOB=72^\\circ$이고 ${ratio(4, 5)}일 때, $\\angle APD$의 크기를 구하시오.`,
        [
          `$\\angle BOC+\\angle COD=180^\\circ-72^\\circ=108^\\circ$이고 호의 길이의 비는 중심각의 크기의 비와 같다.`,
          `따라서 $\\angle BOC=108^\\circ\\times\\dfrac{4}{9}=48^\\circ$이므로 호 $BC$에 대한 원주각 $\\angle BDC=24^\\circ$이다.`,
          ...semiProof,
          `그러므로 $\\angle APD=90^\\circ-24^\\circ=66^\\circ$이다.`,
        ],
        spec,
      );
    if (id === 15)
      return question(
        id,
        "외각에서 중심각",
        ab,
        [
          ["CD의 비를 4/5로 봄", 54],
          ["CD의 비를 2/5로 봄", 82],
          ["호 BC의 중심각", bc],
          ["호 CD의 중심각", cd],
        ],
        `${head} $\\angle APD=55^\\circ$이고 ${ratio(5, 3)}일 때, $\\angle AOB$의 크기를 구하시오.`,
        [
          ...semiProof,
          `따라서 $\\angle BDC=90^\\circ-55^\\circ=35^\\circ$이고 같은 호에 대한 중심각은 $\\angle BOC=70^\\circ$이다.`,
          `두 호의 길이의 비는 중심각의 크기의 비와 같으므로 $\\angle COD=70^\\circ\\times\\dfrac{3}{5}=42^\\circ$이다.`,
          `따라서 $\\angle AOB=180^\\circ-70^\\circ-42^\\circ=68^\\circ$이다.`,
        ],
        spec,
      );
    if (id === 16)
      return question(
        id,
        "호의 길이",
        x - y,
        [
          ["호 BC의 중심각", bc],
          ["AB를 BC로 봄", 56],
          ["호 CD의 중심각을 반으로 줄임", 46],
          ["호 BC의 중심각을 두 번 반으로 줄임", 74],
        ],
        `${head} $\\angle AOB=68^\\circ$이고 주어진 반원에서 호 $CD$의 길이가 $4\\pi$일 때, $\\angle APD$의 크기를 구하시오.`,
        [
          `원의 둘레가 $30\\pi$이므로 $\\angle COD=360^\\circ\\times\\dfrac{4}{30}=48^\\circ$이다.`,
          `따라서 $\\angle BOC=180^\\circ-68^\\circ-48^\\circ=64^\\circ$이고 호 $BC$에 대한 원주각 $\\angle BDC=32^\\circ$이다.`,
          ...semiProof,
          `그러므로 $\\angle APD=90^\\circ-32^\\circ=58^\\circ$이다.`,
        ],
        spec,
      );
    const a = ab / 2,
      b = cd / 2,
      p = x - y,
      z = y;
    const core = "각 AOB를 두 번 반으로 줄인 뒤 호 CD를 다시 구함";
    return bw(
      "ratio|37|23",
      "ratio",
      R(z, b),
      [
        { name: core, x: R(2 * z, 2 * p - a) },
        { name: "두 호를 바꾸어 나눔", x: R(b, z) },
        {
          name: "각 BDC를 반으로 줄이고 각 CAD를 다시 계산함",
          x: R(z, 2 * (90 - a) - z),
        },
        {
          name: "호 BC에 대한 중심각과 호 CD에 대한 원주각을 견줌",
          x: R(2 * z, b),
        },
        { name: "호 CD 대신 호 AB로 나눔", x: R(z, a) },
        { name: "각 CDA를 각 BDC에서 각 BDA를 뺀 값으로 봄", x: R(z, p + a) },
        { name: "호 BC의 원주각을 한 번 더 반으로 줄임", x: R(z, 2 * b) },
      ],
      core,
      `${head} $\\angle APD=${deg(p)}$, $\\angle AOB=${deg(2 * a)}$일 때, 주어진 반원에서 호 $BC$의 길이는 호 $CD$의 길이의 몇 배인지 구하시오.`,
      [
        `선분 $BD$를 그으면 지름 $AD$에 대한 원주각이므로 $\\angle ABD=90^\\circ$이다.`,
        `$\\angle ABD$는 삼각형 $PBD$의 외각이므로 $\\angle BDC=90^\\circ-${deg(p)}=${deg(z)}$이다.`,
        `$\\angle BDA=\\dfrac{1}{2}\\times${deg(2 * a)}=${deg(a)}$이고 $\\angle CDA=${deg(z)}+${deg(a)}=${deg(z + a)}$이다.`,
        `선분 $AC$를 그으면 지름에 대한 원주각이므로 $\\angle ACD=90^\\circ$이다. 따라서 $\\angle CAD=90^\\circ-${deg(z + a)}=${deg(b)}$이다.`,
        `호 $BC$, $CD$에 대한 원주각은 각각 $\\angle BDC$, $\\angle CAD$이다. 따라서 호의 길이의 비는 $37:23$이므로 호 $BC$의 길이는 호 $CD$의 길이의 $${T(R(z, b))}$배이다.`,
      ],
      { fig: spec },
    );
  }

  const eq = [
    `$\\angle ABD=x$, $\\angle BAC=y$라 하자. 삼각형 $ABE$에서 외각의 성질에 의하여 $\\angle AED=x+y$이다.`,
    `호 $BC$에 대한 원주각이므로 $\\angle BDP=\\angle BAC=y$이다.`,
    `삼각형 $PBD$에서 외각의 성질에 의하여 $x=\\angle APD+y$이다.`,
  ];
  if (id === 7)
    return question(
      id,
      "밖의 각",
      x - y,
      [
        ["직각에서 y를 뺌", 53],
        ["한 번만 뺌", 79],
        ["호 BC의 중심각", 74],
        ["안쪽 각을 이등분함", 58],
      ],
      `${head} $\\angle AED=116^\\circ$, $\\angle BAC=37^\\circ$일 때, $\\angle APD$의 크기를 구하시오.`,
      [
        ...eq,
        `$x+37^\\circ=116^\\circ$에서 $x=79^\\circ$이므로 $\\angle APD=79^\\circ-37^\\circ=42^\\circ$이다.`,
      ],
      spec,
    );
  if (id === 12)
    return question(
      id,
      "긴 호",
      180 - x,
      [
        ["반대 호를 구함", x],
        ["원주각을 중심각으로 씀", 141],
        ["교각에서 바깥 각의 반을 뺀 값을 중심각으로 씀", 132],
        ["안의 각만 중심각으로 씀", 122],
      ],
      `${head} $\\angle AED=116^\\circ$, $\\angle APD=40^\\circ$일 때, 점 $B$를 지나는 호 $AD$의 길이를 구하시오.`,
      [
        ...eq,
        `두 식 $x+y=116^\\circ$, $x-y=40^\\circ$를 더하면 $2x=156^\\circ$이다.`,
        `점 $B$를 지나지 않는 호 $AD$의 중심각은 $2x$이므로 점 $B$를 지나는 호 $AD$의 중심각은 $360^\\circ-156^\\circ=204^\\circ$이다.`,
        `따라서 구하는 길이는 $2\\pi\\times90\\times\\dfrac{204}{360}=102\\pi$이다.`,
      ],
      spec,
      "호",
    );
  if (id === 17)
    return question(
      id,
      "안의 이웃각",
      y + cd / 2,
      [
        ["y를 두 번 이등분함", 44],
        ["바깥 각을 y로 씀", 65],
        ["x에서 멈춤", 72],
        ["바깥 각을 빼지 않음", 80],
      ],
      `${head} $\\angle AEB=74^\\circ$, $\\angle APD=38^\\circ$, $\\angle CAD=27^\\circ$일 때, $\\angle BAD$의 크기를 구하시오.`,
      [
        `세 점 $B$, $E$, $D$가 한 직선 위에 있으므로 $\\angle AED=180^\\circ-74^\\circ=106^\\circ$이다.`,
        ...eq,
        `$x+y=106^\\circ$, $x-y=38^\\circ$에서 $2y=68^\\circ$이므로 $y=34^\\circ$이다.`,
        `따라서 $\\angle BAD=\\angle BAC+\\angle CAD=34^\\circ+27^\\circ=61^\\circ$이다.`,
      ],
      spec,
    );
  return question(
    id,
    "안팎 두 각",
    y,
    [
      ["교각을 두 번 반으로 줄임", 31],
      ["호 AD를 반원으로 봄", 42],
      ["교각의 절반을 답함", 62],
      ["교각에서 바깥 각의 1.5배를 뺌", 52],
    ],
    `${head} $\\angle AED=124^\\circ$, $\\angle APD=48^\\circ$일 때, $\\angle BAC$의 크기를 구하시오.`,
    [
      ...eq,
      `$x+y=124^\\circ$, $x-y=48^\\circ$에서 두 식을 빼면 $2y=124^\\circ-48^\\circ=76^\\circ$이므로 $y=38^\\circ$이다.`,
    ],
    spec,
  );
}
export const ARC_CATALOG = fixedCatalog(ARC_ROWS, arcItem);
function parallelFig(t: number, id: number) {
  const A = xy(90 + 2 * t),
    B = xy(90),
    C = xy(270 + 2 * t),
    D = xy(90 - 2 * t);
  const P = crossing(A, C, B, D);
  return circleFig(
    {
      pts: {
        A,
        B,
        C,
        D,
        O: [0, 0],
        X: [id === 23 ? 1.28 : -1.28, 1],
        Y: [id === 23 ? -1.23 : 1.23, 1],
        P,
      },
      segs: ["AB", "BC", "CD", "DA", "AO", "OP", "PC", "BP", "PD", "XY"],
      names: id === 21 ? "ABCDP" : "ABCDPX",
      sides: {
        A: 200,
        B: 90,
        C: 20,
        D: 320,
        O: 150,
        P: 270,
        X: id === 23 ? 0 : 180,
      },
      size: 250,
    },
    "A",
  );
}
function innerFig(t: number, id: number) {
  const P = xy(2 * t),
    k = 1 / (1 + P[1]);
  const I: XY = [P[0] * k, P[1] * k];
  const spec = fig({
    pts: { A: [-1, 0], B: [1, 0], I, P, O: [0, 0], T: [I[0], 0] },
    segs: [
      "AO",
      "OT",
      "TB",
      ...(id === 25 ? [] : ["AP"]),
      ...(id === 26 ? [] : ["PT"]),
      ...([22, 25, 26].includes(id) ? ["OI", "IP", "IT"] : []),
    ],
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
  for (const k of Object.keys(f.labels as object))
    f.points[k] = { ...f.points[k], dot: true };
  if (id !== 19)
    f.labels = {
      ...(f.labels as object),
      I: {
        text: "I",
        dx: id === 26 ? 14 : id === 25 ? -15 : -11,
        dy: id === 26 ? 3 : id === 25 ? 0 : -11,
        font_size: 16,
      },
    };
  return f;
}

const TAN_ROWS = [
  [25, 24],
  [26, 15],
  [19, 17],
  [22, 28],
  [23, 54],
  [20, 58],
  [21, 64],
  [24, 67],
] as const;
function tangentItem([id, t]: (typeof TAN_ROWS)[number]): Built {
  if ([20, 21, 23, 24].includes(id)) {
    const f = parallelFig(t, id),
      p = 3 * t - 90;
    const head =
      "지름이 $AC$인 원 위에 네 점 $A$, $B$, $C$, $D$가 이 순서로 있다. 점 $B$에서 그은 접선은 현 $AD$와 평행하다. 두 현 $AC$, $BD$의 교점을 $P$라 하자.";
    const acute = `지름 $AC$에 대한 원주각 $\\angle ABC$는 직각이므로 $\\angle BCA$는 예각이다.`;
    if (id === 21)
      return question(
        id,
        "접선의 각 역산",
        t,
        [
          ["교각의 절반", p / 2],
          ["이웃각으로 계산", (270 - p) / 3],
          ["교각을 세 몫으로 나누어 둘을 취함", (2 * p) / 3],
          ["이웃각을 답함", 180 - p],
        ],
        `${head} $\\angle APB=102^\\circ$일 때, 이 접선과 현 $BA$가 이루는 예각의 크기를 구하시오.`,
        [
          `${acute} 접선과 현 $BA$가 이루는 두 각 중 예각의 크기를 $x$라 하면 접선과 현이 이루는 각의 성질에 의하여 $\\angle BCA=x$이다.`,
          `직각삼각형 $ABC$에서 $\\angle BAC=90^\\circ-x$이다.`,
          `원의 중심을 $O$라 하자. 반지름 $OB$는 접선에 수직이므로 현 $AD$에도 수직이다. 따라서 호 $AB$, $BD$의 길이가 같아 $\\angle BAD=\\angle ADB=\\angle BCA=x$이다.`,
          `따라서 $\\angle ABD=180^\\circ-2x$이다.`,
          `삼각형 $ABP$에서 $(90^\\circ-x)+(180^\\circ-2x)+102^\\circ=180^\\circ$이므로 $3x=192^\\circ$이다. 따라서 $x=64^\\circ$이다.`,
        ],
        f,
      );
    const obt = id === 23,
      given = obt ? 180 - t : t;
    const ans = obt ? 180 - p : p;
    const s = [
      `${acute} ${obt ? `주어진 각이 둔각이므로 점 $X$의 반대쪽 접선 위에 점 $Y$를 잡으면 $\\angle YBA=180^\\circ-126^\\circ=54^\\circ$이다.` : "따라서 접선과 현 $BA$가 이루는 두 각 중 예각을 택한다."}`,
      `접선과 현이 이루는 각의 성질에 의하여 $\\angle BCA=\\angle ${obt ? "Y" : "X"}BA=${deg(t)}$이다.`,
      `따라서 $\\angle BAC=90^\\circ-${deg(t)}=${deg(90 - t)}$이다.`,
      `원의 중심을 $O$라 하자. 반지름 $OB$는 접선에 수직이므로 현 $AD$에도 수직이다. 따라서 호 $AB$, $BD$의 길이가 같아 $\\angle BAD=\\angle ADB=\\angle BCA=${deg(t)}$이다.`,
      `삼각형 $ABD$에서 $\\angle ABD=180^\\circ-2\\times${deg(t)}=${deg(180 - 2 * t)}$이다.`,
      `삼각형 $ABP$에서 $\\angle APB=180^\\circ-${deg(90 - t)}-${deg(180 - 2 * t)}=${deg(p)}$이다.`,
    ];
    if (obt)
      s.push(`그러므로 $\\angle BPC=180^\\circ-72^\\circ=108^\\circ$이다.`);
    return question(
      id,
      obt ? "이웃각" : "교각",
      ans,
      obt
        ? [
            ["이웃각을 답함", p],
            ["접선의 둔각에서 멈춤", given],
            ["직각에 예각의 반을 더함", 90 + t / 2],
            ["지름 AC와 현 BD를 수직으로 봄", 90],
          ]
        : [
            ["접선과 현의 각을 답함", t],
            ["각 ABD에서 멈춤", 180 - 2 * t],
            ["지름 AC와 현 BD를 수직으로 봄", 90],
            ["호 AB의 중심각을 답함", 2 * t],
          ],
      `${head} 접선 위에 $\\angle XBA=${deg(given)}$가 되도록 점 $X$를 잡을 때, $\\angle ${obt ? "BPC" : "APB"}$의 크기를 구하시오.`,
      s,
      f,
    );
  }
  const f = innerFig(t, id);
  const head =
    "지름이 $AB$인 원 $O$에 원 $I$가 점 $P$에서 내접하고, 원 $I$는 지름 $AB$에 점 $T$에서 접한다.";
  const axis = `두 원이 점 $P$에서 내접하므로 $I$는 선분 $OP$ 위에 있다. 또 접점 $T$에서 반지름 $IT$는 지름 $AB$에 수직이다.`;
  const given = `$\\angle PAB=${deg(t)}$`;
  const center = `호 $PB$에 대한 중심각은 원주각의 두 배이므로 $\\angle POB=2\\times${deg(t)}=${deg(2 * t)}$이다.`;
  if (id === 26) {
    const core = "빗변 OI를 답함";
    return bw(
      "r21|26",
      "접점까지 거리",
      R(3, 1, 3),
      [
        { name: core, x: R(6) },
        { name: "두 직각변이 3인 빗변", x: sqrtQ(18) },
        { name: "반지름 IT를 답함", x: R(3) },
        { name: "탄젠트 대신 코사인으로 나눔", x: sqrtQ(12) },
      ],
      core,
      `${head} ${given}이고 원 $I$의 반지름의 길이가 $3$일 때, 선분 $OT$의 길이를 구하시오.`,
      [
        axis,
        center,
        `$\\angle POB$가 예각이므로 $T$는 선분 $OB$ 위에 있고 $\\angle IOT=30^\\circ$이다.`,
        `직각삼각형 $OIT$에서 $\\tan 30^\\circ=\\dfrac{3}{${ol("OT")}}$이므로 $${ol("OT")}=3\\div\\dfrac{\\sqrt{3}}{3}=3\\sqrt{3}$이다.`,
      ],
      { fig: f },
    );
  }
  const base = `원 $I$의 두 반지름 $IP$, $IT$의 길이가 같으므로 $\\angle TPI=\\angle PTI$이다.`;
  if (id === 22)
    return question(
      id,
      "중심각 역산",
      2 * t,
      [
        ["PTB의 두 배의 보각", 34],
        ["직각을 반으로 줄임", 45],
        ["주어진 각에서 45도를 뺌", 62],
        ["PTB를 답함", 73],
      ],
      `${head} $\\angle PTA=107^\\circ$일 때, $\\angle POB$의 크기를 구하시오.`,
      [
        axis,
        `$\\angle PTB=180^\\circ-107^\\circ=73^\\circ$이다. 따라서 점 $P$는 직선 $IT$를 기준으로 점 $B$와 같은 쪽에 있다. 세 점 $O$, $I$, $P$가 이 순서로 한 직선 위에 있으므로 $T$는 $O$와 $B$ 사이에 있다.`,
        `$\\angle PTI=90^\\circ-73^\\circ=17^\\circ$이다. ${base}`,
        `따라서 $\\angle PIT=180^\\circ-2\\times17^\\circ=146^\\circ$이고 $\\angle OIT=180^\\circ-146^\\circ=34^\\circ$이다.`,
        `직각삼각형 $OIT$에서 $\\angle POB=\\angle IOT=90^\\circ-34^\\circ=56^\\circ$이다.`,
      ],
      f,
    );
  const h = 45 - t;
  const steps = [
    axis,
    ...(id === 19 ? [center] : []),
    `$\\angle POB$가 예각이므로 $T$는 $O$와 $B$ 사이에 있다. 직각삼각형 $OIT$에서 $\\angle OIT=90^\\circ-${deg(2 * t)}=${deg(90 - 2 * t)}$이다.`,
    `$\\angle PIT=180^\\circ-${deg(90 - 2 * t)}=${deg(90 + 2 * t)}$이다. ${base}`,
    `따라서 $\\angle TPI=\\angle PTI=\\dfrac{180^\\circ-${deg(90 + 2 * t)}}{2}=${deg(h)}$이다.`,
  ];
  if (id === 25)
    return question(
      id,
      "접점의 밑각",
      h,
      [
        ["중심각의 반", t],
        ["두 밑각의 합", 2 * h],
        ["중심각을 한 번 더 반으로 줄여 (90−24)/2를 계산함", 45 - t / 2],
        ["각 PTB와 혼동함", 69],
      ],
      `${head} $\\angle POB=48^\\circ$일 때, $\\angle TPI$의 크기를 구하시오.`,
      steps,
      f,
    );
  return question(
    id,
    "지름과 현",
    90 - h,
    [
      ["각 ABP에서 멈춤", 90 - t],
      ["각 OIT를 답함", 90 - 2 * t],
      ["중심각에 원주각을 더함", 3 * t],
      ["중심각을 원주각으로 보고 끝까지 풂", 45 + 2 * t],
    ],
    `${head} ${given}일 때, $\\angle PTB$의 크기를 구하시오.`,
    [...steps, `그러므로 $\\angle PTB=90^\\circ-28^\\circ=62^\\circ$이다.`],
    f,
  );
}
export const TAN_CATALOG = fixedCatalog(TAN_ROWS, tangentItem);

const CHAIN_ROWS = [
  [27, 7, 9, 32],
  [31, 6, 7, 19],
  [30, 5, 3, 24],
  [29, 4, 5, 72],
  [28, 5, 6, 23],
] as const;
function chainFig(x: number, y: number, center: boolean) {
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
    const radius = [1, 0.92, 1.07][i]!;
    pts[o] = polar(radius, mid);
    pts[a] = polar(2 * radius * Math.cos((half * Math.PI) / 180), start);
    pts[c] = polar(
      2 * radius * Math.cos((half * Math.PI) / 180),
      start + 2 * half,
    );
    pts[b] = polar(2 * radius, mid);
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
      ...(center ? ["NE", "NF"] : []),
    ],
    names: center ? "AXBCYDEZFN" : "AXBCYDEZF",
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
  const [dx, dy] = polar(24, 188 - span[1]! / 2);
  s.labels = {
    ...(s.labels as object),
    P: { text: "P", dx, dy: -dy, font_size: 14 },
    ...(center && { N: { text: "N", dx: 0, dy: 17 } }),
  };
  for (const n of Object.keys(s.labels as object))
    s.points[n] = { ...s.points[n], dot: true };
  return s;
}

function chainItem([id, u, v, d]: (typeof CHAIN_ROWS)[number]) {
  const head =
    "세 선분 $AD$, $BE$, $CF$가 점 $P$에서 만나며, 점 $P$ 둘레를 한 바퀴 돌면 여섯 반직선이 $PA$, $PB$, $PC$, $PD$, $PE$, $PF$의 순서이다. 세 사각형 $PAXB$, $PCYD$, $PEZF$는 각각 원에 내접한다.";
  const ratio = `$\\angle AXB:\\angle CYD=${u}:${v}$`;
  const opposite =
    "원에 내접한 사각형의 두 대각의 크기의 합은 $180^\\circ$이다.";
  if (id === 29)
    return question(
      id,
      "대각의 역산",
      40,
      [
        ["맞은편 각의 비를 직접 나눔", 60],
        ["108을 4:5로 나눔", 48],
        ["각 APB를 구함", 68],
        ["맞꼭지각에서 멈춤", 72],
      ],
      `${head} ${ratio}이고 $\\angle EZF=108^\\circ$일 때, $\\angle CPD$의 크기를 구하시오.`,
      [
        `${opposite} 따라서 $\\angle EPF=180^\\circ-108^\\circ=72^\\circ$이다.`,
        `맞꼭지각이므로 $\\angle BPC=72^\\circ$이다. 따라서 $\\angle APB+\\angle CPD=180^\\circ-72^\\circ=108^\\circ$이다.`,
        `따라서 $\\angle AXB+\\angle CYD=360^\\circ-108^\\circ=252^\\circ$이다.`,
        `주어진 비에 의하여 $\\angle CYD=252^\\circ\\times\\dfrac{5}{9}=140^\\circ$이다.`,
        `그러므로 $\\angle CPD=180^\\circ-140^\\circ=40^\\circ$이다.`,
      ],
      chainFig(112, 140, false),
    );
  if (id === 30)
    return question(
      id,
      "중심각",
      168,
      [
        ["각 CYD를 답함", 144],
        ["24도의 보각", 156],
        ["각 APB의 두 배", 120],
        ["각 CPD의 절반을 180도에서 뺌", 162],
      ],
      `${head} 사각형 $PEZF$가 내접하는 원의 중심을 $N$이라 하자. $\\angle APB:\\angle CPD=5:3$이고 $\\angle CYD$가 $\\angle AXB$보다 $24^\\circ$만큼 클 때, $180^\\circ$보다 작은 $\\angle ENF$의 크기를 구하시오.`,
      [
        `$\\angle APB=5x^\\circ$, $\\angle CPD=3x^\\circ$라 하자. ${opposite}`,
        `따라서 $\\angle AXB=(180-5x)^\\circ$, $\\angle CYD=(180-3x)^\\circ$이다.`,
        `두 각의 차가 $24^\\circ$이므로 $(180-3x)-(180-5x)=24$에서 $2x=24$, $x=12$이다.`,
        `$\\angle APB=60^\\circ$, $\\angle CPD=36^\\circ$이므로 $\\angle BPC=180^\\circ-60^\\circ-36^\\circ=84^\\circ$이다.`,
        `맞꼭지각이므로 $\\angle EPF=84^\\circ$이다. 따라서 같은 호 $EF$에 대한 중심각 $\\angle ENF=2\\times84^\\circ=168^\\circ$이다.`,
      ],
      chainFig(120, 144, true),
    );
  const k = d / (v - u),
    x = k * u,
    y = k * v,
    z = 360 - x - y;
  return question(
    id,
    "비와 차",
    z,
    id === 27
      ? [
          ["첫 각을 답함", x],
          ["두 각의 평균을 구함", (x + y) / 2],
          ["각 APB를 두 배 함", 2 * (180 - x)],
          ["두 번째 각을 답함", y],
        ]
      : [
          ["마지막 사각형에서 대각을 그대로 답함", 180 - z],
          ["첫 사각형의 각을 그대로 답함", x],
          ["둘째 사각형의 각을 그대로 답함", y],
          ["각 APB와 CPD가 같다고 보아 각 APB를 두 배 함", 2 * (180 - x)],
        ],
    `${head} ${ratio}이고 $\\angle CYD$가 $\\angle AXB$보다 $${deg(d)}$만큼 클 때, $\\angle EZF$의 크기를 구하시오.`,
    [
      `주어진 비에 따라 두 각의 크기를 차례로 $${u}x^\\circ$, $${v}x^\\circ$라 하면 두 각의 차가 $${deg(d)}$이므로 $(${v}-${u})x=${d}$이다. 따라서 $x=${k}$이다.`,
      `그러므로 $\\angle AXB=${deg(x)}$, $\\angle CYD=${deg(y)}$이다.`,
      `원에 내접한 사각형의 두 대각의 크기의 합은 $180^\\circ$이므로 $\\angle APB=180^\\circ-${deg(x)}=${deg(180 - x)}$, $\\angle CPD=180^\\circ-${deg(y)}=${deg(180 - y)}$이다.`,
      `세 점 $A$, $P$, $D$가 한 직선 위에 있으므로 $\\angle BPC=180^\\circ-${deg(180 - x)}-${deg(180 - y)}=${deg(180 - z)}$이다.`,
      `맞꼭지각이므로 $\\angle EPF=\\angle BPC=${deg(180 - z)}$이다. 사각형 $PEZF$는 원에 내접하므로 $\\angle EZF=180^\\circ-${deg(180 - z)}=${deg(z)}$이다.`,
    ],
    chainFig(x, y, false),
  );
}
export const CHAIN_CATALOG = fixedCatalog(CHAIN_ROWS, chainItem);

const DIAG_ROWS = [
  [33, 37, 12],
  [37, 9, 1],
  [34, 16, 5],
  [32, 7, 2],
  [35, 11, 2],
  [36, 27, 0],
] as const;
function diagItem([id, a, b]: (typeof DIAG_ROWS)[number]) {
  const area = (k: number) => T(R(k, 1, 3));
  const tag = "원에 내접하는 사각형 $ABCD$에서";
  const equal = `${tag} $${ol("AB")}=${ol("BC")}$,`;
  const perpendicular = "점 $B$에서 대각선 $AC$에 내린 수선의 발을 $H$라 하자.";
  if (id === 36) {
    const core = "두 삼각형의 넓이에서 모두 2로 나누지 않음";
    return bw(
      "diag|ratio",
      "두 변의 합",
      R(18),
      [
        { name: core, x: sqrtQ(162) },
        { name: "CD가 6일 때 AD만 구함", x: R(12) },
        { name: "사각형 전체를 ACD로 봄", x: R(9, 1, 6) },
        { name: "AC에서 멈춤", x: R(6, 1, 3) },
      ],
      core,
      `${equal} $\\angle ADC=60^\\circ$, $${ol("AD")}:${ol("CD")}=2:1$이다. 사각형 $ABCD$의 넓이가 $27\\sqrt{3}$일 때, $${ol("AD")}+${ol("CD")}$의 값을 구하시오.`,
      [
        `$${ol("CD")}=x$라 하면 $${ol("AD")}=2x$이다. 점 $A$에서 직선 $CD$에 내린 수선의 발을 $J$라 하자.`,
        `$${ol("DJ")}=2x\\cos 60^\\circ=x$이므로 점 $J$는 점 $C$와 일치한다. 따라서 $${ol("AC")}=2x\\sin 60^\\circ=\\sqrt{3}x$이다.`,
        `삼각형 $ACD$의 넓이는 $\\dfrac{1}{2}\\times x\\times\\sqrt{3}x=\\dfrac{\\sqrt{3}}{2}x^2$이다.`,
        `내접사각형의 두 대각의 크기의 합은 $180^\\circ$이므로 $\\angle ABC=120^\\circ$이다. 이등변삼각형 $ABC$의 두 밑각은 각각 $30^\\circ$이다.`,
        `${perpendicular} $${ol("AH")}=\\dfrac{${ol("AC")}}{2}$이므로 $${ol("BH")}=\\dfrac{\\sqrt{3}}{2}x\\times\\tan 30^\\circ=\\dfrac{x}{2}$이다.`,
        `삼각형 $ABC$의 넓이는 $\\dfrac{1}{2}\\times\\sqrt{3}x\\times\\dfrac{x}{2}=\\dfrac{\\sqrt{3}}{4}x^2$이다.`,
        `두 넓이의 합에서 $\\dfrac{3\\sqrt{3}}{4}x^2=27\\sqrt{3}$이므로 $x^2=36$이다.`,
        `$x>0$이므로 $x=6$이다. 따라서 $${ol("AD")}+${ol("CD")}=3x=18$이다.`,
      ],
    );
  }
  const ninety = id === 33,
    high = id === 35;
  const theta = ninety ? 90 : high ? 120 : 60;
  const head = `${equal} $\\angle ADC=${deg(theta)}$, $${ol("AD")}\\times${ol("CD")}=${ninety ? 24 : 4 * b}$이다. 사각형 $ABCD$의 넓이가 $${ninety ? a : area(a)}$일 때,`;
  const first = `대각선 $AC$를 긋자. 원에 내접한 사각형의 두 대각의 크기의 합은 $180^\\circ$이므로 $\\angle ABC=180^\\circ-${deg(theta)}=${deg(180 - theta)}$이다.`;
  if (ninety) {
    const core = "삼각형 ACD의 넓이에서 2로 나누지 않음";
    return bw(
      "diag|right",
      "공통 빗변",
      R(10),
      [
        { name: core, x: sqrtQ(52) },
        { name: "삼각형 ABC의 넓이에서 2로 나누지 않음", x: sqrtQ(50) },
        { name: "전체를 ABC의 넓이로 봄", x: sqrtQ(148) },
        { name: "AH를 답함", x: R(5) },
      ],
      core,
      `${head} 대각선 $AC$의 길이를 구하시오.`,
      [
        first,
        `삼각형 $ACD$의 넓이는 $\\dfrac{1}{2}\\times24=12$이므로 삼각형 $ABC$의 넓이는 $37-12=25$이다.`,
        `${perpendicular} 직각이등변삼각형 $ABC$의 두 밑각은 각각 $45^\\circ$이므로 $${ol("AC")}=x$라 하면 $${ol("BH")}=${ol("AH")}=\\dfrac{x}{2}$이다.`,
        `따라서 $\\dfrac{1}{2}\\times x\\times\\dfrac{x}{2}=25$이므로 $x^2=100$이다. 길이는 양수이므로 $${ol("AC")}=10$이다.`,
      ],
    );
  }
  if (high) {
    const core = "두 대각이 같다고 보고 밑각을 30도로 계산함";
    return bw(
      "diag|height",
      "높이",
      R(3, 1, 3),
      [
        { name: core, x: R(3) },
        { name: "삼각형 ACD의 넓이를 두 배 함", x: sqrtQ(21) },
        { name: "전체를 ABC의 넓이로 봄", x: sqrtQ(33) },
        { name: "삼각형 ABC의 넓이에서 2로 나누지 않음", x: sqrtQ(27, 2) },
      ],
      core,
      `${head} 점 $B$에서 대각선 $AC$에 내린 수선의 길이를 구하시오.`,
      [
        first,
        `점 $A$에서 직선 $CD$에 내린 수선의 발을 $J$라 하자. $\\angle ADC$가 둔각이므로 $J$, $D$, $C$가 이 순서로 놓이고 $\\angle ADJ=60^\\circ$이다.`,
        `$${ol("AJ")}=${ol("AD")}\\times\\sin60^\\circ$이므로 삼각형 $ACD$의 넓이는 $\\dfrac{1}{2}\\times${ol("CD")}\\times${ol("AJ")}=\\dfrac{1}{2}\\times8\\times\\dfrac{\\sqrt{3}}{2}=2\\sqrt{3}$이다.`,
        `따라서 삼각형 $ABC$의 넓이는 $11\\sqrt{3}-2\\sqrt{3}=9\\sqrt{3}$이다.`,
        `이등변삼각형 $ABC$의 꼭지각이 $60^\\circ$이므로 정삼각형이다. ${perpendicular}`,
        `$${ol("AC")}=x$라 하면 $${ol("AH")}=\\dfrac{x}{2}$이므로 $${ol("BH")}=\\dfrac{x}{2}\\times\\tan60^\\circ=\\dfrac{\\sqrt{3}}{2}x$이다.`,
        `넓이에서 $\\dfrac{1}{2}\\times x\\times\\dfrac{\\sqrt{3}}{2}x=9\\sqrt{3}$이므로 $x^2=36$이다. 길이는 양수이므로 $x=6$이다.`,
        `따라서 $${ol("BH")}=\\dfrac{\\sqrt{3}}{2}\\times6=3\\sqrt{3}$이다.`,
      ],
    );
  }
  const t = a - b,
    square = 12 * t;
  const core = "내접사각형의 두 대각이 같다고 보아 ABC를 정삼각형으로 풂";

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
    "지름에 대한 원주각과 현에 내린 수선",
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
    "접선과 평행한 현을 이용한 교각 · 내접하는 두 원의 각과 길이",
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
    "내접사각형의 마주 보는 두 각과 넓이로 구하는 길이",
    DIAG_CATALOG.pick,
  ),
];
