/**
 * 중학 보강 4차 — 중3-2 1회 삼각비의 뜻 · 값 (midV, 2026-12-26).
 *
 * | 번호 | 소단원 | 꼴 |
 * | M3-160 | 삼각비의 뜻 | 뿔의 옆모서리와 밑면이 이루는 각 · 모서리의 중점으로 만든 이등변삼각형 단면 |
 * | M3-161 | 삼각비의 뜻 | 마주 보는 꼭짓점이 겹치게 접은 직사각형 · 꼭짓점이 맞은편 변 위에 오게 접은 직사각형 |
 * | M3-162 | 삼각비의 뜻 | 꼭지각이 36° 인 이등변삼각형(닮음과 이차방정식)으로 cos 36° · cos 72° |
 * | M3-163 | 삼각비의 뜻 | 길이가 같은 선분으로 생긴 이등변삼각형(거꾸로 묻는 꼴 포함) · 연달아 내린 두 수선 |
 * | M3-164 | 삼각비의 뜻 | 두 변과 한 각의 코사인 → 공통인 높이 → 다른 각의 사인 |
 * | M3-165 | 삼각비의 값 | 사분원의 수선과 접선이 만드는 도형의 넓이 · 삼각비의 표로 각을 찾아 길이 |
 * | M3-166 | 삼각비의 값 | 꼭지각이 특수각인 이등변삼각형에서 수선을 내려 특수각이 아닌 각의 삼각비 |
 * | M3-167 | 삼각비의 값 | 계수에 삼각비가 든 직선의 기울기로 각 → 식의 값 · 특수각의 분수 꼴 식 |
 * | M3-168 | 삼각비의 값 | 예각의 범위로 제곱근을 풀어 코사인 · 사인 |
 *
 * 🔴 중3 도구만 — 사인법칙 · 코사인법칙 · 둔각의 삼각비 · 덧셈 정리를 쓰지 않는다. 75° · 15° · 22.5° · 67.5° 는
 *    수선을 내린 길이로만 구한다. 둔각이 낀 삼각형은 밖에 생기는 직각삼각형의 예각(보각)으로 쓴다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다. 바로 지워지는 값(음수 · 1 보다 큰 사인 · 코사인)은
 *    문항마다 하나까지다. 정답과 값이 같은 실수는 쓰지 않는다.
 */
import { q, qMul, qValue, type Q } from "../../high/numbers";
import { M } from "../chooseShared";
import { dimText } from "../figureDims";
import type { TypeEntry } from "../types";
import { add, inv, mul, neg, rad, type Rad, tex } from "./midD";
import { type Built, fixedCatalog, hashOf, type Named, near } from "./midKit";
import { midGapEntry, type MidGapBody } from "./shared";

// ───────────────────────────── 수 ─────────────────────────────

/** a/b √n */
const R = (a: number, b = 1, n = 1): Rad => rad(q(a, b), n);
const num = (x: Rad): number =>
  [...x].reduce((s, [n, k]) => s + qValue(k) * Math.sqrt(n), 0);
const sub = (a: Rad, b: Rad): Rad => add(a, neg(b));
/** x ÷ y — y 는 항이 둘까지(켤레를 곱해 유리화한다) */
function div(x: Rad, y: Rad): Rad {
  const t = [...y];
  if (t.length === 1) return mul(x, inv(y));
  if (t.length !== 2) throw new Error("항이 셋 이상인 수로는 나누지 않는다");
  const [[n1, k1], [n2, k2]] = t as [[number, Q], [number, Q]];
  const conj = add(rad(k1, n1), rad(qMul(k2, q(-1)), n2));
  return mul(x, conj, inv(mul(y, conj)));
}
/** 유리수 p/d 의 양의 제곱근 */
const sqrtQ = (p: number, d = 1): Rad => rad(q(1, d), p * d);
/** 유리수인 수의 값(유리수가 아니면 던진다) */
function qOf(x: Rad): Q {
  if (x.size === 0) return q(0);
  const k = x.get(1);
  if (!k || x.size !== 1) throw new Error(`유리수가 아니다: ${tex(x)}`);
  return k;
}
/** 유리수인 수의 양의 제곱근 */
const root = (x: Rad): Rad => {
  const k = qOf(x);
  if (k.n < 0) throw new Error(`음수의 제곱근: ${tex(x)}`);
  return sqrtQ(k.n, k.d);
};
/** 제곱이 유리수인 수의 제곱 */
const sq = (x: Rad): number => num(mul(x, x));
/** a² − b² 의 양의 제곱근(제곱이 유리수인 두 수) */
const leg = (a: Rad, b: Rad): Rad => root(sub(mul(a, a), mul(b, b)));
const T = (x: Rad) => tex(x);
/** 유리수인 두 수의 비 → 가장 간단한 자연수의 비 */
function rt(a: Rad, b: Rad): string {
  const k = qOf(div(a, b));
  return `${Math.abs(k.n)}:${k.d}`;
}

/** 실수 하나 — 이름과 끝까지 계산한 값 */
type Mis = { name: string; x: Rad; tex?: string };
type Opt = { bound?: number };

/**
 * 정답 · 이름 붙은 실수 → 보기 넷과 실수 목록.
 * 값이 정답과 같거나 앞의 보기와 같으면 건너뛴다. 바로 지워지는 값(0 이하 · `bound` 보다 큰 값)은 하나까지.
 * 넷이 안 되면 던진다 — 이 묶음의 문항은 모두 보기가 선다.
 */
function pack(ans: Rad, mis: readonly Mis[], o: Opt = {}, ansTex = T(ans)) {
  // 모든 항이 음수면 −(…) 꼴로 적는다(\dfrac{-\sqrt{3}}{6} 대신 -\dfrac{\sqrt{3}}{6})
  // 분수 하나로 묶일 때만 — -1-\sqrt{5} 같은 합은 그대로 둔다
  const signed = (x: Rad) => {
    const p = T(neg(x));
    return [...x].every(([, k]) => qValue(k) < 0) && p.startsWith("\\dfrac")
      ? `-${p}`
      : T(x);
  };
  const a = num(ans);
  const seen = [a];
  const out: string[] = [];
  let bad = 0;
  for (const m of mis) {
    const v = num(m.x);
    if (seen.some((s) => near(s, v))) continue;
    const silly = v <= 1e-9 || (o.bound !== undefined && v > o.bound + 1e-9);
    if (silly) {
      if (bad >= 1) continue;
      bad += 1;
    }
    seen.push(v);
    out.push(M(m.tex ?? signed(m.x)));
    if (out.length === 4) break;
  }
  if (out.length < 4) throw new Error(`보기가 모자란다: ${ansTex}`);
  const named: Named[] = mis.map((m) => ({ name: m.name, v: num(m.x) }));
  return { answer: M(ansTex), distractors: out, named, v: a };
}

function built(
  key: string,
  tag: string,
  ans: Rad,
  mis: readonly Mis[],
  core: string,
  content: string,
  solution: readonly string[],
  extra: {
    opt?: Opt;
    ansTex?: string;
    fig?: unknown;
    difficulty?: MidGapBody["difficulty"];
  } = {},
): Built {
  if (solution.length > 9) throw new Error(`해설이 길다 ${key}`);
  const p = pack(ans, mis, extra.opt, extra.ansTex);
  return {
    key,
    tag,
    answer: p.v,
    named: p.named,
    core: [core],
    body: {
      content,
      answer: p.answer,
      distractors: p.distractors,
      solution: solution.join("\n"),
      difficulty: extra.difficulty ?? "응용",
      facts: { ans: Math.round(p.v * 1e6) / 1e6 },
      ...(extra.fig ? { figureSpec: extra.fig } : {}),
    } as MidGapBody,
  };
}

const ol = (s: string) => `\\overline{${s}}`;
const deg = (d: number | string) => `${d}^\\circ`;
/** 중간 식이 결과와 글자째 같으면 «a=a» 를 쓰지 않는다 */
const skipSame = (mid: string, res: string) =>
  mid === res ? res : `${mid}=${res}`;
const fr = (a: number, b: number) => T(R(a, b));
/** 제곱 — 자연수면 괄호 없이 `3^{2}`, 아니면 `(2\sqrt{3})^{2}` */
const pw = (t: string) => (/^\d+$/.test(t) ? `${t}^{2}` : `(${t})^{2}`);

// ───────────────────────────── 그림 ─────────────────────────────

type XY = readonly [number, number];
const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const COMPASS = ["E", "NE", "N", "NW", "W", "SW", "S", "SE"] as const;
const compass = (d: number) =>
  COMPASS[((Math.round(d / 45) % 8) + 8) % 8] ?? "N";
type Seg = string | readonly [string, string, Record<string, unknown>];
type FigIn = {
  pts: Record<string, XY>;
  segs: readonly Seg[];
  /** 이름을 적을 점 */
  names: string;
  /** 이름 자리를 못 박는 점 — 수학 각도 */
  sides?: Record<string, number>;
  rights?: readonly (readonly [string, string, string])[];
  angles?: readonly {
    v: string;
    a: string;
    b: string;
    label: string;
    far?: number;
  }[];
  dims?: readonly {
    a: string;
    b: string;
    label: string;
    bow?: number;
    /** 꼭대기를 현을 따라 민다(−0.4~0.4 · 양수는 b 쪽) */
    lean?: number;
    /** 꼭대기가 현에서 떠야 할 가장 작은 거리(px) */
    clear?: number;
  }[];
  /** 캔버스의 가장 작은 폭 — 좁은 그림의 지면 등급을 맞춘다 */
  minW?: number;
  /** 중심이 O 인 원의 호 — 반지름, 시작점, 끝점(수학의 시계 반대 방향) */
  arc?: { r: number; from: string; to: string };
  size?: number;
};
const ends = (s: Seg): [string, string] =>
  typeof s === "string" ? [s[0]!, s[1]!] : [s[0], s[1]];

/** 수학 좌표의 점들 → FigureSpec v2. 이름은 이웃한 선분의 반대쪽에 둔다. */
function fig(d: FigIn): Record<string, unknown> {
  const all = Object.values(d.pts);
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const [minX, maxY] = [Math.min(...xs), Math.max(...ys)];
  const s =
    (d.size ?? 200) / Math.max(Math.max(...xs) - minX, maxY - Math.min(...ys));
  const at = ([x, y]: XY) => ({
    x: r6(20 + (x - minX) * s),
    y: r6(20 + (maxY - y) * s),
  });
  const cx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const cy = ys.reduce((a, b) => a + b, 0) / ys.length;
  const side = (n: string): string => {
    if (d.sides?.[n] !== undefined) return compass(d.sides[n]!);
    const p = d.pts[n]!;
    let vx = 0;
    let vy = 0;
    for (const g of d.segs) {
      const [a, b] = ends(g);
      const o = a === n ? b : b === n ? a : null;
      if (!o) continue;
      const qq = d.pts[o]!;
      const L = Math.hypot(qq[0] - p[0], qq[1] - p[1]) || 1;
      vx -= (qq[0] - p[0]) / L;
      vy -= (qq[1] - p[1]) / L;
    }
    if (Math.hypot(vx, vy) < 0.35) [vx, vy] = [p[0] - cx, p[1] - cy];
    return compass((Math.atan2(vy, vx) * 180) / Math.PI);
  };
  const segments: Record<string, unknown> = {};
  for (const g of d.segs) {
    const [a, b] = ends(g);
    segments[`s_${a}${b}`] =
      typeof g === "string" ? [a, b] : { points: [a, b], ...g[2] };
  }
  const angles: Record<string, unknown> = {};
  for (const [a, v, b] of d.rights ?? [])
    angles[`r_${v}${a}${b}`] = { vertex: v, points: [a, b], right: true };
  for (const g of d.angles ?? [])
    angles[`a_${g.v}`] = {
      vertex: g.v,
      points: [g.a, g.b],
      label: g.label,
      // 좁은 각(30° · 45°)에서도 호가 보이고 값이 각 안에 들게
      radius: 22,
      label_distance: g.far ?? 46,
    };
  const dimensions: Record<string, unknown> = {};
  for (const g of d.dims ?? [])
    dimensions[`d_${g.a}${g.b}`] = {
      points: [g.a, g.b],
      label: g.label,
      side: "out",
      // 짧은 현(90px 아래)은 휨을 주지 않아 엔진이 값이 곡선 위에 드는 가장 얕은 휨을 고른다
      // clear: 꼭대기가 현에서 적어도 그만큼(px) 떠야 할 때(이름표 위로 지나게)
      ...(Math.hypot(
        d.pts[g.a]![0] - d.pts[g.b]![0],
        d.pts[g.a]![1] - d.pts[g.b]![1],
      ) *
        s <
      90
        ? {}
        : {
            bow: r6(
              Math.max(
                g.bow ?? 0.08,
                // 값 글자(약 18px)가 곡선 위에 앉을 만큼은 띄운다
                Math.max(g.clear ?? 0, 19) /
                  (Math.hypot(
                    d.pts[g.a]![0] - d.pts[g.b]![0],
                    d.pts[g.a]![1] - d.pts[g.b]![1],
                  ) *
                    s),
              ),
            ),
          }),
      stroke: "dot",
      // 값은 곡선 가운데를 끊고 그 자리에만 앉는다(검토 2026-12-26)
      label_at: "on_center",
      ...(g.lean !== undefined && { lean: g.lean }),
    };
  // 지면 등급은 viewBox 폭으로 갈린다 — 좁은 그림도 같은 폭의 캔버스에 가운데로 둔다
  const contentW = Math.max(...xs.map((x) => 20 + (x - minX) * s)) + 20;
  const contentH = Math.max(...ys.map((y) => 20 + (maxY - y) * s)) + 40;
  const shift = d.minW && contentW < d.minW ? (d.minW - contentW) / 2 : 0;
  const place = shift
    ? (p: XY) => {
        const q = at(p);
        return { x: r6(q.x + shift), y: q.y };
      }
    : at;
  return {
    version: 2,
    ...(shift && { canvas: { width: d.minW, height: r6(contentH) } }),
    points: Object.fromEntries(
      Object.entries(d.pts).map(([k, p]) => [k, place(p)]),
    ),
    segments,
    ...(Object.keys(angles).length && { angles }),
    ...(Object.keys(dimensions).length && { dimensions }),
    ...(d.arc && {
      circles: { c: { center: "O", radius: r6(d.arc.r * s), draw: false } },
      arcs: { q: { circle: "c", from: d.arc.from, to: d.arc.to, dir: "ccw" } },
    }),
    labels: Object.fromEntries(
      [...d.names].map((n) => [n, { text: n, position: side(n) }]),
    ),
  };
}
/** 직선 a-b 에 대한 점 p 의 대칭점 */
function mirror(p: XY, a: XY, b: XY): XY {
  const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
  const t = ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy);
  const f: XY = [a[0] + ux * t, a[1] + uy * t];
  return [2 * f[0] - p[0], 2 * f[1] - p[1]];
}
const dl = (v: Rad | number) =>
  dimText(typeof v === "number" ? String(v) : T(v), "");

// ═════════════════ M3-160 뿔의 옆모서리 · 이등변삼각형 단면 ═════════════════

type Fn = "sin" | "cos" | "tan";
/** 직각삼각형의 세 변(마주 보는 변 · 이웃한 변 · 빗변)으로 삼각비 */
const ratio = (f: Fn, o: Rad, a: Rad, h: Rad): Rad =>
  f === "sin" ? div(o, h) : f === "cos" ? div(a, h) : div(o, a);
const FN_WORD: Record<Fn, string> = {
  sin: "사인",
  cos: "코사인",
  tan: "탄젠트",
};
/** 목적격 조사까지 — 사인을 · 코사인을 · 탄젠트를 */
const FN_EUL: Record<Fn, string> = {
  sin: "사인을",
  cos: "코사인을",
  tan: "탄젠트를",
};
/** 묻는 비가 아닌 두 비와 (탄젠트면) 역수 — 비를 바꿔 쓴 실수 */
function otherRatios(f: Fn, o: Rad, a: Rad, h: Rad): Mis[] {
  const out: Mis[] = [];
  for (const g of ["sin", "cos", "tan"] as const)
    if (g !== f)
      out.push({
        name: `${FN_WORD[f]} 대신 ${FN_EUL[g]} 구함`,
        x: ratio(g, o, a, h),
      });
  out.push({ name: "마주 보는 변과 이웃한 변을 바꿈", x: ratio(f, a, o, h) });
  return out;
}

type EdgeRow = { base: "tri" | "sq"; s: number; e: number; ask: Fn };
const EDGE_ROWS: readonly EdgeRow[] = [
  { base: "tri", s: 6, e: 6, ask: "sin" },
  { base: "tri", s: 6, e: 4, ask: "tan" },
  { base: "tri", s: 6, e: 5, ask: "cos" },
  { base: "sq", s: 4, e: 6, ask: "cos" },
  { base: "sq", s: 6, e: 5, ask: "tan" },
];
function edgeItem(row: EdgeRow): Built {
  const { base, s, e, ask } = row;
  const tri = base === "tri";
  // 밑면의 중심까지(외접원의 반지름) · 변의 중점까지(내접원의 반지름)
  const r = tri ? R(s, 3, 3) : R(s, 2, 2);
  const rho = tri ? R(s, 6, 3) : R(s, 2);
  const E = R(e);
  const h = leg(E, r);
  const ans = ratio(ask, h, r, E);
  const h2 = leg(E, rho);
  // 정삼각형의 중선 전체 · 정사각형의 대각선 전체를 AH 로 본 값(옆모서리가 더 길 때만 선다)
  const rFull = tri ? R(s, 2, 3) : R(s, 1, 2);
  const mis: Mis[] = [
    { name: "밑면의 중심 대신 변의 중점까지 잼", x: ratio(ask, h2, rho, E) },
    ...otherRatios(ask, h, r, E),
    ...(e * e > sq(rFull) + 1e-9
      ? [
          {
            name: tri ? "AH를 중선 전체로 봄" : "AH를 대각선 전체로 봄",
            x: ratio(ask, leg(E, rFull), rFull, E),
          },
        ]
      : []),
    ...(ask === "cos" ? [{ name: "OA 대신 OH로 나눔", x: div(r, h) }] : []),
  ];
  const solid = tri
    ? `밑면이 한 변의 길이가 $${s}$인 정삼각형 $ABC$이고 옆모서리의 길이가 모두 $${e}$인 삼각뿔 $O-ABC$`
    : `밑면이 한 변의 길이가 $${s}$인 정사각형 $ABCD$이고 옆모서리의 길이가 모두 $${e}$인 사각뿔 $O-ABCD$`;
  const isReg = tri && s === e;
  const head = isReg ? `모든 모서리의 길이가 $${s}$인 정사면체 $O-ABC$` : solid;
  const content = `${head}가 있다. 꼭짓점 $O$에서 밑면에 내린 수선의 발을 $H$라 하자. $\\angle OAH=x$라 할 때, $\\${ask} x$의 값을 구하시오.`;
  const where = tri
    ? `$H$는 정삼각형 $ABC$의 외심이고 정삼각형에서는 외심과 무게중심이 같으므로 $${ol("AH")}$는 중선의 길이 $\\dfrac{\\sqrt{3}}{2}\\times ${s}=${T(R(s, 2, 3))}$의 $\\dfrac{2}{3}$, 곧 $${T(r)}$이다.`
    : `$H$는 정사각형 $ABCD$의 두 대각선의 교점이므로 $${ol("AH")}$는 대각선의 길이 $${T(R(s, 1, 2))}$의 절반, 곧 $${T(r)}$이다.`;
  const solution = [
    `$\\triangle OAH$, $\\triangle OBH$, ${tri ? "" : "$\\triangle OCH$, "}$\\triangle O${tri ? "C" : "D"}H$는 빗변인 옆모서리의 길이가 모두 같고 $${ol("OH")}$를 공유하는 직각삼각형이므로 $${ol("AH")}=${ol("BH")}=${tri ? ol("CH") : `${ol("CH")}=${ol("DH")}`}$이다.`,
    where,
    `$\\triangle OAH$에서 $${ol("OH")}=\\sqrt{${e}^{2}-${pw(T(r))}}=${T(h)}$이다.`,
    `따라서 $\\${ask} x=${ask === "sin" ? `\\dfrac{${ol("OH")}}{${ol("OA")}}` : ask === "cos" ? `\\dfrac{${ol("AH")}}{${ol("OA")}}` : `\\dfrac{${ol("OH")}}{${ol("AH")}}`}=${T(ans)}$이다.`,
  ];
  return built(
    `edge|${base}|${s}|${e}|${ask}`,
    "edge",
    ans,
    mis,
    "밑면의 중심 대신 변의 중점까지 잼",
    content,
    solution,
    { opt: ask === "tan" ? {} : { bound: 1 } },
  );
}

type CutRow = {
  solid: "tet" | "box" | "pyr";
  /** 직육면체 밑면의 한 변 · 높이 */
  s: number;
  h: number;
};
const CUT_ROWS: readonly CutRow[] = [
  { solid: "tet", s: 6, h: 0 },
  { solid: "box", s: 2, h: 2 },
  { solid: "box", s: 2, h: 6 },
  { solid: "box", s: 4, h: 2 },
  { solid: "pyr", s: 4, h: 0 },
];
/** 정사면체 — 이웃한 두 면의 중선이 이루는 각 ∠AMB 의 코사인 */
function tetItem(s: number): Built {
  const L = R(s, 2, 3); // 중선 AM = BM
  const mh = mul(L, R(1, 3)); // 무게중심 H 에서 M 까지
  const ah = leg(L, mh);
  const ans = div(mh, L);
  return built(
    `cut|tetM|${s}`,
    "cut",
    ans,
    [
      {
        name: "무게중심이 중선을 1:1로 나눈다고 봄",
        x: div(mul(L, R(1, 2)), L),
      },
      {
        name: "무게중심이 중선을 나누는 비를 거꾸로 봄",
        x: div(mul(L, R(2, 3)), L),
      },
      { name: "코사인 대신 사인을 구함", x: div(ah, L) },
      { name: "코사인 대신 탄젠트를 구함", x: div(ah, mh) },
    ],
    "무게중심이 중선을 나누는 비를 거꾸로 봄",
    `모든 모서리의 길이가 $${s}$인 정사면체 $ABCD$에서 모서리 $CD$의 중점을 $M$이라 하자. $\\angle AMB=x$라 할 때, $\\cos x$의 값을 구하시오.`,
    [
      `$\\triangle ACD$, $\\triangle BCD$는 한 변의 길이가 $${s}$인 정삼각형이고 $${ol("AM")}$, $${ol("BM")}$은 그 중선이므로 $${ol("AM")}=${ol("BM")}=\\dfrac{\\sqrt{3}}{2}\\times ${s}=${T(L)}$이다.`,
      `꼭짓점 $A$에서 면 $BCD$에 내린 수선의 발을 $H$라 하면 $\\triangle ABH$, $\\triangle ACH$, $\\triangle ADH$는 빗변의 길이가 모두 같고 $${ol("AH")}$를 공유하는 직각삼각형이므로 $${ol("BH")}=${ol("CH")}=${ol("DH")}$이다.`,
      `$H$는 정삼각형 $BCD$의 외심이고 정삼각형에서는 외심과 무게중심이 같으므로 $H$는 중선 $BM$ 위에 있고 $${ol("MH")}=\\dfrac{1}{3}\\times${T(L)}=${T(mh)}$이다.`,
      `$H$가 선분 $BM$ 위에 있으므로 $\\angle AMH=x$이고, 직각삼각형 $AMH$에서 $\\cos x=\\dfrac{${ol("MH")}}{${ol("AM")}}=\\dfrac{${T(mh)}}{${T(L)}}=${T(ans)}$이다.`,
    ],
    { opt: { bound: 1 } },
  );
}

function cutItem(row: CutRow): Built {
  const { solid, s, h } = row;
  if (solid === "tet") return tetItem(s);
  // 이등변삼각형의 같은 두 변 L, 밑변 b, 묻는 밑각의 꼭짓점 · 이름
  let L: Rad;
  let b: Rad;
  let content: string;
  let why: string;
  let tri: string;
  let base: [string, string];
  let wrongSide: Rad; // 밑변을 «한 모서리»로 본 값
  if (solid === "box") {
    L = root(R(s * s * 4 + h * h, 4));
    b = R(s, 1, 2);
    tri = "MAC";
    base = ["A", "C"];
    wrongSide = R(s);
    const name =
      s === h
        ? `모든 모서리의 길이가 $${s}$인 정육면체 $ABCD-EFGH$`
        : `밑면이 한 변의 길이가 $${s}$인 정사각형이고 높이가 $${h}$인 직육면체 $ABCD-EFGH$`;
    content = `${name}에서 모서리 $BF$의 중점을 $M$이라 하자. (단, 네 모서리 $AE$, $BF$, $CG$, $DH$는 밑면에 수직이다.) $\\angle MAC=x$라 할 때, $\\tan x$의 값을 구하시오.`;
    why = `$${ol("BM")}=${fr(h, 2)}$이고 $\\triangle ABM$, $\\triangle CBM$은 $\\angle B=${deg(90)}$인 직각삼각형이므로 $${ol("AM")}=${ol("CM")}=\\sqrt{${s}^{2}+${pw(fr(h, 2))}}=${T(L)}$이다. 또 $${ol("AC")}=${T(b)}$이다.`;
  } else {
    L = R(s, 2, 3);
    b = R(s, 1, 2);
    tri = "MBD";
    base = ["B", "D"];
    wrongSide = R(s);
    content = `모든 모서리의 길이가 $${s}$인 정사각뿔 $O-ABCD$에서 모서리 $OC$의 중점을 $M$이라 하자. $\\angle MBD=x$라 할 때, $\\tan x$의 값을 구하시오.`;
    why = `$\\triangle OBC$, $\\triangle OCD$는 한 변의 길이가 $${s}$인 정삼각형이고 $${ol("BM")}$, $${ol("DM")}$은 그 중선이므로 $${ol("BM")}=${ol("DM")}=${T(L)}$이다. 또 $${ol("BD")}=${T(b)}$이다.`;
  }
  const half = mul(b, R(1, 2));
  const ht = leg(L, half);
  const ans = div(ht, half);
  const halfW = mul(wrongSide, R(1, 2));
  const mis: Mis[] = [
    { name: "밑변의 절반 대신 밑변 전체를 씀", x: div(ht, b) },
    { name: "탄젠트 대신 사인을 구함", x: div(ht, L) },
    { name: "탄젠트 대신 코사인을 구함", x: div(half, L) },
    { name: "밑변의 길이를 한 모서리로 봄", x: div(leg(L, halfW), halfW) },
    { name: "마주 보는 변과 이웃한 변을 바꿈", x: div(half, ht) },
  ];
  const [P, Q] = base;
  const solution = [
    why,
    `$\\triangle ${tri}$는 $${ol(`M${P}`)}=${ol(`M${Q}`)}$인 이등변삼각형이므로 $M$에서 $${ol(P + Q)}$에 내린 수선의 발 $N$은 $${ol(P + Q)}$의 중점이고 $${ol(`${P}N`)}=${T(half)}$이다.`,
    `$${ol("MN")}=\\sqrt{${pw(T(L))}-${pw(T(half))}}=${T(ht)}$이다.`,
    `따라서 $\\tan x=\\dfrac{${ol("MN")}}{${ol(`${P}N`)}}=${T(ans)}$이다.`,
  ];
  return built(
    `cut|${solid}|${s}|${h}`,
    "cut",
    ans,
    mis,
    "밑변의 절반 대신 밑변 전체를 씀",
    content,
    solution,
  );
}

export const SOLID_CATALOG = fixedCatalog(
  [
    ...EDGE_ROWS.map((r) => ({ k: "edge" as const, r })),
    ...CUT_ROWS.map((r) => ({ k: "cut" as const, r })),
  ],
  (x) => (x.k === "edge" ? edgeItem(x.r as EdgeRow) : cutItem(x.r as CutRow)),
);

// ═════════════════ M3-161 접은 직사각형 ═════════════════

type DiagRow = { a: number; b: number; ask: Fn };
/** 꼭짓점 C 가 A 에 오게 접는다 — 접는 선은 변 AB 위의 P 와 변 CD 위의 Q. B 가 옮겨 간 점은 E. */
const DIAG_ROWS: readonly DiagRow[] = [
  { a: 8, b: 4, ask: "tan" },
  { a: 9, b: 3, ask: "tan" },
  { a: 6, b: 4, ask: "tan" },
  { a: 8, b: 6, ask: "tan" },
  { a: 25, b: 5, ask: "sin" },
  { a: 32, b: 8, ask: "tan" },
];
function diagItem(row: DiagRow): Built {
  const { a, b, ask } = row;
  const x = R(a * a + b * b, 2 * a); // AP = PC
  const pe = sub(R(a), x); // PE = PB
  const ans = ratio(ask, R(b), pe, x);
  const mid = R(a, 2);
  const mis: Mis[] = [
    { name: "P를 변 AB의 중점으로 봄", x: div(R(b), mid) },
    ...otherRatios(ask, R(b), pe, x),
    // 탄젠트에는 빗변이 안 쓰인다 — 실수가 아니다
    ...(ask === "tan"
      ? []
      : [{ name: "빗변을 AP 대신 AB로 봄", x: ratio(ask, R(b), pe, R(a)) }]),
  ];
  const fnTex = `\\${ask}(\\angle APE)`;
  const content = `$${ol("AB")}=${a}$, $${ol("BC")}=${b}$인 직사각형 $ABCD$를 꼭짓점 $C$가 꼭짓점 $A$에 오도록 접었다. 접는 선은 변 $AB$ 위의 점 $P$와 변 $CD$ 위의 점 $Q$를 잇는 선분이고, 꼭짓점 $B$가 옮겨 간 점을 $E$라 하자. $${fnTex}$의 값을 구하시오.`;
  const solution = [
    `접어서 겹치는 부분은 서로 합동이므로 $${ol("AP")}=${ol("CP")}$, $${ol("PE")}=${ol("PB")}$, $${ol("AE")}=${ol("CB")}=${b}$, $\\angle AEP=\\angle CBP=${deg(90)}$이다.`,
    `$${ol("AP")}=x$라 하면 $${ol("PB")}=${a}-x$이고 $\\triangle PBC$에서 $x^{2}=(${a}-x)^{2}+${b}^{2}$이다.`,
    `$${2 * a}x=${a * a + b * b}$이므로 $x=${T(x)}$, $${ol("PE")}=${ol("PB")}=${a}-${T(x)}=${T(pe)}$이다.`,
    `직각삼각형 $AEP$에서 $${fnTex}=${ask === "sin" ? `\\dfrac{${ol("AE")}}{${ol("AP")}}` : ask === "cos" ? `\\dfrac{${ol("PE")}}{${ol("AP")}}` : `\\dfrac{${ol("AE")}}{${ol("PE")}}`}=${T(ans)}$이다.`,
  ];
  // 그림 — 접힌 모양. 원래 자리(P-B-C-Q)는 점선.
  const xv = num(x);
  const A: XY = [0, 0];
  const B: XY = [a, 0];
  const C: XY = [a, b];
  const D: XY = [0, b];
  const P: XY = [xv, 0];
  const Q: XY = [a - xv, b];
  const E = mirror(B, P, Q);
  const dash = { dash: "4 3", stroke_width: 0.8 };
  const figure = fig({
    pts: { A, B, C, D, P, Q, E },
    segs: [
      "AD",
      "DQ",
      "QP",
      "AP",
      "PE",
      "EA",
      "AQ",
      ["P", "B", dash],
      ["B", "C", dash],
      ["C", "Q", dash],
    ],
    names: "ABCDPQE",
    // P 는 변 AB 의 연장 쪽(오른쪽 위) — 선분 PE 에 붙어 E 쪽 점처럼 보이지 않게
    sides: { A: 200, B: -45, C: 45, D: 135, P: 45, Q: 90 },
    rights: [["A", "E", "P"]],
    // 접힌 E 가 변 AB 아래로 나가므로 가로의 치수는 위쪽 변 CD 에 둔다(길이는 같다)
    dims: [
      // 곡선이 Q 이름 위로 지나게 띄운다 — Q 가 D 쪽으로 갈수록 그 자리의 곡선이 낮아 더 띄운다
      {
        a: "C",
        b: "D",
        label: dl(a),
        bow: 0.06,
        clear: 36 / Math.max(0.5, 4 * ((a - xv) / a) * (1 - (a - xv) / a)),
      },
      { a: "D", b: "A", label: dl(b), bow: 0.12 },
    ],
    size: 210,
  });
  return built(
    `diag|${a}|${b}|${ask}`,
    "diag",
    ans,
    mis,
    "P를 변 AB의 중점으로 봄",
    content,
    solution,
    { opt: ask === "tan" ? {} : { bound: 1 }, fig: figure },
  );
}

type CornerRow = { w: number; h: number; ask: Fn | "ratio"; at: "F" | "E" };
/** 선분 AE(E 는 변 BC 위)를 접는 선으로 꼭짓점 B 가 변 CD 위의 점 F 에 오게 접는다. */
const CORNER_ROWS: readonly CornerRow[] = [
  { w: 10, h: 8, ask: "cos", at: "F" },
  { w: 13, h: 12, ask: "tan", at: "F" },
  { w: 17, h: 15, ask: "sin", at: "F" },
  { w: 25, h: 15, ask: "tan", at: "E" },
  { w: 25, h: 24, ask: "ratio", at: "F" },
];
function cornerItem(row: CornerRow): Built {
  const { w, h, ask, at } = row;
  const df = Math.sqrt(w * w - h * h);
  if (!Number.isInteger(df)) throw new Error(`DF 가 자연수가 아니다 ${w} ${h}`);
  const fc = w - df;
  const be = R(fc * fc + h * h, 2 * h); // BE = EF
  const ec = sub(R(h), be);
  // ∠EFC 의 마주 보는 변 EC, 이웃한 변 FC / ∠FEC 는 그 반대
  const [o, ad] = at === "F" ? [ec, R(fc)] : [R(fc), ec];
  const hyp = be;
  // E 를 BC 의 중점으로 본 값
  const ecW = R(h, 2);
  const efW = root(R(fc * fc * 4 + h * h, 4));
  const [oW, aW] = at === "F" ? [ecW, R(fc)] : [R(fc), ecW];
  const angle = at === "F" ? "\\angle EFC" : "\\angle FEC";
  let ans: Rad;
  let mis: Mis[];
  let ansTex: string | undefined;
  let askTex: string;
  if (ask === "ratio") {
    // cos x : sin x = FC : EC
    ans = div(R(fc), ec);
    ansTex = rt(R(fc), ec);
    const dfR = R(df);
    mis = [
      {
        name: "여각의 코사인과 사인으로 비를 씀",
        x: div(ec, R(fc)),
        tex: rt(ec, R(fc)),
      },
      {
        name: "E를 변 BC의 중점으로 봄",
        x: div(R(fc), ecW),
        tex: rt(R(fc), ecW),
      },
      { name: "FC 대신 DF를 씀", x: div(dfR, ec), tex: rt(dfR, ec) },
      {
        name: "빗변과 이웃한 변의 비를 씀",
        x: div(hyp, R(fc)),
        tex: rt(hyp, R(fc)),
      },
    ];
    askTex = `\\cos x:\\sin x`;
  } else {
    ans = ratio(ask, o, ad, hyp);
    mis = [
      { name: "x를 그 여각으로 봄", x: ratio(ask, ad, o, hyp) },
      ...otherRatios(ask, o, ad, hyp).filter(
        (m) => m.name !== "마주 보는 변과 이웃한 변을 바꿈",
      ),
      { name: "E를 변 BC의 중점으로 봄", x: ratio(ask, oW, aW, efW) },
      ...(ask === "tan"
        ? []
        : [{ name: "빗변을 EF 대신 AF로 봄", x: ratio(ask, o, ad, R(w)) }]),
    ];
    askTex = `\\${ask} x`;
  }
  const content = `$${ol("AB")}=${w}$, $${ol("AD")}=${h}$인 직사각형 $ABCD$에서 변 $BC$ 위의 점 $E$와 꼭짓점 $A$를 잇는 선분 $AE$를 접는 선으로 하여 꼭짓점 $B$가 변 $CD$ 위의 점 $F$에 오도록 접었다. $${angle}=x$라 할 때, ${ask === "ratio" ? `$${askTex}$를 가장 간단한 자연수의 비로 나타내시오.` : `$${askTex}$의 값을 구하시오.`}`;
  const tail =
    ask === "ratio"
      ? `따라서 $\\cos x:\\sin x=\\dfrac{${ol("FC")}}{${ol("EF")}}:\\dfrac{${ol("EC")}}{${ol("EF")}}=${fc}:${T(ec)}=${ansTex}$이다.`
      : (() => {
          // x 의 마주 보는 변 · 이웃한 변의 이름
          const [on, an] = at === "F" ? ["EC", "FC"] : ["FC", "EC"];
          const [top, bot] =
            ask === "sin" ? [on, "EF"] : ask === "cos" ? [an, "EF"] : [on, an];
          return `따라서 $\\${ask} x=\\dfrac{${ol(top)}}{${ol(bot)}}=${T(ans)}$이다.`;
        })();
  const solution = [
    `접어서 겹치는 부분은 합동이므로 $${ol("AF")}=${ol("AB")}=${w}$, $${ol("EF")}=${ol("EB")}$, $\\angle AFE=\\angle ABE=${deg(90)}$이다.`,
    `$\\triangle ADF$에서 $${ol("DF")}=\\sqrt{${w}^{2}-${h}^{2}}=${df}$이므로 $${ol("FC")}=${w}-${df}=${fc}$이다.`,
    `$${ol("EF")}=y$라 하면 $${ol("EC")}=${h}-y$이고 $\\triangle EFC$에서 $y^{2}=${fc}^{2}+(${h}-y)^{2}$이므로 $y=${T(be)}$, $${ol("EC")}=${T(ec)}$이다.`,
    `직각삼각형 $EFC$에서 $${ol("FC")}=${fc}$, $${ol("EC")}=${T(ec)}$, $${ol("EF")}=${T(be)}$이다.`,
    tail,
  ];
  const A: XY = [0, 0];
  const B: XY = [w, 0];
  const C: XY = [w, h];
  const D: XY = [0, h];
  const E: XY = [w, num(be)];
  const F: XY = [df, h];
  const dash = { dash: "4 3", stroke_width: 0.8 };
  const figure = fig({
    pts: { A, B, C, D, E, F },
    segs: [
      "AD",
      "DF",
      "FC",
      "CE",
      "AE",
      "AF",
      "FE",
      ["A", "B", dash],
      ["B", "E", dash],
    ],
    names: "ABCDEF",
    sides: { A: 225, B: -45, C: 45, D: 135, E: 0, F: 90 },
    rights: [["A", "F", "E"]],
    dims: [
      { a: "A", b: "B", label: dl(w), bow: 0.06 },
      { a: "D", b: "A", label: dl(h), bow: 0.06 },
    ],
    size: 210,
  });
  return built(
    `corner|${w}|${h}|${ask}|${at}`,
    "corner",
    ans,
    mis,
    ask === "ratio" ? "여각의 코사인과 사인으로 비를 씀" : "x를 그 여각으로 봄",
    content,
    solution,
    {
      opt: ask === "tan" || ask === "ratio" ? {} : { bound: 1 },
      fig: figure,
      ansTex,
    },
  );
}

export const FOLD_CATALOG = fixedCatalog(
  [
    ...DIAG_ROWS.map((r) => ({ k: "diag" as const, r })),
    ...CORNER_ROWS.map((r) => ({ k: "corner" as const, r })),
  ],
  (x) =>
    x.k === "diag" ? diagItem(x.r as DiagRow) : cornerItem(x.r as CornerRow),
);

// ═════════════════ M3-162 꼭지각이 36° · 108° 인 이등변삼각형 ═════════════════

const S5 = R(1, 1, 5);
/** x² + p x − c = 0 의 양의 근 (근의 공식) */
const posRoot = (p: number, c: number) =>
  add(R(-p, 2), sqrtQ(p * p + 4 * c, 4));
const negRoot = (p: number, c: number) =>
  sub(R(-p, 2), sqrtQ(p * p + 4 * c, 4));

// 길이만 묻는 꼴(밑변 · 정오각형의 대각선 · 108° 삼각형)은 삼각비가 쓰이지 않아 뺐다(검토 2026-12-26)
type GoldKind = "cos36" | "cos72" | "diff";
const GOLD_ROWS: readonly { kind: GoldKind; L: number }[] = [
  { kind: "cos36", L: 4 },
  { kind: "cos72", L: 2 },
  { kind: "diff", L: 2 },
];
function goldItem({ kind, L }: { kind: GoldKind; L: number }): Built {
  const tri36 = `$\\angle A=${deg(36)}$, $${ol("AB")}=${ol("AC")}$인 이등변삼각형 $ABC$에서 $\\angle B$의 이등분선이 변 $AC$와 만나는 점을 $D$라 하자.`;
  const angles36 = `$\\angle ABC=\\angle ACB=${deg(72)}$이고 $\\angle ABD=\\angle DBC=${deg(36)}$이므로 $\\angle BDC=${deg(72)}$이다. 따라서 $${ol("AD")}=${ol("BD")}=${ol("BC")}$이다.`;
  if (kind === "cos36") {
    const x = posRoot(L, L * L); // x² + Lx − L² = 0
    const ah = R(L, 2);
    const ans = div(ah, x);
    const content = `${tri36} $${ol("AB")}=${L}$일 때, 이 도형을 이용하여 $\\cos ${deg(36)}$의 값을 구하시오.`;
    return built(
      `gold|cos36|${L}`,
      "gold",
      ans,
      [
        { name: "cos 72°를 구함", x: mul(sub(S5, R(1)), R(1, 4)) },
        { name: "빗변을 AD 대신 AB로 봄", x: R(1, 2) },
        { name: "빗변과 밑변을 바꿈", x: div(x, R(L)) },
        { name: "AH 대신 AB 전체를 씀", x: div(R(L), x) },
      ],
      "빗변을 AD 대신 AB로 봄",
      content,
      [
        angles36,
        `$${ol("BC")}=x$라 하면 $\\triangle ABC\\sim\\triangle BCD$이므로 $${L}:x=x:(${L}-x)$, 곧 $x^{2}+${L}x-${L * L}=0$이고 $x>0$이므로 $x=${T(x)}$이다.`,
        `$\\triangle DAB$는 $${ol("DA")}=${ol("DB")}=${T(x)}$인 이등변삼각형이므로 $D$에서 $${ol("AB")}$에 내린 수선의 발 $H$는 $${ol("AB")}$의 중점이고 $${ol("AH")}=${L / 2}$이다.`,
        `직각삼각형 $AHD$에서 $\\cos ${deg(36)}=\\dfrac{${ol("AH")}}{${ol("AD")}}=\\dfrac{${L / 2}}{${T(x)}}=${T(ans)}$이다.`,
      ],
      { opt: { bound: 1 } },
    );
  }
  if (kind === "cos72") {
    const y = posRoot(-L, L * L); // y² − L y − L² = 0 (BC = L 로 두고 AB = y)
    const ans = div(R(L, 2), y);
    const content = `$\\angle A=${deg(36)}$, $${ol("AB")}=${ol("AC")}$, $${ol("BC")}=${L}$인 이등변삼각형 $ABC$에서 $\\angle B$의 이등분선이 변 $AC$와 만나는 점을 $D$라 하자. 이 도형을 이용하여 $\\cos ${deg(72)}$의 값을 구하시오.`;
    return built(
      `gold|cos72|${L}`,
      "gold",
      ans,
      [
        { name: "cos 36°를 구함", x: mul(add(S5, R(1)), R(1, 4)) },
        { name: "밑변의 절반 대신 밑변 전체를 씀", x: div(R(L), y) },
        {
          name: "근의 공식에서 2로 나누지 않음",
          x: div(R(L, 2), mul(y, R(2))),
        },
        { name: "음수인 근을 고름", x: div(R(L, 2), negRoot(-L, L * L)) },
      ],
      "cos 36°를 구함",
      content,
      [
        angles36.replace(
          `$${ol("AD")}=${ol("BD")}=${ol("BC")}$`,
          `$${ol("AD")}=${ol("BD")}=${ol("BC")}=${L}$`,
        ),
        `$${ol("AB")}=y$라 하면 $${ol("CD")}=y-${L}$이고 $\\triangle ABC\\sim\\triangle BCD$이므로 $y:${L}=${L}:(y-${L})$, 곧 $y^{2}-${L}y-${L * L}=0$이다.`,
        `$y>0$이므로 $y=${T(y)}$이다.`,
        `$A$에서 $${ol("BC")}$에 내린 수선의 발 $N$은 $${ol("BC")}$의 중점이므로 $${ol("BN")}=${L / 2}$이다.`,
        `직각삼각형 $ABN$에서 $\\cos ${deg(72)}=\\dfrac{${ol("BN")}}{${ol("AB")}}=\\dfrac{${L / 2}}{${T(y)}}=${T(ans)}$이다.`,
      ],
      { opt: { bound: 1 } },
    );
  }
  // cos 36° − cos 72° — 한 도형에서 두 직각삼각형을 만든다
  const x = posRoot(L, L * L); // BC
  const c36 = div(R(L, 2), x);
  const half = mul(x, R(1, 2));
  const c72 = div(half, R(L));
  const ans = sub(c36, c72);
  return built(
    `gold|diff|${L}`,
    "gold",
    ans,
    [
      { name: "두 값을 더함", x: add(c36, c72) },
      { name: "빼는 차례를 바꿈", x: sub(c72, c36) },
      {
        name: "cos 36°에서 AB의 절반 대신 AB 전체를 씀",
        x: sub(div(R(L), x), c72),
      },
      {
        name: "cos 72°에서 BC의 절반 대신 BC 전체를 씀",
        x: sub(c36, div(x, R(L))),
      },
    ],
    "cos 36°에서 AB의 절반 대신 AB 전체를 씀",
    `$\\angle A=${deg(36)}$, $${ol("AB")}=${ol("AC")}=${L}$인 이등변삼각형 $ABC$에서 $\\angle B$의 이등분선이 변 $AC$와 만나는 점을 $D$라 하자. 이 도형을 이용하여 $\\cos ${deg(36)}-\\cos ${deg(72)}$의 값을 구하시오.`,
    [
      angles36,
      `$${ol("BC")}=x$라 하면 $${ol("CD")}=${L}-x$이고 $\\triangle ABC\\sim\\triangle BCD$이므로 $${L}:x=x:(${L}-x)$, 곧 $x^{2}+${L}x-${L * L}=0$이고 $x>0$이므로 $x=${T(x)}$이다.`,
      `$\\triangle DAB$는 $${ol("DA")}=${ol("DB")}$인 이등변삼각형이므로 $D$에서 $${ol("AB")}$에 내린 수선의 발 $H$는 $${ol("AB")}$의 중점이고, 직각삼각형 $AHD$에서 $\\cos ${deg(36)}=\\dfrac{${ol("AH")}}{${ol("AD")}}=\\dfrac{${L / 2}}{${T(x)}}=${T(c36)}$이다.`,
      `$A$에서 $${ol("BC")}$에 내린 수선의 발 $N$은 $${ol("BC")}$의 중점이므로 $${ol("BN")}=${T(half)}$이고, 직각삼각형 $ABN$에서 $\\cos ${deg(72)}=\\dfrac{${ol("BN")}}{${ol("AB")}}=${T(c72)}$이다.`,
      `따라서 $\\cos ${deg(36)}-\\cos ${deg(72)}=${T(c36)}-${T(c72)}=${T(ans)}$이다.`,
    ],
  );
}

export const GOLD_CATALOG = fixedCatalog(GOLD_ROWS, goldItem);

// ═════════════════ M3-163 같은 선분 · 연달아 내린 수선 ═════════════════

/**
 * in: 변 BC 위의 D 로 DA = DB(AC · CD 가 주어짐) · ex45: 연장선 위의 D 로 BD = BA(22.5°)
 * · rev: 직각삼각형 ADC 의 변 CD 위에 BD = BA 인 B(AC 와 tan∠ADC 가 주어짐 — 거꾸로 묻는 꼴).
 * 특수각의 값은 다음 소단원이라 «삼각비의 뜻»에서는 길이만 쓴다(검토 2026-12-26).
 */
type EqRow =
  | { kind: "in"; ac: number; cd: number; ask: "tan" | "sin" }
  | { kind: "ex45" }
  | { kind: "rev"; ac: number; p: number; qq: number };
const EQ_ROWS: readonly EqRow[] = [
  { kind: "in", ac: 4, cd: 3, ask: "sin" },
  { kind: "rev", ac: 12, p: 2, qq: 3 },
  { kind: "in", ac: 3, cd: 4, ask: "tan" },
  { kind: "ex45" },
];
function eqIn(ac: number, cd: number, ask: "tan" | "sin"): Built {
  const ad = Math.sqrt(ac * ac + cd * cd);
  if (!Number.isInteger(ad))
    throw new Error(`AD 가 자연수가 아니다 ${ac} ${cd}`);
  const bc = cd + ad;
  const ab = sqrtQ(ac * ac + bc * bc);
  const isTan = ask === "tan";
  const ans = isTan ? R(ac, bc) : div(R(ac), ab);
  const mis: Mis[] = isTan
    ? [
        { name: "∠B를 ∠ADC와 같다고 봄", x: R(ac, cd) },
        { name: "DB를 DC와 같다고 봄", x: R(ac, 2 * cd) },
        { name: "BC 대신 AD를 밑변으로 씀", x: R(ac, ad) },
        { name: "마주 보는 변과 이웃한 변을 바꿈", x: R(bc, ac) },
      ]
    : [
        { name: "사인 대신 코사인을 구함", x: div(R(bc), ab) },
        { name: "사인 대신 탄젠트를 구함", x: R(ac, bc) },
        { name: "∠B를 ∠ADC와 같다고 봄", x: R(ac, ad) },
        {
          name: "DB를 DC와 같다고 봄",
          x: div(R(ac), sqrtQ(ac * ac + 4 * cd * cd)),
        },
      ];
  const content = `$\\angle C=${deg(90)}$인 직각삼각형 $ABC$의 변 $BC$ 위에 점 $D$가 있다. $${ol("AC")}=${ac}$, $${ol("CD")}=${cd}$, $${ol("DA")}=${ol("DB")}$일 때, $\\${ask} B$의 값을 구하시오.`;
  const figure = fig({
    pts: { C: [0, 0], A: [0, ac], B: [-bc, 0], D: [-cd, 0] },
    segs: ["AB", "BC", "CA", "AD"],
    names: "ABCD",
    sides: { D: -90, C: -45, B: 225, A: 90 },
    rights: [["A", "C", "D"]],
    dims: [{ a: "C", b: "A", label: dl(ac), bow: 0.1 }],
    size: 210,
  });
  return built(
    `eq|in|${ac}|${cd}|${ask}`,
    "eq",
    ans,
    mis,
    "∠B를 ∠ADC와 같다고 봄",
    content,
    [
      `직각삼각형 $ACD$에서 $${ol("AD")}=\\sqrt{${ac}^{2}+${cd}^{2}}=${ad}$이다.`,
      `$${ol("DB")}=${ol("DA")}=${ad}$이므로 $${ol("BC")}=${ol("BD")}+${ol("DC")}=${bc}$이다.`,
      ...(isTan
        ? [
            `따라서 $\\tan B=\\dfrac{${ol("AC")}}{${ol("BC")}}=${skipSame(`\\dfrac{${ac}}{${bc}}`, T(ans))}$이다.`,
          ]
        : [
            `직각삼각형 $ABC$에서 $${ol("AB")}=\\sqrt{${ac}^{2}+${bc}^{2}}=${T(ab)}$이다.`,
            `따라서 $\\sin B=\\dfrac{${ol("AC")}}{${ol("AB")}}=\\dfrac{${ac}}{${T(ab)}}=${T(ans)}$이다.`,
          ]),
    ],
    { fig: figure, opt: isTan ? {} : { bound: 1 } },
  );
}
function eqRev(ac: number, p: number, qq: number): Built {
  const cd = (ac * qq) / p;
  if (!Number.isInteger(cd)) throw new Error(`CD 가 자연수가 아니다 ${ac}`);
  // BC = x, BA = BD = cd − x: (cd − x)² = x² + ac²
  const x = (cd * cd - ac * ac) / (2 * cd);
  if (!Number.isInteger(x) || x <= 0)
    throw new Error(`BC 가 자연수가 아니다 ${ac}`);
  const ba = cd - x;
  const ans = R(ac, ba);
  const halfC = cd / 2;
  const figure = fig({
    pts: { C: [0, 0], A: [0, ac], D: [-cd, 0], B: [-x, 0] },
    segs: ["AC", "CD", "DA", "AB"],
    names: "ABCD",
    sides: { A: 90, C: -45, D: 225, B: -90 },
    rights: [["A", "C", "B"]],
    dims: [{ a: "C", b: "A", label: dl(ac), bow: 0.1 }],
    size: 210,
  });
  return built(
    `eq|rev|${ac}|${p}|${qq}`,
    "eq",
    ans,
    [
      { name: "사인 대신 코사인을 구함", x: R(x, ba) },
      {
        name: "∠ABC를 ∠ADC와 같다고 봄",
        x: div(R(ac), sqrtQ(ac * ac + cd * cd)),
      },
      {
        name: "BC를 CD의 절반으로 봄",
        x: div(R(ac), sqrtQ(ac * ac + halfC * halfC)),
      },
      { name: "사인 대신 탄젠트를 구함", x: R(ac, x) },
    ],
    "∠ABC를 ∠ADC와 같다고 봄",
    `$\\angle C=${deg(90)}$인 직각삼각형 $ADC$의 변 $CD$ 위에 $${ol("BD")}=${ol("BA")}$인 점 $B$가 있다. $${ol("AC")}=${ac}$, $\\tan(\\angle ADC)=${fr(p, qq)}$일 때, $\\sin(\\angle ABC)$의 값을 구하시오.`,
    [
      `직각삼각형 $ADC$에서 $\\tan(\\angle ADC)=\\dfrac{${ol("AC")}}{${ol("CD")}}=${fr(p, qq)}$이므로 $${ol("CD")}=${cd}$이다.`,
      `$${ol("BC")}=x$라 하면 $${ol("BA")}=${ol("BD")}=${cd}-x$이고, 직각삼각형 $ABC$에서 $(${cd}-x)^{2}=x^{2}+${ac}^{2}$이다.`,
      `$${cd * cd}-${2 * cd}x=${ac * ac}$이므로 $x=${x}$이고 $${ol("BA")}=${cd}-${x}=${ba}$이다.`,
      `따라서 $\\sin(\\angle ABC)=\\dfrac{${ol("AC")}}{${ol("AB")}}=${skipSame(`\\dfrac{${ac}}{${ba}}`, T(ans))}$이다.`,
    ],
    { fig: figure, opt: { bound: 1 } },
  );
}
function eqItem(row: EqRow): Built {
  if (row.kind === "in") return eqIn(row.ac, row.cd, row.ask);
  if (row.kind === "rev") return eqRev(row.ac, row.p, row.qq);
  // ex45: CA = CB = 1
  const r2 = R(1, 1, 2);
  const ac = R(1);
  const bc = R(1);
  const ab = r2;
  const cd = add(bc, ab);
  const B: XY = [-num(bc), 0];
  const D: XY = [-num(cd), 0];
  const figure = fig({
    pts: { C: [0, 0], A: [0, 1], B, D },
    segs: ["AB", "BC", "CA", "AD", "DB"],
    names: "ABCD",
    sides: { D: 225, C: -45, B: -90, A: 90 },
    rights: [["A", "C", "B"]],
    dims: [{ a: "C", b: "A", label: dl(1), bow: 0.1 }],
    size: 220,
  });
  const ans = div(ac, cd);
  return built(
    "eq|ex45",
    "eq",
    ans,
    [
      { name: "∠ADC를 ∠ABC와 같다고 봄", x: R(1) },
      { name: "BD를 BC와 같다고 봄", x: R(1, 2) },
      { name: "CD 대신 AB를 밑변으로 씀", x: div(ac, ab) },
      { name: "마주 보는 변과 이웃한 변을 바꿈", x: div(cd, ac) },
    ],
    "∠ADC를 ∠ABC와 같다고 봄",
    `$\\angle C=${deg(90)}$인 직각삼각형 $ABC$에서 $${ol("CA")}=${ol("CB")}=1$이다. 변 $CB$의 $B$ 쪽 연장선 위에 $${ol("BD")}=${ol("BA")}$인 점 $D$를 잡을 때, $\\tan(\\angle ADC)$의 값을 구하시오.`,
    [
      `$\\triangle ABC$는 직각이등변삼각형이므로 $${ol("AB")}=\\sqrt{2}$이고 $${ol("BD")}=\\sqrt{2}$이다.`,
      `$${ol("CD")}=${ol("CB")}+${ol("BD")}=1+\\sqrt{2}$이다.`,
      `직각삼각형 $ACD$에서 $\\tan(\\angle ADC)=\\dfrac{${ol("AC")}}{${ol("CD")}}=\\dfrac{1}{1+\\sqrt{2}}=${T(ans)}$이다.`,
    ],
    { fig: figure },
  );
}

type PerpRow = {
  /** tan B = p/q */
  p: number;
  qq: number;
  given: "tan" | "sin" | "tanA";
  bc?: number;
  ask: "ratio" | "CE" | "DE" | "EB";
};
const PERP_ROWS: readonly PerpRow[] = [
  { p: 1, qq: 2, given: "tan", ask: "ratio" },
  { p: 2, qq: 3, given: "tan", bc: 13, ask: "CE" },
  { p: 3, qq: 4, given: "sin", bc: 25, ask: "DE" },
  { p: 1, qq: 3, given: "tanA", bc: 20, ask: "EB" },
];
function perpItem(row: PerpRow): Built {
  const { p, qq, given, bc = 0, ask } = row;
  const t = R(p, qq); // tan B
  const t2 = mul(t, t);
  const one = add(R(1), t2);
  // BC 를 CE : EB = t² : 1 로 나눈다
  const ce = mul(R(bc), div(t2, one));
  const eb = mul(R(bc), div(R(1), one));
  const de = mul(eb, t);
  const hypB = Math.sqrt(p * p + qq * qq);
  const givenTex =
    given === "tan"
      ? `\\tan B=${fr(p, qq)}`
      : given === "sin"
        ? `\\sin B=${fr(p, hypB)}`
        : `\\tan A=${fr(qq, p)}`;
  const content =
    ask === "ratio"
      ? `$\\angle C=${deg(90)}$인 직각삼각형 $ABC$의 꼭짓점 $C$에서 빗변 $AB$에 내린 수선의 발을 $D$, 점 $D$에서 변 $BC$에 내린 수선의 발을 $E$라 하자. $${givenTex}$일 때, $${ol("CE")}:${ol("EB")}$를 가장 간단한 자연수의 비로 나타내시오.`
      : `$\\angle C=${deg(90)}$인 직각삼각형 $ABC$의 꼭짓점 $C$에서 빗변 $AB$에 내린 수선의 발을 $D$, 점 $D$에서 변 $BC$에 내린 수선의 발을 $E$라 하자. $${givenTex}$, $${ol("BC")}=${bc}$일 때, $${ol(ask)}$의 길이를 구하시오.`;
  const lines = [
    ...(given === "sin"
      ? [`$\\sin B=${fr(p, hypB)}$이므로 $\\tan B=${fr(p, qq)}$이다.`]
      : given === "tanA"
        ? [
            `$\\angle A+\\angle B=${deg(90)}$이므로 $\\tan B=\\dfrac{${ol("AC")}}{${ol("BC")}}=${fr(p, qq)}$이다.`,
          ]
        : []),
    `$\\angle EDB=${deg(90)}-\\angle B=\\angle A$이고 $\\angle DCE=${deg(90)}-\\angle CDE=\\angle EDB$이므로 $\\angle DCE=\\angle A$이다.`,
    `$\\triangle DEB$에서 $\\tan B=\\dfrac{${ol("DE")}}{${ol("EB")}}$이므로 $${ol("EB")}=\\dfrac{${ol("DE")}}{\\tan B}$이다.`,
    `$\\triangle DCE$에서 $\\tan(\\angle DCE)=\\tan A=\\dfrac{1}{\\tan B}=\\dfrac{${ol("DE")}}{${ol("CE")}}$이므로 $${ol("CE")}=${ol("DE")}\\times\\tan B$이다.`,
    `따라서 $${ol("CE")}:${ol("EB")}=\\tan^{2} B:1=${p * p}:${qq * qq}$이다.`,
  ];
  if (ask === "ratio") {
    return built(
      `perp|${p}|${qq}|ratio`,
      "perp",
      t2,
      [
        { name: "tan B를 그대로 비로 씀", x: t, tex: `${p}:${qq}` },
        {
          name: "비를 거꾸로 씀",
          x: div(R(1), t2),
          tex: `${qq * qq}:${p * p}`,
        },
        {
          name: "CE:CB를 답함",
          x: div(t2, one),
          tex: `${p * p}:${p * p + qq * qq}`,
        },
        {
          name: "tan B의 역수를 그대로 비로 씀",
          x: div(R(1), t),
          tex: `${qq}:${p}`,
        },
      ],
      "tan B를 그대로 비로 씀",
      content,
      lines,
      { ansTex: `${p * p}:${qq * qq}`, fig: perpFig(p, qq, 0) },
    );
  }
  const ansX = ask === "CE" ? ce : ask === "EB" ? eb : de;
  const tail =
    ask === "DE"
      ? `$${ol("EB")}=${bc}\\times\\dfrac{${qq * qq}}{${p * p + qq * qq}}=${T(eb)}$이므로 $${ol("DE")}=${ol("EB")}\\times\\tan B=${T(de)}$이다.`
      : `$${ol(ask)}=${bc}\\times\\dfrac{${ask === "CE" ? p * p : qq * qq}}{${p * p + qq * qq}}=${T(ansX)}$이다.`;
  // tan B 를 그대로 CE:EB 의 비로 본 값
  const tw = mul(R(bc), div(t, add(R(1), t)));
  const sec = root(one);
  const cd = mul(R(bc), div(t, sec));
  const bd = div(R(bc), sec);
  const mis: Mis[] =
    ask === "CE"
      ? [
          { name: "tan B를 그대로 비로 씀", x: tw },
          { name: "CE와 EB를 바꿈", x: eb },
          { name: "CE 대신 DE를 구함", x: de },
          { name: "CE 대신 CD를 구함", x: cd },
        ]
      : ask === "EB"
        ? [
            { name: "tan B를 그대로 비로 씀", x: sub(R(bc), tw) },
            { name: "CE와 EB를 바꿈", x: ce },
            { name: "EB 대신 DE를 구함", x: de },
            { name: "EB 대신 BD를 구함", x: bd },
          ]
        : [
            { name: "DE 대신 CD를 구함", x: cd },
            { name: "DE 대신 CE를 구함", x: ce },
            { name: "DE 대신 EB를 구함", x: eb },
            { name: "DE 대신 BD를 구함", x: bd },
          ];
  return built(
    `perp|${p}|${qq}|${ask}`,
    "perp",
    ansX,
    mis,
    ask === "DE" ? "DE 대신 CD를 구함" : "tan B를 그대로 비로 씀",
    content,
    [...lines.slice(0, -1), lines[lines.length - 1]!, tail],
    { fig: perpFig(p, qq, bc) },
  );
}
function perpFig(p: number, qq: number, bc: number): Record<string, unknown> {
  const L = qq; // BC
  const H = p; // AC
  const C: XY = [0, 0];
  const B: XY = [L, 0];
  const A: XY = [0, H];
  // D: C 에서 AB 에 내린 수선의 발
  const [ux, uy] = [B[0] - A[0], B[1] - A[1]];
  const k = ((C[0] - A[0]) * ux + (C[1] - A[1]) * uy) / (ux * ux + uy * uy);
  const D: XY = [A[0] + ux * k, A[1] + uy * k];
  const E: XY = [D[0], 0];
  return fig({
    pts: { A, B, C, D, E },
    segs: ["AB", "BC", "CA", "CD", "DE"],
    names: "ABCDE",
    sides: { A: 90, B: -45, C: 225, D: 45, E: -90 },
    rights: [
      ["A", "C", "B"],
      ["C", "D", "B"],
      ["D", "E", "B"],
    ],
    // 곡선이 E 이름 아래로 지나게 띄운다. E 가 C 에 바짝 붙으면 곡선이 한쪽으로 치우치므로
    // 발문에 있는 길이는 그림에서 뺀다(검토 2026-12-26 — lean 은 쓰지 않는다)
    ...(bc && E[0] / L >= 0.25
      ? {
          dims: [
            {
              a: "C",
              b: "B",
              label: dl(bc),
              bow: 0.06,
              clear: 34 / Math.max(0.45, 4 * (E[0] / L) * (1 - E[0] / L)),
            },
          ],
        }
      : {}),
    size: 220,
  });
}

export const RIGHT_CATALOG = fixedCatalog(
  [
    ...EQ_ROWS.map((r) => ({ k: "eq" as const, r })),
    ...PERP_ROWS.map((r) => ({ k: "perp" as const, r })),
  ],
  (x) => (x.k === "eq" ? eqItem(x.r as EqRow) : perpItem(x.r as PerpRow)),
);

// ═════════════════ M3-164 공통인 높이 ═════════════════

type HtRow = {
  ab: number;
  /** AC² */
  ac2: number;
  /** cos B = c1/c2 (sinGiven 이면 sin B) */
  c1: number;
  c2: number;
  sinGiven?: boolean;
};
const HT_ROWS: readonly HtRow[] = [
  { ab: 10, ac2: 81, c1: 3, c2: 5 },
  { ab: 13, ac2: 225, c1: 5, c2: 13 },
  { ab: 6, ac2: 25, c1: 2, c2: 3 },
  { ab: 6, ac2: 49, c1: 1, c2: 3 },
  { ab: 10, ac2: 40, c1: 3, c2: 5, sinGiven: true },
];
function htItem(row: HtRow): Built {
  const { ab, ac2, c1, c2, sinGiven } = row;
  const other = root(R(c2 * c2 - c1 * c1, c2 * c2)); // 주지 않은 쪽의 비
  const [sinB, cosB] = sinGiven ? [R(c1, c2), other] : [other, R(c1, c2)];
  const AB = R(ab);
  const AC = sqrtQ(ac2);
  const ah = mul(AB, sinB);
  const bh = mul(AB, cosB);
  const hc = leg(AC, ah);
  if (!(num(hc) > 0) || num(ah) >= num(AC))
    throw new Error(`삼각형이 서지 않는다 ${ab}`);
  const bcN = num(bh) + num(hc);
  if (bcN * bcN >= ab * ab + ac2) throw new Error(`예각삼각형이 아니다 ${ab}`);
  const askCos = !!sinGiven;
  const ans = askCos ? div(hc, AC) : div(ah, AC);
  const givenTex = sinGiven ? `\\sin B=${fr(c1, c2)}` : `\\cos B=${fr(c1, c2)}`;
  const content = `예각삼각형 $ABC$에서 $${ol("AB")}=${ab}$, $${ol("AC")}=${T(AC)}$, $${givenTex}$일 때, $\\${askCos ? "cos" : "sin"} C$의 값을 구하시오.`;
  const mis: Mis[] = askCos
    ? [
        { name: "코사인 대신 사인을 구함", x: div(ah, AC) },
        { name: "cos B를 그대로 답함", x: cosB },
        { name: "AC 대신 AB로 나눔", x: div(hc, AB) },
        { name: "HC 대신 BH를 씀", x: div(bh, AC) },
      ]
    : [
        { name: "높이를 AB와 cos B로 구함", x: div(bh, AC) },
        { name: "높이를 AC 대신 AB로 나눔", x: sinB },
        { name: "사인 대신 코사인을 구함", x: div(hc, AC) },
        { name: "높이와 AC의 비를 거꾸로 씀", x: div(AC, ah) },
      ];
  const solution = [
    `꼭짓점 $A$에서 변 $BC$에 내린 수선의 발을 $H$라 하자. 예각삼각형이므로 $H$는 변 $BC$ 위에 있다.`,
    sinGiven
      ? `$\\triangle ABH$에서 $${ol("AH")}=${ab}\\times\\sin B=${T(ah)}$이다.`
      : `$\\triangle ABH$에서 $${ol("BH")}=${ab}\\times\\cos B=${T(bh)}$이므로 $${ol("AH")}=\\sqrt{${ab}^{2}-${pw(T(bh))}}=${T(ah)}$이다.`,
    ...(askCos
      ? [
          `$\\triangle AHC$에서 $${ol("HC")}=\\sqrt{${pw(T(AC))}-${pw(T(ah))}}=${T(hc)}$이다.`,
          `따라서 $\\cos C=\\dfrac{${ol("HC")}}{${ol("AC")}}=${T(ans)}$이다.`,
        ]
      : [
          `$\\triangle AHC$에서 $\\sin C=\\dfrac{${ol("AH")}}{${ol("AC")}}=${skipSame(`\\dfrac{${T(ah)}}{${T(AC)}}`, T(ans))}$이다.`,
        ]),
  ];
  return built(
    `ht|${ab}|${ac2}|${c1}|${c2}|${sinGiven ? "s" : "c"}`,
    "ht",
    ans,
    mis,
    askCos ? "코사인 대신 사인을 구함" : "높이를 AC 대신 AB로 나눔",
    content,
    solution,
    { opt: { bound: 1 } },
  );
}

export const HEIGHT_CATALOG = fixedCatalog(HT_ROWS, htItem);

// ═════════════════ M3-165 사분원 ═════════════════

const SIN_OF: Record<number, Rad> = {
  30: R(1, 2),
  45: R(1, 2, 2),
  60: R(1, 2, 3),
};
const sinD = (d: 30 | 45 | 60) => SIN_OF[d]!;
const cosD = (d: 30 | 45 | 60) =>
  SIN_OF[90 - d === 30 ? 30 : 90 - d === 45 ? 45 : 60]!;
const tanD = (d: 30 | 45 | 60) => div(sinD(d), cosD(d));

const QUAD_HEAD = `반지름의 길이가 $1$인 사분원 $OAB$의 호 $AB$ 위의 점 $P$에서 반지름 $OA$에 내린 수선의 발을 $H$라 하고, 반직선 $OP$가 점 $A$에서 $${ol("OA")}$에 수직인 직선과 만나는 점을 $T$라 하자.`;
function quarterFig(d: number, withPA: boolean, label: boolean) {
  const r = (d * Math.PI) / 180;
  const P: XY = [Math.cos(r), Math.sin(r)];
  const tanv = Math.tan(r);
  return fig({
    pts: { O: [0, 0], A: [1, 0], B: [0, 1], P, H: [P[0], 0], T: [1, tanv] },
    segs: ["OA", "OB", "OT", "PH", "AT", ...(withPA ? ["PA"] : [])],
    names: "OABPHT",
    sides: { O: 225, A: -45, B: 135, H: -90, T: 30, P: d + 45 },
    rights: [
      ["P", "H", "A"],
      ["O", "A", "T"],
    ],
    ...(label ? { angles: [{ v: "O", a: "A", b: "P", label: deg(d) }] } : {}),
    arc: { r: 1, from: "A", to: "B" },
    size: 190,
    minW: 230,
  });
}
type TrapRow = { d: 30 | 45 | 60; ask: "trap" | "pat" };
// 60° 사다리꼴은 OH = HA 라 «1에서 빼지 않음»이 걸러지지 않아 30° 의 삼각형 PAT 로 바꿨다(검토 2026-12-26)
const TRAP_ROWS: readonly TrapRow[] = [
  { d: 30, ask: "pat" },
  { d: 45, ask: "trap" },
  { d: 30, ask: "trap" },
  { d: 45, ask: "pat" },
];
function trapItem({ d, ask }: TrapRow): Built {
  const s = sinD(d);
  const c = cosD(d);
  const t = tanD(d);
  const ha = sub(R(1), c);
  const content = `${QUAD_HEAD} $\\angle AOP=${deg(d)}$일 때, ${ask === "trap" ? "사각형 $PHAT$" : "삼각형 $PAT$"}의 넓이를 구하시오.`;
  if (ask === "trap") {
    const ans = mul(add(s, t), ha, R(1, 2));
    return built(
      `quarter|trap|${d}`,
      "quarter",
      ans,
      [
        { name: "AT를 PH와 같다고 봄", x: mul(s, ha) },
        { name: "2로 나누지 않음", x: mul(add(s, t), ha) },
        { name: "HA를 cos로 봄", x: mul(add(s, t), c, R(1, 2)) },
        {
          name: "AT를 탄젠트의 역수로 봄",
          x: mul(add(s, div(R(1), t)), ha, R(1, 2)),
        },
        { name: "PH를 코사인으로 봄", x: mul(add(c, t), ha, R(1, 2)) },
        { name: "HA를 1로 봄", x: mul(add(s, t), R(1, 2)) },
      ],
      "AT를 PH와 같다고 봄",
      content,
      [
        `$${ol("OP")}=1$이므로 직각삼각형 $OHP$에서 $${ol("PH")}=\\sin ${deg(d)}=${T(s)}$, $${ol("OH")}=\\cos ${deg(d)}=${T(c)}$이다.`,
        `$${ol("OA")}=1$이므로 직각삼각형 $OAT$에서 $${ol("AT")}=\\tan ${deg(d)}=${T(t)}$이다.`,
        `$${ol("HA")}=1-${T(c)}=${T(ha)}$이고 $${ol("PH")}\\parallel ${ol("AT")}$이므로 사각형 $PHAT$는 사다리꼴이다.`,
        `따라서 넓이는 $\\dfrac{1}{2}\\times\\left(${T(s)}+${T(t)}\\right)\\times${T(ha)}=${T(ans)}$이다.`,
      ],
      { fig: quarterFig(d, false, true) },
    );
  }
  const ans = mul(t, ha, R(1, 2));
  return built(
    `quarter|pat|${d}`,
    "quarter",
    ans,
    [
      { name: "높이를 HA 대신 OH로 봄", x: mul(t, c, R(1, 2)) },
      { name: "밑변을 AT 대신 PH로 봄", x: mul(s, ha, R(1, 2)) },
      { name: "2로 나누지 않음", x: mul(t, ha) },
      // 45° 에서는 탄젠트와 그 역수가 같아 실수가 아니다
      ...(d === 45
        ? []
        : [
            {
              name: "AT를 탄젠트의 역수로 봄",
              x: mul(div(R(1), t), ha, R(1, 2)),
            },
          ]),
      { name: "밑변을 AT 대신 OT로 봄", x: mul(div(R(1), c), ha, R(1, 2)) },
    ],
    "높이를 HA 대신 OH로 봄",
    content,
    [
      `직각삼각형 $OAT$에서 $${ol("AT")}=\\tan ${deg(d)}=${T(t)}$이다.`,
      `직각삼각형 $OHP$에서 $${ol("OH")}=\\cos ${deg(d)}=${T(c)}$이므로 $${ol("HA")}=1-${T(c)}=${T(ha)}$이다.`,
      `삼각형 $PAT$의 밑변을 $${ol("AT")}$로 보면 높이는 $P$에서 직선 $AT$까지의 거리 $${ol("HA")}$이다.`,
      `따라서 넓이는 $\\dfrac{1}{2}\\times ${T(t)}\\times${T(ha)}=${T(ans)}$이다.`,
    ],
    { fig: quarterFig(d, true, true) },
  );
}

/** 삼각비의 표 — 계산해서 넷째 자리까지 */
const tab = (f: Fn, d: number) => {
  const r = (d * Math.PI) / 180;
  const v = f === "sin" ? Math.sin(r) : f === "cos" ? Math.cos(r) : Math.tan(r);
  return v.toFixed(4);
};
const dec = (s: string) => R(Math.round(Number(s) * 10000), 10000);
type TabRow = {
  /** 주어진 길이와 그 값의 비 */
  given: "OH" | "PH" | "HA";
  d: number;
  /** 표의 다섯 각 */
  angles: readonly number[];
  ask: "AT" | "HA";
};
const TAB_ROWS: readonly TabRow[] = [
  { given: "OH", d: 36, angles: [34, 35, 36, 53, 54], ask: "AT" },
  { given: "PH", d: 38, angles: [37, 38, 39, 51, 52], ask: "AT" },
  { given: "HA", d: 55, angles: [34, 35, 36, 54, 55], ask: "AT" },
  { given: "OH", d: 56, angles: [33, 34, 35, 55, 56], ask: "AT" },
];
function tabItem(row: TabRow): Built {
  const { given, d, angles, ask } = row;
  const sinv = tab("sin", d);
  const cosv = tab("cos", d);
  const tanv = tab("tan", d);
  const haV = (1 - Number(cosv)).toFixed(4);
  const givenV = given === "OH" ? cosv : given === "PH" ? sinv : haV;
  // 표의 다른 열에서 같은 값을 찾은 각 — 여각
  const trap = 90 - d;
  if (!angles.includes(trap) || !angles.includes(d))
    throw new Error(`표에 ${d}° 와 ${trap}° 가 있어야 한다`);
  const ans = dec(tanv);
  const otV = (1 / Number(cosv)).toFixed(4);
  const content = `${QUAD_HEAD} $${ol(given)}=${givenV}$일 때, 아래 삼각비의 표를 이용하여 $${ol(ask)}$의 길이를 구하시오.`;
  const findLine =
    given === "HA"
      ? `$${ol("OH")}=1-${givenV}=${cosv}$이고 $\\cos x=\\dfrac{${ol("OH")}}{${ol("OP")}}=${cosv}$이므로 표의 코사인 열에서 $x=${deg(d)}$이다.`
      : given === "OH"
        ? `$\\cos x=\\dfrac{${ol("OH")}}{${ol("OP")}}=${cosv}$이므로 표의 코사인 열에서 $x=${deg(d)}$이다.`
        : `$\\sin x=\\dfrac{${ol("PH")}}{${ol("OP")}}=${sinv}$이므로 표의 사인 열에서 $x=${deg(d)}$이다.`;
  const solution = [
    `$\\angle AOP=x$라 하면 $${ol("OP")}=1$이다.`,
    findLine,
    `직각삼각형 $OAT$에서 $${ol("OA")}=1$이므로 $${ol("AT")}=\\tan ${deg(d)}=${tanv}$이다.`,
  ];
  return built(
    `table|${given}|${d}`,
    "table",
    ans,
    [
      {
        name: "다른 열에서 같은 값을 찾음",
        x: dec(tab("tan", trap)),
        tex: tab("tan", trap),
      },
      { name: "AT 대신 OT를 구함", x: dec(otV), tex: otV },
      ...(given === "PH"
        ? []
        : [{ name: "AT 대신 PH를 구함", x: dec(sinv), tex: sinv }]),
      ...(given === "OH"
        ? []
        : [{ name: "AT 대신 OH를 구함", x: dec(cosv), tex: cosv }]),
      ...(given === "HA"
        ? []
        : [{ name: "AT 대신 HA를 구함", x: dec(haV), tex: haV }]),
    ],
    "다른 열에서 같은 값을 찾음",
    content,
    solution,
    {
      ansTex: tanv,
      fig: {
        version: "elem-1",
        kind: "table",
        headers: ["각", "sin", "cos", "tan"],
        rows: angles.map((a) => [
          `${a}°`,
          tab("sin", a),
          tab("cos", a),
          tab("tan", a),
        ]),
        align: ["center", "center", "center", "center"],
        headerFill: false,
      },
    },
  );
}

export const QUARTER_CATALOG = fixedCatalog(
  [
    ...TRAP_ROWS.map((r) => ({ k: "trap" as const, r })),
    ...TAB_ROWS.map((r) => ({ k: "tab" as const, r })),
  ],
  (x) => (x.k === "trap" ? trapItem(x.r as TrapRow) : tabItem(x.r as TabRow)),
);

// ═════════════════ M3-166 특수각이 아닌 각 ═════════════════

// cos 75° 는 √(a+b√c) 를 풀어야 답이 나와 뺐다(이중근호 — 검토 2026-12-26)
type IsoRow = {
  A: 30 | 45 | 150 | 135;
  ask: "tanB" | "tanBCH";
  L: number;
};
const ISO_ROWS: readonly IsoRow[] = [
  { A: 30, ask: "tanB", L: 2 },
  { A: 45, ask: "tanBCH", L: 2 },
  { A: 150, ask: "tanB", L: 2 },
  { A: 135, ask: "tanBCH", L: 2 },
];
function isoItem(row: IsoRow): Built {
  const { A, ask, L } = row;
  const obtuse = A > 90;
  const e = (obtuse ? 180 - A : A) as 30 | 45; // 직각삼각형 ACH 의 예각
  const ch = mul(R(L), sinD(e));
  const ah = mul(R(L), cosD(e));
  const bh = obtuse ? add(R(L), ah) : sub(R(L), ah);
  const base = (180 - A) / 2;
  let ans: Rad;
  let mis: Mis[];
  let askTex: string;
  let core: string;
  let last: string[];
  if (ask === "tanB") {
    ans = div(ch, bh);
    askTex = "\\tan B";
    core = "마주 보는 변과 이웃한 변을 바꿈";
    mis = [
      { name: "마주 보는 변과 이웃한 변을 바꿈", x: div(bh, ch) },
      { name: "BH 대신 AH를 씀", x: div(ch, ah) },
      { name: "BH 대신 AB를 씀", x: div(ch, R(L)) },
      // 15° = 30°÷2 일 때만 · 75° = 45°+30° 일 때만 일어나는 실수
      ...(obtuse
        ? [
            {
              name: "각을 반으로 나누면 탄젠트도 반이 된다고 봄",
              x: mul(tanD(e), R(1, 2)),
            },
          ]
        : [{ name: "두 특수각의 탄젠트를 더함", x: add(R(1), tanD(30)) }]),
    ];
    last = [
      `따라서 $\\tan B=\\dfrac{${ol("CH")}}{${ol("BH")}}=\\dfrac{${T(ch)}}{${T(bh)}}=${T(ans)}$이다.`,
    ];
  } else {
    ans = div(bh, ch);
    askTex = "\\tan(\\angle BCH)";
    core = "마주 보는 변과 이웃한 변을 바꿈";
    mis = [
      { name: "마주 보는 변과 이웃한 변을 바꿈", x: div(ch, bh) },
      { name: "BH 대신 AH를 씀", x: div(ah, ch) },
      { name: "BH 대신 AB를 씀", x: div(R(L), ch) },
      // ∠BCH = ∠A ÷ 2 (예각일 때)
      ...(obtuse
        ? []
        : [
            {
              name: "각을 반으로 나누면 탄젠트도 반이 된다고 봄",
              x: mul(tanD(e), R(1, 2)),
            },
          ]),
      { name: "CH 대신 AC로 나눔", x: div(bh, R(L)) },
    ];
    last = [
      `따라서 $\\tan(\\angle BCH)=\\dfrac{${ol("BH")}}{${ol("CH")}}=\\dfrac{${T(bh)}}{${T(ch)}}=${T(ans)}$이다.`,
    ];
  }
  const content = `$${ol("AB")}=${ol("AC")}=${L}$, $\\angle A=${deg(A)}$인 이등변삼각형 $ABC$의 꼭짓점 $C$에서 ${obtuse ? "직선" : "변"} $AB$에 내린 수선의 발을 $H$라 할 때, $${askTex}$의 값을 구하시오.`;
  const solution = [
    `$\\angle B=\\angle ACB=\\dfrac{${deg(180)}-${deg(A)}}{2}=${deg(base)}$이다.`,
    obtuse
      ? `$\\angle A$가 둔각이므로 $H$는 변 $BA$의 $A$ 쪽 연장선 위에 있고 $\\angle CAH=${deg(180)}-${deg(A)}=${deg(e)}$이다.`
      : `$\\angle A$가 예각이므로 $H$는 변 $AB$ 위에 있다.`,
    `직각삼각형 $ACH$에서 $${ol("CH")}=${L}\\sin ${deg(e)}=${T(ch)}$, $${ol("AH")}=${L}\\cos ${deg(e)}=${T(ah)}$이다.`,
    `$${ol("BH")}=${skipSame(obtuse ? `${L}+${T(ah)}` : `${L}-${T(ah)}`, T(bh))}$이다.`,
    ...last,
  ];
  return built(
    `iso|${A}|${ask}|${L}`,
    "iso",
    ans,
    mis,
    core,
    content,
    solution,
  );
}

export const ISO_CATALOG = fixedCatalog(ISO_ROWS, isoItem);

// ═════════════════ M3-167 직선의 기울기 · 분수 꼴 식 ═════════════════

type Trio = { s: Rad; c: Rad; t: Rad };
const trio = (d: 30 | 45 | 60): Trio => ({
  s: sinD(d),
  c: cosD(d),
  t: tanD(d),
});
type LineRow = {
  eq: string;
  /** 기울기를 구하는 줄 */
  why: string;
  d: 30 | 60;
  expr: string;
  f: (v: Trio) => Rad;
  /** 계수를 잘못 읽은 각(있으면) */
  slip?: { name: string; d: 30 | 45 | 60 };
};
const LINE_ROWS: readonly LineRow[] = [
  {
    eq: "\\sqrt{3}x-3y+6=0",
    why: "$y=\\dfrac{\\sqrt{3}}{3}x+2$이므로 기울기는 $\\dfrac{\\sqrt{3}}{3}$이다.",
    d: 30,
    expr: "\\sin a+\\tan a",
    f: (v) => add(v.s, v.t),
  },
  {
    eq: "y=(2\\sin 60^\\circ)x-4",
    why: "$2\\sin 60^\\circ=2\\times\\dfrac{\\sqrt{3}}{2}=\\sqrt{3}$이므로 기울기는 $\\sqrt{3}$이다.",
    d: 60,
    expr: "\\cos a+\\tan a",
    f: (v) => add(v.c, v.t),
    slip: { name: "sin 60°를 1/2로 보아 기울기를 1로 봄", d: 45 },
  },
  {
    eq: "x-(\\tan 60^\\circ)y+1=0",
    why: "$\\sqrt{3}y=x+1$, 곧 $y=\\dfrac{\\sqrt{3}}{3}x+\\dfrac{\\sqrt{3}}{3}$이므로 기울기는 $\\dfrac{\\sqrt{3}}{3}$이다.",
    d: 30,
    expr: "\\dfrac{\\cos a}{\\tan a}",
    f: (v) => div(v.c, v.t),
    slip: { name: "x의 계수를 기울기로 보아 기울기를 1로 봄", d: 45 },
  },
  {
    eq: "3x-\\sqrt{3}y-2=0",
    why: "$y=\\sqrt{3}x-\\dfrac{2\\sqrt{3}}{3}$이므로 기울기는 $\\sqrt{3}$이다.",
    d: 60,
    expr: "\\tan a-\\sin a",
    f: (v) => sub(v.t, v.s),
  },
];
function lineItem(row: LineRow): Built {
  const v = trio(row.d);
  const ans = row.f(v);
  const comp = trio((90 - row.d) as 30 | 60);
  const mis: Mis[] = [
    { name: "기울기를 거꾸로 읽어 여각을 씀", x: row.f(comp) },
    { name: "사인과 코사인의 값을 바꿈", x: row.f({ s: v.c, c: v.s, t: v.t }) },
    {
      name: "탄젠트를 역수로 씀",
      x: row.f({ s: v.s, c: v.c, t: div(R(1), v.t) }),
    },
    {
      name: "탄젠트의 값을 사인의 값으로 씀",
      x: row.f({ s: v.s, c: v.c, t: v.s }),
    },
    ...(row.slip ? [{ name: row.slip.name, x: row.f(trio(row.slip.d)) }] : []),
    ...(row.expr.includes("-")
      ? [{ name: "빼기를 더하기로 씀", x: add(v.t, v.s) }]
      : []),
  ];
  const content = `직선 $${row.eq}$${row.eq.endsWith("=0") ? "이" : "가"} $x$축의 양의 방향과 이루는 예각의 크기를 $a$라 할 때, $${row.expr}$의 값을 구하시오.`;
  const tv = T(v.t);
  const fill = row.expr
    .replace(/\\sin a/g, `\\sin ${deg(row.d)}`)
    .replace(/\\cos a/g, `\\cos ${deg(row.d)}`)
    .replace(/\\tan a/g, `\\tan ${deg(row.d)}`);
  return built(
    `line|${row.eq}`,
    "line",
    ans,
    mis,
    "기울기를 거꾸로 읽어 여각을 씀",
    content,
    [
      row.why,
      `기울기는 $\\tan a$와 같으므로 $\\tan a=${tv}$이고 $a=${deg(row.d)}$이다.`,
      `따라서 $${fill}=${T(ans)}$이다.`,
    ],
  );
}

type FracRow = {
  expr: string;
  /** 값을 대입한 식(분자, 분모) */
  n: (v: Record<string, Rad>) => Rad;
  d: (v: Record<string, Rad>) => Rad;
  sub: string;
  /** 표의 값을 잘못 쓴 실수 */
  slips: readonly { name: string; set: Record<string, Rad> }[];
};
const TRIG: Record<string, Rad> = {
  s30: R(1, 2),
  s45: R(1, 2, 2),
  s60: R(1, 2, 3),
  c30: R(1, 2, 3),
  c45: R(1, 2, 2),
  c60: R(1, 2),
  t30: R(1, 3, 3),
  t45: R(1),
  t60: R(1, 1, 3),
};
const FRAC_ROWS: readonly FracRow[] = [
  {
    expr: "\\dfrac{\\sin 60^\\circ+\\cos 30^\\circ}{\\tan 60^\\circ-\\tan 45^\\circ}",
    n: (v) => add(v.s60!, v.c30!),
    d: (v) => sub(v.t60!, v.t45!),
    sub: "\\dfrac{\\frac{\\sqrt{3}}{2}+\\frac{\\sqrt{3}}{2}}{\\sqrt{3}-1}=\\dfrac{\\sqrt{3}}{\\sqrt{3}-1}",
    slips: [
      { name: "cos 30°를 1/2로 봄", set: { c30: R(1, 2) } },
      { name: "tan 60°를 √3/3으로 봄", set: { t60: R(1, 3, 3) } },
    ],
  },
  {
    expr: "\\dfrac{1-\\tan 30^\\circ}{1+\\tan 30^\\circ}",
    n: (v) => sub(R(1), v.t30!),
    d: (v) => add(R(1), v.t30!),
    sub: "\\dfrac{1-\\frac{\\sqrt{3}}{3}}{1+\\frac{\\sqrt{3}}{3}}=\\dfrac{3-\\sqrt{3}}{3+\\sqrt{3}}",
    slips: [
      { name: "tan 30°를 √3으로 봄", set: { t30: R(1, 1, 3) } },
      { name: "tan 30°를 1/2로 봄", set: { t30: R(1, 2) } },
    ],
  },
  {
    expr: "\\dfrac{\\sin 45^\\circ+\\cos 45^\\circ}{\\tan 60^\\circ+1}",
    n: (v) => add(v.s45!, v.c45!),
    d: (v) => add(v.t60!, R(1)),
    sub: "\\dfrac{\\frac{\\sqrt{2}}{2}+\\frac{\\sqrt{2}}{2}}{\\sqrt{3}+1}=\\dfrac{\\sqrt{2}}{\\sqrt{3}+1}",
    slips: [
      { name: "tan 60°를 √3/3으로 봄", set: { t60: R(1, 3, 3) } },
      {
        name: "sin 45°와 cos 45°를 1/2로 봄",
        set: { s45: R(1, 2), c45: R(1, 2) },
      },
      {
        name: "sin 45°와 cos 45°를 √2로 봄",
        set: { s45: R(1, 1, 2), c45: R(1, 1, 2) },
      },
    ],
  },
  {
    expr: "\\dfrac{\\cos 60^\\circ}{1-\\sin 60^\\circ}",
    n: (v) => v.c60!,
    d: (v) => sub(R(1), v.s60!),
    sub: "\\dfrac{\\frac{1}{2}}{1-\\frac{\\sqrt{3}}{2}}=\\dfrac{1}{2-\\sqrt{3}}",
    slips: [
      { name: "sin 60°를 1/2로 봄", set: { s60: R(1, 2) } },
      { name: "cos 60°를 √3/2로 봄", set: { c60: R(1, 2, 3) } },
    ],
  },
  {
    expr: "\\dfrac{\\tan 30^\\circ+\\tan 60^\\circ}{\\tan 60^\\circ-\\tan 30^\\circ}",
    n: (v) => add(v.t30!, v.t60!),
    d: (v) => sub(v.t60!, v.t30!),
    sub: "\\dfrac{\\frac{\\sqrt{3}}{3}+\\sqrt{3}}{\\sqrt{3}-\\frac{\\sqrt{3}}{3}}=\\dfrac{\\frac{4\\sqrt{3}}{3}}{\\frac{2\\sqrt{3}}{3}}",
    slips: [
      { name: "tan 30°를 √3/2로 봄", set: { t30: R(1, 2, 3) } },
      {
        name: "tan 30°와 tan 60°를 바꿈",
        set: { t30: R(1, 1, 3), t60: R(1, 3, 3) },
      },
      { name: "tan 30°를 1/3로 봄", set: { t30: R(1, 3) } },
    ],
  },
];
/**
 * 분모 L + S(|L| > |S|, L > 0)를 켤레 L − S 로 유리화하면서 분모를 L² − S² 가 아니라 L² + S² 로 셈한 실수.
 */
function wrongConj(nn: Rad, dd: Rad): Rad | null {
  const t = [...dd].map(([n, k]) => rad(k, n));
  if (t.length !== 2) return null;
  const [L, S] =
    Math.abs(num(t[0]!)) >= Math.abs(num(t[1]!))
      ? [t[0]!, t[1]!]
      : [t[1]!, t[0]!];
  if (num(L) <= 0) return null;
  const conj = sub(L, S);
  return div(mul(nn, conj), add(mul(L, L), mul(S, S)));
}
function fracItem(row: FracRow): Built {
  const nn = row.n(TRIG);
  const dd = row.d(TRIG);
  const ans = div(nn, dd);
  const mis: Mis[] = [
    ...row.slips.map((s) => {
      const v = { ...TRIG, ...s.set };
      const den = row.d(v);
      return { name: s.name, x: den.size ? div(row.n(v), den) : R(-1) };
    }),
    { name: "분자와 분모를 바꿈", x: div(dd, nn) },
  ];
  const wc = wrongConj(nn, dd);
  if (wc)
    mis.push({ name: "유리화할 때 분모를 두 수의 제곱의 합으로 셈", x: wc });
  return built(
    `frac|${row.expr}`,
    "frac",
    ans,
    mis,
    row.slips[0]!.name,
    `$${row.expr}$의 값을 구하시오.`,
    [
      `특수각의 삼각비의 값을 넣으면 $${row.expr}=${row.sub}$이다.`,
      [...dd].length === 2
        ? (() => {
            const c = T(multiplier(dd));
            return `분자와 분모에 $${c}$${eul(c)} 곱해 분모를 유리화하면 $${T(ans)}$이다.`;
          })()
        : `따라서 값은 $${T(ans)}$이다.`,
    ],
  );
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/**
 * 항이 둘인 분모를 유리화할 때 분자와 분모에 곱하는 수(«켤레»라는 말은 쓰지 않는다).
 * 분모를 정수 계수로 맞춘 꼴(해설의 첫 줄이 보여 주는 꼴) a ± b 에서 한 항의 부호를 바꾼 것 가운데
 * 값이 양수인 것, 둘 다면 두 항이 모두 양수인 것.
 */
function multiplier(d: Rad): Rad {
  const k = [...d].reduce((m, [, c]) => (m * c.d) / gcd(m, c.d), 1);
  const s = [...mul(d, R(k))].map(([n, c]) => rad(c, n));
  if (s.length !== 2) throw new Error("항이 둘인 분모만");
  const [u, w] = s as [Rad, Rad];
  const cands = [add(u, neg(w)), add(neg(u), w)].filter((x) => num(x) > 0);
  const allPos = (x: Rad) => [...x].every(([, c]) => qValue(c) > 0);
  const pick = cands.find(allPos) ?? cands[0];
  if (!pick) throw new Error("곱할 수를 못 찾았다");
  return pick;
}
/** 수식 끝 글자의 받침으로 «을/를» */
const eul = (t: string) =>
  "013678".includes(t.replace(/[}\s]+$/, "").slice(-1)) ? "을" : "를";

export const VALUE_CATALOG = fixedCatalog(
  [
    ...LINE_ROWS.map((r) => ({ k: "line" as const, r })),
    ...FRAC_ROWS.map((r) => ({ k: "frac" as const, r })),
  ],
  (x) => (x.k === "line" ? lineItem(x.r as LineRow) : fracItem(x.r as FracRow)),
);

// ═════════════════ M3-168 제곱근을 풀어 코사인 · 사인 ═════════════════

type RootRow = {
  range: string;
  expr: string;
  value: Rad;
  /** 바르게 푼 식 · 그 식 = value 에서 얻는 비의 이름과 값 */
  open: string;
  solveFor: Fn;
  sol: Rad;
  /** 부호를 안 바꿨을 때 얻는 같은 비의 값(없으면 null) */
  slip: Rad | null;
  ask: Fn;
  why: string;
};
const ROOT_ROWS: readonly RootRow[] = [
  {
    range: "0^\\circ<x<90^\\circ",
    expr: "\\sqrt{(\\cos x-1)^{2}}+\\sqrt{(3\\cos x)^{2}}",
    value: R(13, 5),
    open: "(1-\\cos x)+3\\cos x=1+2\\cos x",
    solveFor: "cos",
    sol: R(4, 5),
    slip: R(9, 10),
    ask: "sin",
    why: "$0<\\cos x<1$이므로 $\\cos x-1<0$, $3\\cos x>0$이다.",
  },
  {
    range: "0^\\circ<x<90^\\circ",
    expr: "\\sqrt{(\\sin x-1)^{2}}+\\sqrt{(2\\sin x+1)^{2}}",
    value: R(31, 13),
    open: "(1-\\sin x)+(2\\sin x+1)=2+\\sin x",
    solveFor: "sin",
    sol: R(5, 13),
    slip: R(31, 39),
    ask: "cos",
    why: "$0<\\sin x<1$이므로 $\\sin x-1<0$, $2\\sin x+1>0$이다.",
  },
  {
    range: "45^\\circ<x<90^\\circ",
    expr: "\\sqrt{(1-\\tan x)^{2}}+\\sqrt{(2\\tan x)^{2}}",
    value: R(5),
    open: "(\\tan x-1)+2\\tan x=3\\tan x-1",
    solveFor: "tan",
    sol: R(2),
    slip: R(4),
    ask: "cos",
    why: "$\\tan x>\\tan 45^\\circ=1$이므로 $1-\\tan x<0$, $2\\tan x>0$이다.",
  },
  {
    range: "0^\\circ<x<90^\\circ",
    // 부호를 안 바꾸면 5cos x − 1 = 18/5 로 cos x = 23/25 — 스스로 드러나지 않는 실수(검토 2026-12-26)
    expr: "\\sqrt{(2\\cos x-2)^{2}}+\\sqrt{(3\\cos x+1)^{2}}",
    value: R(18, 5),
    open: "(2-2\\cos x)+(3\\cos x+1)=3+\\cos x",
    solveFor: "cos",
    sol: R(3, 5),
    slip: R(23, 25),
    ask: "tan",
    why: "$0<\\cos x<1$이므로 $2\\cos x-2<0$, $3\\cos x+1>0$이다.",
  },
  {
    range: "0^\\circ<x<45^\\circ",
    expr: "\\sqrt{(\\sin x-\\cos x)^{2}}+\\sqrt{(\\sin x+\\cos x)^{2}}",
    value: R(8, 5),
    open: "(\\cos x-\\sin x)+(\\sin x+\\cos x)=2\\cos x",
    solveFor: "cos",
    sol: R(4, 5),
    slip: R(4, 5),
    ask: "tan",
    why: "$0^\\circ<x<45^\\circ$에서 $\\sin x<\\cos x$이므로 $\\sin x-\\cos x<0$, $\\sin x+\\cos x>0$이다.",
  },
];
/** 한 비의 값 → 직각삼각형의 세 변(마주 보는 변 · 이웃한 변 · 빗변) */
function sides(f: Fn, v: Rad): [Rad, Rad, Rad] {
  if (f === "tan") return [v, R(1), root(add(mul(v, v), R(1)))];
  const other = leg(R(1), v);
  return f === "sin" ? [v, other, R(1)] : [other, v, R(1)];
}
function rootItem(row: RootRow): Built {
  const [o, a, h] = sides(row.solveFor, row.sol);
  const ans = ratio(row.ask, o, a, h);
  const mis: Mis[] = [];
  if (row.slip) {
    // 부호를 안 바꾼 풀이 — row 5 는 사인으로 풀린다(sin x = 4/5)
    const sw = row.range.startsWith("0^\\circ<x<45") ? "sin" : row.solveFor;
    const [o2, a2, h2] = sides(sw, row.slip);
    mis.push({
      name: "제곱근을 풀 때 부호를 바꾸지 않음",
      x: ratio(row.ask, o2, a2, h2),
    });
  }
  for (const g of ["sin", "cos", "tan"] as const)
    if (g !== row.ask)
      mis.push({
        name: `${FN_WORD[row.ask]} 대신 ${FN_EUL[g]} 답함`,
        x: ratio(g, o, a, h),
      });
  mis.push({
    name: "마주 보는 변과 이웃한 변을 바꿈",
    x: ratio(row.ask, a, o, h),
  });
  if (row.solveFor === "tan" && row.ask === "cos")
    mis.push({ name: "코사인을 탄젠트의 역수로 봄", x: div(R(1), row.sol) });
  if (row.solveFor !== "tan")
    mis.push({
      name: "나머지 비를 1에서 빼서 구함",
      x: (() => {
        const rest = sub(R(1), row.sol);
        return row.solveFor === "cos"
          ? ratio(row.ask, rest, row.sol, R(1))
          : ratio(row.ask, row.sol, rest, R(1));
      })(),
    });
  const solveLine =
    row.solveFor === "tan"
      ? `$${row.open.split("=").pop()}=${T(row.value)}$이므로 $\\tan x=${T(row.sol)}$이다.`
      : `$${row.open.split("=").pop()}=${T(row.value)}$이므로 $\\${row.solveFor} x=${T(row.sol)}$이다.`;
  const solution = [
    row.why,
    `따라서 $${row.expr}=${row.open}$이다.`,
    solveLine,
    `빗변의 길이가 $${T(h)}$, 이웃한 변의 길이가 $${T(a)}$, 마주 보는 변의 길이가 $${T(o)}$인 직각삼각형으로 생각하면 $\\${row.ask} x=${T(ans)}$이다.`,
  ];
  return built(
    `root|${row.expr}`,
    "root",
    ans,
    mis,
    row.slip
      ? "제곱근을 풀 때 부호를 바꾸지 않음"
      : `${FN_WORD[row.ask]} 대신 ${FN_EUL[row.ask === "tan" ? "sin" : "tan"]} 답함`,
    `$${row.range}$이고 $${row.expr}=${T(row.value)}$일 때, $\\${row.ask} x$의 값을 구하시오.`,
    solution,
    { opt: row.ask === "tan" ? {} : { bound: 1 } },
  );
}

export const ROOT_CATALOG = fixedCatalog(ROOT_ROWS, rootItem);

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP2_MID_V: TypeEntry[] = [
  midGapEntry(
    "중3",
    "삼각비의 뜻",
    "M3-160",
    "뿔과 입체의 단면에서 각의 삼각비",
    SOLID_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 뜻",
    "M3-161",
    "접은 직사각형에서 생긴 각의 삼각비",
    FOLD_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 뜻",
    "M3-162",
    "꼭지각이 36°·108°인 이등변삼각형의 길이와 삼각비",
    GOLD_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 뜻",
    "M3-163",
    "같은 선분과 연달아 내린 수선으로 구하는 삼각비",
    RIGHT_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 뜻",
    "M3-164",
    "공통인 높이로 다른 각의 삼각비 구하기",
    HEIGHT_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 값",
    "M3-165",
    "사분원과 삼각비의 표로 구하는 길이와 넓이",
    QUARTER_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 값",
    "M3-166",
    "꼭지각이 특수각인 이등변삼각형에서 수선으로 구하는 삼각비",
    ISO_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 값",
    "M3-167",
    "특수각의 삼각비가 든 직선과 식의 값",
    VALUE_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "삼각비의 값",
    "M3-168",
    "예각의 범위로 제곱근을 풀어 삼각비 구하기",
    ROOT_CATALOG.pick,
  ),
];

/** 시험이 쓰는 묶음 */
export const MID_V_TEST = { hashOf, num };

/** 2회(midW)가 같은 수 · 보기 · 그림 규칙을 쓰도록 내보낸다 — 이 파일의 출력은 바뀌지 않는다 */
export {
  built,
  cosD,
  deg,
  div,
  dl,
  eul,
  fig,
  fr,
  leg,
  multiplier,
  num,
  ol,
  pw,
  R,
  root,
  sinD,
  skipSame,
  sqrtQ,
  sub,
  T,
  tanD,
};
export type { Fn, Mis, XY };
