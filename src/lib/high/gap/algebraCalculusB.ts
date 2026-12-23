/**
 * 고등 보강 유형 — 미적분Ⅰ 13유형(`CA-…`, `CA-044` 는 `algebraCalculus.ts`)과, 대수 쪽(`algebraCalculus.ts`)도 같이 쓰는 좌표평면 그림 · 오답 고르기.
 */
import type { Rng } from "../../elementary/types";
import { box, type Maker, topic } from "../../middle/chooseShared";
import { eul, eun, ga, ira } from "../josa";
import { type Q, q, qMul, qTex, surd, surdTex } from "../numbers";
import {
  $,
  attempt,
  coefPrefix,
  distinctInts,
  nz,
  numAnswer,
  pickDistractors,
  pickOne,
  plusConst,
  randInt,
  Retry,
} from "../pick";
import {
  add,
  evalAt,
  factorParen,
  factorTex,
  fromRoots,
  linTex,
  mul,
  paren,
  type Poly,
  polyTex,
  scale,
} from "../poly";
import type { HighTypeEntry } from "../types";
import { type GapBody, gapEntry } from "./shared";

const 미적 = "미적분1";

// ───────────────────────────── 답과 오답 ─────────────────────────────

/** 유리수 정답 — 0 이면 다시 뽑는다(`numAnswer` 와 같은 까닭). */
export function qAnswer(v: Q): string {
  if (v.n === 0) throw new Retry("정답이 0");
  return $(qTex(v));
}

/** [수식 몸통, 값] */
export type Valued = readonly [string, number];

/** 오답 넷 — 글자뿐 아니라 **값**도 정답 · 서로와 다르다. */
export function distractorsByValue(
  rng: Rng,
  answer: string,
  value: number,
  cands: readonly Valued[],
): string[] | null {
  const vals = [value];
  const keep: string[] = [];
  for (const [t, v] of cands) {
    if (!Number.isFinite(v)) continue;
    if (vals.some((x) => Math.abs(x - v) < 1e-9 * Math.max(1, Math.abs(v))))
      continue;
    vals.push(v);
    keep.push(t);
  }
  return pickDistractors(rng, answer, keep);
}

// ───────────────────────────── 좌표평면 그림(FigureSpec v2) ─────────────────────────────

type XY = readonly [number, number];
type Pos = "N" | "S" | "E" | "W" | "NE" | "NW" | "SE" | "SW";
const HOLE = 3.1;

/** `place` 의 방향 — 화면 좌표라 아래가 + */
export const DIR = {
  N: [0, -1],
  S: [0, 1],
  E: [1, 0],
  W: [-1, 0],
  NE: [1, -1],
  NW: [-1, -1],
  SE: [1, 1],
  SW: [-1, 1],
} as const satisfies Record<Pos, XY>;
/** 라벨 글자가 차지하는 자리(폭, 높이) */
export const intBox = (v: number): XY => [
  String(Math.abs(v)).length * 8.4 + (v < 0 ? 12 : 0),
  12,
];
export const ORIGIN = [DIR.SW, DIR.SE, DIR.NW, DIR.NE];

/**
 * 좌표평면 여러 장을 한 스펙에 담는다. 뚫린 점은 빈 동그라미로 그리고, 선은 그 동그라미 **밖에서** 끊는다
 * (엔진의 원은 속이 비어 있어 안 끊으면 선이 비친다).
 */
export class Plane {
  private points: Record<string, unknown> = {};
  private segments: Record<string, unknown> = {};
  private circles: Record<string, unknown> = {};
  private labels: Record<string, unknown> = {};
  /** 라벨이 피할 잉크 — 화면 좌표의 짧은 선분과 이미 앉은 라벨 상자 */
  private ink: [number, number, number, number][] = [];
  private boxes: [number, number, number, number][] = [];

  private rings: [number, number, number][] = [];

  private free(box: [number, number, number, number]): boolean {
    const [l, t, r, b] = box;
    const hitsBox = this.boxes.some(
      ([l2, t2, r2, b2]) => l < r2 && l2 < r && t < b2 && t2 < b,
    );
    if (hitsBox) return false;
    // 엔진은 원을 «상자 가운데에서 둘레까지 ≥ 상자 대각선의 절반»으로 본다 — 같은 자를 쓴다
    const [cx, cy] = [(l + r) / 2, (t + b) / 2];
    const half = Math.hypot(r - l, b - t) / 2;
    if (
      this.rings.some(
        ([x, y, R]) => Math.abs(Math.hypot(cx - x, cy - y) - R) < half + 0.75,
      )
    )
      return false;
    return !this.ink.some(([x1, y1, x2, y2]) => {
      // 선분을 상자의 네 변으로 잘라 남는 토막이 있으면 닿는다
      let [s, e] = [0, 1];
      for (const [p, d, lo, hi] of [
        [x1, x2 - x1, l, r],
        [y1, y2 - y1, t, b],
      ] as const) {
        if (Math.abs(d) < 1e-9) {
          if (p < lo || p > hi) return false;
          continue;
        }
        const [u, v] = [(lo - p) / d, (hi - p) / d].sort((m, n) => m - n) as [
          number,
          number,
        ];
        s = Math.max(s, u);
        e = Math.min(e, v);
      }
      return s <= e;
    });
  }

  panel(id: string, ox: number, oy: number, ux: number, uy: number) {
    const px = ([x, y]: XY): [number, number] => [
      Math.round((ox + x * ux) * 100) / 100,
      Math.round((oy - y * uy) * 100) / 100,
    ];
    const holes: [number, number][] = [];
    const put = (n: string, P: XY) => {
      this.points[id + n] = px(P);
    };
    const segment = (
      n: string,
      A: XY,
      B: XY,
      opt: Record<string, unknown> = {},
    ) => {
      const [a, b] = [px(A), px(B)];
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.5) return;
      const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len] as const;
      let pieces: [number, number][] = [[0, len]];
      for (const h of holes) {
        const along = (h[0] - a[0]) * u[0] + (h[1] - a[1]) * u[1];
        const off = (h[0] - a[0]) * u[1] - (h[1] - a[1]) * u[0];
        if (Math.abs(off) >= HOLE) continue;
        const w = Math.sqrt(HOLE * HOLE - off * off);
        pieces = pieces.flatMap(([s, e]): [number, number][] =>
          along + w <= s || along - w >= e
            ? [[s, e]]
            : [
                [s, along - w],
                [along + w, e],
              ],
        );
      }
      pieces = pieces.filter(([s, e]) => e - s > 0.8);
      pieces.forEach(([s, e], i) => {
        const name = `${id}${n}${pieces.length > 1 ? `p${i}` : ""}`;
        const { arrows, ...rest } = opt;
        const last = i === pieces.length - 1;
        this.ink.push([
          a[0] + u[0] * s,
          a[1] + u[1] * s,
          a[0] + u[0] * e,
          a[1] + u[1] * e,
        ]);
        this.points[`${name}s`] = [a[0] + u[0] * s, a[1] + u[1] * s];
        this.points[`${name}e`] = [a[0] + u[0] * e, a[1] + u[1] * e];
        this.segments[name] = {
          points: [`${name}s`, `${name}e`],
          ...rest,
          ...(arrows && last ? { arrows } : {}),
        };
      });
    };
    const label = (n: string, P: XY, text: string, position: Pos) => {
      put(n, P);
      this.labels[id + n] = { text, position };
    };
    return {
      segment,
      label,
      /**
       * 점 곁의 **빈 자리**에 글을 놓는다 — `dirs`(화면 방향, 아래가 +)를 앞에서부터 대어 보고,
       * 어디에도 못 놓으면 `false`. 선을 다 그은 뒤에 부른다. 이미 있는 점 이름이면 그 점에 붙인다.
       */
      place: (
        n: string,
        P: XY,
        text: string,
        [w, h]: XY,
        dirs: readonly XY[],
        gap = 4,
        font_size?: number,
      ): boolean => {
        const [x, y] = px(P);
        for (const extra of [0, 4])
          for (const [dx, dy] of dirs) {
            const cx = x + dx * (w / 2 + gap + extra);
            const cy = y + dy * (h / 2 + gap + extra);
            const at: [number, number, number, number] = [
              cx - w / 2 - 2,
              cy - h / 2 - 2,
              cx + w / 2 + 2,
              cy + h / 2 + 2,
            ];
            if (!this.free(at)) continue;
            this.boxes.push(at);
            if (!(id + n in this.points)) put(n, P);
            this.labels[id + n] = {
              text,
              dx: Math.round((cx - x) * 100) / 100,
              dy: Math.round((cy - y) * 100) / 100,
              ...(font_size ? { font_size } : {}),
            };
            return true;
          }
        return false;
      },
      /** 뚫린 점 — **선보다 먼저** 찍는다. */
      hole: (n: string, P: XY) => {
        holes.push(px(P));
        put(`${n}c`, P);
        this.rings.push([...px(P), HOLE]);
        this.circles[id + n] = {
          center: `${id}${n}c`,
          radius: HOLE,
          stroke_width: 1.2,
        };
      },
      dot: (n: string, P: XY) => {
        const [x, y] = px(P);
        this.ink.push([x - 3, y, x + 3, y], [x, y - 3, x, y + 3]);
        this.points[id + n] = { x, y, dot: true };
      },
      circle: (n: string, C: XY, r: number) => {
        put(`${n}c`, C);
        this.rings.push([...px(C), r * ux]);
        this.circles[id + n] = {
          center: `${id}${n}c`,
          radius: r * ux,
          stroke_width: 1.5,
        };
      },
      join: (a: string, b: string, opt: Record<string, unknown> = {}) => {
        const [A, B] = [a, b].map((n) => {
          const at = this.points[id + n] as { x: number; y: number };
          return [at.x, at.y] as const;
        }) as [XY, XY];
        this.ink.push([...A, ...B]);
        this.segments[`${id}${a}${b}`] = { points: [id + a, id + b], ...opt };
      },
      /** `keepNames` — 뒤에 놓는 글이 축 이름 자리를 비켜 가게 한다(이미 실린 유형의 그림은 그대로 둔다). */
      axes: (xr: XY, yr: XY, keepNames = false) => {
        const thin = { arrows: "end", stroke_width: 1 };
        if (keepNames) {
          const [ex, ey] = [px([xr[1], 0]), px([0, yr[1]])];
          this.boxes.push([ex[0] - 9, ex[1], ex[0] + 9, ex[1] + 24]);
          this.boxes.push([ey[0] - 24, ey[1] - 11, ey[0], ey[1] + 11]);
        }
        segment("axisx", [xr[0], 0], [xr[1], 0], thin);
        segment("axisy", [0, yr[0]], [0, yr[1]], thin);
        label("namex", [xr[1], 0], "$x$", "S");
        label("namey", [0, yr[1]], "$y$", "W");
      },
      curve: (
        n: string,
        f: (x: number) => number,
        x0: number,
        x1: number,
        steps: number,
      ) => {
        const P = (i: number): XY => {
          const x = x0 + ((x1 - x0) * i) / steps;
          return [x, f(x)];
        };
        for (let i = 0; i <= steps; i += 1) put(`${n}${i}`, P(i));
        for (let i = 0; i < steps; i += 1) {
          this.ink.push([...px(P(i)), ...px(P(i + 1))]);
          this.segments[`${id}${n}k${i}`] = {
            points: [`${id}${n}${i}`, `${id}${n}${i + 1}`],
            stroke_width: 1.7,
          };
        }
      },
    };
  }

  /** `dot` — 찍은 점의 반지름. 뚫린 점과 나란히 놓이는 그림은 크게 찍는다. */
  spec(dot?: number): Record<string, unknown> {
    return {
      version: 2,
      ...(dot ? { style: { point_radius: dot } } : {}),
      points: this.points,
      ...(Object.keys(this.circles).length ? { circles: this.circles } : {}),
      segments: this.segments,
      labels: this.labels,
    };
  }
}

// ───────────────────────────── 글 ─────────────────────────────

export const lim = (to: string, body: string, v = "x"): string =>
  `\\lim_{${v}\\to ${to}} ${body}`;
export const fracTex = (a: string, b: string): string => `\\dfrac{${a}}{${b}}`;
/** `x^{n}-p^{n}` */
const powMinus = (p: number, n: number): string =>
  `x${n === 1 ? "" : `^{${n}}`}${plusConst(-(p ** n))}`;
const derive = (p: Poly): number[] =>
  p.length < 2 ? [0] : p.slice(1).map((c, i) => c * (i + 1));
/** `3\times 4` 처럼 음수 인수에 괄호 */
const times = (...xs: readonly (number | Q)[]): string =>
  xs
    .map((x, i) => {
      const t = typeof x === "number" ? String(x) : qTex(x);
      return i > 0 && t.startsWith("-") ? `(${t})` : t;
    })
    .join("\\times ");
/** 앞 식에 이어 더하는 수 — 음수는 괄호 */
const plusTerm = (v: number): string => `+${paren(v)}`;

// ───────────────────────────── CA-006 다른 꼴의 미분계수 극한 ─────────────────────────────

/** 같은 $f'(c)$ 의 배수로 나오는 극한 하나 — `[식, f'(c) 앞의 수, 풀이]` */
type DLimit = { tex: string; k: Q; why: string };

function derivativeLimit(
  rng: Rng,
  kind: "square" | "cube" | "increment" | "quotient",
  c: number,
  root: number,
): DLimit | null {
  const fc = `f(${c})`;
  const D = `f'(${c})`;
  if (kind === "square" || kind === "cube") {
    const n = kind === "square" ? 2 : 3;
    if (root ** n !== c) return null;
    const r = factorTex(root);
    const k = n * root ** (n - 1);
    const tex = lim(String(root), fracTex(`f(x^{${n}})-${fc}`, r));
    const rest = polyTex(
      Array.from({ length: n }, (_, i) => root ** (n - 1 - i)),
    );
    return {
      tex,
      k: q(k),
      why: `$${tex}=${lim(String(root), `\\left\\{${fracTex(`f(x^{${n}})-${fc}`, powMinus(root, n))}\\times (${rest})\\right\\}`)}=${coefPrefix(k)}${D}$`,
    };
  }
  if (kind === "increment") {
    const m = randInt(rng, 1, 5);
    const n = nz(rng, -4, 4);
    const d = randInt(rng, 1, 4);
    if (m === n) return null;
    const step = (s: number) =>
      `f(${c}${s > 0 ? "+" : "-"}${coefPrefix(Math.abs(s))}h)`;
    const over = `${coefPrefix(d)}h`;
    const tex = lim("0", fracTex(`${step(m)}-${step(n)}`, over), "h");
    const k = q(m - n, d);
    return {
      tex,
      k,
      why: `$${tex}=${qTex(q(m, d)) === "1" ? "" : qTex(q(m, d))}${D}${n > 0 ? "-" : "+"}${qTex(q(Math.abs(n), d)) === "1" ? "" : qTex(q(Math.abs(n), d))}${D}=${k.n === k.d ? "" : k.n === -k.d ? "-" : qTex(k)}${D}$`,
    };
  }
  const n = pickOne(rng, [2, 3]);
  const k = q(1, n * c ** (n - 1));
  const tex = lim(String(c), fracTex(`f(x)-${fc}`, powMinus(c, n)));
  const rest = polyTex(Array.from({ length: n }, (_, i) => c ** (n - 1 - i)));
  return {
    tex,
    k,
    why: `$${tex}=${lim(String(c), `\\left\\{${fracTex(`f(x)-${fc}`, factorTex(c))}\\times ${fracTex("1", rest)}\\right\\}`)}=${qTex(k) === "1" ? "" : qTex(k)}${D}$`,
  };
}

function otherLimit(rng: Rng): GapBody {
  return attempt(() => {
    const [c, root, first] = pickOne(rng, [
      [1, 1, "square"],
      [1, 1, "cube"],
      [1, -1, "square"],
      [4, 2, "square"],
      [4, -2, "square"],
      [8, 2, "cube"],
      [-1, -1, "cube"],
    ] as const);
    const second = pickOne(rng, [
      "increment",
      "increment",
      "quotient",
    ] as const);
    const kinds = rng() < 0.5 ? [first, second] : [second, first];
    const A = derivativeLimit(rng, kinds[0]!, c, root);
    const B = derivativeLimit(rng, kinds[1]!, c, root);
    if (!A || !B || (c === 8 && second === "quotient")) return null;
    const D = nz(rng, -6, 6);
    const given = qMul(A.k, q(D));
    const ans = qMul(B.k, q(D));
    if (given.d !== 1 || Math.abs(given.n) > 60 || Math.abs(ans.n) > 80)
      return null;
    if (ans.d > 6 || Math.abs(D) === 1) return null;
    return {
      content: `미분가능한 함수 $f(x)$에 대하여 $${A.tex}=${given.n}$일 때, $${B.tex}$의 값을 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        A.why,
        `이 값이 $${given.n}$이므로 $f'(${c})=${D}$`,
        B.why,
        `따라서 구하는 값은 $${times(B.k, D)}=${qTex(ans)}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { c, root, D },
    };
  });
}

// ───────────────────────────── CA-007 곱의 미분계수 ─────────────────────────────

function productDerivative(rng: Rng): GapBody {
  return attempt(() => {
    const p = pickOne(rng, [-2, -1, 1, 2, 3]);
    const [al, ga1] = [nz(rng, -4, 5), nz(rng, -4, 5)];
    const [n1, n2] = pickOne(rng, [
      [1, 1],
      [1, 2],
      [1, 3],
      [2, 1],
      [3, 1],
      [2, 2],
    ] as const);
    const fac = (n: number) => n * p ** (n - 1);
    const [L1, L2] = [nz(rng, -4, 6), nz(rng, -4, 6)];
    const [f1, g1] = [L1 * fac(n1), L2 * fac(n2)];
    if (Math.abs(f1) > 24 || Math.abs(g1) > 24 || al === ga1) return null;
    const ans = f1 * ga1 + al * g1;
    if (Math.abs(ans) > 99) return null;
    const cond = (h: string, v: number, n: number, L: number) =>
      `${lim(String(p), fracTex(`${h}(x)${plusConst(-v)}`, powMinus(p, n)))}=${L}`;
    const asLimit = rng() < 0.4;
    const target = lim(
      String(p),
      fracTex(`f(x)g(x)${plusConst(-al * ga1)}`, factorTex(p)),
    );
    const read = (h: string, v: number, n: number, L: number, d: number) => {
      const head = `분모의 극한값이 $0$이고 극한값이 존재하므로 $${h}(${p})=${v}$이고, `;
      if (n === 1) return `${head}$${h}'(${p})=${d}$`;
      return `${head}$${lim(String(p), fracTex(`${h}(x)-${h}(${p})`, powMinus(p, n)))}=${fracTex(`${h}'(${p})`, String(fac(n)))}=${L}$에서 $${h}'(${p})=${d}$`.replace(
        /\\dfrac\{([fg]'\(-?\d+\))\}\{-(\d+)\}/,
        "-\\dfrac{$1}{$2}",
      );
    };
    return {
      content: `미분가능한 두 함수 $f(x)$, $g(x)$가 $${cond("f", al, n1, L1)}$, $${cond("g", ga1, n2, L2)}$${eul(String(L2))} 만족시킬 때, ${asLimit ? `$${target}$의 값을` : `함수 $y=f(x)g(x)$의 $x=${p}$에서의 미분계수를`} 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        `$f(x)$에서 ${read("f", al, n1, L1, f1)}`,
        `$g(x)$에서 같은 방법으로 $g(${p})=${ga1}$, $g'(${p})=${g1}$`,
        ...(asLimit
          ? [
              `$f(${p})g(${p})=${al * ga1}$이므로 구하는 값은 함수 $f(x)g(x)$의 $x=${p}$에서의 미분계수이다.`,
            ]
          : []),
        `$\\{f(x)g(x)\\}'=f'(x)g(x)+f(x)g'(x)$이므로 구하는 값은 $f'(${p})g(${p})+f(${p})g'(${p})=${times(f1, ga1)}${plusTerm(al).replace(/^\+/, "+")}\\times ${paren(g1)}=${ans}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, al, ga: ga1, f1, g1 },
    };
  });
}

// ───────────────────────────── CA-009 두 그래프와 연속 ─────────────────────────────

/** $x=-2,-1,0,1,2$ 에서의 좌극한 · 우극한 · 함숫값. 마디 사이는 선분이다. */
type Broken = { l: number[]; r: number[]; v: number[] };

const breaks = (f: Broken, i: number): boolean =>
  i > 0 && i < 4 && (f.l[i] !== f.r[i] || f.v[i] !== f.l[i]);

function brokenLine(rng: Rng, at: readonly number[]): Broken | null {
  const f: Broken = { l: [0], r: [randInt(rng, -2, 2)], v: [0] };
  f.l[0] = f.r[0]!;
  f.v[0] = f.r[0]!;
  for (let i = 1; i <= 4; i += 1) {
    const end = f.r[i - 1]! + pickOne(rng, [-2, -1, -1, 0, 0, 1, 1, 2]);
    if (Math.abs(end) > 2) return null;
    // x 축 위에 누운 선분은 축과 겹쳐 안 보인다
    if (end === 0 && f.r[i - 1] === 0) return null;
    f.l[i] = end;
    if (!at.includes(i)) {
      f.r[i] = end;
      f.v[i] = end;
      continue;
    }
    if (rng() < 0.25) {
      f.r[i] = end;
      f.v[i] = pickOne(
        rng,
        [-2, -1, 0, 1, 2].filter((x) => x !== end),
      );
    } else {
      f.r[i] = pickOne(
        rng,
        [-2, -1, 0, 1, 2].filter((x) => x !== end),
      );
      f.v[i] = pickOne(rng, [end, f.r[i]!, end, f.r[i]!, randInt(rng, -2, 2)]);
    }
  }
  return f;
}

/** 마디가 아닌 점에서도 쓰는 값. */
function brokenAt(f: Broken, x: number): number {
  const n = Math.round(x);
  if (Math.abs(x - n) < 1e-12) return f.v[n + 2]!;
  const i = Math.floor(x) + 2;
  return f.r[i]! + (f.l[i + 1]! - f.r[i]!) * (x - Math.floor(x));
}

type Around = { l: number; r: number; v: number };
const nearInt = (v: number): number => Math.round(v * 1e4) / 1e4 + 0;
const around = (h: (x: number) => number, c: number): Around => ({
  l: nearInt(h(c - 1e-6)),
  r: nearInt(h(c + 1e-6)),
  v: nearInt(h(c)),
});

function twoGraphs(rng: Rng): GapBody {
  return attempt(() => {
    const f = brokenLine(rng, pickOne(rng, [[1, 3], [2, 3], [1, 2], [3], [2]]));
    const g = brokenLine(rng, pickOne(rng, [[1, 3], [2, 3], [1, 2], [3], [1]]));
    if (!f || !g) return null;
    const F = (x: number) => brokenAt(f, x);
    const G = (x: number) => brokenAt(g, x);
    type Pair = [string, string];
    const sums: { t: Pair[]; f: Pair[] }[] = [0, 1, 2, 3].map(() => ({
      t: [],
      f: [],
    }));
    const push = (i: number, ok: boolean, p: Pair) =>
      sums[i]![ok ? "t" : "f"].push(p);
    for (const c of [-1, 0, 1]) {
      const i = c + 2;
      const either = breaks(f, i) || breaks(g, i);
      const [a, b] = [around(F, c), around(G, c)];
      const say = (
        name: string,
        h: Around,
        calc: (x: number, y: number) => string,
      ) =>
        h.l !== h.r
          ? `$${lim(`${c}-`, name)}=${calc(a.l, b.l)}${h.l}$, $${lim(`${c}+`, name)}=${calc(a.r, b.r)}${h.r}$`
          : `$${lim(`${c}-`, name)}=${calc(a.l, b.l)}${h.l}$, $${lim(`${c}+`, name)}=${calc(a.r, b.r)}${h.r}$이므로 극한값은 $${h.l}$`;
      if (either) {
        for (const [name, op, at] of [
          ["\\{f(x)+g(x)\\}", (x: number, y: number) => x + y, 0],
          ["\\{f(x)-g(x)\\}", (x: number, y: number) => x - y, 0],
          ["f(x)g(x)", (x: number, y: number) => x * y, 1],
        ] as const) {
          const h: Around = {
            l: op(a.l, b.l) + 0,
            r: op(a.r, b.r) + 0,
            v: op(a.v, b.v) + 0,
          };
          const sym = name.includes("+")
            ? "+"
            : name.includes("-")
              ? "-"
              : "\\times ";
          const calc = (x: number, y: number) =>
            at === 0 && y === 0 ? "" : `${x}${sym}${paren(y)}=`;
          const exists = h.l === h.r;
          const plain = name.replace(/\\[{}]/g, "");
          const lead = say(name, h, calc);
          push(at, exists, [
            `$${lim(String(c), name)}=${h.l}$`,
            exists ? `${lead}이다.` : `${lead}이므로 극한값이 존재하지 않는다.`,
          ]);
          if (exists)
            push(at, false, [
              `$${lim(String(c), name)}=${pickOne(rng, [h.l + 1, h.l - 1, h.l === 0 ? 2 : -h.l])}$`,
              `${lead}이다.`,
            ]);
          const cont = exists && h.v === h.l;
          push(2, cont, [
            `함수 $${plain}$${eun(plain)} $x=${c}$에서 연속이다.`,
            !exists
              ? `${lead}이므로 $x=${c}$에서 불연속이다.`
              : `${lead}이고 함숫값은 $${calc(a.v, b.v)}${h.v}$이므로 $x=${c}$에서 ${cont ? "연속" : "불연속"}이다.`,
          ]);
        }
      }
      for (const [name, outer, inner, O, I] of [
        ["f(g(x))", f, g, F, G],
        ["g(f(x))", g, f, G, F],
      ] as const) {
        const y = around(I, c);
        const touched =
          breaks(inner, i) || [y.l, y.r, y.v].some((t) => breaks(outer, t + 2));
        if (!touched) continue;
        const h = around((x) => O(I(x)), c);
        const cont = h.l === h.r && h.v === h.l;
        // 안쪽 함수가 어느 쪽에서 다가가는지까지 적는다 — 합성함수의 극한은 그것이 가른다
        const inName = name === "f(g(x))" ? "g(x)" : "f(x)";
        const way = (side: "-" | "+", to: number, near: number) =>
          `$x\\to ${c}${side}$일 때 $${inName}${Math.abs(near - to) < 1e-9 ? "=" : "\\to "}${to}${Math.abs(near - to) < 1e-9 ? "" : near < to ? "-" : "+"}$이므로 `;
        const lead = `${way("-", y.l, I(c - 1e-6))}$${lim(`${c}-`, name)}=${h.l}$, ${way("+", y.r, I(c + 1e-6))}$${lim(`${c}+`, name)}=${h.r}$`;
        push(3, cont, [
          `합성함수 $${name}$${eun(name)} $x=${c}$에서 연속이다.`,
          h.l !== h.r
            ? `${lead}이다. 두 값이 다르므로 $x=${c}$에서 불연속이다.`
            : `${lead}이고 $${name.replace("x", String(c))}=${h.v}$이므로 $x=${c}$에서 ${cont ? "연속" : "불연속"}이다.`,
        ]);
      }
    }
    if (sums.some((s) => s.t.length === 0 || s.f.length === 0)) return null;

    const pl = new Plane();
    const U = 34;
    for (const [id, h, ox] of [
      ["f", f, 0],
      ["g", g, 235],
    ] as const) {
      const P = pl.panel(id, ox, 0, U, U);
      for (let i = 1; i < 4; i += 1) {
        if (!breaks(h, i)) continue;
        const x = i - 2;
        for (const [tag, y] of [
          ["l", h.l[i]!],
          ["r", h.r[i]!],
        ] as const)
          if (y !== h.v[i] && !(tag === "r" && h.r[i] === h.l[i]))
            P.hole(`o${i}${tag}`, [x, y]);
        P.dot(`d${i}`, [x, h.v[i]!]);
      }
      P.dot("d0", [-2, h.v[0]!]);
      P.dot("d4", [2, h.v[4]!]);
      P.axes([-2.6, 2.75], [-2.6, 2.75]);
      for (let i = 0; i < 4; i += 1)
        P.segment(`w${i}`, [i - 2, h.r[i]!], [i - 1, h.l[i + 1]!], {
          stroke_width: 1.9,
        });
      const tick = { stroke_width: 0.9 };
      for (const t of [-2, -1, 1, 2]) {
        // 축 위에 찍힌 점이 있으면 그 점이 눈금을 대신한다
        const [i, yAxis] = [t + 2, [h.l[2], h.r[2], h.v[2]]];
        if (![h.l[i], h.r[i], h.v[i]].includes(0))
          P.segment(`tx${i}`, [t, -0.08], [t, 0.08], tick);
        if (!yAxis.includes(t))
          P.segment(`ty${i}`, [-0.08, t], [0.08, t], tick);
      }
      // 눈금 글자는 축 바로 곁에만 — 곡선이 지나가면 반대쪽으로 옮긴다
      const below: XY[] = [
        DIR.S,
        DIR.N,
        [-0.8, 1],
        [0.8, 1],
        [-0.8, -1],
        [0.8, -1],
      ];
      const beside: XY[] = [
        DIR.W,
        DIR.E,
        [-1, 0.8],
        [-1, -0.8],
        [1, 0.8],
        [1, -0.8],
      ];
      const size = 14;
      const small = (t: number): XY => [t < 0 ? 17 : 7, 10];
      const seat = (t: number) =>
        [
          P.place(`lx${t + 2}`, [t, 0], $(t), small(t), below, 6, size),
          P.place(`ly${t + 2}`, [0, t], $(t), small(t), beside, 6, size),
        ].every(Boolean);
      if (![1, -1].every(seat)) return null;
      if (!P.place("O", [0, 0], "O", [10, 10], ORIGIN, 2, size)) return null;
      // ±2 는 눈금만으로도 읽힌다 — 자리가 없으면 숫자를 생략한다
      [2, -2].forEach(seat);
      P.label("title", [0.1, -3.1], `$y=${id}(x)$`, "S");
    }
    return {
      ...box(
        rng,
        `닫힌구간 $[-2, 2]$에서 정의된 두 함수 $y=f(x)$, $y=g(x)$의 그래프가 그림과 같을 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?`,
        sums.map((s) => topic(s.t, s.f)),
        4,
      ),
      difficulty: "심화하",
      figureSpec: pl.spec(3),
    };
  }, 3000);
}

// ───────────────────────────── CA-012 도함수의 그래프 ─────────────────────────────

function derivativeGraph(rng: Rng): GapBody {
  return attempt(() => derivativeGraphOnce(rng));
}

function derivativeGraphOnce(rng: Rng): GapBody | null {
  const count = pickOne(rng, [3, 3, 4]);
  const roots = [count === 3 ? randInt(rng, -4, -2) : randInt(rng, -5, -4)];
  for (let i = 1; i < count; i += 1)
    roots.push(roots[i - 1]! + pickOne(rng, count === 3 ? [2, 3] : [2, 2, 3]));
  // 겹치는 근 하나 — 부호가 안 바뀌는 자리
  const dbl = randInt(rng, 0, count - 1);
  const signs = [pickOne(rng, [1, -1])];
  roots.forEach((_, i) => signs.push(i === dbl ? signs[i]! : -signs[i]!));
  const lo = roots[0]! - 0.9;
  const hi = roots[count - 1]! + 0.9;
  // 근과 봉우리를 매끄럽게 잇는 3차 에르미트 곡선
  const knots: [number, number, number][] = [[lo, signs[0]! * 1.5, 0]];
  const peaks: number[] = [];
  roots.forEach((r, i) => {
    knots.push([r, 0, 0]);
    if (i < count - 1) {
      const m = r + (roots[i + 1]! - r === 2 ? 1 : randInt(rng, 1, 2));
      peaks.push(m);
      knots.push([m, signs[i + 1]! * pickOne(rng, [1, 1.3, 1.6]), 0]);
    }
  });
  knots.push([hi, signs[count]! * 1.5, 0]);
  const slope = (i: number, j: number) =>
    (knots[j]![1] - knots[i]![1]) / (knots[j]![0] - knots[i]![0]);
  const last = knots.length - 1;
  knots.forEach((k, i) => {
    if (i === 0 || i === last || k[1] !== 0 || k[0] === roots[dbl]) return;
    const [u, v] = [Math.abs(slope(i - 1, i)), Math.abs(slope(i, i + 1))];
    k[2] =
      Math.sign(slope(i, i + 1)) *
      Math.min((3 * u * v) / (u + v), 2.4 * u, 2.4 * v);
  });
  // 양 끝은 휘지 않게(둘째 도함수 0) 뻗는다
  knots[0]![2] = (3 * slope(0, 1) - knots[1]![2]) / 2;
  knots[last]![2] = (3 * slope(last - 1, last) - knots[last - 1]![2]) / 2;
  const f = (x: number): number => {
    let i = 0;
    while (i < knots.length - 2 && x > knots[i + 1]![0]) i += 1;
    const [x0, y0, m0] = knots[i]!;
    const [x1, y1, m1] = knots[i + 1]!;
    const h = x1 - x0;
    const t = (x - x0) / h;
    return (
      y0 * (1 + 2 * t) * (1 - t) ** 2 +
      h * m0 * t * (1 - t) ** 2 +
      y1 * t * t * (3 - 2 * t) +
      h * m1 * t * t * (t - 1)
    );
  };
  // 봉우리 가운데 하나는 자리를 적어 「도함수의 극값」과 「함수의 극값」을 헷갈리게 한다
  const trap = pickOne(
    rng,
    peaks.filter((m) => m !== 0),
  );
  const pl = new Plane();
  const P = pl.panel("", 0, 0, 29, 38);
  P.axes([Math.min(lo, 0) - 0.5, Math.max(hi, 0) + 0.7], [-2.1, 2.4]);
  P.curve("f", f, lo, hi, 90);
  const ty = f(trap);
  P.segment("trap", [trap, 0], [trap, ty], { dash: "3 3", stroke_width: 0.9 });
  const { N, S, NE, NW, SE, SW } = DIR;
  const seated =
    P.place("trapx", [trap, 0], $(trap), intBox(trap), [ty > 0 ? S : N]) &&
    roots.every((r, i) => {
      // 곡선이 지나가지 않는 쪽 — 접하면 반대쪽, 오르며 지나면 오른쪽 아래 · 왼쪽 위
      const dirs =
        i === dbl
          ? signs[i]! > 0
            ? r === 0
              ? [SW, SE]
              : [S]
            : r === 0
              ? [NW, NE]
              : [N]
          : signs[i]! > 0
            ? [SW, NE]
            : [SE, NW];
      return P.place(
        `r${i}`,
        [r, 0],
        r === 0 ? "O" : $(r),
        r === 0 ? [12, 12] : intBox(r),
        dirs,
        2,
      );
    }) &&
    (roots.includes(0) || P.place("O", [0, 0], "O", [12, 12], ORIGIN, 2));
  if (!seated) return null;
  P.label(
    "title",
    [hi, signs[count]! * 1.5],
    "$y=f^{\\prime}(x)$",
    signs[count]! > 0 ? "NE" : "SE",
  );

  const word = (s: number) => (s > 0 ? "양" : "음");
  const D = "f'(x)";
  const kind = (i: number) => (i === dbl ? 0 : signs[i]! > 0 ? 1 : -1);
  const kinds = roots.map((_, i) => kind(i));
  const turnWhy = (i: number) =>
    i === dbl
      ? `$x=${roots[i]}$의 좌우에서 $${D}$의 부호가 바뀌지 않으므로 $f(x)$는 $x=${roots[i]}$에서 극값을 갖지 않는다.`
      : `$x=${roots[i]}$의 좌우에서 $${D}$의 부호가 ${word(signs[i]!)}에서 ${word(signs[i + 1]!)}으로 바뀌므로 $f(x)$는 $x=${roots[i]}$에서 ${signs[i]! > 0 ? "극대" : "극소"}이다.`;
  type Pair = [string, string];
  const simple = roots.map((_, i) => i).filter((i) => i !== dbl);
  const spans = roots
    .slice(1)
    .map((r, i) => [roots[i]!, r, signs[i + 1]!] as const);
  const spanWhy = (s: number, a: number, b: number) =>
    `열린구간 $(${a}, ${b})$에서 $${D}${s > 0 ? ">" : "<"}0$이므로 $f(x)$는 닫힌구간 $[${a}, ${b}]$에서 ${s > 0 ? "증가" : "감소"}한다.`;
  const n = simple.length;
  const countWhy = `$${D}$의 부호가 바뀌는 자리는 ${simple.map((i) => `$x=${roots[i]}$`).join(", ")}이므로 극값을 갖는 $x$의 값은 $${n}$개이다.`;
  const makers: Maker[] = [
    topic(
      spans.map(([a, b, s]): Pair => [
        `$f(x)$는 닫힌구간 $[${a}, ${b}]$에서 ${s > 0 ? "증가" : "감소"}한다.`,
        spanWhy(s, a, b),
      ]),
      spans.map(([a, b, s]): Pair => [
        `$f(x)$는 닫힌구간 $[${a}, ${b}]$에서 ${s > 0 ? "감소" : "증가"}한다.`,
        spanWhy(s, a, b),
      ]),
    ),
    topic(
      simple.map((i): Pair => [
        `$f(x)$는 $x=${roots[i]}$에서 ${kinds[i]! > 0 ? "극대" : "극소"}이다.`,
        turnWhy(i),
      ]),
      simple.map((i): Pair => [
        `$f(x)$는 $x=${roots[i]}$에서 ${kinds[i]! > 0 ? "극소" : "극대"}이다.`,
        turnWhy(i),
      ]),
    ),
    topic(
      [[`$f(x)$는 $x=${roots[dbl]}$에서 극값을 갖지 않는다.`, turnWhy(dbl)]],
      [[`$f(x)$는 $x=${roots[dbl]}$에서 극값을 갖는다.`, turnWhy(dbl)]],
    ),
    topic(
      [
        [
          `$f(x)$는 $x=${trap}$에서 극값을 갖지 않는다.`,
          `$f'(${trap})\\ne 0$이므로 $f(x)$는 $x=${trap}$에서 극값을 갖지 않는다.`,
        ],
      ],
      [
        [
          `$f(x)$는 $x=${trap}$에서 ${ty > 0 ? "극대" : "극소"}이다.`,
          `$f'(${trap})\\ne 0$이므로 $f(x)$는 $x=${trap}$에서 극값을 갖지 않는다. $x=${trap}$에서 ${ty > 0 ? "극대" : "극소"}인 것은 도함수 $${D}$이다.`,
        ],
      ],
    ),
    topic(
      [[`$f(x)$가 극값을 갖는 $x$의 값은 $${n}$개이다.`, countWhy]],
      [[`$f(x)$가 극값을 갖는 $x$의 값은 $${n + 1}$개이다.`, countWhy]],
    ),
    topic(
      spans.map(([a, b, s]): Pair => [
        `$f(${a})${s > 0 ? "<" : ">"}f(${b})$`,
        `${spanWhy(s, a, b)} 따라서 $f(${a})${s > 0 ? "<" : ">"}f(${b})$이다.`,
      ]),
      spans.map(([a, b, s]): Pair => [
        `$f(${a})${s > 0 ? ">" : "<"}f(${b})$`,
        `${spanWhy(s, a, b)} 따라서 $f(${a})${s > 0 ? "<" : ">"}f(${b})$이다.`,
      ]),
    ),
  ];
  return {
    ...box(
      rng,
      `다항함수 $f(x)$의 도함수 $y=f'(x)$의 그래프가 그림과 같다. 이 그래프가 $x$축과 만나는 점이 그림에 나타난 $${count}$개뿐일 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?`,
      makers,
      pickOne(rng, [4, 5] as const),
    ),
    difficulty: "응용",
    figureSpec: pl.spec(),
  };
}

// ───────────────────────────── CA-014 극한 조건 둘로 도함수 정하기 ─────────────────────────────

function derivativeFromLimits(rng: Rng): GapBody {
  return attempt(() => {
    const p = pickOne(rng, [0, 0, 1, -1, 2]);
    const m = nz(rng, -12, 12);
    const t = nz(rng, -3, 4);
    const lead = pickOne(rng, [1, 2, 3]);
    const den = [nz(rng, -5, 5), nz(rng, -5, 5), 0, lead];
    const L = randInt(rng, 1, 3) * pickOne(rng, [1, 1, -1]);
    const k = L * lead;
    if (Math.abs(k) > 6 || t === p) return null;
    // f'(x) = (x-p)(3k x + e), f'(x)/(x-p) → 3kp + e = m
    const e = m - 3 * k * p;
    const d = mul([-p, 1], [e, 3 * k]);
    if (e === 0) return null;
    const ans = evalAt(d, t);
    if (Math.abs(ans) > 150) return null;
    const F = factorTex(p);
    return {
      content: [
        `다항함수 $f(x)$가 다음 조건을 만족시킬 때, $f'(${t})$의 값을 구하시오.`,
        `(가) $${lim("\\infty", fracTex("f(x)", polyTex(den)))}=${L}$`,
        `(나) $${lim(String(p), fracTex("f'(x)", F))}=${m}$`,
      ].join("\n"),
      answer: numAnswer(ans),
      solution: [
        `(가)에서 $f(x)$는 최고차항의 계수가 $${L === 1 || lead === 1 ? "" : `${times(L, lead)}=`}${k}$인 삼차함수이므로 $f'(x)$는 최고차항의 계수가 $${3 * k}$인 이차함수이다.`,
        `(나)에서 분모의 극한값이 $0$이고 극한값이 존재하므로 $f'(${p})=0$이다. 즉 $f'(x)=${factorParen(p)}(${linTex(
          [
            [3 * k, "x"],
            [1, "a"],
          ],
        )})$($a$는 상수)로 놓을 수 있다.`,
        `$${lim(String(p), fracTex("f'(x)", F))}=${lim(
          String(p),
          `(${linTex([
            [3 * k, "x"],
            [1, "a"],
          ])})`,
        )}=${linTex([[1, "a"]], 3 * k * p)}=${m}$${p === 0 ? "이므로" : "에서"} $a=${e}$`,
        `따라서 $f'(x)=${factorParen(p)}(${polyTex([e, 3 * k])})$이므로 $f'(${t})=${ans}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { p, m, t, k },
    };
  });
}

// ───────────────────────────── CA-023 곱 꼴 등식과 연속함수 ─────────────────────────────

function continuousQuotient(rng: Rng): GapBody {
  return attempt(() => {
    const p = nz(rng, -4, 5);
    const cubic = rng() < 0.35;
    const quot = cubic
      ? [nz(rng, -6, 6), nz(rng, -4, 4), 1]
      : [nz(rng, -9, 9), pickOne(rng, [1, 1, 2, 3])];
    const P = mul([-p, 1], quot);
    // 숨길 계수 — 상수항 또는 일차항
    const hide = cubic || rng() < 0.6 ? 0 : 1;
    if (P.some((c, i) => i < P.length - 1 && c === 0) || Math.abs(P[0]!) > 60)
      return null;
    const ans = evalAt(quot, p);
    const shown = linTex(
      P.map((c, i): readonly [number, string] => [
        i === hide ? 1 : c,
        `${i === hide ? "k" : ""}${i === 0 ? "" : i === 1 ? "x" : `x^{${i}}`}`,
      ])
        .reverse()
        .filter(([, s]) => s !== ""),
      hide === 0 ? 0 : P[0]!,
    );
    const known = P.map((c, i) => (i === hide ? 0 : c));
    const kp = p ** hide;
    const F = factorTex(p);
    return {
      content: `모든 실수 $x$에서 연속인 함수 $f(x)$가 $(${F})f(x)=${shown}$${eul(shown)} 만족시킬 때, $f(${p})$의 값을 구하시오. (단, $k$는 상수이다.)`,
      answer: numAnswer(ans),
      solution: [
        `주어진 등식에 $x=${p}$${eul(String(p))} 대입하면 $0=${linTex([[kp, "k"]], evalAt(known, p))}$이므로 $k=${P[hide]}$`,
        `$x\\ne ${p}$일 때 $f(x)=${fracTex(polyTex(P), F)}=${fracTex(`(${F})(${polyTex(quot)})`, F)}=${polyTex(quot)}$`,
        `$f(x)$는 $x=${p}$에서 연속이므로 $f(${p})=${lim(String(p), "f(x)")}=${lim(String(p), `(${polyTex(quot)})`)}=${ans}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { p, k: P[hide]!, hide },
    };
  });
}

// ───────────────────────────── CA-025 피적분식에 x 가 있는 등식 ─────────────────────────────

function integralEquation(rng: Rng): GapBody {
  return attempt(() => {
    const c = pickOne(rng, [-3, -2, -1, 1, 2, 3]);
    const k = pickOne(rng, [1, 1, 2, 3, -1]);
    const e = nz(rng, -5, 5);
    const P = mul(mul([-c, 1], [-c, 1]), [e, k]);
    const both = rng() < 0.4;
    if (
      P[2] === 0 ||
      P[1] === 0 ||
      Math.abs(P[0]!) > 40 ||
      Math.abs(P[1]!) > 40
    )
      return null;
    const t = pickOne(rng, [-1, 1, 2, 3, 0]);
    const f = derive(derive(P));
    const ans = evalAt(f, t);
    const rhs = linTex(
      [[P[3]!, "x^{3}"], [1, "ax^{2}"], both ? [1, "bx"] : [P[1]!, "x"]],
      P[0]!,
    );
    const at = (v: number) => (v === 0 ? "0" : String(v));
    const d1 = derive(P);
    const shown1 = linTex(
      [[d1[2]!, "x^{2}"], [2, "ax"], ...(both ? [[1, "b"] as const] : [])],
      both ? 0 : P[1]!,
    );
    const sub = linTex(
      [[c * c, "a"], ...(both ? [[c, "b"] as const] : [])],
      P[3]! * c ** 3 + (both ? 0 : P[1]! * c) + P[0]!,
    );
    const sub1 = linTex(
      [
        [2 * c, "a"],
        [1, "b"],
      ],
      d1[2]! * c * c,
    );
    return {
      content: `다항함수 $f(x)$가 모든 실수 $x$에 대하여 $\\int_{${c}}^{x} (x-t)f(t)\\,dt=${rhs}$${eul(rhs)} 만족시킬 때, $f(${at(t)})$의 값을 구하시오. (단, ${both ? "$a$, $b$는" : "$a$는"} 상수이다.)`,
      answer: numAnswer(ans),
      solution: [
        `주어진 등식에 $x=${c}$${eul(String(c))} 대입하면 $0=${sub}$${both ? " $\\cdots$ ㉠" : `이므로 $a=${P[2]}$`}`,
        `좌변은 $x\\int_{${c}}^{x} f(t)\\,dt-\\int_{${c}}^{x} tf(t)\\,dt$이므로 양변을 $x$에 대하여 미분하면 $\\int_{${c}}^{x} f(t)\\,dt+xf(x)-xf(x)=${both ? shown1 : polyTex(d1)}$`,
        ...(both
          ? [
              `이 식에 $x=${c}$${eul(String(c))} 대입하면 $0=${sub1}$ $\\cdots$ ㉡`,
              `㉠, ㉡을 연립하여 풀면 $a=${P[2]}$, $b=${P[1]}$`,
            ]
          : []),
        `$\\int_{${c}}^{x} f(t)\\,dt=${polyTex(d1)}$의 양변을 $x$에 대하여 미분하면 $f(x)=${polyTex(f)}$`,
        `따라서 $f(${at(t)})=${ans}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { c, t, a: P[2]!, both: Number(both) },
    };
  });
}

// ───────────────────────────── CA-026 일차식의 제곱으로 나눈 나머지 ─────────────────────────────

function squareRemainder(rng: Rng): GapBody {
  return attempt(() => {
    const p = pickOne(rng, [1, 1, -1, -1, 2]);
    const n = p === 2 ? randInt(rng, 5, 7) : randInt(rng, 8, 20);
    const m = p === 2 ? randInt(rng, 2, 4) : randInt(rng, 3, 7);
    const P = new Array<number>(n + 1).fill(0);
    P[n] = 1;
    P[m] = nz(rng, -6, 6);
    if (rng() < 0.6) P[1] = nz(rng, -6, 6);
    else P[2] = nz(rng, -6, 6);
    P[0] = nz(rng, -7, 7);
    const v = evalAt(P, p);
    const d = evalAt(derive(P), p);
    if (d === 0 || v === d * p || v === 0) return null;
    const R = [v - d * p, d];
    const body = polyTex(P);
    const F = factorTex(p);
    const asPoly = rng() < 0.4;
    const t = pickOne(
      rng,
      [-2, 2, 3, 4].filter((x) => x !== p),
    );
    const ans = evalAt(R, t);
    if (Math.abs(ans) > 200) return null;
    const cands = [
      [v, d],
      [v + d * p, d],
      [-R[0]!, d],
      [R[0]!, -d],
      [v - p, 1],
      [d - v * p, v],
    ]
      .filter((x) => polyTex(x) !== polyTex(R))
      .map((x) => polyTex(x));
    const distractors = asPoly ? pickDistractors(rng, polyTex(R), cands) : null;
    if (asPoly && !distractors) return null;
    return {
      content: `다항식 $${body}$${eul(body)} $(${F})^{2}$으로 나누었을 때의 나머지를 $R(x)$라 할 때, ${asPoly ? "$R(x)$를" : `$R(${t})$의 값을`} 구하시오.`,
      answer: asPoly ? $(polyTex(R)) : numAnswer(ans),
      ...(distractors ? { distractors } : {}),
      solution: [
        `$P(x)=${body}$${ira(body)} 하고 $(${F})^{2}$으로 나눈 몫을 $Q(x)$, 나머지를 $R(x)=ax+b$라 하면 $P(x)=(${F})^{2}Q(x)+ax+b$`,
        `양변을 $x$에 대하여 미분하면 $P'(x)=2(${F})Q(x)+(${F})^{2}Q'(x)+a$`,
        `두 식에 $x=${p}$${eul(String(p))} 대입하면 $P(${p})=${linTex([
          [p, "a"],
          [1, "b"],
        ])}=${v}$, $P'(${p})=a=${d}$이므로 $b=${R[0]}$`,
        `따라서 $R(x)=${polyTex(R)}$${asPoly ? "" : `이므로 $R(${t})=${ans}$`}`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { p, n, t, v, d, asPoly: Number(asPoly) },
    };
  });
}

// ───────────────────────────── CA-027 삼차방정식 근의 부호 ─────────────────────────────

function signedRoots(rng: Rng): GapBody {
  return attempt(() => {
    const m = pickOne(rng, [1, 2, 3, 4]);
    const a = -randInt(rng, 1, 3);
    const b = randInt(rng, 1, 3);
    if ((3 * m * (a + b)) % 2 !== 0) return null;
    // g'(x) = 3m(x-a)(x-b), g(0)=0
    const g = [0, 3 * m * a * b, (-3 * m * (a + b)) / 2, m];
    const [ma, mi] = [evalAt(g, a), evalAt(g, b)];
    const right = rng() < 0.35;
    // right: g(x)=k , 아니면 g(x)+k=0
    const twoNeg = rng() < 0.5;
    // g(x)=c 가 음근 2 · 양근 1 ⇔ 0<c<ma,  양근 2 · 음근 1 ⇔ mi<c<0
    const count = (twoNeg ? ma : -mi) - 1;
    if (count < 2 || count > 70) return null;
    const eq = right ? `${polyTex(g)}=k` : `${polyTex(g)}+k=0`;
    const [lo, hi] = twoNeg ? [0, ma] : [mi, 0];
    const range = right ? `${lo}<k<${hi}` : `${-hi + 0}<k<${-lo + 0}`;
    const c = right ? "k" : "-k";
    return {
      content: `방정식 $${eq}$${ga(right ? "k" : "0") === "가" ? "가" : "이"} ${twoNeg ? "한 개의 양수인 근과 서로 다른 두 개의 음수인 근을" : "서로 다른 두 개의 양수인 근과 한 개의 음수인 근을"} 갖도록 하는 정수 $k$의 개수를 구하시오.`,
      answer: $(count),
      solution: [
        `${right ? "" : `주어진 방정식에서 $${polyTex(g)}=${c}$이므로 `}$g(x)=${polyTex(g)}$라 하면 $g'(x)=${polyTex(derive(g))}=${3 * m}${factorParen(a)}${factorParen(b)}$`,
        `$g'(x)=0$에서 $x=${a}$ 또는 $x=${b}$이고, 극댓값은 $g(${a})=${ma}$, 극솟값은 $g(${b})=${mi}$이다. 또 $g(0)=0$이다.`,
        `곡선 $y=g(x)$와 직선 $y=${c}$의 교점의 $x$좌표가 ${twoNeg ? "양수 $1$개, 음수 $2$개" : "양수 $2$개, 음수 $1$개"}이려면 $${lo}<${c}<${hi}$이어야 한다.`,
        right
          ? `따라서 정수 $k$의 개수는 $${count}$이다.`
          : `즉 $${range}$이므로 정수 $k$의 개수는 $${count}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { m, a, b, twoNeg: Number(twoNeg), right: Number(right) },
    };
  });
}

// ───────────────────────────── CA-034 불연속인 두 함수의 곱 ─────────────────────────────

export const pieces = (l: string, lc: string, r: string, rc: string): string =>
  `\\begin{cases}${l} & (${lc})\\\\${r} & (${rc})\\end{cases}`;

function productContinuous(rng: Rng): GapBody {
  return attempt(() => {
    const p = pickOne(rng, [-2, -1, 0, 1, 2]);
    const right = rng() < 0.5; // a 가 p 의 오른쪽인가
    const gap = randInt(rng, 1, 4);
    const a = right ? p + gap : p - gap;
    const shift = rng() < 0.35 ? pickOne(rng, [-2, -1, 1, 2]) : 0;
    const m1 = nz(rng, -2, 3);
    const m2 = nz(rng, -2, 3);
    // f 의 a 쪽 식은 x=a 에서 0, 반대쪽 식은 p 에서 0 이 아니고 p 에서 뛴다
    const zero = [-m1 * a, m1];
    const other = [nz(rng, -5, 6), m2];
    const [fl, fr] = right ? [other, zero] : [zero, other];
    if (evalAt(fl, p) === evalAt(fr, p) || evalAt(other, p) === 0) return null;
    // 다른 쪽 식의 근이 제 구간 안에 있어도 g 가 p 에서 0 이 아니게 되므로 답은 하나다
    const n = pickOne(rng, [1, 2, 3, -1]);
    const e = nz(rng, -5, 5);
    const gz = [-n * p, n];
    const gj = [-n * p + e, n];
    // p 가 놓이는 쪽의 g 가 0 이어야 한다
    const [gl, gr] = right ? [gz, gj] : [gj, gz];
    // 발문의 f 는 옮기기 전 함수 — f(x+s) 의 경계가 p
    const back = (h: Poly) => add([h[0]!, 0], [-h[1]! * shift, h[1]!]);
    const q0 = p + shift;
    const arg = shift === 0 ? "x" : factorTex(-shift);
    const fT = `f(x)=${pieces(polyTex(back(fl)), `x<${q0}`, polyTex(back(fr)), `x\\ge ${q0}`)}`;
    const gT = `g(x)=${pieces(polyTex(gl), "x<a", polyTex(gr), "x\\ge a")}`;
    const h = `f(${arg})g(x)`;
    if (a === 0) return null;
    return {
      content: `두 함수 $${fT}$, $${gT}$에 대하여 함수 $${h}$${ga(h)} 실수 전체의 집합에서 연속이 되도록 하는 상수 $a$의 값을 구하시오.`,
      answer: numAnswer(a),
      solution: [
        ...(shift === 0
          ? []
          : [
              `$f(${arg})=${pieces(polyTex(fl), `x<${p}`, polyTex(fr), `x\\ge ${p}`)}$`,
            ]),
        `함수 $f(${arg})$${eun(`f(${arg})`)} $x=${p}$에서만 불연속이고, 함수 $g(x)$는 $x=a$에서만 불연속이다.`,
        `$a=${p}$이면 $x=${p}$에서 $f(${arg})g(x)$의 ${right ? `좌극한은 $${times(evalAt(fl, p), 0)}=0$, 우극한은 $${times(evalAt(fr, p), e)}\\ne 0$` : `좌극한은 $${times(evalAt(fl, p), e)}\\ne 0$, 우극한은 $${times(evalAt(fr, p), 0)}=0$`}이므로 불연속이다. 즉 $a\\ne ${p}$이다.`,
        `$x=${p}$에서 연속이려면 $g(${p})=0$이어야 한다. $x=${p}$${eul(String(p))} 대입하면 $${polyTex(gz)}$${eun(polyTex(gz))} $0$이고 $${polyTex(gj)}$${eun(polyTex(gj))} $0$이 아니므로 $a${right ? ">" : "<"}${p}$`,
        `$x=a$에서 연속이려면 $f(${arg})$의 $x=a$에서의 값이 $0$이어야 하므로 $${linTex([[zero[1]!, "a"]], zero[0]!)}=0$`,
        `따라서 $a=${a}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { p, a, shift },
    };
  });
}

// ───────────────────────────── CA-042 입체에 내접하는 원기둥 ─────────────────────────────

const piOf = (s: string): string => (s === "1" ? "\\pi" : `${s}\\pi`);

function inscribedCylinder(rng: Rng): GapBody {
  return attempt<GapBody>(() => {
    const solid = pickOne(rng, ["cone", "cone", "sphere", "half"] as const);
    if (solid === "cone") {
      const r = randInt(rng, 1, 5) * 3;
      const h = randInt(rng, 4, 24);
      if (h % 3 !== 0 && r % 9 !== 0 && (4 * r * r * h) % 27 !== 0) return null;
      const V = (4 * r * r * h) / 27;
      if (!Number.isInteger(V) || V > 700 || h === r) return null;
      const slope = q(h, r);
      const X = (2 * r) / 3;
      const H = qMul(slope, q(r - X));
      const cands = [
        [r * r * h, 27],
        [r * r * h, 8],
        [2 * r * r * h, 27],
        [r * r * h, 4],
        [r * r * h, 9],
        [2 * r * r * h, 9],
      ].map(([n, d]): Valued => [piOf(qTex(q(n!, d!))), n! / d!]);
      const distractors = distractorsByValue(rng, piOf(String(V)), V, cands);
      if (!distractors) return null;
      const st = slope.n === slope.d ? "" : qTex(slope);
      const lead = qTex(slope) === "1" ? "" : qTex(slope);
      return {
        content: `밑면의 반지름의 길이가 $${r}$이고 높이가 $${h}$인 원뿔에 원기둥이 내접하고 있다. 이 원기둥의 한 밑면이 원뿔의 밑면 위에 있을 때, 원기둥의 부피의 최댓값을 구하시오.`,
        answer: $(piOf(String(V))),
        distractors,
        solution: [
          `원기둥의 밑면의 반지름의 길이를 $x$, 높이를 $y$라 하면 닮음비에서 $${r}:${h}=(${r}-x):y$이므로 $y=${st}(${r}-x)$ (단, $0<x<${r}$)`,
          `원기둥의 부피를 $V(x)$라 하면 $V(x)=\\pi x^{2}y=${lead}\\pi (${r}x^{2}-x^{3})$`,
          `$V'(x)=${lead}\\pi (${2 * r}x-3x^{2})=0$에서 $0<x<${r}$이므로 $x=${X}$`,
          `$x=${X}$의 좌우에서 $V'(x)$의 부호가 양에서 음으로 바뀌므로 $V(x)$는 $x=${X}$에서 극대이면서 최대이다.`,
          `이때 $y=${qTex(H)}$이므로 부피의 최댓값은 $\\pi \\times ${X}^{2}\\times ${qTex(H)}=${piOf(String(V))}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { solid: 0, r, h, V } as Record<string, number>,
      };
    }
    // 구 · 반구 — R = k√3 이거나 R = k
    const k = randInt(rng, 1, 9);
    const irr = rng() < 0.5;
    const half = solid === "half";
    const R = irr ? surd(0, k, 3) : surd(k, 0, 1);
    const R2 = irr ? 3 * k * k : k * k;
    if (irr ? k > 7 : k < 2) return null;
    // 원기둥의 높이의 절반(반구면 높이) y: y² = R²/3, V = (half?1:2)π(R²-y²)y
    const y = irr ? surd(k, 0, 1) : surd(0, k, 3, 3);
    const c = half ? 1 : 2;
    const V = irr ? surd(2 * k ** 3 * c, 0, 1) : surd(0, 2 * k ** 3 * c, 3, 9);
    const num = (s: ReturnType<typeof surd>) =>
      (s.a + s.b * Math.sqrt(s.r)) / s.d;
    const vTex = (s: ReturnType<typeof surd>): string => {
      // `\dfrac{4\sqrt{3}\pi}{9}` 보다 `\dfrac{4\sqrt{3}}{9}\pi` 로 통일한다
      return piOf(surdTex(s));
    };
    const mulV = (n: number, d: number) => surd(V.a * n, V.b * n, V.r, V.d * d);
    const cands = (
      [
        [1, 2],
        [2, 1],
        [3, 2],
        [3, 4],
        [3, 1],
        [1, 3],
        [2, 3],
      ] as const
    ).map(([n, d]): Valued => [vTex(mulV(n, d)), num(mulV(n, d)) * Math.PI]);
    const distractors = distractorsByValue(
      rng,
      vTex(V),
      num(V) * Math.PI,
      cands,
    );
    if (!distractors) return null;
    const T = surdTex(R);
    const yT = surdTex(y);
    const lead = c === 1 ? "" : "2";
    return {
      content: half
        ? `반지름의 길이가 $${T}$인 반구에 원기둥이 내접하고 있다. 이 원기둥의 한 밑면이 반구의 단면인 원 위에 있을 때, 원기둥의 부피의 최댓값을 구하시오.`
        : `반지름의 길이가 $${T}$인 구에 내접하는 원기둥의 부피의 최댓값을 구하시오.`,
      answer: $(vTex(V)),
      distractors,
      solution: [
        half
          ? `원기둥의 높이를 $x$, 밑면의 반지름의 길이를 $r$이라 하면 피타고라스 정리에 의하여 $r^{2}=${R2}-x^{2}$ (단, $0<x<${T}$)`
          : `구의 중심에서 원기둥의 밑면까지의 거리를 $x$, 밑면의 반지름의 길이를 $r$이라 하면 $r^{2}=${R2}-x^{2}$이고 원기둥의 높이는 $2x$이다. (단, $0<x<${T}$)`,
        `원기둥의 부피를 $V(x)$라 하면 $V(x)=${lead}\\pi (${R2}-x^{2})x=${lead}\\pi (${R2}x-x^{3})$`,
        `$V'(x)=${lead}\\pi (${R2}-3x^{2})=0$에서 $0<x<${T}$이므로 $x=${yT}$`,
        `$x=${yT}$의 좌우에서 $V'(x)$의 부호가 양에서 음으로 바뀌므로 $V(x)$는 $x=${yT}$에서 극대이면서 최대이다.`,
        `따라서 부피의 최댓값은 $${lead}\\pi \\times ${qTex(q(2 * R2, 3))}\\times ${yT}=${vTex(V)}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { solid: half ? 2 : 1, k, irr: Number(irr) },
    };
  });
}

// ───────────────────────────── CA-043 반대 방향으로 움직이는 시각 ─────────────────────────────

function oppositeDirections(rng: Rng): GapBody {
  return attempt(() => {
    /** 속도 lead(t-r1)(t-r2) 또는 lead(t-r) 의 위치 — 정수 계수가 아니면 null */
    const position = (v: Poly): number[] | null => {
      const x = [0, ...v.map((c, i) => c / (i + 1))];
      return x.every(Number.isInteger) ? x : null;
    };
    const mode = randInt(rng, 0, 1);
    const [p, qq] = distinctInts(rng, 1, 7, 2).sort((x, y) => x - y) as [
      number,
      number,
    ];
    let vP: number[];
    let vQ: number[];
    if (mode === 0) {
      // 두 속도 모두 양수인 근이 하나씩
      const mk = (root: number, cubic: boolean) =>
        cubic
          ? scale(fromRoots([root, -randInt(rng, 1, 4)]), pickOne(rng, [3, 6]))
          : [-2 * root, 2];
      const c1 = rng() < 0.6;
      vP = mk(p, c1);
      vQ = mk(qq, c1 ? rng() < 0.6 : true);
    } else {
      // P 는 t=p 에서, Q 는 t=p, q 에서 방향을 바꾼다
      vP = [-2 * p, 2];
      vQ = scale(fromRoots([p, qq]), pickOne(rng, [-3, -6]));
    }
    if (rng() < 0.5) [vP, vQ] = [vQ, vP];
    const [xP, xQ] = [position(vP), position(vQ)];
    if (!xP || !xQ) return null;
    const ans = mode === 0 ? `${p}<t<${qq}` : `t>${qq}`;
    const all = [`0<t<${p}`, `0<t<${qq}`, `${p}<t<${qq}`, `t>${p}`, `t>${qq}`];
    const distractors = pickDistractors(rng, ans, all);
    if (!distractors) return null;
    const vs = [vP, vQ].map((v) => {
      const lead = v[v.length - 1]!;
      const rs =
        v.length === 2
          ? [-v[0]! / v[1]!]
          : (() => {
              const D = Math.sqrt(v[1]! ** 2 - 4 * v[2]! * v[0]!);
              return [
                (-v[1]! - D) / (2 * v[2]!),
                (-v[1]! + D) / (2 * v[2]!),
              ].sort((x, y) => x - y);
            })();
      return {
        tex: `${lead}${rs.map((r) => factorParen(r, "t")).join("")}`,
        rs,
      };
    });
    const signOf = (i: number): string => {
      const v = [vP, vQ][i]!;
      const pos = vs[i]!.rs.filter((r) => r > 0);
      const cuts = [0, ...pos];
      return cuts
        .map((c, j) => {
          const next = cuts[j + 1];
          const mid = next === undefined ? c + 1 : (c + next) / 2;
          const s =
            v.reduce((acc, k, n) => acc + k * mid ** n, 0) > 0 ? ">" : "<";
          return `$${next === undefined ? `t>${c}` : `${c}<t<${next}`}$에서 $v_{\\mathrm{${"PQ"[i]}}}(t)${s}0$`;
        })
        .join(", ");
    };
    return {
      content: `수직선 위를 움직이는 두 점 $\\mathrm{P}$, $\\mathrm{Q}$의 시각 $t$ ($t>0$)에서의 위치가 각각 $x_{\\mathrm{P}}(t)=${polyTex(xP, "t")}$, $x_{\\mathrm{Q}}(t)=${polyTex(xQ, "t")}$일 때, 두 점 $\\mathrm{P}$, $\\mathrm{Q}$가 서로 반대 방향으로 움직이는 $t$의 값의 범위를 구하시오.`,
      answer: $(ans),
      distractors,
      solution: [
        `두 점 $\\mathrm{P}$, $\\mathrm{Q}$의 속도를 각각 $v_{\\mathrm{P}}(t)$, $v_{\\mathrm{Q}}(t)$라 하면 $v_{\\mathrm{P}}(t)=${polyTex(vP, "t")}=${vs[0]!.tex}$, $v_{\\mathrm{Q}}(t)=${polyTex(vQ, "t")}=${vs[1]!.tex}$`,
        `두 점이 서로 반대 방향으로 움직이면 속도의 부호가 다르므로 $v_{\\mathrm{P}}(t)v_{\\mathrm{Q}}(t)<0$이다.`,
        `${signOf(0)}`,
        `${signOf(1)}`,
        `따라서 구하는 $t$의 값의 범위는 $${ans}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { mode, p, q: qq },
    };
  });
}

// ───────────────────────────── CA-045 다시 만날 때까지 움직인 거리 ─────────────────────────────

function meetAgain(rng: Rng): GapBody {
  return attempt(() => {
    const T = randInt(rng, 3, 6);
    const s = randInt(rng, 0, 4);
    const m = pickOne(rng, [2, 4, 6, -2, -4, -6]);
    const turn = randInt(rng, 2, T - 1);
    // v2 = m(t - turn), x1 - x2 = t(t-T)(t+s)
    const v2 = [-m * turn, m];
    const gapX = mul([0, 1], mul([-T, 1], [s, 1]));
    const v1 = add(v2, derive(gapX));
    if (v1.length !== 3 || v1[1] === 0 || v1[0] === 0) return null;
    const x2 = [0, v2[0]!, v2[1]! / 2];
    const x1 = add(x2, gapX);
    const X = (p: Poly, t: number) =>
      p.reduce((acc, c, i) => acc + c * t ** i, 0);
    // P 의 속도의 부호가 바뀌는 자리
    const D = v1[1]! ** 2 - 4 * v1[2]! * v1[0]!;
    const rs =
      D <= 0
        ? []
        : [-1, 1].map((g) => (-v1[1]! + g * Math.sqrt(D)) / (2 * v1[2]!));
    const cutP = rs.filter((r) => r > 1e-9 && r < T - 1e-9);
    const askP =
      rng() < 0.4 &&
      cutP.length > 0 &&
      cutP.every((r) => Number.isInteger(r) && r > 1);
    const [name, v, x, cuts] = askP
      ? (["P", v1, x1, cutP] as const)
      : (["Q", v2, x2, [turn]] as const);
    const marks = [0, ...cuts, T];
    const parts = marks
      .slice(1)
      .map((b, i) => [marks[i]!, b, X(x, b) - X(x, marks[i]!)] as const);
    const total = parts.reduce((acc, [, , w]) => acc + Math.abs(w), 0);
    if (total > 250 || Math.abs(X(x, T)) === total) return null;
    const vt = polyTex(v, "t");
    const net = `x_{\\mathrm{P}}(t)-x_{\\mathrm{Q}}(t)`;
    const diff = polyTex(derive(gapX), "t");
    return {
      content: `시각 $t=0$일 때 동시에 원점을 출발하여 수직선 위를 움직이는 두 점 $\\mathrm{P}$, $\\mathrm{Q}$의 시각 $t$ ($t\\ge 0$)에서의 속도가 각각 $v_{1}(t)=${polyTex(v1, "t")}$, $v_{2}(t)=${polyTex(v2, "t")}$이다. 두 점 $\\mathrm{P}$, $\\mathrm{Q}$가 출발한 후 다시 만날 때까지 점 $\\mathrm{${name}}$${ga(name)} 움직인 거리를 구하시오.`,
      answer: $(total),
      solution: [
        `시각 $t$에서의 두 점의 위치를 각각 $x_{\\mathrm{P}}(t)$, $x_{\\mathrm{Q}}(t)$라 하면 $${net}=\\int_{0}^{t} (${diff})\\,dt=${polyTex(gapX, "t")}$`.replace(
          /\\int_\{0\}\^\{t\} \(([^$]*?)\)\\,dt/,
          (_m, body: string) =>
            `\\int_{0}^{t} (${body.replace(/t/g, "s")})\\,ds`,
        ),
        `다시 만날 때 $${polyTex(gapX, "t")}=0$에서 $${s === 0 ? "t^{2}" : "t"}(${factorTex(T, "t")})${s === 0 ? "" : `(${factorTex(-s, "t")})`}=0$이고 $t>0$이므로 $t=${T}$`,
        `점 $\\mathrm{${name}}$${eun(name)} $t=${cuts.join("$, $t=")}$에서 운동 방향을 바꾸므로 움직인 거리는 $\\int_{0}^{${T}} |${vt}|\\,dt$이다.`,
        `$${parts
          .map(
            ([l, u, w]) =>
              `${w < 0 ? "-" : ""}\\int_{${l}}^{${u}} (${vt})\\,dt`,
          )
          .join("+")
          .replace(
            /\+-/g,
            "-",
          )}=${parts.map(([, , w]) => Math.abs(w)).join("+")}=${total}$`,
      ].join("\n"),
      difficulty: "심화중",
      facts: { T, s, m, turn, askP: Number(askP) },
    };
  });
}

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP_CALCULUS: HighTypeEntry[] = [
  gapEntry(
    미적,
    "미분계수",
    "CA-006",
    "극한 조건으로 다른 꼴의 미분계수 극한 구하기",
    otherLimit,
  ),
  gapEntry(
    미적,
    "도함수와 미분법(2)",
    "CA-007",
    "두 극한 조건과 곱의 미분계수",
    productDerivative,
  ),
  gapEntry(
    미적,
    "연속함수의 성질",
    "CA-009",
    "두 그래프로 합·곱·합성함수의 연속 판정",
    twoGraphs,
  ),
  gapEntry(
    미적,
    "함수의 극대와 극소",
    "CA-012",
    "도함수의 그래프로 증감과 극값 판정하기",
    derivativeGraph,
  ),
  gapEntry(
    미적,
    "도함수와 미분법(1)",
    "CA-014",
    "극한 조건 둘로 다항함수의 도함수 정하기",
    derivativeFromLimits,
  ),
  gapEntry(
    미적,
    "함수의 연속",
    "CA-023",
    "미정상수가 있는 곱 꼴 등식과 연속함수의 값",
    continuousQuotient,
  ),
  gapEntry(
    미적,
    "정적분으로 정의된 함수",
    "CA-025",
    "적분 구간과 피적분식에 변수가 있는 등식",
    integralEquation,
  ),
  gapEntry(
    미적,
    "도함수와 미분법(2)",
    "CA-026",
    "일차식의 제곱으로 나눈 나머지 구하기",
    squareRemainder,
  ),
  gapEntry(
    미적,
    "도함수의 방정식에서의 활용",
    "CA-027",
    "삼차방정식 근의 부호 조건과 정수 개수",
    signedRoots,
  ),
  gapEntry(
    미적,
    "연속함수의 성질",
    "CA-034",
    "불연속인 두 함수의 곱이 연속일 조건",
    productContinuous,
  ),
  gapEntry(
    미적,
    "함수의 그래프",
    "CA-042",
    "입체에 내접하는 원기둥의 부피 최대",
    inscribedCylinder,
  ),
  gapEntry(
    미적,
    "속도와 가속도",
    "CA-043",
    "두 점이 반대 방향으로 움직이는 시각",
    oppositeDirections,
  ),
  gapEntry(
    미적,
    "정적분의 활용_속도와 거리",
    "CA-045",
    "두 점의 속도와 다시 만날 때까지 거리",
    meetAgain,
  ),
];
