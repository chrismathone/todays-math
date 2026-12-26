/**
 * 중학 보강 4차 — 중3-2 3회 원과 현 (midX, 2026-12-26).
 *
 * | 번호 | 꼴 |
 * | M3-148 | 두 길이의 변이 번갈아 있는 내접 팔각형 — 이웃한 두 변의 중심각의 합이 직각 → 반지름 · 넓이 |
 * | M3-149 | 외심과 내심이 같은 삼각형(정삼각형)의 넓이 · 중심에서 두 현까지의 거리가 같은 삼각형의 넓이 |
 * | M3-150 | 원 위의 점이 중심에 오게 접은 호와 현 · 동심원에서 큰 원의 현이 작은 원과 만날 때 두 원 사이의 넓이 |
 *
 * 🔴 중3 도구만 — 원주각은 이 단원 뒤에 배운다. 각은 이등변삼각형 · 사각형의 내각의 합으로만 구한다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다(bw — midW 와 같은 규칙).
 * 🔴 π 가 든 답은 π 의 계수로 계산하고 글에만 π 를 붙인다(facts.ans 는 π 를 곱한 값).
 */
import type { TypeEntry } from "../types";
import { add, mul, type Rad } from "./midD";
import { type Built, fixedCatalog } from "./midKit";
import {
  cosD,
  deg,
  div,
  dl,
  fig,
  type Mis,
  ol,
  R,
  root,
  T,
  tanD,
  type XY,
} from "./midV";
import { bw, co, fit, polar, sinA, sx } from "./midW";
import { midGapEntry } from "./shared";

// ───────────────────────────── 공용 ─────────────────────────────

type Sp = 30 | 45 | 60;
const sq = (x: Rad) => mul(x, x);
/** 제곱 — 자연수면 괄호 없이, 분수는 \left( \right), 그 밖은 ( ) */
const pw = (t: string) =>
  /^\d+$/.test(t)
    ? `${t}^{2}`
    : t.includes("\\dfrac")
      ? `\\left(${t}\\right)^{2}`
      : `(${t})^{2}`;
/** 계수 × π 의 글 */
const piT = (x: Rad) => co(x, "\\pi");
/** π 가 든 답 — 보기 · 정답 글에 π 를 붙이고 facts.ans 는 π 를 곱한 값 */
function withPi(b: Built): Built {
  const body = b.body as Built["body"] & { facts?: { ans?: number } };
  return {
    ...b,
    body: {
      ...body,
      facts: { ans: Math.round(b.answer * Math.PI * 1e6) / 1e6 },
    },
  };
}
const piMis = (name: string, x: Rad): Mis => ({ name, x, tex: piT(x) });
type Spec = Record<string, unknown> & {
  points: Record<string, { x: number; y: number }>;
};
/** 치수를 안쪽(원의 중심 쪽)에 — 바깥은 원의 호와 부딪친다 */
function dimsIn(spec: Record<string, unknown>): Record<string, unknown> {
  const dims = spec.dimensions as Record<string, object> | undefined;
  if (!dims) return spec;
  return {
    ...spec,
    dimensions: Object.fromEntries(
      Object.entries(dims).map(([k, v]) => [k, { ...v, side: "in" }]),
    ),
  };
}
/** 중심이 같은 원 여럿 — fig() 의 점 좌표에서 반지름을 잰다 */
function withCircles(
  spec: Record<string, unknown>,
  list: readonly (readonly [string, string])[],
): Record<string, unknown> {
  const s = spec as Spec;
  const circles: Record<string, unknown> = {};
  list.forEach(([c, on], i) => {
    const p = s.points[c]!;
    const q = s.points[on]!;
    circles[`c${i}`] = {
      center: c,
      radius: Math.round(Math.hypot(p.x - q.x, p.y - q.y) * 1e4) / 1e4,
    };
  });
  return { ...s, circles };
}

// ═════════════════ M3-148 두 길이의 변이 번갈아 있는 내접 팔각형 ═════════════════

type OctRow = { ask: "r" | "S"; p: number; q: number };
const OCT_ROWS: readonly OctRow[] = [
  { ask: "r", p: 3, q: 1 },
  // 두 변을 맞바꾼 팔각형은 같은 도형이다 — √2 : 1 은 1 : √2(1|2)와 같아 1 : 5 로(r19 검토)
  { ask: "r", p: 1, q: 5 },
  { ask: "r", p: 2, q: 1 },
  { ask: "r", p: 1, q: 2 },
  { ask: "r", p: 3, q: 2 },
  { ask: "S", p: 1, q: 3 },
  // 2√2 : 3 은 3√2 : 4(3|4)를 맞바꾼 것 — 2√2 : 5 로(r19 검토)
  { ask: "S", p: 2, q: 5 },
  { ask: "S", p: 1, q: 4 },
  { ask: "S", p: 3, q: 4 },
];

function octFig(p: number, q: number) {
  const r = Math.sqrt((p * p + (p + q) ** 2) / 2);
  const al = (2 * Math.asin((p * Math.SQRT2) / (2 * r)) * 180) / Math.PI;
  const steps = [al, 90 - al, al, 90 - al, al, 90 - al, al];
  const pts: Record<string, XY> = { O: [0, 0] };
  // 꼭짓점의 이름표는 반지름을 따라 바깥으로 — 원과 변 사이에 끼지 않게
  const sides: Record<string, number> = { O: 90 };
  let d = 90 + al / 2;
  const names = "ABCDEFGH";
  pts.A = polar(r, d);
  sides.A = d;
  steps.forEach((s, i) => {
    d -= s;
    pts[names[i + 1]!] = polar(r, d);
    sides[names[i + 1]!] = d;
  });
  const segs = [...names].map((n, i) => `${n}${names[(i + 1) % 8]}`);
  const spec = fit(
    withCircles(fig({ pts, segs, names: `${names}O`, sides, size: 200 }), [
      ["O", "A"],
    ]),
  ) as Spec;
  // 중심 O 는 어느 선에도 닿지 않는다 — 점을 찍는다
  return {
    ...spec,
    points: { ...spec.points, O: { ...spec.points.O!, dot: true } },
  };
}

function octItem({ ask, p, q }: OctRow): Built {
  const a = R(p, 1, 2);
  const N = p * p + (p + q) ** 2;
  const NT = 2 * p * p + q * q;
  const pq = `${p}+${q}`;
  const head = `원 $O$에 내접하는 팔각형 $ABCDEFGH$에서 $${ol("AB")}=${ol("CD")}=${ol("EF")}=${ol("GH")}=${T(a)}$, $${ol("BC")}=${ol("DE")}=${ol("FG")}=${ol("HA")}=${q}$`;
  const steps = [
    `길이가 같은 현에 대한 중심각의 크기는 같으므로 $\\angle AOB=\\angle COD=\\angle EOF=\\angle GOH=a$, $\\angle BOC=\\angle DOE=\\angle FOG=\\angle HOA=b$라 하면 $4a+4b=${deg(360)}$이므로 $\\angle AOC=a+b=${deg(90)}$이다.`,
    `$\\triangle OAB$, $\\triangle OBC$는 이등변삼각형이므로 $\\angle OBA=${deg(90)}-\\dfrac{a}{2}$, $\\angle OBC=${deg(90)}-\\dfrac{b}{2}$이고 $\\angle ABC=${deg(180)}-\\dfrac{a+b}{2}=${deg(135)}$이다.`,
    `점 $A$에서 선분 $CB$의 연장선에 내린 수선의 발을 $P$라 하면 $\\angle ABP=${deg(45)}$이므로 $${ol("AP")}=${ol("BP")}=${T(a)}\\times\\sin ${deg(45)}=${p}$이다.`,
    `직각삼각형 $APC$에서 $${ol("AC")}^{2}=${pw(String(p))}+(${pq})^{2}=${N}$이다.`,
  ];
  if (ask === "r") {
    const ans = root(R(N, 2));
    const mis: Mis[] = [
      { name: "∠ABC를 직각으로 봄", x: root(R(NT, 2)) },
      { name: "선분 BP를 빠뜨림", x: root(R(p * p + q * q, 2)) },
      { name: "선분 AC의 길이를 답함", x: root(R(N)) },
      { name: "선분 AC를 지름으로 봄", x: root(R(N, 4)) },
      { name: "반지름의 제곱을 답함", x: R(N, 2) },
    ];
    return bw(
      `oct|r|${p}|${q}`,
      "oct-r",
      ans,
      mis,
      "∠ABC를 직각으로 봄",
      `${head}일 때, 원 $O$의 반지름의 길이를 구하시오.`,
      [
        ...steps,
        `$\\triangle AOC$는 $\\angle AOC=${deg(90)}$인 직각이등변삼각형이므로 반지름의 길이를 $r$이라 하면 $2r^{2}=${N}$이다.`,
        `$r>0$이므로 $r=${T(ans)}$이다.`,
      ],
      { fig: octFig(p, q) },
    );
  }
  const S = N + 2 * p * q;
  const mis: Mis[] = [
    {
      name: "∠ABC를 직각으로 봄",
      x: add(R(NT), R(2 * p * q, 1, 2)),
    },
    { name: "삼각형 넷을 빠뜨림", x: R(N) },
    { name: "△ABC의 높이를 변 AB로 봄", x: add(R(N), R(2 * p * q, 1, 2)) },
    { name: "삼각형의 넓이에서 ½을 빠뜨림", x: R(N + 4 * p * q) },
    { name: "선분 BP를 빠뜨림", x: R(p * p + q * q + 2 * p * q) },
  ];
  return bw(
    `oct|S|${p}|${q}`,
    "oct-S",
    R(S),
    mis,
    "삼각형 넷을 빠뜨림",
    `${head}일 때, 팔각형 $ABCDEFGH$의 넓이를 구하시오.`,
    [
      ...steps,
      `같은 까닭으로 $\\angle COE=\\angle EOG=\\angle GOA=${deg(90)}$이고 $${ol("AC")}=${ol("CE")}=${ol("EG")}=${ol("GA")}$이므로 사각형 $ACEG$는 넓이가 $${N}$인 정사각형이다.`,
      `$\\triangle ABC=\\dfrac{1}{2}\\times${ol("BC")}\\times${ol("AP")}=\\dfrac{1}{2}\\times${q}\\times${p}=${T(R(p * q, 2))}$이고, $\\triangle CDE$, $\\triangle EFG$, $\\triangle GHA$도 이와 합동이다.`,
      `따라서 팔각형의 넓이는 $${N}+4\\times${T(R(p * q, 2))}=${S}$이다.`,
    ],
    { fig: octFig(p, q) },
  );
}

export const OCT_CATALOG = fixedCatalog(OCT_ROWS, octItem);

// ═════════════════ M3-149 중심에서 변까지의 거리 → 넓이 ═════════════════

type EqRow =
  | { kind: "eq"; ask: "S" | "L"; d: number }
  | { kind: "eq"; ask: "dFromSide"; s: number }
  | { kind: "eq"; ask: "dFromS"; S: Rad }
  | { kind: "eqd"; mon: 120 | 90 | 60; r: number; ask?: "L" }
  | { kind: "eqd"; mon: 60; d: number }
  | { kind: "eqd"; mon: 60; S: Rad };
const EQ_ROWS: readonly EqRow[] = [
  { kind: "eq", ask: "S", d: 2 },
  { kind: "eq", ask: "L", d: 3 },
  { kind: "eq", ask: "dFromSide", s: 6 },
  { kind: "eq", ask: "dFromS", S: R(48, 1, 3) },
  // r19 검토: 반지름 4 는 OM=2 인 정삼각형과 같은 삼각형 · 같은 답이었다 — 10 으로
  { kind: "eqd", mon: 120, r: 10 },
  // ∠MON=90° 는 ∠A 를 ∠MON 으로 보아도 맞았다 — 넓이를 주고 OM 을 묻는다
  { kind: "eqd", mon: 60, S: R(27, 1, 3) },
  // ∠A=120° 면 AB 가 반지름과 같아 넓이는 발문의 수만으로 나온다 — 둘레를 묻는다
  { kind: "eqd", mon: 60, r: 6, ask: "L" },
  { kind: "eqd", mon: 60, d: 3 },
];

function eqFig(show: "OM" | "BC" | "none", v: Rad) {
  const r = 2;
  const pts: Record<string, XY> = {
    O: [0, 0],
    A: polar(r, 90),
    B: polar(r, 210),
    C: polar(r, 330),
    M: [0, -1],
  };
  const spec = fig({
    pts,
    segs: ["AB", "BM", "MC", "CA", "OM"],
    names: "ABCOM",
    // M 은 변 BC 아래 — BC 에 치수가 붙으면 그 자리를 내주고 왼쪽 위(OM 과 MB 사이)로
    sides: { O: 30, M: show === "BC" ? 135 : -90 },
    rights: [["O", "M", "C"]],
    dims:
      show === "none"
        ? []
        : [
            show === "OM"
              ? { a: "O", b: "M", label: dl(v) }
              : { a: "B", b: "C", label: dl(v) },
          ],
    size: 200,
  });
  return fit(withCircles(dimsIn(spec), [["O", "A"]]));
}

// 길이(반지름 · OM)는 글로만 준다 — 짧은 OM 에는 치수가 들지 않아 엔진이 말없이 뺀다
function eqdFig(A: number) {
  const r = 2;
  // A 를 위에 두고 AB = AC — A 를 품지 않는 호 BC 의 중심각이 2A 이므로 B, C 는 맨 아래에서 A 씩 벌어진다
  const pts: Record<string, XY> = {
    O: [0, 0],
    A: polar(r, 90),
    B: polar(r, 270 - A),
    C: polar(r, 270 + A),
  };
  const mid = (u: XY, w: XY): XY => [(u[0] + w[0]) / 2, (u[1] + w[1]) / 2];
  pts.M = mid(pts.A!, pts.B!);
  pts.N = mid(pts.A!, pts.C!);
  const spec = fig({
    pts,
    // 직각 표시는 M, N 에서 끝나는 선분이 있어야 선다 — 변을 중점에서 나눠 긋는다
    segs: ["AM", "MB", "BC", "CN", "NA", "OM", "ON"],
    names: "ABCOMN",
    // B · C 는 반지름을 따라 바깥으로(엔진이 고르면 C 만 아래로 처진다)
    // ∠A 가 둔각이면 M · N 도 반지름을 따라 바깥 — 현과 호 사이(r19 검토: BC 위에 두면 교점 이름으로 읽힌다)
    sides: {
      B: 270 - A,
      C: 270 + A,
      ...(A > 90 && { M: 180 - A / 2, N: A / 2 }),
    },
    rights: [
      ["O", "M", "A"],
      ["O", "N", "A"],
    ],
    angles: [{ v: "O", a: "N", b: "M", label: deg(360 - 180 - A) }],
    size: 200,
  });
  const s = fit(withCircles(dimsIn(spec), [["O", "A"]])) as Spec;
  // 수선의 발 M · N 에 점을 찍어 이름표가 가리키는 곳을 보인다
  // (둔각일 때 삼각형 안 · 옆에 두면 BC 나 B 의 이름표와 붙는다 — 반지름 방향 바깥이 가장 덜 헷갈린다)
  return {
    ...s,
    points: {
      ...s.points,
      M: { ...s.points.M!, dot: true },
      N: { ...s.points.N!, dot: true },
    },
  };
}

function eqItem(row: EqRow): Built {
  if (row.kind === "eqd") return eqdItem(row);
  const head = `원 $O$는 삼각형 $ABC$의 외접원이고, 점 $O$는 삼각형 $ABC$의 내심이기도 하다. 점 $O$에서 변 $BC$에 내린 수선의 발을 $M$이라 하자.`;
  const why = [
    `점 $O$가 외심이므로 $${ol("OA")}=${ol("OB")}=${ol("OC")}$이고, 내심이므로 $\\overline{OA}$, $\\overline{OB}$, $\\overline{OC}$는 각각 $\\angle A$, $\\angle B$, $\\angle C$를 이등분한다.`,
    `$\\triangle OAB$에서 $\\angle OAB=\\angle OBA$이므로 $\\angle A=\\angle B$이고, 같은 까닭으로 $\\angle B=\\angle C$이다. 따라서 $\\triangle ABC$는 정삼각형이고 $\\angle OBM=${deg(30)}$이다.`,
  ];
  const by = (d: Rad, withOB = true) => [
    withOB
      ? `직각삼각형 $OBM$에서 $${ol("BM")}=\\dfrac{${ol("OM")}}{\\tan ${deg(30)}}=${T(mul(d, R(1, 1, 3)))}$, $${ol("OB")}=\\dfrac{${ol("OM")}}{\\sin ${deg(30)}}=${T(mul(d, R(2)))}$이다.`
      : `직각삼각형 $OBM$에서 $${ol("BM")}=\\dfrac{${ol("OM")}}{\\tan ${deg(30)}}=${T(mul(d, R(1, 1, 3)))}$이다.`,
  ];
  // 높이를 OA + OM 으로 쓰기 전에 — A, O, M 이 한 직선 위에 있는 까닭(r19 검토)
  const line = `$${ol("AB")}=${ol("AC")}$, $${ol("OB")}=${ol("OC")}$이므로 두 점 $A$, $O$는 선분 $BC$의 수직이등분선 위에 있다. 따라서 세 점 $A$, $O$, $M$은 한 직선 위에 있다.`;
  if (row.ask === "S" || row.ask === "L") {
    const d = R(row.d);
    const side = mul(d, R(2, 1, 3));
    const h = mul(d, R(3));
    if (row.ask === "S") {
      const ans = mul(sq(d), R(3, 1, 3));
      return bw(
        `eq|S|${row.d}`,
        "eq",
        ans,
        [
          {
            name: "OM을 외접원의 반지름으로 봄",
            x: mul(sq(d), R(3, 4, 3)),
          },
          { name: "높이를 OA로 봄", x: mul(sq(d), R(2, 1, 3)) },
          { name: "½을 빠뜨림", x: mul(sq(d), R(6, 1, 3)) },
          { name: "BM을 BC로 봄", x: mul(sq(d), R(3, 2, 3)) },
          { name: "tan 대신 sin으로 BM을 구함", x: mul(sq(d), R(6)) },
        ],
        "OM을 외접원의 반지름으로 봄",
        `${head} $${ol("OM")}=${row.d}$일 때, 삼각형 $ABC$의 넓이를 구하시오.`,
        [
          ...why,
          ...by(d),
          line,
          `$${ol("BC")}=2${ol("BM")}=${T(side)}$이고, 높이는 $${ol("AM")}=${ol("OA")}+${ol("OM")}=${T(h)}$이다.`,
          `따라서 $\\triangle ABC=\\dfrac{1}{2}\\times${T(side)}\\times${T(h)}=${T(ans)}$이다.`,
        ],
        { fig: eqFig("OM", d) },
      );
    }
    const ans = mul(d, R(6, 1, 3));
    return bw(
      `eq|L|${row.d}`,
      "eq",
      ans,
      [
        { name: "OM을 외접원의 반지름으로 봄", x: mul(d, R(3, 1, 3)) },
        { name: "tan 대신 sin으로 BM을 구함", x: mul(d, R(12)) },
        { name: "한 변의 길이를 답함", x: side },
        { name: "OB를 한 변으로 봄", x: mul(d, R(6)) },
      ],
      "OM을 외접원의 반지름으로 봄",
      `${head} $${ol("OM")}=${row.d}$일 때, 삼각형 $ABC$의 둘레의 길이를 구하시오.`,
      [
        ...why,
        ...by(d, false),
        `$${ol("BC")}=2${ol("BM")}=${T(side)}$이므로 둘레의 길이는 $3\\times${T(side)}=${T(ans)}$이다.`,
      ],
      { fig: eqFig("OM", d) },
    );
  }
  if (row.ask === "dFromSide") {
    const s = R(row.s);
    const bm = R(row.s, 2);
    const ans = mul(s, R(1, 6, 3));
    return bw(
      `eq|dFromSide|${row.s}`,
      "eq",
      ans,
      [
        { name: "OA(반지름)를 답함", x: mul(s, R(1, 3, 3)) },
        { name: "높이의 ½로 봄", x: mul(s, R(1, 4, 3)) },
        { name: "tan 대신 sin을 곱함", x: R(row.s, 4) },
        { name: "높이를 답함", x: mul(s, R(1, 2, 3)) },
      ],
      "OA(반지름)를 답함",
      `${head} $${ol("BC")}=${row.s}$일 때, 선분 $OM$의 길이를 구하시오.`,
      [
        ...why,
        `$${ol("OM")}\\perp${ol("BC")}$이므로 $${ol("BM")}=\\dfrac{1}{2}\\times${row.s}=${T(bm)}$이다.`,
        `직각삼각형 $OBM$에서 $${ol("OM")}=${ol("BM")}\\times\\tan ${deg(30)}=${T(bm)}\\times${T(tanD(30))}=${T(ans)}$이다.`,
      ],
      { fig: eqFig("BC", s) },
    );
  }
  if (row.ask !== "dFromS") throw new Error(`모르는 꼴: ${row.ask}`);
  const S = row.S;
  const d2 = div(S, R(3, 1, 3));
  const ans = root(d2);
  return bw(
    `eq|dFromS|${T(S)}`,
    "eq",
    ans,
    [
      { name: "높이를 답함", x: mul(ans, R(3)) },
      { name: "OA(반지름)를 답함", x: mul(ans, R(2)) },
      { name: "OM의 제곱을 답함", x: d2 },
      { name: "½을 빠뜨림", x: root(div(S, R(6, 1, 3))) },
    ],
    "OA(반지름)를 답함",
    `${head} 삼각형 $ABC$의 넓이가 $${T(S)}$일 때, 선분 $OM$의 길이를 구하시오.`,
    [
      ...why,
      `$${ol("OM")}=d$라 하면 직각삼각형 $OBM$에서 $${ol("BM")}=\\dfrac{d}{\\tan ${deg(30)}}=\\sqrt{3}d$, $${ol("OB")}=\\dfrac{d}{\\sin ${deg(30)}}=2d$이다.`,
      line,
      `$${ol("BC")}=2\\sqrt{3}d$, 높이 $${ol("AM")}=${ol("OA")}+${ol("OM")}=3d$이므로 $\\triangle ABC=\\dfrac{1}{2}\\times2\\sqrt{3}d\\times3d=3\\sqrt{3}d^{2}$이다.`,
      `$3\\sqrt{3}d^{2}=${T(S)}$에서 $d^{2}=${T(d2)}$이고, $d>0$이므로 $${ol("OM")}=${T(ans)}$이다.`,
    ],
    { fig: eqFig("none", S) },
  );
}

const eqdHead = (mon: number, given: string) =>
  `삼각형 $ABC$가 원 $O$에 내접한다. 점 $O$에서 두 변 $AB$, $AC$에 내린 수선의 발을 각각 $M$, $N$이라 하자. $${ol("OM")}=${ol("ON")}$, $\\angle MON=${deg(mon)}$이고 ${given}일 때,`;
const eqdWhy = (mon: number) => {
  const A = 180 - mon;
  return [
    `원의 중심에서 같은 거리에 있는 두 현의 길이는 같으므로 $${ol("AB")}=${ol("AC")}$이다.`,
    `사각형 $AMON$에서 $\\angle A=${deg(360)}-${deg(90)}-${deg(90)}-${deg(mon)}=${deg(A)}$이다.`,
    `$\\triangle OAM\\equiv\\triangle OAN$(RHS 합동)이므로 $\\angle OAM=\\dfrac{1}{2}\\angle A=${deg(A / 2)}$이다.`,
  ];
};

/** 넓이를 주고 OM 을 묻는다 — AM = x 로 두면 넓이 = ½ × 2x × 2x × sin A */
function eqdFromS(row: { mon: 60; S: Rad }): Built {
  const A = 180 - row.mon;
  const hA = (A / 2) as Sp;
  const S = row.S;
  // AM = x 일 때 OM = x tan(½A) · 넓이 = k x² 에서 x
  const om = (k: Rad, half: Sp) => mul(root(div(S, k)), tanD(half));
  const x2 = div(S, mul(R(2), sinA(A)));
  const x = root(x2);
  const ans = mul(x, tanD(hA));
  return bw(
    `eqd|${row.mon}|S${T(S)}`,
    "eqd",
    ans,
    [
      {
        name: "∠A를 ∠MON으로 봄",
        x: om(mul(R(2), sinA(row.mon)), (row.mon / 2) as Sp),
      },
      { name: "반지름(OA)을 답함", x: div(x, cosD(hA)) },
      { name: "AB를 AM으로 봄", x: om(mul(R(1, 2), sinA(A)), hA) },
      { name: "½을 빠뜨림", x: om(mul(R(4), sinA(A)), hA) },
    ],
    "∠A를 ∠MON으로 봄",
    `${eqdHead(row.mon, `삼각형 $ABC$의 넓이가 $${T(S)}$`)} 선분 $OM$의 길이를 구하시오.`,
    [
      ...eqdWhy(row.mon),
      `$${ol("AM")}=x$라 하면 $${ol("AB")}=${ol("AC")}=2x$이므로 $\\triangle ABC=\\dfrac{1}{2}\\times2x\\times2x\\times${sx(A)}=${co(mul(R(2), sinA(A)), "x^{2}")}$이다.`,
      `$${co(mul(R(2), sinA(A)), "x^{2}")}=${T(S)}$에서 $x^{2}=${T(x2)}$이고, $x>0$이므로 $x=${T(x)}$이다.`,
      `직각삼각형 $OAM$에서 $${ol("OM")}=${ol("AM")}\\tan ${deg(hA)}=${T(x)}\\times${T(tanD(hA))}=${T(ans)}$이다.`,
    ],
    { fig: eqdFig(A) },
  );
}

/** 반지름을 주고 둘레를 묻는다 — A 에서 BC 에 내린 수선이 ∠A 를 이등분한다 */
function eqdPerimeter(row: { mon: 120 | 90 | 60; r: number }): Built {
  const A = 180 - row.mon;
  const hA = (A / 2) as Sp;
  const r = R(row.r);
  const sideOf = (ang: number) => {
    const ab = mul(r, cosD((ang / 2) as Sp), R(2));
    const bc = mul(ab, sinA(ang / 2), R(2));
    return { ab, bc };
  };
  const { ab, bc } = sideOf(A);
  const am = mul(ab, R(1, 2));
  const ans = add(mul(ab, R(2)), bc);
  const w = sideOf(row.mon);
  return bw(
    `eqd|${row.mon}|r${row.r}|L`,
    "eqd",
    ans,
    [
      { name: "∠A를 ∠MON으로 봄", x: add(mul(w.ab, R(2)), w.bc) },
      { name: "AB를 AM으로 봄", x: add(mul(am, R(2)), bc) },
      { name: "BC를 BH로 봄", x: add(mul(ab, R(2)), mul(bc, R(1, 2))) },
      { name: "세 변을 모두 AB로 봄", x: mul(ab, R(3)) },
    ],
    "∠A를 ∠MON으로 봄",
    `${eqdHead(row.mon, `원 $O$의 반지름의 길이가 $${row.r}$`)} 삼각형 $ABC$의 둘레의 길이를 구하시오.`,
    [
      ...eqdWhy(row.mon),
      `직각삼각형 $OAM$에서 $${ol("AM")}=${ol("OA")}\\cos ${deg(hA)}=${row.r}\\times${T(cosD(hA))}=${T(am)}$이므로 $${ol("AB")}=${ol("AC")}=${T(ab)}$이다.`,
      `점 $A$에서 변 $BC$에 내린 수선의 발을 $H$라 하자. 이등변삼각형의 꼭짓점에서 밑변에 내린 수선은 꼭지각을 이등분하므로 $\\angle BAH=${deg(hA)}$이다. 따라서 $${ol("BH")}=${T(ab)}\\times\\sin ${deg(hA)}=${T(mul(bc, R(1, 2)))}$, $${ol("BC")}=${T(bc)}$이다.`,
      `따라서 둘레의 길이는 $${T(ab)}+${T(ab)}+${T(bc)}=${T(ans)}$이다.`,
    ],
    { fig: eqdFig(A) },
  );
}

function eqdItem(row: Extract<EqRow, { kind: "eqd" }>): Built {
  if ("S" in row) return eqdFromS(row);
  if ("r" in row && row.ask === "L") return eqdPerimeter(row);
  const A = 180 - row.mon;
  const hA = (A / 2) as Sp;
  const byR = "r" in row;
  const am = byR ? mul(R(row.r), cosD(hA)) : div(R(row.d), tanD(hA));
  const ab = mul(am, R(2));
  const area = (side: Rad, ang: number) =>
    mul(mul(sq(side), R(1, 2)), sinA(ang));
  const ans = area(ab, A);
  // ∠A 를 ∠MON 으로 본 실수 — 반각도 그 각의 반으로
  const wA = row.mon;
  const wHalf = (wA / 2) as Sp;
  const wAm = byR ? mul(R(row.r), cosD(wHalf)) : div(R(row.d), tanD(wHalf));
  const mis: Mis[] = [
    { name: "∠A를 ∠MON으로 봄", x: area(mul(wAm, R(2)), wA) },
    { name: "AB를 AM으로 봄", x: area(am, A) },
    { name: "½을 빠뜨림", x: mul(ans, R(2)) },
    byR
      ? {
          name: "AM을 반지름 × sin으로 구함",
          x: area(mul(mul(R(row.r), sinA(hA)), R(2)), A),
        }
      : {
          name: "AM을 OM × tan으로 구함",
          x: area(mul(mul(R(row.d), tanD(hA)), R(2)), A),
        },
    ...(byR
      ? [{ name: "AB를 반지름으로 봄", x: area(R(row.r), A) }]
      : [{ name: "AB를 OA로 봄", x: area(div(R(row.d), sinA(hA)), A) }]),
    { name: "넓이에서 sin A를 빠뜨림", x: mul(sq(ab), R(1, 2)) },
    ...(A === 90
      ? byR
        ? [
            // ∠A = 90° 이면 BC 는 지름 — 높이를 A 에서 내리지 않고 AM 으로 본 실수
            { name: "높이를 AM으로 봄", x: mul(R(row.r), am) },
          ]
        : []
      : [
          {
            name: "sin A 대신 cos의 값을 씀",
            x: mul(mul(sq(ab), R(1, 2)), cosD((A > 90 ? 180 - A : A) as Sp)),
          },
        ]),
  ];
  const given = byR
    ? `원 $O$의 반지름의 길이가 $${row.r}$`
    : `$${ol("OM")}=${row.d}$`;
  const amLine = byR
    ? `직각삼각형 $OAM$에서 $${ol("AM")}=${ol("OA")}\\cos ${deg(hA)}=${row.r}\\times${T(cosD(hA))}=${T(am)}$이므로 $${ol("AB")}=${ol("AC")}=2${ol("AM")}=${T(ab)}$이다.`
    : `직각삼각형 $OAM$에서 $${ol("AM")}=\\dfrac{${ol("OM")}}{\\tan ${deg(hA)}}=${T(am)}$이므로 $${ol("AB")}=${ol("AC")}=2${ol("AM")}=${T(ab)}$이다.`;
  return bw(
    `eqd|${row.mon}|${byR ? `r${row.r}` : `d${row.d}`}`,
    "eqd",
    ans,
    mis,
    // ∠MON = 90° 이면 ∠A 도 90° — 그 실수는 정답과 같아 실수가 아니다
    row.mon === 90 ? "AB를 AM으로 봄" : "∠A를 ∠MON으로 봄",
    `${eqdHead(row.mon, given)} 삼각형 $ABC$의 넓이를 구하시오.`,
    [
      ...eqdWhy(row.mon),
      amLine,
      `따라서 $\\triangle ABC=\\dfrac{1}{2}\\times${T(ab)}\\times${T(ab)}\\times${sx(A)}=${T(ans)}$이다.`,
    ],
    { fig: eqdFig(A) },
  );
}

export const EQ_CATALOG = fixedCatalog(EQ_ROWS, eqItem);

// ═════════════════ M3-150 접은 호 · 동심원 ═════════════════

type ArcRow =
  | { kind: "fold"; given: "r"; v: number; ask: "arc" | "chord" }
  | { kind: "fold"; given: "chord" | "arc"; v: Rad }
  | { kind: "ring"; ask: "S"; ac: number; cd: number }
  | { kind: "ring"; ask: "R"; r: number; ac: number; cd: number };
const ARC_ROWS: readonly ArcRow[] = [
  { kind: "fold", given: "r", v: 6, ask: "arc" },
  { kind: "fold", given: "r", v: 8, ask: "chord" },
  { kind: "fold", given: "chord", v: R(3, 1, 3) },
  { kind: "fold", given: "arc", v: R(6) },
  { kind: "ring", ask: "S", ac: 2, cd: 6 },
  { kind: "ring", ask: "S", ac: 3, cd: 2 },
  // AC=1 이면 곱하기가 하는 일이 없다(AD 만 셈해도 맞음) — 3 으로(r19 검토)
  { kind: "ring", ask: "S", ac: 3, cd: 4 },
  { kind: "ring", ask: "S", ac: 4, cd: 6 },
  { kind: "ring", ask: "R", r: 3, ac: 2, cd: 4 },
  { kind: "ring", ask: "R", r: 5, ac: 1, cd: 6 },
  // AC · CD 가 넓이 문항(3|2)과 같았다 — 4 · 2 와 작은 원 3 으로(r19 검토)
  { kind: "ring", ask: "R", r: 3, ac: 4, cd: 2 },
  { kind: "ring", ask: "R", r: 4, ac: 2, cd: 2 },
];

function foldItem(row: Extract<ArcRow, { kind: "fold" }>): Built {
  const head = (g = "") =>
    `${g ? `${g} ` : ""}원 $O$를 원 위의 한 점이 중심 $O$에 오도록 접었더니, 접는 선이 원과 두 점 $A$, $B$에서 만났다.`;
  const core = [
    `접혀서 중심 $O$에 온 점을 $P$라 하면 접는 선 $AB$는 선분 $OP$의 수직이등분선이므로, $AB$와 $OP$의 교점을 $M$이라 하면 $${ol("OM")}=\\dfrac{1}{2}${ol("OP")}=\\dfrac{1}{2}${ol("OA")}$이다.`,
    `직각삼각형 $OAM$에서 $\\cos(\\angle AOM)=\\dfrac{${ol("OM")}}{${ol("OA")}}=\\dfrac{1}{2}$이므로 $\\angle AOM=${deg(60)}$이고, 같은 까닭으로 $\\angle BOM=${deg(60)}$이므로 $\\angle AOB=${deg(120)}$이다.`,
  ];
  const arcOf = (r: Rad) => mul(r, R(2, 3));
  const chordOf = (r: Rad) => mul(r, R(1, 1, 3));
  const tag = "fold";
  if (row.given === "r") {
    const r = R(row.v);
    if (row.ask === "arc") {
      const ans = arcOf(r);
      return withPi(
        bw(
          `fold|r|${row.v}|arc`,
          tag,
          ans,
          [
            piMis("∠AOB를 60°로 봄", mul(r, R(1, 3))),
            piMis("긴 호의 길이를 답함", mul(r, R(4, 3))),
            // 반원의 호와 긴 호는 짧은 호보다 길어 둘 다 풀지 않고 지워진다 — 반원 쪽을 반지름 대신 AM 을 쓴 실수로(r19 검토)
            piMis("반지름 대신 AM을 씀", mul(r, R(1, 3, 3))),
            piMis("∠AOB를 90°로 봄", mul(r, R(1, 2))),
          ],
          "∠AOB를 60°로 봄",
          `${head(`반지름의 길이가 $${row.v}$인`)} 두 호 $AB$ 중 짧은 호의 길이를 구하시오.`,
          [
            ...core,
            `따라서 짧은 호 $AB$의 길이는 $2\\pi\\times${row.v}\\times\\dfrac{120}{360}=${piT(ans)}$이다.`,
          ],
          { ansTex: piT(ans) },
        ),
      );
    }
    const ans = chordOf(r);
    return bw(
      `fold|r|${row.v}|chord`,
      tag,
      ans,
      [
        { name: "∠AOB를 60°로 봄(정삼각형)", x: r },
        { name: "선분 AM의 길이를 답함", x: mul(r, R(1, 2, 3)) },
        { name: "선분 AB를 지름으로 봄", x: mul(r, R(2)) },
        { name: "∠AOB를 90°로 봄", x: mul(r, R(1, 1, 2)) },
      ],
      "∠AOB를 60°로 봄(정삼각형)",
      `${head(`반지름의 길이가 $${row.v}$인`)} 선분 $AB$의 길이를 구하시오.`,
      [
        core[0]!,
        `직각삼각형 $OAM$에서 $${ol("OM")}=${T(R(row.v, 2))}$이므로 $${ol("AM")}=\\sqrt{${row.v}^{2}-${pw(T(R(row.v, 2)))}}=${T(mul(r, R(1, 2, 3)))}$이다.`,
        `따라서 $${ol("AB")}=2${ol("AM")}=${T(ans)}$이다.`,
      ],
    );
  }
  if (row.given === "chord") {
    const c = row.v;
    const r = div(c, R(1, 1, 3));
    const ans = arcOf(r);
    return withPi(
      bw(
        `fold|chord|${T(c)}|arc`,
        tag,
        ans,
        [
          piMis("∠AOB를 60°로 봄(정삼각형)", mul(c, R(1, 3))),
          piMis("긴 호의 길이를 답함", mul(r, R(4, 3))),
          piMis("반원의 호로 봄", r),
          piMis("반지름은 맞게 구하고 ∠AOB를 60°로 봄", mul(r, R(1, 3))),
        ],
        "∠AOB를 60°로 봄(정삼각형)",
        `${head()} $${ol("AB")}=${T(c)}$일 때, 두 호 $AB$ 중 짧은 호의 길이를 구하시오.`,
        [
          ...core,
          `반지름의 길이를 $r$이라 하면 직각삼각형 $OAM$에서 $${ol("AM")}=r\\sin ${deg(60)}=\\dfrac{\\sqrt{3}}{2}r$이므로 $${ol("AB")}=\\sqrt{3}r=${T(c)}$, $r=${T(r)}$이다.`,
          `따라서 짧은 호 $AB$의 길이는 $2\\pi\\times${T(r)}\\times\\dfrac{120}{360}=${piT(ans)}$이다.`,
        ],
        { ansTex: piT(ans) },
      ),
    );
  }
  const L = row.v;
  const r = mul(L, R(3, 2));
  const ans = chordOf(r);
  return bw(
    `fold|arc|${T(L)}|chord`,
    tag,
    ans,
    [
      { name: "∠AOB를 60°로 봄(정삼각형)", x: mul(L, R(3)) },
      {
        name: "긴 호로 보고 반지름을 구함",
        x: mul(mul(L, R(3, 4)), R(1, 1, 3)),
      },
      { name: "반지름을 답함", x: r },
      { name: "∠AOB를 90°로 봄", x: mul(mul(L, R(2)), R(1, 1, 2)) },
    ],
    "∠AOB를 60°로 봄(정삼각형)",
    `${head()} 두 호 $AB$ 중 짧은 호의 길이가 $${piT(L)}$일 때, 선분 $AB$의 길이를 구하시오.`,
    [
      ...core,
      `반지름의 길이를 $r$이라 하면 $2\\pi r\\times\\dfrac{120}{360}=${piT(L)}$이므로 $r=${T(r)}$이다.`,
      `직각삼각형 $OAM$에서 $${ol("AM")}=${T(r)}\\times\\sin ${deg(60)}=${T(mul(r, R(1, 2, 3)))}$이므로 $${ol("AB")}=2${ol("AM")}=${T(ans)}$이다.`,
    ],
  );
}

function ringFig(row: Extract<ArcRow, { kind: "ring" }>) {
  const am = row.ac + row.cd / 2;
  const cm = row.cd / 2;
  // 넓이를 묻는 문항은 반지름이 정해지지 않는다 — 중심에서 현까지를 AM 의 0.45 로 그린다
  // (현이 중심에 가까울수록 현 아래 두 원 사이가 넓어 C · D 이름표가 든다)
  const h = row.ask === "R" ? Math.sqrt(row.r ** 2 - cm * cm) : 0.45 * am;
  const pts: Record<string, XY> = {
    O: [0, 0],
    A: [-am, -h],
    C: [-cm, -h],
    D: [cm, -h],
    B: [am, -h],
  };
  const spec = fig({
    pts,
    segs: ["AC", "CD", "DB"],
    names: "OACDB",
    // 선분 AC 는 두 원 사이에 끼어 치수가 들 자리가 없다 — 길이는 글로만 준다.
    // A · B 는 반지름을 따라 큰 원 바깥으로 — 현의 끝점에 붙게
    sides: {
      O: 90,
      A: (Math.atan2(-h, -am) * 180) / Math.PI,
      B: (Math.atan2(-h, am) * 180) / Math.PI,
    },
    size: 200,
  });
  const s = fit(
    withCircles(spec, [
      ["O", "A"],
      ["O", "C"],
    ]),
  ) as Spec & { labels: Record<string, Record<string, unknown>> };
  // C · D 는 네 선이 모이는 점이라 엔진이 스스로는 자리를 못 찾는다 — 현 위, 작은 원 안쪽
  // (C 는 오른쪽 위 · D 는 왼쪽 위)이 늘 넓다
  // 중심 O 는 어느 선에도 닿지 않는다 — 점을 찍는다
  return {
    ...s,
    points: { ...s.points, O: { ...s.points.O!, dot: true } },
    labels: {
      ...s.labels,
      C: { text: "C", position: "NE" },
      D: { text: "D", position: "NW" },
    },
  };
}

function ringItem(row: Extract<ArcRow, { kind: "ring" }>): Built {
  const { ac, cd } = row;
  const ad = ac + cd;
  const am = ac + cd / 2;
  const cm = cd / 2;
  const head = `두 원의 중심이 $O$로 같고, 큰 원의 현 $AB$가 작은 원과 두 점 $C$, $D$에서 만난다. 네 점은 $A$, $C$, $D$, $B$의 차례로 있고 $${ol("AC")}=${ac}$, $${ol("CD")}=${cd}$이다.`;
  const mLine = `점 $O$에서 현 $AB$에 내린 수선의 발을 $M$이라 하면 $M$은 두 현 $AB$, $CD$의 중점이므로 $${ol("CM")}=${T(R(cd, 2))}$, $${ol("AM")}=${ac}+${T(R(cd, 2))}=${T(R(am))}$이다.`;
  if (row.ask === "S") {
    const ans = R(ac * ad);
    return withPi(
      bw(
        `ring|S|${ac}|${cd}`,
        "ring-S",
        ans,
        [
          piMis("AC × CD로 셈", R(ac * cd)),
          piMis("AM의 제곱만 셈", sq(R(am))),
          piMis("AC × AB로 셈", R(ac * (2 * ac + cd))),
          piMis("CD × AD로 셈", R(cd * ad)),
        ],
        "AC × CD로 셈",
        `${head} 두 원 사이의 부분의 넓이를 구하시오.`,
        [
          mLine,
          `큰 원, 작은 원의 반지름의 길이를 각각 $R$, $r$이라 하면 $R^{2}=${ol("OM")}^{2}+${ol("AM")}^{2}$, $r^{2}=${ol("OM")}^{2}+${ol("CM")}^{2}$이다.`,
          `$R^{2}-r^{2}=${ol("AM")}^{2}-${ol("CM")}^{2}=(${ol("AM")}+${ol("CM")})(${ol("AM")}-${ol("CM")})=${ol("AD")}\\times${ol("AC")}=${ad}\\times${ac}=${ac * ad}$이다.`,
          `따라서 두 원 사이의 부분의 넓이는 $\\pi R^{2}-\\pi r^{2}=${piT(ans)}$이다.`,
        ],
        { ansTex: piT(ans), fig: ringFig(row) },
      ),
    );
  }
  const om2 = row.r * row.r - cm * cm;
  const R2 = om2 + am * am;
  const ans = root(R(R2));
  return bw(
    `ring|R|${row.r}|${ac}|${cd}`,
    "ring-R",
    ans,
    [
      {
        name: "OM을 작은 원의 반지름으로 봄",
        x: root(R(row.r ** 2 + am * am)),
      },
      // 큰 원의 반지름은 작은 원의 반지름보다 크다 — 그보다 작거나 같은 값은 풀지 않고 지워진다(r19 검토)
      ...(om2 + ac * ac > row.r ** 2
        ? [{ name: "AM을 AC로 봄", x: root(R(om2 + ac * ac)) }]
        : []),
      { name: "AM을 AD로 봄", x: root(R(om2 + ad * ad)) },
      { name: "반지름의 제곱을 답함", x: R(R2) },
      {
        name: "OM²을 구할 때 빼지 않고 더함",
        x: root(R(row.r ** 2 + cm * cm + am * am)),
      },
    ],
    "OM을 작은 원의 반지름으로 봄",
    `${head} 작은 원의 반지름의 길이가 $${row.r}$일 때, 큰 원의 반지름의 길이를 구하시오.`,
    [
      mLine,
      `직각삼각형 $OCM$에서 $${ol("OM")}^{2}=${row.r}^{2}-${pw(T(R(cm)))}=${om2}$이다.`,
      `직각삼각형 $OAM$에서 $${ol("OA")}^{2}=${ol("OM")}^{2}+${ol("AM")}^{2}=${om2}+${pw(T(R(am)))}=${R2}$이다.`,
      `따라서 큰 원의 반지름의 길이는 $${T(ans)}$이다.`,
    ],
    { fig: ringFig(row) },
  );
}

export const ARC_CATALOG = fixedCatalog(ARC_ROWS, (r) =>
  r.kind === "fold" ? foldItem(r) : ringItem(r),
);

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP2_MID_X: TypeEntry[] = [
  midGapEntry(
    "중3",
    "원과 현",
    "M3-148",
    "두 길이의 변이 번갈아 있는 내접 팔각형의 반지름과 넓이",
    OCT_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "원과 현",
    "M3-149",
    "중심에서 변까지의 거리로 구하는 삼각형의 넓이",
    EQ_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "원과 현",
    "M3-150",
    "중심에 오게 접은 호와 동심원 사이의 넓이",
    ARC_CATALOG.pick,
  ),
];

/** 4회 원의 접선(midY)이 같이 쓰는 도구 */
export { piMis, piT, pw, sq, withCircles, withPi };
