/**
 * 중학 보강 4차 — 중3-2 3회 B묶음 원의 접선 (midY, 2026-12-26).
 *
 * | 번호 | 꼴 |
 * | M3-151 | 원에 외접하는 등변사다리꼴(대변의 합 → 높이 = 지름) · 내접원에 접하는 선분이 잘라 낸 삼각형의 둘레 |
 * | M3-152 | 지름 위에 맞닿은 두 원 — 한 끝점에서 다른 원에 그은 접선이 자르는 현(닮음) |
 * | M3-153 | 직사각형의 세 변에 접하는 원 — 꼭짓점 D 에서 그은 접선과 직각삼각형 DEC · 반원의 세 접선과 호로 둘러싸인 넓이 |
 * | M3-154 | 직각인 부채꼴의 현을 연장해 만든 직각삼각형과 세 접선 |
 *
 * 🔴 중3 도구만 — 원주각은 이 단원 뒤에 배운다. 접선의 길이 · 접선 ⊥ 반지름 · 피타고라스 · 닮음만 쓴다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다(bw — midW 와 같은 규칙).
 */
import { M } from "../chooseShared";
import type { TypeEntry } from "../types";
import { add, mul, neg, type Rad } from "./midD";
import { type Built, fixedCatalog, type Named, near } from "./midKit";
import {
  div,
  dl,
  fig,
  type Mis,
  num,
  ol,
  R,
  root,
  sub,
  T,
  type XY,
} from "./midV";
import { bw, co, fit } from "./midW";
import { piMis, piT, pw, withCircles, withPi } from "./midX";
import { midGapEntry, type MidGapBody } from "./shared";

type Spec = Record<string, unknown> & {
  points: Record<string, { x: number; y: number }>;
};
/** 그림의 점 하나에 점을 찍는다(선에 닿지 않는 중심) */
function dot(spec: Record<string, unknown>, n: string) {
  const s = spec as Spec;
  return { ...s, points: { ...s.points, [n]: { ...s.points[n]!, dot: true } } };
}

// ═════════════════ M3-151 원에 외접하는 등변사다리꼴 · 접선이 잘라 낸 삼각형 ═════════════════

type TrapRow =
  | { kind: "trap"; ask: "circle" | "area"; a: number; b: number }
  | { kind: "cut"; a: number; b: number; c: number };

const TRAP_ROWS: readonly TrapRow[] = [
  { kind: "trap", ask: "circle", a: 6, b: 16 },
  { kind: "trap", ask: "circle", a: 4, b: 9 },
  { kind: "trap", ask: "circle", a: 9, b: 16 },
  { kind: "trap", ask: "area", a: 9, b: 25 },
  { kind: "trap", ask: "area", a: 16, b: 49 },
  { kind: "trap", ask: "area", a: 4, b: 25 },
  { kind: "cut", a: 5, b: 6, c: 7 },
  { kind: "cut", a: 7, b: 10, c: 13 },
  { kind: "cut", a: 7, b: 5, c: 8 },
  { kind: "cut", a: 4, b: 5, c: 6 },
  { kind: "cut", a: 9, b: 10, c: 11 },
];

function trapFig(a: number, b: number) {
  const h = Math.sqrt(a * b);
  const pts: Record<string, XY> = {
    A: [-a / 2, h],
    D: [a / 2, h],
    B: [-b / 2, 0],
    C: [b / 2, 0],
    O: [0, h / 2],
    T: [0, 0],
  };
  const spec = fig({
    pts,
    segs: ["AB", "BC", "CD", "DA"],
    names: "ABCDO",
    // 윗변이 짧으면 A · D 가 맞닿는다 — 바깥 위 비스듬히 벌린다
    sides: { O: 90, A: 150, D: 30 },
    size: 200,
  });
  return dot(fit(withCircles(spec, [["O", "T"]])), "O");
}

function trapItem(row: Extract<TrapRow, { kind: "trap" }>): Built {
  const { a, b } = row;
  const leg = R(a + b, 2);
  const bh = R(b - a, 2);
  const h = root(R(a * b));
  const head = `원 $O$에 외접하는 등변사다리꼴 $ABCD$에서 $${ol("AD")}\\parallel${ol("BC")}$, $${ol("AD")}=${a}$, $${ol("BC")}=${b}$일 때,`;
  const why = [
    `원에 외접하는 사각형은 두 쌍의 대변의 길이의 합이 같으므로 $${ol("AB")}+${ol("CD")}=${ol("AD")}+${ol("BC")}=${a + b}$이고, $${ol("AB")}=${ol("CD")}$이므로 $${ol("AB")}=${T(leg)}$이다.`,
    `점 $A$에서 변 $BC$에 내린 수선의 발을 $H$라 하면 $${ol("BH")}=\\dfrac{${b}-${a}}{2}=${T(bh)}$이다.`,
    `직각삼각형 $ABH$에서 $${ol("AH")}=\\sqrt{${pw(T(leg))}-${pw(T(bh))}}=${T(h)}$이다.`,
  ];
  const wrongHeight = root(sub(mul(leg, leg), R(a * a)));
  if (row.ask === "circle") {
    const r = mul(h, R(1, 2));
    const ans = R(a * b, 4);
    return withPi(
      bw(
        `trap|circle|${a}|${b}`,
        "trap",
        ans,
        [
          piMis("높이를 반지름으로 봄", R(a * b)),
          piMis(
            "빗변에서 BH 대신 AD를 써서 높이를 구함",
            mul(wrongHeight, wrongHeight, R(1, 4)),
          ),
          piMis("BH를 반지름으로 봄", mul(bh, bh)),
          piMis("원의 둘레를 구함", h),
          piMis("윗변을 지름으로 봄", R(a * a, 4)),
        ],
        "높이를 반지름으로 봄",
        `${head} 원 $O$의 넓이를 구하시오.`,
        [
          ...why,
          `원 $O$는 평행한 두 밑변에 모두 접하므로 사다리꼴의 높이 $${ol("AH")}$는 원의 지름과 같다. 반지름의 길이는 $${T(r)}$이다.`,
          `따라서 원 $O$의 넓이는 $\\pi\\times${pw(T(r))}=${piT(ans)}$이다.`,
        ],
        { ansTex: piT(ans), fig: trapFig(a, b) },
      ),
    );
  }
  const ans = mul(R(a + b, 2), h);
  return bw(
    `trap|area|${a}|${b}`,
    "trap",
    ans,
    [
      { name: "다리의 길이를 높이로 봄", x: mul(R(a + b, 2), leg) },
      { name: "BH를 높이로 봄", x: mul(leg, bh) },
      { name: "높이 자리에 반지름을 넣음", x: mul(R(a + b, 4), h) },
      { name: "BH 대신 AD를 써서 높이를 구함", x: mul(leg, wrongHeight) },
    ],
    "다리의 길이를 높이로 봄",
    `${head} 사다리꼴 $ABCD$의 넓이를 구하시오.`,
    [
      ...why,
      `따라서 사다리꼴 $ABCD$의 넓이는 $\\dfrac{1}{2}\\times(${a}+${b})\\times${T(h)}=${T(ans)}$이다.`,
    ],
    { fig: trapFig(a, b) },
  );
}

function cutFig(a: number, b: number, c: number) {
  // B 를 원점, C 를 x 축 위에 — A 는 두 변의 길이로
  const ax = (c * c - b * b + a * a) / (2 * a);
  const ay = Math.sqrt(c * c - ax * ax);
  const s = (a + b + c) / 2;
  const r = Math.sqrt(((s - a) * (s - b) * (s - c)) / s);
  // 내심 — 세 꼭짓점을 맞은편 변의 길이로 가중 평균
  const ix = (a * ax + b * 0 + c * a) / (2 * s);
  // 내심에서 거리가 r인 비스듬한 접선 y = mx + h와 양옆 변의 교점
  const m = ax > a ? -0.19 : 0.18;
  const h = r * (1 + Math.hypot(1, m)) - m * ix;
  const left = h / (ay - m * ax);
  const right = (h + m * a) / (ay - m * (ax - a));
  const ty = r + r / Math.hypot(1, m);
  const pts: Record<string, XY> = {
    A: [ax, ay],
    B: [0, 0],
    C: [a, 0],
    D: [ax * left, ay * left],
    E: [a + (ax - a) * right, ay * right],
    I: [ix, r],
    T: [ix - m * (ty - r), ty],
  };
  const spec = fig({
    pts,
    segs: ["AD", "DB", "BC", "CE", "EA", "DE"],
    names: "ABCDE",
    size: 200,
  });
  return dot(fit(withCircles(spec, [["I", "T"]])), "I");
}

function cutItem(row: Extract<TrapRow, { kind: "cut" }>): Built {
  const { a, b, c } = row;
  const ans = R(b + c - a);
  return bw(
    `cut|${a}|${b}|${c}`,
    "cut",
    ans,
    [
      { name: "접선의 길이 AP 하나만 답함", x: R(b + c - a, 2) },
      { name: "삼각형 ABC 의 둘레의 절반을 답함", x: R(a + b + c, 2) },
      { name: "AB + AC 를 답함", x: R(b + c) },
      { name: "BC 와 같다고 봄", x: R(a) },
      { name: "꼭짓점 C 쪽 접선의 길이로 셈", x: R(a + b - c) },
      { name: "꼭짓점 B 쪽 접선의 길이로 셈", x: R(a + c - b) },
    ],
    "접선의 길이 AP 하나만 답함",
    `삼각형 $ABC$에서 $${ol("AB")}=${c}$, $${ol("BC")}=${a}$, $${ol("CA")}=${b}$이다. 삼각형 $ABC$의 내접원에 접하는 선분 $DE$를 그었더니 점 $D$는 변 $AB$ 위에, 점 $E$는 변 $AC$ 위에 있고 내접원은 선분 $DE$와 변 $BC$ 사이에 있었다. 삼각형 $ADE$의 둘레의 길이를 구하시오.`,
    [
      `내접원이 변 $AB$, $BC$, $CA$, 선분 $DE$와 접하는 점을 각각 $P$, $Q$, $R$, $T$라 하자.`,
      `접점 $T$가 두 점 $D$, $E$ 사이에 있으므로 $${ol("DE")}=${ol("DT")}+${ol("TE")}$이다.`,
      `원 밖의 한 점에서 그은 두 접선의 길이는 같으므로 $${ol("DT")}=${ol("DP")}$, $${ol("ET")}=${ol("ER")}$이다.`,
      `따라서 삼각형 $ADE$의 둘레의 길이는 $${ol("AD")}+${ol("DP")}+${ol("ER")}+${ol("EA")}=${ol("AP")}+${ol("AR")}$이다.`,
      `또 $${ol("BP")}=${ol("BQ")}$, $${ol("CR")}=${ol("CQ")}$이므로 $${ol("AP")}+${ol("AR")}=(${ol("AB")}+${ol("AC")})-(${ol("BQ")}+${ol("CQ")})=${c}+${b}-${a}=${b + c - a}$이다.`,
    ],
    { fig: cutFig(a, b, c) },
  );
}

export const TRAP_CATALOG = fixedCatalog(TRAP_ROWS, (r) =>
  r.kind === "trap" ? trapItem(r) : cutItem(r),
);

// ═════════════════ M3-152 맞닿은 두 원 · 한 끝점에서 그은 접선이 자르는 현 ═════════════════
//
// 선분 AB 위의 점 C — AC, CB 를 지름으로 하는 두 원(중심 M, N · 반지름 a, b).
// 점 A 에서 원 N 에 그은 접선(접점 T)이 원 M 과 다시 만나는 점 P.
//   AN = 2a + b · AT = √(AN² − b²) = 2√(a(a + b))
//   M 에서 현 AP 에 내린 수선의 발 H — △AHM ∽ △ATN(AA) 이므로 AH = AT·a/AN, AP = 2AH
// 🔴 원주각을 쓰지 않는다 — 접선 ⊥ 반지름 · 현의 수직이등분 · 닮음 · 피타고라스

type TwoRow =
  | { kind: "length"; a: number; b: number; ask: "AP" | "PT" }
  | { kind: "ratio"; given: "AP" | "AT"; a: number; b: number; v: Rad };
const TWO_ROWS: readonly TwoRow[] = [
  { kind: "length", a: 3, b: 3, ask: "AP" },
  { kind: "length", a: 9, b: 7, ask: "PT" },
  { kind: "ratio", a: 9, b: 16, given: "AP", v: R(270, 17) },
  { kind: "ratio", a: 5, b: 7, given: "AT", v: R(4, 1, 15) },
  { kind: "length", a: 5, b: 4, ask: "AP" },
  { kind: "length", a: 5, b: 15, ask: "PT" },
  { kind: "length", a: 2, b: 1, ask: "AP" },
  { kind: "length", a: 3, b: 2, ask: "AP" },
  { kind: "length", a: 4, b: 3, ask: "AP" },
];
/** 반지름 a, b 에서 길이들 — 중심 사이를 an 으로 잘못 본 실수도 같은 식으로 */
function twoLens(a: Rad, b: Rad, an: Rad = add(mul(a, R(2)), b)) {
  const at = root(sub(mul(an, an), mul(b, b)));
  const ah = div(mul(at, a), an);
  const ap = mul(ah, R(2));
  return { an, at, ah, ap, pt: sub(at, ap), mh: div(mul(a, b), an) };
}

function twoFig(a: number, b: number) {
  const an = 2 * a + b;
  const at = 2 * Math.sqrt(a * (a + b));
  const cos = at / an;
  const sin = b / an;
  const ap = (2 * a * at) / an;
  const pts: Record<string, XY> = {
    A: [0, 0],
    C: [2 * a, 0],
    B: [2 * a + 2 * b, 0],
    M: [a, 0],
    N: [a * 2 + b, 0],
    T: [at * cos, at * sin],
    P: [ap * cos, ap * sin],
  };
  const rad = (c: XY, p: XY) =>
    (Math.atan2(p[1] - c[1], p[0] - c[0]) * 180) / Math.PI;
  const spec = fig({
    pts,
    segs: ["AC", "CB", "AP", "PT"],
    names: "ABCMNPT",
    sides: {
      A: 180,
      B: 0,
      C: -50,
      M: -90,
      N: -90,
      T: rad(pts.N!, pts.T!),
      P: 90,
    },
    size: 200,
  });
  // fit 이 점을 다시 세우므로 중심의 점은 맞춘 뒤에 찍는다
  const fitted = fit(
    withCircles(spec, [
      ["M", "A"],
      ["N", "B"],
    ]),
  );
  // 두 원의 위쪽 접선에서는 T 이름을 왼쪽에, P 이름을 원 밖 위쪽에 붙인다.
  const placed = {
    ...fitted,
    labels: {
      ...(spec.labels as object),
      C: { text: "C", dx: a / b >= 2 ? 17 : 14, dy: 15 },
      P: { text: "P", dx: 7, dy: -15 },
      T: { text: "T", dx: -7, dy: -14 },
    },
  };
  return ["M", "N", "P", "T", "C"].reduce<Record<string, unknown>>(dot, placed);
}

function twoItem(row: TwoRow): Built {
  const head = `선분 $AB$ 위의 점 $C$에 대하여 두 선분 $AC$, $CB$를 각각 지름으로 하는 두 원의 중심을 각각 $M$, $N$이라 하자. 점 $A$에서 원 $N$에 그은 한 접선의 접점을 $T$라 하고, 이 접선이 원 $M$과 만나는 점 중 $A$가 아닌 점을 $P$라 하자.`;
  if (row.kind === "ratio") return twoRatio(head, row);
  const a = R(row.a),
    b = R(row.b);
  const L = twoLens(a, b);
  const steps = [
    `$${ol("AM")}=${T(a)}$, $${ol("AN")}=${ol("AC")}+${ol("CN")}=${T(L.an)}$이고 $${ol("NT")}=${T(b)}$이다.`,
    `접선은 접점을 지나는 반지름에 수직이므로 $\\angle ATN=${"90^\\circ"}$이고 $${ol("AT")}=\\sqrt{${pw(T(L.an))}-${pw(T(b))}}=${T(L.at)}$이다.`,
    `점 $M$에서 현 $AP$에 내린 수선의 발을 $H$라 하면 원의 중심에서 현에 내린 수선은 현을 이등분하므로 $${ol("AP")}=2${ol("AH")}$이다.`,
    `$\\triangle AHM$과 $\\triangle ATN$에서 $\\angle A$는 공통, $\\angle AHM=\\angle ATN=90^\\circ$이므로 $\\triangle AHM\\sim\\triangle ATN$(AA 닮음)이다.`,
    `$${ol("AH")}:${ol("AT")}=${ol("AM")}:${ol("AN")}$에서 $${ol("AH")}=${T(L.at)}\\times\\dfrac{${T(a)}}{${T(L.an)}}=${T(L.ah)}$이므로 $${ol("AP")}=${T(L.ap)}$이다.`,
  ];
  // 중심 사이를 a + b 로 본 실수 · 지름의 합으로 본 실수
  const W1 = twoLens(a, b, add(a, b));
  const W2 = twoLens(a, b, mul(add(a, b), R(2)));
  const apMis: Mis[] = [
    { name: "현의 절반 AH만 구함", x: L.ah },
    { name: "AP를 접선의 길이 AT로 봄", x: L.at },
    { name: "닮음에서 MH를 AH로 봄", x: mul(L.mh, R(2)) },
    { name: "AN을 두 반지름의 합으로 봄", x: W1.ap },
    { name: "AN을 AB로 봄", x: W2.ap },
  ];
  // PT = AT·NT/AN. 바꾼 AN으로 AT도 다시 구하는 실수와 비례식만 바꾸는 실수는 다르다.
  const corePT = "PT의 비례식에서 AN을 AB로 봄";
  const ptMis: Mis[] = [
    { name: corePT, x: div(mul(L.at, b), R(2 * (row.a + row.b))) },
    { name: "AN을 두 반지름의 합으로 보고 AT부터 다시 구함", x: W1.pt },
    { name: "AT에서 지름 AC를 뺌", x: sub(L.at, mul(a, R(2))) },
    { name: "AT에서 AH만 뺌", x: sub(L.at, L.ah) },
    { name: "닮음비의 분자에 NT 대신 AM을 넣음", x: div(mul(L.at, a), L.an) },
    { name: "PT와 AP를 바꿈", x: L.ap },
  ]
    .filter((m) => num(m.x) > 0)
    .sort((m, n) => Number(num(m.x) >= row.b) - Number(num(n.x) >= row.b));
  {
    const given =
      row.a === row.b
        ? `두 원의 반지름의 길이가 모두 $${row.a}$`
        : `$${ol("AC")}=${2 * row.a}$, $${ol("CB")}=${2 * row.b}$`;
    const key = `uneq|${row.a}|${row.b}|${row.ask}`;
    if (row.ask === "AP")
      return bw(
        key,
        "chord",
        L.ap,
        apMis,
        "현의 절반 AH만 구함",
        `${head} ${given}일 때, 선분 $AP$의 길이를 구하시오.`,
        steps,
        { fig: twoFig(row.a, row.b) },
      );
    return bw(
      key,
      "part",
      L.pt,
      ptMis,
      corePT,
      `${head} ${given}일 때, 선분 $PT$의 길이를 구하시오.`,
      [
        ...steps,
        `따라서 $${ol("PT")}=${ol("AT")}-${ol("AP")}=${T(L.at)}-${T(L.ap)}=${T(L.pt)}$이다.`,
      ],
      { fig: twoFig(row.a, row.b) },
    );
  }
}

function twoRatio(
  head: string,
  row: Extract<TwoRow, { kind: "ratio" }>,
): Built {
  const a = R(row.a),
    b = R(row.b);
  const key = `${row.kind}|${row.a}|${row.b}`;
  const fig = twoFig(row.a, row.b);
  const base = `${head} $${ol("AC")}:${ol("CB")}=${row.a}:${row.b}$이고 $${ol(row.given)}=${T(row.v)}$일 때,`;
  const proof = [
    `점 $M$에서 현 $AP$에 내린 수선의 발을 $H$라 하면 원의 중심에서 현에 내린 수선은 현을 이등분하므로 $${ol("AP")}=2${ol("AH")}$이다.`,
    `$\\triangle AHM$과 $\\triangle ATN$에서 $\\angle A$는 공통, $\\angle AHM=\\angle ATN=90^\\circ$이므로 $\\triangle AHM\\sim\\triangle ATN$(AA 닮음)이다.`,
  ];
  if (row.given === "AT") {
    const n = 2 * row.a + row.b;
    const answer = mul(row.v, R(2 * row.a, n));
    const core = "현의 절반 AH만 구함";
    return bw(
      key,
      "part",
      answer,
      [
        { name: core, x: mul(row.v, R(row.a, n)) },
        { name: "AN을 AB로 봄", x: mul(row.v, R(row.a, row.a + row.b)) },
        { name: "AT에서 AP를 뺀 PT를 답함", x: sub(row.v, answer) },
        { name: "AM과 AN 대신 CN과 AN을 견줌", x: mul(row.v, R(2 * row.b, n)) },
        { name: "닮음비를 뒤집음", x: mul(row.v, R(1, 2 * row.a, n * n)) },
      ],
      core,
      `${base} 선분 $AP$의 길이를 구하시오.`,
      [
        ...proof,
        `$${ol("AM")}:${ol("AN")}=${ol("AM")}:(${ol("AC")}+${ol("CN")})=${row.a}:${n}$이다.`,
        `$${ol("AH")}:${ol("AT")}=${ol("AM")}:${ol("AN")}$이므로 $${ol("AP")}=2\\times${T(row.v)}\\times\\dfrac{${row.a}}{${n}}=${T(answer)}$이다.`,
      ],
      { fig },
    );
  }
  // 비의 한 단위에서 접선을 구한 다음 길이를 거꾸로 맞춘다.
  const standard = twoLens(a, b),
    span = 2 * (row.a + row.b);
  const reverse = (chord: Rad) => mul(R(span), div(row.v, chord));
  const core = "AH와 AP를 구분하지 않고 거꾸로 셈";
  return bw(
    key,
    "part",
    reverse(standard.ap),
    [
      { name: core, x: reverse(standard.ah) },
      {
        name: "지름과 반지름을 더할 때 AN을 AB로 봄",
        x: reverse(twoLens(a, b, R(span)).ap),
      },
      { name: "AN을 MN으로 봄", x: reverse(twoLens(a, b, R(span / 2)).ap) },
      {
        name: "피타고라스 식에서 반지름의 제곱을 더함",
        x: reverse(
          mul(
            root(add(mul(standard.an, standard.an), mul(b, b))),
            R(2 * row.a, 2 * row.a + row.b),
          ),
        ),
      },
    ],
    core,
    `${base} 선분 $AB$의 길이를 구하시오.`,
    [
      `$${ol("AM")}=9x$, $${ol("NT")}=16x$라 하면 $${ol("AN")}=${ol("AC")}+${ol("CN")}=18x+16x=34x$이다.`,
      `접선은 접점에서 반지름과 수직이므로 $${ol("AT")}=\\sqrt{(34x)^2-(16x)^2}=30x$이다.`,
      ...proof,
      `$${ol("AH")}:${ol("AT")}=9:34$이므로 $${ol("AP")}=2\\times30x\\times\\dfrac{9}{34}=\\dfrac{270}{17}x$이다.`,
      `주어진 $AP$의 길이와 비교하면 $x=1$이므로 $${ol("AB")}=2\\times(9+16)=50$이다.`,
    ],
    { fig },
  );
}
export const TWO_CATALOG = fixedCatalog(TWO_ROWS, twoItem);

// ═════════════════ M3-153 직사각형의 세 변에 접하는 원 · 꼭짓점에서 그은 접선 ═════════════════
//
// 직사각형 ABCD(AB = 2r 세로 · AD = w 가로) — 원 O 는 AB, BC, DA 에 접한다(반지름 r).
// 점 D 에서 그은 접선(DA 가 아닌 것)이 BC 와 E 에서 만난다. CE = x 라 하면
//   DE = DT + TE = (w − r) + (w − r − x) · 직각삼각형 DEC 에서 DE² = DC² + CE²
//   → x = (k² − 4r²) / (2k),  k = 2w − 2r
// 🔴 △DEC 의 둘레는 늘 2·AD 라 발문의 수만으로 맞는다 — 묻지 않는다

type RectRow =
  | { kind: "len"; r: number; w: number; ask: "CE" | "DE" | "BE" }
  | { kind: "more"; r: number; w: number; ask: "S" | "L" | "trap" | "ABE" };

const RECT_ROWS: readonly RectRow[] = [
  { kind: "len", r: 3, w: 12, ask: "CE" },
  { kind: "len", r: 6, w: 15, ask: "DE" },
  { kind: "len", r: 12, w: 28, ask: "BE" },
  { kind: "len", r: 4, w: 20, ask: "DE" },
  { kind: "more", r: 14, w: 63, ask: "S" },
  { kind: "more", r: 24, w: 88, ask: "L" },
  // AD 를 거꾸로 구하는 꼴은 실수의 값이 모두 BE 보다 작아 풀지 않고 지워졌다 — 삼각형 ABE 의 넓이로
  { kind: "more", r: 20, w: 45, ask: "ABE" },
  { kind: "more", r: 10, w: 35, ask: "trap" },
];

/** DE = k − x · DE² = h² + x² 에서 x — k, h 는 실수의 꼴에 따라 바뀐다 */
const legX = (k: number, h: number) => R(k * k - h * h, 2 * k);
function rectFig(
  r: number,
  w: number,
  dims: readonly [string, string][],
  vals: readonly number[],
) {
  const k = 2 * w - 2 * r;
  const x = (k * k - 4 * r * r) / (2 * k);
  const e = w - x;
  // 점 O 에서 직선 DE 에 내린 수선의 발 — 접점
  const D: XY = [w, 2 * r];
  const E: XY = [e, 0];
  const d = [E[0] - D[0], E[1] - D[1]];
  const t =
    ((r - D[0]) * d[0]! + (r - D[1]) * d[1]!) / (d[0]! ** 2 + d[1]! ** 2);
  const pts: Record<string, XY> = {
    A: [0, 2 * r],
    B: [0, 0],
    C: [w, 0],
    D,
    E,
    O: [r, r],
    P: [r, 2 * r],
    Q: [r, 0],
    R: [0, r],
    T: [D[0] + d[0]! * t, D[1] + d[1]! * t],
  };
  const spec = fig({
    pts,
    segs: ["AB", "BE", "EC", "CD", "DA", "DE"],
    names: "ABCDEOPQRT",
    // O 는 오른쪽 위 — 왼쪽은 AB 의 치수와 붙는다
    sides: {
      A: 135,
      B: 225,
      C: -45,
      D: 45,
      E: 315,
      O: 45,
      P: 90,
      Q: 270,
      R: 180,
      T: 315,
    },
    dims: dims.map(([a, b], i) => ({ a, b, label: dl(vals[i]!), clear: 36 })),
    size: 230,
  });
  const fitted = fit(withCircles(spec, [["O", "T"]]), 300, 50);
  const labels = {
    ...(spec.labels as object),
    P: { text: "P", dx: 3, dy: -12 },
    R: { text: "R", dx: -12, dy: -10 },
    T:
      w / r >= 3.5
        ? { text: "T", dx: -8, dy: -12 }
        : { text: "T", dx: 11, dy: 6 },
  };
  return ["P", "Q", "R", "T", "O", "E"].reduce<Record<string, unknown>>(dot, {
    ...fitted,
    labels,
  });
}

function rectItem(row: RectRow): Built {
  const { r } = row;
  const head = `직사각형 $ABCD$의 세 변 $AB$, $BC$, $DA$에 접하는 원 $O$가 있다. 꼭짓점 $D$에서 원 $O$에 그은 두 접선 중 직선 $DA$가 아닌 접선이 변 $BC$와 만나는 점을 $E$라 하자. 세 변 $DA$, $BC$, $AB$와 선분 $DE$에 원 $O$가 접하는 점을 각각 $P$, $Q$, $R$, $T$라 하자.`;
  const tan = [
    `원 $O$는 평행한 두 변 $DA$, $BC$에 접하므로 지름의 길이가 $AB$의 길이와 같다. 따라서 반지름의 길이는 $\\dfrac{1}{2}${ol("AB")}=${r}$이다.`,
    `선분 $OP$, $OQ$, $OR$을 그으면 두 사각형 $APOR$, $BQOR$은 정사각형이므로 $${ol("AP")}=${ol("AR")}=${ol("BR")}=${ol("BQ")}=${r}$이다.`,
    `점 $T$는 $D$, $E$ 사이에, 점 $Q$는 $B$, $E$ 사이에 있다. 원 밖의 한 점에서 그은 두 접선의 길이는 같으므로 $${ol("DT")}=${ol("DP")}$, $${ol("ET")}=${ol("EQ")}$이다.`,
  ];
  const { w } = row;
  const k = 2 * w - 2 * r;
  const x = legX(k, 2 * r);
  const xn = (k * k - 4 * r * r) / (2 * k);
  // 실수 셋 — 그 실수로 세운 x
  const xa = legX(2 * w - r, 2 * r); // TE 를 BE 로 봄(r 을 한 번 빼지 않음)
  const xc = root(R(w * w - 4 * r * r)); // DE 를 AD 로 봄
  const xd = legX(k, r); // DC 를 반지름으로 봄
  const lines = [
    ...tan,
    `$${ol("CE")}=x$라 하면 $${ol("TE")}=${ol("QE")}=${w}-${r}-x=${w - r}-x$, $${ol("DT")}=${ol("DP")}=${w}-${r}=${w - r}$이므로 $${ol("DE")}=${k}-x$이다.`,
    `직각삼각형 $DEC$에서 $(${k}-x)^{2}=${2 * r}^{2}+x^{2}$이므로 $${2 * k}x=${k * k - 4 * r * r}$, $x=${T(x)}$이다.`,
  ];
  const fg = {
    fig: rectFig(
      r,
      w,
      [
        ["A", "B"],
        ["D", "A"],
      ],
      [2 * r, w],
    ),
  };
  const given = `$${ol("AB")}=${2 * r}$, $${ol("AD")}=${w}$일 때,`;
  if (row.kind === "len") {
    const pick = (xx: Rad) =>
      row.ask === "CE" ? xx : row.ask === "DE" ? sub(R(k), xx) : sub(R(w), xx);
    const ans = pick(x);
    // 보기는 앞의 넷 — 핵심 실수, 다른 선분을 답한 실수, 그다음 식을 잘못 세운 실수
    const mis: Mis[] = [
      {
        name: "TE를 BE로 봄",
        x: row.ask === "DE" ? sub(R(2 * w - r), xa) : pick(xa),
      },
      ...(row.ask === "CE"
        ? [
            { name: "BE를 답함", x: R(w - xn) },
            { name: "DT를 구할 때 지름을 뺌", x: legX(k - r, 2 * r) },
            { name: "반지름을 DC로 두고 CE를 구함", x: xd },
          ]
        : row.ask === "DE"
          ? [
              ...(w - r <= 3 * r
                ? [
                    {
                      name: "피타고라스 식에 CE의 절반을 넣음",
                      x: root(R(16 * r * r + xn * xn, 4)),
                    },
                    {
                      name: "CE 대신 QE를 피타고라스 식에 넣음",
                      x: root(R(4 * r * r + (w - r - xn) ** 2)),
                    },
                    {
                      name: "CE를 맞게 구한 뒤 DE를 더할 때 TE 대신 CE를 씀",
                      x: R(w - r + xn),
                    },
                  ]
                : [
                    {
                      name: "CE를 구한 뒤 TE의 절반만 더함",
                      x: R(k - xn + w - r, 2),
                    },
                  ]),
              {
                name: "DC를 반지름으로 보고 CE를 다시 계산하여 DE를 구함",
                x: sub(R(k), xd),
              },
              {
                name: "CE를 구할 때만 DC를 반지름으로 보고 피타고라스 식에 DC를 씀",
                x: root(add(R(4 * r * r), mul(xd, xd))),
              },
            ]
          : [
              { name: "QE를 답함", x: R(w - xn - r) },
              { name: "BE를 DC로 봄", x: R(2 * r) },
              { name: "DC를 반지름으로 봄", x: pick(xd) },
            ]),
    ];
    const tail =
      row.ask === "CE"
        ? []
        : row.ask === "DE"
          ? [`따라서 $${ol("DE")}=${k}-${T(x)}=${T(ans)}$이다.`]
          : [`따라서 $${ol("BE")}=${w}-${T(x)}=${T(ans)}$이다.`];
    return bw(
      `len|${r}|${w}|${row.ask}`,
      "len",
      ans,
      mis,
      "TE를 BE로 봄",
      `${head} ${given} 선분 $${row.ask}$의 길이를 구하시오.`,
      [...lines, ...tail],
      fg,
    );
  }
  if (row.ask === "S") {
    const ans = mul(x, R(r));
    return bw(
      `more|S|${r}|${w}`,
      "more",
      ans,
      [
        { name: "TE를 BE로 봄", x: mul(xa, R(r)) },
        { name: "½을 빠뜨림", x: mul(x, R(2 * r)) },
        { name: "높이 자리에 반지름을 넣음", x: mul(x, R(r, 2)) },
        { name: "DC를 반지름으로 봄", x: mul(xd, R(r)) },
        { name: "DE를 AD로 봄", x: mul(xc, R(r)) },
      ],
      "TE를 BE로 봄",
      `${head} ${given} 삼각형 $DEC$의 넓이를 구하시오.`,
      [
        ...lines,
        `따라서 $\\triangle DEC=\\dfrac{1}{2}\\times${T(x)}\\times${2 * r}=${T(ans)}$이다.`,
      ],
      fg,
    );
  }
  if (row.ask === "ABE") {
    // 삼각형 ABE 의 넓이 = ½ × AB × BE = r(w − x)
    const abe = (xx: Rad) => mul(sub(R(w), xx), R(r));
    const ans = abe(x);
    return bw(
      `more|ABE|${r}|${w}`,
      "more",
      ans,
      [
        { name: "TE를 BE로 봄", x: abe(xa) },
        { name: "BE 대신 DE를 밑변으로 씀", x: mul(sub(R(k), x), R(r)) },
        { name: "삼각형 DEC의 넓이를 답함", x: mul(x, R(r)) },
        { name: "DC를 반지름으로 봄", x: abe(xd) },
        { name: "DE를 AD로 봄", x: abe(xc) },
      ],
      "TE를 BE로 봄",
      `${head} ${given} 삼각형 $ABE$의 넓이를 구하시오.`,
      [
        ...lines,
        `$${ol("BE")}=${w}-${T(x)}=${w - xn}$이므로 $\\triangle ABE=\\dfrac{1}{2}\\times${2 * r}\\times${w - xn}=${T(ans)}$이다.`,
      ],
      fg,
    );
  }
  if (row.ask === "L") {
    // AB + BE + ED + DA = 2r + (w − x) + (k − x) + w
    const per = (xx: Rad) => sub(R(2 * r + w + k + w), mul(xx, R(2)));
    const ans = per(x);
    return bw(
      `more|L|${r}|${w}`,
      "more",
      ans,
      [
        { name: "TE를 BE로 봄", x: add(per(xa), R(r)) },
        { name: "TE를 빼고 DT만 더함", x: sub(ans, R(w - xn - r)) },
        { name: "DE 대신 DC를 더함", x: sub(ans, R(k - xn - 2 * r)) },
        { name: "DE에서 CE 대신 BE를 뺌", x: add(ans, R(2 * xn - w)) },
        {
          name: "DE를 AD로 보고 CE부터 다시 구함",
          x: add(R(2 * r + 3 * w), sub(R(0), xc)),
        },
      ],
      "TE를 BE로 봄",
      `${head} ${given} 사각형 $ABED$의 둘레의 길이를 구하시오.`,
      [
        ...lines,
        `$${ol("BE")}=${w}-${T(x)}=${w - xn}$, $${ol("DE")}=${k}-${T(x)}=${k - xn}$이므로 둘레의 길이는 $${2 * r}+${w - xn}+${k - xn}+${w}=${T(ans)}$이다.`,
      ],
      fg,
    );
  }
  // 사다리꼴 ABED 의 넓이 = ½(AD + BE) × AB
  const trap = (xx: Rad) => mul(sub(R(2 * w), xx), R(r));
  const ans = trap(x);
  return bw(
    `more|trap|${r}|${w}`,
    "more",
    ans,
    [
      { name: "TE를 BE로 봄", x: trap(xa) },
      { name: "BE와 CE가 같다고 봄", x: trap(R(w, 2)) },
      { name: "DT를 구할 때 AD에서 지름을 뺌", x: trap(legX(k - r, 2 * r)) },
      { name: "DC를 반지름으로 봄", x: trap(xd) },
      { name: "DE를 AD로 봄", x: trap(xc) },
    ],
    "TE를 BE로 봄",
    `${head} ${given} 사각형 $ABED$의 넓이를 구하시오.`,
    [
      ...lines,
      `$${ol("BE")}=${w}-${T(x)}=${w - xn}$이므로 사다리꼴 $ABED$의 넓이는 $\\dfrac{1}{2}\\times(${w}+${w - xn})\\times${2 * r}=${T(ans)}$이다.`,
    ],
    fg,
  );
}

// ─── 반원의 세 접선(처분표 084) ───
//
// 지름 AB(중심 O · 반지름 r)의 두 끝에서 그은 접선과 호 위의 점 P 에서 그은 접선이 C, D 에서 만난다.
// CA = CP · DB = DP 라 CD = AC + BD, D 에서 CA 에 내린 수선으로 AB = √(CD² − (AC − BD)²) = 2√(AC·BD).
//   all — 세 선분 CA, CD, DB 와 호 AB 로 둘러싸인 넓이 = 사다리꼴 ABDC − 반원
//   C   — 두 선분 CA, CP 와 호 AP 로 둘러싸인 넓이 = 사각형 OACP − 부채꼴 OAP (AC = 3BD 일 때 ∠AOC = 60°)
// 답이 «a√3 − bπ» 처럼 π 와 다른 수가 섞여 Rad 하나로 못 적는다 — 이 꼴만 아래 mixBuilt 로 짓는다.

type SemiRow = { kind: "semi"; ac: number; bd: number; ask: "all" | "C" };
const SEMI_ROWS: readonly SemiRow[] = [
  // AC : BD 가 3 : 1 일 때만 ∠AOC 가 특수각이다(1 : 1 은 P 가 꼭대기라 넓이가 덜 갈린다)
  { kind: "semi", ac: 6, bd: 2, ask: "C" },
  { kind: "semi", ac: 8, bd: 2, ask: "all" },
  // 9 : 1 은 D 쪽이 좁아 이름표 · 치수가 호에 붙었다 — 16 : 9(CH 7 · AB 24 · CD 25)로
  { kind: "semi", ac: 16, bd: 9, ask: "all" },
  { kind: "semi", ac: 9, bd: 4, ask: "all" },
];

/** a + bπ */
type Mix = { r: Rad; p: Rad };
const mixV = (x: Mix) => num(x.r) + num(x.p) * Math.PI;
function mixT(x: Mix): string {
  if (T(x.p) === "0") return T(x.r);
  if (T(x.r) === "0") return piT(x.p);
  const minus = num(x.p) < 0;
  return `${T(x.r)}${minus ? "-" : "+"}${co(minus ? neg(x.p) : x.p, "\\pi")}`;
}
/** midV.built 와 같은 규칙(같은 값 건너뜀 · 0 이하는 하나까지 · 넷이 안 되면 던짐)으로 a + bπ 의 보기를 짓는다 */
function mixBuilt(
  key: string,
  tag: string,
  ans: Mix,
  mis: readonly { name: string; x: Mix }[],
  core: string,
  content: string,
  solution: readonly string[],
  figureSpec: unknown,
): Built {
  if (solution.length > 9) throw new Error(`해설이 길다 ${key}`);
  const a = mixV(ans);
  const keep = mis.filter((m) => !near(mixV(m.x), a));
  if (!keep.some((m) => m.name === core))
    throw new Error(`핵심 실수가 정답과 같다 ${key}`);
  const seen = [a];
  const out: string[] = [];
  let bad = 0;
  for (const m of keep) {
    const v = mixV(m.x);
    if (seen.some((s) => near(s, v))) continue;
    if (v <= 1e-9) {
      if (bad >= 1) continue;
      bad += 1;
    }
    seen.push(v);
    out.push(M(mixT(m.x)));
    if (out.length === 4) break;
  }
  if (out.length < 4) throw new Error(`${key}: 보기가 모자란다`);
  const named: Named[] = keep.map((m) => ({ name: m.name, v: mixV(m.x) }));
  return {
    key,
    tag,
    answer: a,
    named,
    core: [core],
    body: {
      content,
      answer: M(mixT(ans)),
      distractors: out,
      solution: solution.join("\n"),
      difficulty: "응용",
      facts: { ans: Math.round(a * 1e6) / 1e6 },
      figureSpec,
    } as MidGapBody,
  };
}

function semiFig(ac: number, bd: number) {
  const r = Math.sqrt(ac * bd);
  const C: XY = [-r, ac];
  const D: XY = [r, bd];
  const d = [D[0] - C[0], D[1] - C[1]];
  const t = -(C[0] * d[0]! + C[1] * d[1]!) / (d[0]! ** 2 + d[1]! ** 2);
  const pts: Record<string, XY> = {
    A: [-r, 0],
    B: [r, 0],
    O: [0, 0],
    C,
    D,
    P: [C[0] + d[0]! * t, C[1] + d[1]! * t],
  };
  const spec = fig({
    pts,
    segs: ["AB", "AC", "BD", "CD"],
    names: "ABCDOP",
    sides: { A: 225, B: -45, C: 135, D: 45, O: -90, P: 60 },
    dims: [
      { a: "A", b: "C", label: dl(ac) },
      { a: "D", b: "B", label: dl(bd) },
    ],
    size: 200,
  });
  // 반원은 맞춘 뒤에 — fit 은 원 전체의 아래쪽까지 자리를 잡는다
  const s = fit(spec) as Spec;
  const o = s.points.O!;
  const a = s.points.A!;
  s.labels = {
    ...(s.labels as object),
    O: { text: "O", dx: 0, dy: 13 },
    P: { text: "P", dx: 8, dy: -14 },
  };
  s.points.P = { ...s.points.P!, dot: true } as typeof o;
  return dot(
    {
      ...s,
      circles: {
        c: {
          center: "O",
          radius: Math.round(Math.hypot(o.x - a.x, o.y - a.y) * 1e4) / 1e4,
          draw: false,
        },
      },
      arcs: { q: { circle: "c", from: "B", to: "A", dir: "ccw" } },
    },
    "O",
  );
}

function semiItem(row: SemiRow): Built {
  const { ac, bd } = row;
  const rr = ac * bd; // r²
  const r = root(R(rr));
  const cd = ac + bd;
  const head = `선분 $AB$를 지름으로 하고 중심이 $O$인 반원이 있다. 두 점 $A$, $B$에서 각각 그은 반원의 접선이 호 $AB$ 위의 한 점 $P$에서 그은 접선과 만나는 점을 각각 $C$, $D$라 하자.`;
  const given = `$${ol("AC")}=${ac}$, $${ol("BD")}=${bd}$일 때,`;
  const ab = mul(r, R(2));
  const lines = [
    `원 밖의 한 점에서 그은 두 접선의 길이는 같으므로 $${ol("CP")}=${ol("CA")}=${ac}$, $${ol("DP")}=${ol("DB")}=${bd}$이고 $${ol("CD")}=${cd}$이다.`,
    `점 $D$에서 선분 $CA$에 내린 수선의 발을 $H$라 하면 $${ol("CH")}=${ac}-${bd}=${ac - bd}$, $${ol("DH")}=${ol("AB")}$이므로 $${ol("AB")}=\\sqrt{${cd}^{2}-${ac - bd}^{2}}=${T(ab)}$이다.`,
  ];
  const fg = semiFig(ac, bd);
  if (row.ask === "C") {
    if (ac !== 3 * bd) throw new Error("∠AOC 가 60° 가 아니다");
    // 사각형 OACP = 2 × △OAC = r·AC · 부채꼴 OAP 의 중심각 120°
    const ans: Mix = { r: mul(r, R(ac)), p: R(-rr, 3) };
    const r2 = R(cd, 2); // AB 를 CD 로 본 반지름
    return mixBuilt(
      `semi|C|${ac}|${bd}`,
      "semi",
      ans,
      [
        { name: "∠AOP를 ∠AOC로 봄", x: { r: ans.r, p: R(-rr, 6) } },
        {
          name: "중심각은 그대로 두고 넓이 식에서만 AB를 CD로 바꿈",
          x: { r: mul(r2, R(ac)), p: mul(mul(r2, r2), R(-1, 3)) },
        },
        { name: "중심각을 ∠COD로 봄", x: { r: ans.r, p: R(-rr, 4) } },
        { name: "부채꼴 대신 반원을 뺌", x: { r: ans.r, p: R(-rr, 2) } },
        { name: "부채꼴의 넓이를 더함", x: { r: ans.r, p: R(rr, 3) } },
        {
          name: "사각형 OACP를 삼각형 OAC 하나로 셈",
          x: { r: mul(r, R(ac, 2)), p: R(-rr, 3) },
        },
      ],
      "∠AOP를 ∠AOC로 봄",
      `${head} ${given} 두 선분 $CA$, $CP$와 호 $AP$로 둘러싸인 부분의 넓이를 구하시오.`,
      [
        ...lines,
        `반지름의 길이는 $${T(r)}$이고, 직각삼각형 $OAC$에서 $\\tan(\\angle AOC)=\\dfrac{${ac}}{${T(r)}}=\\sqrt{3}$이므로 $\\angle AOC=60^\\circ$이다.`,
        `$\\triangle OAC\\equiv\\triangle OPC$(RHS 합동)이므로 $\\angle AOP=2\\angle AOC=120^\\circ$이다.`,
        `따라서 구하는 넓이는 사각형 $OACP$의 넓이에서 부채꼴 $OAP$의 넓이를 뺀 $2\\times\\dfrac{1}{2}\\times${T(r)}\\times${ac}-\\pi\\times${pw(T(r))}\\times\\dfrac{120}{360}=${mixT(ans)}$이다.`,
      ],
      fg,
    );
  }
  // 사다리꼴 ABDC − 반원
  const trapR = (abx: Rad) => mul(abx, R(cd, 2));
  const semiP = (abx: Rad) => mul(mul(abx, abx), R(-1, 8));
  const ans: Mix = { r: trapR(ab), p: semiP(ab) };
  const abP = root(R(cd * cd + (ac - bd) ** 2));
  return mixBuilt(
    `semi|all|${ac}|${bd}`,
    "semi",
    ans,
    [
      // 수선을 내리지 않고 비스듬한 CD 를 사다리꼴의 높이 · 반원의 지름으로 씀
      { name: "AB를 CD로 봄", x: { r: trapR(R(cd)), p: semiP(R(cd)) } },
      {
        name: "AC×BD를 지름 AB의 제곱으로 봄",
        x: { r: trapR(r), p: semiP(r) },
      },
      {
        name: "사다리꼴의 넓이에서 ½을 빠뜨림",
        x: { r: mul(trapR(ab), R(2)), p: ans.p },
      },
      {
        name: "피타고라스에서 CH²을 더함",
        x: { r: trapR(abP), p: semiP(abP) },
      },
      {
        name: "반원 대신 원 전체를 뺌",
        x: { r: ans.r, p: mul(ans.p, R(2)) },
      },
    ],
    "AB를 CD로 봄",
    `${head} ${given} 사다리꼴 $ABDC$에서 반원을 뺀 부분의 넓이를 구하시오.`,
    [
      ...lines,
      `반지름의 길이는 $${T(r)}$이고, 사각형 $ABDC$는 $${ol("AC")}\\parallel${ol("BD")}$인 사다리꼴이다.`,
      `따라서 구하는 넓이는 사다리꼴 $ABDC$의 넓이에서 반원의 넓이를 뺀 $\\dfrac{1}{2}\\times(${ac}+${bd})\\times${T(ab)}-\\dfrac{1}{2}\\times\\pi\\times${pw(T(r))}=${mixT(ans)}$이다.`,
    ],
    fg,
  );
}

export const RECT_CATALOG = fixedCatalog(
  [...RECT_ROWS, ...SEMI_ROWS],
  (row: RectRow | SemiRow) =>
    row.kind === "semi" ? semiItem(row) : rectItem(row),
);

// ═════════════════ M3-154 부채꼴의 현 · 반지름의 연장선에 접하는 원 ═════════════════
//
// 부채꼴의 두 끝을 잇는 현 대신 호 위의 C를 거쳐 직선 OB와 만나는 현 AC를 쓴다.
// OA = 2k. D = (0, 2k√3), 원의 중심 (±r, r)을 직선 AD에 수직으로 내리면
// 바깥쪽은 A-C-T-D, 왼쪽은 A-C-D-T 순서다.
type ExRow = {
  kind: "out" | "side";
  a: number;
  ask: "r" | "OI" | "area";
  d?: number;
};
const EX_ROWS: readonly ExRow[] = [
  { kind: "out", a: 4, ask: "r" },
  { kind: "side", a: 4, ask: "area" },
  { kind: "side", a: 8, d: 15, ask: "r" },
  { kind: "out", a: 5, d: 12, ask: "OI" },
  { kind: "out", a: 20, d: 21, ask: "area" },
  { kind: "side", a: 12, d: 35, ask: "OI" },
];
function exFig({ kind, a, d }: ExRow) {
  const out = kind === "out",
    h = d === undefined ? Math.sqrt(3) : d / a;
  const ad = Math.hypot(1, h);
  const r = (ad + (out ? 1 : -1) + h) / 2;
  const x = out ? r : -r,
    at = out ? r - 1 : r + 1;
  const pts: Record<string, XY> = {
    O: [0, 0],
    A: [1, 0],
    D: [0, h],
    P: [x, 0],
    Q: [0, r],
    I: [x, r],
    T: [1 - at / ad, (at * h) / ad],
    U: [x + (out ? 0.22 : -0.22), 0],
    V: [0, out ? r + 0.2 : h],
    ...(!out && { W: [-0.24, 1.24 * h] as XY }),
  };
  if (d !== undefined) {
    const spec = fig({
      pts,
      segs: out ? ["OU", "OV", "AD"] : ["UA", "OV", "AW"],
      names: "OADIPQT",
      sides: out
        ? { O: 225, A: 270, D: 180, I: 90, P: 270, Q: 180, T: 30 }
        : { O: 315, A: 315, D: 45, I: 90, P: 270, Q: 0, T: 90 },
      rights: [["A", "O", "D"]],
      size: 350,
    });
    const fitted = fit(withCircles(spec, [["I", "P"]]));
    return ["A", "D", "P", "Q", "T", "O", "I"].reduce<Record<string, unknown>>(
      dot,
      fitted,
    );
  }
  pts.B = [0, 1];
  pts.C = [0.5, h / 2];
  // 왼쪽에 접할 때는 시계 방향으로 90° 돌려 호의 끝 B와 접점 Q를 잇는 선분 아래에 이름을 놓는다.
  if (!out) {
    for (const [key, [u, v]] of Object.entries(pts)) pts[key] = [v, -u];
  }
  const spec = fig({
    pts,
    segs: out
      ? ["OU", "OV", "AD"]
      : ["UA", "OV", "AW", ["O", "C", { dash: "4 3", stroke_width: 0.8 }]],
    names: "OABCDIPQT",
    sides: out
      ? { O: 225, A: 315, B: 180, C: 45, D: 180, I: 90, P: 270, Q: 180, T: 30 }
      : {
          O: 225,
          A: 270,
          B: 315,
          C: 270,
          D: 315,
          I: 90,
          P: 180,
          Q: 270,
          T: 315,
        },
    arc: { r: 1, from: "A", to: "B" },
    size: 365,
  });
  // fit이 원의 크기와 좌표를 같이 줄인 뒤 호를 얹어 끝점 오차를 막는다.
  const circle = withCircles(spec, [["I", "P"]]);
  const fitted = fit(circle, 300, out ? 34 : 24) as Spec;

  if (out)
    fitted.labels = {
      ...(spec.labels as object),
      C: { text: "C", dx: 12, dy: -7 },
      T: { text: "T", dx: 10, dy: -12 },
    };
  else
    fitted.labels = {
      ...(spec.labels as object),
      B: { text: "B", dx: 8, dy: 12 },
      Q: { text: "Q", dx: -7, dy: 11 },
      D: { text: "D", dx: 15, dy: 9 },
      T: { text: "T", dx: 11, dy: 13 },
    };
  // 넓은 쪽의 부채꼴만 두 숫자와 도 기호를 각 안에 담을 수 있다.
  if (!out)
    fitted.angles = {
      a_O: {
        vertex: "O",
        points: ["A", "C"],
        label: "60^\\circ",
        radius: 10,
        label_distance: 34,
      },
    };
  fitted.labels = Object.fromEntries(
    Object.entries(fitted.labels as Record<string, object>).map(
      ([k, label]) => [k, { ...label, font_size: 13 }],
    ),
  );
  const o = fitted.points.O!;
  const p = fitted.points.A!;
  fitted.circles = {
    ...(fitted.circles as object),
    c: { center: "O", radius: Math.hypot(p.x - o.x, p.y - o.y), draw: false },
  };
  return ["I", "P", "Q", "T", "B", "D", "C", "A"].reduce<
    Record<string, unknown>
  >(dot, fitted);
}

function exItem(row: ExRow): Built {
  const { kind, a, d, ask } = row;
  const out = kind === "out",
    isPi = ask === "area";
  const od = d === undefined ? R(a, 1, 3) : R(d);
  const ad = d === undefined ? 2 * a : Math.hypot(a, d);
  const rad = mul(add(R(ad + (out ? a : -a)), od), R(1, 2));
  const transform = (r: Rad) =>
    isPi ? mul(r, r) : ask === "OI" ? mul(r, R(1, 1, 2)) : r;
  const ans = transform(rad);
  const half = (n: number) => mul(add(R(n), od), R(1, 2));
  const errors: [string, Rad][] = out
    ? [
        ["AT를 AP 대신 OP로 봄", half(ad)],
        ["OD를 AD로 봄", R(2 * ad + a, 2)],
        ["AD를 OD로 봄", add(od, R(a, 2))],
        ["피타고라스를 쓰지 않고 AD를 OA와 OD의 합으로 봄", add(od, R(a))],
        ["BD를 AC의 절반으로 봄", R(9 * a, 4)],
      ]
    : [
        ["OD를 AD로 봄", R(2 * ad - a, 2)],
        ["AD를 OD로 봄", add(od, R(-a, 2))],
        ["AD에서 OA만 빼고 반지름으로 답함", R(ad - a)],
        ["BD를 AC의 절반으로 봄", R(5 * a, 4)],
        ["AT에 OP+OA 대신 OP-OA를 씀", half(ad + a)],
        ["OD를 BD로 보고 OB를 다시 더함", half(ad)],
      ];
  const mis = errors
    .filter(([name]) => d === undefined || !name.includes("BD"))
    .map(([name, r]) =>
      isPi ? piMis(name, transform(r)) : { name, x: transform(r) },
    );
  const sector = d === undefined;
  const head = sector
    ? `반지름의 길이가 $${a}$이고 중심각이 직각인 부채꼴 $OAB$의 호 $AB$ 위에 $\\angle AOC=60^\\circ$인 점 $C$가 있다. 두 반직선 $AC$, $OB$의 교점을 $D$라 하자.`
    : `$\\angle AOD=90^\\circ$인 직각삼각형 $OAD$에서 $${ol("OA")}=${a}$, $${ol("OD")}=${d}$이다.`;
  const placement = out ? "선분 $OA$를 $A$ 쪽으로" : "선분 $AO$를 $O$ 쪽으로";
  const question = {
    r: "원 $I$의 반지름의 길이",
    OI: "선분 $OI$의 길이",
    area: "원 $I$의 넓이",
  }[ask];
  const prompt = `${head} 원 $I$는 세 직선 $OA$, $OD$, $AD$에 각각 점 $P$, $Q$, $T$에서 접한다. 점 $P$가 ${placement} 연장한 부분에 있을 때, ${question}를 구하시오.`;
  const first = sector
    ? [
        `$${ol("OA")}=${ol("OC")}$이고 $\\angle AOC=60^\\circ$이므로 $\\triangle OAC$는 정삼각형이다. 따라서 $\\angle OAD=60^\\circ$이다.`,
        `직각삼각형 $OAD$에서 $${ol("AD")}=\\dfrac{${a}}{\\cos 60^\\circ}=${ad}$, $${ol("OD")}=${ad}\\times\\sin 60^\\circ=${T(od)}$이다.`,
      ]
    : [
        `피타고라스 정리에 의하여 $${ol("AD")}=\\sqrt{${a}^{2}+${d}^{2}}=${ad}$이다.`,
      ];
  const order = out
    ? [
        `$Q$가 $O$ 너머라면 $${ol("DT")}-${ol("AT")}=${ol("OD")}+${ol("OA")}>${ol("AD")}$가 되어 불가능하다. $Q$가 선분 $OD$ 위에 있어도 $${ol("AT")}+${ol("DT")}=${ol("OD")}-${ol("OA")}<${ol("AD")}$가 된다.`,
        `따라서 $O$, $D$, $Q$는 이 순서로 놓인다. $${ol("AT")}$와 $${ol("DT")}$의 차가 $${ol("AD")}$보다 작으므로 $A$, $T$, $D$가 이 순서로 놓인다.`,
      ]
    : [
        `$${ol("AT")}+${ol("DT")}\\ge ${ol("OA")}+${ol("OD")}>${ol("AD")}$이고 $${ol("AT")}-${ol("DT")}\\ge ${ol("OA")}-${ol("OD")}>-${ol("AD")}$이므로 $A$, $D$, $T$가 이 순서로 놓인다.`,
        `$Q$가 $O$ 너머이면 $${ol("AT")}-${ol("DT")}=${ol("OA")}-${ol("OD")}$이고 $D$ 너머이면 두 길이의 차가 $${ol("OA")}+${ol("OD")}$가 된다. 둘 다 $${ol("AD")}$와 다르므로 $Q$는 선분 $OD$ 위에 있다.`,
      ];
  const last =
    ask === "OI"
      ? [
          `정사각형 $OPIQ$에서 $${ol("OI")}=${T(rad)}\\times\\sqrt{2}=${T(ans)}$이다.`,
        ]
      : isPi
        ? [`원 $I$의 넓이는 $\\pi\\times${pw(T(rad))}=${piT(ans)}$이다.`]
        : [];
  const b = bw(
    `${kind}|${ask}|${a}|${d ?? "sector"}`,
    sector ? "sector" : "triangle",
    ans,
    mis,
    mis[0]!.name,
    prompt,
    [
      ...first,
      `두 반지름 $IP$, $IQ$는 각각 $OA$, $OD$에 수직이고 길이가 같으므로 사각형 $OPIQ$는 정사각형이다. 원 $I$의 반지름의 길이를 $x$라 하면 $${ol("OP")}=${ol("OQ")}=x$이다.`,
      `원 밖의 한 점에서 그은 두 접선의 길이가 같으므로 $${ol("AT")}=${ol("AP")}=x${out ? "-" : "+"}${a}$, $${ol("DT")}=${ol("DQ")}$이다.`,
      ...order,
      out
        ? `$${ol("AD")}=${ol("AT")}+${ol("DT")}$이므로 $${ad}=(x-${a})+(x-${T(od)})$이다.`
        : `$${ol("AD")}=${ol("AT")}-${ol("DT")}$이므로 $${ad}=(x+${a})-(${T(od)}-x)$이다.`,
      `따라서 $x=\\dfrac{${ad}${out ? "+" : "-"}${a}+${T(od)}}{2}=${T(rad)}$이다.`,
      ...last,
    ],
    { fig: exFig(row), ...(isPi && { ansTex: piT(ans) }) },
  );
  return isPi ? withPi(b) : b;
}
export const EX_CATALOG = fixedCatalog(EX_ROWS, exItem);

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP2_MID_Y: TypeEntry[] = [
  midGapEntry(
    "중3",
    "원의 접선",
    "M3-151",
    "원에 외접하는 등변사다리꼴과 접선이 잘라 낸 삼각형의 둘레",
    TRAP_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "원의 접선",
    "M3-152",
    "맞닿은 두 원에서 한 끝점에서 그은 접선이 자르는 현의 길이",
    TWO_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "원의 접선",
    "M3-153",
    "직사각형의 세 변에 접하는 원 · 반원의 세 접선으로 둘러싸인 넓이",
    RECT_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "원의 접선",
    "M3-154",
    "현을 연장한 직각 부채꼴과 직각삼각형의 세 직선에 접하는 원",
    EX_CATALOG.pick,
  ),
];
