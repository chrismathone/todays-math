/**
 * 중학 보강 4차 — 중3-2 3회 B묶음 원의 접선 (midY, 2026-12-26).
 *
 * | 번호 | 꼴 |
 * | M3-151 | 원에 외접하는 등변사다리꼴(대변의 합 → 높이 = 지름) · 내접원에 접하는 선분이 잘라 낸 삼각형의 둘레 |
 *
 * 🔴 중3 도구만 — 원주각은 이 단원 뒤에 배운다. 접선의 길이 · 접선 ⊥ 반지름 · 피타고라스 · 닮음만 쓴다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다(bw — midW 와 같은 규칙).
 */
import type { TypeEntry } from "../types";
import { add, mul } from "./midD";
import { type Built, fixedCatalog } from "./midKit";
import { fig, ol, R, root, T, type XY } from "./midV";
import { bw, fit } from "./midW";
import { piMis, piT, pw, withCircles, withPi } from "./midX";
import { midGapEntry } from "./shared";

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

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP2_MID_Y: TypeEntry[] = [
  midGapEntry(
    "중3",
    "원의 접선",
    "M3-151",
    "원에 외접하는 등변사다리꼴과 접선이 잘라 낸 삼각형의 둘레",
    TRAP_CATALOG.pick,
  ),
];
