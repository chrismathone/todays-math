/**
 * HC20105 «직선의 방정식»의 유형들이 함께 쓰는 작은 함수. 공용 틀(`families/high/*`)을 고치지 않고 이 차시 안에만 둔다.
 *
 * - 글: 분수 · 점의 좌표 · 점 이름(교정이 `\mathrm` 으로 바꾸므로 처음부터 그렇게 적는다) · 직선의 식.
 * - 같은 수 열쇠: 점의 배치를 원점을 고정한 대칭 여덟(축 대칭 · x↔y · 90° 회전)과 배수, 고를 때는 평행이동까지 지운 «표준 꼴».
 * - 뒤 차시 낱말 거름(`later`): 평행 · 수직 조건(HC20107) · 항상 지나는 점(HC20106) · 점과 직선 사이의 거리(HC20108) · 원.
 * - 좌표평면 그림의 점선 · 이름표 규칙: HC20103 `kit.ts` 의 것과 같은 거름(`guides` · `crowded`)을 이 폴더에 옮겨 두었다.
 */
import { E, coef, degree, val } from "../../check";
import { spread } from "../../common1/grid";
import { plot, type Dot, type Pt } from "../../plot";
import { template, type HighCase, type HighSpec } from "../../spec";

/** 인쇄된 칸(정수 · `\dfrac{a}{b}`)의 값 — 검산 쪽 */
export const num = (s: string) => {
  const v = val(E(s));
  return Number(v.n) / Number(v.d);
};
const qn = (v: { n: bigint; d: bigint }) => Number(v.n) / Number(v.d);
/**
 * 풀지 않고 «직선이 가는 쪽»만 보고 지울 때 남는 보기의 수(보기 규칙 가 — 첫 묶음 검토 11 · 12).
 * 보기는 정답과, 오답 목록에서 값이 겹치지 않는 앞의 넷이다(`family.ts` 의 `pickWrong` 과 같은 차례).
 * `keep(v)` 는 «방향만 보면 답이 v 일 수 있다»를 말한다.
 */
export function survivors(item: HighCase, keep: (v: number) => boolean): number {
  const read = (t: unknown) => num(String(t).replace(/\$/g, ""));
  const vals = [read(item.answer)];
  for (const [w] of item.wrong ?? []) {
    if (vals.length === 5) break;
    const v = read(w);
    if (!vals.some((u) => Math.abs(u - v) < 1e-9)) vals.push(v);
  }
  return vals.filter(keep).length;
}
/**
 * 두 수 p, q 를 잇는 직선 위에서 매개변수 λ(λ=0 이면 p, λ=1 이면 q)가 놓인 칸: 0 은 p 쪽 바깥, 1 은 사이, 2 는 q 쪽 바깥.
 * 방향만 보고 지우는 풀이를 흉내 낼 때 쓴다(«사이에 있어야 한다» · «p 보다 작아야 한다»).
 */
export const side = (lambda: number) => (lambda < 0 ? 0 : lambda > 1 ? 2 : 1);
/** 인쇄된 칸(문자 하나의 일차식 `2a-1` · 수 `3`)의 계수 [일차, 상수] — 검산 쪽. 이차 이상이면 던진다. */
export function lin(s: string, letter = "a"): [number, number] {
  const f = E(s);
  if (degree(f, letter) > 1) throw Error(`일차식이 아닙니다: ${s}`);
  return [qn(val(coef(f, letter, 1))), qn(val(coef(f, letter, 0)))];
}
/** 인쇄된 칸(문자 하나의 이차 이하 식)의 계수 [이차, 일차, 상수] — 검산 쪽 */
export function quad(s: string, letter = "a"): [number, number, number] {
  const f = E(s);
  if (degree(f, letter) > 2) throw Error(`이차 이하가 아닙니다: ${s}`);
  return [2, 1, 0].map((e) => qn(val(coef(f, letter, e)))) as [
    number,
    number,
    number,
  ];
}
/** 문자 하나의 일차식 글 `2a-1` · `-a+3` · `a`(계수 0 이면 상수만) */
export const linText = (c1: number, c0: number, letter = "a") =>
  close(c1, 0) ? ft(c0) : `${term(c1, letter, true)}${konst(c0, false)}`;

/** 후보를 고루 섞어 앞의 3,000개만 낸다(HC20103 `kit.ts` 와 같은 길 — 시험의 시간 한도). */
export const pick = <T>(list: readonly T[], salt: string, size = 3000): T[] =>
  spread(list, salt).slice(0, size);
/**
 * 후보가 너무 많아 다 늘어놓을 수 없을 때(세 꼭짓점 · 네 꼭짓점): 소금으로 씨앗을 정한 난수로 `size` 개를 뽑는다.
 * 같은 소금이면 늘 같은 차례다. `draw` 는 목록에서 하나를 고르는 함수를 받아 후보 하나를 만든다.
 */
export function sampled<T>(
  salt: string,
  size: number,
  draw: (one: <U>(list: readonly U[]) => U) => T,
): T[] {
  let h = 2166136261;
  for (const c of salt) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const next = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const one = <U>(list: readonly U[]) => list[Math.floor(next() * list.length)]!;
  return Array.from({ length: size }, () => draw(one));
}

export const gcd = (x: number, y: number): number =>
  y ? gcd(y, x % y) : Math.abs(x);
/** 점 이름 A → `\mathrm{A}`, 선분 AB → `\overline{\mathrm{AB}}` */
export const P = (name: string) => `\\mathrm{${name}}`;
export const seg = (name: string) => `\\overline{\\mathrm{${name}}}`;

/** 분모가 작은 유리수의 분모(정수면 1). 분모 1000 까지 찾는다. */
export function denOf(v: number): number {
  for (let d = 1; d <= 1000; d++)
    if (Math.abs(v * d - Math.round(v * d)) < 1e-9) return d;
  throw Error(`유리수가 아닙니다: ${v}`);
}
/** 수의 글: 정수 그대로, 분수는 `\dfrac{a}{b}`(음수는 앞에 −) */
export function ft(v: number): string {
  const d = denOf(v);
  const u = Math.round(v * d);
  if (d === 1) return `${u}`;
  return `${u < 0 ? "-" : ""}\\dfrac{${Math.abs(u)}}{${d}}`;
}
/** 곱셈 · 덧셈 자리의 수: 음수는 괄호 */
export const wr = (v: number) =>
  v >= 0 ? ft(v) : whole(v) ? `(${ft(v)})` : `\\left(${ft(v)}\\right)`;
/** 더하는 수의 글(부호를 붙인다): `+3` · `-\dfrac{1}{2}` */
export const sg = (v: number) => (v < 0 ? ft(v) : `+${ft(v)}`);
/** 점의 좌표 글 `(x, y)` */
export const xy = (x: number, y: number) => `(${ft(x)}, ${ft(y)})`;
/** 같은 수인가(실수 비교) */
export const close = (a: number, b: number) => Math.abs(a - b) < 1e-9;
/** 정수인가(실수 비교) */
export const whole = (v: number) => close(v, Math.round(v));

/**
 * 일차식 `cx` 의 글. 계수 1 · -1 은 적지 않고, 앞이 아니면 부호를 붙인다. 계수 0 이면 빈 글.
 * `term(-1, "x", true)` → `-x` · `term(2, "y", false)` → `+2y` · `term(0.5, "x", true)` → `\dfrac{1}{2}x`
 */
export function term(c: number, v: string, first: boolean): string {
  if (close(c, 0)) return "";
  const sign = c < 0 ? "-" : first ? "" : "+";
  const a = Math.abs(c);
  return `${sign}${close(a, 1) ? "" : ft(a)}${v}`;
}
/** 괄호 앞의 계수 글: 1 은 빈 글, -1 은 `-` */
export const coefText = (c: number) =>
  close(c, 1) ? "" : close(c, -1) ? "-" : ft(c);
/** `m(x-x₁)` 의 글을 부호를 정리해서: `2(x+1)` · `x-3` · `-(x+4)` · `\dfrac{1}{2}(x-2)` */
export function xPart(m: number, x1: number): string {
  const inner = `x${sg(-x1)}`;
  if (close(m, 1)) return inner;
  if (close(m, -1)) return `-(${inner})`;
  return `${ft(m)}(${inner})`;
}
/** 점 (x₁, y₁) 을 지나고 기울기가 m 인 직선의 글 `y+5=-3(x+1)` */
export const pointLine = (x1: number, y1: number, m: number) =>
  `y${sg(-y1)}=${xPart(m, x1)}`;
/** 상수항의 글(앞이 아니면 부호를 붙인다, 0 이면 빈 글) */
export const konst = (c: number, first: boolean) =>
  close(c, 0) ? (first ? "0" : "") : first ? ft(c) : sg(c);
/** `y=mx+n` 의 글(기울기 0 이면 `y=n`) */
export function slopeForm(m: number, n: number): string {
  const right = `${term(m, "x", true)}${konst(n, close(m, 0))}`;
  return `y=${right}`;
}
/** `ax+by+c=0` 의 글 */
export function general(a: number, b: number, c: number): string {
  const body = `${term(a, "x", true)}${term(b, "y", close(a, 0))}${konst(c, close(a, 0) && close(b, 0))}`;
  return `${body}=0`;
}

/* ── 같은 수 열쇠 ─────────────────────────────────────────────────────── */

/** 정사각형의 대칭 여덟. 둘째 값은 x 와 y 를 맞바꾸는가(축에 붙은 이름 — x절편 · y절편 — 을 바꾼다). */
const SYM: readonly (readonly [(p: Pt) => Pt, boolean])[] = [
  [([x, y]) => [x, y], false],
  [([x, y]) => [-x, y], false],
  [([x, y]) => [x, -y], false],
  [([x, y]) => [-x, -y], false],
  [([x, y]) => [y, x], true],
  [([x, y]) => [-y, x], true],
  [([x, y]) => [y, -x], true],
  [([x, y]) => [-y, -x], true],
];
/**
 * 점의 배치의 표준 꼴. 차례가 뜻이 있는 점의 목록을 대칭 여덟으로 돌려 가장 작은 글을 고른다.
 * - `move`: 첫 점을 원점으로 옮긴다(평행이동을 지움 — 기울기 · 넓이만 묻는 유형).
 * - `scale`: 좌표를 공약수로 나눈다(배수를 지움). 유리수 좌표는 공통분모를 곱해 정수로 만든 뒤 나눈다.
 * - `orders`: 맞바꾸어도 같은 문항이 되는 점의 차례들.
 * - `tag`: 축에 붙은 것(«x절편을 묻는다» 따위)을 적는 글. x ↔ y 를 맞바꾸는 대칭에서는 `swap` 이 바꾼 글을 쓴다.
 */
export function planeKey(
  points: readonly Pt[],
  opt: {
    move?: boolean;
    scale?: boolean;
    orders?: readonly (readonly number[])[];
    tag?: string;
    swap?: string;
  } = {},
): string {
  const orders = opt.orders ?? [points.map((_, i) => i)];
  let best: string | null = null;
  for (const order of orders) {
    const ps = order.map((i) => points[i]);
    for (const [f, swaps] of SYM) {
      let q = ps.map(f);
      if (opt.move) {
        const [ox, oy] = q[0];
        q = q.map(([x, y]): Pt => [x - ox, y - oy]);
      }
      if (opt.scale) {
        const den = q.reduce(
          (d, [x, y]) => {
            const l = (s: number, t: number) => (s * t) / gcd(s, t);
            return l(l(d, denOf(x)), denOf(y));
          },
          1,
        );
        const ints = q.map(([x, y]) => [
          Math.round(x * den),
          Math.round(y * den),
        ]);
        const g = ints.reduce((s, [x, y]) => gcd(gcd(s, x), y), 0) || 1;
        q = ints.map(([x, y]): Pt => [x / g, y / g]);
      }
      const t =
        q.map(([x, y]) => `${+x.toFixed(6)},${+y.toFixed(6)}`).join(";") +
        `|${(swaps ? opt.swap : opt.tag) ?? ""}`;
      if (best === null || t < best) best = t;
    }
  }
  return best!;
}

/* ── 뒤 차시 낱말 ─────────────────────────────────────────────────────── */

/**
 * 뒤 차시의 말(설계 §0.1). «평행사변형»은 이 차시의 도형이라 잡지 않는다(총괄 승인 msg_946986e5a4f0 (1)).
 * 기호의 꼴: 두 직선의 기울기의 곱 «=-1», 거리 공식의 «\sqrt{a^2+b^2}» 꼴 분모, 원의 방정식 «(x-a)^2+(y-b)^2».
 */
const LATER: readonly (readonly [string, RegExp])[] = [
  ["평행", /평행(?!사변형)/],
  ["수직", /수직/],
  ["일치", /일치/],
  ["항상 지나는 점", /항상 지나|관계없이 지나|정점/],
  ["교점을 지나는 직선", /교점을 지나는/],
  ["점과 직선 사이의 거리", /점과 직선 사이|직선 사이의 거리|직선까지의 거리/],
  ["원", /(?<![가-힣])원(?:의|이|을|은|과)(?![가-힣]*점)|반지름|원의 방정식/],
  ["외분", /외분/],
  ["기울기의 곱", /기울기의 곱이 \$-1\$/],
  ["거리 공식", /\\dfrac\{\|[^$]*\|\}\{\\sqrt/],
  ["원의 식", /\(x[+-][^)]*\)\^2\+\(y[+-][^)]*\)\^2=/],
];
export function later(text: string): string | false {
  for (const [name, re] of LATER) if (re.test(text)) return name;
  return false;
}
/** 문항 하나의 인쇄되는 글 전부(발문 · 정답 · 해설 · 채점 기준 · 오답 설명) */
function textsOf(s: HighSpec, item: HighCase): string {
  const forms = typeof s.prompt === "string" ? [s.prompt] : s.prompt;
  const stem = template(forms[item.form ?? 0], s.signed).print(item.slots);
  return [
    stem,
    item.answer,
    item.answerError ?? "",
    ...item.steps.flatMap((x) =>
      typeof x === "string" ? [x] : x.filter((y) => typeof y === "string"),
    ),
    ...(item.wrong ?? []).map((w) => `${w[0]} ${w[1]}`),
  ].join("\n");
}
/**
 * 유형에 뒤 차시 낱말 거름을 건다: 고르는 `test` 가 만들어 본 문항의 글에 뒤 차시의 말이 있으면 그 까닭으로 버린다.
 * 유형의 `test` 를 먼저 돌린다(그것을 지난 것만 만들어 본다).
 */
export function guarded(s: HighSpec): HighSpec {
  const m = s.more;
  if (!m) return s;
  const test = (...a: never[]) => {
    const own = m.test?.(...a);
    if (own) return own;
    let item: HighCase;
    try {
      item = s.make(...a);
    } catch {
      return false; // 만들기가 던지는 까닭은 고르는 쪽이 따로 센다.
    }
    const hit = later(textsOf(s, item));
    return hit ? `뒤 차시의 말: ${hit}` : false;
  };
  return { ...s, more: { ...m, test } };
}

/* ── 좌표평면 그림(HC20103 kit.ts 와 같은 규칙) ─────────────────────────── */

/** 그림의 좌표가 축에서 떨어져 이름표가 갈리는가(절댓값 2 이상) */
export const roomy = (...pts: readonly Pt[]) =>
  pts.every((p) => p.every((v) => Math.abs(v) >= 2));

type Seg = readonly [Pt, Pt];
export type FigureOpt = {
  dots: readonly { at: Pt; name: string; guide?: boolean }[];
  lines?: readonly Seg[];
  dashed?: readonly Seg[];
  polygons?: readonly (readonly Pt[])[];
  given?: boolean;
};
type Guide = { seg: Seg; tick: Pt; dots: readonly Pt[] };
/** 좌표를 읽는 점선(겹치면 가장 긴 것 하나 · 실선과 겹치는 곳은 뺀다 — 그림 규칙 1, 2) */
export function guides(opt: FigureOpt): Guide[] {
  const solid: Seg[] = [
    ...(opt.lines ?? []),
    ...(opt.polygons ?? []).flatMap((p) =>
      p.map((a, i): Seg => [a, p[(i + 1) % p.length]]),
    ),
  ];
  const longest = new Map<string, { at: Pt; tick: Pt; up: boolean }>();
  for (const d of opt.dots) {
    if (d.guide === false) continue;
    const [x, y] = d.at;
    const keep = (line: string, tick: Pt, up: boolean, size: number) => {
      const b = longest.get(line);
      if (!b || size > Math.abs(up ? b.at[1] : b.at[0]))
        longest.set(line, { at: d.at, tick, up });
    };
    if (y) keep(`x${x}:${Math.sign(y)}`, [x, 0], true, Math.abs(y));
    if (x) keep(`y${y}:${Math.sign(x)}`, [0, y], false, Math.abs(x));
  }
  const out: Guide[] = [];
  for (const [line, { at, tick, up }] of longest) {
    const on = opt.dots
      .filter((d) => d.guide !== false)
      .map((d) => d.at)
      .filter((p) =>
        up
          ? p[0] === at[0] && p[1] && `x${p[0]}:${Math.sign(p[1])}` === line
          : p[1] === at[1] && p[0] && `y${p[1]}:${Math.sign(p[0])}` === line,
      );
    const [c, v] = up ? [at[0], at[1]] : [at[1], at[0]];
    const covered = solid
      .filter(([a, b]) =>
        up ? a[0] === c && b[0] === c : a[1] === c && b[1] === c,
      )
      .map(
        ([a, b]) =>
          (up ? [a[1], b[1]] : [a[0], b[0]]).sort((s, t) => s - t) as [
            number,
            number,
          ],
      );
    let pieces: [number, number][] = [[Math.min(0, v), Math.max(0, v)]];
    for (const [s, t] of covered)
      pieces = pieces.flatMap(([p, q]): [number, number][] =>
        t <= p || s >= q
          ? [[p, q]]
          : [
              ...(s > p ? [[p, s] as [number, number]] : []),
              ...(t < q ? [[t, q] as [number, number]] : []),
            ],
      );
    for (const [p, q] of pieces) {
      if (q - p < 1e-9) continue;
      const [far, near] = v > 0 ? [q, p] : [p, q];
      const pt = (w: number): Pt => (up ? [c, w] : [w, c]);
      out.push({ seg: [pt(far), pt(near)], tick, dots: on });
    }
  }
  return out;
}
const ticksOf = (opt: FigureOpt) => {
  const read = opt.dots.filter((d) => d.guide !== false);
  const of = (i: 0 | 1) => {
    const vs = [...new Set(read.map((d) => d.at[i]))].filter((v) => v !== 0);
    return opt.given ? vs : vs.sort((a, b) => a - b);
  };
  return { x: of(0), y: of(1) };
};
function plain(opt: FigureOpt, lead: readonly Guide[]): boolean {
  const each = opt.dots
    .filter((d) => d.guide !== false)
    .flatMap((d) => [
      ...(d.at[1] ? [`${d.at}>${d.at[0]},0`] : []),
      ...(d.at[0] ? [`${d.at}>0,${d.at[1]}`] : []),
    ]);
  const mine = lead.map((g) => `${g.seg[0]}>${g.seg[1]}`);
  return each.length === mine.length && each.every((s) => mine.includes(s));
}
function inked(opt: FigureOpt, lead: readonly Guide[]) {
  const same = plain(opt, lead);
  const dots: Dot[] = opt.dots.map((d) => ({
    at: d.at,
    name: d.name,
    ...(same && d.guide !== false ? { guide: "xy" as const } : {}),
  }));
  return {
    dots,
    dashed: [...(same ? [] : lead.map((g) => g.seg)), ...(opt.dashed ?? [])],
  };
}
/** 좌표평면 그림: 이름 붙은 점(점선으로 좌표를 읽게) · 선분 · 다각형. 이름표 거름에 걸리면 던진다(고르기가 버린다). */
export function figure(opt: FigureOpt) {
  const lead = guides(opt);
  const { dots, dashed } = inked(opt, lead);
  const spec = plot({
    equal: true,
    ...ticksOf(opt),
    dots,
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(dashed.length ? { dashed } : {}),
    ...(opt.polygons ? { polygons: opt.polygons } : {}),
  });
  const why = crowded(
    spec,
    opt.dots.map((d) => d.at),
    lead,
    opt.dashed ?? [],
  );
  if (why) throw Error(`그림의 좌표 이름표가 ${why}`);
  return spec;
}
/** 그림이 점과 축의 수를 다 보이는가(검산 쪽) */
export function shows(
  g: { names: readonly string[]; x: readonly number[]; y: readonly number[] },
  dots: readonly { at: Pt; name: string; guide?: boolean }[],
): boolean {
  const want = ticksOf({ dots });
  const same = (a: readonly number[], b: readonly number[]) =>
    a.length === b.length &&
    [...a].sort((s, t) => s - t).every((v, i) => Math.abs(v - b[i]) < 1e-9);
  return (
    dots.every((d) => g.names.includes(d.name)) &&
    same(g.x, want.x) &&
    same(g.y, want.y)
  );
}
const [W, H, PAD, SIZE] = [320, 280, 48, 17];
const EM: readonly (readonly [RegExp, number])[] = [
  [/=/, 1.34],
  [/[-+]/, 0.8],
  [/[()]/, 0.4],
  [/[A-Z]/, 0.8],
];
const wide = (text: string) =>
  [...text.replace(/[$^{}\\]/g, "")].reduce(
    (w, ch) => w + (EM.find(([re]) => re.test(ch))?.[1] ?? 0.58),
    0,
  ) * SIZE;
const ROOM = 8;
/** 좌표의 수가 다른 것의 이름으로 읽힐 자리에 놓였는가(HC20103 재검토 7 · 그림 규칙 3) */
export function crowded(
  spec: Record<string, unknown>,
  dots: readonly Pt[],
  lead: readonly Guide[] = [],
  extra: readonly Seg[] = [],
): string | false {
  const [xr, yr] = [spec.xRange, spec.yRange] as [number, number][];
  const px = ([x, y]: Pt): Pt => [
    PAD + ((x - xr[0]) / (xr[1] - xr[0])) * (W - 2 * PAD),
    H - PAD - ((y - yr[0]) / (yr[1] - yr[0])) * (H - 2 * PAD),
  ];
  const [ox, oy] = px([0, 0]);
  const labels = (spec.labels ?? []) as {
    at: Pt;
    text: string;
    dx: number;
    dy: number;
    anchor: string;
  }[];
  for (const l of labels) {
    const onX = l.at[1] === 0 && l.at[0] !== 0;
    const onY = l.at[0] === 0 && l.at[1] !== 0;
    if (!onX && !onY) continue;
    const w = wide(l.text);
    const [x, y] = [px(l.at)[0] + l.dx, px(l.at)[1] + l.dy];
    const left =
      l.anchor === "start" ? x : l.anchor === "end" ? x - w : x - w / 2;
    const [x0, y0, x1, y1] = [left - 1.5, y - 14, left + w + 1.5, y + 4];
    if (
      onX &&
      Math.min(Math.abs(x0 - ox), Math.abs(x1 - ox)) < ROOM &&
      (x1 < ox || x0 > ox)
    )
      return `y축에 붙는다(${l.text})`;
    if (
      onY &&
      Math.min(Math.abs(y0 - oy), Math.abs(y1 - oy)) < ROOM &&
      (y1 < oy || y0 > oy)
    )
      return `x축에 붙는다(${l.text})`;
    for (const d of dots) {
      const [u, v] = px(d);
      if (
        v >= y0 - 2 &&
        v <= y1 + 2 &&
        Math.min(Math.abs(u - x0), Math.abs(u - x1)) < ROOM + 4
      )
        return `점 옆에 놓인다(${l.text})`;
    }
    const box = (s: Seg) => gapTo([x0, y0, x1, y1], px(s[0]), px(s[1]));
    const own = lead.filter(
      (g) => g.tick[0] === l.at[0] && g.tick[1] === l.at[1],
    );
    if (!own.length) continue;
    const mineDots = own.flatMap((g) => g.dots);
    const kin = (g: Guide) =>
      g.dots.some((p) => mineDots.some((q) => q[0] === p[0] && q[1] === p[1]));
    const mine = Math.min(...own.map((g) => box(g.seg)));
    const other = Math.min(
      Infinity,
      ...lead.filter((g) => !own.includes(g) && !kin(g)).map((g) => box(g.seg)),
      ...extra.map(box),
    );
    if (other < mine - 1)
      return `제 점선보다 다른 점선에 가깝다(${l.text} · ${mine.toFixed(1)} > ${other.toFixed(1)})`;
  }
  return false;
}
function gapTo([l, t, r, d]: readonly number[], a: Pt, b: Pt): number {
  const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
  let best = Infinity;
  for (let i = 0; i <= n; i++) {
    const [u, v] = [
      a[0] + ((b[0] - a[0]) * i) / n,
      a[1] + ((b[1] - a[1]) * i) / n,
    ];
    best = Math.min(
      best,
      Math.hypot(Math.max(l - u, 0, u - r), Math.max(t - v, 0, v - d)),
    );
  }
  return best;
}
/**
 * 그림에서 이름 붙은 점들의 좌표를 읽는다(검산 쪽 — 발문에 좌표가 없는 유형). 이름표는 점의 자리에 놓이고, 좌표는 그 자리의
 * 점선이 닿는 축의 수(`marks`)로 읽는다. 좌표를 읽을 수 있는 점의 수가 이름의 수와 다르면 던진다.
 */
export function readNamed(
  g: { marks: readonly (readonly number[])[] },
  raw: unknown,
  names: readonly string[],
): Pt[] {
  const labels = (raw as { labels?: { text: string; at: readonly number[] }[] } | null)?.labels ?? [];
  if (g.marks.length !== names.length)
    throw Error(`그림에서 좌표를 읽을 수 있는 점이 ${names.length}개가 아닙니다.`);
  return names.map((name) => {
    const l = labels.find((x) => x.text === name);
    const m = l && g.marks.find(([x, y]) => close(x!, l.at[0]!) && close(y!, l.at[1]!));
    if (!m) throw Error(`그림에서 점 ${name} 의 좌표를 읽을 수 없습니다.`);
    return [m[0]!, m[1]!];
  });
}
/** 해설의 첫 문장: 그림에서 읽은 점들의 좌표 */
export const readText = (pts: readonly { at: Pt; name: string }[]) =>
  `그림에서 ${["", "", "두", "세", "네"][pts.length]} 점의 좌표는 ${pts
    .map((p) => `$${P(p.name)}(${ft(p.at[0])}, ${ft(p.at[1])})$`)
    .join(", ")}이다.`;
/** `figure` 와 같은 것을 검산 쪽에서 다시 적는다(`withGraph` 의 `Drawn`) */
export function drawnOf(opt: FigureOpt) {
  const { dashed } = inked(opt, guides(opt));
  return {
    equal: true,
    ...ticksOf(opt),
    dots: opt.dots.map((d) => ({ at: d.at, name: d.name })),
    ...(opt.lines ? { lines: opt.lines } : {}),
    ...(dashed.length ? { dashed } : {}),
    ...(opt.polygons ? { polygons: opt.polygons } : {}),
  } as const;
}
