/**
 * 중학 보강 4차 2차 — 중3-1 그림 유형 둘째 묶음 M3-140 · M3-128 · M3-121 · M3-147
 * (규칙 fix-mid2a ~ fix-mid5a).
 *
 * 🔴 줄마다 수를 적은 **고정 목록** — 줄의 차례가 적재기가 모으는 차례다.
 * 🔴 오답은 이름 붙은 실수를 끝까지 계산한 값만 쓴다. 범위 안의 것이 넷이 안 되면 단답형만.
 * 🔴 보기는 «값이 될 수 있는 범위 안의 실수»로만(총괄 msg_3fe74b80ef4b).
 * 🔴 꼴의 여섯은 그림의 비가 모두 다르다(닮음 · 뒤집은 그림 · 근호 안만 바꾼 것은 같은 문항 — msg_b1d94bd3b0b7 ②).
 * 🔴 꼴의 여섯 가운데 정답이 같은 크기 자리에 놓인 것은 넷 이하(fix-mid5a 11).
 * 🔴 해설의 등식은 양변의 값이 같다(`solutionEquations` 시험).
 * 🔴 그림은 FigureSpec v2 — 치수선은 꼭짓점에서 꼭짓점 · 라벨이 선과 겹치지 않음 · 답이 그림에 없다 ·
 *    근호 · 수식 라벨은 엔진의 수식 조판(`$…$`)으로 발문과 같은 차례.
 * 🔴 상황 · 수치는 우리가 지었다 — 기출 · 문제집의 문장과 수를 옮기지 않는다.
 *
 * | 단원 | 쓸 수 있는 도구 | 쓰면 안 되는 도구 |
 * |---|---|---|
 * | 인수분해 | 공통인수 · 합차 · 항을 묶어 인수분해 · 중2 의 피타고라스 정리 · 근호의 계산 | 이차방정식 |
 * | 이차방정식의 활용 | 제곱근 · 인수분해로 푸는 이차방정식 · 피타고라스 정리 · 원의 넓이 | 이차함수 |
 * | 이차함수와 그래프 | y=ax² 의 그래프 · 그래프 위의 점 · 제곱근 | 꼭짓점 이동 · 최댓값 |
 * | 이차함수의 최댓값과 최솟값 | 완전제곱식으로 고친 꼴 · 꼭짓점 · 두 근으로 둔 식 | 미분 |
 */
import { M } from "../chooseShared";
import { iGa, waGwa } from "../m2Josa";
import type { TypeEntry } from "../types";
import {
  type Built,
  fixedCatalog,
  lin,
  type Named,
  near,
  type Opt,
  pn,
  type WrongOpt,
} from "./midKit";
import { midGapEntry } from "./shared";

// ───────────────────────────── 공용 ─────────────────────────────

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
const r4 = (v: number) => Math.round(v * 1e6) / 1e6;
type XY = readonly [number, number];
const CM = "\\,\\mathrm{cm}";
const MT = "\\,\\mathrm{m}";

/** √N 을 가장 간단히 — [바깥, 안] */
function simp(N: number): [number, number] {
  let out = 1;
  let inn = N;
  for (let f = 2; f * f <= inn; f += 1)
    while (inn % (f * f) === 0) {
      inn /= f * f;
      out *= f;
    }
  return [out, inn];
}
/** √N 을 간단히 한 글 */
function sq(N: number): string {
  const [o, i] = simp(N);
  return i === 1 ? `${o}` : `${o === 1 ? "" : o}\\sqrt{${i}}`;
}
/** r + s√N 의 글(정수 r, s) */
function sur(r: number, s: number, N: number): string {
  const [o, i] = simp(N);
  const c = s * o;
  if (i === 1) return `${r + c}`;
  if (c === 0) return `${r}`;
  const rad = `${c === 1 ? "" : c === -1 ? "-" : c}\\sqrt{${i}}`;
  if (r === 0) return rad;
  return `${r}${c > 0 ? "+" : ""}${rad}`;
}
const surV = (r: number, s: number, N: number) => r + s * Math.sqrt(N);
/** (r + √N)/2 의 글 */
function halfSur(r: number, N: number): Opt {
  const [o, i] = simp(N);
  const v = (r + Math.sqrt(N)) / 2;
  if (i === 1) return { tex: fr(r + o, 2), v };
  if (r % 2 === 0 && o % 2 === 0) return { tex: sur(r / 2, o / 2, i), v };
  return { tex: `\\dfrac{${sur(r, o, i)}}{2}`, v };
}
/** 분수 p/q 의 글 */
function fr(p: number, q: number): string {
  const g = gcd(p, q);
  const [a, b] = [p / g, q / g];
  const s = a * b < 0 ? "-" : "";
  return Math.abs(b) === 1
    ? `${a / b}`
    : `${s}\\dfrac{${Math.abs(a)}}{${Math.abs(b)}}`;
}
/** 유리수 [분자, 분모] */
type Q = readonly [number, number];
const qv = ([p, q]: Q) => p / q;
const qt = ([p, q]: Q) => fr(p, q);
const qmul = (a: Q, b: Q): Q => {
  const [p, q] = [a[0] * b[0], a[1] * b[1]];
  const g = gcd(p, q) || 1;
  return [p / g, q / g];
};
const qdiv = (a: Q, b: Q): Q => qmul(a, [b[1], b[0]]);
const qO = (q: Q): Opt => ({ tex: qt(q), v: qv(q) });

/** 이름 붙은 실수의 보기 — 값이 범위 (lo, hi) 안이고 정답과 다른 것만, 앞에서부터 넷. 넷이 안 되면 빈 목록. */
function pickIn(
  right: Opt,
  wrong: readonly WrongOpt[],
  lo: number,
  hi: number,
): Opt[] {
  const seen: Opt[] = [right];
  const out: Opt[] = [];
  for (const w of wrong) {
    if (!(w.v > lo + 1e-9 && w.v < hi - 1e-9)) continue;
    if (seen.some((s) => near(s.v, w.v) || s.tex === w.tex)) continue;
    seen.push(w);
    out.push(w);
    if (out.length === 4) return out;
  }
  return [];
}
/**
 * fix-mid6a — 그림은 비율대로 그린다. 그림에서 눈으로 보이는 관계(`seen`)로 보기를 지웠을 때
 * 정답 말고 하나 이상 남거나, 정답의 앞뒤 20% 안에 다른 보기가 있어야 객관식을 둔다.
 */
export function glanceOk(
  right: number,
  others: readonly number[],
  seen: (v: number) => boolean,
): boolean {
  if (others.some((v) => Math.abs(v - right) < 0.2 * Math.abs(right) - 1e-9))
    return true;
  return others.some((v) => seen(v));
}
/** 보기의 글 — 넷이 안 되거나 그림으로 정답 하나만 남으면 빈 목록(단답형만) */
function wrongsIn(
  right: Opt,
  wrong: readonly WrongOpt[],
  lo: number,
  hi: number,
  seen: (v: number) => boolean = () => true,
): string[] {
  const got = pickIn(right, wrong, lo, hi);
  if (
    !got.length ||
    !glanceOk(
      right.v,
      got.map((o) => o.v),
      seen,
    )
  )
    return [];
  return got.map((o) => M(o.tex));
}
const namedOf = (w: readonly WrongOpt[]): Named[] =>
  w.map((x) => ({ name: x.name, v: x.v }));
/** 맨 윗자리에 + · − 가 있는 식이면 단위가 식 전체에 붙도록 괄호로 감싼다(«$(4+\sqrt{5})\,\mathrm{cm}$») */
function wrapForUnit(tex: string): string {
  let depth = 0;
  for (let i = 0; i < tex.length; i += 1) {
    const ch = tex[i]!;
    if (ch === "{" || ch === "(") depth += 1;
    else if (ch === "}" || ch === ")") depth -= 1;
    else if (depth === 0 && i > 0 && (ch === "+" || ch === "-"))
      return `(${tex})`;
  }
  return tex;
}
/** 그림에서 두 길이의 비를 눈으로 읽는 너비 — 이보다 멀면 «그림과 다르다»로 지운다 */
const SEEN_RATIO = 0.12;
const withUnit = (tex: string, u: string) => `${wrapForUnit(tex)}${u}`;
const unit = (xs: string[], u: string) =>
  xs.map((x) => `$${withUnit(x.replace(/^\$|\$$/g, ""), u)}$`);
/** «$…$이라 / $…$라» — 끝에 읽는 수의 받침으로(«$y=kx(x-10)$이라») */
const iRa = (n: number) => (iGa(n) === "이" ? "이라" : "라");

/** 좌표를 위가 + 인 수학 좌표로 받아 그림 좌표(아래가 +)로 적는 판 */
class Sheet {
  private points: Record<string, unknown> = {};
  private segments: Record<string, unknown> = {};
  private arcs: Record<string, unknown> = {};
  private labels: Record<string, unknown> = {};
  private dimensions: Record<string, unknown> = {};
  private regions: Record<string, unknown> = {};
  private angles: Record<string, unknown> = {};
  private circles: Record<string, unknown> = {};
  constructor(
    private readonly ux: number,
    private readonly uy: number = ux,
  ) {}
  at([x, y]: XY): [number, number] {
    return [r4(x * this.ux), r4(-y * this.uy)];
  }
  point(name: string, p: XY, dot = false) {
    const [x, y] = this.at(p);
    this.points[name] = dot ? { x, y, dot: true } : [x, y];
  }
  line(name: string, a: XY, b: XY, opt: Record<string, unknown> = {}) {
    this.point(`${name}s`, a);
    this.point(`${name}e`, b);
    this.segments[name] = { points: [`${name}s`, `${name}e`], ...opt };
  }
  join(a: string, b: string, opt: Record<string, unknown> = {}) {
    this.segments[a + b] = { points: [a, b], ...opt };
  }
  label(name: string, text: string, at: Record<string, unknown> = {}) {
    this.labels[name] = { text, ...at };
  }
  dim(name: string, a: string, b: string, label: string, opt = {}) {
    this.dimensions[name] = {
      points: [a, b],
      label,
      stroke: "dot",
      bow: 0.1,
      ...opt,
    };
  }
  region(name: string, ring: readonly string[], fill = "#e8eef8") {
    this.regions[name] = {
      boundary: ring.map((p, i) => ({
        seg: [p, ring[(i + 1) % ring.length]],
      })),
      fill,
    };
  }
  regionRaw(name: string, boundary: unknown[], fill = "#e8eef8") {
    this.regions[name] = { boundary, fill };
  }
  right(name: string, vertex: string, a: string, b: string) {
    this.angles[name] = { vertex, points: [a, b], right: true };
  }
  circle(name: string, center: string, radius: number) {
    this.circles[name] = { center, radius: r4(radius * this.ux), draw: false };
  }
  arc(name: string, spec: Record<string, unknown>) {
    this.arcs[name] = spec;
  }
  /** 중심 `c`, 반지름 `len` 인 호 — 각 `deg`(도)의 점 `from` 에서 수직선 위의 점 `end` 까지 */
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
  /** 곡선 — 촘촘한 꺾은선 */
  curve(name: string, f: (x: number) => number, x0: number, x1: number) {
    const STEPS = 40;
    for (let i = 0; i <= STEPS; i += 1) {
      const x = x0 + ((x1 - x0) * i) / STEPS;
      this.point(`${name}${i}`, [x, f(x)]);
      if (i > 0) this.join(`${name}${i - 1}`, `${name}${i}`);
    }
  }
  spec(): Record<string, unknown> {
    return {
      version: 2,
      points: this.points,
      segments: this.segments,
      ...(Object.keys(this.arcs).length ? { arcs: this.arcs } : {}),
      ...(Object.keys(this.circles).length ? { circles: this.circles } : {}),
      ...(Object.keys(this.dimensions).length
        ? { dimensions: this.dimensions }
        : {}),
      ...(Object.keys(this.regions).length ? { regions: this.regions } : {}),
      ...(Object.keys(this.angles).length ? { angles: this.angles } : {}),
      labels: this.labels,
    };
  }
}

// ───────────────────────────── M3-140 인수분해 — 모눈 위의 정사각형 ─────────────────────────────

const CELL = 28;
const UNDER = { dx: 0, dy: 15 };
/** 수직선 위 꼭짓점에서 오른쪽 위로 (p, q) 만큼 간 변을 가진 정사각형 */
type Tilt = readonly [number, number];
const areaOf = ([p, q]: Tilt) => p * p + q * q;
const reachOf = (t: Tilt) => Math.ceil(Math.sqrt(areaOf(t)) + 0.15);
/** 「√(p²+q²)=√m」 — 간단히 할 수 있으면 한 번 더 */
const sideEq = ([p, q]: Tilt) => {
  const [i, j] = [Math.max(p, q), Math.min(p, q)];
  const m = areaOf([p, q]);
  const easy = sq(m);
  const raw = `\\sqrt{${m}}`;
  return `\\sqrt{${i}^{2}+${j}^{2}}=${raw}${easy === raw ? "" : `=${easy}`}`;
};

/**
 * 모눈 위 기운 정사각형들 — `left` 는 왼쪽 변(밑점 → 둘째 꼭짓점)을 왼쪽으로, `right` 는 넷째 꼭짓점 쪽 변을
 * 오른쪽으로 돌려 수직선에 내린 점. 밑점 이름은 «A(−1)» 꼴로 좌표를 함께 적는다.
 */
function gridSquares(
  squares: readonly {
    at: number;
    tilt: Tilt;
    names: readonly [string, string, string, string];
    left?: string;
    right?: string;
  }[],
) {
  const sheet = new Sheet(CELL);
  const lo = Math.min(...squares.map((s) => s.at - reachOf(s.tilt)));
  const hi = Math.max(...squares.map((s) => s.at + reachOf(s.tilt)));
  const top = Math.max(...squares.map((s) => s.tilt[0] + s.tilt[1])) + 1;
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
    const [p, h] = tilt;
    const len = Math.sqrt(areaOf(tilt));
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
    sheet.label(base, M(`\\mathrm{${base}}(${at})`), UNDER);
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

/**
 * 057 `pair` — 두 정사각형 ABCD, EFGH 의 변을 돌려 내린 P(a) = A − √m₁, Q(b) = E + √m₂ 에서
 * ab + βa + αb + αβ = (a + α)(b + β) = (−√m₁)(√m₂) (α = −A, β = −E). 항을 묶어 인수분해하지 않으면 근호가 엉킨다.
 * 점 P 를 A 의 오른쪽에 잡는 실수가 핵심. 값의 범위: 실수 전체.
 */
type PairRow = {
  tag: "pair";
  t1: Tilt;
  t2: Tilt;
  A: number;
  /** 두 밑점 사이 */
  d: number;
};
function pairFrom({ t1, t2, A, d }: PairRow): Built {
  const E = A + d;
  if (A === 0 || E === 0) throw new Error(`밑점이 원점이면 항이 사라진다`);
  const [m1, m2] = [areaOf(t1), areaOf(t2)];
  const N = m1 * m2;
  const [al, be] = [-A, -E];
  const expr = lin([
    [1, "ab"],
    [be, "a"],
    [al, "b"],
    [al * be, ""],
  ]);
  const right: Opt = { tex: sur(0, -1, N), v: surV(0, -1, N) };
  const L1 = t1[0] + t1[1];
  const L2 = t2[0] + t2[1];
  const wrong: WrongOpt[] = [
    {
      name: "점 P 를 A 의 오른쪽에 잡음",
      tex: sur(0, 1, N),
      v: surV(0, 1, N),
    },
    {
      name: "변의 길이를 가로 · 세로 눈금의 합으로 봄",
      tex: `${-L1 * L2}`,
      v: -L1 * L2,
    },
    { name: "넓이를 변의 길이로 봄", tex: `${-N}`, v: -N },
    {
      name: "묶을 때 상수항을 한 번 더 더함",
      tex: sur(al * be, -1, N),
      v: surV(al * be, -1, N),
    },
  ];
  const aT = lin([
    [1, "a"],
    [al, ""],
  ]);
  const bT = lin([
    [1, "b"],
    [be, ""],
  ]);
  return {
    key: `pair|${t1}|${t2}|${A}|${d}`,
    tag: "pair",
    answer: right.v,
    named: namedOf(wrong),
    core: ["점 P 를 A 의 오른쪽에 잡음"],
    body: {
      content: `그림은 한 눈금의 길이가 $1$인 모눈종이 위에 수직선과 두 정사각형 ABCD, EFGH를 그린 것이다. 두 점 A, E에 대응하는 수는 각각 $${A}$, $${E}$이고, 수직선 위의 두 점 P, Q에 대하여 $\\overline{AB}=\\overline{AP}$, $\\overline{EH}=\\overline{EQ}$이다. 두 점 P, Q에 대응하는 수를 각각 $a$, $b$라고 할 때, $${expr}$의 값을 구하시오.`,
      answer: M(right.tex),
      // 그림으로 보이는 것은 두 점이 어느 쪽에 있는가 — 값의 부호
      distractors: wrongsIn(
        right,
        wrong,
        -Infinity,
        Infinity,
        (v) => Math.sign(v) === Math.sign(right.v),
      ),
      solution: [
        `피타고라스 정리에 의하여 $\\overline{AB}=${sideEq(t1)}$, $\\overline{EH}=${sideEq(t2)}$이다.`,
        `점 P는 점 A에서 왼쪽으로, 점 Q는 점 E에서 오른쪽으로 떨어져 있으므로 $a=${sur(A, -1, m1)}$, $b=${sur(E, 1, m2)}$이다.`,
        `$${expr}=(${aT})(${bT})$이고 $${aT}=${sur(0, -1, m1)}$, $${bT}=${sq(m2)}$이다.`,
        `따라서 구하는 값은 $(${sur(0, -1, m1)})\\times ${sq(m2)}=${right.tex}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { A, E, m1, m2 },
      figureSpec: gridSquares([
        { at: A, tilt: t1, names: ["A", "B", "C", "D"], left: "P" },
        { at: E, tilt: t2, names: ["E", "F", "G", "H"], right: "Q" },
      ]),
    },
  };
}

/**
 * 040 넓힘 `one` — 정사각형 ABCD 하나의 두 변을 양쪽으로 돌려 내린 P(a) = A − √m, Q(b) = A + √m.
 *  · `sq`: a² − b² = (a+b)(a−b) = 2A × (−2√m)
 *  · `cube`: a²b − ab² = ab(a−b) = (A² − m) × (−2√m)
 * a − b 의 부호를 거꾸로 잡는 실수가 핵심. 값의 범위: 실수 전체.
 */
type OneRow = { tag: "one"; t: Tilt; A: number; ask: "sq" | "cube" };
function oneFrom({ t, A, ask }: OneRow): Built {
  if (A === 0) throw new Error(`A 가 원점이면 값이 0`);
  const m = areaOf(t);
  const L = t[0] + t[1];
  const S = (r: number, s: number, n = m): Opt => ({
    tex: sur(r, s, n),
    v: surV(r, s, n),
  });
  const pq = A * A - m;
  if (pq === 0) throw new Error(`ab = 0`);
  const right = ask === "sq" ? S(0, -4 * A) : S(0, -2 * pq);
  const wrong: WrongOpt[] =
    ask === "sq"
      ? [
          { name: "a−b 를 b−a 로 봄", ...S(0, 4 * A) },
          { name: "a+b 에서 A 를 한 번만 셈", ...S(0, -2 * A) },
          {
            name: "변의 길이를 가로 · 세로 눈금의 합으로 봄",
            tex: `${-4 * A * L}`,
            v: -4 * A * L,
          },
          {
            name: "넓이를 변의 길이로 봄",
            tex: `${-4 * A * m}`,
            v: -4 * A * m,
          },
        ]
      : [
          { name: "a−b 를 b−a 로 봄", ...S(0, 2 * pq) },
          { name: "ab 를 A²+m 으로 셈", ...S(0, -2 * (A * A + m)) },
          { name: "a−b 를 −√m 으로 봄", ...S(0, -pq) },
          {
            name: "변의 길이를 가로 · 세로 눈금의 합으로 봄",
            tex: `${-2 * L * (A * A - L * L)}`,
            v: -2 * L * (A * A - L * L),
          },
          {
            name: "넓이를 변의 길이로 봄",
            tex: `${-2 * m * (A * A - m * m)}`,
            v: -2 * m * (A * A - m * m),
          },
        ];
  const what = ask === "sq" ? "a^{2}-b^{2}" : "a^{2}b-ab^{2}";
  const a = sur(A, -1, m);
  const b = sur(A, 1, m);
  const work =
    ask === "sq"
      ? [
          `$a+b=${2 * A}$, $a-b=${sur(0, -2, m)}$이다.`,
          `따라서 $a^{2}-b^{2}=(a+b)(a-b)=${pn(2 * A)}\\times (${sur(0, -2, m)})=${right.tex}$이다.`,
        ]
      : [
          `$ab=(${a})(${b})=${pn(A)}^{2}-(${sq(m)})^{2}=${pq}$, $a-b=${sur(0, -2, m)}$이다.`,
          `따라서 $a^{2}b-ab^{2}=ab(a-b)=${pn(pq)}\\times (${sur(0, -2, m)})=${right.tex}$이다.`,
        ];
  return {
    key: `one|${t}|${A}|${ask}`,
    tag: "one",
    answer: right.v,
    named: namedOf(wrong),
    core: ["a−b 를 b−a 로 봄"],
    body: {
      content: `그림은 한 눈금의 길이가 $1$인 모눈종이 위에 수직선과 정사각형 ABCD를 그린 것이다. 점 A에 대응하는 수는 $${A}$이고, 수직선 위의 두 점 P, Q에 대하여 $\\overline{AB}=\\overline{AP}$, $\\overline{AD}=\\overline{AQ}$이다. 두 점 P, Q에 대응하는 수를 각각 $a$, $b$라고 할 때, $${what}$의 값을 구하시오.`,
      answer: M(right.tex),
      distractors: wrongsIn(
        right,
        wrong,
        -Infinity,
        Infinity,
        (v) => Math.sign(v) === Math.sign(right.v),
      ),
      solution: [
        `피타고라스 정리에 의하여 $\\overline{AB}=\\overline{AD}=${sideEq(t)}$이다.`,
        `점 P는 점 A에서 왼쪽으로, 점 Q는 오른쪽으로 떨어져 있으므로 $a=${a}$, $b=${b}$이다.`,
        ...work,
      ].join("\n"),
      difficulty: "응용",
      facts: { A, m },
      figureSpec: gridSquares([
        { at: A, tilt: t, names: ["A", "B", "C", "D"], left: "P", right: "Q" },
      ]),
    },
  };
}

// ───────────────────────────── M3-128 이차방정식의 활용 ─────────────────────────────

/**
 * 011 `tilt` — 한 변이 s 인 정사각형 ABCD 의 네 변 위에 AE=BF=CG=DH 인 점을 잡아 만든 정사각형 EFGH 의 넓이가 S,
 * AE < EB 일 때 AE: x² + (s−x)² = S → x² − sx + (s² − S)/2 = 0 의 두 근 x, y(x < y) 가운데 작은 것.
 * (fix-mid6a 3-1 — 한 변을 주고 AE 를 물어 두 근이 다 양수 · 그림의 조건으로 고른다. 큰 근은 그림에서 지워지므로 단답형만.)
 * 두 근 가운데 큰 것(EB)을 고르는 실수가 핵심.
 */
type TiltRow = { tag: "tilt"; x: number; y: number };
function tiltFrom({ x, y }: TiltRow): Built {
  if (!(x < y)) throw new Error(`AE < EB 여야 한다`);
  const s = x + y;
  const S = x * x + y * y;
  const c0 = (s * s - S) / 2; // = xy
  const wrong: WrongOpt[] = [
    { name: "두 근 가운데 큰 것을 고름(EB)", tex: `${y}`, v: y },
    { name: "정사각형 EFGH 의 한 변을 답함", tex: sq(S), v: Math.sqrt(S) },
    { name: "한 변의 절반을 답함", tex: fr(s, 2), v: s / 2 },
  ];
  return {
    key: `tilt|${x}|${y}`,
    tag: "tilt",
    answer: x,
    named: namedOf(wrong),
    core: ["두 근 가운데 큰 것을 고름(EB)"],
    body: {
      content: `그림과 같이 한 변의 길이가 $${s}${CM}$인 정사각형 ABCD의 네 변 위에 $\\overline{AE}=\\overline{BF}=\\overline{CG}=\\overline{DH}$가 되도록 네 점 E, F, G, H를 잡았더니 정사각형 EFGH의 넓이가 $${S}${CM}^{2}$였다. $\\overline{AE}<\\overline{EB}$일 때, 선분 AE의 길이를 구하시오.`,
      answer: M(`${x}${CM}`),
      distractors: [],
      solution: [
        `$\\overline{AE}=x${CM}$라 하면 $\\overline{DH}=x$이므로 $\\overline{AH}=${s}-x$이다.`,
        `직각삼각형 AEH에서 $\\overline{EH}^{2}=\\overline{AE}^{2}+\\overline{AH}^{2}$이고 $\\overline{EH}^{2}$은 정사각형 EFGH의 넓이이므로 $x^{2}+(${s}-x)^{2}=${S}$이다.`,
        `정리하면 $${lin([
          [2, "x^{2}"],
          [-2 * s, "x"],
          [s * s - S, ""],
        ])}=0$, 곧 $${lin([
          [1, "x^{2}"],
          [-s, "x"],
          [c0, ""],
        ])}=0$이고 $(x-${x})(x-${y})=0$이므로 두 근은 $${x}$${waGwa(x)} $${y}$이다.`,
        `두 근이 모두 $0$보다 크고 $${s}$보다 작아 길이가 될 수 있으므로 조건으로 고른다. $\\overline{EB}=${s}-x$이고 $\\overline{AE}<\\overline{EB}$이므로 $x<${s}-x$, 곧 $x<${fr(s, 2)}$이다.`,
        `따라서 $x=${x}$이고, 선분 AE의 길이는 $${x}${CM}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { x, y, s, S },
      figureSpec: tiltFigure(x, y),
    },
  };
}

function tiltFigure(x: number, y: number) {
  const s = x + y;
  const sh = new Sheet(260 / s);
  // A 왼쪽 위 · B 왼쪽 아래 · C 오른쪽 아래 · D 오른쪽 위
  sh.point("A", [0, s]);
  sh.point("B", [0, 0]);
  sh.point("C", [s, 0]);
  sh.point("D", [s, s]);
  sh.point("E", [0, s - x]);
  sh.point("F", [x, 0]);
  sh.point("G", [s, x]);
  sh.point("H", [s - x, s]);
  for (const [a, b] of ["AB", "BC", "CD", "DA", "EF", "FG", "GH", "HE"])
    sh.join(a!, b!);
  sh.region("shade", ["E", "F", "G", "H"]);
  sh.label("A", "A", { position: "NW" });
  sh.label("B", "B", { position: "SW" });
  sh.label("C", "C", { position: "SE" });
  sh.label("D", "D", { position: "NE" });
  sh.label("E", "E", { position: "W" });
  sh.label("F", "F", { position: "S" });
  sh.label("G", "G", { position: "E" });
  sh.label("H", "H", { position: "N" });
  // 치수는 주는 한 변 AB 에(fix-mid6a 3-1) — E 는 A 에 가깝게 그려진다(x < y)
  sh.dim("dAB", "A", "B", `$${x + y}${CM}$`, { side: "out", bow: 0.08 });
  return sh.spec();
}

/**
 * 043 `arb` — 선분 AB 위의 점 C, AB · AC · CB 를 지름으로 하는 반원을 모두 위쪽에 그린 도형의 넓이가 Kπ 이고
 * AC 가 CB 보다 d 길 때: (π/4)·CB·AC = Kπ → t² + dt − 4K = 0 (t = CB). CB 나 AB 를 묻는다.
 * 반원의 넓이를 원의 넓이로 세는 실수가 핵심. 값의 범위: CB > 0, AB > d.
 */
type ArbRow = { tag: "arb"; c: number; d: number; ask: "CB" | "AB" };
function arbFrom({ c, d, ask }: ArbRow): Built {
  const ac = c + d;
  const K4 = c * ac; // 4K
  const Ktex = fr(K4, 4);
  const piK = `${Ktex === "1" ? "" : Ktex}\\pi`;
  /** CB 를 t 라 하고 t² + dt − (4K/λ)= 0 을 푼 실수 — 근의 공식 (−d + √(d² + 4·4K/λ))/2 */
  const root = (lam: number): Opt => {
    const N = d * d + (4 * K4) / lam;
    if (!Number.isInteger(N)) throw new Error(`근호 안이 정수가 아니다`);
    return halfSur(-d, N);
  };
  const toAsk = (o: Opt): Opt =>
    ask === "CB"
      ? o
      : (() => {
          // AB = 2t + d = −d + √N + d = √N
          const N = (2 * o.v + d) ** 2;
          const n = Math.round(N);
          if (Math.abs(N - n) < 1e-6) return { tex: sq(n), v: Math.sqrt(n) };
          return { tex: `${2 * o.v + d}`, v: 2 * o.v + d };
        })();
  const lin2 = (t: number): Opt => ({
    tex: `${ask === "CB" ? t : 2 * t + d}`,
    v: ask === "CB" ? t : 2 * t + d,
  });
  const right = lin2(c);
  // 넓이를 λ 배로 센 실수: t(t+d) = 4K/λ — 원으로 보면 λ=2, 지름을 반지름으로 보면 λ=4
  const wrong: WrongOpt[] = [
    { name: "반원의 넓이를 원의 넓이로 셈", ...toAsk(root(2)) },
    { name: "지름을 반지름으로 봄", ...toAsk(root(4)) },
    { name: "AC 의 길이를 답함", tex: `${ac}`, v: ac },
    { name: "근의 공식에서 2 로 나누지 않음", ...lin2(2 * c) },
    ...(ask === "AB"
      ? [{ name: "CB 의 길이를 답함", tex: `${c}`, v: c }]
      : [
          {
            name: "반지름을 구해 답함",
            tex: fr(c, 2),
            v: c / 2,
          },
        ]),
  ];
  const target = ask === "CB" ? "선분 CB" : "선분 AB";
  // (t − c)(t + c + d) = 0
  return {
    key: `arb|${c}|${d}|${ask}`,
    tag: "arb",
    answer: right.v,
    named: namedOf(wrong),
    core: ["반원의 넓이를 원의 넓이로 셈"],
    body: {
      content: `그림과 같이 선분 AB 위의 점 C에 대하여 $\\overline{AB}$, $\\overline{AC}$, $\\overline{CB}$를 지름으로 하는 반원을 모두 위쪽에 그렸다. $\\overline{AC}$가 $\\overline{CB}$보다 $${d}${CM}$ 길고 색칠한 부분의 넓이가 $${piK}${CM}^{2}$일 때, ${target}의 길이를 구하시오.`,
      answer: M(`${right.tex}${CM}`),
      distractors: unit(
        wrongsIn(right, wrong, ask === "CB" ? 0 : d, Infinity, (v) => {
          // 그림에서 보이는 것은 CB : AC 의 비 — 눈으로 ±0.12 안
          const cb = ask === "CB" ? v : (v - d) / 2;
          return Math.abs(cb / (cb + d) - c / ac) < SEEN_RATIO;
        }),
        CM,
      ),
      solution: [
        `$\\overline{CB}=t${CM}$라 하면 $\\overline{AC}=t+${d}$, $\\overline{AB}=2t+${d}$이다.`,
        `색칠한 부분의 넓이는 $\\dfrac{\\pi}{8}\\{(2t+${d})^{2}-(t+${d})^{2}-t^{2}\\}=\\dfrac{\\pi}{8}\\times 2t(t+${d})=\\dfrac{\\pi}{4}t(t+${d})$이다.`,
        `$\\dfrac{\\pi}{4}t(t+${d})=${piK}$에서 $${lin([
          [1, "t^{2}"],
          [d, "t"],
          [-K4, ""],
        ])}=0$, $(t-${c})(t+${c + d})=0$이다.`,
        ask === "CB"
          ? `$t>0$이므로 $t=${c}$이고, 선분 CB의 길이는 $${c}${CM}$이다.`
          : `$t>0$이므로 $t=${c}$이고, 선분 AB의 길이는 $2\\times ${c}+${d}=${2 * c + d}${CM}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { c, d, K4 },
      figureSpec: arbFigure(ac, c),
    },
  };
}

function arbFigure(ac: number, cb: number) {
  const ab = ac + cb;
  const sh = new Sheet(300 / ab);
  sh.point("A", [0, 0]);
  sh.point("B", [ab, 0]);
  sh.point("C", [ac, 0]);
  sh.point("O", [ab / 2, 0]);
  sh.point("O1", [ac / 2, 0]);
  sh.point("O2", [ac + cb / 2, 0]);
  sh.circle("big", "O", ab / 2);
  sh.circle("left", "O1", ac / 2);
  sh.circle("right", "O2", cb / 2);
  sh.arc("aBig", { circle: "big", from: "B", to: "A", dir: "ccw" });
  sh.arc("aLeft", { circle: "left", from: "C", to: "A", dir: "ccw" });
  sh.arc("aRight", { circle: "right", from: "B", to: "C", dir: "ccw" });
  sh.join("A", "B");
  sh.regionRaw("shade", [
    { arc: { circle: "big", from: "A", to: "B", dir: "cw" } },
    { arc: { circle: "right", from: "B", to: "C", dir: "ccw" } },
    { arc: { circle: "left", from: "C", to: "A", dir: "ccw" } },
  ]);
  sh.label("A", "A", { position: "SW" });
  sh.label("B", "B", { position: "SE" });
  sh.label("C", "C", { position: "S" });
  return sh.spec();
}

// ───────────────────────────── M3-121 이차함수와 그래프 ─────────────────────────────

/**
 * 001 `two` — y = ax², y = bx² (a > b > 0) 와 x축에 평행한 직선이 y축 · 두 그래프와 만나는 점 A, B, C 에서
 * AB : BC = m : n → x_C / x_B = (m+n)/m → a/b = ((m+n)/m)². 한쪽 계수를 주고 다른 쪽을 묻는다.
 * x 좌표의 비를 계수의 비로 바로 쓰는(제곱을 빠뜨리는) 실수가 핵심. 값의 범위: b 는 (0, a), a 는 (b, ∞).
 */
type TwoRow = {
  tag: "two";
  m: number;
  n: number;
  /** 주는 계수 — `ask` 가 b 면 a, a 면 b */
  given: Q;
  ask: "a" | "b";
};
function twoFrom({ m, n, given, ask }: TwoRow): Built {
  const R: Q = [(m + n) ** 2, m * m]; // a / b
  const solve = (r: Q): Opt =>
    qO(ask === "b" ? qdiv(given, r) : qmul(given, r));
  const right = solve(R);
  const wrong: WrongOpt[] = [
    { name: "x 좌표의 비를 계수의 비로 봄(제곱 빠뜨림)", ...solve([m + n, m]) },
    { name: "AB:BC 를 AB:AC 로 봄", ...solve([n * n, m * m]) },
    { name: "AB:BC 를 거꾸로 봄", ...solve([(m + n) ** 2, n * n]) },
    { name: "제곱 대신 2 를 곱함", ...solve([2 * (m + n), m]) },
  ];
  const giveTex = `${ask === "b" ? "a" : "b"}=${qt(given)}`;
  const k = ask === "b" ? qt(given) : qt(qmul(given, R));
  const kb = ask === "b" ? qt(qdiv(given, R)) : qt(given);
  return {
    key: `two|${m}|${n}|${ask}`,
    tag: "two",
    answer: right.v,
    named: namedOf(wrong),
    core: ["x 좌표의 비를 계수의 비로 봄(제곱 빠뜨림)"],
    body: {
      content: `그림과 같이 $x$축에 평행한 직선이 $y$축과 만나는 점을 A, 제1사분면에서 두 이차함수 $y=ax^{2}$, $y=bx^{2}$ $(a>b>0)$의 그래프와 만나는 점을 각각 B, C라고 하자. $\\overline{AB}:\\overline{BC}=${m}:${n}$이고 $${giveTex}$일 때, 상수 $${ask}$의 값을 구하시오.`,
      answer: M(right.tex),
      distractors: wrongsIn(
        right,
        wrong,
        ask === "b" ? 0 : qv(given),
        ask === "b" ? qv(given) : Infinity,
      ),
      solution: [
        `직선을 $y=k$라 하면 점 B의 $x$좌표는 $ax^{2}=k$에서 $\\sqrt{\\dfrac{k}{a}}$, 점 C의 $x$좌표는 $\\sqrt{\\dfrac{k}{b}}$이다.`,
        `$\\overline{AC}=\\overline{AB}+\\overline{BC}$이므로 $\\overline{AB}:\\overline{AC}=${m}:${m + n}$이고, $\\sqrt{\\dfrac{k}{a}}:\\sqrt{\\dfrac{k}{b}}=${m}:${m + n}$, 곧 $\\sqrt{\\dfrac{a}{b}}=${fr(m + n, m)}$이다.`,
        `양변을 제곱하면 $\\dfrac{a}{b}=${fr((m + n) ** 2, m * m)}$이다.`,
        ask === "b"
          ? `$a=${k}$이므로 $b=${k}\\div ${fr((m + n) ** 2, m * m)}=${kb}$이다.`
          : `$b=${kb}$이므로 $a=${kb}\\times ${fr((m + n) ** 2, m * m)}=${k}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { m, n },
      figureSpec: twoFigure(m, n),
    },
  };
}

function twoFigure(m: number, n: number) {
  // 그림 좌표(px) 로 바로 — 직선의 높이 110, C 의 x 150. 계수의 비는 발문과 같다.
  const K = 110;
  const xC = 150;
  const xB = (xC * m) / (m + n);
  const sh = new Sheet(1);
  const top = 160;
  const lim = (xs: number) => xs * Math.sqrt(top / K);
  const inner = (x: number) => (K * x * x) / (xB * xB);
  const outer = (x: number) => (K * x * x) / (xC * xC);
  const W = Math.min(lim(xC), 190);
  sh.line("ax", [-W - 10, 0], [W + 20, 0], { arrows: "end", stroke_width: 1 });
  sh.line("ay", [0, -12], [0, top + 18], { arrows: "end", stroke_width: 1 });
  // fix-mid6a 6 — 라벨을 키운다(폭 80mm 에서 대문자 2.0mm 였다). 이 그림은 viewBox 가 넓어 지면 70mm 칸이라
  // 1.3배(21.8)면 대문자 2.28mm 로 2.3mm 에 못 미친다 — 1.4배
  const big = { font_size: 23.5 };
  sh.label("axe", "$x$", { position: "S", ...big });
  sh.label("aye", "$y$", { position: "W", ...big });
  sh.point("O", [0, 0]);
  sh.label("O", "O", { position: "SW", ...big });
  sh.curve("p", inner, -lim(xB), lim(xB));
  sh.curve("q", outer, -Math.min(lim(xC), W), Math.min(lim(xC), W));
  sh.line("k", [-W, K], [W + 8, K], { stroke_width: 1 });
  sh.point("A", [0, K], true);
  sh.point("B", [xB, K], true);
  sh.point("C", [xC, K], true);
  sh.label("A", "A", { position: "NW", ...big });
  sh.label("B", "B", big);
  sh.label("C", "C", big);
  // 곡선 이름은 곡선 끝에서 조금 떼어 둔 점에 — 곡선에 붙어 보였다(fix-mid6a 6)
  sh.point("pName", [lim(xB) + 10, top]);
  sh.label("pName", "$y=ax^{2}$", { position: "E", ...big });
  if (lim(xC) > W) {
    sh.point("qName", [W, outer(W) - 12]);
    sh.label("qName", "$y=bx^{2}$", { position: "S", ...big });
  } else {
    sh.point("qName", [lim(xC) + 10, top]);
    sh.label("qName", "$y=bx^{2}$", { position: "E", ...big });
  }
  return sh.spec();
}

// (2026-12-26 총괄 msg_28878a36cbeb) `quad` 꼴 — y=ax² 위 네 점으로 만든 사다리꼴의 넓이로 a — 는 걷었다.
// 도형을 좌표평면에 올려 넓이를 구하는 것은 D-100 ⑶ 이 중등에서 막는다(처분표 3-1-066 과 같은 까닭).
// 다른 꼴로 채우지 않는다 — M3-121 은 `two` 여섯만. gap2 전체를 `gap2CoordShape.test.ts` 가 지킨다.

// ───────────────────────────── M3-147 이차함수의 최댓값과 최솟값 ─────────────────────────────

/**
 * 063 `proj` — 지면 위 O 에서 던진 공이 d m 떨어진 D 에 떨어지고, 수평 거리 c m 에서 높이 h m 를 지났다.
 * O 를 원점으로 y = kx(x − d) (k < 0), k = h / (c(c − d)) → 최고 높이 H = −k(d/2)² = hd² / (4c(d − c)).
 * 꼭짓점의 x 좌표를 c 와 d 의 가운데로 보는 실수가 핵심. 값의 범위: h 보다 높다.
 */
type ProjRow = {
  tag: "proj";
  d: number;
  c: number;
  h: number;
  /** fix-mid6a 1 — 적힌 높이의 점이 꼭대기 바로 옆이라 그림에서 정답 하나만 남는 줄: 단답형만 */
  short?: true;
};
function projFrom({ d, c, h, short }: ProjRow): Built {
  const H: Q = [h * d * d, 4 * c * (d - c)];
  const right = qO(H);
  const wrong: WrongOpt[] = [
    {
      name: "꼭짓점의 x 좌표를 c 와 d 의 가운데로 봄",
      ...qO([h * (c + d), 4 * c]),
    },
    {
      name: "k 를 구할 때 (c−d) 대신 c 를 곱함",
      ...qO([h * d * d, 4 * c * c]),
    },
    { name: "(d/2)² 을 d²/2 로 셈", ...qO(qmul(H, [2, 1])) },
    { name: "높이가 수평 거리에 정비례한다고 봄", ...qO([h * d, 2 * c]) },
    { name: "꼭짓점의 x 좌표를 답함", ...qO([d, 2]) },
  ];
  const kq: Q = [h, c * (c - d)]; // 음수
  return {
    key: `proj|${d}|${c}|${h}`,
    tag: "proj",
    answer: right.v,
    named: namedOf(wrong),
    core: ["꼭짓점의 x 좌표를 c 와 d 의 가운데로 봄"],
    body: {
      content: `그림과 같이 평평한 지면 위의 점 O에서 던진 공이 포물선을 그리며 날아가 점 O에서 $${d}${MT}$ 떨어진 지면 위의 점 D에 떨어졌다. 공은 점 O에서 수평 거리가 $${c}${MT}$인 곳을 지날 때 높이가 $${h}${MT}$였다. 이 공의 최고 높이를 구하시오. (단, 공의 크기는 생각하지 않는다.)`,
      answer: M(`${right.tex}${MT}`),
      distractors: short
        ? []
        : unit(
            // 그림에서 보이는 것은 적힌 높이 ÷ 최고 높이
            wrongsIn(
              right,
              wrong,
              h,
              Infinity,
              (v) => Math.abs(h / v - h / right.v) < SEEN_RATIO,
            ),
            MT,
          ),
      solution: [
        `점 O를 원점, 지면을 $x$축으로 하면 공이 지나는 포물선은 $x$좌표가 각각 $0$, $${d}$인 두 점에서 $x$축과 만나므로 음수 $k$에 대하여 $y=kx(x-${d})$${iRa(d)} 놓을 수 있다.`,
        `$x=${c}$일 때 $y=${h}$이므로 $${h}=k\\times ${c}\\times (${c - d})$, $k=${qt(kq)}$이다.`,
        `$y=${qt(kq)}x(x-${d})=${qt(kq)}(x-${fr(d, 2)})^{2}+${right.tex}$이므로 $x=${fr(d, 2)}$일 때 $y$가 가장 크고, 그때의 값은 $${right.tex}$이다.`,
        `따라서 공의 최고 높이는 $${right.tex}${MT}$이다.`,
      ].join("\n"),
      difficulty: "응용",
      facts: { d, c, h },
      figureSpec: projFigure(d, c, h, qv(H)),
    },
  };
}

function projFigure(d: number, c: number, h: number, H: number) {
  const sh = new Sheet(260 / d);
  const f = (x: number) => (4 * H * x * (d - x)) / (d * d);
  sh.line("g", [-0.08 * d, 0], [1.1 * d, 0], { stroke_width: 1 });
  sh.point("O", [0, 0], true);
  sh.point("D", [d, 0], true);
  sh.point("F", [c, 0]);
  sh.point("P", [c, h], true);
  sh.curve("t", f, 0, d);
  sh.join("F", "P", { dash: "3 3", stroke_width: 0.8 });
  sh.label("O", "O", { position: "SW" });
  sh.label("D", "D", { position: "SE" });
  // 긴 OD 는 땅 밑, 짧은 OF 는 땅 위 공의 길 안쪽에
  sh.dim("dOD", "O", "D", `$${d}${MT}$`, { side: "out", bow: 0.06 });
  sh.dim(
    "dOF",
    "O",
    "F",
    `$${c}${MT}$`,
    // OF 가 OD 의 1/5 보다 짧으면 공의 길 안쪽에 값이 들어갈 자리가 없다 — 땅 밑, OD 의 치수선을 건너 더 깊이
    c / d < 0.2
      ? { side: "out", bow: 0.3, cross: ["dOD"] }
      : { side: "in", bow: 0.06 },
  );
  // 세운 치수는 다각형의 안팎이 없다 — 쪽은 엔진이 고른다
  sh.dim("dFP", "F", "P", `$${h}${MT}$`, { bow: 0.1 });
  return sh.spec();
}

/**
 * 081 `rect` — ∠B = 90°, AB = p, BC = q 인 직각삼각형 ABC 안에 꼭짓점 B 를 공유하고 맞꼭짓점 E 가 빗변 위에 있는
 * 직사각형 BDEF 의 넓이 S = x · p(1 − x/q) = −(p/q)(x − q/2)² + pq/4 (BD = x).
 *  · `area`: 넓이의 최댓값 pq/4 — 범위 (0, pq/2)
 *  · `width`: 넓이가 최대일 때의 BD = q/2 — 범위 (0, q)
 * 정사각형일 때 가장 넓다고 보는 실수가 핵심.
 */
type RectRow = {
  tag: "rect";
  p: number;
  q: number;
  /** area 넓이의 최댓값 · width 그때의 BD · perim 그때의 둘레 · diag 그때의 대각선 BE(fix-mid6a 2-2) */
  ask: "area" | "width" | "perim" | "diag";
};
function rectFrom({ p, q, ask }: RectRow): Built {
  const sqS: Q = [p * q, p + q]; // 정사각형의 한 변
  const hyp2 = p * p + q * q;
  // 최대일 때 BD = q/2, DE = p/2 — 둘레 p + q, 대각선 BE = AC/2
  const right =
    ask === "area"
      ? qO([p * q, 4])
      : ask === "width"
        ? qO([q, 2])
        : ask === "perim"
          ? qO([p + q, 1])
          : halfSur(0, hyp2);
  const wrong: WrongOpt[] =
    ask === "area"
      ? [
          { name: "정사각형일 때 가장 넓다고 봄", ...qO(qmul(sqS, sqS)) },
          {
            name: "완전제곱식으로 고칠 때 상수항을 (q/2)² 으로 둠",
            ...qO([q * q, 4]),
          },
          { name: "DE 를 p−x 로 봄", ...qO([p * p, 4]) },
          { name: "직사각형의 넓이에 1/2 을 곱함", ...qO([p * q, 8]) },
        ]
      : ask === "width"
        ? [
            { name: "정사각형일 때 가장 넓다고 봄", ...qO(sqS) },
            { name: "DE 의 길이를 답함", ...qO([p, 2]) },
            {
              name: "꼭짓점의 x 좌표에서 2 로 나누지 않음",
              tex: `${q}`,
              v: q,
            },
          ]
        : ask === "perim"
          ? [
              {
                name: "정사각형일 때 가장 넓다고 봄",
                ...qO(qmul(sqS, [4, 1])),
              },
              {
                name: "둘레를 BD+DE 로 셈(2 를 곱하지 않음)",
                ...qO([p + q, 2]),
              },
              { name: "DE 를 p−x 로 봄", ...qO([2 * p, 1]) },
            ]
          : [
              {
                name: "정사각형일 때 가장 넓다고 봄",
                tex: `\\dfrac{${sur(0, p * q, 2)}}{${p + q}}`,
                v: (Math.SQRT2 * p * q) / (p + q),
              },
              { name: "BD 의 길이를 답함", ...qO([q, 2]) },
              { name: "대각선을 BD+DE 로 셈", ...qO([p + q, 2]) },
            ];
  const r: Q = [p, q];
  const ask2 =
    ask === "area"
      ? "직사각형 BDEF의 넓이의 최댓값을 구하시오."
      : ask === "width"
        ? "직사각형 BDEF의 넓이가 최대일 때, 선분 BD의 길이를 구하시오."
        : ask === "perim"
          ? "직사각형 BDEF의 넓이가 최대일 때, 이 직사각형의 둘레의 길이를 구하시오."
          : "직사각형 BDEF의 넓이가 최대일 때, 대각선 BE의 길이를 구하시오.";
  // 값이 될 수 있는 범위 — 둘레 (2·짧은 변, 2·긴 변) · 대각선 (B 에서 빗변까지 거리, 긴 변)
  const [lo, hi] =
    ask === "area"
      ? [0, (p * q) / 2]
      : ask === "width"
        ? [0, q]
        : ask === "perim"
          ? [2 * Math.min(p, q), 2 * Math.max(p, q)]
          : [(p * q) / Math.sqrt(hyp2), Math.max(p, q)];
  // 그림에서 보이는 것 — 넓이의 최댓값은 그려 둔 직사각형(BD = 0.36q)보다 작지 않다
  const drawn = RECT_AT * q * p * (1 - RECT_AT);
  const seen = (v: number) => (ask === "area" ? v >= drawn : true);
  const half = fr(q, 2);
  const deT = fr(p, 2);
  const tail =
    ask === "area"
      ? `$0<x<${q}$에서 $x=${half}$일 때 넓이가 가장 크므로 넓이의 최댓값은 $${right.tex}${CM}^{2}$이다.`
      : ask === "width"
        ? `$0<x<${q}$에서 $x=${half}$일 때 넓이가 최대이므로 $\\overline{BD}=${right.tex}${CM}$이다.`
        : ask === "perim"
          ? `$0<x<${q}$에서 $x=${half}$일 때 넓이가 최대이고, 그때 $\\overline{DE}=${qt(r)}\\times (${q}-${half})=${deT}$이므로 둘레의 길이는 $2\\times (${half}+${deT})=${right.tex}${CM}$이다.`
          : `$0<x<${q}$에서 $x=${half}$일 때 넓이가 최대이고, 그때 $\\overline{DE}=${qt(r)}\\times (${q}-${half})=${deT}$이므로 $\\overline{BE}^{2}=(${half})^{2}+(${deT})^{2}=${fr(hyp2, 4)}$, $\\overline{BE}=${right.tex}${CM}$이다.`;
  return {
    key: `rect|${p}|${q}|${ask}`,
    tag: "rect",
    answer: right.v,
    named: namedOf(wrong),
    core: ["정사각형일 때 가장 넓다고 봄"],
    body: {
      content: `그림과 같이 $\\angle B=90^{\\circ}$, $\\overline{AB}=${p}${CM}$, $\\overline{BC}=${q}${CM}$인 직각삼각형 ABC에서 점 D는 변 BC 위에, 점 E는 변 AC 위에, 점 F는 변 AB 위에 있고 사각형 BDEF는 직사각형이다. ${ask2}`,
      answer: M(withUnit(right.tex, ask === "area" ? `${CM}^{2}` : CM)),
      distractors: unit(
        wrongsIn(right, wrong, lo, hi, seen),
        ask === "area" ? `${CM}^{2}` : CM,
      ),
      solution: [
        `$\\overline{BD}=x${CM}$라 하자. $\\angle C$는 공통이고 $\\angle EDC=\\angle ABC=90^{\\circ}$이므로 $\\triangle EDC\\sim\\triangle ABC$이다.`,
        `따라서 $\\overline{DE}:\\overline{DC}=\\overline{AB}:\\overline{BC}=${p}:${q}$이고 $\\overline{DE}=${qt(r)}(${q}-x)$이다.`,
        `직사각형의 넓이는 $x\\times ${qt(r)}(${q}-x)=-${qt(r)}x^{2}+${p}x=-${qt(r)}(x-${half})^{2}+${fr(p * q, 4)}$이다.`,
        tail,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, q },
      figureSpec: rectFigure(p, q),
    },
  };
}

/** 그리는 직사각형의 BD ÷ BC — 최대(0.5)가 아닌 자리라 답을 그림에 두지 않는다 */
const RECT_AT = 0.36;
function rectFigure(p: number, q: number) {
  // 세로로 긴 삼각형은 좁게(폭 ≤ 160 이면 지면 37mm 칸) — 폭 80mm 에서 높이 109mm 였다(fix-mid6a 9)
  const sh = new Sheet(
    p > q ? Math.min(92 / q, 150 / p) : Math.min(260 / q, 220 / p),
  );
  const x = q * RECT_AT;
  const y = p * (1 - x / q);
  sh.point("A", [0, p]);
  sh.point("B", [0, 0]);
  sh.point("C", [q, 0]);
  sh.point("D", [x, 0]);
  sh.point("E", [x, y]);
  sh.point("F", [0, y]);
  for (const [a, b] of ["AB", "BC", "CA", "DE", "EF"]) sh.join(a!, b!);
  sh.region("shade", ["B", "D", "E", "F"]);
  sh.right("rB", "B", "C", "A");
  sh.label("A", "A", { position: "NW" });
  sh.label("B", "B", { position: "SW" });
  sh.label("C", "C", { position: "SE" });
  sh.label("D", "D", { position: "S" });
  sh.label("E", "E", { position: "NE" });
  sh.label("F", "F", { position: "W" });
  // 두 변의 길이는 발문에 있다 — 치수선을 그리면 변 위의 점 D · F 의 라벨과 치수선이 엉킨다
  return sh.spec();
}

// ───────────────────────────── 목록 ─────────────────────────────

const GRID_ROWS: readonly (PairRow | OneRow)[] = [
  { tag: "pair", t1: [1, 1], t2: [2, 1], A: -1, d: 3 },
  { tag: "pair", t1: [1, 1], t2: [3, 1], A: 1, d: 3 },
  { tag: "pair", t1: [1, 2], t2: [2, 1], A: -3, d: 4 },
  { tag: "pair", t1: [1, 2], t2: [2, 2], A: -6, d: 5 },
  { tag: "pair", t1: [1, 1], t2: [3, 2], A: -2, d: 4 },
  { tag: "pair", t1: [1, 1], t2: [2, 2], A: 1, d: 4 },
  { tag: "one", t: [2, 2], A: -2, ask: "cube" },
  { tag: "one", t: [2, 1], A: -1, ask: "sq" },
  { tag: "one", t: [1, 3], A: 1, ask: "sq" },
  { tag: "one", t: [2, 3], A: 2, ask: "cube" },
  { tag: "one", t: [1, 4], A: -2, ask: "sq" },
  // fix-mid6a 3-2 — (3, 4) A 1 은 변이 5 라 바로 넣는 편이 쉬웠다 · B 는 A 에서 왼쪽 4 · 위 2
  { tag: "one", t: [2, 4], A: 3, ask: "cube" },
];
export const GRID_FACTOR_CATALOG = fixedCatalog(GRID_ROWS, (row) =>
  row.tag === "pair" ? pairFrom(row) : oneFrom(row),
);

const QUAD_EQ_ROWS: readonly (TiltRow | ArbRow)[] = [
  // fix-mid6a 3-1 — 한 변 s = x + y 를 주고 AE = x (x < y) 를 묻는다 · 단답형만
  { tag: "tilt", x: 3, y: 4 },
  { tag: "tilt", x: 1, y: 2 },
  { tag: "tilt", x: 2, y: 3 },
  { tag: "tilt", x: 1, y: 3 },
  { tag: "tilt", x: 3, y: 5 },
  { tag: "tilt", x: 5, y: 12 },
  { tag: "arb", c: 2, d: 1, ask: "CB" },
  { tag: "arb", c: 3, d: 2, ask: "AB" },
  { tag: "arb", c: 1, d: 3, ask: "CB" },
  { tag: "arb", c: 5, d: 2, ask: "AB" },
  { tag: "arb", c: 4, d: 1, ask: "CB" },
  { tag: "arb", c: 3, d: 5, ask: "AB" },
];
export const QUAD_EQ_FIG_CATALOG = fixedCatalog(QUAD_EQ_ROWS, (row) =>
  row.tag === "tilt" ? tiltFrom(row) : arbFrom(row),
);

// 꼴 `two` 하나 · 여섯 — `quad` 는 D-100 ⑶ 으로 걷었다(위 주석)
const PARABOLA_ROWS: readonly TwoRow[] = [
  // m < n — 거꾸로 본 비 · AB:AC 로 본 비가 모두 범위 안에 든다(m = n 이면 거꾸로 본 것이 정답과 같다)
  { tag: "two", m: 1, n: 2, given: [9, 1], ask: "b" },
  { tag: "two", m: 1, n: 3, given: [32, 1], ask: "b" },
  { tag: "two", m: 2, n: 3, given: [50, 1], ask: "b" },
  { tag: "two", m: 1, n: 4, given: [2, 1], ask: "a" },
  { tag: "two", m: 3, n: 4, given: [9, 1], ask: "a" },
  { tag: "two", m: 3, n: 5, given: [9, 1], ask: "a" },
];
export const PARABOLA_FIG_CATALOG = fixedCatalog(PARABOLA_ROWS, twoFrom);

const MAXMIN_ROWS: readonly (ProjRow | RectRow)[] = [
  // d > 3c — 가운데로 본 높이까지 범위 안(정답은 둘째로 작다)
  { tag: "proj", d: 10, c: 2, h: 4 },
  // fix-mid6a 2-1 — (8, 2, 9) 는 (10, 2, 4) 와 같은 1/4 자리라 같은 문항이었다 · 비 1/6
  { tag: "proj", d: 18, c: 3, h: 5 },
  { tag: "proj", d: 12, c: 3, h: 5 },
  // 2c < d < 3c — 적힌 높이의 점이 꼭대기 바로 옆이라(최고 높이의 0.94 ~ 0.98) 그림에서 정답 하나만 남는다 · 단답형만(fix-mid6a 1)
  { tag: "proj", d: 10, c: 4, h: 3, short: true },
  { tag: "proj", d: 16, c: 6, h: 5, short: true },
  { tag: "proj", d: 14, c: 6, h: 3, short: true },
  { tag: "rect", p: 6, q: 8, ask: "area" },
  { tag: "rect", p: 5, q: 8, ask: "width" },
  { tag: "rect", p: 9, q: 6, ask: "area" },
  // fix-mid6a 2-2 — 44 · 45 는 37 과 같이 «BC 의 절반»만 물었다 · 둘레 · 대각선으로
  { tag: "rect", p: 8, q: 10, ask: "perim" },
  { tag: "rect", p: 7, q: 10, ask: "area" },
  { tag: "rect", p: 5, q: 12, ask: "diag" },
];
export const MAXMIN_FIG_CATALOG = fixedCatalog(MAXMIN_ROWS, (row) =>
  row.tag === "proj" ? projFrom(row) : rectFrom(row),
);

export const GAP2_MID_L: TypeEntry[] = [
  midGapEntry(
    "중3",
    "인수분해",
    "M3-140",
    "모눈 위 정사각형의 변을 수직선으로 옮긴 두 수로 인수분해한 식의 값",
    GRID_FACTOR_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "이차방정식의 활용",
    "M3-128",
    "정사각형 안의 정사각형 · 반원 셋으로 세우는 이차방정식",
    QUAD_EQ_FIG_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "이차함수와 그래프",
    "M3-121",
    "y=ax² 의 두 그래프와 수평선이 만나는 점의 비로 계수 구하기",
    PARABOLA_FIG_CATALOG.pick,
  ),
  midGapEntry(
    "중3",
    "이차함수의 최댓값과 최솟값",
    "M3-147",
    "공이 그리는 포물선의 최고 높이 · 직각삼각형에 내접하는 직사각형의 최대 넓이",
    MAXMIN_FIG_CATALOG.pick,
  ),
];
