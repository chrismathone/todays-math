/**
 * 중3 보강 2차 — 근호 · 식의 값 · 이차함수 16유형 (2026-12-22).
 *
 * 근호가 든 값은 전부 `Rad`(근호 안의 수 → 유리수 계수) 하나로 셈하고 찍는다. 제곱인수를 밖으로
 * 빼고 근호 안이 같은 항을 모은 꼴이 하나뿐이라, 오답이 정답과 **값까지** 다른지도 이것으로 가른다.
 * 기출의 글 · 수 · 그림을 옮긴 것이 아니다.
 */
import { intBetween, pick } from "../../elementary/rng";
import type { Rng } from "../../elementary/types";
import { eul, gwa, ira, ro } from "../../high/josa";
import { gcd, q, qAdd, qMul, qTex, qValue, type Q } from "../../high/numbers";
import { M, oneOf, type Maker, type Statement } from "../chooseShared";
import { attempt, intNonzero, pickDistinct, poly, shuffle } from "../m1Shared";
import type { TypeEntry } from "../types";
import { midGapEntry, type MidGapBody } from "./shared";

const SEC = {
  root: "제곱근의 뜻과 성질",
  real: "무리수와 실수",
  calc: "근호를 포함한 식의 계산",
  mult: "다항식의 곱셈",
  factor: "인수분해의 응용",
  quad: "이차함수와 그래프",
  general: "이차함수 y=ax^2+bx+c의 그래프",
} as const;

const TRIES = 4000;
const coin = (rng: Rng) => rng() < 0.5;
const lines = (...xs: (string | null)[]) =>
  xs.filter((x): x is string => x !== null).join("\n");
const wrap = (t: string | number) =>
  String(t).includes("\\dfrac") ? `\\left(${t}\\right)` : `(${t})`;
/** 곱셈 · 대입 자리의 음수 · 여러 항 괄호. */
const par = (t: string | number) =>
  /[+-]/.test(String(t)) ? wrap(t) : String(t);
/** 제곱할 때의 괄호 — 한 자연수면 안 쓴다. */
const squared = (t: string) => `${/^\d+$/.test(t) ? t : wrap(t)}^{2}`;

// ───────────────────────────── 근호 셈 ─────────────────────────────

/** `n = s^2 r`, `r` 은 제곱인수가 없다. */
function split(n: number): [s: number, r: number] {
  let s = 1;
  let r = n;
  for (let p = 2; p * p <= r; p += 1)
    while (r % (p * p) === 0) {
      r /= p * p;
      s *= p;
    }
  return [s, r];
}
/** `\sqrt{n}` — 제곱수면 정수로. */
function rt(n: number): string {
  const s = Math.sqrt(n);
  return Number.isInteger(s) ? String(s) : `\\sqrt{${n}}`;
}
/** 근호 안의 수(1 은 유리수 부분) → 0 이 아닌 계수. */
type Rad = ReadonlyMap<number, Q>;

function rad(...terms: readonly (readonly [Q | number, number])[]): Rad {
  const out = new Map<number, Q>();
  for (const [c, n] of terms) {
    const [s, r] = split(n);
    const coef = qMul(typeof c === "number" ? q(c) : c, q(s));
    const v = qAdd(out.get(r) ?? q(0), coef);
    if (v.n === 0) out.delete(r);
    else out.set(r, v);
  }
  return out;
}
const termsOf = (x: Rad) => [...x].map(([r, c]) => [c, r] as const);
const radAdd = (...xs: Rad[]) => rad(...xs.flatMap(termsOf));
const radScale = (x: Rad, k: Q | number) =>
  rad(
    ...termsOf(x).map(
      ([c, r]) => [qMul(c, typeof k === "number" ? q(k) : k), r] as const,
    ),
  );
const radSub = (x: Rad, y: Rad) => radAdd(x, radScale(y, -1));
const radMul = (x: Rad, y: Rad) =>
  rad(
    ...termsOf(x).flatMap(([c, r]) =>
      termsOf(y).map(([d, s]) => [qMul(c, d), r * s] as const),
    ),
  );
const isRational = (x: Rad) => [...x.keys()].every((r) => r === 1);
const maxCoef = (x: Rad) =>
  Math.max(0, ...[...x.values()].map((c) => Math.abs(c.n)));

/** `c\sqrt{r}` 의 몸통(부호 없이). */
function termTex(c: Q, r: number): string {
  if (r === 1) return qTex(q(Math.abs(c.n), c.d));
  const num = `${Math.abs(c.n) === 1 ? "" : Math.abs(c.n)}\\sqrt{${r}}`;
  return c.d === 1 ? num : `\\dfrac{${num}}{${c.d}}`;
}
/** 유리수 부분 먼저, 그다음 더하는 근호 · 빼는 근호(`\sqrt{3}-\sqrt{2}`), 근호 안이 작은 것부터. */
function radTex(x: Rad): string {
  const rank = ([r, c]: readonly [number, Q]) =>
    r === 1 ? 0 : c.n > 0 ? 1 : 2;
  const sorted = [...x].sort((a, b) => rank(a) - rank(b) || a[0] - b[0]);
  if (sorted.length === 0) return "0";
  return sorted
    .map(([r, c], i) => `${c.n < 0 ? "-" : i > 0 ? "+" : ""}${termTex(c, r)}`)
    .join("");
}

/** 정답과 오답 넷. 유리수 답은 공용 오답 자리에 맡긴다. 모자라거나 0 이면 `null`. */
function radAnswer(
  rng: Rng,
  answer: Rad,
  wrongs: readonly Rad[],
): { answer: string; distractors?: string[] } | null {
  if (answer.size === 0) return null;
  const body = radTex(answer);
  if (isRational(answer)) return { answer: M(body) };
  const pool = [...new Set(wrongs.filter((w) => w.size > 0).map(radTex))];
  const rest = pool.filter((w) => w !== body);
  return rest.length < 4
    ? null
    : { answer: M(body), distractors: shuffle(rng, rest).slice(0, 4).map(M) };
}

// ───────────────────────────── 이차식 글자 ─────────────────────────────

const lead = (a: number) => (a === 1 ? "" : a === -1 ? "-" : String(a));
const tail = (n: number) => (n === 0 ? "" : n > 0 ? `+${n}` : `${n}`);
const minus = (v: string, m: number) => `${v}${tail(-m)}`;
/** `a(x-m)^{2}+n` */
const vertexTex = (a: number, m: number, n: number) =>
  `${lead(a)}${m === 0 ? "x" : `(${minus("x", m)})`}^{2}${tail(n)}`;
const generalOf = (a: number, m: number, n: number) =>
  [a, -2 * a * m, a * m * m + n] as const;
const generalTex = (a: number, m: number, n: number) =>
  poly(...generalOf(a, m, n));

// ───────────────────────────── 그림 틀 ─────────────────────────────

type XY = readonly [number, number];
const r3 = (v: number) => Math.round(v * 1000) / 1000;

/** 수직선 위 도형 — 수직선은 `y=0`, 위가 +. */
class Sheet {
  private points: Record<string, unknown> = {};
  private segments: Record<string, unknown> = {};
  private arcs: Record<string, unknown> = {};
  private labels: Record<string, unknown> = {};
  constructor(private readonly u: number) {}
  point(name: string, [x, y]: XY, dot = false) {
    const [px, py] = [r3(x * this.u), r3(-y * this.u)];
    this.points[name] = dot ? { x: px, y: py, dot: true } : [px, py];
  }
  line(name: string, a: XY, b: XY, opt: Record<string, unknown> = {}) {
    this.point(`${name}s`, a);
    this.point(`${name}e`, b);
    this.segments[name] = { points: [`${name}s`, `${name}e`], ...opt };
  }
  join(a: string, b: string, opt: Record<string, unknown> = {}) {
    this.segments[a + b] = { points: [a, b], ...opt };
  }
  label(name: string, text: string, at: Record<string, unknown>) {
    this.labels[name] = { text, ...at };
  }
  /** 중심 `c`, 반지름 `len` 인 호 — 각 `from`(도)의 점에서 수직선 위의 점까지. */
  sweep(
    name: string,
    c: XY,
    len: number,
    from: string,
    deg: number,
    to: 0 | 180,
    end: string,
  ) {
    const mid = (((deg + to) / 2) * Math.PI) / 180;
    this.point(`${name}m`, [
      c[0] + len * Math.cos(mid),
      c[1] + len * Math.sin(mid),
    ]);
    this.arcs[name] = {
      from,
      through: `${name}m`,
      to: end,
      dash: "4 3",
      stroke_width: 0.8,
    };
  }
  spec(): Record<string, unknown> {
    return {
      version: 2,
      points: this.points,
      segments: this.segments,
      arcs: this.arcs,
      labels: this.labels,
    };
  }
}

// ───────────────────────────── 016 그래프로 부호 판정 ─────────────────────────────

/** x축과 만나는 두 점만 적은 포물선. 세로는 모양만 보이게 줄인다(세로 눈금이 없다). */
function rootSketch(s: 1 | -1, r1: number, r2: number) {
  const [lo, hi] = [Math.min(0, r1) - 1.3, Math.max(0, r2) + 1.3];
  const sheet = new Sheet(1);
  const X = 210 / (hi - lo);
  // y축 바로 옆의 수는 축 · 곡선 사이에 앉을 자리가 있어야 한다.
  if (r1 * r2 > 0 && Math.min(Math.abs(r1), Math.abs(r2)) * X < 36) return null;
  const m = (r1 + r2) / 2;
  const half = (r2 - r1) / 2;
  const depth = 62;
  const reach = Math.min(half * Math.SQRT2, half + 0.95);
  const Y = (x: number) => (s * depth * ((x - m) ** 2 - half ** 2)) / half ** 2;
  // y절편이 팔보다 멀면 그쪽 팔을 y축 너머까지 늘린다.
  const left = Math.min(m - reach, -0.35);
  const right = Math.max(m + reach, 0.35);
  const heights = [Y(left), Y(right), Y(m)];
  if (heights.some((h) => Math.abs(h) > 130)) return null;
  const above = Math.max(...heights) + 20;
  const below = Math.min(...heights) - 12;
  const thin = { arrows: "end", stroke_width: 1 };
  sheet.line("ax", [lo * X, 0], [hi * X, 0], thin);
  sheet.line("ay", [0, below], [0, above], thin);
  sheet.label("axe", "$x$", { position: "S" });
  sheet.label("aye", "$y$", { position: "W" });
  sheet.point("O", [0, 0]);
  sheet.label("O", "O", { position: "SW" });
  const STEPS = 32;
  for (let i = 0; i <= STEPS; i += 1) {
    const x = left + ((right - left) * i) / STEPS;
    sheet.point(`g${i}`, [x * X, Y(x)]);
    if (i > 0) sheet.join(`g${i - 1}`, `g${i}`);
  }
  sheet.point("r1", [r1 * X, 0]);
  sheet.point("r2", [r2 * X, 0]);
  sheet.label("r1", M(r1), { position: s > 0 ? "SW" : "NW" });
  sheet.label("r2", M(r2), { position: s > 0 ? "SE" : "NE" });
  return sheet.spec();
}

function signsFromGraph(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    const s = coin(rng) ? 1 : -1;
    const r1 = intNonzero(rng, -5, 4);
    const r2 = intNonzero(rng, -4, 5);
    if (r2 <= r1 || r1 + r2 === 0 || r2 - r1 > 6) return null;
    const figureSpec = rootSketch(s, r1, r2);
    if (!figureSpec) return null;
    const b = -s * (r1 + r2);
    const c = s * r1 * r2;
    const say = (
      expr: string,
      value: number,
      ok: boolean,
      why: (truth: string) => string,
    ): Statement => ({
      t: M(`${expr}${value > 0 === ok ? ">" : "<"}0`),
      ok,
      why: why(M(`${expr}${value > 0 ? ">" : "<"}0`)),
    });
    const open = `그래프가 ${s > 0 ? "아래" : "위"}로 볼록하므로 ${M(`a${s > 0 ? ">" : "<"}0`)}`;
    const side = `축이 $y$축의 ${r1 + r2 > 0 ? "오른쪽" : "왼쪽"}에 있으므로 $a$와 $b$의 부호가 ${s * b > 0 ? "같다" : "다르다"}`;
    const cut = `$y$축과 만나는 점이 $x$축보다 ${c > 0 ? "위" : "아래"}쪽에 있으므로 ${M(`c${c > 0 ? ">" : "<"}0`)}`;
    const makers: Maker[] = [
      (r, ok) =>
        coin(r)
          ? say("ab", s * b, ok, (t) => `${side}. 즉, ${t}이다.`)
          : say(
              "-\\dfrac{b}{2a}",
              r1 + r2,
              ok,
              (t) =>
                `축의 방정식이 $x=-\\dfrac{b}{2a}$이고 축이 $y$축의 ${r1 + r2 > 0 ? "오른쪽" : "왼쪽"}에 있으므로 ${t}이다.`,
            ),
      (r, ok) =>
        coin(r)
          ? say(
              "ac",
              s * c,
              ok,
              (t) => `${open}이고, ${cut}이다. 즉, ${t}이다.`,
            )
          : say("c", c, ok, () => `${cut}이다.`),
      (_r, ok) =>
        say(
          "abc",
          s * b * c,
          ok,
          (t) => `${side}. 또 ${cut}이다. 즉, ${t}이다.`,
        ),
    ];
    const at = pickDistinct(
      rng,
      [-3, -2, -1, 1, 2, 3].filter((u) => u !== r1 && u !== r2),
      3,
    );
    for (const u of at) {
      const value = s * (u - r1) * (u - r2);
      const k = Math.abs(u);
      const expr = `${k === 1 ? "" : k * k}a${u < 0 ? "-" : "+"}${k === 1 ? "" : k}b+c`;
      makers.push((_r, ok) =>
        say(
          expr,
          value,
          ok,
          (t) =>
            `${M(expr)}는 $x=${u}$일 때의 함숫값이고, 이때 그래프가 $x$축보다 ${value > 0 ? "위" : "아래"}쪽에 있으므로 ${t}이다.`,
        ),
      );
    }
    const want = coin(rng);
    return {
      ...oneOf(
        rng,
        `이차함수 $y=ax^{2}+bx+c$의 그래프가 그림과 같을 때, 다음 중 ${want ? "옳은" : "옳지 않은"} 것은? (단, $a$, $b$, $c$는 상수)`,
        makers,
        want,
        { s, r1, r2 },
      ),
      difficulty: "심화하",
      figureSpec,
    };
  });
}

// ───────────────────────────── 017 겹치는 평행이동 ─────────────────────────────

function overlapShift(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    const a = intNonzero(rng, -3, 3);
    const before = pick(rng, ["pure", "vertex", "general"] as const);
    const after = before === "general" && coin(rng) ? "vertex" : "general";
    const m = before === "pure" ? 0 : intNonzero(rng, -4, 4);
    const n = before === "pure" ? 0 : intBetween(rng, -8, 8);
    const p = intNonzero(rng, -6, 6);
    const v = intNonzero(rng, -9, 9);
    const [m2, n2] = [m + p, n + v];
    if (after === "general" && m2 === 0) return null;
    if (Math.abs(m2) > 5 || Math.abs(n2) > 12) return null;
    if (
      [generalOf(a, m, n), generalOf(a, m2, n2)].some((g) =>
        g.some((c) => Math.abs(c) > 40),
      )
    )
      return null;
    const [ask, value] = pick(rng, [
      ["p+q", p + v],
      ["p+q", p + v],
      ["p-q", p - v],
      ["pq", p * v],
    ] as const);
    if (value === 0) return null;
    const show = (kind: string, x: number, y: number) =>
      `y=${kind === "general" ? generalTex(a, x, y) : vertexTex(a, x, y)}`;
    const [f, g] = [show(before, m, n), show(after, m2, n2)];
    const vertex = (kind: string, tex: string, x: number, y: number) =>
      kind === "general"
        ? `${M(tex)}${eul(tex)} 변형하면 ${M(`y=${vertexTex(a, x, y)}`)}이므로 꼭짓점의 좌표는 ${M(`(${x}, ${y})`)}이다.`
        : `${M(tex)}의 그래프의 꼭짓점의 좌표는 ${M(`(${x}, ${y})`)}이다.`;
    const move = (from: number, by: string, to: number) =>
      from === 0 ? `${by}=${to}` : `${from}+${by}=${to}`;
    const found = `${M(`p=${p}`)}, ${M(`q=${v}`)}`;
    const steps = `${M(move(m, "p", m2))}, ${M(move(n, "q", n2))}`;
    const put =
      ask === "pq"
        ? `${p}\\times ${par(v)}`
        : `${p}${ask === "p+q" ? "+" : "-"}${par(v)}`;
    return {
      content: `이차함수 ${M(f)}의 그래프를 $x$축의 방향으로 $p$만큼, $y$축의 방향으로 $q$만큼 평행이동하였더니 이차함수 ${M(g)}의 그래프와 일치하였다. 이때 ${M(ask)}의 값을 구하시오. (단, $p$, $q$는 상수)`,
      answer: M(value),
      solution: lines(
        vertex(before, f, m, n),
        vertex(after, g, m2, n2),
        `꼭짓점이 ${M(`(${m}, ${n})`)}에서 ${M(`(${m2}, ${n2})`)}${ro(String(n2))} 옮겨졌으므로 ${steps === found ? found : `${steps}, 즉 ${found}`}이다.`,
        `따라서 ${M(`${ask}=${put}=${value}`)}이다.`,
      ),
      difficulty: "응용",
      facts: { a, p, q: v },
    };
  });
}

// ───────────────────────────── 018 양·음의 제곱근 ─────────────────────────────

function twoSquareRoots(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    /** 보이는 수와 그 값의 양의 제곱근. */
    const make = (kind: string) => {
      if (kind === "root") {
        const k = intBetween(rng, 2, 5);
        return { t: `\\sqrt{${k ** 4}}`, k, how: `\\sqrt{${k ** 4}}=${k * k}` };
      }
      const k = intBetween(rng, 2, 13);
      const t =
        kind === "power"
          ? `(-${k})^{2}`
          : `\\left(-\\sqrt{${k * k}}\\right)^{2}`;
      return { t, k, how: `${t}=${k * k}` };
    };
    const [ka, kb] = pickDistinct(rng, ["power", "root", "both"], 2);
    const [A, B] = [make(ka!), make(kb!)];
    if (A.k === B.k) return null;
    const firstPositive = coin(rng);
    const a = firstPositive ? A.k : -A.k;
    const b = firstPositive ? -B.k : B.k;
    const word = (v: number) => (v > 0 ? "양의" : "음의");
    const [ask, value] = pick(rng, [
      ["a+b", a + b],
      ["a+b", a + b],
      ["a-b", a - b],
      ["2a+b", 2 * a + b],
    ] as const);
    if (value === 0) return null;
    const line = (x: typeof A, name: string, v: number) =>
      `${M(x.how)}이고 이 수의 ${word(v)} 제곱근은 ${M(v)}이므로 ${M(`${name}=${v}`)}이다.`;
    const put =
      ask === "a+b"
        ? `${a}+${par(b)}`
        : ask === "a-b"
          ? `${a}-${par(b)}`
          : `2\\times ${par(a)}+${par(b)}`;
    return {
      content: `${M(A.t)}의 ${word(a)} 제곱근을 $a$, ${M(B.t)}의 ${word(b)} 제곱근을 $b$라고 할 때, ${M(ask)}의 값을 구하시오.`,
      answer: M(value),
      solution: lines(
        line(A, "a", a),
        line(B, "b", b),
        `따라서 ${M(`${ask}=${put}=${value}`)}이다.`,
      ),
      difficulty: "기본",
      facts: { a, b },
    };
  });
}

// ───────────────────────────── 024 · 043 유리화한 두 수 ─────────────────────────────

const FREE = [2, 3, 5, 6, 7, 10, 11, 13];
const SQUARES = [1, 4, 9, 16];

/** `\sqrt{m}` 과 `\sqrt{n}` (`m>n`, 하나까지는 제곱수) — 서로소. */
function rootPair(rng: Rng): [number, number] | null {
  const m = pick(rng, [...FREE, ...FREE, ...SQUARES]);
  const n = pick(rng, [...FREE, ...FREE, ...SQUARES]);
  if (m <= n || gcd(m, n) !== 1) return null;
  return split(m)[1] === 1 && split(n)[1] === 1 ? null : [m, n];
}

type Conjugates = {
  x: Rad;
  y: Rad;
  xTex: string;
  yTex: string;
  steps: [string, string];
};
/** 분모가 `\sqrt{m}\pm\sqrt{n}` 인 두 수. 유리화하면 정수 계수만 남는다. */
function conjugates(rng: Rng): Conjugates | null {
  const pair = rootPair(rng);
  if (!pair) return null;
  const [m, n] = pair;
  const D = m - n;
  const S = `${rt(m)}+${rt(n)}`;
  const T = `${rt(m)}-${rt(n)}`;
  const [plus, less] = [rad([1, m], [1, n]), rad([1, m], [-1, n])];
  const ratio = rng() < 0.35;
  const t = pick(rng, [1, 1, 2]);
  if (ratio ? D > 2 || (m + n) % D !== 0 : D * t > 14) return null;
  const k = D * t;
  /** 분모가 `\sqrt{m}\mp\sqrt{n}` 인 수. */
  const one = (denMinus: boolean) => {
    const [num, den] = denMinus ? [S, T] : [T, S];
    const top = denMinus ? plus : less;
    const value = ratio
      ? radScale(radMul(top, top), q(1, D))
      : radScale(top, t);
    return {
      value,
      tex: `\\dfrac{${ratio ? num : k}}{${den}}`,
      step: `\\dfrac{${ratio ? `(${num})^{2}` : k === 1 ? num : `${k}(${num})`}}{(${den})(${num})}=${radTex(value)}`,
    };
  };
  const xMinus = coin(rng);
  const [X, Y] = [one(xMinus), one(!xMinus)];
  if (maxCoef(X.value) > 24) return null;
  return {
    x: X.value,
    y: Y.value,
    xTex: X.tex,
    yTex: Y.tex,
    steps: [`x=${X.tex}=${X.step}`, `y=${Y.tex}=${Y.step}`],
  };
}
const rationalizeLines = (c: Conjugates) =>
  c.steps.map(
    (s, i) => `${i === 0 ? "분모를 유리화하면" : "같은 방법으로"} ${M(s)}이다.`,
  );

function rationalizeThenFactor(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    const c = conjugates(rng);
    if (!c) return null;
    const [P, D, X] = [radAdd(c.x, c.y), radSub(c.x, c.y), radMul(c.x, c.y)];
    const pT = radTex(P);
    const dT = radTex(D);
    const xT = radTex(X);
    const kinds = [
      {
        e: "x^{2}-y^{2}",
        f: "(x+y)(x-y)",
        by: `${par(pT)}\\times ${par(dT)}`,
        v: radMul(P, D),
        need: "both",
      },
      {
        e: "x^{2}+2xy+y^{2}",
        f: "(x+y)^{2}",
        by: squared(pT),
        v: radMul(P, P),
        need: "sum",
      },
      {
        e: "x^{2}-2xy+y^{2}",
        f: "(x-y)^{2}",
        by: squared(dT),
        v: radMul(D, D),
        need: "diff",
      },
      {
        e: "x^{2}y+xy^{2}",
        f: "xy(x+y)",
        by: `${par(xT)}\\times ${par(pT)}`,
        v: radMul(X, P),
        need: "sum",
      },
      {
        e: "x^{2}y-xy^{2}",
        f: "xy(x-y)",
        by: `${par(xT)}\\times ${par(dT)}`,
        v: radMul(X, D),
        need: "diff",
      },
    ] as const;
    // 제곱의 차가 시험에서 가장 흔하다.
    const kind = pick(rng, [kinds[0], kinds[0], ...kinds]);
    if (maxCoef(kind.v) > 200) return null;
    // xy=1 이면 xy 로 묶는 까닭이 사라진다.
    if (kind.f.startsWith("xy") && xT === "1") return null;
    const given = radAnswer(rng, kind.v, [
      radScale(kind.v, -1),
      radScale(kind.v, 2),
      radScale(kind.v, q(1, 2)),
      radScale(kind.v, q(-1, 2)),
      P,
      D,
      radMul(X, P),
      radMul(X, D),
    ]);
    if (!given) return null;
    const product = kind.f.startsWith("xy") ? `, ${M(`xy=${xT}`)}` : "";
    const mid =
      kind.need === "both"
        ? `${M(`x+y=${pT}`)}, ${M(`x-y=${dT}`)}`
        : kind.need === "sum"
          ? M(`x+y=${pT}`)
          : M(`x-y=${dT}`);
    return {
      content: `${M(`x=${c.xTex}`)}, ${M(`y=${c.yTex}`)}일 때, ${M(kind.e)}의 값을 구하시오.`,
      ...given,
      solution: lines(
        ...rationalizeLines(c),
        `두 수에서 ${mid}${product}이다.`,
        `주어진 식을 인수분해하면 ${M(`${kind.e}=${kind.f}`)}이다.`,
        `따라서 구하는 값은 ${M(`${kind.by}=${radTex(kind.v)}`)}이다.`,
      ),
      difficulty: "심화하",
      facts: {},
    };
  });
}

function rationalizeThenSymmetric(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    const c = conjugates(rng);
    if (!c) return null;
    const s2 = radMul(radAdd(c.x, c.y), radAdd(c.x, c.y)).get(1);
    const X = radMul(c.x, c.y).get(1);
    if (!s2 || !X || s2.d !== 1 || X.d !== 1) return null;
    const sum = radTex(radAdd(c.x, c.y));
    const base = `두 수의 합과 곱은 ${M(`x+y=${sum}`)}, ${M(`xy=${X.n}`)}이다.`;
    const stem = `${M(`x=${c.xTex}`)}, ${M(`y=${c.yTex}`)}일 때, `;
    if (X.n !== 1 && rng() < 0.4) {
      const top = s2.n - 2 * X.n;
      const v = q(top, X.n);
      if (v.n === 0 || v.d > 9) return null;
      return {
        content: `${stem}$\\dfrac{y}{x}+\\dfrac{x}{y}$의 값을 구하시오.`,
        answer: M(qTex(v)),
        solution: lines(
          ...rationalizeLines(c),
          base,
          `통분하면 $\\dfrac{y}{x}+\\dfrac{x}{y}=\\dfrac{x^{2}+y^{2}}{xy}=\\dfrac{(x+y)^{2}-2xy}{xy}$이다.`,
          `따라서 구하는 값은 ${M(`\\dfrac{${s2.n}-2\\times ${par(X.n)}}{${X.n}}=${qTex(v)}`)}이다.`,
        ),
        difficulty: "심화하",
        facts: {},
      };
    }
    const k = pick(rng, [-5, -4, -3, -1, 1, 3, 4, 5]);
    const value = s2.n + (k - 2) * X.n;
    if (value === 0 || Math.abs(value) > 400) return null;
    const e = `x^{2}${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : Math.abs(k)}xy+y^{2}`;
    const rest = k - 2;
    const tailTex = `${rest < 0 ? "-" : "+"}${Math.abs(rest) === 1 ? "" : Math.abs(rest)}xy`;
    const tailNum = `${rest < 0 ? "-" : "+"}${Math.abs(rest) === 1 ? "" : `${Math.abs(rest)}\\times `}${par(X.n)}`;
    return {
      content: `${stem}${M(e)}의 값을 구하시오.`,
      answer: M(value),
      solution: lines(
        ...rationalizeLines(c),
        base,
        `곱셈 공식을 변형하면 $x^{2}+y^{2}=(x+y)^{2}-2xy$이므로 ${M(`${e}=(x+y)^{2}${tailTex}`)}이다.`,
        `따라서 구하는 값은 ${M(`${squared(sum)}${tailNum}=${value}`)}이다.`,
      ),
      difficulty: "심화하",
      facts: {},
    };
  });
}

// ───────────────────────────── 029 덧셈·뺄셈 뒤 계수 비교 ─────────────────────────────

/** 부호가 붙은 조각들을 잇는다. */
const joinSigned = (xs: readonly (readonly [number, string])[]) =>
  xs
    .map(
      ([c, body], i) =>
        `${c < 0 ? "-" : i > 0 ? "+" : ""}${Math.abs(c) === 1 && body !== "" ? "" : Math.abs(c)}${body}`,
    )
    .join("");

function compareSums(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    const [A, B] = pickDistinct(rng, [2, 3, 5, 6, 7, 10], 2) as [
      number,
      number,
    ];
    type T = { c: number; s: number; r: number };
    const hidden = (r: number): T => ({
      c: pick(rng, [1, 1, 1, 2, 3]) * (coin(rng) ? 1 : -1),
      s: intBetween(rng, 2, 5),
      r,
    });
    const plain = (r: number): T => ({ c: intNonzero(rng, -7, 7), s: 1, r });
    const terms = shuffle(rng, [
      plain(A),
      hidden(A),
      plain(B),
      hidden(B),
      ...(rng() < 0.4 ? [hidden(pick(rng, [A, B]))] : []),
    ]);
    if (terms[0]!.c < 0 || terms.some((t) => t.s * t.s * t.r > 200))
      return null;
    const inside = terms.map((t) => t.s * t.s * t.r);
    if (new Set(inside).size < inside.length) return null;
    const of = (r: number) =>
      terms.filter((t) => t.r === r).map((t) => t.c * t.s);
    const total = (r: number) => of(r).reduce((x, y) => x + y, 0);
    const [a, b] = [total(A), total(B)];
    if (a === 0 || b === 0 || Math.abs(a) === 1 || Math.abs(b) === 1)
      return null;
    const [ask, value] = pick(rng, [
      ["a+b", a + b],
      ["a+b", a + b],
      ["a-b", a - b],
      ["ab", a * b],
    ] as const);
    if (value === 0 || Math.abs(value) > 80) return null;
    const lhs = joinSigned(
      terms.map((t) => [t.c, `\\sqrt{${t.s * t.s * t.r}}`]),
    );
    const eased = terms
      .filter((t) => t.s > 1)
      .map((t) => M(`\\sqrt{${t.s * t.s * t.r}}=${t.s}\\sqrt{${t.r}}`))
      .join(", ");
    const group = (r: number) =>
      `(${of(r)
        .map((c, i) => (c > 0 && i > 0 ? `+${c}` : String(c)))
        .join("")})\\sqrt{${r}}`;
    const put =
      ask === "ab"
        ? `${a}\\times ${par(b)}`
        : `${a}${ask === "a+b" ? "+" : "-"}${par(b)}`;
    return {
      content: `${M(`${lhs}=a\\sqrt{${A}}+b\\sqrt{${B}}`)}일 때, 유리수 $a$, $b$에 대하여 ${M(ask)}의 값을 구하시오.`,
      answer: M(value),
      solution: lines(
        `근호 안의 제곱인 인수를 밖으로 꺼내면 ${eased}이다.`,
        `근호 안의 수가 같은 것끼리 모으면 (좌변)${M(
          `=${group(A)}+${group(B)}=${joinSigned([
            [a, `\\sqrt{${A}}`],
            [b, `\\sqrt{${B}}`],
          ])}`,
        )}이다.`,
        `우변과 계수를 비교하면 ${M(`a=${a}`)}, ${M(`b=${b}`)}이다.`,
        `따라서 ${M(`${ask}=${put}=${value}`)}이다.`,
      ),
      difficulty: "응용",
      facts: { a, b },
    };
  });
}

// ───────────────────────────── 036 · 040 수직선 위의 정사각형 ─────────────────────────────

const CELL = 28;
/** 수직선 아래 글자의 높이 — 이름마다 같은 줄에 앉힌다. */
const UNDER = { dx: 0, dy: 15 };
/** 수직선 위 꼭짓점에서 오른쪽 위로 `(p, q)` 만큼 간 변을 가진 정사각형. */
type Tilt = { p: number; q: number };
const TILTS: readonly Tilt[] = [
  { p: 1, q: 1 },
  { p: 2, q: 1 },
  { p: 1, q: 2 },
  { p: 2, q: 2 },
  { p: 3, q: 1 },
  { p: 1, q: 3 },
  { p: 2, q: 3 },
  { p: 3, q: 2 },
];
const area = (t: Tilt) => t.p * t.p + t.q * t.q;
/** 돌려 내린 점까지 덮는 모눈 칸 수. */
const reachOf = (t: Tilt) => Math.ceil(Math.sqrt(area(t)) + 0.15);
/** 두 정사각형을 한 모눈에 그릴 때의 폭(칸). 넓으면 지면에서 글자가 작아진다. */
const MAX_COLUMNS = 10;

/**
 * 모눈 위 기운 정사각형들. `left` 는 왼쪽 변을 왼쪽으로, `right` 는 오른쪽 변을 오른쪽으로 돌려
 * 수직선에 내린 점 이름이다. `numbers` 를 주면 밑점 이름을 `A(-1)` 꼴로 적는다.
 * 이름은 모눈 선을 피해 칸 안(대각선 쪽)에 앉힌다.
 */
function gridSquares(
  squares: readonly {
    at: number;
    tilt: Tilt;
    names: readonly [string, string, string, string];
    left?: string;
    right?: string;
  }[],
  numbers: boolean,
) {
  const sheet = new Sheet(CELL);
  const lo = Math.min(...squares.map((s) => s.at - reachOf(s.tilt)));
  const hi = Math.max(...squares.map((s) => s.at + reachOf(s.tilt)));
  const top = Math.max(...squares.map((s) => s.tilt.p + s.tilt.q)) + 1;
  const faint = { stroke_width: 0.6, dash: "1.5 2" };
  for (let x = lo; x <= hi; x += 1)
    sheet.line(`v${x - lo}`, [x, 0], [x, top], faint);
  for (let y = 1; y <= top; y += 1)
    sheet.line(`h${y}`, [lo, y], [hi, y], faint);
  sheet.line("axis", [lo - 0.6, 0], [hi + 0.6, 0], {
    arrows: "both",
    stroke_width: 1,
  });
  for (const { at, tilt, names, left, right } of squares) {
    const { p, q: h } = tilt;
    const len = Math.sqrt(area(tilt));
    const [base, L, T, R] = names;
    sheet.point(base, [at, 0], true);
    sheet.point(L, [at - h, p]);
    sheet.point(T, [at + p - h, p + h]);
    sheet.point(R, [at + p, h]);
    sheet.join(base, L);
    sheet.join(L, T);
    sheet.join(T, R);
    sheet.join(R, base);
    sheet.label(L, L, { position: "NW" });
    sheet.label(T, T, { position: p > h ? "NE" : "NW" });
    sheet.label(R, R, { position: "NE" });
    sheet.label(base, numbers ? M(`\\mathrm{${base}}(${at})`) : base, UNDER);
    const deg = (y: number, x: number) => (Math.atan2(y, x) * 180) / Math.PI;
    if (left) {
      sheet.point(left, [at - len, 0], true);
      sheet.sweep(`c${left}`, [at, 0], len, L, deg(p, -h), 180, left);
      sheet.label(left, left, UNDER);
    }
    if (right) {
      sheet.point(right, [at + len, 0], true);
      sheet.sweep(`c${right}`, [at, 0], len, R, deg(h, p), 0, right);
      sheet.label(right, right, UNDER);
    }
  }
  return sheet.spec();
}

/** 겹치지 않고 지면 폭에 드는 두 정사각형과 밑점 사이의 거리. */
function twoTilts(rng: Rng): { t1: Tilt; t2: Tilt; d: number } | null {
  const [t1, t2] = [pick(rng, TILTS), pick(rng, TILTS)];
  if (area(t1) === area(t2)) return null;
  const room = intBetween(rng, 1, 2);
  // 마주 보는 두 꼭짓점의 높이가 같으면 이름 둘이 한 칸에 겹친다.
  if (room === 1 && t1.q === t2.p) return null;
  const d = t1.p + t2.q + room;
  return reachOf(t1) + d + reachOf(t2) > MAX_COLUMNS ? null : { t1, t2, d };
}

/** 한 변이 수직선 위에 있는 정사각형 — 두 대각선을 양쪽으로 돌려 내린다. */
function diagonalFigure() {
  const sheet = new Sheet(78);
  sheet.line("axis", [-0.85, 0], [1.85, 0], {
    arrows: "both",
    stroke_width: 1,
  });
  sheet.point("A", [0, 1]);
  sheet.point("B", [0, 0]);
  sheet.point("C", [1, 0]);
  sheet.point("D", [1, 1]);
  for (const [a, b] of ["AB", "BC", "CD", "DA"]) sheet.join(a!, b!);
  sheet.join("A", "C", { stroke_width: 1 });
  sheet.join("B", "D", { stroke_width: 1 });
  sheet.point("P", [1 - Math.SQRT2, 0], true);
  sheet.point("Q", [Math.SQRT2, 0], true);
  sheet.sweep("cP", [1, 0], Math.SQRT2, "A", 135, 180, "P");
  sheet.sweep("cQ", [0, 0], Math.SQRT2, "D", 45, 0, "Q");
  sheet.label("A", "A", { position: "NW" });
  sheet.label("D", "D", { position: "NE" });
  for (const n of ["B", "C", "P", "Q"]) sheet.label(n, n, UNDER);
  return sheet.spec();
}

function backToOtherPoint(rng: Rng): MidGapBody {
  // 갈래는 먼저 정한다 — 되뽑을 때마다 고르면 조건이 빡빡한 모눈 벌이 드물어진다.
  const onGrid = coin(rng);
  return attempt(TRIES, (): MidGapBody | null => {
    const giveP = coin(rng);
    if (!onGrid) {
      const s = intBetween(rng, 1, 5);
      const b = intBetween(rng, -6, 5);
      const c = b + s;
      // 꼭짓점이 원점이면 그 자리를 찾을 까닭이 사라진다.
      if (b === 0 || c === 0) return null;
      const [P, Q] = [rad([c, 1], [-s, 2]), rad([b, 1], [s, 2])];
      const [given, find] = giveP ? [P, Q] : [Q, P];
      const len = radTex(rad([s, 2]));
      const [g, f] = giveP ? ["P", "Q"] : ["Q", "P"];
      const [near, far] = giveP ? ["C", "B"] : ["B", "C"];
      const [nearV, farV] = giveP ? [c, b] : [b, c];
      const ans = radAnswer(
        rng,
        find,
        [
          rad([nearV, 1], [giveP ? s : -s, 2]),
          rad([farV, 1], [giveP ? -s : s, 2]),
          rad([giveP ? c + s : b - s, 1], [giveP ? s : -s, 2]),
          rad([-farV, 1], [giveP ? s : -s, 2]),
          rad([farV, 1], [giveP ? 2 * s : -2 * s, 2]),
        ].filter((w) => radTex(w) !== radTex(given)),
      );
      if (!ans) return null;
      return {
        content: `그림은 수직선 위에 한 변의 길이가 ${M(s)}인 정사각형 ABCD를 그린 것이다. $\\overline{CA}=\\overline{CP}$, $\\overline{BD}=\\overline{BQ}$이고 점 ${g}에 대응하는 수가 ${M(radTex(given))}일 때, 점 ${f}에 대응하는 수를 구하시오.`,
        ...ans,
        solution: lines(
          `정사각형의 대각선의 길이는 ${M(`\\sqrt{${s}^{2}+${s}^{2}}=${len}`)}이므로 ${M(`\\overline{CP}=\\overline{BQ}=${len}`)}이다.`,
          `점 ${near}는 점 ${g}에서 ${giveP ? "오른쪽" : "왼쪽"}으로 ${M(len)}만큼 떨어져 있으므로 점 ${near}에 대응하는 수는 ${M(nearV)}이다.`,
          `한 변의 길이가 ${M(s)}이므로 점 ${far}에 대응하는 수는 ${M(`${nearV}${giveP ? "-" : "+"}${s}=${farV}`)}이다.`,
          `점 ${f}는 점 ${far}에서 ${giveP ? "오른쪽" : "왼쪽"}으로 ${M(len)}만큼 떨어져 있으므로 점 ${f}에 대응하는 수는 ${M(radTex(find))}이다.`,
        ),
        difficulty: "응용",
        facts: { s, b },
        figureSpec: diagonalFigure(),
      };
    }
    const two = twoTilts(rng);
    if (!two) return null;
    const { t1, t2, d } = two;
    const a = intNonzero(rng, -7, 4);
    const e = a + d;
    if (e === 0) return null;
    const [m1, m2] = [area(t1), area(t2)];
    const [P, Q] = [rad([a, 1], [-1, m1]), rad([e, 1], [1, m2])];
    const [given, find] = giveP ? [P, Q] : [Q, P];
    const sign = giveP ? 1 : -1;
    const [mg, mf] = giveP ? [m1, m2] : [m2, m1];
    const [baseG, baseF] = giveP ? [a, e] : [e, a];
    const ans = radAnswer(rng, find, [
      rad([baseF, 1], [sign, mg]),
      rad([baseG, 1], [sign, mf]),
      rad([baseG, 1], [sign, mg]),
      rad([baseF, 1], [-sign, mf]),
      rad([baseF + sign, 1], [sign, mf]),
    ]);
    if (!ans) return null;
    const g = giveP ? "P" : "Q";
    const f = giveP ? "Q" : "P";
    const [ng, nf] = giveP ? ["A", "E"] : ["E", "A"];
    const [sg, sf] = giveP ? ["AB", "EH"] : ["EH", "AB"];
    const [tg, tf] = giveP ? [t1, t2] : [t2, t1];
    const side = (name: string, t: Tilt) => {
      const [i, j] = [Math.max(t.p, t.q), Math.min(t.p, t.q)];
      const raw = `\\sqrt{${area(t)}}`;
      const easy = radTex(rad([1, area(t)]));
      return M(
        `\\overline{${name}}=\\sqrt{${i}^{2}+${j}^{2}}=${raw}${easy === raw ? "" : `=${easy}`}`,
      );
    };
    const toward = giveP ? "오른쪽" : "왼쪽";
    return {
      content: `그림은 한 눈금의 길이가 $1$인 모눈종이 위에 수직선과 두 정사각형 ABCD, EFGH를 그린 것이다. $\\overline{AB}=\\overline{AP}$, $\\overline{EH}=\\overline{EQ}$이고 점 ${g}에 대응하는 수가 ${M(radTex(given))}일 때, 점 ${f}에 대응하는 수를 구하시오.`,
      ...ans,
      solution: lines(
        `피타고라스 정리에 의하여 ${side(sg, tg)}이고 ${side(sf, tf)}이다.`,
        `점 ${ng}는 점 ${g}에서 ${toward}으로 ${M(radTex(rad([1, mg])))}만큼 떨어져 있으므로 점 ${ng}에 대응하는 수는 ${M(baseG)}이다.`,
        `모눈에서 두 점 A, E 사이의 거리가 ${M(d)}이므로 점 ${nf}에 대응하는 수는 ${M(`${baseG}${giveP ? "+" : "-"}${d}=${baseF}`)}이다.`,
        `점 ${f}는 점 ${nf}에서 ${toward}으로 ${M(radTex(rad([1, mf])))}만큼 떨어져 있으므로 점 ${f}에 대응하는 수는 ${M(radTex(find))}이다.`,
      ),
      difficulty: "심화하",
      facts: { a, d },
      figureSpec: gridSquares(
        [
          { at: a, tilt: t1, names: ["A", "B", "C", "D"], left: "P" },
          { at: e, tilt: t2, names: ["E", "F", "G", "H"], right: "Q" },
        ],
        false,
      ),
    };
  });
}

function gridDifference(rng: Rng): MidGapBody {
  const single = rng() < 0.4;
  return attempt(TRIES, () => {
    const a = intNonzero(rng, -5, 5);
    const one = pick(rng, TILTS);
    const two = single ? { t1: one, t2: one, d: 0 } : twoTilts(rng);
    if (!two) return null;
    const { t1, t2, d } = two;
    const e = a + d;
    if (e === 0) return null;
    const [m1, m2] = [area(t1), area(t2)];
    const P = rad([a, 1], [-1, m1]);
    const Q = rad([e, 1], [1, m2]);
    const [pT, qT] = [radTex(P), radTex(Q)];
    // 한 정사각형이면 `a-b` 에서 A 의 좌표가 지워진다 — A 의 좌표가 남는 식을 묻는다.
    const form = pick(
      rng,
      single
        ? [
            { ask: "2a-b", i: 2, j: -1, put: `2(${pT})-(${qT})` },
            { ask: "2b-a", i: -1, j: 2, put: `2(${qT})-(${pT})` },
            { ask: "2a+b", i: 2, j: 1, put: `2(${pT})+(${qT})` },
            { ask: "a+2b", i: 1, j: 2, put: `${pT}+2(${qT})` },
          ]
        : [
            { ask: "a-b", i: 1, j: -1, put: `${pT}-(${qT})` },
            { ask: "b-a", i: -1, j: 1, put: `${qT}-(${pT})` },
          ],
    );
    const { ask, i, j, put } = form;
    const mix = (x: Rad, y: Rad) => radAdd(radScale(x, i), radScale(y, j));
    const value = mix(P, Q);
    const sign = -i;
    const gap = e - a;
    const [aName, eName] = [
      M(`\\mathrm{A}(${a})`),
      M(`\\mathrm{${single ? "A" : "E"}}(${e})`),
    ];
    const ans = radAnswer(
      rng,
      value,
      single
        ? [
            // 두 점을 바꿔 봄 · 부호 실수 · 2 를 분배하지 않음 · A 의 좌표를 빠뜨림
            mix(Q, P),
            mix(P, radScale(Q, -1)),
            radAdd(value, radScale(i === 2 ? P : Q, -1)),
            rad([j - i, m1]),
            radScale(value, -1),
          ]
        : [
            radScale(value, -1),
            rad([sign * gap, 1], [sign, m1], [-sign, m2]),
            rad([sign * gap, 1], [-sign, m1], [-sign, m2]),
            rad([sign, m1], [sign, m2]),
            rad([a + e, 1], [-1, m1], [1, m2]),
          ],
    );
    if (!ans) return null;
    const side = (names: string, t: Tilt) => {
      const [far, near] = [Math.max(t.p, t.q), Math.min(t.p, t.q)];
      const raw = `\\sqrt{${area(t)}}`;
      const easy = radTex(rad([1, area(t)]));
      return M(
        `${names}=\\sqrt{${far}^{2}+${near}^{2}}=${raw}${easy === raw ? "" : `=${easy}`}`,
      );
    };
    return {
      content: single
        ? `그림은 한 눈금의 길이가 $1$인 모눈종이 위에 수직선과 정사각형 ABCD를 그린 것이다. $\\overline{AB}=\\overline{AP}$, $\\overline{AD}=\\overline{AQ}$이고 두 점 P, Q에 대응하는 수를 각각 $a$, $b$라고 할 때, ${M(ask)}의 값을 구하시오.`
        : `그림은 한 눈금의 길이가 $1$인 모눈종이 위에 수직선과 두 정사각형 ABCD, EFGH를 그린 것이다. $\\overline{AB}=\\overline{AP}$, $\\overline{EH}=\\overline{EQ}$이고 두 점 P, Q에 대응하는 수를 각각 $a$, $b$라고 할 때, ${M(ask)}의 값을 구하시오.`,
      ...ans,
      solution: lines(
        single
          ? `정사각형의 한 변의 길이는 피타고라스 정리에 의하여 ${side("\\overline{AB}=\\overline{AD}", t1)}이다.`
          : `피타고라스 정리에 의하여 ${side("\\overline{AB}", t1)}이고 ${side("\\overline{EH}", t2)}이다.`,
        `점 P는 점 ${aName}에서 왼쪽으로 ${M(radTex(rad([1, m1])))}만큼 떨어져 있으므로 ${M(`a=${pT}`)}이다.`,
        `점 Q는 점 ${eName}에서 오른쪽으로 ${M(radTex(rad([1, m2])))}만큼 떨어져 있으므로 ${M(`b=${qT}`)}이다.`,
        `따라서 ${M(`${ask}=${put}=${radTex(value)}`)}이다.`,
      ),
      difficulty: "심화하",
      facts: { a, e },
      figureSpec: gridSquares(
        single
          ? [
              {
                at: a,
                tilt: t1,
                names: ["A", "B", "C", "D"],
                left: "P",
                right: "Q",
              },
            ]
          : [
              { at: a, tilt: t1, names: ["A", "B", "C", "D"], left: "P" },
              { at: e, tilt: t2, names: ["E", "F", "G", "H"], right: "Q" },
            ],
        true,
      ),
    };
  });
}

// ───────────────────────────── 041 함숫값으로 상수 정하기 ─────────────────────────────

function constantFromValue(rng: Rng): MidGapBody {
  return attempt(TRIES, (): MidGapBody | null => {
    const a = intNonzero(rng, -4, 4);
    const kind = pick(rng, ["k", "shared", "two"] as const);
    const xs = pickDistinct(rng, [-4, -3, -2, -1, 1, 2, 3, 4], 3);
    const [u, v, w] = xs as [number, number, number];
    const sq = (x: number) =>
      `${lead(a)}${a === 1 || a === -1 ? "" : "\\times "}${par(x)}^{2}`;
    if (kind === "k") {
      const k = intNonzero(rng, -9, 9);
      if (u === -v) return null;
      const f = (x: number) => a * x * x + k;
      if (f(v) === 0 || f(u) === 0) return null;
      return {
        content: `이차함수 ${M(`f(x)=${lead(a)}x^{2}+k`)}에서 ${M(`f(${u})=${f(u)}`)}일 때, ${M(`f(${v})`)}의 값을 구하시오. (단, $k$는 상수)`,
        answer: M(f(v)),
        solution: lines(
          `${M(`f(${u})=${f(u)}`)}이므로 ${M(`${sq(u)}+k=${f(u)}`)}이다.`,
          `즉, ${M(`${a * u * u}+k=${f(u)}`)}에서 ${M(`k=${k}`)}이므로 ${M(`f(x)=${poly(a, 0, k)}`)}이다.`,
          `따라서 ${M(`f(${v})=${sq(v)}${tail(k)}=${f(v)}`)}이다.`,
        ),
        difficulty: "기본",
        facts: { a, k },
      };
    }
    if (kind === "shared") {
      const c = intNonzero(rng, -4, 4);
      const t = pick(rng, [2, 3, -1, -2]);
      const e = intNonzero(rng, -6, 6);
      const f = (x: number) => a * x * x + c * x + t * c + e;
      const slope = u + t;
      if (slope === 0 || f(v) === 0 || Math.abs(f(v)) > 60) return null;
      const known = a * u * u + e;
      if (known === 0) return null;
      return {
        content: `이차함수 ${M(`f(x)=${lead(a)}x^{2}+ax${t < 0 ? "-" : "+"}${Math.abs(t) === 1 ? "" : Math.abs(t)}a${tail(e)}`)}에 대하여 ${M(`f(${u})=${f(u)}`)}일 때, ${M(`f(${v})`)}의 값을 구하시오. (단, $a$는 상수)`,
        answer: M(f(v)),
        solution: lines(
          `${M(
            `f(${u})=${sq(u)}${joinSigned([
              [1, ""],
              [u, "a"],
              [t, "a"],
            ]).slice(1)}${tail(e)}=${f(u)}`,
          )}이다.`,
          `정리하면 ${M(`${lead(slope)}a${tail(known)}=${f(u)}`)}이므로 ${M(`a=${c}`)}이다.`,
          `따라서 ${M(`f(x)=${poly(a, c, t * c + e)}`)}이므로 ${M(`f(${v})=${f(v)}`)}이다.`,
        ),
        difficulty: "기본",
        facts: { a, c },
      };
    }
    const b = intNonzero(rng, -6, 6);
    const c = intNonzero(rng, -8, 8);
    const f = (x: number) => a * x * x + b * x + c;
    if (u === -v || [u, v, w].some((x) => Math.abs(f(x)) > 50)) return null;
    if (f(w) === 0) return null;
    const eq = (x: number) => M(`${lead(x)}a+b=${f(x) - a * x * x}`);
    return {
      content: `이차함수 ${M(`f(x)=${lead(a)}x^{2}+ax+b`)}에서 ${M(`f(${u})=${f(u)}`)}, ${M(`f(${v})=${f(v)}`)}일 때, ${M(`f(${w})`)}의 값을 구하시오. (단, $a$, $b$는 상수)`,
      answer: M(f(w)),
      solution: lines(
        `${M(`f(${u})=${f(u)}`)}이므로 ${M(`${a * u * u}${tail(u).replace(/1$/, "")}a+b=${f(u)}`)}, 즉 ${eq(u)}이다.`,
        `${M(`f(${v})=${f(v)}`)}이므로 ${M(`${a * v * v}${tail(v).replace(/1$/, "")}a+b=${f(v)}`)}, 즉 ${eq(v)}이다.`,
        `두 식을 연립하여 풀면 ${M(`a=${b}`)}, ${M(`b=${c}`)}이므로 ${M(`f(x)=${poly(a, b, c)}`)}이다.`,
        `따라서 ${M(`f(${w})=${a * w * w}${tail(b * w)}${tail(c)}=${f(w)}`)}이다.`,
      ),
      difficulty: "응용",
      facts: { a, b, c },
    };
  });
}

// ───────────────────────────── 050 정수 부분 · 소수 부분 ─────────────────────────────

/** `m+k\sqrt{r}` (`k` 는 음수도)의 범위와 정수 부분. */
function bounds(m: number, k: number, r: number) {
  const K = k * k * r;
  const t = Math.floor(Math.sqrt(K));
  const whole = k > 0 ? m + t : m - t - 1;
  const value = rad([m, 1], [k, r]);
  const root = radTex(rad([Math.abs(k), r]));
  const first =
    Math.abs(k) === 1
      ? `${M(`\\sqrt{${t * t}}<\\sqrt{${K}}<\\sqrt{${(t + 1) ** 2}}`)}이므로 ${M(`${t}<${root}<${t + 1}`)}이다.`
      : `${M(`${root}=\\sqrt{${K}}`)}이고 ${M(`\\sqrt{${t * t}}<\\sqrt{${K}}<\\sqrt{${(t + 1) ** 2}}`)}이므로 ${M(`${t}<${root}<${t + 1}`)}이다.`;
  const range = `${whole}<${radTex(value)}<${whole + 1}`;
  const second =
    k > 0
      ? `각 변에 ${M(m)}${eul(String(m))} 더하면 ${M(range)}이다.`
      : `${M(`-${t + 1}<-${root}<-${t}`)}의 각 변에 ${M(m)}${eul(String(m))} 더하면 ${M(range)}이다.`;
  return { value, whole, first, second, part: radSub(value, rad([whole, 1])) };
}

function wholeAndFraction(rng: Rng): MidGapBody {
  return attempt(TRIES, (): MidGapBody | null => {
    const r = pick(rng, [2, 3, 5, 6, 7, 10, 11]);
    const mix = (i: number, j: number) => (a: Rad, b: Rad) =>
      radAdd(radScale(a, i), radScale(b, j));
    const asks = [
      { e: "a-b", f: mix(1, -1), put: (a: string, b: string) => `${a}-(${b})` },
      { e: "ab", f: radMul, put: (a: string, b: string) => `${par(a)}(${b})` },
      {
        e: "2a-b",
        f: mix(2, -1),
        put: (a: string, b: string) =>
          `2${/[+-]/.test(a) ? "" : "\\times "}${par(a)}-(${b})`,
      },
      {
        e: "a+2b",
        f: mix(1, 2),
        put: (a: string, b: string) => `${a}+2(${b})`,
      },
    ];
    const ask = pick(rng, asks);
    if (rng() < 0.65) {
      const k = pick(rng, [1, 2, 3, 4]) * (rng() < 0.7 ? -1 : 1);
      const m = intBetween(rng, 1, 12);
      const N = bounds(m, k, r);
      if (N.whole < 1 || k * k * r > 120) return null;
      if (ask.e === "ab" && N.whole === 1) return null;
      const a = rad([N.whole, 1]);
      const value = ask.f(a, N.part);
      // 정수 부분을 하나 크게 · 작게 잡았거나, 빼는 수의 정수 부분을 그대로 쓴 결과
      const wrong = (w: number) =>
        ask.f(rad([w, 1]), radSub(N.value, rad([w, 1])));
      const ans = radAnswer(rng, value, [
        wrong(N.whole + 1),
        wrong(N.whole - 1),
        ask.f(a, radScale(N.part, -1)),
        ask.f(N.part, a),
        wrong(m),
        radScale(value, -1),
      ]);
      if (!ans) return null;
      const [aT, bT, vT] = [String(N.whole), radTex(N.part), radTex(value)];
      const nT = radTex(N.value);
      return {
        content: `${M(nT)}의 정수 부분을 $a$, 소수 부분을 $b$라고 할 때, ${M(ask.e)}의 값을 구하시오.`,
        ...ans,
        solution: lines(
          N.first,
          N.second,
          `따라서 정수 부분은 ${M(`a=${aT}`)}이고, 소수 부분은 ${M(`b=(${nT})-${aT}=${bT}`)}이다.`,
          `그러므로 ${M(`${ask.e}=${ask.put(aT, bT)}=${vT}`)}이다.`,
        ),
        difficulty: "심화하",
        facts: { m, k, r },
      };
    }
    const [m1, m2] = [intBetween(rng, 1, 6), intBetween(rng, 4, 12)];
    const swap = coin(rng);
    const s = pick(rng, [1, 1, 2]);
    const [A, B] = swap
      ? [bounds(m2, -s, r), bounds(m1, s, r)]
      : [bounds(m1, s, r), bounds(m2, -s, r)];
    if (A.whole < 1 || B.whole < 1 || m1 === m2) return null;
    const value = ask.f(A.part, B.part);
    const one = rad([1, 1]);
    const ans = radAnswer(rng, value, [
      radScale(value, -1),
      ask.f(radAdd(A.part, one), B.part),
      ask.f(A.part, radAdd(B.part, one)),
      ask.f(radSub(A.part, one), B.part),
      ask.f(B.part, A.part),
      ask.f(A.part, radSub(B.part, one)),
    ]);
    if (!ans) return null;
    const [aT, bT] = [radTex(A.part), radTex(B.part)];
    const line = (x: typeof A, name: string) =>
      `${x.second.replace(/이다\.$/, "이므로")} ${M(`${name}=(${radTex(x.value)})-${x.whole}=${radTex(x.part)}`)}이다.`;
    return {
      content: `${M(radTex(A.value))}의 소수 부분을 $a$, ${M(radTex(B.value))}의 소수 부분을 $b$라고 할 때, ${M(ask.e)}의 값을 구하시오.`,
      ...ans,
      solution: lines(
        A.first,
        line(A, "a"),
        line(B, "b"),
        `따라서 ${M(`${ask.e}=${ask.put(aT, bT)}=${radTex(value)}`)}이다.`,
      ),
      difficulty: "심화하",
      facts: { m1, m2, r },
    };
  });
}

// ───────────────────────────── 059 유리화한 뒤 계수 비교 ─────────────────────────────

/** `\dfrac{c\sqrt{m}}{k\sqrt{n}}` — 유리화한 값과 풀이. `m=1` 이면 분자는 정수다. */
function quotient(c: number, m: number, k: number, n: number) {
  const [s, r] = split(n);
  const num = m === 1 ? String(c) : `${c === 1 ? "" : c}\\sqrt{${m}}`;
  const den = (x: number, y: number) => `${x === 1 ? "" : x}\\sqrt{${y}}`;
  const value = rad([q(c, k * n), m * n]);
  const shown = `\\dfrac{${num}}{${den(k, n)}}`;
  const eased = s === 1 ? "" : `=\\dfrac{${num}}{${den(k * s, r)}}`;
  const up = `${num}\\times \\sqrt{${r}}`;
  return {
    value,
    shown,
    step: `${shown}${eased}=\\dfrac{${up}}{${den(k * s, r)}\\times \\sqrt{${r}}}=${radTex(value)}`,
  };
}

function compareAfterRationalize(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    const make = () => {
      const m = pick(rng, [1, 1, 2, 3, 5, 6, 7]);
      const n = pick(rng, [2, 3, 5, 6, 7, 8, 10, 12, 18, 20, 27, 32, 45, 50]);
      const c = intBetween(rng, m === 1 ? 2 : 1, 12);
      const k = pick(rng, [1, 1, 2, 3]);
      if (gcd(m, n) !== 1 || gcd(c, k) !== 1) return null;
      const x = quotient(c, m, k, n);
      const only = termsOf(x.value)[0];
      if (!only) return null;
      const [coef, r] = only;
      if (r === 1 || r > 42 || coef.d > 12 || (coef.n === 1 && coef.d === 1))
        return null;
      return { ...x, coef, r };
    };
    const [A, B] = [make(), make()];
    if (!A || !B || A.shown === B.shown || A.r === B.r) return null;
    if (A.coef.d === 1 && B.coef.d === 1) return null;
    const v = qMul(A.coef, B.coef);
    if (v.d > 12 || v.n > 20 || qValue(v) === 1) return null;
    return {
      content: `${M(`${A.shown}=a\\sqrt{${A.r}}`)}, ${M(`${B.shown}=b\\sqrt{${B.r}}`)}일 때, 유리수 $a$, $b$에 대하여 $ab$의 값을 구하시오.`,
      answer: M(qTex(v)),
      solution: lines(
        `첫째 식의 좌변을 유리화하면 ${M(A.step)}이다.`,
        `$a\\sqrt{${A.r}}$${gwa(String(A.r))} 비교하면 ${M(`a=${qTex(A.coef)}`)}이다.`,
        `둘째 식의 좌변을 유리화하면 ${M(B.step)}이다.`,
        `$b\\sqrt{${B.r}}$${gwa(String(B.r))} 비교하면 ${M(`b=${qTex(B.coef)}`)}이다.`,
        `따라서 ${M(`ab=${qTex(A.coef)}\\times ${qTex(B.coef)}=${qTex(v)}`)}이다.`,
      ),
      difficulty: "응용",
      facts: {},
    };
  });
}

// ───────────────────────────── 060 켤레 분모의 합과 차 ─────────────────────────────

function conjugateSum(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    const pair = rootPair(rng);
    if (!pair) return null;
    const [m, n] = pair;
    const D = m - n;
    const [S, T] = [`${rt(m)}+${rt(n)}`, `${rt(m)}-${rt(n)}`];
    const [plus, less] = [rad([1, m], [1, n]), rad([1, m], [-1, n])];
    const kind = pick(rng, ["ratio", "number", "number", "root"] as const);
    const k = intBetween(rng, 1, 6);
    /** 분모가 `\sqrt{m}-\sqrt{n}` 인가 — 분자는 갈래에 따라. */
    const make = (denMinus: boolean) => {
      const [den, conj, conjV] = denMinus ? [T, S, plus] : [S, T, less];
      const inner = denMinus ? m : n;
      const [num, numV] =
        kind === "ratio"
          ? [conj, conjV]
          : kind === "number"
            ? [String(k), rad([k, 1])]
            : [rt(inner), rad([1, inner])];
      const value = radScale(radMul(numV, conjV), q(1, D));
      const top =
        kind === "ratio"
          ? `(${conj})^{2}`
          : num === "1"
            ? conj
            : `${num}(${conj})`;
      return {
        tex: `\\dfrac{${num}}{${den}}`,
        value,
        step: `\\dfrac{${num}}{${den}}=\\dfrac{${top}}{(${den})(${conj})}=${radTex(value)}`,
      };
    };
    const first = coin(rng);
    const [A, B] = [make(first), make(!first)];
    const add = coin(rng);
    const [sum, diff] = [radAdd(A.value, B.value), radSub(A.value, B.value)];
    const value = add ? sum : diff;
    if ([...value.values()].some((c) => c.d > 3 || Math.abs(c.n) > 60))
      return null;
    if ([...A.value.values()].some((c) => c.d > 7)) return null;
    const ans = radAnswer(rng, value, [
      radScale(value, -1),
      radScale(value, q(1, 2)),
      radScale(value, 2),
      add ? diff : sum,
      radScale(value, D),
      radScale(value, -2),
    ]);
    if (!ans) return null;
    const bT = radTex(B.value);
    return {
      content: `다음 식의 값을 구하시오.\n${M(`${A.tex}${add ? "+" : "-"}${B.tex}`)}`,
      ...ans,
      solution: lines(
        `분모와 분자에 각각 $${first ? S : T}$${eul(rt(n))} 곱하면 ${M(A.step)}이다.`,
        `같은 방법으로 $${first ? T : S}$${eul(rt(n))} 곱하면 ${M(B.step)}이다.`,
        `따라서 구하는 값은 ${M(`${par(radTex(A.value))}${add ? "+" : "-"}${par(bT)}=${radTex(value)}`)}이다.`,
      ),
      difficulty: "응용",
      facts: { m, n },
    };
  });
}

// ───────────────────────────── 065 x축 대칭인 그래프 ─────────────────────────────

function mirroredPoint(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    const a = q(intNonzero(rng, -5, 5), pick(rng, [1, 1, 1, 2, 3]));
    const f = (x: number): number | null => {
      const v = qMul(a, q(-x * x));
      return v.d === 1 ? v.n : null;
    };
    const sq = (c: Q) => `y=${c.d === 1 ? lead(c.n) : qTex(c)}x^{2}`;
    const neg = q(-a.n, a.d);
    const x = intNonzero(rng, -6, 6);
    const y = f(x);
    if (y === null || Math.abs(x) === 1 || Math.abs(y) > 80) return null;
    const flip = `$x$축에 대하여 대칭인 그래프의 식은 $y$ 대신 $-y$를 대입한 것이므로 ${M(sq(neg))}이다.`;
    const at = (v: number) =>
      neg.d === 1
        ? `${lead(neg.n)}${Math.abs(neg.n) === 1 ? "" : "\\times "}${par(v)}^{2}`
        : `${qTex(neg)}\\times ${par(v)}^{2}`;
    const kind = pick(rng, ["y", "x", "a", "two"] as const);
    const stem = (tex: string, points: string, last: string) =>
      `이차함수 ${M(tex)}의 그래프와 $x$축에 대하여 대칭인 그래프가 ${points} 지날 때, ${last}`;
    const base = { difficulty: "기본", facts: { x, y } } as const;
    if (kind === "y")
      return {
        ...base,
        content: stem(sq(a), `점 ${M(`(${x}, k)`)}를`, "$k$의 값을 구하시오."),
        answer: M(y),
        solution: lines(
          flip,
          `이 그래프가 점 ${M(`(${x}, k)`)}를 지나므로 ${M(`k=${at(x)}`)}이다.`,
          `따라서 ${M(`k=${y}`)}이다.`,
        ),
      };
    if (kind === "x")
      return {
        ...base,
        content: stem(
          sq(a),
          `점 ${M(`(k, ${y})`)}${eul(String(y))}`,
          `${x > 0 ? "양수" : "음수"} $k$의 값을 구하시오.`,
        ),
        answer: M(x),
        solution: lines(
          flip,
          `이 그래프가 점 ${M(`(k, ${y})`)}${eul(String(y))} 지나므로 ${M(`${y}=${sq(neg).slice(2).replace("x", "k")}`)}이다.`,
          `즉, ${M(`k^{2}=${x * x}`)}이고 ${M(`k${x > 0 ? ">" : "<"}0`)}이므로 ${M(`k=${x}`)}이다.`,
        ),
      };
    if (kind === "a")
      return {
        ...base,
        content: stem(
          "y=ax^{2}",
          `점 ${M(`(${x}, ${y})`)}${eul(String(y))}`,
          "상수 $a$의 값을 구하시오.",
        ),
        answer: M(qTex(a)),
        solution: lines(
          "$x$축에 대하여 대칭인 그래프의 식은 $y$ 대신 $-y$를 대입한 것이므로 $y=-ax^{2}$이다.",
          `이 그래프가 점 ${M(`(${x}, ${y})`)}${eul(String(y))} 지나므로 ${M(`${y}=-a\\times ${par(x)}^{2}`)}이다.`,
          `즉, ${M(`${y}=${-x * x}a`)}이므로 ${M(`a=${qTex(a)}`)}이다.`,
        ),
      };
    const x2 = intNonzero(rng, -6, 6);
    const y2 = f(x2);
    if (y2 === null || Math.abs(x2) === Math.abs(x) || Math.abs(x2) === 1)
      return null;
    const total = y + x2;
    if (total === 0 || Math.abs(y2) > 80) return null;
    return {
      ...base,
      difficulty: "응용",
      content: `${stem(sq(a), `두 점 ${M(`(${x}, m)`)}, ${M(`(n, ${y2})`)}${eul(String(y2))}`, "$m+n$의 값을 구하시오.")} (단, ${M(`n${x2 > 0 ? ">" : "<"}0`)})`,
      answer: M(total),
      solution: lines(
        flip,
        `점 ${M(`(${x}, m)`)}을 지나므로 ${M(`m=${at(x)}=${y}`)}이다.`,
        `점 ${M(`(n, ${y2})`)}${eul(String(y2))} 지나므로 ${M(`${y2}=${sq(neg).slice(2).replace("x", "n")}`)}, 즉 ${M(`n^{2}=${x2 * x2}`)}이다.`,
        `${M(`n${x2 > 0 ? ">" : "<"}0`)}이므로 ${M(`n=${x2}`)}이고, ${M(`m+n=${y}+${par(x2)}=${total}`)}이다.`,
      ),
    };
  });
}

// ───────────────────────────── 070 서로의 꼭짓점 ─────────────────────────────

function mutualVertices(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    const A = pick(rng, [-2, -1, -1, 1, 1, 2]);
    const m = intBetween(rng, -4, 4);
    const p = intNonzero(rng, -5, 5);
    if (p === m) return null;
    const gap = A * (p - m) ** 2;
    const zero = coin(rng);
    const n = zero ? -gap : intNonzero(rng, -9, 9);
    const b = n + gap;
    const g = generalOf(A, m, n);
    if (g.some((c) => Math.abs(c) > 40) || Math.abs(b) > 30) return null;
    if (Math.abs(n) > 40) return null;
    const a = -A;
    const f = `y=${generalTex(A, m, n)}`;
    const head =
      m === 0
        ? `${M(f)}의 그래프의 꼭짓점의 좌표는 ${M(`(0, ${n})`)}이다.`
        : `${M(f)}${eul(f)} 변형하면 ${M(`y=${vertexTex(A, m, n)}`)}이므로 꼭짓점의 좌표는 ${M(`(${m}, ${n})`)}이다.`;
    const inner = `(${minus(String(m), p)})^{2}`;
    const show = (one: string) =>
      coin(rng) ? `${M(f)}, ${M(one)}` : `${M(one)}, ${M(f)}`;
    if (zero) {
      const other = 2 * m - p;
      if (p * other > 0) return null;
      const value = a + p;
      if (value === 0) return null;
      const one = "y=a(x-p)^{2}";
      const fac = (r: number) => (r === 0 ? "p" : `(${minus("p", r)})`);
      return {
        content: `두 이차함수 ${show(one)}의 그래프가 서로의 꼭짓점을 지날 때, 상수 $a$, $p$에 대하여 $a+p$의 값을 구하시오. (단, ${M(`p${p > 0 ? ">" : "<"}0`)})`,
        answer: M(value),
        solution: lines(
          head,
          `$y=a(x-p)^{2}$의 그래프의 꼭짓점 $(p, 0)$이 ${M(f)}의 그래프 위에 있으므로 ${M(`${poly(...g).replaceAll("x", "p")}=0`)}이다.`,
          `즉, ${M(`${fac(other)}${fac(p)}=0`)}이고 ${M(`p${p > 0 ? ">" : "<"}0`)}이므로 ${M(`p=${p}`)}이다.`,
          `또 ${M(`y=a${`(${minus("x", p)})`}^{2}`)}의 그래프가 점 ${M(`(${m}, ${n})`)}${eul(String(n))} 지나므로 ${M(`${n}=a\\times ${inner}`)}에서 ${M(`a=${a}`)}이다.`,
          `따라서 ${M(`a+p=${a}+${par(p)}=${value}`)}이다.`,
        ),
        difficulty: "심화하",
        facts: { A, m, n, p },
      };
    }
    if (b === 0) return null;
    const [ask, value] = pick(rng, [
      ["a+b", a + b],
      ["a+b", a + b],
      ["ab", a * b],
    ] as const);
    if (value === 0) return null;
    const one = `y=a(${minus("x", p)})^{2}+b`;
    const times = Math.abs(A) === 1 ? "" : "\\times ";
    const at = `${lead(A)}${times}${par(minus(String(p), m))}^{2}${tail(n)}`;
    return {
      content: `두 이차함수 ${show(one)}의 그래프가 서로의 꼭짓점을 지날 때, 상수 $a$, $b$에 대하여 ${M(ask)}의 값을 구하시오.`,
      answer: M(value),
      solution: lines(
        head,
        `${M(one)}의 그래프의 꼭짓점 ${M(`(${p}, b)`)}가 ${M(f)}의 그래프 위에 있으므로 ${M(`b=${at}=${b}`)}이다.`,
        `또 ${M(`y=a(${minus("x", p)})^{2}${tail(b)}`)}의 그래프가 점 ${M(`(${m}, ${n})`)}${eul(String(n))} 지나므로 ${M(`${n}=a\\times ${inner}${tail(b)}`)}에서 ${M(`a=${a}`)}이다.`,
        `따라서 ${M(`${ask}=${ask === "ab" ? `${a}\\times ${par(b)}` : `${a}+${par(b)}`}=${value}`)}이다.`,
      ),
      difficulty: "심화하",
      facts: { A, m, n, p },
    };
  });
}

// ───────────────────────────── 075 큰 수의 분수식 ─────────────────────────────

function bigFraction(rng: Rng): MidGapBody {
  return attempt(TRIES, (): MidGapBody | null => {
    const kind = pick(rng, ["cancel", "difference", "product"] as const);
    const stem = (e: string) =>
      `인수분해를 이용하여 다음 식의 값을 구하시오.\n${M(e)}`;
    if (kind === "cancel") {
      const t = intBetween(rng, 2, 9);
      const K = intBetween(rng, 101, Math.min(999, Math.floor(2900 / t)));
      const s = intNonzero(rng, -5, 5);
      const r = intNonzero(rng, -5, 5);
      const N = K * t + s;
      if (r === s || r + s === 0 || N > 3000) return null;
      const mid = -(r + s);
      const top = `${N}^{2}${mid < 0 ? "-" : "+"}${Math.abs(mid) === 1 ? "" : `${Math.abs(mid)}\\times `}${N}${tail(r * s)}`;
      const bottom = `${K}\\times ${N}${r > 0 ? "-" : "+"}${K}${Math.abs(r) === 1 ? "" : `\\times ${Math.abs(r)}`}`;
      const fx = (k: number) => `(${minus("x", k)})`;
      const fn = (k: number) => `(${minus(String(N), k)})`;
      return {
        content: stem(`\\dfrac{${top}}{${bottom}}`),
        answer: M(t),
        solution: lines(
          `${M(`x=${N}`)}${ira(String(N))} 하면 분자는 ${M(`${poly(1, mid, r * s)}=${fx(r)}${fx(s)}`)}이다.`,
          `분모를 공통인수 ${M(K)}${ro(String(K))} 묶으면 ${M(`${K}${fx(r)}`)}이다.`,
          `약분하면 (주어진 식)${M(`=\\dfrac{${fn(r)}${fn(s)}}{${K}${fn(r)}}=\\dfrac{${N - s}}{${K}}=${t}`)}이다.`,
        ),
        difficulty: "심화하",
        facts: { N, K },
      };
    }
    if (kind === "difference") {
      const t = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9, -2, -3, -4, -5, -6]);
      const most = Math.min(200, Math.floor(550 / Math.abs(t)));
      const X = intBetween(rng, 10, most) * 10;
      const Y = intBetween(rng, 2, 25);
      const [sum, dif] = [X + Y, X - Y];
      const common = coin(rng) ? sum : dif;
      const other = common === sum ? dif : sum;
      const small = intBetween(rng, 3, 60);
      const big = small + Math.abs(t) * other;
      if (big > 6000) return null;
      const [u, v] = t > 0 ? [big, small] : [small, big];
      return {
        content: stem(
          `\\dfrac{${common}\\times ${u}-${common}\\times ${v}}{${X}^{2}-${Y * Y}}`,
        ),
        answer: M(t),
        solution: lines(
          `분자를 공통인수로 묶으면 ${M(`${common}\\times (${u}-${v})=${common}\\times ${par(u - v)}`)}이다.`,
          `${M(`${Y * Y}=${Y}^{2}`)}이므로 분모를 제곱의 차로 보고 인수분해하면 ${M(`(${X}+${Y})(${X}-${Y})=${sum}\\times ${dif}`)}이다.`,
          `약분하면 (주어진 식)${M(`=\\dfrac{${common}\\times ${par(u - v)}}{${sum}\\times ${dif}}=\\dfrac{${u - v}}{${other}}=${t}`)}이다.`,
        ),
        difficulty: "심화하",
        facts: { X, Y },
      };
    }
    // (A²-B²)/(C²-1) × ((C-1)u+(C-1)v)/(L²+L·2B), L=A-B
    const B = intBetween(rng, 3, 15);
    const L = intBetween(rng, 20, 200) * 10;
    const A = L + B;
    const C = pick(rng, [49, 59, 79, 99, 119, 149, 199, 299]);
    const v = q(intBetween(rng, 1, 9), pick(rng, [2, 3, 4, 5, 6]));
    if (((C + 1) * v.n) % v.d !== 0 || v.d === 1) return null;
    const total = ((C + 1) * v.n) / v.d;
    if (total < 40 || total > 900) return null;
    const u = intBetween(rng, 11, total - 11);
    if (u === total - u || u % 10 === 0) return null;
    const w = total - u;
    return {
      content: stem(
        `\\dfrac{${A}^{2}-${B * B}}{${C}^{2}-1}\\times \\dfrac{${C - 1}\\times ${u}+${C - 1}\\times ${w}}{${L}^{2}+${L}\\times ${2 * B}}`,
      ),
      answer: M(qTex(v)),
      solution: lines(
        `제곱의 차를 인수분해하면 ${M(`${A}^{2}-${B}^{2}=${A + B}\\times ${L}`)}이고 ${M(`${C}^{2}-1^{2}=${C + 1}\\times ${C - 1}`)}이다.`,
        `공통인수로 묶으면 ${M(`${C - 1}\\times ${u}+${C - 1}\\times ${w}=${C - 1}\\times ${total}`)}이고 ${M(`${L}^{2}+${L}\\times ${2 * B}=${L}\\times ${L + 2 * B}`)}이다.`,
        `약분하면 (주어진 식)${M(`=\\dfrac{${A + B}\\times ${L}}{${C + 1}\\times ${C - 1}}\\times \\dfrac{${C - 1}\\times ${total}}{${L}\\times ${L + 2 * B}}=\\dfrac{${total}}{${C + 1}}${v.d === 1 || total !== v.n ? `=${qTex(v)}` : ""}`)}이다.`,
      ),
      difficulty: "심화중",
      facts: { A, B, C },
    };
  });
}

// ───────────────────────────── 078 근호 혼합 계산 ─────────────────────────────

/** `c\sqrt{n}` 또는 `\dfrac{c}{\sqrt{n}}` 한 조각. */
type Piece = { c: number; n: number; under: boolean };
const pieceTex = ({ c, n, under }: Piece) =>
  under ? `\\dfrac{${c}}{\\sqrt{${n}}}` : `${c === 1 ? "" : c}\\sqrt{${n}}`;
const pieceValue = ({ c, n, under }: Piece) =>
  under ? rad([q(c, n), n]) : rad([c, n]);

function mixedRoots(rng: Rng): MidGapBody {
  return attempt(TRIES, () => {
    const r = pick(rng, [2, 3, 5, 6, 10, 15]);
    /** 바깥 인수와 괄호 — 하나는 유리수, 하나는 `\sqrt{r}` 가 된다. */
    const make = (outer: Piece, under: boolean) => {
      const wild = split(outer.n * r)[1];
      if (wild === 1) return null;
      const part = (base: number, u: boolean): Piece => ({
        c: intBetween(rng, 1, 6),
        n: base * pick(rng, [1, 1, 4, 9]),
        under: u,
      });
      const flip = coin(rng);
      const inside = [
        part(flip ? outer.n : wild, false),
        part(flip ? wild : outer.n, under),
      ] as const;
      if (inside.some((x) => x.n > 60)) return null;
      const sign = coin(rng) ? 1 : -1;
      const products = inside.map((x, i) =>
        radScale(radMul(pieceValue(outer), pieceValue(x)), i === 1 ? sign : 1),
      );
      return {
        tex: `${pieceTex(outer)}\\left(${pieceTex(inside[0])}${sign > 0 ? "+" : "-"}${pieceTex(inside[1])}\\right)`,
        value: radAdd(...products),
        parts: products,
        /** 분배한 뒤에도 근호가 분모에 남아 유리화해야 하는가. */
        rationalize: under
          ? outer.n % inside[1].n !== 0
          : inside.some((x) => x.n % outer.n !== 0),
      };
    };
    const D = pick(rng, [2, 3, 5, 6]);
    const first = make(
      { c: 1, n: pick(rng, [2, 3, 5, 6]), under: false },
      true,
    );
    const second = make({ c: intBetween(rng, 1, 6), n: D, under: true }, false);
    if (!first || !second) return null;
    if (!first.rationalize && !second.rationalize) return null;
    const sign = coin(rng) ? 1 : -1;
    const value = radAdd(first.value, radScale(second.value, sign));
    const [k, w] = [value.get(1), value.get(r)];
    if (!k || !w || value.size !== 2 || k.d !== 1 || w.d > 3) return null;
    if (Math.abs(k.n) > 30 || Math.abs(w.n) > 20) return null;
    const all = [...first.parts, ...second.parts];
    if (all.some((x) => [...x.values()].some((c) => c.d > 6))) return null;
    // 두 괄호 모두 두 항이 남아야 동류항 정리가 뜻을 갖는다.
    if (first.value.size !== 2 || second.value.size !== 2) return null;
    const ans = radAnswer(rng, value, [
      radAdd(first.value, radScale(second.value, -sign)),
      rad([k, 1], [q(-w.n, w.d), r]),
      rad([q(-k.n), 1], [w, r]),
      // 빼는 괄호의 둘째 항 부호를 안 바꾼 결과
      radAdd(
        first.value,
        radScale(second.parts[0]!, sign),
        radScale(second.parts[1]!, -sign),
      ),
      radScale(value, -1),
    ]);
    if (!ans) return null;
    const ordered = (s: number, x: typeof first) =>
      x.parts
        .map((v, i) => {
          const t = radTex(radScale(v, s));
          return i > 0 && !t.startsWith("-") ? `+${t}` : t;
        })
        .join("");
    const rest = ordered(sign, second);
    return {
      content: `다음 식을 계산하시오.\n${M(`${first.tex}${sign > 0 ? "+" : "-"}${second.tex}`)}`,
      ...ans,
      solution: lines(
        `분배법칙으로 첫째 괄호를 풀어 ${first.rationalize ? "분모를 유리화하면" : "정리하면"} ${M(`${first.tex}=${ordered(1, first)}`)}이다.`,
        `분배법칙으로 둘째 괄호를 풀어 ${second.rationalize ? "분모를 유리화하면" : "정리하면"} ${M(`${second.tex}=${ordered(1, second)}`)}이다.`,
        `두 결과를 ${sign > 0 ? "더하면" : "빼면"} ${M(`${ordered(1, first)}${rest.startsWith("-") ? "" : "+"}${rest}`)}이다.`,
        `유리수끼리, 근호 안의 수가 같은 것끼리 모으면 ${M(radTex(value))}이다.`,
      ),
      difficulty: "심화하",
      facts: { r },
    };
  });
}

const def = (
  section: string,
  id: string,
  title: string,
  make: (rng: Rng) => MidGapBody,
) => midGapEntry("중3", section, id, title, make);

export const GAP2_MID_C: TypeEntry[] = [
  def(
    SEC.general,
    "M3-016",
    "일반형 그래프로 계수와 함숫값 부호 판정",
    signsFromGraph,
  ),
  def(SEC.general, "M3-017", "두 포물선이 겹치는 평행이동의 양", overlapShift),
  def(SEC.root, "M3-018", "양·음의 제곱근을 찾아 합 구하기", twoSquareRoots),
  def(
    SEC.factor,
    "M3-024",
    "분모를 유리화한 뒤 인수분해로 식의 값",
    rationalizeThenFactor,
  ),
  def(SEC.calc, "M3-029", "제곱근 덧셈·뺄셈 뒤 계수 비교", compareSums),
  def(
    SEC.real,
    "M3-036",
    "정사각형 대각선으로 수직선의 점 찾기",
    backToOtherPoint,
  ),
  def(
    SEC.calc,
    "M3-040",
    "모눈 위 정사각형으로 두 무리수 나타내기",
    gridDifference,
  ),
  def(
    SEC.quad,
    "M3-041",
    "함숫값으로 상수를 정해 다른 함숫값 구하기",
    constantFromValue,
  ),
  def(
    SEC.mult,
    "M3-043",
    "유리화한 두 수의 합과 곱으로 식의 값",
    rationalizeThenSymmetric,
  ),
  def(SEC.calc, "M3-050", "무리수가 든 식의 정수·소수 부분", wholeAndFraction),
  def(
    SEC.calc,
    "M3-059",
    "유리화한 뒤 유리수 계수 비교",
    compareAfterRationalize,
  ),
  def(
    SEC.mult,
    "M3-060",
    "켤레 분모를 유리화한 두 분수의 합과 차",
    conjugateSum,
  ),
  def(
    SEC.quad,
    "M3-065",
    "x축 대칭인 이차함수 그래프가 지나는 점",
    mirroredPoint,
  ),
  def(
    SEC.general,
    "M3-070",
    "서로의 꼭짓점을 지나는 두 이차함수",
    mutualVertices,
  ),
  def(
    SEC.factor,
    "M3-075",
    "인수분해를 이용한 큰 수의 분수식 계산",
    bigFraction,
  ),
  def(
    SEC.calc,
    "M3-078",
    "분배법칙과 유리화가 섞인 근호 혼합 계산",
    mixedRoots,
  ),
];
