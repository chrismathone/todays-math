/**
 * 중학 보강 2차 — 중3 삼각비 · 원 · 통계 15유형 (2026-12-22).
 * 길이는 `Rad`(근호가 든 수의 합)로 정확히 셈하고, 그림은 같은 값으로 좌표를 잡는다.
 */
import { intBetween, pick } from "../../elementary/rng";
import type { Rng } from "../../elementary/types";
import { eul } from "../../high/josa";
import { gcd, q, qAdd, qDiv, qMul, qValue, type Q } from "../../high/numbers";
import { M } from "../chooseShared";
import { dimText } from "../figureDims";
import { attempt, pickDistinct, shuffle } from "../m1Shared";
import type { TypeEntry } from "../types";
import { midGapEntry, type MidGapBody } from "./shared";

// ── 근호가 든 수 ─────────────────────────────────────────────────────

/** 근호 안의 수 → 계수. 근호 안은 제곱인수가 없다(1 이면 유리수). */
export type Rad = ReadonlyMap<number, Q>;

export function rad(coef: number | Q, inside = 1): Rad {
  let k = typeof coef === "number" ? q(coef) : coef;
  let n = inside;
  for (let p = 2; p * p <= n; p += 1) {
    while (n % (p * p) === 0) {
      n /= p * p;
      k = qMul(k, q(p));
    }
  }
  return new Map(k.n === 0 ? [] : [[n, k]]);
}
export function add(...xs: readonly Rad[]): Rad {
  const out = new Map<number, Q>();
  for (const x of xs)
    for (const [n, k] of x) out.set(n, qAdd(out.get(n) ?? q(0), k));
  return new Map([...out].filter(([, k]) => k.n !== 0));
}
export function mul(...xs: readonly Rad[]): Rad {
  return xs.reduce(
    (a, b) =>
      add(
        ...[...a].flatMap(([n, k]) =>
          [...b].map(([m, l]) => rad(qMul(k, l), n * m)),
        ),
      ),
    rad(1),
  );
}
export const neg = (x: Rad): Rad => mul(x, rad(-1));
/** 항이 하나인 수의 역수. */
export function inv(x: Rad): Rad {
  const [term, ...rest] = [...x];
  if (!term || rest.length > 0) throw new Error("항이 하나인 수만 뒤집는다");
  return rad(qDiv(q(1), qMul(term[1], q(term[0]))), term[0]);
}
const val = (x: Rad): number =>
  [...x].reduce((s, [n, k]) => s + qValue(k) * Math.sqrt(n), 0);
const whole = (...xs: readonly Rad[]): boolean =>
  xs.every((x) => [...x.values()].every((k) => k.d === 1));

export function tex(x: Rad): string {
  if (x.size === 0) return "0";
  const den = [...x.values()].reduce((l, k) => (l * k.d) / gcd(l, k.d), 1);
  const terms = [...x]
    .map(([n, k]) => [n, (k.n * den) / k.d] as const)
    .sort((a, b) => Number(a[1] < 0) - Number(b[1] < 0) || a[0] - b[0]);
  let body = "";
  for (const [n, k] of terms) {
    const c = Math.abs(k);
    const t = n === 1 ? `${c}` : `${c === 1 ? "" : c}\\sqrt{${n}}`;
    body += `${k < 0 ? "-" : body ? "+" : ""}${t}`;
  }
  return den === 1 ? body : `\\dfrac{${body}}{${den}}`;
}

const CM = "\\,\\mathrm{cm}";
const CM2 = "\\,\\mathrm{cm}^2";
const ol = (name: string) => `\\overline{${[...name].sort().join("")}}`;
const deg = (n: number) => `${n}^\\circ`;
/** 세 글자의 각 — 꼭짓점은 가운데, 양 끝은 가나다순. */
const an = (a: string, v: string, b: string) =>
  `\\angle ${a < b ? a + v + b : b + v + a}`;

/** 값이 서로 다르고 양수인 오답 넷 — 앞에 적은 것(틀리기 쉬운 결과)부터 쓴다. */
export function choices(
  ans: Rad,
  wrongs: readonly Rad[],
  unit = "",
): Pick<MidGapBody, "answer" | "distractors"> {
  // 근호가 든 답에 1 을 더한 값은 아무도 안 고른다 — 그때는 배수로 채운다.
  const pads = [
    ...([...ans.keys()].every((n) => n === 1)
      ? [add(ans, rad(1)), add(ans, rad(2))]
      : []),
    mul(ans, rad(2)),
    mul(ans, rad(q(1, 2))),
    mul(ans, rad(3)),
    mul(ans, rad(q(3, 2))),
  ];
  const seen = [val(ans)];
  const out: string[] = [];
  for (const w of [...wrongs, ...pads]) {
    const v = val(w);
    if (v <= 1e-9 || seen.some((s) => Math.abs(s - v) < 1e-9)) continue;
    seen.push(v);
    out.push(M(tex(w) + unit));
    if (out.length === 4) break;
  }
  return { answer: M(tex(ans) + unit), distractors: out };
}
/** 각의 크기 — 0° 와 180° 사이의 오답 넷. */
function angleChoices(ans: number, wrongs: readonly number[]) {
  const list = [
    ...new Set([...wrongs, ans + 10, ans - 10, ans + 5, ans - 5, ans + 15]),
  ].filter((w) => w !== ans && w > 0 && w < 180);
  return {
    answer: M(deg(ans)),
    distractors: list.slice(0, 4).map((w) => M(deg(w))),
  };
}

// ── 특수각 ───────────────────────────────────────────────────────────

export type Fn = "sin" | "cos" | "tan";
const SPECIAL = [30, 45, 60] as const;
type Special = (typeof SPECIAL)[number];
const SIN: Record<number, Rad> = {
  0: rad(0),
  30: rad(q(1, 2)),
  45: rad(q(1, 2), 2),
  60: rad(q(1, 2), 3),
  90: rad(1),
};
export function trig(f: Fn, d: number): Rad {
  if (f === "sin") return SIN[d]!;
  if (f === "cos") return SIN[90 - d]!;
  return d === 0 ? rad(0) : mul(SIN[d]!, inv(SIN[90 - d]!));
}
const trigTex = (f: Fn, d: number) => `\\${f} ${deg(d)}`;

// ── 그림 ─────────────────────────────────────────────────────────────

type XY = readonly [number, number];
type Mark = {
  vertex: string;
  points: readonly [string, string];
  label?: string;
  right?: boolean;
};
type Draft = {
  /** 수학 좌표(위가 +). */
  pts: Record<string, XY>;
  circle?: { r: number; draw?: boolean };
  segs: readonly (
    string | readonly [string, string, Record<string, unknown>]
  )[];
  angles?: Record<string, Mark>;
  dims?: Record<string, unknown>;
  /** 이름을 적을 점. */
  names: string;
  /** 이름을 놓을 쪽을 못 박는 점 — 방향은 수학 각도(위가 90°). */
  sides?: Record<string, number>;
  rest?: Record<string, unknown>;
  size?: readonly [number, number];
};
/** 굵게 반올림하면 «점이 선분 위에 있다»는 엔진의 검사에 걸린다. */
const r4 = (v: number) => Math.round(v * 1e9) / 1e9;

/** 점과 선분 사이의 거리. */
function gapTo(p: XY, a: XY, b: XY): number {
  const [ux, uy] = [b[0] - a[0], b[1] - a[1]];
  const t = ((p[0] - a[0]) * ux + (p[1] - a[1]) * uy) / (ux * ux + uy * uy);
  const k = Math.min(1, Math.max(0, t));
  return Math.hypot(p[0] - a[0] - ux * k, p[1] - a[1] - uy * k);
}
/** 가운데가 `c` 인 글자 상자의 둘레 점들. */
const boxRim = (c: XY, hw: number, hh: number): XY[] =>
  [-1, -0.5, 0, 0.5, 1].flatMap((t): XY[] => [
    [c[0] + hw * t, c[1] - hh],
    [c[0] + hw * t, c[1] + hh],
    [c[0] - hw, c[1] + hh * t],
    [c[0] + hw, c[1] + hh * t],
  ]);

const SIDES: readonly (readonly [string, number])[] = [
  ["S", 90],
  ["N", -90],
  ["SW", 135],
  ["SE", 45],
  ["NW", -135],
  ["NE", -45],
  ["W", 180],
  ["E", 0],
];
/** 수학 각도에 가장 가까운 여덟 방향. */
const compass = (degree: number): string =>
  ["E", "NE", "N", "NW", "W", "SW", "S", "SE"][
    ((Math.round(degree / 45) % 8) + 8) % 8
  ] ?? "N";
/** 중심의 이름 자리 — 이름과 점 사이에 어느 선도 지나지 않고, 선에서 가장 먼 쪽. */
function centerSide(
  o: XY,
  lines: readonly (readonly [XY, XY])[],
  /** 이미 적힌 각의 크기 — 나란히 서면 한 낱말로 읽힌다. */
  taken: readonly XY[],
): string {
  let best = { side: "S", room: -1 };
  for (const [side, a] of SIDES) {
    // 점에서 이름까지 가는 길도 함께 재므로 선 건너편은 자리가 되지 못한다.
    const near = polar(a, 4);
    const c = polar(a, 14);
    const spots = [plus(o, near), ...boxRim(plus(o, c), 6.5, 6.5)];
    const room = Math.min(
      ...lines.map(([p, r]) => {
        const k = Math.min(...spots.map((s) => gapTo(s, p, r)));
        const cross = (s: XY) =>
          (r[0] - p[0]) * (s[1] - p[1]) - (r[1] - p[1]) * (s[0] - p[0]);
        const at = cross(o);
        const through = gapTo(o, p, r) < 1e-6;
        return !through && spots.some((s) => cross(s) * at <= 0) ? -1 : k;
      }),
      ...taken.map((t) =>
        Math.max(0, Math.hypot(t[0] - o[0] - c[0], t[1] - o[1] - c[1]) - 22),
      ),
      12,
    );
    if (room > best.room + 0.5) best = { side, room };
  }
  return best.side;
}

/**
 * 각의 크기를 호의 **바깥**에 적는다 — 엔진의 기본 거리(17.5)는 호의 반지름(22)보다
 * 짧아서 넓은 각의 글자가 제 호와 겹친다. 두 변 사이에 못 들어가는 좁은 각은 지시선으로 뺀다.
 */
function clearOfArc(
  v: XY,
  [a, b]: readonly [XY, XY],
  label: string,
  reach: number,
  /** 가장 가까운 선(그은 선분 · 원)까지의 거리. */
  ink: (p: XY) => number,
) {
  const to = (p: XY) => Math.atan2(p[1] - v[1], p[0] - v[0]);
  const turn = to(b) - to(a);
  const mid = to(a) + Math.atan2(Math.sin(turn), Math.cos(turn)) / 2;
  const hw = [...label].reduce((s, c) => s + (c === "°" ? 3.5 : 4.7), 0);
  for (const [radius, room] of [
    [20, 3],
    [16, 3],
    [13, 3],
    [13, 1.8],
    [10, 1.8],
  ] as const) {
    for (let far = radius + 6; far <= reach; far += 1) {
      const c: XY = [v[0] + far * Math.cos(mid), v[1] + far * Math.sin(mid)];
      const rim = boxRim(c, hw, 6.5);
      if (
        rim.every(
          (p) =>
            Math.hypot(p[0] - v[0], p[1] - v[1]) >= radius + room &&
            ink(p) >= room,
        )
      )
        return { radius, label_distance: far, at: c };
    }
  }
  // 두 변에 걸리는 거리를 주면 엔진이 글자를 밖으로 빼고 지시선을 긋는다.
  return { radius: 20, label_distance: 4 };
}

/** 두 글자 이름의 선분들과 점을 한 벌로 줄여 그린다. 원의 중심은 늘 `O`(원점). */
function figure(d: Draft): Record<string, unknown> {
  const xs = Object.values(d.pts).map((p) => p[0]);
  const ys = Object.values(d.pts).map((p) => p[1]);
  if (d.circle && d.circle.draw !== false) {
    xs.push(-d.circle.r, d.circle.r);
    ys.push(-d.circle.r, d.circle.r);
  }
  const [w, h] = d.size ?? [200, 165];
  const minX = Math.min(...xs);
  const maxY = Math.max(...ys);
  const s = Math.min(
    w / (Math.max(...xs) - minX),
    h / (maxY - Math.min(...ys)),
  );
  const points: Record<string, unknown> = {};
  const place = ([x, y]: XY): XY => [
    r4(20 + (x - minX) * s),
    r4(20 + (maxY - y) * s),
  ];
  const spot = (name: string): XY => {
    const p = d.pts[name];
    if (!p) throw new Error(`그림에 없는 점: ${name}`);
    return place(p);
  };
  for (const [k, p] of Object.entries(d.pts)) {
    const [x, y] = place(p);
    points[k] =
      k === "O" && d.names.includes("O") ? { x, y, dot: true } : { x, y };
  }
  const lines = d.segs.map((g) => [spot(g[0]!), spot(g[1]!)] as const);
  const ring = d.circle;
  const ink = (p: XY) => {
    const o = ring && spot("O");
    return Math.min(
      ...lines.map(([a, b]) => gapTo(p, a, b)),
      ring && o && ring.draw !== false
        ? Math.abs(Math.hypot(p[0] - o[0], p[1] - o[1]) - ring.r * s)
        : Infinity,
    );
  };
  const marked = Object.values(d.angles ?? {}).map((g) => g.vertex);
  const taken: XY[] = [];
  const angles = Object.fromEntries(
    Object.entries(d.angles ?? {}).map(([k, g]) => {
      if (!g.label) return [k, g];
      const v = spot(g.vertex);
      const arms = [spot(g.points[0]), spot(g.points[1])] as const;
      const between = (p: XY, a: XY, b: XY) => {
        const to = (c: XY) => Math.atan2(c[1] - v[1], c[0] - v[0]);
        const turn = (s: number, t: number) =>
          Math.abs(Math.atan2(Math.sin(t - s), Math.cos(t - s)));
        const [m, n] = [turn(to(a), to(p)), turn(to(p), to(b))];
        return m + n < turn(to(a), to(b)) + 0.02;
      };
      // 각 안에 있는 이웃한 이름까지의 절반을 넘으면 그쪽 각의 크기로 읽힌다.
      const near = [...d.names, ...marked]
        .filter((n) => n !== g.vertex && n !== "O")
        .map(spot)
        .filter((p) => between(p, ...arms))
        .map((p) => Math.hypot(p[0] - v[0], p[1] - v[1]));
      const reach = Math.min(...near) * 0.55;
      const { at, ...clear } = clearOfArc(v, arms, g.label, reach, ink);
      if (at) taken.push(at);
      return [k, { ...g, ...clear }];
    }),
  );
  const segments: Record<string, unknown> = {};
  for (const seg of d.segs) {
    if (typeof seg === "string") segments[`s_${seg}`] = [seg[0], seg[1]];
    else
      segments[`s_${seg[0]}${seg[1]}`] = {
        points: [seg[0], seg[1]],
        ...seg[2],
      };
  }
  return {
    version: 2,
    points,
    ...(d.circle && {
      circles: {
        c: {
          center: "O",
          radius: r4(d.circle.r * s),
          ...(d.circle.draw === false && { draw: false }),
        },
      },
    }),
    segments,
    ...(d.angles && { angles }),
    ...(d.dims && { dimensions: d.dims }),
    labels: Object.fromEntries(
      [...d.names].map((n) => {
        const way = d.sides?.[n];
        if (n === "O")
          return [
            n,
            { text: n, position: centerSide(spot("O"), lines, taken) },
          ];
        return [n, way === undefined ? n : { text: n, position: compass(way) }];
      }),
    ),
    ...d.rest,
  };
}
const polar = (degree: number, r = 1): XY => [
  r * Math.cos((degree * Math.PI) / 180),
  r * Math.sin((degree * Math.PI) / 180),
];
const plus = (a: XY, b: XY, k = 1): XY => [a[0] + b[0] * k, a[1] + b[1] * k];
const mark = (a: string, v: string, b: string, label: string): Mark => ({
  vertex: v,
  points: [a, b],
  label,
});
const square = (a: string, v: string, b: string): Mark => ({
  vertex: v,
  points: [a, b],
  right: true,
});
/** 치수선 — 꼭짓점에서 꼭짓점까지 가는 점선, 값은 곡선 위. */
const dim = (
  a: string,
  b: string,
  label: string,
  more: Record<string, unknown> = {},
) => ({
  points: [a, b],
  label,
  side: "out",
  bow: 0.14,
  stroke: "dot",
  ...more,
});

// ── 삼각비의 활용 ────────────────────────────────────────────────────

const PAIRS: readonly (readonly [Special, Special])[] = [
  [60, 45],
  [45, 60],
  [30, 45],
  [45, 30],
];

/** 밑변 P–R 위에 꼭짓점 Q 가 있는 삼각형 — 두 밑각으로 모양이 정해진다. */
function baseTriangle(
  P: string,
  Q: string,
  R: string,
  p: number,
  r: number,
  flip: boolean,
) {
  const cot = (d: number) => 1 / Math.tan((d * Math.PI) / 180);
  const m = flip ? -1 : 1;
  return {
    [P]: [0, 0] as XY,
    [Q]: [m * cot(p), 1] as XY,
    [R]: [m * (cot(p) + cot(r)), 0] as XY,
  };
}

/** M3-004 — 수선이 나눈 두 조각을 더해 다른 변을 구한다. */
function sumOfTwoPieces(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const [p, r] = pick(rng, PAIRS);
    const apex = 180 - p - r;
    const [P, Q, R] = shuffle(rng, ["A", "B", "C"]) as [string, string, string];
    const L = rad(intBetween(rng, 2, 24), pick(rng, [1, 1, 2, 3, 6]));
    const h = mul(L, trig("sin", p));
    const a = mul(L, trig("cos", p));
    const b = mul(h, inv(trig("tan", r)));
    if (!whole(h, a, b) || val(L) > 32 || val(L) < 4) return null;
    const ans = add(a, b);
    // 두 각 가운데 하나는 늘 꼭지각이다 — 나머지 밑각은 구해서 쓴다.
    const near = rng() < 0.6;
    const [G, g, X, x] = near ? [P, p, R, r] : [R, r, P, p];
    const given = [[G, g] as const, [Q, apex] as const].sort((s, t) =>
      s[0] < t[0] ? -1 : 1,
    );
    const angles = Object.fromEntries(
      [[G, g, Q, X] as const, [Q, apex, P, R] as const].map(([v, d, s, t]) => [
        `a_${v}`,
        mark(s, v, t, `${d}°`),
      ]),
    );
    const QH = `\\overline{${Q}H}`;
    const PH = `\\overline{${P}H}`;
    const RH = `\\overline{${R}H}`;
    return {
      difficulty: "응용",
      content: `그림과 같은 $\\triangle ABC$에서 ${given.map(([v, d]) => M(`\\angle ${v}=${deg(d)}`)).join(", ")}이고 ${M(`${ol(P + Q)}=${tex(L)}`)}일 때, ${M(ol(P + R))}의 길이를 구하시오.`,
      ...choices(ans, [
        add(h, b),
        add(a, mul(h, trig("tan", r))),
        add(L, b),
        mul(b, rad(2)),
        add(a, h),
      ]),
      solution: [
        `삼각형의 세 각의 크기의 합은 ${M(deg(180))}이므로 ${M(`\\angle ${X}=${deg(180)}-(${given.map(([, d]) => deg(d)).join("+")})=${deg(x)}`)}이다.`,
        `특수각을 쓸 수 있도록 점 ${M(Q)}에서 ${M(ol(P + R))}에 내린 수선의 발을 $H$라 하자.`,
        `$\\triangle ${P}${Q}H$에서 ${M(`${QH}=${tex(L)}\\times ${trigTex("sin", p)}=${tex(h)}`)}, ${M(`${PH}=${tex(L)}\\times ${trigTex("cos", p)}=${tex(a)}`)}이다.`,
        `$\\triangle ${Q}${R}H$에서 ${M(`${RH}=\\dfrac{${tex(h)}}{${trigTex("tan", r)}}=${tex(b)}`)}이다.`,
        `따라서 ${M(`${ol(P + R)}=${PH}+${RH}=${tex(ans)}`)}이다.`,
      ].join("\n"),
      facts: { p, r, side: val(L), answer: val(ans) },
      figureSpec: figure({
        pts: baseTriangle(P, Q, R, p, r, rng() < 0.5),
        segs: [P + Q, Q + R, P + R],
        names: "ABC",
        angles,
        dims: { d: dim(P, Q, dimText(tex(L), "")) },
      }),
    };
  });
}

/** M3-052 — 밑변과 두 각에서 수선이 나눈 한쪽 선분. */
function pieceOfBase(rng: Rng): MidGapBody {
  const [p, r] = pick(rng, PAIRS);
  const apex = 180 - p - r;
  const [P, Q, R] = shuffle(rng, ["A", "B", "C"]) as [string, string, string];
  const L = 2 * intBetween(rng, 2, 15);
  const cot = (d: number) => inv(trig("tan", d));
  // 높이 h 의 밑변 = (cot p + cot r)h. 45° 가 아닌 쪽이 30° 이면 √3+1, 60° 이면 √3/3+1.
  const thirty = p === 30 || r === 30;
  const h = mul(
    rad(q(L, 2)),
    thirty ? add(rad(1, 3), rad(-1)) : add(rad(3), rad(-1, 3)),
  );
  const ans = mul(h, cot(p));
  const other = mul(h, cot(r));
  const withApex = rng() < 0.6;
  const known: readonly (readonly [string, number])[] = withApex
    ? [[Q, apex], rng() < 0.5 ? [P, p] : [R, r]]
    : [
        [P, p],
        [R, r],
      ];
  const given = [...known].sort((s, t) => (s[0] < t[0] ? -1 : 1));
  const missing = (
    [
      [P, p],
      [R, r],
    ] as const
  ).find(([v]) => !given.some(([w]) => w === v));
  const h1 = (d: number) =>
    d === 45 ? "h" : d === 30 ? "\\sqrt{3}h" : "\\dfrac{\\sqrt{3}}{3}h";
  const names = [P, Q, R].sort().join("");
  return {
    difficulty: "심화하",
    content: `그림과 같이 ${given.map(([v, d]) => M(`\\angle ${v}=${deg(d)}`)).join(", ")}인 $\\triangle ${names}$의 꼭짓점 ${M(Q)}에서 ${M(ol(P + R))}에 내린 수선의 발을 $H$라 하자. ${M(`${ol(P + R)}=${L}`)}일 때, ${M(`\\overline{${P}H}`)}의 길이를 구하시오.`,
    ...choices(ans, [
      other,
      h,
      rad(q(L, 2)),
      mul(ans, rad(2)),
      mul(ans, trig("tan", 60)),
      mul(ans, trig("tan", 30)),
    ]),
    solution: [
      missing
        ? `삼각형의 세 각의 크기의 합은 ${M(deg(180))}이므로 ${M(`\\angle ${missing[0]}=${deg(180)}-(${given.map(([, d]) => deg(d)).join("+")})=${deg(missing[1])}`)}이다.`
        : "",
      `수선의 길이를 ${M(`\\overline{${Q}H}=h`)}라 하면 ${M(`\\overline{${P}H}=\\dfrac{h}{${trigTex("tan", p)}}=${h1(p)}`)}, ${M(`\\overline{${R}H}=\\dfrac{h}{${trigTex("tan", r)}}=${h1(r)}`)}이다.`,
      `두 선분의 길이의 합이 ${M(L)}이므로 ${M(`${h1(p)}+${h1(r)}=${L}`)}이다.`,
      `${M(`h=${thirty ? `\\dfrac{${L}}{\\sqrt{3}+1}` : `\\dfrac{${3 * L}}{3+\\sqrt{3}}`}`)}이고 분모를 유리화하면 ${M(`h=${tex(h)}`)}이다.`,
      p === 45
        ? `따라서 ${M(`\\overline{${P}H}=h=${tex(ans)}`)}이다.`
        : `따라서 ${M(`\\overline{${P}H}=${p === 30 ? "\\sqrt{3}" : "\\dfrac{\\sqrt{3}}{3}"}\\times(${tex(h)})=${tex(ans)}`)}이다.`,
    ]
      .filter(Boolean)
      .join("\n"),
    facts: { p, r, base: L, answer: val(ans) },
    figureSpec: (() => {
      const flip = rng() < 0.5;
      const t = baseTriangle(P, Q, R, p, r, flip);
      return figure({
        pts: { ...t, H: [t[Q]![0], 0] },
        size: [235, 170],
        segs: [P + Q, Q + R, P + R, Q + "H"],
        names: "ABCH",
        angles: {
          r_H: square(Q, "H", P),
          ...Object.fromEntries(
            given
              .filter(([v]) => v !== Q)
              .map(([v, d]) => [`a_${v}`, mark(Q, v, "H", `${d}°`)]),
          ),
        },
        dims: { d: dim(P, R, String(L), { cross: true }) },
      });
    })(),
  };
}

/** M3-053 — 첫 직각삼각형에서 얻은 변이 둘째 직각삼각형의 빗변이 된다. */
function chainedRight(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const c1 = pick(rng, SPECIAL); // ∠ACB
    const a2 = pick(rng, SPECIAL); // ∠CAD
    if (c1 === 45 && a2 === 45) return null;
    // ∠CAD 가 좁고 AC 가 짧아 «30°»가 옆 삼각형 ABC 안에 적힌다.
    if (c1 === 60 && a2 === 30) return null;
    const byHyp = rng() < 0.6;
    const L = rad(intBetween(rng, 2, 24), pick(rng, [1, 1, 1, 2, 3, 6]));
    const AC = byHyp ? mul(L, trig("cos", c1)) : mul(L, inv(trig("tan", c1)));
    const askCD = rng() < 0.6;
    const ans = mul(AC, trig(askCD ? "sin" : "cos", a2));
    if (!whole(AC, ans) || val(L) < 3 || val(L) > 30) return null;
    if (Math.abs(val(ans) - val(L)) < 1e-9) return null;
    // 점 C 에 각을 둘 적으면 지시선이 엇갈린다 — 하나만 적는다.
    const atB = c1 === 60 || rng() < 0.5;
    const atC2 = atB && c1 !== 60 && rng() < 0.5;
    const side1 = byHyp ? "BC" : "AB";
    const target = askCD ? "CD" : "AD";
    const wrongAC = byHyp ? mul(L, trig("sin", c1)) : mul(L, trig("tan", c1));
    // 그림: A 가 원점, B 는 아래, C 는 오른쪽 — 그 뒤 살짝 돌린다.
    const lac = 1;
    const lab = Math.tan((c1 * Math.PI) / 180);
    const turn = -c1;
    const pts: Record<string, XY> = {
      A: [0, 0],
      B: polar(turn - 90, lab),
      C: polar(turn, lac),
      D: polar(turn + a2, Math.cos((a2 * Math.PI) / 180)),
    };
    const first = atB
      ? `\\angle ABC=${deg(90 - c1)}`
      : `\\angle ACB=${deg(c1)}`;
    const second = atC2
      ? `\\angle ACD=${deg(90 - a2)}`
      : `\\angle CAD=${deg(a2)}`;
    return {
      difficulty: "응용",
      content: `그림에서 $\\angle BAC=\\angle ADC=90^\\circ$, ${M(first)}, ${M(second)}이다. ${M(`${ol(side1)}=${tex(L)}`)}일 때, ${M(ol(target))}의 길이를 구하시오.`,
      ...choices(ans, [
        mul(AC, trig(askCD ? "cos" : "sin", a2)),
        AC,
        mul(wrongAC, trig(askCD ? "sin" : "cos", a2)),
        mul(L, trig(askCD ? "sin" : "cos", a2)),
        mul(AC, trig("tan", a2)),
        wrongAC,
      ]),
      solution: [
        `$\\overline{AC}$는 두 직각삼각형이 함께 가지는 변이므로 먼저 $\\overline{AC}$의 길이를 구한다.`,
        byHyp
          ? `$\\triangle ABC$에서 ${atB ? `$\\overline{AC}=\\overline{BC}\\sin B=${tex(L)}\\times ${trigTex("sin", 90 - c1)}` : `$\\overline{AC}=\\overline{BC}\\cos C=${tex(L)}\\times ${trigTex("cos", c1)}`}=${tex(AC)}$이다.`
          : `$\\triangle ABC$에서 ${atB ? `$\\overline{AC}=\\overline{AB}\\tan B=${tex(L)}\\times ${trigTex("tan", 90 - c1)}` : `$\\overline{AC}=\\dfrac{\\overline{AB}}{\\tan C}=\\dfrac{${tex(L)}}{${trigTex("tan", c1)}}`}=${tex(AC)}$이다.`,
        `$\\triangle ACD$에서는 $\\angle ADC=90^\\circ$이므로 $\\overline{AC}$가 빗변이다.`,
        `따라서 ${M(
          `${ol(target)}=${tex(AC)}\\times ${
            atC2
              ? trigTex(askCD ? "cos" : "sin", 90 - a2)
              : trigTex(askCD ? "sin" : "cos", a2)
          }=${tex(ans)}`,
        )}이다.`,
      ].join("\n"),
      facts: { c1, a2, side: val(L), answer: val(ans) },
      figureSpec: figure({
        pts,
        // ∠ACB 가 60° 면 AC, AD 가 짧다 — 키워야 각의 크기가 제 삼각형 안에 든다.
        size: c1 === 60 ? [285, 200] : [235, 200],
        segs: ["AB", "BC", "AC", "CD", "AD"],
        names: "ABCD",
        angles: {
          r_A: square("B", "A", "C"),
          r_D: square("A", "D", "C"),
          a_1: atB
            ? mark("A", "B", "C", `${90 - c1}°`)
            : mark("A", "C", "B", `${c1}°`),
          a_2: atC2
            ? mark("A", "C", "D", `${90 - a2}°`)
            : mark("C", "A", "D", `${a2}°`),
        },
        dims: { d: dim(side1[0]!, side1[1]!, dimText(tex(L), "")) },
      }),
    };
  });
}

/** M3-067 — 폭이 일정한 종이를 접은 이등변삼각형. */
function foldedStrip(rng: Rng): MidGapBody {
  const t = pick(rng, SPECIAL);
  // 45° 에서는 접는 선의 절반까지 분수가 되지 않게 짝수만 쓴다.
  const k = t === 45 ? 2 * intBetween(rng, 2, 7) : intBetween(rng, 2, 12);
  // 접는 선 = 폭 ÷ sin t. 어느 쪽도 분수가 되지 않게 폭을 고른다.
  const w = t === 60 ? rad(k, 3) : rad(k);
  const fold = mul(w, inv(trig("sin", t)));
  const side = mul(fold, rad(q(1, 2)), inv(trig("cos", t)));
  const area = mul(side, w, rad(q(1, 2)));
  const askArea = t === 60 || rng() < 0.5;
  const ans = askArea ? area : side;
  const [P, Q, R] = pick(rng, [
    ["A", "B", "C"],
    ["A", "C", "B"],
    ["B", "C", "A"],
  ] as const); // P–Q 가 접는 선, R 이 이등변삼각형의 꼭지점
  const c = (d: number) => Math.cos((d * Math.PI) / 180);
  const s = (d: number) => Math.sin((d * Math.PI) / 180);
  // 폭 1. Q 는 아랫변, P 는 윗변. 접힌 부분은 2t 방향으로 나간다.
  const u: XY = [c(2 * t), s(2 * t)];
  const top: XY = [c(t) / s(t), 1];
  const apex: XY = [u[0] / u[1], 1];
  const along = top[0] * u[0] + top[1] * u[1];
  const end = Math.max(1 / u[1], along) + 0.9;
  const left = Math.min(0, apex[0]) - 1.5;
  const half = mul(fold, rad(q(1, 2)));
  const unit = askArea ? CM2 : CM;
  const what = askArea ? `$\\triangle ABC$의 넓이` : `${M(ol(P + R))}의 길이`;
  return {
    difficulty: "심화하",
    content: `폭이 ${M(tex(w) + CM)}로 일정한 직사각형 모양의 종이를 그림과 같이 ${M(ol(P + Q))}를 접는 선으로 하여 접었을 때, 겹친 부분을 $\\triangle ABC$라 하자. ${M(`${ol(P + Q)}=${tex(fold)}${CM}`)}일 때, ${what}를 구하시오.`,
    ...choices(
      ans,
      askArea
        ? [
            mul(fold, w, rad(q(1, 2))),
            mul(area, rad(2)),
            mul(side, side, rad(q(1, 2))),
            mul(area, rad(q(1, 2))),
            mul(area, rad(3)),
          ]
        : [
            mul(half, trig("cos", t)),
            mul(fold, trig("cos", t)),
            mul(ans, rad(q(1, 2))),
            mul(ans, rad(2)),
            half,
          ],
      unit,
    ),
    solution: [
      `점 ${M(P)}에서 직선 ${M([Q, R].sort().join(""))}에 내린 수선의 길이는 종이의 폭과 같으므로 ${M(`\\sin(${an(P, Q, R)})=\\dfrac{${tex(w)}}{${tex(fold)}}=${tex(trig("sin", t))}`)}이고 ${M(`${an(P, Q, R)}=${deg(t)}`)}이다.`,
      `접은 각의 크기는 같고 평행선에서 엇각의 크기도 같으므로 ${M(`${an(Q, P, R)}=${an(P, Q, R)}=${deg(t)}`)}, 즉 ${M(`${ol(P + R)}=${ol(Q + R)}`)}이다.`,
      `점 ${M(R)}에서 ${M(ol(P + Q))}에 내린 수선의 발을 $H$라 하면 ${M(`\\overline{${P}H}=\\dfrac{1}{2}${ol(P + Q)}=${tex(half)}${CM}`)}이다.`,
      `${M(`${ol(P + R)}=\\dfrac{${tex(half)}}{${trigTex("cos", t)}}=${tex(side)}${CM}`)}이다.`,
      ...(askArea
        ? [
            `${M(ol(Q + R))}${eul(ol(Q + R))} 밑변으로 보면 높이는 종이의 폭이므로 넓이는 ${M(`\\dfrac{1}{2}\\times ${paren(side)}\\times ${paren(w)}=${tex(area)}${CM2}`)}이다.`,
          ]
        : []),
    ].join("\n"),
    facts: { t, width: val(w), fold: val(fold), answer: val(ans) },
    figureSpec: figure({
      pts: {
        [P]: top,
        [Q]: [0, 0],
        [R]: apex,
        K: [left, 1],
        L: [left, 0],
        E: plus([0, 0], u, end),
        F: plus(top, u, end - along),
      },
      size: [230, 190],
      segs: [
        P + Q,
        "KL",
        `K${R}`,
        `L${Q}`,
        `${Q}${R}`,
        `${R}E`,
        "EF",
        `${P}F`,
        [R, P, { dash: "4 3" }],
      ],
      names: "ABC",
      dims: {
        d_w: dim("K", "L", dimText(tex(w)), { bow: 0.2 }),
        d_f: dim(P, Q, dimText(tex(fold))),
      },
      rest: {
        regions: {
          tri: {
            boundary: [{ seg: [P, Q] }, { seg: [Q, R] }, { seg: [R, P] }],
            fill: "#ececec",
          },
        },
      },
    }),
  };
}
/** 곱할 때 분수는 그대로, 항이 둘 이상이면 괄호. */
const paren = (x: Rad) => (x.size > 1 ? `(${tex(x)})` : tex(x));

// ── 삼각비의 뜻 ──────────────────────────────────────────────────────

const LEGS: readonly (readonly [number, number])[] = [
  [3, 4],
  [5, 12],
  [8, 15],
  [1, 2],
  [2, 3],
  [1, 3],
];

/** M3-025 — 변 위의 점에서 빗변에 내린 수선으로 생긴 닮음. */
function footRatio(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const [m, n] = shuffle(rng, pick(rng, LEGS)) as [number, number];
    const k = intBetween(rng, 1, 6);
    const [V, U, R] = shuffle(rng, ["A", "B", "C"]) as [string, string, string];
    // 직각은 R, 점 D 는 변 RU 위 — 구하는 각은 ∠V 와 같다.
    const ru = m * k;
    const rv = n * k;
    if (Math.max(ru, rv) < 4 || Math.max(ru, rv) > 30) return null;
    // x 가 좁으면 그림의 각에 글자를 넣을 자리가 없다.
    if (ru / rv < 0.5) return null;
    const hyp = rad(1, ru * ru + rv * rv);
    const S = mul(rad(ru), inv(hyp));
    const C = mul(rad(rv), inv(hyp));
    const T = rad(q(ru, rv));
    const byHyp = rng() < 0.5;
    const ask = pick(
      rng,
      byHyp
        ? (["sin", "cos", "tan", "sum", "product"] as const)
        : (["sin", "cos", "sum", "product"] as const),
    );
    const ans = { sin: S, cos: C, tan: T, sum: add(S, C), product: mul(S, C) }[
      ask
    ];
    const askTex = {
      sin: "\\sin x",
      cos: "\\cos x",
      tan: "\\tan x",
      sum: "\\sin x+\\cos x",
      product: "\\sin x\\times \\cos x",
    }[ask];
    const hidden = rng() < 0.5 ? U : V; // 빗변을 줄 때 감추는 변
    const missing = hidden === U ? ru : rv;
    const kept = hidden === U ? V : U;
    const keptLen = hidden === U ? rv : ru;
    const lengths = byHyp
      ? [`${ol(U + V)}=${tex(hyp)}`, `${ol(R + kept)}=${keptLen}`]
      : [`${ol(R + U)}=${ru}`, `${ol(R + V)}=${rv}`].sort();
    const square2 = byHyp
      ? `\\sqrt{${hyp.has(1) ? `${tex(hyp)}^2` : `(${tex(hyp)})^2`}-${keptLen}^2}=${missing}`
      : `\\sqrt{${ru}^2+${rv}^2}=${tex(hyp)}`;
    const ratio = {
      sin: `\\sin x=\\dfrac{${ol(R + U)}}{${ol(U + V)}}=${tex(S)}`,
      cos: `\\cos x=\\dfrac{${ol(R + V)}}{${ol(U + V)}}=${tex(C)}`,
      tan: `\\tan x=\\dfrac{${ol(R + U)}}{${ol(R + V)}}=${tex(T)}`,
    };
    const X = an(U, "D", "E");
    const f = rng() * 0.12 + 0.22;
    const a: XY = [ru, 0];
    const D: XY = [ru * f, 0];
    // D 에서 직선 UV 에 내린 수선의 발
    const uv: XY = [-ru, rv];
    const foot = ((D[0] - a[0]) * uv[0]) / (ru * ru + rv * rv);
    return {
      difficulty: "응용",
      content: `그림과 같이 ${M(`\\angle ${R}=90^\\circ`)}인 직각삼각형 $ABC$에서 ${lengths.map(M).join(", ")}이다. ${M(ol(R + U))} 위의 점 $D$에서 ${M(ol(U + V))}에 내린 수선의 발을 $E$라 하고 ${M(`${X}=x`)}라 할 때, ${M(askTex)}의 값을 구하시오.`,
      ...choices(ans, [
        ...(ask === "sin" || ask === "cos" || ask === "tan"
          ? [C, S, T, inv(T), inv(ask === "sin" ? S : C)]
          : [S, C, T, add(S, C), mul(S, C)]),
      ]),
      solution: [
        `$\\triangle ${[U, "D", "E"].sort().join("")}$와 $\\triangle ABC$에서 ${M(`\\angle ${U}`)}는 공통이고 한 각이 각각 직각이므로 두 삼각형은 닮음이다.`,
        `따라서 ${M(`x=${X}=\\angle ${V}`)}이므로 $\\triangle ABC$에서 삼각비를 구하면 된다.`,
        `피타고라스 정리에 의하여 ${M(`${byHyp ? ol(R + hidden) : ol(U + V)}=${square2}`)}이다.`,
        ask === "sum" || ask === "product"
          ? `${M(ratio.sin)}, ${M(ratio.cos)}이므로 ${M(`${askTex}=${tex(ans)}`)}이다.`
          : `따라서 ${M(ratio[ask])}이다.`,
      ].join("\n"),
      facts: { ru, rv, answer: val(ans) },
      figureSpec: figure({
        pts: {
          [R]: [0, 0],
          [U]: a,
          [V]: [0, rv],
          D,
          E: plus(a, uv, foot),
        },
        size: [230, 190],
        segs: [R + U, R + V, U + V, "DE"],
        names: "ABCDE",
        angles: {
          r_R: square(U, R, V),
          r_E: square("D", "E", V),
          x: mark(U, "D", "E", "x"),
        },
      }),
    };
  });
}

// ── 삼각비의 값 ──────────────────────────────────────────────────────

type Factor = { f: Fn; d: number };
type Term = { sign: 1 | -1; factors: Factor[] };
const same = (a: Factor, b: Factor) => a.f === b.f && a.d === b.d;
const factorTex = (x: Factor) => trigTex(x.f, x.d);
const termVal = (t: Term, swap?: Factor): Rad =>
  mul(
    rad(t.sign),
    ...t.factors.map((x) =>
      x === swap && x.f !== "tan"
        ? trig(x.f === "sin" ? "cos" : "sin", x.d)
        : x === swap && x.d % 90 !== 0
          ? trig("tan", 90 - x.d)
          : trig(x.f, x.d),
    ),
  );
const joinTerms = (parts: readonly (readonly [number, string])[]) =>
  parts.map(([s, t], i) => `${s < 0 ? "-" : i ? "+" : ""}${t}`).join("");

/** 삼각비를 곱셈과 덧셈으로 섞은 식 — `edge` 면 0°·90° 가 든다. */
function mixed(rng: Rng, edge: boolean): MidGapBody {
  const special: Factor[] = (["sin", "cos", "tan"] as const).flatMap((f) =>
    SPECIAL.map((d) => ({ f, d })),
  );
  const ends: Factor[] = [
    { f: "sin", d: 0 },
    { f: "cos", d: 0 },
    { f: "tan", d: 0 },
    { f: "sin", d: 90 },
    { f: "cos", d: 90 },
  ];
  const shapes = edge
    ? [
        [2, 1],
        [1, 2],
        [2, 2],
        [2, 2, 2],
      ]
    : [
        [1, 2],
        [2, 1],
        [2, 2],
      ];
  return attempt(2000, () => {
    const shape = pick(rng, shapes);
    const count = total(shape);
    const nEnds = edge
      ? count === 3
        ? 1
        : count === 4
          ? intBetween(rng, 1, 2)
          : 3
      : 0;
    const pool = shuffle(rng, [
      ...pickDistinct(rng, special, count - nEnds),
      ...pickDistinct(rng, ends, nEnds),
    ]);
    const terms: Term[] = [];
    for (const size of shape) {
      const minus = terms.length > 0 && rng() < 0.4;
      terms.push({ sign: minus ? -1 : 1, factors: pool.splice(0, size) });
    }
    const parts = terms.map((t) => termVal(t));
    const zero = terms.filter((_, i) => parts[i]!.size === 0);
    const live = terms.filter((_, i) => parts[i]!.size > 0);
    const ans = add(...parts);
    // 0 하나만 더하는 항, 0 끼리의 곱, 모두 사라지는 식은 물을 것이 없다.
    if (zero.some((t) => t.factors.length === 1)) return null;
    if (
      terms.some(
        (t) => t.factors.every((x) => x.d % 90 === 0) && t.factors.length > 1,
      )
    )
      return null;
    // 0 이 되는 항을 걷고도 계산이 남아야 한다.
    if (total(live.map((t) => t.factors.length)) < 2 || val(ans) <= 0.05)
      return null;
    if ([...ans.values()].some((k) => k.d > 6)) return null;
    // tan 45° = 1 만 곱하거나 tan 30° × tan 60° 처럼 저절로 1 이 되는 항이 여럿이면 싱겁다.
    if (!edge && live.every((t) => val(termVal(t)) === 1)) return null;
    const used = terms.flatMap((t) => t.factors);
    const expr = joinTerms(
      terms.map((t) => [t.sign, t.factors.map(factorTex).join("\\times ")]),
    );
    const first = terms[0]!;
    const second = terms[1]!;
    const slips = used.map((x) => add(...terms.map((t) => termVal(t, x))));
    const order =
      first.factors.length === 1
        ? mul(
            add(
              trig(first.factors[0]!.f, first.factors[0]!.d),
              mul(
                rad(second.sign),
                trig(second.factors[0]!.f, second.factors[0]!.d),
              ),
            ),
            trig(second.factors[1]!.f, second.factors[1]!.d),
          )
        : add(parts[0]!, neg(add(...parts.slice(1))));
    const values = used
      .filter((x, i) => used.findIndex((y) => same(x, y)) === i)
      .map((x) => M(`${factorTex(x)}=${tex(trig(x.f, x.d))}`));
    const abs = (t: Term) => termVal({ ...t, sign: 1 });
    const step = joinTerms(
      live.map((t) => [
        t.sign,
        t.factors.map((x) => tex(trig(x.f, x.d))).join("\\times "),
      ]),
    );
    const products = joinTerms(live.map((t) => [t.sign, tex(abs(t))]));
    return {
      difficulty: "기본",
      content: `다음을 계산하시오.\n${M(expr)}`,
      ...choices(ans, [order, ...slips]),
      solution: [
        `${values.join(", ")}이다.`,
        zero.length > 0
          ? `${zero.map((t) => M(t.factors.map(factorTex).join("\\times "))).join(", ")}의 값은 $0$${zero.length > 1 ? "이고, 나머지 항만 계산한다" : "이므로 나머지 항만 계산한다"}.`
          : "곱셈을 덧셈, 뺄셈보다 먼저 계산한다.",
        `(주어진 식)${M(`=${step}`)}`,
        products === tex(ans) ? "" : `${M(`=${products}`)}`,
        `따라서 구하는 값은 ${M(tex(ans))}이다.`,
      ]
        .filter(Boolean)
        .join("\n"),
      facts: { terms: terms.length, factors: used.length, answer: val(ans) },
    };
  });
}

// ── 원과 현 ──────────────────────────────────────────────────────────

/** 정수 거리 d · 현의 절반 h 와 반지름 r — 셋 가운데 하나만 근호가 들 수 있다. */
type Chord = { r: Rad; d: Rad; h: Rad };
function chords(kind: "r" | "d" | "h"): Chord[] {
  const out: Chord[] = [];
  for (let a = 1; a <= 15; a += 1) {
    for (let b = 1; b <= 17; b += 1) {
      const sq = kind === "r" ? a * a + b * b : b * b - a * a;
      if (sq <= 0) continue;
      const x = rad(1, sq);
      const [[n, k]] = [...x] as [[number, Q]];
      // 근호가 남으면 √2, 2√3 처럼 짧은 것만.
      if (n > 1 && (n > 13 || (k.n < 2 && n > 7))) continue;
      const c: Chord =
        kind === "r"
          ? { r: x, d: rad(a), h: rad(b) }
          : kind === "d"
            ? { r: rad(b), d: x, h: rad(a) }
            : { r: rad(b), d: rad(a), h: x };
      const ratio = val(c.d) / val(c.r);
      if (val(c.d) === val(c.h)) continue;
      if (ratio >= 0.42 && ratio <= 0.8 && val(c.r) >= 3) out.push(c);
    }
  }
  return out;
}
const CHORDS = { r: chords("r"), d: chords("d"), h: chords("h") };

/** M3-020 — 그림에서만 길이를 읽는다. */
function chordFromFigure(rng: Rng): MidGapBody {
  const kind = pick(rng, ["r", "d", "h"] as const);
  // 길이를 그림에만 적으므로 치수가 하나도 빠지면 안 된다 — 현과 호 사이, 중심과 현 사이가 넉넉한 것만.
  const { r, d, h } = pick(
    rng,
    CHORDS[kind].filter((c) => {
      const near = val(c.d) / val(c.r);
      return near >= 0.5 && near <= 0.64;
    }),
  );
  const two = rad(2);
  const full = rng() < 0.7; // 현 전체에 값을 적는가, 절반에 적는가
  const chord = full ? mul(h, two) : h;
  const ans = { r, d, h: chord }[kind];
  // 절반의 치수는 짧아서, 가로로 누운 현이 아니면 호와의 사이에 못 앉는다(실측).
  const phi = pick(rng, full ? [270, 270, 90, 180, 0, 240, 300] : [270, 90]);
  const ratio = val(d) / val(r);
  const g = (Math.acos(ratio) * 180) / Math.PI;
  const text = (x: Rad, on: boolean) => (on ? "x" : dimText(tex(x), ""));
  const AM = `\\overline{AM}`;
  const sq = (x: Rad) => (x.has(1) ? `${tex(x)}^2` : `(${tex(x)})^2`);
  const find = {
    r: `${M(`x=\\sqrt{${sq(d)}+${sq(h)}}=${tex(r)}`)}이다.`,
    d: `${M(`x=\\sqrt{${sq(r)}-${sq(h)}}=${tex(d)}`)}이다.`,
    h: `${M(`${AM}=\\sqrt{${sq(r)}-${sq(d)}}=${tex(h)}`)}이다.`,
  }[kind];
  const wrong = {
    r: [
      add(d, h),
      rad(1, Math.round(val(d) ** 2 + 4 * val(h) ** 2)),
      mul(r, two),
    ],
    d: [
      rad(1, Math.round(val(r) ** 2 + val(h) ** 2)),
      add(r, neg(h)),
      mul(d, two),
    ],
    h: [
      full ? h : mul(h, two),
      rad(1, Math.round(val(r) ** 2 + val(d) ** 2)),
      add(r, neg(d)),
      mul(chord, two),
    ],
  }[kind];
  return {
    difficulty: "기본",
    content: `그림의 원 $O$에서 $x$의 값을 구하시오.`,
    ...choices(ans, wrong),
    solution: [
      `중심 $O$에서 $\\overline{AB}$에 내린 수선의 발을 $M$이라 하면 ${M(`${AM}=\\overline{BM}`)}이다.`,
      ...(kind === "h"
        ? []
        : [
            full
              ? `${M(`${AM}=\\dfrac{1}{2}\\times ${tex(chord)}=${tex(h)}`)}이다.`
              : `그림에서 ${M(`\\overline{BM}=${tex(h)}`)}이므로 ${M(`${AM}=${tex(h)}`)}이다.`,
          ]),
      `직각삼각형 $OAM$에서 피타고라스 정리에 의하여 ${find}`,
      ...(kind === "h"
        ? [
            full
              ? `따라서 ${M(`x=2${AM}=${tex(ans)}`)}이다.`
              : `따라서 ${M(`x=\\overline{BM}=${AM}=${tex(ans)}`)}이다.`,
          ]
        : []),
    ].join("\n"),
    facts: { r: val(r), d: val(d), h: val(h), answer: val(ans) },
    figureSpec: figure({
      pts: {
        O: [0, 0],
        A: polar(phi - g),
        B: polar(phi + g),
        M: polar(phi, ratio),
      },
      circle: { r: 1 },
      size: [200, 200],
      segs: ["AB", "OM", "OA"],
      names: "OAB",
      angles: { r_M: square("O", "M", "B") },
      dims: {
        d_r: dim("O", "A", text(r, kind === "r"), {
          side: "left",
          cross: true,
          bow: 0.16,
        }),
        d_d: dim("O", "M", text(d, kind === "d"), {
          side: "right",
          cross: true,
          bow: 0.2,
        }),
        d_h: full
          ? dim("A", "B", text(chord, kind === "h"), {
              side: "left",
              cross: true,
              bow: 0.1,
            })
          : dim("M", "B", text(chord, kind === "h"), {
              side: "left",
              cross: true,
              bow: 0.14,
            }),
      },
    }),
  };
}

/** M3-057 — 거리가 같은(또는 길이가 같은) 두 현. */
function equalChords(rng: Rng): MidGapBody {
  const { r, d, h } = pick(rng, CHORDS.r);
  const form = pick(rng, ["chord", "half", "distance"] as const);
  const D = tex(d) + CM;
  const H = tex(h) + CM;
  const AB = tex(mul(h, rad(2))) + CM;
  const end = pick(rng, form === "distance" ? ["A", "B"] : ["C", "D"]);
  const turn = pick(rng, [0, 0, 20, -20, 180]);
  const g = (Math.acos(val(d) / val(r)) * 180) / Math.PI;
  const [p1, p2] = [160 + turn, 20 + turn];
  const given = {
    chord: `${M(`${ol("AB")}=${AB}`)}, ${M(`\\overline{ON}=${D}`)}이고 $\\overline{OM}=\\overline{ON}$`,
    half: `$\\overline{OM}=\\overline{ON}$이고 ${M(`\\overline{ON}=${D}`)}, ${M(`\\overline{AM}=${H}`)}`,
    distance: `$\\overline{AB}=\\overline{CD}$이고 ${M(`\\overline{OM}=${D}`)}, ${M(`\\overline{CN}=${H}`)}`,
  }[form];
  const T = form === "distance" ? "M" : "N";
  const leg = `\\overline{${end}${T}}`;
  return {
    difficulty: "응용",
    content: `그림과 같이 원 $O$의 중심에서 두 현 $AB$, $CD$에 내린 수선의 발을 각각 $M$, $N$이라 하자. ${given}일 때, ${M(`\\overline{O${end}}`)}의 길이를 구하시오.`,
    ...choices(
      r,
      [
        rad(1, Math.round(val(d) ** 2 + 4 * val(h) ** 2)),
        add(d, h),
        mul(h, rad(2)),
      ],
      CM,
    ),
    solution: [
      form === "distance"
        ? `원의 중심에서 현에 내린 수선은 현을 이등분하므로 ${M(`\\overline{CD}=2\\overline{CN}=${AB}`)}이다.`
        : `$\\overline{OM}=\\overline{ON}$이므로 원의 중심에서 같은 거리에 있는 두 현의 길이는 같다.`,
      form === "distance"
        ? `$\\overline{AB}=\\overline{CD}$이므로 ${M(`${leg}=\\dfrac{1}{2}\\overline{AB}=${H}`)}이다.`
        : form === "chord"
          ? `${M(`\\overline{CD}=\\overline{AB}=${AB}`)}이고, 중심에서 현에 내린 수선은 현을 이등분하므로 ${M(`${leg}=${H}`)}이다.`
          : `중심에서 현에 내린 수선은 현을 이등분하므로 ${M(`${leg}=\\overline{AM}=${H}`)}이다.`,
      `$\\triangle O${[end, T].sort().join("")}$에서 ${M(`\\angle O${T}${end}=90^\\circ`)}이므로 피타고라스 정리를 쓸 수 있다.`,
      `따라서 ${M(`\\overline{O${end}}=\\sqrt{${tex(d)}^2+${tex(h)}^2}=${tex(r)}${CM}`)}이다.`,
    ].join("\n"),
    facts: { d: val(d), h: val(h), answer: val(r) },
    figureSpec: figure({
      pts: {
        O: [0, 0],
        A: polar(p1 - g),
        B: polar(p1 + g),
        C: polar(p2 + g),
        D: polar(p2 - g),
        M: polar(p1, val(d) / val(r)),
        N: polar(p2, val(d) / val(r)),
      },
      circle: { r: 1 },
      size: [165, 165],
      segs: ["AB", "CD", "OM", "ON", `O${end}`],
      names: "OABCDMN",
      angles: { r_M: square("O", "M", "B"), r_N: square("O", "N", "D") },
    }),
  };
}

// ── 원의 접선 ────────────────────────────────────────────────────────

/** M3-011 — 두 접선이 이루는 각과 접점을 이은 현. */
function tangentChordAngle(rng: Rng): MidGapBody {
  const form = pick(rng, ["base", "center", "back"] as const);
  // 38° 를 넘으면 점 P 와 원 사이가 좁고, 27° 보다 작으면 두 반직선 OA, AB 사이가 좁아 각을 못 적는다.
  const half = intBetween(rng, form === "base" ? 20 : 27, 38);
  const p = 2 * half;
  const base = 90 - half;
  const V = pick(rng, ["A", "B"]);
  const W = V === "A" ? "B" : "A";
  const phi = pick(rng, [0, 180, 90, 270, 0, 180]);
  const PVW = an("P", V, W);
  const OVW = an("O", V, W);
  const ans = { base, center: half, back: p }[form];
  const shown =
    form === "back" ? `${OVW}=${deg(half)}` : `\\angle APB=${deg(p)}`;
  const ask = { base: PVW, center: OVW, back: "\\angle APB" }[form];
  const equal =
    "$\\overline{PA}=\\overline{PB}$이므로 $\\triangle PAB$는 이등변삼각형이다.";
  const right = `접선은 접점을 지나는 반지름과 수직이므로 ${M(`\\angle O${V}P=90^\\circ`)}이다.`;
  return {
    difficulty: form === "base" ? "기본" : "응용",
    content: `그림에서 두 점 $A$, $B$는 점 $P$에서 원 $O$에 그은 두 접선의 접점이다. ${M(shown)}일 때, ${M(ask)}의 크기를 구하시오.`,
    ...angleChoices(
      ans,
      {
        base: [90 - p > 0 ? 90 - p : 180 - p, half, p, 180 - p],
        center: [base, p, 90 - p, 180 - p],
        back: [half, 90 - half, 180 - p, 90 - p],
      }[form],
    ),
    solution: {
      base: [
        "원 밖의 한 점에서 그은 두 접선의 길이는 같다.",
        equal,
        `따라서 ${M(`${PVW}=\\dfrac{1}{2}\\times(${deg(180)}-${deg(p)})=${deg(base)}`)}이다.`,
      ],
      center: [
        "원 밖의 한 점에서 그은 두 접선의 길이는 같다.",
        equal,
        `밑각의 크기는 ${M(`${PVW}=\\dfrac{1}{2}\\times(${deg(180)}-${deg(p)})=${deg(base)}`)}이다.`,
        right,
        `따라서 ${M(`${OVW}=${deg(90)}-${deg(base)}=${deg(half)}`)}이다.`,
      ],
      back: [
        right,
        `${M(`${PVW}=${deg(90)}-${deg(half)}=${deg(base)}`)}이다.`,
        equal,
        `따라서 ${M(`\\angle APB=${deg(180)}-2\\times ${deg(base)}=${deg(p)}`)}이다.`,
      ],
    }[form].join("\n"),
    facts: { p, answer: ans },
    figureSpec: figure({
      pts: {
        O: [0, 0],
        A: polar(phi + (90 - half)),
        B: polar(phi - (90 - half)),
        P: polar(phi, 1 / Math.sin((half * Math.PI) / 180)),
      },
      circle: { r: 1 },
      size: [235, 245],
      segs: ["PA", "PB", "AB", ...(form === "base" ? [] : [`O${V}`])],
      names: "OABP",
      angles:
        form === "back"
          ? { a: mark("O", V, W, `${half}°`), x: mark("A", "P", "B", "x") }
          : {
              a: mark("A", "P", "B", `${p}°`),
              x: mark(form === "base" ? "P" : "O", V, W, "x"),
            },
    }),
  };
}

/** M3-012 — 반원의 세 접선. */
function semicircleTangents(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const r = intBetween(rng, 3, 20);
    const known = intBetween(rng, 2, 40);
    const x = q(r * r, known);
    // 접선이 반지름이나 지름과 같으면 준 수를 그대로 적어도 맞는다.
    if (x.d > 2 || known === r || known === 2 * r || 2 * known === r)
      return null;
    const big = Math.max(known, qValue(x));
    const small = Math.min(known, qValue(x));
    if (big / (2 * r) > 1.35 || small / (2 * r) < 0.16) return null;
    const left = rng() < 0.5; // 아는 접선이 AD 쪽인가
    const [K, KE, Y] = left ? ["AD", "DE", "BC"] : ["BC", "CE", "AD"];
    const YE = left ? "CE" : "DE";
    const form = pick(rng, ["side", "touch", "whole"] as const);
    const X = rad(x);
    const R = rad(r);
    const ans = form === "whole" ? add(X, rad(known)) : X;
    const taller = known > qValue(x);
    // 짧은 접선의 위 끝에서 긴 접선에 수선을 긋는다.
    const from = taller === left ? "C" : "D";
    const onto = taller === left ? "AD" : "BC";
    const top = taller === left ? "D" : "C";
    const diff = taller ? `${known}-x` : `x-${known}`;
    const a = left ? known : qValue(x);
    const b = left ? qValue(x) : known;
    const target = form === "whole" ? "CD" : Y;
    const C: XY = [r, b];
    const D: XY = [-r, a];
    return {
      difficulty: "심화하",
      content: `그림에서 $\\overline{AD}$, $\\overline{BC}$, $\\overline{CD}$는 지름이 $\\overline{AB}$인 반원 $O$의 접선이고, 세 점 $A$, $B$, $E$는 그 접점이다. ${M(`\\overline{AB}=${2 * r}${CM}`)}, ${M(`${ol(form === "touch" ? KE : K)}=${known}${CM}`)}일 때, ${M(ol(target))}의 길이를 구하시오.`,
      ...choices(
        ans,
        form === "whole"
          ? [
              X,
              rad(2 * r),
              add(rad(known), R),
              add(rad(known), rad(2 * r)),
              mul(X, rad(2)),
            ]
          : [
              add(X, rad(known)),
              R,
              mul(X, rad(2)),
              mul(X, rad(4)),
              add(X, rad(1)),
              rad(q(r, 2)),
            ],
        CM,
      ),
      solution: [
        `원 밖의 한 점에서 그은 두 접선의 길이는 같으므로 ${M(`${ol(form === "touch" ? K : KE)}=${ol(form === "touch" ? KE : K)}=${known}${CM}`)}이다.`,
        `${M(`${ol(Y)}=${ol(YE)}=x${CM}`)}라 하면 ${M(`\\overline{CD}=(${known}+x)${CM}`)}이다.`,
        `점 ${M(from)}에서 ${M(ol(onto))}에 내린 수선의 발을 $H$라 하면 ${M(`\\overline{${from}H}=\\overline{AB}=${2 * r}${CM}`)}, ${M(`\\overline{${top}H}=(${diff})${CM}`)}이다.`,
        `직각삼각형 $CDH$에서 ${M(`(${known}+x)^2=(${diff})^2+${2 * r}^2`)}이므로 ${M(`${4 * known}x=${4 * r * r}`)}, ${M(`x=${tex(X)}`)}이다.`,
        form === "whole"
          ? `따라서 ${M(`\\overline{CD}=${known}+${tex(X)}=${tex(ans)}${CM}`)}이다.`
          : `따라서 ${M(`${ol(Y)}=${tex(X)}${CM}`)}이다.`,
      ].join("\n"),
      facts: { r, known, answer: val(ans) },
      figureSpec: figure({
        pts: {
          O: [0, 0],
          A: [-r, 0],
          B: [r, 0],
          C,
          D,
          E: plus(D, [C[0] - D[0], C[1] - D[1]], a / (a + b)),
        },
        circle: { r, draw: false },
        size: [185, 170],
        segs: ["AB", "AD", "BC", "CD"],
        names: "OABCDE",
        rest: {
          arcs: { half: { circle: "c", from: "B", to: "A", dir: "ccw" } },
        },
      }),
    };
  });
}

/** M3-037 — 내접원의 접선 길이를 옮겨 나머지 변을 구한다. */
function incircleSides(rng: Rng): MidGapBody {
  return attempt(400, () => {
    const [P, Q, R] = shuffle(rng, ["A", "B", "C"]) as [string, string, string];
    const [p, qq, r] = [0, 0, 0].map(() => intBetween(rng, 2, 10)) as [
      number,
      number,
      number,
    ];
    if (new Set([p, qq, r]).size < 3) return null;
    const sides = [p + qq, qq + r, p + r];
    if (Math.max(...sides) > 1.7 * Math.min(...sides)) return null;
    // 접점의 이름: D 는 AB, E 는 BC, F 는 CA 위.
    const touch = (s: string, t: string) =>
      ({ AB: "D", BC: "E", AC: "F" })[
        [s, t].sort().join("") as "AB" | "BC" | "AC"
      ];
    const [pq, qr, pr] = [touch(P, Q), touch(Q, R), touch(P, R)];
    const form = pick(rng, ["two", "chain"] as const);
    // two: PQ · Q 쪽 접선 · QR 을 주고 PR.  chain: PQ · P 쪽 접선 · R 쪽 접선을 주고 QR.
    const seen = form === "two" ? [p + qq, qq, qq + r] : [p + qq, p, r];
    const ans = form === "two" ? p + r : qq + r;
    if (new Set([...seen, ans]).size < 4) return null;
    const cm = (n: number) => `${n}${CM}`;
    const e = (a: string, b: string) => `\\overline{${a}${b}}`;
    const inr = Math.sqrt((p * qq * r) / (p + qq + r));
    const ang = (t: number) => (2 * Math.atan(inr / t) * 180) / Math.PI;
    // 중심에서 본 접점의 방향: Q–R 변이 아래.
    const down = 270;
    const dPQ = down - (180 - ang(qq));
    const dPR = down + (180 - ang(r));
    const corner = (t: number, dir: number): XY =>
      polar(dir, Math.hypot(inr, t));
    const pts: Record<string, XY> = {
      O: [0, 0],
      [qr]: polar(down, inr),
      [pq]: polar(dPQ, inr),
      [pr]: polar(dPR, inr),
      [Q]: corner(qq, down - (180 - ang(qq)) / 2),
      [R]: corner(r, down + (180 - ang(r)) / 2),
      [P]: corner(p, dPQ - (180 - ang(p)) / 2),
    };
    const given =
      form === "two"
        ? [
            `${ol(P + Q)}=${cm(p + qq)}`,
            `${e(Q, rng() < 0.5 ? pq : qr)}=${cm(qq)}`,
            `${ol(Q + R)}=${cm(qq + r)}`,
          ]
        : [
            `${ol(P + Q)}=${cm(p + qq)}`,
            `${e(P, rng() < 0.5 ? pq : pr)}=${cm(p)}`,
            `${e(R, rng() < 0.5 ? pr : qr)}=${cm(r)}`,
          ];
    const target = ol(form === "two" ? P + R : Q + R);
    return {
      difficulty: "응용",
      content: `그림에서 원 $O$는 $\\triangle ABC$의 내접원이고, 세 점 $D$, $E$, $F$는 그 접점이다. ${given.map(M).join(", ")}일 때, ${M(target)}의 길이를 구하시오.`,
      ...choices(
        rad(ans),
        [
          rad(form === "two" ? p + qq : p + r),
          rad(form === "two" ? qq + r : p + qq),
          rad(ans + 1),
          rad(ans - 1),
          rad(ans + 2),
          rad(ans - 2),
        ],
        CM,
      ),
      solution: (form === "two"
        ? [
            `원 밖의 한 점에서 그은 두 접선의 길이는 같으므로 ${M(`${e(Q, pq)}=${e(Q, qr)}=${cm(qq)}`)}이다.`,
            `${M(`${e(P, pr)}=${e(P, pq)}=${p + qq}-${qq}=${cm(p)}`)}이다.`,
            `${M(`${e(R, pr)}=${e(R, qr)}=${qq + r}-${qq}=${cm(r)}`)}이다.`,
            `따라서 ${M(`${target}=${e(P, pr)}+${e(R, pr)}=${p}+${r}=${cm(ans)}`)}이다.`,
          ]
        : [
            `원 밖의 한 점에서 그은 두 접선의 길이는 같으므로 ${M(`${e(P, pq)}=${e(P, pr)}=${cm(p)}`)}이다.`,
            `${M(`${e(Q, qr)}=${e(Q, pq)}=${p + qq}-${p}=${cm(qq)}`)}이다.`,
            `${M(`${e(R, qr)}=${e(R, pr)}=${cm(r)}`)}이다.`,
            `따라서 ${M(`${target}=${e(Q, qr)}+${e(R, qr)}=${qq}+${r}=${cm(ans)}`)}이다.`,
          ]
      ).join("\n"),
      facts: { p, q: qq, r, answer: ans },
      figureSpec: figure({
        pts,
        circle: { r: inr },
        segs: [P + Q, Q + R, P + R],
        names: "OABCDEF",
        // 접점의 이름은 삼각형 밖 — 원 안에 들면 중심의 이름과 붙는다.
        sides: { [qr]: down, [pq]: dPQ, [pr]: dPR },
      }),
    };
  });
}

// ── 원주각 ───────────────────────────────────────────────────────────

/** M3-056 — 지름에 대한 원주각과 같은 호에 대한 원주각. */
function diameterAngles(rng: Rng): MidGapBody {
  if (rng() < 0.5) {
    const a = intBetween(rng, 24, 66);
    const back = rng() < 0.4;
    const ans = 90 - a;
    if (ans === a) return diameterAngles(rng);
    // A(왼쪽)–C(오른쪽) 지름, D 는 위(호 AD = 2∠ACD), B 는 아래.
    const c = back ? ans : a;
    const D = 180 - 2 * c;
    const B = attempt(60, () => {
      const v = -intBetween(rng, 50, 130);
      // 현 BD 가 중심에 바싹 붙으면 AC 와 만나는 점이 중심으로 보인다.
      return Math.abs(v + 180 - D) < 24 ? null : v;
    });
    const [shown, ask] = back ? ["DBC", "ACD"] : ["ACD", "DBC"];
    const angles = {
      a: mark("A", "C", "D", back ? "x" : `${a}°`),
      b: mark("D", "B", "C", back ? `${a}°` : "x"),
    };
    return {
      difficulty: "응용",
      content: `그림에서 $\\overline{AC}$는 원 $O$의 지름이고 ${M(`\\angle ${shown}=${deg(a)}`)}일 때, ${M(`\\angle ${ask}`)}의 크기를 구하시오.`,
      ...angleChoices(
        ans,
        [a, 2 * a, 180 - 2 * a, 90 - a / 2].filter(Number.isInteger),
      ),
      solution: (back
        ? [
            "$\\overline{AD}$를 그으면 한 호에 대한 원주각의 크기는 같다.",
            `호 $CD$에 대한 원주각이므로 ${M(`\\angle DAC=\\angle DBC=${deg(a)}`)}이다.`,
            "$\\overline{AC}$가 지름이므로 $\\angle ADC=90^\\circ$이다.",
            `$\\triangle ACD$에서 ${M(`\\angle ACD=${deg(180)}-(${deg(90)}+${deg(a)})=${deg(ans)}`)}이다.`,
          ]
        : [
            "$\\overline{AD}$를 그으면 $\\overline{AC}$가 지름이므로 $\\angle ADC=90^\\circ$이다.",
            `$\\triangle ACD$에서 ${M(`\\angle DAC=${deg(180)}-(${deg(90)}+${deg(a)})=${deg(ans)}`)}이다.`,
            "$\\angle DAC$와 $\\angle DBC$는 모두 호 $CD$에 대한 원주각이므로 크기가 같다.",
            `따라서 ${M(`\\angle DBC=${deg(ans)}`)}이다.`,
          ]
      ).join("\n"),
      facts: { a, answer: ans },
      figureSpec: figure({
        pts: {
          O: [0, 0],
          A: polar(180),
          C: polar(0),
          D: polar(D),
          B: polar(B),
        },
        circle: { r: 1 },
        size: [195, 195],
        segs: ["AC", "CD", "BD", "BC"],
        names: "OABCD",
        angles,
      }),
    };
  }
  const [p, s] = attempt(200, () => {
    const u = intBetween(rng, 38, 72);
    const v = intBetween(rng, 18, 42);
    // 합이 90° 에 가까우면 점 P 와 중심의 이름이 붙는다.
    return Math.abs(u - v) < 10 || Math.abs(u + v - 90) < 15 ? null : [u, v];
  }) as [number, number];
  const acd = 90 - p;
  const apc = 180 - s - acd;
  const other = rng() < 0.4; // ∠BPC 를 묻는다
  const ans = other ? 180 - apc : apc;
  // A(왼쪽)–B(오른쪽) 지름, C 는 위(호 BC = 2∠CDB), D 는 아래(호 BD = 2∠BCD).
  const C = polar(2 * s);
  const D = polar(-2 * p);
  const t = C[1] / (C[1] - D[1]);
  return {
    difficulty: "심화하",
    content: `그림에서 $\\overline{AB}$는 원 $O$의 지름이고 점 $P$는 두 현 $AB$, $CD$의 교점이다. ${M(`\\angle BCD=${deg(p)}`)}, ${M(`\\angle CDB=${deg(s)}`)}일 때, ${M(other ? "\\angle BPC" : "\\angle APC")}의 크기를 구하시오.`,
    ...angleChoices(ans, [180 - ans, p + s, 180 - p - s, 90 + s, 180 - p]),
    solution: [
      "$\\overline{AC}$를 그으면 $\\overline{AB}$가 지름이므로 $\\angle ACB=90^\\circ$이다.",
      `따라서 ${M(`\\angle ACD=${deg(90)}-${deg(p)}=${deg(acd)}`)}이다.`,
      `호 $BC$에 대한 원주각의 크기는 같으므로 ${M(`\\angle CAB=\\angle CDB=${deg(s)}`)}이다.`,
      other
        ? `$\\triangle ACP$에서 한 외각의 크기는 이웃하지 않는 두 내각의 크기의 합과 같으므로 ${M(`\\angle BPC=${deg(s)}+${deg(acd)}=${deg(ans)}`)}이다.`
        : `$\\triangle ACP$에서 ${M(`\\angle APC=${deg(180)}-(${deg(s)}+${deg(acd)})=${deg(ans)}`)}이다.`,
    ].join("\n"),
    facts: { p, s, answer: ans },
    figureSpec: figure({
      pts: {
        O: [0, 0],
        A: polar(180),
        B: polar(0),
        C,
        D,
        P: [C[0] + (D[0] - C[0]) * t, 0],
      },
      circle: { r: 1 },
      size: [200, 200],
      segs: ["AB", "CD", "BC", "BD"],
      names: "OABCDP",
      angles: {
        a: mark("B", "C", "D", `${p}°`),
        b: mark("C", "D", "B", `${s}°`),
        x: mark(other ? "B" : "A", "P", "C", "x"),
      },
    }),
  };
}

/** M3-028 — 삼각형의 나머지 각을 구해 내접사각형의 대각으로 잇는다. */
function triangleToQuad(rng: Rng): MidGapBody {
  const form = pick(rng, ["diagonal", "outer", "extend"] as const);
  const sum180 =
    "원에 내접하는 사각형에서 마주 보는 두 각의 크기의 합은 $180^\\circ$이다.";
  if (form === "extend") {
    const { b, e, d0 } = attempt(300, () => {
      const b = intBetween(rng, 55, 85);
      const e = intBetween(rng, 24, 44);
      const c = 180 - b - e;
      const d0 = intBetween(rng, 50, 80);
      const [al, ga2] = [2 * c - d0, 2 * b - d0];
      // 변 AB 가 짧으면 두 점 A, B 의 각의 크기가 겹쳐 ∠B 의 값이 점 A 옆으로 밀린다.
      if (c < 50 || al < 80 || ga2 < 35 || c === b) return null;
      // E 가 멀면 원이 작아진다 — 그때는 AB 가 더 길어야 한다.
      return e < 30 && al < 95 ? null : { b, e, d0 };
    });
    const c = 180 - b - e;
    const ans = 180 - c;
    const A = 90 + d0 / 2;
    const B = A + 2 * c - d0;
    const D = 90 - d0 / 2;
    const C = D - (2 * b - d0);
    const [pa, pb, pc, pd] = [A, B, C, D].map((v) => polar(v)) as [
      XY,
      XY,
      XY,
      XY,
    ];
    const u: XY = plus(pa, pb, -1);
    const v: XY = plus(pd, pc, -1);
    const k =
      ((pc[0] - pb[0]) * v[1] - (pc[1] - pb[1]) * v[0]) /
      (u[0] * v[1] - u[1] * v[0]);
    return {
      difficulty: "응용",
      content: `그림과 같이 원에 내접하는 사각형 $ABCD$에서 두 변 $AB$, $CD$의 연장선의 교점을 $E$라 하자. ${M(`\\angle ABC=${deg(b)}`)}, ${M(`\\angle BEC=${deg(e)}`)}일 때, ${M("\\angle BAD")}의 크기를 구하시오.`,
      ...angleChoices(ans, [c, 180 - b, 180 - e, 90 + e]),
      solution: [
        `$\\triangle BCE$에서 ${M(`\\angle BCE=${deg(180)}-(${deg(b)}+${deg(e)})=${deg(c)}`)}이다.`,
        sum180,
        `$\\angle BAD$와 $\\angle BCD$는 마주 보는 각이므로 ${M(`\\angle BAD=${deg(180)}-${deg(c)}=${deg(ans)}`)}이다.`,
      ].join("\n"),
      facts: { b, e, answer: ans },
      figureSpec: figure({
        pts: { O: [0, 0], A: pa, B: pb, C: pc, D: pd, E: plus(pb, u, k) },
        circle: { r: 1 },
        size: [200, 215],
        segs: ["BE", "CE", "BC", "AD"],
        names: "ABCDE",
        angles: {
          b: mark("A", "B", "C", `${b}°`),
          e: mark("B", "E", "C", `${e}°`),
          x: mark("B", "A", "D", "x"),
        },
      }),
    };
  }
  const { a, b } = attempt(300, () => {
    // 더 좁으면 각의 크기가 원 밖으로 밀려나 원과 겹친다.
    const a = intBetween(rng, 34, 62);
    const b = intBetween(rng, 34, 62);
    return a === b || Math.abs(a + b - 90) < 3 || a + b > 112 || a + b < 66
      ? null
      : { a, b };
  });
  const A = 180 - a - b;
  const outer = form === "outer";
  const ans = outer ? A : 180 - A;
  // 호 AD = 2∠ABD, 호 AB = 2∠ADB. C 는 나머지 호 위.
  const pa = outer ? 115 : pick(rng, [90, 110, 70]);
  const B = pa + 2 * b;
  const D = pa - 2 * a;
  const C = B + 2 * A * (outer ? 0.62 : pick(rng, [0.4, 0.5, 0.6]));
  const pts: Record<string, XY> = {
    O: [0, 0],
    A: polar(pa),
    B: polar(B),
    C: polar(C),
    D: polar(D),
  };
  if (outer) {
    const dir = plus(pts.C!, pts.B!, -1);
    pts.E = plus(pts.C!, dir, 0.75 / Math.hypot(...dir));
  }
  return {
    difficulty: "응용",
    content: `그림과 같이 사각형 $ABCD$가 원에 내접하고 ${M(`\\angle ABD=${deg(a)}`)}, ${M(`\\angle ADB=${deg(b)}`)}이다. ${outer ? "$\\overline{BC}$를 점 $C$ 쪽으로 연장한 선 위에 점 $E$를 잡을 때, " : ""}${M(outer ? "\\angle DCE" : "\\angle BCD")}의 크기를 구하시오.`,
    ...angleChoices(ans, [180 - ans, 180 - a, 180 - b, 90 + a - b]),
    solution: [
      `$\\triangle ABD$에서 ${M(`\\angle BAD=${deg(180)}-(${deg(a)}+${deg(b)})=${deg(A)}`)}이다.`,
      sum180,
      ...(outer
        ? [
            `${M(`\\angle BCD=${deg(180)}-${deg(A)}=${deg(180 - A)}`)}이다.`,
            `세 점 $B$, $C$, $E$가 한 직선 위에 있으므로 ${M(`\\angle DCE=${deg(180)}-${deg(180 - A)}=${deg(ans)}`)}이다.`,
          ]
        : [
            `$\\angle BAD$와 $\\angle BCD$는 마주 보는 각이므로 ${M(`\\angle BCD=${deg(180)}-${deg(A)}=${deg(ans)}`)}이다.`,
          ]),
    ].join("\n"),
    facts: { a, b, answer: ans },
    figureSpec: figure({
      pts,
      circle: { r: 1 },
      size: outer ? [245, 215] : [200, 200],
      segs: ["AB", outer ? "BE" : "BC", "CD", "AD", "BD"],
      names: outer ? "ABCDE" : "ABCD",
      angles: {
        a: mark("A", "B", "D", `${a}°`),
        b: mark("A", "D", "B", `${b}°`),
        x: outer ? mark("D", "C", "E", "x") : mark("B", "C", "D", "x"),
      },
    }),
  };
}

// ── 대푯값과 산포도 ──────────────────────────────────────────────────

const total = (xs: readonly number[]) => xs.reduce((a, b) => a + b, 0);
const devSum = (xs: readonly number[], m: number) =>
  total(xs.map((x) => (x - m) ** 2));

/** M3-071 — 모르는 변량의 합과 제곱의 합을 옮겨 새 자료의 표준편차를 구한다. */
function changedData(rng: Rng): MidGapBody {
  return attempt(60000, () => {
    const n = pick(rng, [4, 5, 5, 6]);
    const k = n === 4 ? 2 : pick(rng, [2, 3]);
    const draw = (c: number) =>
      Array.from({ length: c }, () => intBetween(rng, 1, 16));
    const hidden = draw(k);
    const old = draw(n - k);
    const next = draw(n - k);
    const m1 = total([...hidden, ...old]) / n;
    const m2 = total([...hidden, ...next]) / n;
    if (!Number.isInteger(m1) || !Number.isInteger(m2) || m1 < 2 || m2 < 2)
      return null;
    const v1 = devSum([...hidden, ...old], m1) / n;
    const v2 = devSum([...hidden, ...next], m2) / n;
    if (!Number.isInteger(v1) || !Number.isInteger(v2)) return null;
    if (v1 < 2 || v2 < 2 || v1 > 30 || v2 > 30 || v1 === v2) return null;
    if (new Set(hidden).size < k || old.some((x) => next.includes(x)))
      return null;
    const names = ["x", "y", "z"].slice(0, k);
    const list = (xs: readonly number[]) => [...names, ...xs].map(M).join(", ");
    const S = total(hidden);
    const T = devSum(hidden, 0);
    const sumTex = names.join("+");
    const sqTex = names.map((v) => `${v}^2`).join("+");
    const devTex = (m: number) => names.map((v) => `(${v}-${m})^2`).join("+");
    const rest1 = devSum(old, m1);
    const rest2 = devSum(next, m2);
    if (rest1 === 0 || rest2 === 0) return null; // 아는 변량이 모두 평균이면 싱겁다
    const std = rad(1, v2);
    const moved = T - 2 * m2 * S + k * m2 * m2;
    return {
      difficulty: "심화하",
      content: `${M(n)}개의 자료 ${list(old)}의 평균이 ${M(m1)}이고 분산이 ${M(v1)}일 때, ${M(n)}개의 자료 ${list(next)}의 표준편차를 구하시오.`,
      ...choices(std, [
        rad(v2),
        rad(1, v1),
        rad(1, v2 + 1),
        rad(1, Math.max(1, v2 - 1)),
        rad(1, n * v2),
      ]),
      solution: [
        `첫째 자료의 평균이 ${M(m1)}이므로 ${M(`${sumTex}+${total(old)}=${n * m1}`)}, 즉 ${M(`${sumTex}=${S}`)}이다.`,
        `분산이 ${M(v1)}이므로 편차의 제곱의 합은 ${M(n * v1)}이고, ${M(`${devTex(m1)}=${n * v1}-${rest1}=${n * v1 - rest1}`)}이다.`,
        `이 식을 전개하면 ${M(`(${sqTex})-${2 * m1}(${sumTex})+${k * m1 * m1}=${n * v1 - rest1}`)}이므로 ${M(`${sqTex}=${T}`)}이다.`,
        `둘째 자료의 평균은 ${M(`\\dfrac{${S}+${total(next)}}{${n}}=${m2}`)}이다.`,
        `둘째 자료에서 ${M(`${devTex(m2)}=${T}-${2 * m2}\\times ${S}+${k * m2 * m2}=${moved}`)}이므로 분산은 ${M(`\\dfrac{${moved}+${rest2}}{${n}}=${v2}`)}이다.`,
        `따라서 표준편차는 ${M(v2 === val(std) ** 2 && std.has(1) ? `\\sqrt{${v2}}=${tex(std)}` : tex(std))}이다.`,
      ].join("\n"),
      facts: { n, k, m1, v1, m2, v2, answer: val(std) },
    };
  });
}

const g3 = (
  section: string,
  id: string,
  title: string,
  make: (rng: Rng) => MidGapBody,
) => midGapEntry("중3", section, id, title, make);

export const GAP2_MID_D: TypeEntry[] = [
  g3(
    "삼각비의 활용",
    "M3-004",
    "특수각 삼각형에서 변의 길이 구하기",
    sumOfTwoPieces,
  ),
  g3(
    "원의 접선",
    "M3-011",
    "두 접선과 접점을 이은 현이 이루는 각",
    tangentChordAngle,
  ),
  g3(
    "원의 접선",
    "M3-012",
    "반원의 세 접선에서 선분 길이 구하기",
    semicircleTangents,
  ),
  g3("삼각비의 값", "M3-015", "특수각 삼각비의 덧셈·곱셈 혼합 계산", (rng) =>
    mixed(rng, false),
  ),
  g3(
    "원과 현",
    "M3-020",
    "원 그림에서 현과 관련된 길이 구하기",
    chordFromFigure,
  ),
  g3(
    "삼각비의 뜻",
    "M3-025",
    "변 위의 점에서 내린 수선과 닮음의 삼각비",
    footRatio,
  ),
  g3("삼각비의 값", "M3-027", "0도·90도를 섞은 삼각비 혼합 계산", (rng) =>
    mixed(rng, true),
  ),
  g3(
    "원주각의 활용",
    "M3-028",
    "원에서 각의 크기 구하기 여러 유형",
    triangleToQuad,
  ),
  g3(
    "원의 접선",
    "M3-037",
    "내접원의 접선 길이로 변의 길이 구하기",
    incircleSides,
  ),
  g3(
    "삼각비의 활용",
    "M3-052",
    "수선으로 나눈 삼각형의 길이 구하기",
    pieceOfBase,
  ),
  g3(
    "삼각비의 값",
    "M3-053",
    "이어 붙인 직각삼각형의 특수각 길이",
    chainedRight,
  ),
  g3(
    "원주각",
    "M3-056",
    "지름에 대한 원주각과 다른 원주각의 활용",
    diameterAngles,
  ),
  g3("원과 현", "M3-057", "중심에서 같은 거리에 있는 두 현", equalChords),
  g3(
    "삼각비의 활용",
    "M3-067",
    "접은 직사각형 종이의 삼각형과 삼각비",
    foldedStrip,
  ),
  g3(
    "대푯값과 산포도",
    "M3-071",
    "평균·분산으로 바뀐 자료의 표준편차 구하기",
    changedData,
  ),
];
