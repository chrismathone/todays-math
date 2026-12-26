/**
 * 중학 보강 4차 — 중3-2 3회 B묶음 원의 접선 (midY, 2026-12-26).
 *
 * | 번호 | 꼴 |
 * | M3-151 | 원에 외접하는 등변사다리꼴(대변의 합 → 높이 = 지름) · 내접원에 접하는 선분이 잘라 낸 삼각형의 둘레 |
 * | M3-152 | 지름 위에 맞닿은 두 원 — 한 끝점에서 다른 원에 그은 접선이 자르는 현(닮음) |
 * | M3-153 | 직사각형의 세 변에 접하는 원 — 꼭짓점 D 에서 그은 접선과 직각삼각형 DEC · 반원의 세 접선과 호로 둘러싸인 넓이 |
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
  { kind: "trap", ask: "circle", a: 2, b: 8 },
  { kind: "trap", ask: "circle", a: 4, b: 9 },
  { kind: "trap", ask: "circle", a: 9, b: 16 },
  { kind: "trap", ask: "area", a: 1, b: 4 },
  { kind: "trap", ask: "area", a: 3, b: 12 },
  { kind: "trap", ask: "area", a: 4, b: 16 },
  { kind: "cut", a: 5, b: 6, c: 7 },
  { kind: "cut", a: 6, b: 8, c: 10 },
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
  const wrongLeg = root(add(R((a + b) ** 2), mul(R(-1), mul(bh, bh))));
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
          piMis("다리의 길이를 지름으로 봄", mul(leg, leg, R(1, 4))),
          piMis("다리를 두 밑변의 합으로 봄", mul(wrongLeg, wrongLeg, R(1, 4))),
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
      { name: "½을 빠뜨림", x: mul(R(a + b), h) },
      { name: "높이를 반지름으로 봄", x: mul(R(a + b, 4), h) },
      { name: "다리를 두 밑변의 합으로 봄", x: mul(R(a + b, 2), wrongLeg) },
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
  // 접선 DE 는 BC 와 평행하게 원의 위쪽에(y = 2r)
  const t = (2 * r) / ay;
  const pts: Record<string, XY> = {
    A: [ax, ay],
    B: [0, 0],
    C: [a, 0],
    // B → A, C → A 를 높이 2r 만큼 올라간 자리
    D: [ax * t, 2 * r],
    E: [a + (ax - a) * t, 2 * r],
    I: [ix, r],
    T: [ix, 2 * r],
  };
  const spec = fig({
    pts,
    segs: ["AD", "DB", "BC", "CE", "EA", "DE"],
    names: "ABCDE",
    size: 200,
  });
  return fit(withCircles(spec, [["I", "T"]]));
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
    `삼각형 $ABC$에서 $${ol("AB")}=${c}$, $${ol("BC")}=${a}$, $${ol("CA")}=${b}$이다. 삼각형 $ABC$의 내접원에 접하는 선분 $DE$를 그었더니 점 $D$는 변 $AB$ 위, 점 $E$는 변 $AC$ 위에 있었다. 삼각형 $ADE$의 둘레의 길이를 구하시오.`,
    [
      `내접원이 변 $AB$, $BC$, $CA$, 선분 $DE$와 접하는 점을 각각 $P$, $Q$, $R$, $T$라 하자.`,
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
  // 같은 두 원 — 주는 것과 묻는 것의 짝으로 가른다(배수는 같은 문항)
  | {
      kind: "eq2";
      given: "r" | "AB" | "AP" | "AT";
      v: Rad;
      ask: "AP" | "PT" | "AB";
    }
  // 다른 두 원 — 반지름의 비가 모두 다르다(a : b 와 b : a 는 그림이 다르다)
  | { kind: "uneq"; a: number; b: number; ask: "AP" | "PT" };

const TWO_ROWS: readonly TwoRow[] = [
  { kind: "eq2", given: "r", v: R(3), ask: "AP" },
  { kind: "eq2", given: "AB", v: R(8), ask: "PT" },
  { kind: "eq2", given: "AP", v: R(8, 1, 2), ask: "AB" },
  { kind: "eq2", given: "AT", v: R(10, 1, 2), ask: "AP" },
  { kind: "uneq", a: 5, b: 4, ask: "AP" },
  { kind: "uneq", a: 5, b: 15, ask: "PT" },
  { kind: "uneq", a: 2, b: 1, ask: "AP" },
  { kind: "uneq", a: 3, b: 2, ask: "AP" },
  // 3 : 1 은 P 와 T 가 붙어 이름표가 제 점을 떠난다 — 1 : 2 로
  { kind: "uneq", a: 2, b: 4, ask: "AP" },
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
    // 접점 T 는 원 N 의 반지름을 따라 바깥으로 · P 는 원 M 안쪽(현 아래)으로 — T 와 붙지 않게
    // 중심은 지름 아래 · C 는 두 원이 맞닿는 틈이 좁아 원 N 안쪽 아래로
    sides: {
      A: 180,
      B: 0,
      C: -50,
      M: -90,
      N: -90,
      T: rad(pts.N!, pts.T!),
      // b < 2a 면 원 M 안쪽(현 아래) · b > 2a 면 P 가 원 N 밖이라 원 M 의 반지름을 따라 바깥
      // b = 2a 면 P 가 원 N 에 닿아 양쪽이 좁다 — 엔진이 고른다
      ...(b < 2 * a && { P: rad(pts.P!, pts.M!) }),
      ...(b > 2 * a && { P: rad(pts.M!, pts.P!) }),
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
  return dot(dot(fitted, "M"), "N");
}

function twoItem(row: TwoRow): Built {
  const head = `선분 $AB$ 위의 점 $C$에 대하여 두 선분 $AC$, $CB$를 각각 지름으로 하는 두 원의 중심을 각각 $M$, $N$이라 하자. 점 $A$에서 원 $N$에 그은 접선의 접점을 $T$라 하고, 이 접선이 원 $M$과 만나는 점 중 $A$가 아닌 점을 $P$라 하자.`;
  // 같은 두 원은 반지름 r 을 먼저 정한다
  const r =
    row.kind === "uneq"
      ? null
      : row.given === "r"
        ? row.v
        : row.given === "AB"
          ? mul(row.v, R(1, 4))
          : row.given === "AP"
            ? // AP = (4√2/3) r → r = (3√2/8) AP
              mul(row.v, R(3, 8, 2))
            : mul(row.v, R(1, 4, 2));
  const a = row.kind === "uneq" ? R(row.a) : r!;
  const b = row.kind === "uneq" ? R(row.b) : r!;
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
  const ptMis: Mis[] = [
    { name: "AP를 답함", x: L.ap },
    { name: "AT를 답함", x: L.at },
    { name: "AT에서 AH만 뺌", x: sub(L.at, L.ah) },
    { name: "AN을 두 반지름의 합으로 봄", x: W1.pt },
    { name: "AN을 AB로 봄", x: W2.pt },
    { name: "닮음에서 MH를 AH로 봄", x: sub(L.at, mul(L.mh, R(2))) },
    // 길이가 0 이하로 나오는 실수는 보기가 되지 않는다
  ].filter((m) => num(m.x) > 0);
  if (row.kind === "uneq") {
    const given = `$${ol("AC")}=${2 * row.a}$, $${ol("CB")}=${2 * row.b}$`;
    const key = `uneq|${row.a}|${row.b}|${row.ask}`;
    if (row.ask === "AP")
      return bw(
        key,
        "uneq",
        L.ap,
        apMis,
        "현의 절반 AH만 구함",
        `${head} ${given}일 때, 선분 $AP$의 길이를 구하시오.`,
        steps,
        { fig: twoFig(row.a, row.b) },
      );
    return bw(
      key,
      "uneq",
      L.pt,
      ptMis,
      "AT에서 AH만 뺌",
      `${head} ${given}일 때, 선분 $PT$의 길이를 구하시오.`,
      [
        ...steps,
        `따라서 $${ol("PT")}=${ol("AT")}-${ol("AP")}=${T(L.at)}-${T(L.ap)}=${T(L.pt)}$이다.`,
      ],
      { fig: twoFig(row.a, row.b) },
    );
  }
  const same = `두 원의 반지름의 길이가 같고`;
  const key = `eq2|${row.given}|${T(row.v)}|${row.ask}`;
  const f = { fig: twoFig(1, 1) };
  if (row.given === "r")
    return bw(
      key,
      "eq2",
      L.ap,
      apMis,
      "현의 절반 AH만 구함",
      `${head} 두 원의 반지름의 길이가 모두 $${T(row.v)}$일 때, 선분 $AP$의 길이를 구하시오.`,
      steps,
      f,
    );
  if (row.given === "AB")
    return bw(
      key,
      "eq2",
      L.pt,
      ptMis,
      "AT에서 AH만 뺌",
      `${head} ${same} $${ol("AB")}=${T(row.v)}$일 때, 선분 $PT$의 길이를 구하시오.`,
      [
        `두 원의 반지름의 길이를 $r$이라 하면 $${ol("AB")}=4r=${T(row.v)}$이므로 $r=${T(r!)}$이다.`,
        ...steps,
        `따라서 $${ol("PT")}=${ol("AT")}-${ol("AP")}=${T(L.at)}-${T(L.ap)}=${T(L.pt)}$이다.`,
      ],
      f,
    );
  // 길이 하나에서 반지름을 거꾸로 — 반지름 r 로 두고 같은 줄을 세운다
  const rLines = [
    `두 원의 반지름의 길이를 $r$이라 하면 $${ol("AM")}=r$, $${ol("AN")}=3r$, $${ol("NT")}=r$이다.`,
    `접선은 접점을 지나는 반지름에 수직이므로 $\\angle ATN=90^\\circ$이고 $${ol("AT")}=\\sqrt{(3r)^{2}-r^{2}}=2\\sqrt{2}r$이다.`,
    `점 $M$에서 현 $AP$에 내린 수선의 발을 $H$라 하면 원의 중심에서 현에 내린 수선은 현을 이등분하므로 $${ol("AP")}=2${ol("AH")}$이다.`,
    `$\\triangle AHM\\sim\\triangle ATN$(AA 닮음)이므로 $${ol("AH")}=2\\sqrt{2}r\\times\\dfrac{r}{3r}=\\dfrac{2\\sqrt{2}}{3}r$, $${ol("AP")}=\\dfrac{4\\sqrt{2}}{3}r$이다.`,
  ];
  if (row.given === "AP") {
    const ab = mul(r!, R(4));
    return bw(
      key,
      "eq2",
      ab,
      [
        // AP 를 AH = (2√2/3) r 로 본 실수 → r = (3√2/4) AP
        { name: "AH를 AP로 봄", x: mul(row.v, R(3, 4, 2), R(4)) },
        { name: "원 하나의 지름만 답함", x: mul(r!, R(2)) },
        { name: "반지름을 답함", x: r! },
        { name: "AP를 AT로 봄", x: mul(row.v, R(1, 4, 2), R(4)) },
      ],
      "AH를 AP로 봄",
      `${head} ${same} $${ol("AP")}=${T(row.v)}$일 때, 선분 $AB$의 길이를 구하시오.`,
      [
        ...rLines,
        `$\\dfrac{4\\sqrt{2}}{3}r=${T(row.v)}$에서 $r=${T(r!)}$이다.`,
        `따라서 $${ol("AB")}=4r=${T(ab)}$이다.`,
      ],
      f,
    );
  }
  return bw(
    key,
    "eq2",
    L.ap,
    apMis,
    "현의 절반 AH만 구함",
    `${head} ${same} $${ol("AT")}=${T(row.v)}$일 때, 선분 $AP$의 길이를 구하시오.`,
    [
      ...rLines,
      `$2\\sqrt{2}r=${T(row.v)}$에서 $r=${T(r!)}$이므로 $${ol("AP")}=\\dfrac{4\\sqrt{2}}{3}\\times${T(r!)}=${T(L.ap)}$이다.`,
    ],
    f,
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
  { kind: "len", r: 2, w: 6, ask: "CE" },
  { kind: "len", r: 6, w: 15, ask: "DE" },
  { kind: "len", r: 12, w: 28, ask: "BE" },
  { kind: "len", r: 4, w: 20, ask: "DE" },
  { kind: "more", r: 5, w: 30, ask: "S" },
  { kind: "more", r: 15, w: 40, ask: "L" },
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
    T: [D[0] + d[0]! * t, D[1] + d[1]! * t],
  };
  const spec = fig({
    pts,
    segs: ["AB", "BE", "EC", "CD", "DA", "DE"],
    names: "ABCDEO",
    // O 는 오른쪽 위 — 왼쪽은 AB 의 치수와 붙는다
    sides: { A: 135, B: 225, C: -45, D: 45, E: -90, O: 45 },
    dims: dims.map(([a, b], i) => ({ a, b, label: dl(vals[i]!) })),
    size: 200,
  });
  return dot(fit(withCircles(spec, [["O", "T"]])), "O");
}

function rectItem(row: RectRow): Built {
  const { r } = row;
  const head = `직사각형 $ABCD$의 세 변 $AB$, $BC$, $DA$에 접하는 원 $O$가 있다. 꼭짓점 $D$에서 원 $O$에 그은 두 접선 중 변 $DA$가 아닌 접선이 변 $BC$와 만나는 점을 $E$라 하자.`;
  const tan = [
    `원 $O$와 변 $DA$, $BC$, 선분 $DE$의 접점을 각각 $P$, $Q$, $T$라 하면 원의 반지름의 길이는 $\\dfrac{1}{2}${ol("AB")}=${r}$이고 $${ol("AP")}=${ol("BQ")}=${r}$이다.`,
    `원 밖의 한 점에서 그은 두 접선의 길이는 같으므로 $${ol("DT")}=${ol("DP")}$, $${ol("ET")}=${ol("EQ")}$이다.`,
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
            { name: "DE를 답함", x: R(k - xn) },
          ]
        : row.ask === "DE"
          ? [
              // DE 는 빗변이라 DC 보다 길다 — DC 보다 짧은 실수는 뒤로(풀지 않고 지워진다)
              { name: "DE를 DC+CE로 셈", x: R(2 * r + xn) },
              { name: "TE를 CE로 봄", x: R(w - r + xn) },
              { name: "CE를 답함", x },
              { name: "BE를 답함", x: R(w - xn) },
              { name: "TE를 빠뜨리고 DT만 답함", x: R(w - r) },
            ]
          : [
              { name: "CE를 답함", x },
              { name: "QE를 답함", x: R(w - xn - r) },
            ]),
      { name: "DC를 반지름으로 봄", x: pick(xd) },
      { name: "DE를 AD로 봄", x: row.ask === "DE" ? R(w) : pick(xc) },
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
        { name: "높이를 반지름으로 봄", x: mul(x, R(r, 2)) },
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
        { name: "½을 빠뜨림", x: mul(ans, R(2)) },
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
        { name: "TE를 BE로 봄", x: per(xa) },
        { name: "삼각형 DEC의 둘레를 답함", x: R(2 * w) },
        { name: "둘레에서 AB를 빠뜨림", x: sub(ans, R(2 * r)) },
        { name: "DC를 반지름으로 봄", x: per(xd) },
        { name: "DE를 AD로 봄", x: add(R(2 * r + 2 * w), sub(R(w), xc)) },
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
      { name: "½을 빠뜨림", x: mul(ans, R(2)) },
      { name: "삼각형 DEC의 넓이를 답함", x: mul(x, R(r)) },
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

function semiFig(ac: number, bd: number, ask: SemiRow["ask"]) {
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
    names: ask === "C" ? "ABCDOP" : "ABCDO",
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
  const fg = semiFig(ac, bd, row.ask);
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
          name: "AB를 CD로 봄",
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
    `${head} ${given} 세 선분 $CA$, $CD$, $DB$와 호 $AB$로 둘러싸인 부분의 넓이를 구하시오.`,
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
// 중심각 θ(60° · 90° · 120°), 반지름 a 인 부채꼴 OAB. 세 직선 OA, OB, AB 에 접하는 원 둘(처분표 081).
//   out  — 선분 AB 와 두 반지름의 연장선에 접한다. 접선의 길이로 OP = OQ = (OA + OB + AB)/2,
//          OI 는 ∠POQ = θ 를 이등분 → 반지름 = OP·tan(θ/2)
//   side — 선분 OA 와 직선 OB(O 쪽 연장) · 직선 AB(A 쪽 연장)에 접하고 부채꼴 밖. BQ = BT 에서
//          a + OP = AB + (a − OP) → OP = AB/2, ∠POQ = 180° − θ → 반지름 = OP·tan(90° − θ/2)
// 🔴 side 의 OI 는 늘 OA 와 같다(발문의 수만으로 맞는다) — 묻지 않는다.
// 🔴 side 90° 는 θ/2 와 90° − θ/2 가 같아 핵심 실수가 정답과 겹친다 — 원의 넓이로 묻고 핵심 실수를 바꾼다.

type Th = 60 | 90 | 120;
type Hf = 30 | 45 | 60;
type ExAsk = "r" | "OI" | "S" | "area";
type ExRow = { kind: "out" | "side"; th: Th; a: number; ask: ExAsk };
const EX_ROWS: readonly ExRow[] = [
  { kind: "out", th: 90, a: 4, ask: "r" },
  { kind: "out", th: 60, a: 6, ask: "r" },
  { kind: "out", th: 120, a: 2, ask: "r" },
  { kind: "out", th: 60, a: 4, ask: "OI" },
  { kind: "out", th: 90, a: 2, ask: "S" },
  { kind: "side", th: 60, a: 4, ask: "r" },
  { kind: "side", th: 120, a: 6, ask: "r" },
  { kind: "side", th: 90, a: 6, ask: "area" },
  { kind: "side", th: 120, a: 4, ask: "S" },
  { kind: "side", th: 60, a: 2, ask: "area" },
];

const SIN: Record<Hf, Rad> = { 30: R(1, 2), 45: R(1, 2, 2), 60: R(1, 2, 3) };
const sinH = (d: Hf) => SIN[d];
const cosH = (d: Hf) => SIN[(90 - d) as Hf];
const tanH = (d: Hf) => div(sinH(d), cosH(d));
const dg = (d: number) => `${d}^\\circ`;

function exFig(row: ExRow) {
  const { th, a } = row;
  const t = (th * Math.PI) / 180;
  const ab = 2 * a * Math.sin(t / 2);
  const pol = (d: number, k: number): XY => [
    k * Math.cos((d * Math.PI) / 180),
    k * Math.sin((d * Math.PI) / 180),
  ];
  const pts: Record<string, XY> = { O: [0, 0] };
  let segs: string[];
  let I: XY;
  let rr: number;
  const ask = row.ask;
  const named = ask === "S" ? "PQI" : ask === "OI" ? "I" : "";
  if (row.kind === "out") {
    // 부채꼴을 위로 — OA 는 왼쪽 위, OB 는 오른쪽 위
    const op = (2 * a + ab) / 2;
    rr = op * Math.tan(t / 4);
    const da = 90 + th / 2;
    const db = 90 - th / 2;
    pts.A = pol(da, a);
    pts.B = pol(db, a);
    pts.P = pol(da, op);
    pts.Q = pol(db, op);
    I = pol(90, op / Math.cos(t / 4));
    // 접점 너머로 조금 더 — 연장선이 접점에서 끊기지 않게
    pts.p = pol(da, op + 0.35 * rr);
    pts.q = pol(db, op + 0.35 * rr);
    segs = ["Op", "Oq", "AB"];
  } else {
    // OA 는 오른쪽 수평, B 는 위 — 원은 OA 아래
    const op = ab / 2;
    const x = 90 - th / 4;
    rr = op * Math.tan((x * Math.PI) / 180);
    pts.A = [a, 0];
    pts.B = pol(th, a);
    pts.P = [op, 0];
    pts.Q = pol(th + 180, op);
    I = [op, -rr];
    const B = pts.B;
    const A = pts.A;
    const u = [A[0] - B[0], A[1] - B[1]];
    const ul = Math.hypot(u[0]!, u[1]!);
    // T: 직선 BA 의 A 너머 접점(BT = a + OP)
    const bt = a + op;
    pts.T = [B[0] + (u[0]! / ul) * bt, B[1] + (u[1]! / ul) * bt];
    pts.q = pol(th + 180, op + 0.35 * rr);
    pts.t = [
      B[0] + (u[0]! / ul) * (bt + 0.35 * rr),
      B[1] + (u[1]! / ul) * (bt + 0.35 * rr),
    ];
    segs = ["OA", "Bq", "Bt"];
  }
  pts.I = I;
  if (named.includes("P") || named.includes("Q")) segs.push("IP", "IQ");
  const sides: Record<string, number> =
    row.kind === "out"
      ? { O: -90, A: 180, B: 0, P: 180, Q: 0, I: 90 }
      : { O: 180, A: 45, B: 90, P: 90, Q: 180, I: 0 };
  const spec = fig({
    pts,
    segs,
    names: `OAB${named}`,
    sides,
    ...(th === 90
      ? { rights: [["A", "O", "B"] as const] }
      : { angles: [{ v: "O", a: "A", b: "B", label: dg(th) }] }),
    dims: [{ a: "O", b: "A", label: dl(a) }],
    size: 200,
  });
  // 원이 지나는 접점 — out 은 P, side 도 P
  const s = fit(withCircles(spec, [["I", "P"]])) as Spec & {
    circles: Record<string, unknown>;
  };
  const o = s.points.O!;
  const A = s.points.A!;
  const withArc = {
    ...s,
    circles: {
      ...s.circles,
      c: {
        center: "O",
        radius: Math.round(Math.hypot(o.x - A.x, o.y - A.y) * 1e4) / 1e4,
        draw: false,
      },
    },
    arcs: {
      q:
        row.kind === "out"
          ? { circle: "c", from: "B", to: "A", dir: "ccw" }
          : { circle: "c", from: "A", to: "B", dir: "ccw" },
    },
  };
  void rr;
  return named.includes("I") ? dot(withArc, "I") : withArc;
}

function exItem(row: ExRow): Built {
  const { th, a, kind, ask } = row;
  const h = (th / 2) as Hf;
  const X = (kind === "out" ? h : 90 - h) as Hf;
  const ab = th === 60 ? R(a) : th === 90 ? R(a, 1, 2) : R(a, 1, 3);
  const op =
    kind === "out" ? mul(add(R(2 * a), ab), R(1, 2)) : mul(ab, R(1, 2));
  // 묻는 값 — OP 와 ∠POI 로
  const value = (p: Rad, x: Hf) => {
    const r = mul(p, tanH(x));
    if (ask === "r") return r;
    if (ask === "OI") return div(p, cosH(x));
    if (ask === "S") return mul(p, r);
    return mul(r, r); // 원의 넓이의 π 계수
  };
  const ans = value(op, X);
  // 실수 — OP 를 잘못 구하거나 ∠POI 를 잘못 본 것
  const base: Mis[] =
    kind === "out"
      ? [
          { name: "OP를 OA로 봄", x: value(R(a), X) },
          { name: "둘레를 반으로 나누지 않음", x: value(mul(op, R(2)), X) },
          ...(th === 60
            ? [{ name: "∠POI를 ∠AOB로 봄", x: value(op, 60) }]
            : []),
          ...(th !== 60
            ? [{ name: "AB를 OA로 봄", x: value(R(3 * a, 2), X) }]
            : []),
        ]
      : [
          ...(th !== 90
            ? [{ name: "∠POI를 ∠AOB의 절반으로 봄", x: value(op, h) }]
            : []),
          { name: "OP를 AB로 봄", x: value(ab, X) },
          { name: "OP를 OA로 봄", x: value(R(a), X) },
        ];
  const r = mul(op, tanH(X));
  const oi = div(op, cosH(X));
  const extra: Mis[] =
    ask === "r"
      ? [
          { name: "tan 대신 sin을 씀", x: mul(op, sinH(X)) },
          { name: "OI를 반지름으로 봄", x: oi },
        ]
      : ask === "OI"
        ? [
            { name: "cos 대신 sin을 씀", x: div(op, sinH(X)) },
            { name: "OI 대신 반지름을 답함", x: r },
          ]
        : ask === "S"
          ? [
              { name: "삼각형 OPI 하나만 셈", x: mul(op, r) },
              { name: "OP×OI로 셈", x: mul(op, oi) },
            ]
          : [
              { name: "넓이 대신 원의 둘레를 구함", x: mul(r, R(2)) },
              { name: "OI를 반지름으로 봄", x: mul(oi, oi) },
            ];
  if (ask === "S")
    extra[0] = { name: "삼각형 OPI 하나만 셈", x: mul(mul(op, r), R(1, 2)) };
  const core =
    kind === "out"
      ? "OP를 OA로 봄"
      : th === 90
        ? "OP를 AB로 봄"
        : "∠POI를 ∠AOB의 절반으로 봄";
  const mis = [...base, ...extra];
  const isPi = ask === "area";
  const data = `중심각의 크기가 $${dg(th)}$이고 반지름의 길이가 $${a}$인 부채꼴 $OAB$가 있다.`;
  const circle =
    kind === "out"
      ? `현 $AB$와 두 반지름 $OA$, $OB$의 연장선에 모두 접하는 원이 있다.`
      : `선분 $OA$와 두 직선 $OB$, $AB$에 모두 접하고 부채꼴의 바깥에 있는 원이 있다.`;
  const q =
    ask === "r"
      ? `이 원의 반지름의 길이를 구하시오.`
      : ask === "OI"
        ? `이 원의 중심을 $I$라 할 때, 선분 $OI$의 길이를 구하시오.`
        : ask === "area"
          ? `이 원의 넓이를 구하시오.`
          : kind === "out"
            ? `이 원의 중심을 $I$, 이 원이 반지름 $OA$, $OB$의 연장선과 접하는 점을 각각 $P$, $Q$라 할 때, 사각형 $OPIQ$의 넓이를 구하시오.`
            : `이 원의 중심을 $I$, 이 원이 선분 $OA$, 반지름 $OB$의 연장선과 접하는 점을 각각 $P$, $Q$라 할 때, 사각형 $OPIQ$의 넓이를 구하시오.`;
  const abLine =
    th === 60
      ? `$\\triangle OAB$는 정삼각형이므로 $${ol("AB")}=${a}$이다.`
      : th === 90
        ? `$${ol("AB")}=\\sqrt{${a}^{2}+${a}^{2}}=${T(ab)}$이다.`
        : `점 $O$에서 현 $AB$에 내린 수선의 발을 $M$이라 하면 $\\angle AOM=60^\\circ$이므로 $${ol("AM")}=${a}\\times\\dfrac{\\sqrt{3}}{2}=${T(mul(ab, R(1, 2)))}$, $${ol("AB")}=${T(ab)}$이다.`;
  const names =
    kind === "out"
      ? `원의 중심을 $I$, 원이 두 반지름 $OA$, $OB$의 연장선, 현 $AB$와 접하는 점을 각각 $P$, $Q$, $T$라 하자.`
      : `원의 중심을 $I$, 원이 선분 $OA$, 반지름 $OB$의 연장선, 현 $AB$의 연장선과 접하는 점을 각각 $P$, $Q$, $T$라 하자.`;
  const opLines =
    kind === "out"
      ? [
          `원 밖의 한 점에서 그은 두 접선의 길이는 같으므로 $${ol("AP")}=${ol("AT")}$, $${ol("BQ")}=${ol("BT")}$, $${ol("OP")}=${ol("OQ")}$이다.`,
          `$${ol("OP")}+${ol("OQ")}=${ol("OA")}+${ol("OB")}+${ol("AB")}$이므로 $${ol("OP")}=\\dfrac{1}{2}\\times(${a}+${a}+${T(ab)})=${T(op)}$이다.`,
        ]
      : [
          `원 밖의 한 점에서 그은 두 접선의 길이는 같으므로 $${ol("AP")}=${ol("AT")}$, $${ol("BQ")}=${ol("BT")}$, $${ol("OP")}=${ol("OQ")}$이다.`,
          `$${ol("OP")}=x$라 하면 $${ol("BQ")}=${a}+x$, $${ol("BT")}=${T(ab)}+(${a}-x)$이므로 $x=${T(op)}$이다.`,
        ];
  const angLine =
    kind === "out"
      ? `$\\angle OPI=\\angle OQI=90^\\circ$이고 $\\triangle OPI\\equiv\\triangle OQI$(RHS 합동)이므로 $\\angle POI=\\dfrac{1}{2}\\angle AOB=${dg(X)}$이다.`
      : `$\\angle POQ=180^\\circ-${dg(th)}=${dg(180 - th)}$이고 $\\triangle OPI\\equiv\\triangle OQI$(RHS 합동)이므로 $\\angle POI=${dg(X)}$이다.`;
  const rLine = `직각삼각형 $OPI$에서 반지름의 길이는 $${ol("IP")}=${T(op)}\\times\\tan ${dg(X)}=${T(r)}$이다.`;
  const last =
    ask === "r"
      ? [rLine]
      : ask === "OI"
        ? [
            `직각삼각형 $OPI$에서 $${ol("OI")}=\\dfrac{${ol("OP")}}{\\cos ${dg(X)}}=${T(ans)}$이다.`,
          ]
        : ask === "S"
          ? [
              rLine,
              `따라서 사각형 $OPIQ$의 넓이는 $2\\times\\dfrac{1}{2}\\times${T(op)}\\times${T(r)}=${T(ans)}$이다.`,
            ]
          : [
              rLine,
              `따라서 원의 넓이는 $\\pi\\times${pw(T(r))}=${piT(ans)}$이다.`,
            ];
  const b = bw(
    `${kind}|${ask}|${th}|${a}`,
    kind,
    ans,
    isPi ? mis.map((m) => piMis(m.name, m.x)) : mis,
    core,
    `${data} ${circle} ${q}`,
    [names, abLine, ...opLines, angLine, ...last],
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
];
