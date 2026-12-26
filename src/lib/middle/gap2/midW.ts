/**
 * 중학 보강 4차 — 중3-2 2회 삼각비의 활용 (midW, 2026-12-26).
 *
 * | 번호 | 꼴 |
 * | M3-169 | 실의 길이와 최대 각 → 추의 높이 차 · 원에 내접하는 삼각형을 중심으로 나눈 이등변삼각형 셋의 넓이 |
 * | M3-170 | 넓이가 같은 세 삼각형 → 세 선분의 길이 · 끼인각의 이등분선의 길이와 나뉜 삼각형의 넓이 |
 * | M3-171 | 넓이로 둔각을 찾아 대각선의 제곱 → 직각이등변삼각형의 넓이 · 평행사변형을 거듭 등분한 넓이 |
 * | M3-172 | 밑변을 공유하는 두 직각삼각형의 빗변이 만나 생긴 삼각형의 넓이 |
 * | M3-173 | 정육면체의 한 꼭짓점과 이웃한 세 꼭짓점의 삼각뿔 — 높이를 모서리 × 코사인으로 |
 *
 * 🔴 중3 도구만 — 사인법칙 · 코사인법칙 · 둔각의 삼각비 · 덧셈 정리 · 헤론의 공식을 쓰지 않는다.
 *    둔각이 낀 넓이는 sin(180° − x) 로, 변의 길이는 수선을 내려 피타고라스 정리로 구한다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다. 정답과 값이 같은 실수는 묶음에서 뺀다(bw).
 * 🔴 1회 검토의 규칙(이중근호 · «켤레» · 자연수의 괄호 제곱 · 같은 그림의 이름만 바꾼 문항 없음)을 지킨다.
 */
import type { TypeEntry } from "../types";
import { add, mul, neg, type Rad } from "./midD";
import { type Built, fixedCatalog, near } from "./midKit";
import {
  built,
  cosD,
  deg,
  div,
  dl,
  eul,
  fig,
  fr,
  leg,
  type Mis,
  multiplier,
  num,
  ol,
  pw as pwV,
  R,
  root,
  sinD,
  skipSame,
  sub,
  T,
  tanD,
  type XY,
} from "./midV";
import { midGapEntry } from "./shared";

// ───────────────────────────── 공용 ─────────────────────────────

type Sp = 30 | 45 | 60;
/** 0° < d < 180° 의 특수각의 사인 — 둔각은 보각으로 */
const sinA = (d: number): Rad =>
  d === 90 ? R(1) : d > 90 ? sinA(180 - d) : sinD(d as Sp);
/** 해설에 쓰는 사인 — 둔각은 sin(180° − d) 로 적는다 */
const sv = (d: number) =>
  d > 90
    ? `\\sin(${deg(180)}-${deg(d)})=\\sin ${deg(180 - d)}=${T(sinA(d))}`
    : `\\sin ${deg(d)}=${T(sinA(d))}`;
/** 넓이 식에 들어가는 사인 — 둔각은 sin(180° − d) 그대로 적는다 */
const sx = (d: number) =>
  d > 90 ? `\\sin(${deg(180)}-${deg(d)})` : `\\sin ${deg(d)}`;
/** 둔각의 사인을 (그 각 − 90°) 의 사인으로 본 실수의 사인 */
const sinWrong = (d: number): Rad => (d > 90 ? sinA(d - 90) : sinA(d));
const half = R(1, 2);
/** 제곱 — 분수는 괄호가 분수만큼 커지게 \left( \right) 로(2회 검토) */
const pw = (t: string) =>
  t.includes("\\dfrac") ? `\\left(${t}\\right)^{2}` : pwV(t);
const sq = (x: Rad) => mul(x, x);
/** 중괄호 안을 걷어 낸 뒤에도 부호가 남으면 «여러 항» — 곱할 때 괄호를 친다 */
const multiTerm = (t: string) => {
  let s = t;
  for (let i = 0; i < 6; i += 1) s = s.replace(/\{[^{}]*\}/g, "");
  return /[+-]/.test(s.slice(1));
};
const par = (t: string) => (multiTerm(t) ? `\\left(${t}\\right)` : t);
/** 계수 × 글자 — 1 이면 글자만, 여러 항이면 괄호 */
const co = (x: Rad, v: string) => {
  const t = T(x);
  return t === "1" ? v : multiTerm(t) ? `(${t})${v}` : `${t}${v}`;
};

/** 정답과 값이 같은 실수는 실수가 아니다 — 묶음에서 빼고 보기를 짓는다 */
function bw(
  key: string,
  tag: string,
  ans: Rad,
  mis: readonly Mis[],
  core: string,
  content: string,
  solution: readonly string[],
  extra: Parameters<typeof built>[7] = {},
): Built {
  const a = num(ans);
  const keep = mis.filter((m) => !near(num(m.x), a));
  if (!keep.some((m) => m.name === core))
    throw new Error(`핵심 실수가 정답과 같다 ${key}`);
  try {
    return built(key, tag, ans, keep, core, content, solution, extra);
  } catch (e) {
    throw new Error(`${key}: ${(e as Error).message}`);
  }
}

type Spec = Record<string, unknown> & {
  points: Record<string, { x: number; y: number }>;
  angles?: Record<string, unknown>;
};
/** 한 꼭짓점에 각을 여럿 — fig 는 꼭짓점마다 하나뿐이라 따로 단다(같은 반지름 · 값 거리) */
function withAngles(
  spec: Record<string, unknown>,
  list: readonly {
    v: string;
    a: string;
    b: string;
    label?: string;
    mark?: string;
    /** 호의 반지름 · 값까지의 거리 — 현이 꼭짓점에 가까운 둔각은 안으로 당긴다 */
    near?: boolean;
  }[],
): Record<string, unknown> {
  const s = spec as Spec;
  const angles = { ...(s.angles ?? {}) };
  for (const g of list)
    angles[`a_${g.v}${g.a}${g.b}`] =
      // 90° 는 값 대신 직각 표시
      g.label === deg(90)
        ? { vertex: g.v, points: [g.a, g.b], right: true }
        : g.mark
          ? { vertex: g.v, points: [g.a, g.b], radius: 22, mark: g.mark }
          : {
              vertex: g.v,
              points: [g.a, g.b],
              label: g.label,
              radius: g.near ? 16 : 22,
              label_distance: g.near ? 30 : 46,
            };
  return { ...s, angles };
}
/** 중심 c 를 지나 점 on 을 지나는 원을 그린다 */
function withCircle(
  spec: Record<string, unknown>,
  c: string,
  on: string,
): Record<string, unknown> {
  const s = spec as Spec;
  const p = s.points[c]!;
  const q = s.points[on]!;
  const radius = Math.round(Math.hypot(p.x - q.x, p.y - q.y) * 1e4) / 1e4;
  return { ...s, circles: { c: { center: c, radius } } };
}
/**
 * 캔버스를 점과 원을 다 담게 다시 잡는다 — fig() 의 캔버스는 점만 재어 원 · 이름표가 잘린다.
 * 폭은 W 로 못 박아(지면 등급을 맞춘다) 가운데에 두고, 둘레에 이름표 · 각의 값이 들 여백을 둔다.
 */
function fit(
  spec: Record<string, unknown>,
  W = 300,
  m = 34,
): Record<string, unknown> {
  const s = spec as Spec & {
    circles?: Record<string, { center: string; radius: number }>;
  };
  const xs: number[] = [];
  const ys: number[] = [];
  for (const p of Object.values(s.points)) {
    xs.push(p.x);
    ys.push(p.y);
  }
  for (const c of Object.values(s.circles ?? {})) {
    const o = s.points[c.center]!;
    xs.push(o.x - c.radius, o.x + c.radius);
    ys.push(o.y - c.radius, o.y + c.radius);
  }
  const [x0, x1, y0, y1] = [
    Math.min(...xs),
    Math.max(...xs),
    Math.min(...ys),
    Math.max(...ys),
  ];
  // 넓으면 줄여 W 안에 — 폭은 늘 W 라 지면 크기가 같다
  const k = Math.min(1, (W - 2 * m) / (x1 - x0));
  const dx = (W - (x1 - x0) * k) / 2;
  const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
  return {
    ...s,
    canvas: { width: W, height: r4((y1 - y0) * k + 2 * m) },
    points: Object.fromEntries(
      Object.entries(s.points).map(([key, p]) => [
        key,
        { x: r4((p.x - x0) * k + dx), y: r4((p.y - y0) * k + m) },
      ]),
    ),
    ...(s.circles && {
      circles: Object.fromEntries(
        Object.entries(s.circles).map(([key, c]) => [
          key,
          { ...c, radius: r4(c.radius * k) },
        ]),
      ),
    }),
  };
}
const polar = (r: number, d: number): XY => [
  r * Math.cos((d * Math.PI) / 180),
  r * Math.sin((d * Math.PI) / 180),
];

// ═════════════════ M3-169 추의 높이 차 · 내접삼각형의 넓이 ═════════════════

type PendRow =
  | { kind: "sym"; L: number; d: 30 | 45 }
  | { kind: "rev"; h: number; d: 30 | 45 }
  | { kind: "asym"; L: number; d1: Sp; d2: Sp };
const PEND_ROWS: readonly PendRow[] = [
  { kind: "sym", L: 30, d: 30 },
  { kind: "sym", L: 40, d: 45 },
  { kind: "rev", h: 6, d: 30 },
  { kind: "rev", h: 2, d: 45 },
  // 60° · 30° 는 여각이라 사인과 코사인을 바꿔도 맞는다 — 45° 로(2회 검토)
  { kind: "asym", L: 20, d1: 60, d2: 45 },
];
const PEND_HEAD = `한 끝을 점 $O$에 고정한 실의 다른 끝에 추를 매달아 흔들었다. 실은 늘 팽팽하고,`;
const PEND_TAIL = `(단, 추의 크기는 생각하지 않는다.)`;
function pendItem(row: PendRow): Built {
  if (row.kind === "sym") {
    const { L, d } = row;
    const c = cosD(d);
    const s = sinD(d);
    const oh = mul(R(L), c);
    const ans = sub(R(L), oh);
    return bw(
      `pend|sym|${L}|${d}`,
      "pend",
      ans,
      [
        { name: "연직 거리 OH를 답함", x: oh },
        { name: "코사인 대신 사인으로 OH를 구함", x: sub(R(L), mul(R(L), s)) },
        { name: "양쪽으로 올라간 높이를 더함", x: mul(ans, R(2)) },
        { name: "수평 거리 PH를 답함", x: mul(R(L), s) },
        {
          name: "OH를 실의 길이를 코사인으로 나눠 구함",
          x: sub(div(R(L), c), R(L)),
        },
        ...(d === 45
          ? [
              {
                name: "cos 45°를 cos 30°의 값으로 씀",
                x: sub(R(L), mul(R(L), cosD(30))),
              },
            ]
          : []),
      ],
      "연직 거리 OH를 답함",
      `${PEND_HEAD} 실의 길이는 $${L}$이다. 실이 점 $O$를 지나는 연직선과 이루는 각의 크기는 가장 클 때 $${deg(d)}$이다. 추가 가장 높이 올라갔을 때와 가장 낮게 내려왔을 때의 높이의 차를 구하시오. ${PEND_TAIL}`,
      [
        `추가 가장 낮을 때 실은 연직선과 겹치므로 추는 $O$보다 $${L}$만큼 아래에 있다.`,
        `추가 가장 높을 때의 자리를 $P$, $P$에서 연직선에 내린 수선의 발을 $H$라 하면 직각삼각형 $OPH$에서 $\\angle POH=${deg(d)}$이므로 $${ol("OH")}=${L}\\cos ${deg(d)}=${T(oh)}$이다.`,
        `따라서 높이의 차는 $${skipSame(`${L}-${T(oh)}`, T(ans))}$이다.`,
      ],
    );
  }
  if (row.kind === "rev") {
    const { h, d } = row;
    const c = cosD(d);
    const one = sub(R(1), c);
    const den = mul(one, R(2)); // 2 − √3 · 2 − √2
    const ans = div(R(h), one);
    const m = T(multiplier(den));
    return bw(
      `pend|rev|${h}|${d}`,
      "pend",
      ans,
      [
        { name: "양쪽으로 올라간 높이를 더함", x: div(R(h), mul(one, R(2))) },
        { name: "높이의 차를 OH로 봄", x: div(R(h), c) },
        {
          name: "코사인 대신 사인으로 OH를 구함",
          x: div(R(h), sub(R(1), sinD(d))),
        },
        { name: "1−cos를 나누지 않고 곱함", x: mul(R(h), one) },
        ...(d === 45
          ? [
              {
                name: "cos 45°를 cos 30°의 값으로 씀",
                x: div(R(h), sub(R(1), cosD(30))),
              },
            ]
          : []),
      ],
      "양쪽으로 올라간 높이를 더함",
      `${PEND_HEAD} 실이 점 $O$를 지나는 연직선과 이루는 각의 크기는 가장 클 때 $${deg(d)}$이다. 추가 가장 높이 올라갔을 때와 가장 낮게 내려왔을 때의 높이의 차가 $${h}$일 때, 실의 길이를 구하시오. ${PEND_TAIL}`,
      [
        `실의 길이를 $l$이라 하면 추가 가장 낮을 때 추는 $O$보다 $l$만큼 아래에 있다.`,
        `추가 가장 높을 때의 자리를 $P$, $P$에서 연직선에 내린 수선의 발을 $H$라 하면 $\\angle POH=${deg(d)}$이므로 $${ol("OH")}=l\\cos ${deg(d)}=${T(c)}l$이다.`,
        `높이의 차는 $l-${T(c)}l=${T(one)}l$이고 이것이 $${h}$이므로 $l=\\dfrac{${2 * h}}{${T(den)}}$이다.`,
        `분자와 분모에 $${m}$${eul(m)} 곱하면 $l=${T(ans)}$이다.`,
      ],
    );
  }
  // 왼쪽 · 오른쪽의 최대 각이 다르다 — 두 끝의 높이의 차
  const { L, d1, d2 } = row;
  const m1 = mul(R(L), cosD(d1));
  const m2 = mul(R(L), cosD(d2));
  const ans = sub(m2, m1);
  return bw(
    `pend|asym|${L}|${d1}|${d2}`,
    "pend",
    ans,
    [
      { name: "왼쪽 끝과 가장 낮은 때의 높이의 차를 답함", x: sub(R(L), m1) },
      { name: "오른쪽 끝과 가장 낮은 때의 높이의 차를 답함", x: sub(R(L), m2) },
      {
        name: "두 끝이 가장 낮은 때보다 올라간 높이를 더함",
        x: add(sub(R(L), m1), sub(R(L), m2)),
      },
      {
        name: "코사인 대신 사인으로 연직 거리를 구함",
        x: sub(mul(R(L), sinD(d1)), mul(R(L), sinD(d2))),
      },
    ],
    "왼쪽 끝과 가장 낮은 때의 높이의 차를 답함",
    `${PEND_HEAD} 실의 길이는 $${L}$이다. 실이 점 $O$를 지나는 연직선과 이루는 각의 크기는 추가 왼쪽 끝에 왔을 때 $${deg(d1)}$, 오른쪽 끝에 왔을 때 $${deg(d2)}$이다. 추가 왼쪽 끝에 왔을 때와 오른쪽 끝에 왔을 때의 높이의 차를 구하시오. ${PEND_TAIL}`,
    [
      `추가 왼쪽 끝, 오른쪽 끝에 왔을 때의 자리를 각각 $P$, $Q$라 하고, $P$, $Q$에서 연직선에 내린 수선의 발을 각각 $M$, $N$이라 하자.`,
      `직각삼각형 $OPM$에서 $${ol("OM")}=${L}\\cos ${deg(d1)}=${T(m1)}$, 직각삼각형 $OQN$에서 $${ol("ON")}=${L}\\cos ${deg(d2)}=${T(m2)}$이다.`,
      `두 자리는 모두 $O$보다 아래에 있으므로 높이의 차는 $${ol("ON")}-${ol("OM")}=${skipSame(`${T(m2)}-${T(m1)}`, T(ans))}$이다.`,
    ],
  );
}

type InscRow =
  | { kind: "in"; r: Rad; angs: readonly [number, number, number] }
  | { kind: "rev"; r: Rad; angs: readonly [number, number, number] }
  | { kind: "out"; r: Rad; a1: number; a2: number; rev?: true };
const INSC_ROWS: readonly InscRow[] = [
  // (90°, 120°, 150°) 는 «둔각 − 90°» 실수가 정답과 같은 합을 내 쓰지 않는다
  { kind: "in", r: R(4), angs: [120, 120, 120] },
  { kind: "in", r: R(2, 1, 2), angs: [60, 150, 150] },
  // (135°, 90°, 135°) 는 둔각에서 90° 를 빼도 맞아 중심이 밖인 꼴로 바꿨다(2회 검토)
  { kind: "out", r: R(2, 1, 3), a1: 30, a2: 90, rev: true },
  { kind: "out", r: R(2), a1: 60, a2: 90 },
];
const PAIRS = [
  ["A", "B"],
  ["B", "C"],
  ["C", "A"],
] as const;
function inscFig(angs: readonly number[], out: boolean) {
  // A 를 위에 두고 시계 반대 방향으로 B, C
  const A = polar(1, 90);
  const B = polar(1, 90 + angs[0]!);
  const C = polar(1, 90 + angs[0]! + angs[1]!);
  // 세 틈(∠AOB · ∠BOC · 나머지) — 값을 다는 것은 120° 이하 둘까지.
  // 큰 각은 현이 O 에 너무 가까워 값이 현 밖으로 밀리고, 세 호를 다 달면 O 를 둘러싼다(2회 그림 검토).
  // 달지 않은 각은 글에 있다.
  const full = [angs[0]!, angs[1]!, 360 - angs[0]! - angs[1]!];
  const marked = [0, 1, 2]
    // O 가 바깥이면 현 AC 가 ∠AOB 를 가로질러 값이 엉뚱한 쪽으로 밀린다 — 직각 표시만
    // 지면 폭 300 에서 반지름은 약 116px — 135° 부터는 현이 O 에서 44px 안이라 값이 밀린다
    .filter((i) => (out ? i < 2 && full[i] === 90 : true) && full[i]! <= 120)
    .slice(0, 2);
  const start = [90, 90 + full[0]!, 90 + full[0]! + full[1]!];
  const free = [0, 1, 2]
    .filter((i) => !marked.includes(i))
    .sort((p, q) => full[q]! - full[p]!)[0]!;
  const base = fig({
    pts: { O: [0, 0], A, B, C },
    segs: ["AB", "BC", "CA", "OA", "OB", "OC"],
    names: "OABC",
    sides: {
      A: 90,
      B: 90 + angs[0]!,
      C: 90 + angs[0]! + angs[1]!,
      O: start[free]! + full[free]! / 2,
    },
    size: 240,
  });
  const marks = marked.map((i) => ({
    v: "O",
    a: PAIRS[i]![0],
    b: PAIRS[i]![1],
    label: deg(full[i]!),
    near: full[i]! >= 120,
  }));
  return fit(withCircle(withAngles(base, marks), "O", "A"));
}
function inscItem(row: InscRow): Built {
  const r = row.r;
  const rr = sq(r); // r²
  const half2 = mul(rr, half); // ½r²
  if (row.kind === "out") {
    const { a1, a2 } = row;
    const a3 = a1 + a2; // ∠AOC
    const ans = mul(half2, sub(add(sinA(a1), sinA(a2)), sinA(a3)));
    const tri = (d: number) => mul(half2, sinA(d));
    const why = `$\\angle AOB+\\angle BOC=\\angle AOC$이므로 점 $B$는 $\\angle AOC$의 내부에 있는 호 $AC$ 위에 있고, 두 점 $O$, $B$는 직선 $AC$에 대하여 서로 반대쪽에 있다. 따라서 사각형 $OABC$의 넓이에서 $\\triangle OAC$의 넓이를 빼면 $\\triangle ABC=\\triangle OAB+\\triangle OBC-\\triangle OAC$이다.`;
    if (row.rev) {
      // 넓이 → 반지름
      const coefSum = sub(add(sinA(a1), sinA(a2)), sinA(a3));
      const coef = mul(half, coefSum); // S = coef · r²
      const t = (d: number) => T(mul(half, sinA(d)));
      return bw(
        `insc|outrev|${a1}|${a2}`,
        "insc",
        r,
        [
          { name: "½을 곱하지 않음", x: root(div(ans, coefSum)) },
          { name: "지름을 답함", x: mul(r, R(2)) },
          { name: "반지름 대신 지름으로 넓이를 셈", x: mul(r, R(1, 2)) },
          // «세 넓이를 모두 더함» · «둔각에서 90° 를 뺌» 은 r² 이 무리수라 이중근호가 된다 — 보기에 안 쓴다
          { name: "제곱근을 구하지 않고 r²을 답함", x: rr },
        ],
        "제곱근을 구하지 않고 r²을 답함",
        `원 $O$에 내접하는 삼각형 $ABC$에서 $\\angle AOB=${deg(a1)}$, $\\angle BOC=${deg(a2)}$, $\\angle AOC=${deg(a3)}$이다. 삼각형 $ABC$의 넓이가 $${T(ans)}$일 때, 원 $O$의 반지름의 길이를 구하시오.`,
        [
          `원 $O$의 반지름의 길이를 $r$이라 하면 $${ol("OA")}=${ol("OB")}=${ol("OC")}=r$이다.`,
          why,
          `$\\triangle OAB=\\dfrac{1}{2}\\times r^{2}\\times ${sx(a1)}=${t(a1)}r^{2}$, $\\triangle OBC=\\dfrac{1}{2}\\times r^{2}\\times ${sx(a2)}=${t(a2)}r^{2}$, $\\triangle OAC=\\dfrac{1}{2}\\times r^{2}\\times ${sx(a3)}=${t(a3)}r^{2}$이다.`,
          `$\\triangle ABC=${co(coef, "r^{2}")}$이고 이것이 $${T(ans)}$이므로 $r^{2}=${T(rr)}$이다.`,
          `$r>0$이므로 $r=${T(r)}$이다.`,
        ],
        { fig: inscFig([a1, a2], true) },
      );
    }
    return bw(
      `insc|out|${T(r)}|${a1}|${a2}`,
      "insc",
      ans,
      [
        {
          name: "세 삼각형의 넓이를 모두 더함",
          x: mul(half2, add(sinA(a1), sinA(a2), sinA(a3))),
        },
        {
          name: "△OAC 대신 △OAB를 뺌",
          x: mul(half2, sub(add(sinA(a2), sinA(a3)), sinA(a1))),
        },
        { name: "½을 곱하지 않음", x: mul(ans, R(2)) },
        {
          name: "둔각의 사인을 (그 각−90°)의 사인으로 씀",
          x: mul(half2, sub(add(sinA(a1), sinA(a2)), sinWrong(a3))),
        },
      ],
      "세 삼각형의 넓이를 모두 더함",
      `반지름의 길이가 $${T(r)}$인 원 $O$에 내접하는 삼각형 $ABC$에서 $\\angle AOB=${deg(a1)}$, $\\angle BOC=${deg(a2)}$, $\\angle AOC=${deg(a3)}$일 때, 삼각형 $ABC$의 넓이를 구하시오.`,
      [
        why,
        `$${ol("OA")}=${ol("OB")}=${ol("OC")}=${T(r)}$이므로 $\\triangle OAB=\\dfrac{1}{2}\\times ${pw(T(r))}\\times ${sx(a1)}=${T(tri(a1))}$이다.`,
        `$\\triangle OBC=\\dfrac{1}{2}\\times ${pw(T(r))}\\times ${sx(a2)}=${T(tri(a2))}$, $\\triangle OAC=\\dfrac{1}{2}\\times ${pw(T(r))}\\times ${sx(a3)}=${T(tri(a3))}$이다.`,
        `따라서 $\\triangle ABC=${T(tri(a1))}+${T(tri(a2))}-${T(tri(a3))}=${T(ans)}$이다.`,
      ],
      { fig: inscFig([a1, a2], true) },
    );
  }
  const angs = row.angs;
  const sum = add(...angs.map(sinA));
  const S = mul(half2, sum);
  const lines = PAIRS.map(
    ([a, b], i) =>
      `$\\triangle O${a}${b}=\\dfrac{1}{2}\\times ${row.kind === "rev" ? "r^{2}" : pw(T(r))}\\times ${sx(angs[i]!)}=${row.kind === "rev" ? `${T(mul(half, sinA(angs[i]!)))}r^{2}` : T(mul(half2, sinA(angs[i]!)))}$`,
  );
  const inside = `세 중심각의 합이 $${deg(360)}$이므로 점 $O$는 삼각형 $ABC$의 내부에 있고 $\\triangle ABC=\\triangle OAB+\\triangle OBC+\\triangle OCA$이다.`;
  const angTx = `$\\angle AOB=${deg(angs[0]!)}$, $\\angle BOC=${deg(angs[1]!)}$, $\\angle COA=${deg(angs[2]!)}$`;
  if (row.kind === "rev") {
    // 넓이 → 반지름
    const coef = mul(half, sum); // S = coef · r²
    return bw(
      `insc|rev|${angs.join("|")}`,
      "insc",
      r,
      [
        { name: "½을 곱하지 않음", x: root(div(S, sum)) },
        { name: "지름을 답함", x: mul(r, R(2)) },
        { name: "반지름 대신 지름으로 넓이를 셈", x: mul(r, R(1, 2)) },
        { name: "제곱근을 구하지 않고 r²을 답함", x: rr },
        {
          name: "둔각의 사인을 (그 각−90°)의 사인으로 씀",
          x: root(div(S, mul(half, add(...angs.map(sinWrong))))),
        },
      ],
      "제곱근을 구하지 않고 r²을 답함",
      `원 $O$에 내접하는 삼각형 $ABC$에서 ${angTx}이다. 삼각형 $ABC$의 넓이가 $${T(S)}$일 때, 원 $O$의 반지름의 길이를 구하시오.`,
      [
        `원 $O$의 반지름의 길이를 $r$이라 하면 $${ol("OA")}=${ol("OB")}=${ol("OC")}=r$이다. ${inside}`,
        `${lines.join(", ")}이다.`,
        `넓이의 합은 $${T(coef)}r^{2}$이고 이것이 $${T(S)}$이므로 $r^{2}=${T(rr)}$이다.`,
        `$r>0$이므로 $r=${T(r)}$이다.`,
      ],
      { fig: inscFig(angs, false) },
    );
  }
  const parts = angs.map((d) => mul(half2, sinA(d)));
  return bw(
    `insc|in|${T(r)}|${angs.join("|")}`,
    "insc",
    S,
    [
      { name: "½을 곱하지 않음", x: mul(S, R(2)) },
      {
        name: "둔각의 사인을 (그 각−90°)의 사인으로 씀",
        x: mul(half2, add(...angs.map(sinWrong))),
      },
      {
        name: "세 삼각형을 직각삼각형으로 보고 ½r²씩 더함",
        x: mul(half2, R(3)),
      },
      { name: "반지름 대신 지름을 씀", x: mul(S, R(4)) },
      {
        name: "둔각인 중심각의 삼각형의 넓이를 뺌",
        x: mul(
          half2,
          add(...angs.map((d) => (d > 90 ? neg(sinA(d)) : sinA(d)))),
        ),
      },
    ],
    "둔각의 사인을 (그 각−90°)의 사인으로 씀",
    `반지름의 길이가 $${T(r)}$인 원 $O$에 내접하는 삼각형 $ABC$에서 ${angTx}일 때, 삼각형 $ABC$의 넓이를 구하시오.`,
    [
      `$${ol("OA")}=${ol("OB")}=${ol("OC")}=${T(r)}$이다. ${inside}`,
      ...lines.map((l) => `${l}이다.`),
      `따라서 $\\triangle ABC=${parts.map(T).join("+")}=${T(S)}$이다.`,
    ],
    { fig: inscFig(angs, false) },
  );
}

export const SWING_CATALOG = fixedCatalog(
  [
    ...PEND_ROWS.map((r) => ({ k: "pend" as const, r })),
    ...INSC_ROWS.map((r) => ({ k: "insc" as const, r })),
  ],
  (x) => (x.k === "pend" ? pendItem(x.r as PendRow) : inscItem(x.r as InscRow)),
);

// ═════════════════ M3-170 넓이가 같은 세 삼각형 · 끼인각의 이등분선 ═════════════════

type Seg3 = "OA" | "OB" | "OC";
type EqaRow = {
  kind: "round" | "fan";
  /** ∠AOB · ∠BOC — round 면 ∠COA 는 360° 의 나머지, fan 이면 ∠AOC = 둘의 합 */
  ab: number;
  bc: number;
  given: Seg3;
  v: Rad;
  ask: Seg3;
  /** 보기로 먼저 쓸 실수(검토가 정한 넷) — 없으면 목록의 차례대로 */
  pick?: readonly string[];
};
const EQA_ROWS: readonly EqaRow[] = [
  { kind: "round", ab: 90, bc: 150, given: "OA", v: R(6), ask: "OC" },
  // OB → OA 는 첫 줄과 이름만 다른 같은 문항이었다 — OA 를 주고 OC 를 묻는다(2회 검토)
  {
    kind: "round",
    ab: 120,
    bc: 90,
    given: "OA",
    v: R(4),
    ask: "OC",
    pick: [
      "비를 거꾸로 씀",
      "넓이가 같으므로 세 선분의 길이도 같다고 봄",
      "둔각의 사인을 (그 각−90°)의 사인으로 씀",
      "구하는 선분 쪽 각을 주어진 선분과의 끼인각으로 짝지음",
    ],
  },
  { kind: "fan", ab: 30, bc: 60, given: "OA", v: R(4), ask: "OC" },
  { kind: "fan", ab: 30, bc: 90, given: "OC", v: R(4), ask: "OA" },
  { kind: "fan", ab: 60, bc: 90, given: "OB", v: R(2), ask: "OC" },
];
/** 두 선분이 끼고 있는 각 */
function between(row: EqaRow, p: Seg3, q: Seg3): number {
  const k = [p, q].sort().join("");
  const ca = row.kind === "round" ? 360 - row.ab - row.bc : row.ab + row.bc;
  return k === "OAOB" ? row.ab : k === "OBOC" ? row.bc : ca;
}
/** OA : OB : OC = sin∠BOC : sin∠COA : sin∠AOB — s 는 각 → 그 각의 «사인» */
function ratioOf(row: EqaRow, s: (d: number) => Rad): Record<Seg3, Rad> {
  return {
    OA: s(between(row, "OB", "OC")),
    OB: s(between(row, "OC", "OA")),
    OC: s(between(row, "OA", "OB")),
  };
}
const ALL3: readonly Seg3[] = ["OA", "OB", "OC"];
function eqaItem(row: EqaRow): Built {
  const { given, ask, v } = row;
  const k = ALL3.find((x) => x !== given && x !== ask)!;
  const scale = (w: Record<Seg3, Rad>) => mul(v, div(w[ask], w[given]));
  const ans = scale(ratioOf(row, sinA));
  const angs = ALL3.flatMap((p, i) =>
    ALL3.slice(i + 1).map((q) => between(row, p, q)),
  );
  const hasObtuse = angs.some((d) => d > 90);
  const noRight = angs.every((d) => d !== 90 && d < 90);
  const mis: Mis[] = [
    {
      name: "각 선분을 그 선분이 변으로 든 각의 사인에 비례한다고 봄",
      x: scale({
        OA: sinA(between(row, "OA", "OB")),
        OB: sinA(between(row, "OB", "OC")),
        OC: sinA(between(row, "OC", "OA")),
      }),
    },
    {
      name: "끼인각을 다른 쪽 각과 짝지음",
      x: scale({
        OA: sinA(between(row, "OC", "OA")),
        OB: sinA(between(row, "OA", "OB")),
        OC: sinA(between(row, "OB", "OC")),
      }),
    },
    {
      name: "비를 거꾸로 씀",
      x: mul(v, div(ratioOf(row, sinA)[given], ratioOf(row, sinA)[ask])),
    },
    { name: "넓이가 같으므로 세 선분의 길이도 같다고 봄", x: v },
    {
      name: "사인 대신 각의 크기로 비를 셈",
      x: scale(ratioOf(row, (d) => R(d))),
    },
    ...(hasObtuse
      ? [
          {
            name: "둔각의 사인을 (그 각−90°)의 사인으로 씀",
            x: scale(ratioOf(row, sinWrong)),
          },
        ]
      : []),
    ...(noRight
      ? [
          {
            name: "사인 대신 코사인의 값을 씀",
            x: scale(ratioOf(row, (d) => cosD(d as Sp))),
          },
        ]
      : []),
    // 맨 뒤 — pick 으로 고른 문항에서만 보기가 된다
    {
      name: "구하는 선분 쪽 각을 주어진 선분과의 끼인각으로 짝지음",
      x: mul(
        v,
        div(sinA(between(row, given, k)), sinA(between(row, ask, given))),
      ),
    },
  ];
  // 검토가 정한 넷을 앞으로 — 나머지는 이름 붙은 실수로 남는다
  if (row.pick)
    mis.sort((p, q) => {
      const ip = row.pick!.indexOf(p.name);
      const iq = row.pick!.indexOf(q.name);
      return (ip < 0 ? 99 : ip) - (iq < 0 ? 99 : iq);
    });
  const tri = (p: Seg3, q: Seg3) => {
    const pair = [p, q].sort();
    const n = `${pair[0]![1]}${pair[1]![1]}`;
    return `\\triangle O${n === "AC" && row.kind === "round" ? "CA" : n}`;
  };
  const angName = (p: Seg3, q: Seg3) => {
    const n = [p[1], q[1]].sort().join("");
    return `\\angle ${n === "AC" && row.kind === "round" ? "COA" : `${n[0]}O${n[1]}`}`;
  };
  const sG = sinA(between(row, given, k));
  const sQ = sinA(between(row, ask, k));
  const ca = row.kind === "round" ? 360 - row.ab - row.bc : row.ab + row.bc;
  const angTx =
    row.kind === "round"
      ? `$\\angle AOB=${deg(row.ab)}$, $\\angle BOC=${deg(row.bc)}$, $\\angle COA=${deg(ca)}$`
      : `$\\angle AOB=${deg(row.ab)}$, $\\angle BOC=${deg(row.bc)}$, $\\angle AOC=${deg(ca)}$`;
  const tris =
    row.kind === "round" ? "$OAB$, $OBC$, $OCA$" : "$OAB$, $OBC$, $OAC$";
  const lhs = (s: Seg3) =>
    `\\dfrac{1}{2}\\times${ol(s)}\\times${ol(k)}\\times\\sin(${angName(s, k)})`;
  const obt = [between(row, given, k), between(row, ask, k)].filter(
    (d) => d > 90,
  );
  return bw(
    `eqa|${row.kind}|${row.ab}|${row.bc}|${given}|${ask}`,
    "eqa",
    ans,
    mis,
    row.pick?.[0] ?? "끼인각을 다른 쪽 각과 짝지음",
    `한 점 $O$에서 그은 세 선분 $OA$, $OB$, $OC$에 대하여 ${angTx}이다. 세 삼각형 ${tris}의 넓이가 모두 같고 $${ol(given)}=${T(v)}$일 때, $${ol(ask)}$의 길이를 구하시오.`,
    [
      `$${tri(given, k)}$와 $${tri(ask, k)}$는 $${ol(k)}$를 함께 변으로 가지고, 넓이는 두 변과 그 끼인각의 사인으로 나타낸다.`,
      `$${lhs(given)}=${lhs(ask)}$이므로 $${ol(given)}\\times\\sin(${angName(given, k)})=${ol(ask)}\\times\\sin(${angName(ask, k)})$이다.`,
      ...obt.map((d) => `$${sv(d)}$이다.`),
      `$${T(v)}\\times ${T(sG)}=${ol(ask)}\\times ${T(sQ)}$이므로 $${ol(ask)}=${T(ans)}$이다.`,
    ],
    { fig: eqaFig(row) },
  );
}
function eqaFig(row: EqaRow) {
  const w = ratioOf(row, sinA);
  const len = (s: Seg3) => num(w[s]);
  const top = Math.max(len("OA"), len("OB"), len("OC"));
  const a0 = row.kind === "round" ? 90 : 0;
  const A = polar(len("OA") / top, a0);
  const B = polar(len("OB") / top, a0 + row.ab);
  const C = polar(len("OC") / top, a0 + row.ab + row.bc);
  // 세 선분만 긋는다 — 세 삼각형의 변까지 그으면 선이 엇갈려 각의 값이 밀려난다(2회 그림 검토)
  const ca = 360 - row.ab - row.bc;
  // O 의 이름은 표시하지 않는 각(∠COA 또는 둔각 쪽 바깥)의 가운데
  const oDir = a0 + row.ab + row.bc + ca / 2;
  const base = fig({
    pts: { O: [0, 0], A, B, C },
    segs: ["OA", "OB", "OC"],
    names: "OABC",
    sides: {
      A: a0,
      B: a0 + row.ab,
      C: a0 + row.ab + row.bc,
      O: oDir,
    },
    size: 190,
  });
  const marks = [
    { v: "O", a: "A", b: "B", label: deg(row.ab) },
    { v: "O", a: "B", b: "C", label: deg(row.bc) },
    // 셋째 각은 360° 의 나머지라 글로만 — 세 호가 O 를 둘러싸면 이름 자리가 없다
  ];
  return fit(withAngles(base, marks));
}

type BisRow = {
  A: 60 | 90 | 120;
  b: number;
  c: number;
  ask: "AD" | "ABD" | "ADC";
};
const BIS_ROWS: readonly BisRow[] = [
  { A: 120, b: 3, c: 6, ask: "AD" },
  // 직각이면 넓이의 비로 바로 나온다 — 같은 조건으로 AD 를 묻는다(2회 검토)
  { A: 90, b: 3, c: 6, ask: "AD" },
  { A: 60, b: 4, c: 12, ask: "AD" },
  { A: 120, b: 4, c: 12, ask: "ADC" },
  { A: 60, b: 3, c: 6, ask: "AD" },
];
function bisItem(row: BisRow): Built {
  const { A, b, c, ask } = row;
  const th = A / 2;
  const sA = sinA(A);
  const sT = sinA(th);
  const total = mul(half, R(b * c), sA);
  const coef = mul(half, R(b + c), sT); // △ABD + △ADC = coef · AD
  const ad = div(total, coef);
  const part = (side: number, x: Rad) => mul(half, R(side), x, sT);
  const adWrong = {
    whole: div(total, mul(half, R(b + c), sA)),
    avg: R(b + c, 2),
    noHalf: mul(ad, R(2)),
    cos: div(total, mul(half, R(b + c), cosD(th as Sp))),
    obt: div(mul(half, R(b * c), sinWrong(A)), coef),
  };
  const content = (tail: string) =>
    `삼각형 $ABC$에서 $${ol("AB")}=${b}$, $${ol("AC")}=${c}$, $\\angle A=${deg(A)}$이다. $\\angle A$의 이등분선이 변 $BC$와 만나는 점을 $D$라 할 때, ${tail}`;
  const solution = [
    `$${ol("AD")}=x$라 하면 $\\angle BAD=\\angle DAC=${deg(th)}$이고 $\\triangle ABC=\\triangle ABD+\\triangle ADC$이다.`,
    `$\\triangle ABC=\\dfrac{1}{2}\\times${b}\\times${c}\\times ${sx(A)}=${T(total)}$이다.`,
    `$\\triangle ABD+\\triangle ADC=\\dfrac{1}{2}\\times${b}\\times x\\times\\sin ${deg(th)}+\\dfrac{1}{2}\\times${c}\\times x\\times\\sin ${deg(th)}=${T(coef)}x$이다.`,
    `$${T(coef)}x=${T(total)}$이므로 $${ol("AD")}=${T(ad)}$이다.`,
  ];
  const figure = bisFig(row);
  if (ask === "AD")
    return bw(
      `bis|${A}|${b}|${c}|AD`,
      "bis",
      ad,
      [
        { name: "작은 삼각형의 끼인각을 ∠A 전체로 봄", x: adWrong.whole },
        { name: "AD를 AB와 AC의 평균으로 봄", x: adWrong.avg },
        { name: "넓이를 같다고 놓을 때 ½을 한쪽에만 곱함", x: adWrong.noHalf },
        { name: "사인 대신 코사인의 값을 씀", x: adWrong.cos },
        {
          name: "△ABC의 넓이에서 사인을 빠뜨림",
          x: div(mul(half, R(b * c)), coef),
        },
        ...(A > 90
          ? [
              {
                name: "둔각의 사인을 (그 각−90°)의 사인으로 씀",
                x: adWrong.obt,
              },
            ]
          : []),
        // 맨 뒤 — 앞의 실수가 정답과 같아 빠지는 문항(직각)에서만 보기가 된다
        { name: "넓이를 같다고 놓을 때 ½을 △ABC에만 곱함", x: mul(ad, half) },
      ],
      "넓이를 같다고 놓을 때 ½을 한쪽에만 곱함",
      content(`선분 $AD$의 길이를 구하시오.`),
      solution,
      { fig: figure },
    );
  // 나뉜 삼각형 하나의 넓이
  const near1 = ask === "ABD" ? b : c; // 묻는 삼각형의 변
  const far1 = ask === "ABD" ? c : b;
  const ans = part(near1, ad);
  const name = ask === "ABD" ? "ABD" : "ADC";
  return bw(
    `bis|${A}|${b}|${c}|${ask}`,
    "bis",
    ans,
    [
      { name: "△ABC의 넓이의 절반을 답함", x: mul(total, half) },
      {
        name: "BD : DC를 AC : AB로 거꾸로 봄",
        x: mul(total, R(far1, b + c)),
      },
      { name: "AD 대신 다른 변을 씀", x: part(near1, R(far1)) },
      { name: "AD를 AB와 AC의 평균으로 봄", x: part(near1, adWrong.avg) },
      { name: "½을 빠뜨림", x: mul(ans, R(2)) },
    ],
    "BD : DC를 AC : AB로 거꾸로 봄",
    content(`삼각형 $${name}$의 넓이를 구하시오.`),
    [
      ...solution,
      `따라서 $\\triangle ${name}=\\dfrac{1}{2}\\times${near1}\\times${T(ad)}\\times\\sin ${deg(th)}=${T(ans)}$이다.`,
    ],
    { fig: figure },
  );
}
function bisFig({ A, b, c }: BisRow) {
  const B = polar(b, -90 - A / 2);
  const C = polar(c, -90 + A / 2);
  const D: XY = [
    (c * B[0] + b * C[0]) / (b + c),
    (c * B[1] + b * C[1]) / (b + c),
  ];
  // ∠A 의 값은 글에 있다 — 그림은 두 반쪽이 같다는 표지만(값을 달면 AB 의 치수와 부딪혀 치수가 빠진다)
  return fit(
    withAngles(
      fig({
        pts: { A: [0, 0], B, C, D },
        segs: ["AB", "BC", "CA", "AD"],
        names: "ABCD",
        sides: { A: 90, D: -90 },
        dims: [
          { a: "B", b: "A", label: dl(b) },
          { a: "A", b: "C", label: dl(c) },
        ],
        size: 200,
      }),
      [
        { v: "A", a: "B", b: "D", mark: "dot" },
        { v: "A", a: "D", b: "C", mark: "dot" },
      ],
    ),
  );
}

export const EQUAL_CATALOG = fixedCatalog(
  [
    ...EQA_ROWS.map((r) => ({ k: "eqa" as const, r })),
    ...BIS_ROWS.map((r) => ({ k: "bis" as const, r })),
  ],
  (x) => (x.k === "eqa" ? eqaItem(x.r as EqaRow) : bisItem(x.r as BisRow)),
);

// ═════════════════ M3-171 넓이로 둔각 · 평행사변형의 등분 ═════════════════

type ObtRow = { a: number; b: number; A: 120 | 135 | 150; ask: "BCD" | "ABCD" };
const OBT_ROWS: readonly ObtRow[] = [
  { a: 2, b: 4, A: 120, ask: "BCD" },
  { a: 3, b: 5, A: 120, ask: "ABCD" },
  { a: 4, b: 2, A: 135, ask: "BCD" },
  { a: 6, b: 2, A: 150, ask: "BCD" },
];
function obtItem({ a, b, A, ask }: ObtRow): Built {
  const phi = (180 - A) as Sp;
  const s = sinD(phi);
  const c = cosD(phi);
  const S = mul(half, R(a * b), s);
  const bh = mul(R(a), s);
  const ah = mul(R(a), c);
  const dh = add(R(b), ah);
  const bd2 = add(sq(bh), sq(dh));
  const bcd = mul(bd2, R(1, 4));
  const whole = ask === "ABCD";
  const ans = whole ? add(S, bcd) : bcd;
  const plus = (x: Rad) => (whole ? add(S, x) : x);
  const acute = add(sq(bh), sq(sub(R(b), ah)));
  const swap = add(sq(ah), sq(add(R(b), bh)));
  const mis: Mis[] = [
    { name: "∠DAB를 예각으로 봄", x: plus(mul(acute, R(1, 4))) },
    { name: "직각이등변삼각형의 넓이를 BD²÷2로 셈", x: plus(mul(bd2, half)) },
    { name: "∠DAB를 직각으로 봄", x: plus(R(a * a + b * b, 4)) },
    {
      name: "BH와 AH를 구할 때 사인과 코사인을 바꿈",
      x: plus(mul(swap, R(1, 4))),
    },
    { name: "BD 대신 DH로 넓이를 셈", x: plus(mul(sq(dh), R(1, 4))) },
    ...(whole ? [{ name: "△ABD의 넓이를 더하지 않음", x: bcd }] : []),
  ];
  const content = `사각형 $ABCD$에서 $${ol("AB")}=${a}$, $${ol("AD")}=${b}$이고 $\\angle DAB$는 둔각이다. 삼각형 $ABD$의 넓이가 $${T(S)}$이고 $${ol("CB")}=${ol("CD")}$, $\\angle BCD=${deg(90)}$일 때, ${whole ? `사각형 $ABCD$의 넓이를 구하시오. (단, 두 점 $A$, $C$는 직선 $BD$에 대하여 서로 반대쪽에 있다.)` : `삼각형 $BCD$의 넓이를 구하시오.`}`;
  const solution = [
    `$\\angle DAB$가 둔각이므로 $\\triangle ABD=\\dfrac{1}{2}\\times${a}\\times${b}\\times\\sin(${deg(180)}-\\angle DAB)=${T(S)}$에서 $\\sin(${deg(180)}-\\angle DAB)=${T(s)}$, 곧 $${deg(180)}-\\angle DAB=${deg(phi)}$이다.`,
    `$B$에서 직선 $DA$에 내린 수선의 발을 $H$라 하면 $H$는 변 $DA$의 $A$ 쪽 연장선 위에 있고 $\\angle BAH=${deg(phi)}$이다.`,
    `$${ol("BH")}=${a}\\sin ${deg(phi)}=${T(bh)}$, $${ol("AH")}=${a}\\cos ${deg(phi)}=${T(ah)}$이므로 $${ol("DH")}=${skipSame(`${b}+${T(ah)}`, T(dh))}$이다.`,
    `$${ol("BD")}^{2}=${ol("BH")}^{2}+${ol("DH")}^{2}=${pw(T(bh))}+${pw(T(dh))}=${T(bd2)}$이다.`,
    `$\\triangle BCD$는 $${ol("BD")}$를 빗변으로 하는 직각이등변삼각형이므로 $${ol("CB")}^{2}=${ol("CD")}^{2}=\\dfrac{1}{2}${ol("BD")}^{2}$이고 넓이는 $\\dfrac{1}{2}\\times${ol("CB")}\\times${ol("CD")}=\\dfrac{1}{4}${ol("BD")}^{2}=${T(bcd)}$이다.`,
    ...(whole
      ? [`따라서 사각형 $ABCD$의 넓이는 $${T(S)}+${T(bcd)}=${T(ans)}$이다.`]
      : []),
  ];
  // 그림 — A 를 원점, D 를 오른쪽에 두고 C 는 BD 의 A 반대쪽
  const B = polar(a, A);
  const D: XY = [b, 0];
  const M: XY = [(B[0] + D[0]) / 2, (B[1] + D[1]) / 2];
  const ux = (D[0] - B[0]) / 2;
  const uy = (D[1] - B[1]) / 2;
  // A(원점)의 반대쪽 법선
  const n1: XY = [-uy, ux];
  const toA = -M[0] * n1[0] - M[1] * n1[1];
  const C: XY =
    toA > 0 ? [M[0] - n1[0], M[1] - n1[1]] : [M[0] + n1[0], M[1] + n1[1]];
  const figure = fig({
    pts: { A: [0, 0], B, C, D },
    segs: ["AB", "AD", "BD", "BC", "CD"],
    names: "ABCD",
    rights: [["B", "C", "D"]],
    dims: [
      { a: "A", b: "B", label: dl(a) },
      { a: "D", b: "A", label: dl(b) },
    ],
    size: 200,
    minW: 240,
  });
  return bw(
    `obt|${a}|${b}|${A}|${ask}`,
    "obt",
    ans,
    mis,
    "∠DAB를 예각으로 봄",
    content,
    solution,
    { fig: fit(figure) },
  );
}

type ParaTgt = "DBM" | "OBM" | "AMN" | "ABE";
type ParaRow = { a: number; b: number; th: 45 | 60 | 120 | 150; tgt: ParaTgt };
const PARA_ROWS: readonly ParaRow[] = [
  { a: 6, b: 8, th: 60, tgt: "DBM" },
  { a: 4, b: 6, th: 120, tgt: "OBM" },
  { a: 6, b: 10, th: 150, tgt: "AMN" },
  { a: 8, b: 4, th: 45, tgt: "ABE" },
];
const FRAC: Record<ParaTgt, Rad> = {
  DBM: R(1, 4),
  OBM: R(1, 8),
  AMN: R(3, 8),
  ABE: R(3, 8),
};
function paraItem({ a, b, th, tgt }: ParaRow): Built {
  const P = mul(R(a * b), sinA(th));
  const f = FRAC[tgt];
  const ans = mul(P, f);
  const wrongFrac: Record<ParaTgt, Mis[]> = {
    DBM: [
      { name: "△BCD의 넓이를 답함", x: mul(P, R(1, 2)) },
      { name: "중점으로 한 번 더 나눔", x: mul(P, R(1, 8)) },
    ],
    OBM: [
      { name: "△OBC의 넓이를 답함", x: mul(P, R(1, 4)) },
      { name: "중점으로 한 번 더 나눔", x: mul(P, R(1, 16)) },
    ],
    AMN: [
      { name: "△CMN을 빼지 않음", x: mul(P, R(1, 2)) },
      { name: "△CMN을 평행사변형의 ¼로 봄", x: mul(P, R(1, 4)) },
    ],
    ABE: [
      { name: "△ABE를 △ABD의 절반으로 봄", x: mul(P, R(1, 4)) },
      { name: "△ABE를 △ABO의 절반으로 봄", x: mul(P, R(1, 8)) },
    ],
  };
  const mis: Mis[] = [
    { name: "평행사변형의 넓이를 ½×AB×AD×sin A로 셈", x: mul(ans, half) },
    { name: "평행사변형의 넓이에서 사인을 빠뜨림", x: mul(R(a * b), f) },
    ...wrongFrac[tgt],
    th > 90
      ? {
          name: "둔각의 사인을 (그 각−90°)의 사인으로 씀",
          x: mul(R(a * b), sinWrong(th), f),
        }
      : {
          name: "사인 대신 코사인의 값을 씀",
          x: mul(R(a * b), cosD(th as Sp), f),
        },
  ];
  const what: Record<ParaTgt, string> = {
    DBM: `변 $BC$의 중점을 $M$이라 할 때, 삼각형 $DBM$의 넓이를 구하시오.`,
    OBM: `두 대각선 $AC$, $BD$의 교점을 $O$, 변 $BC$의 중점을 $M$이라 할 때, 삼각형 $OBM$의 넓이를 구하시오.`,
    AMN: `두 변 $BC$, $CD$의 중점을 각각 $M$, $N$이라 할 때, 삼각형 $AMN$의 넓이를 구하시오.`,
    ABE: `두 대각선 $AC$, $BD$의 교점을 $O$, 선분 $OD$의 중점을 $E$라 할 때, 삼각형 $ABE$의 넓이를 구하시오.`,
  };
  const Pt = T(P);
  const steps: Record<ParaTgt, string[]> = {
    DBM: [
      `대각선 $BD$는 평행사변형의 넓이를 이등분하므로 $\\triangle BCD=\\dfrac{1}{2}\\times${Pt}=${T(mul(P, half))}$이다.`,
      `$M$은 변 $BC$의 중점이므로 $\\triangle DBM=\\dfrac{1}{2}\\triangle BCD=${T(ans)}$이다.`,
    ],
    OBM: [
      `두 대각선은 서로를 이등분하므로 평행사변형은 넓이가 같은 네 삼각형으로 나뉘고 $\\triangle OBC=\\dfrac{1}{4}\\times${Pt}=${T(mul(P, R(1, 4)))}$이다.`,
      `$M$은 변 $BC$의 중점이므로 $\\triangle OBM=\\dfrac{1}{2}\\triangle OBC=${T(ans)}$이다.`,
    ],
    AMN: [
      `$\\triangle ABM=\\dfrac{1}{2}\\triangle ABC=\\dfrac{1}{4}\\times${Pt}$, $\\triangle ADN=\\dfrac{1}{2}\\triangle ACD=\\dfrac{1}{4}\\times${Pt}$이다.`,
      `$\\triangle CMN=\\dfrac{1}{2}\\triangle CBN=\\dfrac{1}{4}\\triangle CBD=\\dfrac{1}{8}\\times${Pt}$이다.`,
      `따라서 $\\triangle AMN=\\left(1-\\dfrac{1}{4}-\\dfrac{1}{4}-\\dfrac{1}{8}\\right)\\times${Pt}=${T(ans)}$이다.`,
    ],
    ABE: [
      `대각선 $BD$는 평행사변형의 넓이를 이등분하므로 $\\triangle ABD=\\dfrac{1}{2}\\times${Pt}=${T(mul(P, half))}$이다.`,
      `$O$는 $${ol("BD")}$의 중점이고 $E$는 $${ol("OD")}$의 중점이므로 $${ol("BE")}=\\dfrac{3}{4}${ol("BD")}$이다.`,
      `$\\triangle ABE$와 $\\triangle ABD$는 높이가 같으므로 $\\triangle ABE=\\dfrac{3}{4}\\triangle ABD=${T(ans)}$이다.`,
    ],
  };
  // 그림
  const D = polar(b, th);
  const pts: Record<string, XY> = {
    A: [0, 0],
    B: [a, 0],
    C: [a + D[0], D[1]],
    D,
  };
  const C = pts.C!;
  const mid = (p: XY, q: XY): XY => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  const segs: string[] = ["AB", "BC", "CD", "DA"];
  if (tgt === "DBM") {
    pts.M = mid([a, 0], C);
    segs.push("BD", "DM");
  } else if (tgt === "OBM") {
    pts.O = mid([0, 0], C);
    pts.M = mid([a, 0], C);
    segs.push("AC", "BD", "OM");
  } else if (tgt === "AMN") {
    pts.M = mid([a, 0], C);
    pts.N = mid(C, D);
    segs.push("AM", "AN", "MN");
  } else {
    pts.O = mid([0, 0], C);
    pts.E = mid(pts.O, D);
    segs.push("AC", "BD", "AE");
  }
  const figure = fig({
    pts,
    segs,
    names: Object.keys(pts).join(""),
    // O 는 네 반직선과 OM 사이의 빈 쪽(왼쪽)에 — 아래로 두면 엔진이 A 근처까지 밀어낸다
    // ABE 는 왼쪽에 AE 가 지나므로 아래로
    sides: {
      A: 225,
      B: -45,
      C: 45,
      D: 135,
      M: 0,
      N: 90,
      O: tgt === "ABE" ? -90 : 180,
      // E 는 위에 두면 변 CD 에 닿는다 — 선 EA 와 EO 사이의 빈 곳(아래)으로(2회 검토)
      ...(tgt === "ABE" && { E: 255 }),
    },
    // A 에서 대각선 · 선분이 나가면 각의 값이 그 선과 AB 의 치수에 부딪힌다 — 그때는 글로만
    ...(tgt === "DBM" && {
      angles: [{ v: "A", a: "B", b: "D", label: deg(th) }],
    }),
    dims: [
      { a: "A", b: "B", label: dl(a) },
      { a: "D", b: "A", label: dl(b) },
    ],
    size: 210,
    minW: 240,
  });
  return bw(
    `para|${a}|${b}|${th}|${tgt}`,
    "para",
    ans,
    mis,
    wrongFrac[tgt][0]!.name,
    `평행사변형 $ABCD$에서 $${ol("AB")}=${a}$, $${ol("AD")}=${b}$, $\\angle A=${deg(th)}$이다. ${what[tgt]}`,
    [
      `평행사변형 $ABCD$의 넓이는 $${a}\\times${b}\\times ${sx(th)}=${Pt}$이다.`,
      ...steps[tgt],
    ],
    { fig: fit(figure) },
  );
}

export const OBTUSE_CATALOG = fixedCatalog(
  [
    ...OBT_ROWS.map((r) => ({ k: "obt" as const, r })),
    ...PARA_ROWS.map((r) => ({ k: "para" as const, r })),
  ],
  (x) => (x.k === "obt" ? obtItem(x.r as ObtRow) : paraItem(x.r as ParaRow)),
);

// ═════════════════ M3-172 밑변을 공유하는 두 직각삼각형 ═════════════════

type CrossRow =
  | {
      al: Sp;
      be: Sp;
      given: "AB" | "BC" | "DC";
      v: number;
      /** 묻는 삼각형 — 없으면 EBC */
      ask?: "ABE";
    }
  | { al: Sp; be: Sp; ask: "BC"; S: Rad };
const CROSS_ROWS: readonly CrossRow[] = [
  // 30° · 60° 는 탄젠트로 나누지 않고 곱해도 맞아 넓이 → 밑변으로 바꿨다(2회 검토)
  { al: 45, be: 60, ask: "BC", S: sub(R(9), R(3, 1, 3)) },
  { al: 45, be: 60, given: "BC", v: 6 },
  { al: 30, be: 45, given: "DC", v: 4 },
  // 60° · 60° 는 정삼각형이라 판단 없이 맞아 삼각형 ABE 로 바꿨다(2회 검토)
  { al: 30, be: 45, given: "BC", v: 6, ask: "ABE" },
];
/** 넓이 EBC → 밑변 BC */
function crossBc(al: Sp, be: Sp, S: Rad): Built {
  const ta = tanD(al);
  const tb = tanD(be);
  const cot = add(div(R(1), ta), div(R(1), tb));
  const k = mul(half, div(R(1), cot)); // △EBC = k · BC²
  const bc2 = div(S, k);
  const bc = root(bc2);
  const h = div(bc, cot);
  const content = `두 직각삼각형 $ABC$, $DCB$에서 $\\angle ABC=\\angle DCB=${deg(90)}$이고 두 점 $A$, $D$는 직선 $BC$에 대하여 같은 쪽에 있다. $\\angle ACB=${deg(al)}$, $\\angle DBC=${deg(be)}$이고 두 선분 $AC$, $DB$의 교점을 $E$라 하자. 삼각형 $EBC$의 넓이가 $${T(S)}$일 때, 선분 $BC$의 길이를 구하시오.`;
  const solution = [
    `$${ol("BC")}=x$라 하고, $E$에서 $${ol("BC")}$에 내린 수선의 발을 $F$, $${ol("EF")}=h$라 하자.`,
    `직각삼각형 $EBF$에서 $${ol("BF")}=\\dfrac{h}{\\tan ${deg(be)}}=${co(div(R(1), tb), "h")}$, 직각삼각형 $EFC$에서 $${ol("FC")}=\\dfrac{h}{\\tan ${deg(al)}}=${co(div(R(1), ta), "h")}$이다.`,
    `$${ol("BF")}+${ol("FC")}=x$에서 $${co(cot, "h")}=x$이므로 $h=${co(div(R(1), cot), "x")}$이다.`,
    `$\\triangle EBC=\\dfrac{1}{2}\\times x\\times h=${co(k, "x^{2}")}$이고 이것이 $${T(S)}$이므로 $x^{2}=${T(bc2)}$이다.`,
    `$x>0$이므로 $${ol("BC")}=${T(bc)}$이다.`,
  ];
  const bcN = num(bc);
  const hN = num(h);
  const figure = withAngles(
    fig({
      pts: {
        B: [0, 0],
        C: [bcN, 0],
        A: [0, bcN * num(ta)],
        D: [bcN, bcN * num(tb)],
        E: [hN / num(tb), hN],
      },
      segs: ["AB", "BC", "CD", "AC", "BD"],
      names: "ABCDE",
      sides: { A: 135, B: 225, C: -45, D: 45, E: 90 },
      rights: [
        ["A", "B", "C"],
        ["B", "C", "D"],
      ],
      size: 200,
      minW: 240,
    }),
    [
      { v: "C", a: "A", b: "B", label: deg(al) },
      { v: "B", a: "C", b: "D", label: deg(be) },
    ],
  );
  return bw(
    `cross|${al}|${be}|BC|${T(S)}`,
    "cross",
    bc,
    [
      { name: "½을 빠뜨림", x: root(mul(bc2, half)) },
      { name: "BC의 제곱을 답함", x: bc2 },
      { name: "높이 EF를 답함", x: h },
      { name: "½을 두 번 곱함", x: root(mul(bc2, R(2))) },
    ],
    "½을 빠뜨림",
    content,
    solution,
    { fig: fit(figure) },
  );
}
function crossItem(row: CrossRow): Built {
  if (row.ask === "BC") return crossBc(row.al, row.be, row.S);
  const { al, be, given, v } = row;
  const askAbe = row.ask === "ABE";
  const ta = tanD(al);
  const tb = tanD(be);
  const bcOf = (x: Rad) =>
    given === "AB" ? div(x, ta) : given === "DC" ? div(x, tb) : x;
  const bc = bcOf(R(v));
  const cot = add(div(R(1), ta), div(R(1), tb));
  const area = (base: Rad, c: Rad) => mul(half, base, div(base, c));
  const ans = area(bc, cot);
  const ab = mul(bc, ta);
  const dc = mul(bc, tb);
  const mis: Mis[] = [
    {
      name: "밑변을 나눌 때 높이를 탄젠트로 나누지 않고 곱함",
      x: area(bc, add(ta, tb)),
    },
    ...(given === "BC"
      ? []
      : [
          {
            name: "BC를 탄젠트로 나누지 않고 곱해 구함",
            x: area(mul(R(v), given === "AB" ? ta : tb), cot),
          },
          {
            name: "BC를 빗변으로 보고 사인으로 나눔",
            x: area(div(R(v), sinD(given === "AB" ? al : be)), cot),
          },
        ]),
    { name: "E의 높이를 AB의 절반으로 봄", x: mul(half, bc, mul(ab, half)) },
    { name: "E의 높이를 DC의 절반으로 봄", x: mul(half, bc, mul(dc, half)) },
    { name: "½을 빠뜨림", x: mul(ans, R(2)) },
  ];
  const giveTx = given === "BC" ? `$${ol("BC")}=${v}$` : `$${ol(given)}=${v}$`;
  const content = `두 직각삼각형 $ABC$, $DCB$에서 $\\angle ABC=\\angle DCB=${deg(90)}$이고 두 점 $A$, $D$는 직선 $BC$에 대하여 같은 쪽에 있다. $\\angle ACB=${deg(al)}$, $\\angle DBC=${deg(be)}$, ${giveTx}이고 두 선분 $AC$, $DB$의 교점을 $E$라 할 때, 삼각형 $EBC$의 넓이를 구하시오.`;
  const first =
    given === "AB"
      ? [
          `직각삼각형 $ABC$에서 $\\tan ${deg(al)}=\\dfrac{${ol("AB")}}{${ol("BC")}}$이므로 $${ol("BC")}=\\dfrac{${ol("AB")}}{\\tan ${deg(al)}}=${T(bc)}$이다.`,
        ]
      : given === "DC"
        ? [
            `직각삼각형 $DCB$에서 $\\tan ${deg(be)}=\\dfrac{${ol("DC")}}{${ol("BC")}}$이므로 $${ol("BC")}=\\dfrac{${ol("DC")}}{\\tan ${deg(be)}}=${T(bc)}$이다.`,
          ]
        : [];
  const h = div(bc, cot);
  const solution = [
    ...first,
    `$E$에서 $${ol("BC")}$에 내린 수선의 발을 $F$, $${ol("EF")}=h$라 하자.`,
    `직각삼각형 $EBF$에서 $\\tan ${deg(be)}=\\dfrac{h}{${ol("BF")}}$이므로 $${ol("BF")}=\\dfrac{h}{\\tan ${deg(be)}}=${co(div(R(1), tb), "h")}$, 직각삼각형 $EFC$에서 $${ol("FC")}=\\dfrac{h}{\\tan ${deg(al)}}=${co(div(R(1), ta), "h")}$이다.`,
    `$${ol("BF")}+${ol("FC")}=${ol("BC")}$에서 $${co(cot, "h")}=${T(bc)}$이므로 $h=${T(h)}$이다.`,
    `따라서 $\\triangle EBC=\\dfrac{1}{2}\\times${T(bc)}\\times${par(T(h))}=${T(ans)}$이다.`,
  ];
  // 그림
  const bcN = num(bc);
  const pts: Record<string, XY> = {
    B: [0, 0],
    C: [bcN, 0],
    A: [0, num(ab)],
    D: [bcN, num(dc)],
  };
  const hN = num(h);
  pts.E = [hN / num(tb), hN];
  const giv =
    given === "AB" ? ["B", "A"] : given === "DC" ? ["C", "D"] : ["B", "C"];
  const figure = withAngles(
    fig({
      pts,
      segs: ["AB", "BC", "CD", "AC", "BD"],
      names: "ABCDE",
      sides: { A: 135, B: 225, C: -45, D: 45, E: 90 },
      rights: [
        ["A", "B", "C"],
        ["B", "C", "D"],
      ],
      dims: [{ a: giv[0]!, b: giv[1]!, label: dl(v) }],
      size: 200,
      minW: 240,
    }),
    [
      { v: "C", a: "A", b: "B", label: deg(al) },
      { v: "B", a: "C", b: "D", label: deg(be) },
    ],
  );
  if (askAbe) {
    // △ABE = △ABC − △EBC
    const abc = mul(half, bc, ab);
    const abe = sub(abc, ans);
    return bw(
      `cross|${al}|${be}|${given}|${v}|ABE`,
      "cross",
      abe,
      [
        { name: "△EBC의 넓이를 답함", x: ans },
        {
          name: "E의 높이를 AB의 절반으로 봄",
          x: sub(abc, mul(half, bc, mul(ab, half))),
        },
        { name: "△ABC의 넓이를 답함", x: abc },
        { name: "½을 빠뜨림", x: mul(abe, R(2)) },
      ],
      "△EBC의 넓이를 답함",
      content.replace(
        "삼각형 $EBC$의 넓이를 구하시오.",
        "삼각형 $ABE$의 넓이를 구하시오.",
      ),
      [
        ...solution.slice(0, -1),
        `$\\triangle EBC=\\dfrac{1}{2}\\times${T(bc)}\\times${par(T(h))}=${T(ans)}$이다.`,
        `직각삼각형 $ABC$에서 $${ol("AB")}=${T(bc)}\\tan ${deg(al)}=${T(ab)}$이므로 $\\triangle ABC=\\dfrac{1}{2}\\times${T(bc)}\\times${T(ab)}=${T(abc)}$이다.`,
        `따라서 $\\triangle ABE=\\triangle ABC-\\triangle EBC=${T(abc)}-${par(T(ans))}=${T(abe)}$이다.`,
      ],
      { fig: fit(figure) },
    );
  }
  return bw(
    `cross|${al}|${be}|${given}|${v}`,
    "cross",
    ans,
    mis,
    // 30° · 60° 의 짝은 1/tan 의 합과 tan 의 합이 같아 다음 실수로 넘긴다
    mis.find((m) => !near(num(m.x), num(ans)))!.name,
    content,
    solution,
    { fig: fit(figure) },
  );
}

export const CROSS_CATALOG = fixedCatalog(CROSS_ROWS, crossItem);

// ═════════════════ M3-173 정육면체의 꼭짓점과 이웃한 세 꼭짓점의 삼각뿔 ═════════════════

type CubeRow =
  | { a: number; ask: "k" | "cos" }
  /** 직육면체 — AB = AD = a, AE = c (모서리의 길이가 답을 정한다) */
  | { a: number; c: Rad; ask: "sin" | "tan" };
const CUBE_ROWS: readonly CubeRow[] = [
  { a: 6, ask: "k" },
  { a: 4, ask: "cos" },
  // 정육면체의 sin · tan 은 모서리의 길이가 하는 일이 없어 cos 와 같은 문항이었다 — 직육면체로(2회 검토)
  { a: 4, c: R(2, 1, 2), ask: "sin" },
  { a: 6, c: R(3), ask: "tan" },
];
/** 직육면체 ABCD-EFGH(AB = AD = a, AE = c) · 삼각형 BDE · 수선의 발 I · 선분 AI — 비스듬히 본 그림 */
function boxFig(a: number, c: number) {
  // 왼쪽 앞 위에서 본다 — 오른쪽 앞에서 보면 D 와 I 가 지면에서 거의 겹친다
  // 비스듬한 방향 (−0.45, 0.3) 에서는 높이가 밑변의 2/3 쯤인 상자(4 : 4 : 2√2)의 선분 BE 가
  // 점 C 를 거의 지난다 — 그 상자만 (−0.4, 0.4) 로 그려 BE 와 BC 를 가른다(검토 2026-12-26)
  // 납작한 상자(6 : 6 : 3)는 점 I 가 선분 EB 바로 아래에 붙는다 — 깊이를 옆으로 눕혀(−0.6, 0.2)
  // I 와 EB · 점선 DC 사이를 넓힌다
  const [kx, ky] =
    c / a <= 0.6 ? [0.6, 0.2] : c / a < 0.8 ? [0.4, 0.4] : [0.45, 0.3];
  const P = (x: number, y: number, z: number): XY => [x - kx * y, z + ky * y];
  // 평면 x/a + y/a + z/c = 1 에 A(원점)에서 내린 수선의 발
  const t = 1 / (2 / (a * a) + 1 / (c * c));
  const dash = { dash: "4 3" };
  const spec = fit(
    fig({
      pts: {
        A: P(0, 0, 0),
        B: P(a, 0, 0),
        C: P(a, a, 0),
        D: P(0, a, 0),
        E: P(0, 0, c),
        F: P(a, 0, c),
        G: P(a, a, c),
        H: P(0, a, c),
        I: P(t / a, t / a, t / c),
      },
      // 보이지 않는 면(뒤 · 오른쪽 · 아래)에만 있는 모서리와 안쪽의 선은 점선
      segs: [
        "AB",
        "BF",
        "FE",
        "EA",
        "AD",
        "DH",
        "HE",
        "FG",
        "GH",
        ["B", "C", dash],
        ["C", "D", dash],
        ["C", "G", dash],
        "BE",
        "DE",
        ["B", "D", dash],
        ["A", "I", dash],
      ],
      names: "ABCDEFGHI",
      sides: {
        A: -100,
        B: -30,
        // C 는 왼쪽 위 — 점선 CD 와 CG 사이의 빈 곳(선분 BE 건너편으로 넘어가지 않게)
        C: 135,
        D: 180,
        // E 는 오른쪽 위 — 모서리 HE 에서 떼어
        E: 60,
        F: 30,
        G: 45,
        H: 135,
        I: -30,
      },
      size: 220,
    }),
  ) as Spec & { labels: Record<string, Record<string, unknown>> };
  // 수선의 발 I 는 작은 점을 찍고 이름표를 바로 옆에(검토 2026-12-26)
  return {
    ...spec,
    points: { ...spec.points, I: { ...spec.points.I!, dot: true } },
    labels: {
      ...spec.labels,
      // 납작한 상자는 오른쪽이 선분 EB 에 막혀 — 점 바로 오른쪽 아래(점선 DC 위)에 못 박는다
      I:
        c / a <= 0.6
          ? { text: "I", dx: 10, dy: 12 }
          : { text: "I", position: "E" },
    },
  };
}
function boxItem(a: number, c: Rad, ask: "sin" | "tan"): Built {
  const aa = R(a);
  const bd = R(a, 1, 2);
  const bk = R(a, 2, 2);
  const be = root(add(R(a * a), sq(c)));
  const ek = leg(be, bk);
  const area = mul(half, bd, ek);
  const vol = mul(R(a * a, 6), c);
  const ai = div(mul(R(3), vol), area);
  const bi = leg(aa, ai);
  const sinx = div(bi, aa);
  const tanx = div(bi, ai);
  // △BDE 를 한 변이 BD 인 정삼각형으로 본 실수
  const aiEq = div(mul(R(3), vol), mul(R(1, 4, 3), sq(bd)));
  const head = `직육면체 $ABCD-EFGH$에서 $${ol("AB")}=${ol("AD")}=${a}$, $${ol("AE")}=${T(c)}$이다. 꼭짓점 $A$에서 세 꼭짓점 $B$, $D$, $E$를 지나는 평면에 내린 수선의 발을 $I$라 하고 $\\angle IAB=x$라 할 때,`;
  const lines = [
    `$${ol("BD")}=\\sqrt{${a}^{2}+${a}^{2}}=${T(bd)}$, $${ol("BE")}=${ol("DE")}=\\sqrt{${a}^{2}+${pw(T(c))}}=${T(be)}$이므로 $\\triangle BDE$는 이등변삼각형이다.`,
    `$${ol("BD")}$의 중점을 $K$라 하면 $${ol("EK")}\\perp${ol("BD")}$이고 $${ol("EK")}=\\sqrt{${pw(T(be))}-${pw(T(bk))}}=${T(ek)}$이므로 $\\triangle BDE=\\dfrac{1}{2}\\times${T(bd)}\\times${T(ek)}=${T(area)}$이다.`,
    `삼각뿔 $A-BDE$의 부피는 밑면을 $\\triangle ABD$, 높이를 $${ol("AE")}$로 보면 $\\dfrac{1}{3}\\times\\dfrac{1}{2}\\times${a}\\times${a}\\times${T(c)}=${T(vol)}$이다.`,
    `밑면을 $\\triangle BDE$로 보면 높이는 $${ol("AI")}$이므로 $\\dfrac{1}{3}\\times${T(area)}\\times${ol("AI")}=${T(vol)}$, 곧 $${ol("AI")}=${T(ai)}$이다.`,
    `선분 $AI$는 평면 $BDE$에 수직이므로 $\\angle AIB=${deg(90)}$이고, 직각삼각형 $AIB$에서 $${ol("BI")}=\\sqrt{${a}^{2}-${pw(T(ai))}}=${T(bi)}$이다.`,
  ];
  const figure = boxFig(a, num(c));
  if (ask === "sin")
    return bw(
      `box|sin|${a}|${T(c)}`,
      "cube",
      sinx,
      [
        { name: "사인 대신 코사인을 구함", x: div(ai, aa) },
        { name: "I를 BD의 중점으로 봄", x: div(bk, aa) },
        {
          name: "△BDE를 한 변이 BD인 정삼각형으로 봄",
          x: div(leg(aa, aiEq), aa),
        },
        { name: "사인 대신 탄젠트를 구함", x: tanx },
      ],
      "△BDE를 한 변이 BD인 정삼각형으로 봄",
      `${head} $\\sin x$의 값을 구하시오.`,
      [
        ...lines,
        `따라서 $\\sin x=\\dfrac{${ol("BI")}}{${ol("AB")}}=${T(bi)}\\div ${a}=${T(sinx)}$이다.`,
      ],
      { opt: { bound: 1 }, fig: figure },
    );
  return bw(
    `box|tan|${a}|${T(c)}`,
    "cube",
    tanx,
    [
      { name: "탄젠트 대신 사인을 구함", x: sinx },
      { name: "탄젠트 대신 코사인을 구함", x: div(ai, aa) },
      { name: "마주 보는 변과 이웃한 변을 바꿈", x: div(ai, bi) },
      { name: "I를 BD의 중점으로 봄", x: R(1) },
    ],
    "마주 보는 변과 이웃한 변을 바꿈",
    `${head} $\\tan x$의 값을 구하시오.`,
    [
      ...lines,
      `따라서 $\\tan x=\\dfrac{${ol("BI")}}{${ol("AI")}}=${T(bi)}\\div ${T(ai)}=${T(tanx)}$이다.`,
    ],
    { fig: figure },
  );
}
function cubeItem(row: CubeRow): Built {
  if (row.ask === "sin" || row.ask === "tan")
    return boxItem(row.a, row.c, row.ask);
  const { a, ask } = row;
  const a3 = R(a * a * a);
  const side = R(a, 1, 2); // a√2
  const base = mul(R(1, 4, 3), sq(side)); // √3/4 · 2a²
  const vol = mul(a3, R(1, 6));
  const ai = div(mul(R(3), vol), base); // a√3/3
  const cosx = div(ai, R(a));
  const bi = leg(R(a), ai);
  const head = `모든 모서리의 길이가 $${a}$인 정육면체 $ABCD-EFGH$에서 꼭짓점 $A$에서 세 꼭짓점 $B$, $D$, $E$를 지나는 평면에 내린 수선의 발을 $I$라 하고, $\\angle IAB=x$라 하자. (단, 세 모서리 $AB$, $AD$, $AE$는 서로 수직이다.)`;
  const L1 = `$\\triangle BDE$의 세 변은 모두 정사각형인 면의 대각선이므로 한 변의 길이가 $${T(side)}$인 정삼각형이고, 넓이는 $\\dfrac{\\sqrt{3}}{4}\\times${pw(T(side))}=${T(base)}$이다.`;
  const L2 = `삼각뿔 $A-BDE$의 부피는 밑면을 $\\triangle ABD$, 높이를 $${ol("AE")}$로 보면 $\\dfrac{1}{3}\\times\\dfrac{1}{2}\\times${a}\\times${a}\\times${a}=${T(vol)}$이다.`;
  const L3 = `밑면을 $\\triangle BDE$로 보면 높이는 $${ol("AI")}$이므로 $\\dfrac{1}{3}\\times${T(base)}\\times${ol("AI")}=${T(vol)}$, 곧 $${ol("AI")}=${T(ai)}$이다.`;
  if (ask === "k") {
    const k = mul(R(1, 3), base, R(a));
    return bw(
      `cube|k|${a}`,
      "cube",
      k,
      [
        {
          name: "정삼각형 BDE의 한 변을 모서리의 길이로 봄",
          x: mul(R(1, 3), R(1, 4, 3), R(a * a), R(a)),
        },
        {
          name: "정삼각형의 넓이를 (√3/2)×(한 변)²으로 셈",
          x: mul(R(1, 3), R(1, 2, 3), sq(side), R(a)),
        },
        { name: "⅓을 빠뜨림", x: mul(base, R(a)) },
        {
          name: "밑넓이를 △ABD의 넓이로 봄",
          x: mul(R(1, 3), R(a * a, 2), R(a)),
        },
      ],
      "정삼각형 BDE의 한 변을 모서리의 길이로 봄",
      // 발문이 «AI 를 6cos x 로» 풀이의 판단을 대신하지 않는다(2회 검토)
      `${head} 삼각뿔 $A-BDE$의 부피를 $k\\cos x$ 꼴로 나타낼 때, 상수 $k$의 값을 구하시오.`,
      [
        L1,
        `$\\triangle AIB$는 $\\angle AIB=${deg(90)}$인 직각삼각형이므로 $${ol("AI")}=${ol("AB")}\\cos x=${a}\\cos x$이다.`,
        `따라서 부피는 $\\dfrac{1}{3}\\times${T(base)}\\times${a}\\cos x=${T(k)}\\cos x$이고 $k=${T(k)}$이다.`,
      ],
      { fig: boxFig(a, a) },
    );
  }
  // 수선의 발 I 를 잘못 본 실수 — 정육면체의 중심 · BD 의 중점
  const aiCenter = R(a, 2, 3);
  const aiMid = R(a, 2, 2);
  const aiSideA = div(mul(R(3), vol), mul(R(1, 4, 3), R(a * a))); // 한 변을 a 로
  const cosOf = (x: Rad) => div(x, R(a));
  return bw(
    `cube|cos|${a}`,
    "cube",
    cosx,
    [
      { name: "코사인 대신 사인을 구함", x: div(bi, R(a)) },
      { name: "I를 정육면체의 중심으로 봄", x: cosOf(aiCenter) },
      { name: "I를 BD의 중점으로 봄", x: cosOf(aiMid) },
      {
        name: "정삼각형 BDE의 한 변을 모서리의 길이로 봄",
        x: cosOf(aiSideA),
      },
    ],
    "I를 정육면체의 중심으로 봄",
    `${head} $\\cos x$의 값을 구하시오.`,
    [
      L1,
      L2,
      L3,
      `직각삼각형 $AIB$에서 $\\cos x=\\dfrac{${ol("AI")}}{${ol("AB")}}=${T(ai)}\\div ${a}=${T(cosx)}$이다.`,
    ],
    { opt: { bound: 1 }, fig: boxFig(a, a) },
  );
}

export const CUBE_CATALOG = fixedCatalog(CUBE_ROWS, cubeItem);

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP2_MID_W: TypeEntry[] = [
  midGapEntry(
    "중3",
    "삼각비의 활용",
    "M3-169",
    "추의 높이 차와 원에 내접하는 삼각형의 넓이",
    SWING_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 활용",
    "M3-170",
    "넓이가 같은 삼각형과 각의 이등분선으로 구하는 길이와 넓이",
    EQUAL_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 활용",
    "M3-171",
    "넓이로 찾는 둔각과 평행사변형을 나눈 넓이",
    OBTUSE_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 활용",
    "M3-172",
    "밑변을 공유하는 두 직각삼각형이 겹친 삼각형의 넓이",
    CROSS_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 활용",
    "M3-173",
    "정육면체의 꼭짓점에서 내린 수선과 삼각뿔의 부피",
    CUBE_CATALOG.pick,
  ),
];

/** 시험이 쓰는 묶음 */
export const MID_W_TEST = { num, fr };

/** 3회(midX)가 같은 보기 · 그림 규칙을 쓰도록 내보낸다 — 이 파일의 출력은 바뀌지 않는다 */
export {
  bw,
  co,
  fit,
  multiTerm,
  par,
  polar,
  sinA,
  sv,
  sx,
  withAngles,
  withCircle,
};
