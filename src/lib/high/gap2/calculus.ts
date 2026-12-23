/**
 * 고등 보강 2차 — 미적분Ⅰ 16유형(`CA-…`).
 *
 * 답을 먼저 정하고 발문을 짓는다. 시험(`gap2Calculus.test.ts`)은 발문 글자와 그림 좌표에서
 * 수를 다시 읽어 다른 길(수치 극한 · 격자 탐색 · 수치 적분)로 답을 낸다.
 */
import type { Rng } from "../../elementary/types";
import { type Maker, topic } from "../../middle/chooseShared";
import { fairBox } from "./common1";
import {
  DIR,
  distractorsByValue,
  fracTex,
  intBox,
  lim,
  ORIGIN,
  Plane,
  qAnswer,
  type Valued,
} from "../gap/algebraCalculusB";
import { type GapBody, gapEntry } from "../gap/shared";
import { eul, ga, ro } from "../josa";
import {
  gcd,
  type Q,
  q,
  qAdd,
  qMul,
  qNeg,
  qTex,
  quadRoots,
  qValue,
  type Surd,
  surd,
  surdTex,
} from "../numbers";
import {
  $,
  attempt,
  coefPrefix,
  distinctInts,
  numAnswer,
  nz,
  pickOne,
  plusConst,
  randInt,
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
  sub,
  term,
} from "../poly";
import type { HighTypeEntry } from "../types";

const 미적 = "미적분1";
const INF = "\\infty";
const F = "f(x)";
const G = "g(x)";

// ───────────────────────────── 셈과 글 ─────────────────────────────

const derive = (p: Poly): number[] =>
  p.length < 2 ? [0] : p.slice(1).map((c, i) => c * (i + 1));

/** `a\times A+b\times B` — 계수 1 은 안 쓰고 음수에는 괄호를 친다. */
function sumOfProducts(terms: readonly (readonly [number, number])[]): string {
  return terms
    .filter(([c]) => c !== 0)
    .map(([c, v], i) => {
      const sign = c < 0 ? "-" : i > 0 ? "+" : "";
      const k = Math.abs(c);
      const plain = i === 0 && k === 1 && c > 0;
      return `${sign}${k === 1 ? "" : `${k}\\times `}${plain ? v : paren(v)}`;
    })
    .join("");
}

/** 정적분의 값 */
const integral = (p: Poly, a: number, b: number): Q =>
  p.reduce(
    (s, c, i) => qAdd(s, q(c * (b ** (i + 1) - a ** (i + 1)), i + 1)),
    q(0),
  );

/** 부정적분(적분상수 없이) — `\dfrac{1}{3}t^{3}-2t^{2}` */
function primitiveTex(p: Poly, v: string): string {
  let out = "";
  for (let i = p.length - 1; i >= 0; i -= 1) {
    const c = q(p[i]!, i + 1);
    if (c.n === 0) continue;
    const abs = q(Math.abs(c.n), c.d);
    out += c.n < 0 ? "-" : out ? "+" : "";
    out += `${qTex(abs) === "1" ? "" : qTex(abs)}${v}${i ? `^{${i + 1}}` : ""}`;
  }
  return out;
}

/** `a-b` — 0 은 빼지 않고, 음수에는 괄호를 친다. */
const minusTex = (a: number, b: number): string =>
  b === 0 ? String(a) : `${a}-${paren(b)}`;
/** 적분 기호의 아래끝 · 위끝. */
const bounds = (a: number, b: number): string => `_{${a}}^{${b}}`;
const definite = (p: Poly, a: number, b: number, v: string): string =>
  `\\int${bounds(a, b)} (${polyTex(p, v)})\\,d${v}`;
const bracket = (p: Poly, a: number, b: number, v: string): string =>
  `\\left[${primitiveTex(p, v)}\\right]${bounds(a, b)}`;
const eqs = (v: string, xs: readonly number[]): string =>
  xs.map((x) => `$${v}=${x}$`).join(", ");
const big = (p: Poly, m: number): boolean => p.some((c) => Math.abs(c) > m);

// ───────────────────────────── CA-001 그래프에서 한쪽 극한 읽기 ─────────────────────────────

/**
 * 마디마다 끊기거나 이어지는 꺾은선 그래프. 눈금 숫자는 축마다 **한쪽에 한 줄로** 놓는다 — 자리가 없다고
 * 숫자 하나만 반대쪽이나 대각선으로 비키면 어느 눈금의 값인지 흐려진다. 한 줄로 못 놓으면 `null`.
 */
function stepGraph(
  X0: number,
  left: readonly number[],
  right: readonly number[],
  at: readonly number[],
  cuts: readonly number[],
): Record<string, unknown> | null {
  const N = left.length - 1;
  const small = (t: number) => [t < 0 ? 17 : 7, 10] as const;
  const draw = (
    xSide: readonly [number, number],
    xGap: number,
    ySide: readonly [number, number],
    yGap: number,
  ) => {
    const pl = new Plane();
    const P = pl.panel("", 0, 0, 40, 34);
    for (const k of cuts) {
      const x = X0 + k;
      for (const [tag, v] of [
        ["l", left[k]!],
        ["r", right[k]!],
      ] as const)
        if (v !== at[k]) P.hole(`o${k}${tag}`, [x, v]);
      P.dot(`d${k}`, [x, at[k]!]);
    }
    P.dot("d0", [X0, at[0]!]);
    P.dot(`d${N}`, [X0 + N, at[N]!]);
    P.axes([-2.7, 3.8], [-2.7, 3.8]);
    for (let k = 0; k < N; k += 1)
      P.segment(`w${k}`, [X0 + k, right[k]!], [X0 + k + 1, left[k + 1]!], {
        stroke_width: 1.9,
      });
    const tick = { stroke_width: 0.9 };
    const marks = [-2, -1, 1, 2, 3];
    for (const t of marks) {
      const k = t - X0;
      if (![left[k], right[k], at[k]].includes(0))
        P.segment(`tx${k}`, [t, -0.08], [t, 0.08], tick);
      if (![left[-X0], right[-X0], at[-X0]].includes(t))
        P.segment(`ty${k}`, [-0.08, t], [0.08, t], tick);
    }
    const ok = marks.every(
      (t) =>
        P.place(`lx${t - X0}`, [t, 0], $(t), small(t), [xSide], xGap, 14) &&
        P.place(`ly${t - X0}`, [0, t], $(t), small(t), [ySide], yGap, 14),
    );
    if (!ok || !P.place("O", [0, 0], "O", [10, 10], ORIGIN, 2, 14)) return null;
    const spec = pl.spec(3);
    // `place` 는 막히면 4 만큼 더 띄운다 — 그런 숫자가 있으면 줄이 어긋난다.
    const labels = spec.labels as Record<string, { dx?: number; dy?: number }>;
    const inLine = marks.every((t) => {
      const [x, y] = [labels[`lx${t - X0}`], labels[`ly${t - X0}`]];
      return (
        Math.abs(Math.abs(x?.dy ?? 0) - (small(t)[1] / 2 + xGap)) < 0.1 &&
        Math.abs(Math.abs(y?.dx ?? 0) - (small(t)[0] / 2 + yGap)) < 0.1
      );
    });
    return inLine ? spec : null;
  };
  for (const xSide of [DIR.S, DIR.N])
    for (const ySide of [DIR.W, DIR.E])
      for (const xGap of [6, 10])
        for (const yGap of [6, 10]) {
          const spec = draw(xSide, xGap, ySide, yGap);
          if (spec) return spec;
        }
  return null;
}

function sidedLimits(rng: Rng): GapBody {
  return attempt(() => {
    const X0 = -2;
    const N = 5; // 마디 x = -2 … 3
    const [p, r] = distinctInts(rng, -1, 2, 2).sort((a, b) => a - b) as [
      number,
      number,
    ];
    const y = () => randInt(rng, -2, 3);
    const left: number[] = [];
    const right: number[] = [];
    const at: number[] = [];
    for (let i = 0; i <= N; i += 1) {
      const x = X0 + i;
      const l = y();
      const cut = x === p || x === r;
      const rr = cut ? y() : l;
      if (cut && l === rr) return null;
      left.push(l);
      right.push(rr);
      at.push(cut ? pickOne(rng, [l, rr, l, rr, y()]) : l);
      if (i > 0) {
        const from = right[i - 1]!;
        // 축에 누운 선분은 안 보이고, 가파른 선분은 읽기 어렵다
        if (Math.abs(l - from) > 3 || (l === 0 && from === 0)) return null;
      }
    }
    const [i, j] = [p - X0, r - X0];
    const [sp, sr] = [pickOne(rng, ["-", "+"]), pickOne(rng, ["-", "+"])];
    const Lp = (sp === "-" ? left : right)[i]!;
    const Lr = (sr === "-" ? left : right)[j]!;
    const ans = Lp + Lr;
    if (Lp === 0 || Lr === 0) return null;
    // 함숫값이나 반대쪽 극한을 더한 값과 갈려야 한쪽 극한을 읽었는지 묻는다
    if (ans === at[i]! + at[j]!) return null;
    if (ans === left[i]! + left[j]! + right[i]! + right[j]! - ans) return null;

    const figureSpec = stepGraph(X0, left, right, at, [i, j]);
    if (!figureSpec) return null;

    const A = lim(`${p}${sp}`, F);
    const B = lim(`${r}${sr}`, F);
    const read = (x: number, s: string, v: number) =>
      `$x$의 값이 $${x}$보다 ${s === "-" ? "작으면서" : "크면서"} $${x}$에 한없이 가까워질 때, $f(x)$의 값은 $${v}$에 한없이 가까워지므로 $${lim(`${x}${s}`, F)}=${v}$`;
    return {
      content: `닫힌구간 $[-2, 3]$에서 정의된 함수 $y=f(x)$의 그래프가 그림과 같을 때, $${A}+${B}$의 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        read(p, sp, Lp),
        read(r, sr, Lr),
        `따라서 $${A}+${B}=${Lp}+${paren(Lr)}=${ans}$`,
      ].join("\n"),
      difficulty: "기본",
      facts: { p, r, Lp, Lr },
      figureSpec,
    };
  }, 5000);
}

// ───────────────────────────── CA-011 두 함수 차의 극한 ─────────────────────────────

function ratioFromDifference(rng: Rng): GapBody {
  return attempt(() => {
    const a = randInt(rng, 1, 5);
    const b = pickOne(rng, [-1, -1, -1, 1]) * randInt(rng, 1, 5);
    const c = nz(rng, -5, 6);
    if (Math.abs(a) === Math.abs(b) || q(a, b).d !== Math.abs(b)) return null;
    const [m, n] = [randInt(rng, 1, 6), nz(rng, -6, 6)];
    const [s, t] = [randInt(rng, 1, 6), randInt(rng, -4, 6)];
    if (m * t === n * s || m * b === n * a || s * b === t * a) return null;
    if (gcd(gcd(m, n), gcd(s, t)) > 1) return null;
    // g/f → -a/b
    const k = q(-a, b);
    const top = qAdd(q(m), qMul(q(n), k));
    const bot = qAdd(q(s), qMul(q(t), k));
    if (top.n === 0 || bot.n === 0) return null;
    const ans = q(top.n * bot.d, top.d * bot.n);
    if (ans.d > 9 || Math.abs(ans.n) > 20) return null;
    const two = (u: number, v: number) =>
      linTex([
        [u, F],
        [v, G],
      ]);
    const R = fracTex(G, F);
    const over = (u: number, v: number) =>
      `${u}${v === 0 ? "" : term(v, `\\times ${R}`).replace(/^([+-])\\times /, "$1")}`;
    const put = (u: number, v: number) =>
      v === 0
        ? String(u)
        : `${u}${v < 0 ? "-" : "+"}${Math.abs(v) === 1 ? "" : `${Math.abs(v)}\\times `}${k.n < 0 ? `\\left(${qTex(k)}\\right)` : qTex(k)}`;
    const ratio = (u: string, w: string) => (w === "1" ? u : fracTex(u, w));
    const target = fracTex(two(m, n), two(s, t));
    return {
      content: `두 함수 $f(x)$, $g(x)$에 대하여 $${lim(INF, F)}=${INF}$, $${lim(INF, `\\{${two(a, b)}\\}`)}=${c}$일 때, $${lim(INF, target)}$의 값을 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        `$h(x)=${two(a, b)}$라 하면 $${lim(INF, F)}=${INF}$, $${lim(INF, "h(x)")}=${c}$이므로 $${lim(INF, fracTex("h(x)", F))}=0$`,
        `$${fracTex("h(x)", F)}=${over(a, b)}$이므로 $${lim(INF, R)}=${qTex(k)}$`,
        `주어진 식의 분모와 분자를 각각 $f(x)$로 나누면 $${lim(INF, target)}=${lim(INF, t === 0 && s === 1 ? `\\left(${over(m, n)}\\right)` : fracTex(over(m, n), over(s, t)))}$`,
        `따라서 구하는 값은 $${ratio(put(m, n), put(s, t))}=${qTex(ans)}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, b, c, m, n, s, t },
    };
  }, 2000);
}

// ───────────────────────────── CA-016 일차식 사이에 갇힌 함수의 거듭제곱 ─────────────────────────────

function squeezedPower(rng: Rng): GapBody {
  return attempt(() => {
    const a = randInt(rng, 2, 5);
    const n = pickOne(rng, [2, 3]);
    const lo = randInt(rng, 1, 6);
    const hi = lo + randInt(rng, 1, 6);
    const d = randInt(rng, 1, 6);
    const e = randInt(rng, -5, 5);
    const h = nz(rng, -5, 7);
    const ans = q(a ** n, d);
    if (ans.n === ans.d || ans.n > 64) return null;
    // 분모가 양의 실수에서 0 이 되지 않게
    if (e < 0 || h < 0) return null;
    const closed = rng() < 0.4 ? "\\le " : "<";
    const den = n === 2 ? [h, e, d] : [h, e, 0, d];
    const pw = `^{${n}}`;
    const target = fracTex(`\\{f(x)\\}${pw}`, polyTex(den));
    const x = (k: number) => (k === 1 ? "x" : `x^{${k}}`);
    const low = `${d}${e ? `+${fracTex(String(e), x(n - 1))}` : ""}+${fracTex(String(h), x(n))}`;
    const R = fracTex(F, "x");
    return {
      content: `함수 $f(x)$가 모든 양의 실수 $x$에 대하여 $${polyTex([lo, a])}${closed}f(x)${closed}${polyTex([hi, a])}$${eul(String(hi))} 만족시킬 때, $${lim(INF, target)}$의 값을 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        `$x>0$이므로 각 변을 $x$로 나누면 $${a}+${fracTex(String(lo), "x")}${closed}${R}${closed}${a}+${fracTex(String(hi), "x")}$`,
        `$${lim(INF, `\\left(${a}+${fracTex(String(lo), "x")}\\right)`)}=${lim(INF, `\\left(${a}+${fracTex(String(hi), "x")}\\right)`)}=${a}$이므로 함수의 극한의 대소 관계에 의하여 $${lim(INF, R)}=${a}$`,
        `주어진 식의 분모와 분자를 각각 $${x(n)}$으로 나누면 $${lim(INF, target)}=${lim(INF, fracTex(`\\left\\{${R}\\right\\}${pw}`, low))}$`,
        `따라서 구하는 값은 $${d === 1 ? `${a}${pw}` : fracTex(`${a}${pw}`, String(d))}=${qTex(ans)}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { a, n, lo, hi, d, e, h },
    };
  }, 2000);
}

// ───────────────────────────── CA-019 · CA-020 극한 조건으로 다항함수 정하기 ─────────────────────────────

/** 삼차는 $f(x)=(x-p)(kx^{2}+ux+v)$, 이차는 $f(x)=(x-p)(kx+v)$ 로 짓는다. */
function polyFromTwoLimits(rng: Rng): GapBody {
  const cubic = rng() < 0.55;
  return attempt((): GapBody | null => {
    const p = pickOne(rng, [-3, -2, -1, 0, 1, 2, 3]);
    const s = nz(rng, -4, 4);
    // 둘째 극한의 분모 (x-p)(x-s) — 한 점에서만 0/0 이 되게 s ≠ p
    if (s === p || p - s === -1) return null;
    const M = nz(rng, -6, 6);
    const den2 = fromRoots([p, s]);
    const gp = M * (p - s);
    const t = pickOne(
      rng,
      [0, 0, 1, 2, 3, -1, -2].filter((x) => x !== p),
    );
    const low = [nz(rng, -5, 5), nz(rng, -5, 5)];
    if (cubic) {
      const k = pickOne(rng, [1, 1, 2]);
      const m = pickOne(rng, [1, 1, 2]);
      const L = nz(rng, -4, 4);
      const e = m * L;
      const u = e + k * p;
      const v = gp - k * p * p - u * p;
      const g = [v, u, k];
      const f = mul([-p, 1], g);
      const ans = evalAt(f, t);
      if (big(f, 30) || Math.abs(ans) > 90 || v === 0) return null;
      // 「a=4에서 a=4」
      if (p - s === 1 && gp === v) return null;
      const lead = `${coefPrefix(k)}x^{3}`;
      const G2 = linTex(
        [
          [k, "x^{2}"],
          [u, "x"],
          [1, "a"],
        ],
        0,
      );
      const c1 = lim(INF, fracTex(`f(x)-${lead}`, polyTex([0, low[0]!, m])));
      const c2 = lim(String(p), fracTex(F, polyTex(den2)));
      return {
        content: `다항함수 $f(x)$가 $${c1}=${L}$, $${c2}=${M}$${eul(String(M))} 만족시킬 때, $f(${t})$의 값을 구하시오.`,
        answer: numAnswer(ans),
        solution: [
          `$${c1}=${L}$에서 $f(x)-${lead}$은 $x^{2}$의 계수가 $${e}$인 이차함수이므로 $f(x)$는 $x^{3}$의 계수가 $${k}$, $x^{2}$의 계수가 $${e}$인 삼차함수이다.`,
          `$${c2}=${M}$에서 $x\\to ${p}$일 때 (분모)$\\to 0$이고 극한값이 존재하므로 $f(${p})=0$이다. 즉 $f(x)=${factorParen(p)}(${G2})$($a$는 상수)로 놓을 수 있다.`,
          `$${c2}=${lim(String(p), fracTex(G2, factorTex(s)))}=${fracTex(linTex([[1, "a"]], gp - v), String(p - s))}=${M}$에서 $a=${v}$`.replace(
            /\\dfrac\{([^{}]*)\}\{1\}/,
            "$1",
          ),
          `따라서 $f(x)=${factorParen(p)}(${polyTex(g)})$이므로 $f(${t})=${ans}$`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { cubic: 1, p, s, M, k, e, t },
      };
    }
    const m = pickOne(rng, [1, 1, 2, 3]);
    const L = nz(rng, -4, 4);
    const k = m * L;
    if (Math.abs(k) > 6) return null;
    const v = gp - k * p;
    const f = mul([-p, 1], [v, k]);
    const ans = evalAt(f, t);
    if (big(f, 40) || Math.abs(ans) > 90 || v === 0) return null;
    if (p === 0 && p - s === 1) return null;
    const G1 = linTex([
      [k, "x"],
      [1, "a"],
    ]);
    const c1 = lim(INF, fracTex(F, polyTex([low[1]!, low[0]!, m])));
    const c2 = lim(String(p), fracTex(F, polyTex(den2)));
    return {
      content: `다항함수 $f(x)$가 $${c1}=${L}$, $${c2}=${M}$${eul(String(M))} 만족시킬 때, $f(${t})$의 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        `$${c1}=${L}$에서 $f(x)$는 $x^{2}$의 계수가 $${k}$인 이차함수이다.`,
        `$${c2}=${M}$에서 $x\\to ${p}$일 때 (분모)$\\to 0$이고 극한값이 존재하므로 $f(${p})=0$이다. 즉 $f(x)=${factorParen(p)}(${G1})$($a$는 상수)로 놓을 수 있다.`,
        `$${c2}=${lim(String(p), fracTex(G1, factorTex(s)))}=${fracTex(linTex([[1, "a"]], k * p), String(p - s))}=${M}$에서 $a=${v}$`.replace(
          /\\dfrac\{([^{}]*)\}\{1\}/,
          "$1",
        ),
        `따라서 $f(x)=${factorParen(p)}(${polyTex([v, k])})$이므로 $f(${t})=${ans}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { cubic: 0, p, s, M, k, t },
    };
  }, 3000);
}

function polyFromConditions(rng: Rng): GapBody {
  const square = rng() < 0.4;
  return attempt((): GapBody | null => {
    const p = pickOne(rng, [-3, -2, -1, 1, 2, 3]);
    const M = nz(rng, -9, 9);
    const t = pickOne(
      rng,
      [0, 1, 2, 3, -1, -2].filter((x) => x !== p),
    );
    const X = factorTex(p);
    const stem = `다항함수 $f(x)$가 다음 조건을 만족시킬 때, $f(${t})$의 값을 구하시오.`;
    if (square) {
      // f(x) = (x-p)²(kx+a)
      const m = pickOne(rng, [1, 1, 2]);
      const L = nz(rng, -3, 3);
      const k = m * L;
      if (Math.abs(k) > 4) return null;
      const v = M - k * p;
      const ans = (t - p) ** 2 * (k * t + v);
      if (Math.abs(ans) > 150 || v === 0) return null;
      const G1 = linTex([
        [k, "x"],
        [1, "a"],
      ]);
      const sq = `(${X})^{2}`;
      const c1 = lim(
        INF,
        fracTex(F, polyTex([nz(rng, -5, 5), nz(rng, -5, 5), 0, m])),
      );
      const c2 = lim(String(p), fracTex(F, sq));
      return {
        content: [stem, `(가) $${c1}=${L}$`, `(나) $${c2}=${M}$`].join("\n"),
        answer: numAnswer(ans),
        solution: [
          `(가)에서 $f(x)$는 최고차항의 계수가 $${k}$인 삼차함수이다.`,
          `(나)에서 $x\\to ${p}$일 때 (분모)$\\to 0$이고 극한값이 존재하므로 $f(${p})=0$이다. $f(x)=(${X})g(x)$($g(x)$는 다항식)라 하면 $${lim(String(p), fracTex(G, X))}=${M}$이므로 같은 방법으로 $g(${p})=0$이다.`,
          `즉 $f(x)$는 $${sq}$${eul(sq)} 인수로 가지므로 $f(x)=${sq}(${G1})$($a$는 상수)로 놓을 수 있다.`,
          `$${c2}=${lim(String(p), `(${G1})`)}=${linTex([[1, "a"]], k * p)}=${M}$에서 $a=${v}$`,
          `따라서 $f(x)=${sq}(${polyTex([v, k])})$이므로 $f(${t})=${ans}$`,
        ].join("\n"),
        difficulty: "심화중",
        facts: { square: 1, p, M, k, t },
      };
    }
    const m = pickOne(rng, [1, 1, 2]);
    const L = randInt(rng, -3, 3);
    const e = m * L;
    const k = pickOne(rng, [1, 1, 2, -1]);
    const u = e + k * p;
    const v = M - k * p * p - u * p;
    const g = [v, u, k];
    const f = mul([-p, 1], g);
    const ans = evalAt(f, t);
    if (big(f, 30) || Math.abs(ans) > 90 || v === 0 || v === M) return null;
    const lead = `${coefPrefix(k)}x^{3}`;
    const minus = k < 0 ? "+x^{3}" : `-${lead}`;
    const G2 = linTex([
      [k, "x^{2}"],
      [u, "x"],
      [1, "a"],
    ]);
    const c1 = lim(
      INF,
      fracTex(`f(x)${minus}`, polyTex([nz(rng, -5, 5), 0, m])),
    );
    const c2 = lim(String(p), fracTex(F, X));
    return {
      content: [stem, `(가) $${c1}=${L}$`, `(나) $${c2}=${M}$`].join("\n"),
      answer: numAnswer(ans),
      solution: [
        e === 0
          ? `(가)에서 극한값이 $0$이므로 $f(x)${minus}$은 일차 이하의 다항식이다. 즉 $f(x)$는 $x^{3}$의 계수가 $${k}$, $x^{2}$의 계수가 $0$인 삼차함수이다.`
          : `(가)에서 $f(x)${minus}$은 $x^{2}$의 계수가 $${e}$인 이차함수이므로 $f(x)$는 $x^{3}$의 계수가 $${k}$, $x^{2}$의 계수가 $${e}$인 삼차함수이다.`,
        `(나)에서 $x\\to ${p}$일 때 (분모)$\\to 0$이고 극한값이 존재하므로 $f(${p})=0$이다. 즉 $f(x)=(${X})(${G2})$($a$는 상수)로 놓을 수 있다.`,
        `$${c2}=${lim(String(p), `(${G2})`)}=${linTex([[1, "a"]], M - v)}=${M}$에서 $a=${v}$`,
        `따라서 $f(x)=(${X})(${polyTex(g)})$이므로 $f(${t})=${ans}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { square: 0, p, M, k, e, t },
    };
  }, 3000);
}

// ───────────────────────────── CA-021 무리식 차의 극한 ─────────────────────────────

function radicalDifference(rng: Rng): GapBody {
  const plain = rng() < 0.5;
  return attempt(() => {
    const a = pickOne(rng, [1, 1, 1, 2, 3]);
    const b = nz(rng, -12, 12);
    const c = randInt(rng, -6, 9);
    const d = plain ? 0 : nz(rng, -4, 4);
    const top1 = b - 2 * a * d;
    const top0 = c - d * d;
    if (top1 === 0) return null;
    const ans = q(top1, 2 * a);
    const quad = polyTex([c, b, a * a]);
    // 근호 안이 완전제곱식이면 유리화할 것이 없다
    if (b * b === 4 * a * a * c) return null;
    const root = `\\sqrt{${quad}}`;
    const line = polyTex([d, a]);
    const minus = d === 0 ? `-${line}` : `-(${line})`;
    const plus = d === 0 ? `+${line}` : `+(${line})`;
    // 안에 소괄호가 있으면 바깥은 중괄호로 쓴다.
    const L = lim(INF, d === 0 ? `(${root}${minus})` : `\\{${root}${minus}\\}`);
    const inv = (n: number, k: number) =>
      n === 0
        ? ""
        : `${n < 0 ? "-" : "+"}${fracTex(String(Math.abs(n)), k === 1 ? "x" : "x^{2}")}`;
    const rest = `${a}${inv(d, 1)}`;
    return {
      content: `$${L}$의 값을 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        `분모를 $1$로 보고 분자를 유리화하면 $${L}=${lim(INF, fracTex(`(${quad})-${d === 0 ? (a === 1 ? "x^{2}" : `${a * a}x^{2}`) : `(${line})^{2}`}`, `${root}${plus}`))}=${lim(INF, fracTex(polyTex([top0, top1]), `${root}${plus}`))}$`,
        `$x>0$일 때 $\\sqrt{x^{2}}=x$이므로 분모와 분자를 각각 $x$로 나누면 위의 식은 $${lim(INF, fracTex(`${top1}${inv(top0, 1)}`, `\\sqrt{${a * a}${inv(b, 1)}${inv(c, 2)}}+${d === 0 ? a : `\\left(${rest}\\right)`}`))}$`,
        `따라서 구하는 값은 $${fracTex(String(top1), `${a}+${a}`)}=${qTex(ans)}$`,
      ].join("\n"),
      difficulty: d === 0 ? "기본" : "응용",
      facts: { a, b, c, d },
    };
  }, 2000);
}

// ───────────────────────────── CA-024 두 함수 사이에 낀 함수 ─────────────────────────────

function squeezedAtPoint(rng: Rng): GapBody {
  return attempt(() => {
    const p = nz(rng, -4, 4);
    const v = nz(rng, -12, 12);
    const m = randInt(rng, -6, 6);
    const [al, be] = pickOne(rng, [
      [1, 1],
      [1, 1],
      [1, 2],
      [2, 1],
      [0, 1],
      [1, 0],
      [0, 2],
    ] as const);
    const line = [v - m * p, m];
    const sq = fromRoots([p, p]);
    const lo = sub(line, scale(sq, al));
    const hi = add(line, scale(sq, be));
    if (big(lo, 40) || big(hi, 40) || m === 0) return null;
    // 끼는 두 식이 상수항만 다르거나 x=0 대입으로 답이 보이는 판은 버린다
    if (lo[0] === v || hi[0] === v) return null;
    const P = String(p);
    const show = (g: Poly) => {
      const parts = g
        .map((c, i) => [c, i] as const)
        .filter(([c]) => c !== 0)
        .reverse()
        .map(([c, i], n) => {
          const body =
            i === 0
              ? String(Math.abs(c))
              : `${Math.abs(c) === 1 ? "" : `${Math.abs(c)}\\times `}${paren(p)}${i === 2 ? "^{2}" : ""}`;
          return `${c < 0 ? "-" : n > 0 ? "+" : ""}${body}`;
        });
      return parts.join("");
    };
    const calc = (g: Poly) => `$${lim(P, `(${polyTex(g)})`)}=${show(g)}=${v}$`;
    return {
      content: `함수 $f(x)$가 모든 실수 $x$에 대하여 $${polyTex(lo)}\\le f(x)\\le ${polyTex(hi)}$${eul(polyTex(hi))} 만족시킬 때, $${lim(P, F)}$의 값을 구하시오.`,
      answer: numAnswer(v),
      solution: [
        calc(lo),
        calc(hi),
        `두 극한값이 같으므로 함수의 극한의 대소 관계에 의하여 $${lim(P, F)}=${v}$`,
      ].join("\n"),
      difficulty: "기본",
      facts: { p, v, m, al, be },
    };
  }, 2000);
}

// ───────────────────────────── CA-040 극한의 성질로 값 계산 ─────────────────────────────

function limitAlgebra(rng: Rng): GapBody {
  const kind = randInt(rng, 0, 4);
  const hidden = rng() < 0.45;
  return attempt(() => {
    const p = pickOne(rng, [-2, -1, 1, 2, 3]);
    const [A, B] = [nz(rng, -5, 6), nz(rng, -5, 6)];
    if (A === B || Math.abs(A) === 1 || Math.abs(B) === 1) return null;
    const [a, b] = [randInt(rng, 1, 4), nz(rng, -4, 4)];
    const k = nz(rng, -4, 5);
    const two = linTex([
      [a, F],
      [b, G],
    ]);
    const twoCalc = sumOfProducts([
      [a, A],
      [b, B],
    ]);
    const twoVal = a * A + b * B;
    const make = (): readonly [string, string, number, number] => {
      switch (kind) {
        case 0:
          return [
            fracTex(two, "\\{f(x)\\}^{2}"),
            fracTex(twoCalc, `${paren(A)}^{2}`),
            twoVal,
            A * A,
          ];
        case 1:
          return [
            `\\{f(x)g(x)${term(k, F)}\\}`,
            `${A}\\times ${paren(B)}${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : `${Math.abs(k)}\\times `}${paren(A)}`,
            A * B + k * A,
            1,
          ];
        case 2:
          return [
            fracTex(two, `f(x)g(x)${plusConst(k)}`),
            fracTex(twoCalc, `${A}\\times ${paren(B)}${plusConst(k)}`),
            twoVal,
            A * B + k,
          ];
        case 3:
          return [
            `[\\{f(x)\\}^{2}${term(k, G)}]`,
            `${paren(A)}^{2}${k < 0 ? "-" : "+"}${Math.abs(k) === 1 ? "" : `${Math.abs(k)}\\times `}${paren(B)}`,
            A * A + k * B,
            1,
          ];
        default:
          return [
            fracTex(`xf(x)${plusConst(k)}`, "g(x)+x"),
            fracTex(
              `${p}\\times ${paren(A)}${plusConst(k)}`,
              `${B}+${paren(p)}`,
            ),
            p * A + k,
            B + p,
          ];
      }
    };
    const [tex, calc, top, bot] = make();
    if (top === 0 || bot === 0) return null;
    const ans = q(top, bot);
    if (ans.d > 9 || Math.abs(ans.n) > 40) return null;
    const P = String(p);
    // 둘째 조건을 f, g 의 일차식으로 주면 g 의 극한값부터 구해야 한다
    const [c, d] = [randInt(rng, 1, 3), pickOne(rng, [-3, -2, -1, 1, 2])];
    const C = c * A + d * B;
    if (hidden && (C === 0 || (c === a && d === b))) return null;
    const mixed = linTex([
      [c, F],
      [d, G],
    ]);
    const second = hidden
      ? `${lim(P, `\\{${mixed}\\}`)}=${C}`
      : `${lim(P, G)}=${B}`;
    const why = `함수의 극한에 대한 성질에 의하여 $${lim(P, tex)}=${calc}$`;
    const solve = d < 0 ? `${linTex([[c, F]])}-h(x)` : `h(x)${term(-c, F)}`;
    return {
      content: `두 함수 $f(x)$, $g(x)$에 대하여 $${lim(P, F)}=${A}$, $${second}$일 때, $${lim(P, tex)}$의 값을 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        ...(hidden
          ? [
              `$h(x)=${mixed}$라 하면 $${lim(P, "h(x)")}=${C}$이고 $g(x)=${Math.abs(d) === 1 ? solve : fracTex(solve, String(Math.abs(d)))}$`,
              `$${lim(P, F)}=${A}$이므로 $${lim(P, G)}=${qTex(q(C - c * A, d))}$`,
              why,
            ]
          : [`$${lim(P, F)}=${A}$, $${lim(P, G)}=${B}$이므로 ${why}`]),
        `따라서 구하는 값은 $${qTex(ans)}$이다.`,
      ].join("\n"),
      difficulty: hidden ? "응용" : "기본",
      facts: { p, A, B, a, b, k, kind, hidden: Number(hidden) },
    };
  }, 3000);
}

// ───────────────────────────── CA-022 극대 · 극소 조건으로 극댓값 ─────────────────────────────

function maxFromExtrema(rng: Rng): GapBody {
  return attempt(() => {
    const k = pickOne(rng, [1, 1, 1, 2, -1]);
    const [x1, x2] = distinctInts(rng, -4, 5, 2).sort((u, v) => u - v) as [
      number,
      number,
    ];
    if ((3 * k * (x1 + x2)) % 2 !== 0) return null;
    if (x1 + x2 === 0 && rng() < 0.7) return null;
    const a = (-3 * k * (x1 + x2)) / 2;
    const b = 3 * k * x1 * x2;
    const [top, bot] = k > 0 ? [x1, x2] : [x2, x1];
    const m = nz(rng, -30, 12);
    const c = m - evalAt([0, b, a, k], bot);
    const f = [c, b, a, k];
    const ans = evalAt(f, top);
    if (big(f, 40) || Math.abs(ans) > 99 || c === 0) return null;
    // x=0 이 극점이면 b=0, 「c=8에서 c=8」처럼 구할 것이 저절로 나온다
    if (b === 0 || c === m) return null;
    const lead = `${coefPrefix(k)}x^{3}`;
    const D = linTex(
      [
        [3 * k, "x^{2}"],
        [2, "ax"],
        [1, "b"],
      ],
      0,
    );
    const known = polyTex([0, b, a, k]);
    return {
      content: `함수 $f(x)=${lead}+ax^{2}+bx+c$가 $x=${top}$에서 극댓값을 갖고, $x=${bot}$에서 극솟값 $${m}$${eul(String(m))} 가질 때, $f(x)$의 극댓값을 구하시오. (단, $a$, $b$, $c$는 상수이다.)`,
      answer: numAnswer(ans),
      solution: [
        `$f'(x)=${D}$이고 $f(x)$가 $x=${top}$, $x=${bot}$에서 극값을 가지므로 $f'(${top})=0$, $f'(${bot})=0$이다.`,
        `즉 이차방정식 $${D}=0$의 두 근이 $${x1}$, $${x2}$이므로 $f'(x)=${3 * k}${factorParen(x1)}${factorParen(x2)}=${polyTex(derive(f))}$에서 $a=${a}$, $b=${b}$`,
        `극솟값이 $${m}$이므로 $f(${bot})=${linTex([[1, "c"]], m - c)}=${m}$에서 $c=${c}$`,
        `따라서 $f(x)=${known}${plusConst(c)}$이므로 구하는 극댓값은 $f(${top})=${ans}$`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { k, x1, x2, m, a, b, c },
    };
  }, 3000);
}

// ───────────────────────────── CA-031 · CA-032 닫힌구간의 최대 · 최소 ─────────────────────────────

type Closed = {
  f: number[];
  lo: number;
  hi: number;
  /** 구간 안에서 도함수가 0 이 되는 자리 */
  inside: number[];
  max: number;
  min: number;
  dTex: string;
};

/** 최댓값 · 최솟값 가운데 하나는 극값에서, 하나는 구간의 끝에서 나온다. */
function closedInterval(rng: Rng, quarticRate: number): Closed | null {
  let f: number[];
  let crit: number[];
  let lead: number;
  const c = nz(rng, -9, 9);
  if (rng() < quarticRate) {
    if (rng() < 0.65) {
      const r = randInt(rng, 1, 3);
      const k = pickOne(rng, [1, 1, 1, -1]);
      f = [c, 0, -2 * r * r * k, 0, k];
      crit = [0, -r, r];
      lead = 4 * k;
    } else {
      const [u, v] = pickOne(rng, [
        [-1, 2],
        [1, -2],
        [1, 2],
        [-1, -2],
        [1, 3],
        [-1, -3],
      ] as const);
      f = [c, 0, 6 * u * v, -4 * (u + v), 3];
      crit = [0, u, v];
      lead = 12;
    }
  } else {
    const [u, v] = distinctInts(rng, -3, 4, 2).sort((x, y) => x - y) as [
      number,
      number,
    ];
    const k = pickOne(rng, [1, 1, 2, -1]);
    if ((3 * k * (u + v)) % 2 !== 0) return null;
    f = [c, 3 * k * u * v, (-3 * k * (u + v)) / 2, k];
    crit = u === 0 ? [0, v] : v === 0 ? [0, u] : [u, v];
    lead = 3 * k;
  }
  const lo = randInt(rng, -4, 1);
  const hi = lo + randInt(rng, 2, 5);
  if (crit.includes(lo) || crit.includes(hi)) return null;
  const inside = crit.filter((x) => x > lo && x < hi).sort((x, y) => x - y);
  if (inside.length === 0) return null;
  const ends = [evalAt(f, lo), evalAt(f, hi)];
  const turns = inside.map((x) => evalAt(f, x));
  const all = [...ends, ...turns];
  const [max, min] = [Math.max(...all), Math.min(...all)];
  if (max === 0 || min === 0) return null;
  if (Math.abs(max) > 150 || Math.abs(min) > 150 || big(f, 48)) return null;
  const only = (x: number) => turns.includes(x) && !ends.includes(x);
  if (only(max) === only(min)) return null;
  return {
    f,
    lo,
    hi,
    inside,
    max,
    min,
    dTex: `${coefPrefix(lead)}${crit.map((x) => factorParen(x)).join("")}`,
  };
}

function closedSolution(z: Closed): string[] {
  const xs = [z.lo, ...z.inside, z.hi];
  return [
    `$f'(x)=${polyTex(derive(z.f))}=${z.dTex}$이므로 열린구간 $(${z.lo}, ${z.hi})$에서 $f'(x)=0$인 $x$의 값은 ${eqs("x", z.inside)}이다.`,
    `구간의 양 끝 값과 극값을 구하면 $${xs.map((x) => `f(${x})=${evalAt(z.f, x)}`).join("$, $")}$`,
  ];
}

function extremeSum(rng: Rng): GapBody {
  return attempt(() => {
    const z = closedInterval(rng, 1); // 사차함수만 — 삼차함수는 CA-032 가 맡는다
    if (!z) return null;
    const ans = z.max + z.min;
    return {
      content: `닫힌구간 $[${z.lo}, ${z.hi}]$에서 함수 $f(x)=${polyTex(z.f)}$의 최댓값과 최솟값의 합을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        ...closedSolution(z),
        `따라서 최댓값은 $${z.max}$, 최솟값은 $${z.min}$이므로 구하는 합은 $${z.max}+${paren(z.min)}=${ans}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { lo: z.lo, hi: z.hi, max: z.max, min: z.min },
    };
  }, 3000);
}

function extremeMm(rng: Rng): GapBody {
  return attempt(() => {
    const z = closedInterval(rng, 0);
    if (!z) return null;
    const minus = rng() < 0.55;
    const ans = minus ? z.max - z.min : z.max + z.min;
    const ask = minus ? "M-m" : "M+m";
    return {
      content: `닫힌구간 $[${z.lo}, ${z.hi}]$에서 함수 $f(x)=${polyTex(z.f)}$의 최댓값을 $M$, 최솟값을 $m$이라 할 때, $${ask}$의 값을 구하시오.`,
      answer: numAnswer(ans),
      solution: [
        ...closedSolution(z),
        `이 값 중 가장 큰 값이 최댓값, 가장 작은 값이 최솟값이므로 $M=${z.max}$, $m=${z.min}$`,
        `따라서 $${ask}=${z.max}${minus ? "-" : "+"}${paren(z.min)}=${ans}$`,
      ].join("\n"),
      difficulty: "응용",
      facts: { lo: z.lo, hi: z.hi, max: z.max, min: z.min, minus: +minus },
    };
  }, 3000);
}

// ───────────────────────────── CA-041 늘 증가 · 감소할 조건 ─────────────────────────────

function alwaysMonotone(rng: Rng): GapBody {
  const kind = pickOne(rng, ["const", "lead", "square"] as const);
  return attempt((): GapBody | null => {
    const c = nz(rng, -7, 9);
    const cond = (up: boolean) =>
      `$x_{1}<x_{2}$인 임의의 실수 $x_{1}$, $x_{2}$에 대하여 항상 $f(x_{1})${up ? "<" : ">"}f(x_{2})$`;
    const read = (up: boolean) =>
      `주어진 조건에서 $f(x)$는 실수 전체의 집합에서 ${up ? "증가" : "감소"}하므로 모든 실수 $x$에 대하여 $f'(x)${up ? "\\ge" : "\\le"} 0$이어야 한다.`;
    if (kind === "const") {
      // f = kx³ + px² + ax + c — 정수 a 의 최솟값(최댓값)
      const k = pickOne(rng, [1, 2, 3, -1, -2, -3]);
      const p = nz(rng, -7, 7);
      const up = k > 0;
      const edge = q(p * p, 3 * k);
      const ans = up ? Math.ceil(qValue(edge)) : Math.floor(qValue(edge));
      if (Math.abs(p) < 2 || (edge.d === 1 && rng() < 0.7)) return null;
      return {
        content: `함수 $f(x)=${coefPrefix(k)}x^{3}${term(p, "x^{2}")}+ax${plusConst(c)}$${ga(String(c))} ${cond(up)}를 만족시킬 때, 정수 $a$의 ${up ? "최솟값" : "최댓값"}을 구하시오.`,
        answer: numAnswer(ans),
        solution: [
          read(up),
          `$f'(x)=${linTex([
            [3 * k, "x^{2}"],
            [2 * p, "x"],
            [1, "a"],
          ])}$이므로 이차방정식 $f'(x)=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=${p * p}${term(-3 * k, "a")}\\le 0$`,
          `이 부등식을 풀면 $a${up ? "\\ge" : "\\le"} ${qTex(edge)}$`,
          `따라서 정수 $a$의 ${up ? "최솟값" : "최댓값"}은 $${ans}$이다.`,
        ].join("\n"),
        difficulty: "응용",
        facts: { kind: 0, k, p, c },
      };
    }
    if (kind === "lead") {
      // f = ax³ + px² + (a+r)x + c, 3(a-α)(a-β) ≥ 0
      const [lo, hi, p0] = pickOne(rng, [
        [-3, 1, 3],
        [-1, 3, 3],
        [-12, 1, 6],
        [-6, 2, 6],
        [-4, 3, 6],
        [-3, 4, 6],
        [-2, 6, 6],
        [-1, 12, 6],
      ] as const);
      const p = p0 * pickOne(rng, [1, -1]);
      const r = -(lo + hi);
      const up = rng() < 0.6;
      const right = up ? `a\\ge ${hi}` : `a\\le ${lo}`;
      const cands = [
        up ? `a\\le ${lo}` : `a\\ge ${hi}`,
        `${lo}\\le a\\le ${hi}`,
        up ? `0<a\\le ${hi}` : `${lo}\\le a<0`,
        up ? `a\\ge ${-lo}` : `a\\le ${-hi}`,
        up ? `a>${hi}` : `a<${lo}`,
      ].filter((s) => s !== right);
      const pool = [...new Set(cands)];
      if (pool.length < 4) return null;
      const drop = pool.length > 4 ? randInt(rng, 0, pool.length - 1) : -1;
      return {
        content: `삼차함수 $f(x)=ax^{3}${term(p, "x^{2}")}+(${linTex([[1, "a"]], r)})x${plusConst(c)}$${ga(String(c))} ${cond(up)}를 만족시킬 때, 실수 $a$의 값의 범위를 구하시오.`,
        answer: $(right),
        distractors: pool.filter((_, i) => i !== drop).map((s) => $(s)),
        solution: [
          read(up),
          `$f'(x)=3ax^{2}${term(2 * p, "x")}+${linTex([[1, "a"]], r)}$이므로 $a${up ? ">" : "<"}0$ $\\cdots$ ㉠`,
          `이차방정식 $f'(x)=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=${p * p}-3a(${linTex([[1, "a"]], r)})\\le 0$`,
          `$${polyTex([-(p * p) / 3, r, 1], "a")}\\ge 0$, $${factorParen(lo, "a")}${factorParen(hi, "a")}\\ge 0$에서 $a\\le ${lo}$ 또는 $a\\ge ${hi}$ $\\cdots$ ㉡`,
          `㉠, ㉡에서 구하는 $a$의 값의 범위는 $${right}$이다.`,
        ].join("\n"),
        difficulty: "심화하",
        facts: { kind: 1, lo, hi, p, r, up: Number(up) },
      };
    }
    // f = ±x³ + ax² + max + c — 정수 a 의 개수
    const k = pickOne(rng, [1, 1, -1, 2, -2]);
    const m = nz(rng, -5, 5);
    const up = k > 0;
    const end = 3 * k * m;
    if (Math.abs(end) < 3 || Math.abs(end) > 20) return null;
    const [lo, hi] = end > 0 ? [0, end] : [end, 0];
    return {
      content: `함수 $f(x)=${coefPrefix(k)}x^{3}+ax^{2}${term(m, "ax")}${plusConst(c)}$${ga(String(c))} ${cond(up)}를 만족시키도록 하는 정수 $a$의 개수를 구하시오.`,
      answer: numAnswer(hi - lo + 1),
      solution: [
        read(up),
        `$f'(x)=${linTex([
          [3 * k, "x^{2}"],
          [2, "ax"],
          [m, "a"],
        ])}$이므로 이차방정식 $f'(x)=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=a^{2}${term(-end, "a")}\\le 0$`,
        `$a(${factorTex(end, "a")})\\le 0$에서 $${lo}\\le a\\le ${hi}$`,
        `따라서 정수 $a$의 개수는 $${hi - lo + 1}$이다.`,
      ].join("\n"),
      difficulty: "심화하",
      facts: { kind: 2, k, m, c },
    };
  }, 2000);
}

// ───────────────────────────── CA-015 움직인 거리와 위치 ─────────────────────────────

function travelled(rng: Rng): GapBody {
  const linear = rng() < 0.45;
  const askPlace = rng() < 0.3;
  return attempt((): GapBody | null => {
    const k = linear
      ? pickOne(rng, [1, 2, 3, 4, -1, -2, -3, -4])
      : pickOne(rng, [1, 1, -1, 3, -3, 2]);
    const turns = linear
      ? [randInt(rng, 1, 6)]
      : distinctInts(rng, 1, 6, 2).sort((a, b) => a - b);
    const v = scale(fromRoots(turns), k);
    if (big(v, 60)) return null;
    const vt = polyTex(v, "t");
    const P = "$\\mathrm{P}$";
    if (askPlace) {
      // 운동 방향을 (두 번째로) 바꾸는 순간의 위치
      const start = rng() < 0.4 ? nz(rng, -6, 9) : 0;
      const T = turns[turns.length - 1]!;
      const move = integral(v, 0, T);
      const ans = qAdd(q(start), move);
      if (ans.d > 6 || Math.abs(ans.n) > 120) return null;
      const which = linear
        ? "운동 방향을 바꾸는"
        : "두 번째로 운동 방향을 바꾸는";
      return {
        content: `${start === 0 ? `시각 $t=0$일 때 원점을 출발하여 수직선 위를 움직이는 점 ${P}의 시각 $t$ ($t\\ge 0$)에서의 속도가 $v(t)=${vt}$이다.` : `수직선 위를 움직이는 점 ${P}의 시각 $t$ ($t\\ge 0$)에서의 속도가 $v(t)=${vt}$이고, 시각 $t=0$에서의 점 ${P}의 위치가 $${start}$이다.`} 점 ${P}가 ${which} 시각에서의 점 ${P}의 위치를 구하시오.`,
        answer: qAnswer(ans),
        solution: [
          `$v(t)=${coefPrefix(k)}${turns.map((x) => `(${factorTex(x, "t")})`).join("")}$이므로 ${eqs("t", turns)}의 좌우에서 $v(t)$의 부호가 바뀐다.`.replace(
            /=\((t-\d+)\)\$/,
            "=$1$",
          ),
          `즉 점 ${P}가 ${which} 시각은 $t=${T}$이다.`,
          `따라서 구하는 위치는 $${start === 0 ? "" : `${start}+`}${definite(v, 0, T, "t")}=${start === 0 ? "" : `${start}+`}${bracket(v, 0, T, "t")}=${qTex(ans)}$`,
        ].join("\n"),
        difficulty: "응용",
        facts: { place: 1, k, T, start },
      };
    }
    const from = pickOne(rng, [0, 0, 1, 2]);
    const to = from + randInt(rng, 2, 6);
    const cuts = turns.filter((x) => x > from && x < to);
    if (cuts.length === 0) return null;
    if (turns.some((x) => x === from || x === to)) return null;
    const marks = [from, ...cuts, to];
    const parts = marks
      .slice(1)
      .map((b, i) => ({ a: marks[i]!, b, w: integral(v, marks[i]!, b) }));
    const abs = (w: Q) => (w.n < 0 ? qNeg(w) : w);
    const ans = parts.reduce((s, { w }) => qAdd(s, abs(w)), q(0));
    if (ans.d > 6 || ans.n > 200) return null;
    const signs = parts.map(
      ({ a, b, w }) =>
        `$${a}\\le t\\le ${b}$에서 $v(t)${w.n > 0 ? "\\ge" : "\\le"} 0$`,
    );
    const pieces = parts
      .map(({ a, b, w }) => definite(w.n > 0 ? v : scale(v, -1), a, b, "t"))
      .join("+");
    return {
      content: `수직선 위를 움직이는 점 ${P}의 시각 $t$ ($t\\ge 0$)에서의 속도가 $v(t)=${vt}$일 때, 시각 $t=${from}$에서 $t=${to}$까지 점 ${P}가 움직인 거리를 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        `$v(t)=0$에서 ${turns.length === 1 ? eqs("t", turns) : turns.map((x) => `$t=${x}$`).join(" 또는 ")}이므로 속도의 부호가 바뀌는 시각에서 구간을 나눈다.`,
        `${signs.join(", ")}이므로 움직인 거리는 $\\int_{${from}}^{${to}} |v(t)|\\,dt=${pieces}$`,
        `따라서 구하는 거리는 $${parts.map(({ w }) => qTex(abs(w))).join("+")}=${qTex(ans)}$`,
      ].join("\n"),
      difficulty: cuts.length > 1 ? "심화하" : "응용",
      facts: { place: 0, k, from, to },
    };
  }, 3000);
}

// ───────────────────────────── CA-030 두 곡선으로 둘러싸인 넓이 ─────────────────────────────

function areaBetween(rng: Rng): GapBody {
  const cubic = rng() < 0.45;
  return attempt(() => {
    const roots = distinctInts(rng, -3, 4, cubic ? 3 : 2).sort((a, b) => a - b);
    if (cubic && !roots.includes(0) && rng() < 0.6) return null;
    const lower = [randInt(rng, -6, 6), randInt(rng, -6, 6)];
    const g = cubic
      ? [...lower, nz(rng, -3, 3)]
      : [...lower, pickOne(rng, [-1, -1, -2, 1])];
    const k = cubic ? pickOne(rng, [1, 1, -1]) : pickOne(rng, [1, 2, 2, 3]);
    const f = add(g, scale(fromRoots(roots), k));
    const degree = cubic ? 4 : 3;
    if (f.length !== degree || big(f, 12)) return null;
    const diff = sub(f, g);
    const parts = roots.slice(1).map((b, i) => {
      const a = roots[i]!;
      const w = integral(diff, a, b);
      return w.n > 0
        ? { a, b, w, h: diff }
        : { a, b, w: qNeg(w), h: scale(diff, -1) };
    });
    const ans = parts.reduce((s, { w }) => qAdd(s, w), q(0));
    if (ans.d > 12 || ans.n > 400) return null;
    const swap = rng() < 0.5;
    const [y1, y2] = swap ? [g, f] : [f, g];
    const [T1, T2] = [polyTex(y1), polyTex(y2)];
    const above = (h: Poly) => {
      // 두 식의 차가 h 이면 앞의 식이 위에 있다
      const first = polyTex(sub(y1, y2)) === polyTex(h);
      return first ? `${T1}\\ge ${T2}` : `${T2}\\ge ${T1}`;
    };
    const fac = `${coefPrefix(k)}${[...roots]
      .sort((a, b) => Math.abs(a) - Math.abs(b))
      .map((x) => factorParen(x))
      .join("")}`;
    return {
      content: `두 곡선 $y=${T1}$, $y=${T2}$${ro(T2)} 둘러싸인 도형의 넓이를 구하시오.`,
      answer: qAnswer(ans),
      solution: [
        `두 곡선의 교점의 $x$좌표는 $${polyTex(f)}=${polyTex(g)}$에서 $${polyTex(diff)}=0$, 즉 $${fac}=0$이므로 ${roots.map((x) => `$x=${x}$`).join(" 또는 ")}`,
        `${parts.map(({ a, b, h }) => `닫힌구간 $[${a}, ${b}]$에서 $${above(h)}$`).join(", ")}이다.`,
        ...(cubic
          ? [
              `따라서 구하는 넓이는 $${parts.map(({ a, b, h }) => definite(h, a, b, "x")).join("+")}$`,
              `$=${parts.map(({ w }) => qTex(w)).join("+")}=${qTex(ans)}$`,
            ]
          : [
              `따라서 구하는 넓이는 $${definite(parts[0]!.h, roots[0]!, roots[1]!, "x")}=${bracket(parts[0]!.h, roots[0]!, roots[1]!, "x")}=${qTex(ans)}$`,
            ]),
      ].join("\n"),
      difficulty: cubic ? "심화하" : "응용",
      facts: { cubic: Number(cubic), k },
    };
  }, 5000);
}

// ───────────────────────────── CA-037 속도 그래프의 참거짓 ─────────────────────────────

function velocityGraph(rng: Rng): GapBody {
  return attempt(() => {
    const n = randInt(rng, 4, 6);
    const ts = [0];
    const vs = [randInt(rng, 0, 3) * pickOne(rng, [1, 1, -1]) + 0];
    for (let i = 1; i <= n; i += 1) {
      ts.push(ts[i - 1]! + randInt(rng, 1, 3));
      const prev = vs[i - 1]!;
      const next = randInt(rng, -3, 3);
      // 부호는 마디에서만 바뀌고, 축에 누운 구간은 없다
      if (prev * next < 0 || (prev === 0 && next === 0)) return null;
      if (Math.abs(next - prev) > 3) return null;
      vs.push(next);
    }
    const T = ts[n]!;
    if (T < 6 || T > 10) return null;
    const slopes = vs
      .slice(1)
      .map((v, i) => q(v - vs[i]!, ts[i + 1]! - ts[i]!));
    if (slopes.some((s, i) => i > 0 && qValue(s) === qValue(slopes[i - 1]!)))
      return null;
    const legs = vs
      .slice(1)
      .map((v, i) => q((v + vs[i]!) * (ts[i + 1]! - ts[i]!), 2));
    const sum = (a: number, b: number, f: (x: Q) => Q = (x) => x) =>
      legs.slice(a, b).reduce((s, x) => qAdd(s, f(x)), q(0));
    const abs = (x: Q) => q(Math.abs(x.n), x.d);
    const inner = ts.map((_, i) => i).slice(1, n);
    const turnsAt = inner.filter(
      (i) => vs[i] === 0 && vs[i - 1]! * vs[i + 1]! < 0,
    );
    const zeros = inner.filter((i) => vs[i] === 0);
    if (turnsAt.length === 0) return null;
    const pos = ts.map((_, i) => sum(0, i));

    const pl = new Plane();
    const P = pl.panel("", 0, 0, 30, 26);
    const thin = { arrows: "end", stroke_width: 1 };
    const [top, bottom] = [Math.max(...vs, 0), Math.min(...vs, 0)];
    P.segment("axisx", [-0.7, 0], [T + 1, 0], thin);
    P.segment("axisy", [0, bottom - 0.9], [0, top + 1.1], thin);
    P.label("namex", [T + 1, 0], "$t$", "S");
    P.label("namey", [0, top + 1.1], "$v(t)$", "W");
    for (let i = 0; i < n; i += 1)
      P.segment(`w${i}`, [ts[i]!, vs[i]!], [ts[i + 1]!, vs[i + 1]!], {
        stroke_width: 1.9,
      });
    const dash = { dash: "3 3", stroke_width: 0.9 };
    const { N, S, W, E, NE, NW, SE, SW } = DIR;
    const seen = new Set<number>();
    vs.forEach((v, i) => {
      if (v === 0 || i === 0) return;
      P.segment(`gx${i}`, [ts[i]!, 0], [ts[i]!, v], dash);
      seen.add(v);
      // 그 높이의 점 가운데 가장 오른쪽 것까지 한 번 긋는다(수평한 토막은 그 왼쪽 끝까지).
      // 처음부터 그 높이로 뻗은 선이면 안내선이 필요 없다
      if (vs[i - 1] === v || vs.slice(0, i + 1).every((x) => x === v)) return;
      const later = vs.some((x, j) => j > i && x === v && vs[j - 1] !== v);
      if (!later) P.segment(`gy${i}`, [0, v], [ts[i]!, v], dash);
    });
    if (vs[0] !== 0) seen.add(vs[0]!);
    const seated =
      ts.every((t, i) => {
        if (i === 0) return true;
        const v = vs[i]!;
        const before = vs[i - 1]!;
        const dirs =
          v > 0
            ? [S]
            : v < 0
              ? [N]
              : i === n
                ? before > 0
                  ? [S]
                  : [N]
                : before > 0
                  ? vs[i + 1]! > 0
                    ? [S]
                    : [SW, NE]
                  : vs[i + 1]! < 0
                    ? [N]
                    : [NW, SE];
        return P.place(`t${i}`, [t, 0], $(t), intBox(t), dirs, 3);
      }) &&
      [...seen].every((v) =>
        P.place(
          `v${v < 0 ? "m" : "p"}${Math.abs(v)}`,
          [0, v],
          $(v),
          intBox(v),
          [W],
        ),
      ) &&
      P.place("O", [0, 0], "O", [12, 12], [SW, NW, E], 2);
    if (!seated) return null;

    const PT = "점 $\\mathrm{P}$";
    type Pair = [string, string];
    const areaWhy = (i: number) =>
      `$\\int_{0}^{${ts[i]}} v(t)\\,dt=${legs
        .slice(0, i)
        .map((x, j) => (j && x.n >= 0 ? `+${qTex(x)}` : qTex(x)))
        .join("")}${i > 1 ? `=${qTex(pos[i]!)}` : ""}$`;
    const places = ts.map((_, i) => i).slice(1);
    const posWhy = (i: number) =>
      `${areaWhy(i)}이므로 $t=${ts[i]}$에서의 ${PT}의 위치는 $${qTex(pos[i]!)}$이다.`;
    const posText = (i: number, x: Q) =>
      x.n === 0
        ? `$t=${ts[i]}$에서 ${PT}는 원점에 있다.`
        : `$t=${ts[i]}$에서의 ${PT}의 위치는 $${qTex(x)}$이다.`;
    const far = places.filter((i) => i >= 2);
    const positions = topic(
      far.map((i): Pair => [posText(i, pos[i]!), posWhy(i)]),
      far
        .filter((i) => i > turnsAt[0]!)
        .map((i): Pair => [posText(i, sum(0, i, abs)), posWhy(i)]),
    );
    const turnWhy = `$v(t)$의 부호가 바뀌는 시각은 ${eqs(
      "t",
      turnsAt.map((i) => ts[i]!),
    )}이므로 ${PT}는 운동 방향을 $${turnsAt.length}$번 바꾼다.${zeros.length > turnsAt.length ? " 속도가 $0$이어도 그 좌우에서 부호가 같으면 운동 방향은 바뀌지 않는다." : ""}`;
    const turnText = (c: number) =>
      `$0<t<${T}$에서 ${PT}는 운동 방향을 $${c}$번 바꾼다.`;
    const wrongTurns =
      zeros.length > turnsAt.length ? zeros.length : turnsAt.length + 1;
    const turning = topic(
      [[turnText(turnsAt.length), turnWhy]],
      [[turnText(wrongTurns), turnWhy]],
    );
    // 마디가 아닌 정수 시각의 기울기
    const inside = slopes.flatMap((s, i) =>
      ts[i + 1]! - ts[i]! >= 2 ? [{ t: ts[i]! + 1, s, i }] : [],
    );
    const accWhy = (i: number, t: number, s: Q) =>
      `$t=${t}$에서의 가속도는 그 점에서의 그래프의 기울기이므로 $\\dfrac{${minusTex(vs[i + 1]!, vs[i]!)}}{${minusTex(ts[i + 1]!, ts[i]!)}}=${qTex(s)}$이다.`;
    const accText = (t: number, s: Q) =>
      `$t=${t}$에서의 ${PT}의 가속도는 $${qTex(s)}$이다.`;
    const acceleration = topic(
      inside.map(({ t, s, i }): Pair => [accText(t, s), accWhy(i, t, s)]),
      inside.map(({ t, s, i }): Pair => {
        const here = qAdd(q(vs[i]!), s);
        const wrong =
          s.n !== 0 && rng() < 0.5
            ? qNeg(s)
            : qValue(here) !== qValue(s)
              ? here
              : qAdd(s, q(1));
        return [accText(t, wrong), accWhy(i, t, s)];
      }),
    );
    const spans = places.flatMap((b) =>
      ts
        .map((_, a) => a)
        .filter((a) => turnsAt.some((z) => z > a && z < b))
        .map((a) => [a, b] as const),
    );
    const distText = (a: number, b: number, x: Q) =>
      `$t=${ts[a]}$에서 $t=${ts[b]}$까지 ${PT}가 움직인 거리는 $${qTex(x)}$이다.`;
    const distWhy = (a: number, b: number) =>
      `$\\int_{${ts[a]}}^{${ts[b]}} |v(t)|\\,dt=${legs
        .slice(a, b)
        .map((x) => qTex(abs(x)))
        .join(
          "+",
        )}=${qTex(sum(a, b, abs))}$이므로 움직인 거리는 $${qTex(sum(a, b, abs))}$이다.`;
    const distance = topic(
      spans.map(([a, b]): Pair => [
        distText(a, b, sum(a, b, abs)),
        distWhy(a, b),
      ]),
      spans.map(([a, b]): Pair => {
        const net = abs(sum(a, b));
        return [
          distText(a, b, net.n === 0 ? qAdd(sum(a, b, abs), q(1)) : net),
          distWhy(a, b),
        ];
      }),
    );
    const stops = [...turnsAt, n];
    const reach = Math.max(...stops.map((i) => Math.abs(qValue(pos[i]!))));
    const best = stops.filter((i) => Math.abs(qValue(pos[i]!)) === reach);
    // 가속도를 물을 구간도, 가장 먼 시각도 없으면 보기 넷을 못 채운다
    if (inside.length === 0 && best.length > 1) return null;
    const fastest = places.filter(
      (i) => Math.abs(vs[i]!) === Math.max(...vs.map(Math.abs)),
    );
    const farText = (i: number) =>
      `${PT}는 $t=${ts[i]}$일 때 원점에서 가장 멀리 떨어져 있다.`;
    const farWhy = `운동 방향을 바꾸는 시각과 $t=${T}$에서의 위치를 구하면 ${stops
      .map((i) => `$t=${ts[i]}$일 때 $${qTex(pos[i]!)}$`)
      .join(
        ", ",
      )}이므로 원점에서 가장 멀리 떨어진 시각은 $t=${ts[best[0]!]}$이다.`;
    const farthest: Maker =
      best.length > 1
        ? () => null
        : topic(
            [[farText(best[0]!), farWhy]],
            [...new Set([...stops, ...fastest])]
              .filter((i) => i !== best[0])
              .map((i): Pair => [farText(i), farWhy]),
          );
    return {
      ...fairBox(
        rng,
        `시각 $t=0$일 때 원점을 출발하여 수직선 위를 움직이는 점 $\\mathrm{P}$의 시각 $t$ ($0\\le t\\le ${T}$)에서의 속도 $v(t)$의 그래프가 그림과 같을 때, <보기>에서 옳은 것만을 있는 대로 고른 것은?`,
        [positions, turning, acceleration, distance, farthest],
        4,
        { T, turns: turnsAt.length },
      ),
      difficulty: "심화하",
      figureSpec: pl.spec(),
    };
  }, 5000);
}

// ───────────────────────────── CA-003 평균값 정리 ─────────────────────────────

const surdValue = (s: Surd): number => (s.a + s.b * Math.sqrt(s.r)) / s.d;

function meanValue(rng: Rng): GapBody {
  const cubic = rng() < 0.6;
  return attempt(() => {
    const lo = randInt(rng, -3, 2);
    const hi = lo + randInt(rng, 2, 5);
    const f = cubic
      ? [
          randInt(rng, -6, 8),
          randInt(rng, -6, 6),
          randInt(rng, -4, 4),
          pickOne(rng, [1, 1, 1, 2, -1]),
        ]
      : [nz(rng, -7, 9), nz(rng, -7, 7), pickOne(rng, [1, 1, 2, 3, -1, -2])];
    const [fa, fb] = [evalAt(f, lo), evalAt(f, hi)];
    const slope = (fb - fa) / (hi - lo);
    // 평균변화율이 0 이면 롤의 정리다
    if (slope === 0 || Math.abs(fa) > 99 || Math.abs(fb) > 99) return null;
    const d = derive(f);
    const eq = sub(d, [slope]);
    const all: Surd[] = cubic
      ? [...quadRoots(eq[2]!, eq[1]!, eq[0]!).roots]
      : [{ a: q(lo + hi, 2).n, b: 0, r: 1, d: q(lo + hi, 2).d }];
    const inside = all.filter((s) => surdValue(s) > lo && surdValue(s) < hi);
    if (inside.length !== 1) return null;
    const c = inside[0]!;
    if (c.d > 3 || c.r > 13) return null;
    // 근호가 남으면 간단한 꼴만
    if (c.b !== 0 && (Math.abs(c.b) > 1 || Math.abs(c.a) > 2)) return null;
    if (c.a === 0 && c.b === 0) return null;
    const ans = surdTex(c);
    let distractors: string[] | null = null;
    if (c.b !== 0) {
      const alt = (a: number, b: number, r: number, dd: number): Valued => {
        const s: Surd = { a, b, r, d: dd };
        return [surdTex(s), surdValue(s)];
      };
      distractors = distractorsByValue(rng, ans, surdValue(c), [
        alt(c.a, -c.b, c.r, c.d),
        [qTex(q(lo + hi, 2)), (lo + hi) / 2],
        ...(c.d === 1 && c.a === 0
          ? [alt(0, 2 * c.b, c.r, 1), [`${c.r}`, c.r] as Valued]
          : [alt(c.a, c.b, c.r, 1)]),
        [surdTex(surd(0, 1, c.r + 2)), Math.sqrt(c.r + 2)],
        [qTex(q(lo + 2 * hi, 3)), (lo + 2 * hi) / 3],
      ]);
      if (!distractors) return null;
    }
    const D = polyTex(d, "c");
    const roots = all.map((s) => $(`c=${surdTex(s)}`));
    return {
      content: `함수 $f(x)=${polyTex(f)}$에 대하여 닫힌구간 $[${lo}, ${hi}]$에서 평균값 정리를 만족시키는 실수 $c$의 값을 구하시오.`,
      answer: $(ans),
      ...(distractors ? { distractors } : {}),
      solution: [
        `함수 $f(x)$는 닫힌구간 $[${lo}, ${hi}]$에서 연속이고 열린구간 $(${lo}, ${hi})$에서 미분가능하므로 $\\dfrac{f(${hi})-f(${lo})}{${minusTex(hi, lo)}}=f'(c)$인 $c$가 $${lo}<c<${hi}$에 존재한다.`,
        `$\\dfrac{f(${hi})-f(${lo})}{${minusTex(hi, lo)}}=\\dfrac{${minusTex(fb, fa)}}{${hi - lo}}=${slope}$이고 $f'(x)=${polyTex(d)}$이므로 $${D}=${slope}$`,
        cubic && new Set(roots).size > 1
          ? `$${polyTex(eq, "c")}=0$에서 ${roots.join(" 또는 ")}`
          : `이 방정식을 풀면 $c=${ans}$`,
        ...(cubic && new Set(roots).size > 1
          ? [`$${lo}<c<${hi}$이므로 $c=${ans}$`]
          : []),
      ].join("\n"),
      difficulty: cubic ? "응용" : "기본",
      facts: { lo, hi, cubic: Number(cubic), slope },
    };
  }, 5000);
}

// ───────────────────────────── 등록 ─────────────────────────────

export const GAP2_CALCULUS: HighTypeEntry[] = [
  gapEntry(
    미적,
    "함수의 좌극한과 우극한",
    "CA-001",
    "그래프에서 좌극한과 우극한의 합 읽기",
    sidedLimits,
  ),
  gapEntry(
    미적,
    "함수의 극한값의 계산",
    "CA-011",
    "두 함수 차의 극한으로 분수식의 극한 구하기",
    ratioFromDifference,
  ),
  gapEntry(
    미적,
    "함수의 극한의 활용",
    "CA-016",
    "부등식 조건과 거듭제곱 꼴의 무한대 극한",
    squeezedPower,
  ),
  gapEntry(
    미적,
    "함수의 극한의 활용",
    "CA-019",
    "두 극한 조건으로 다항함수 정하기",
    polyFromTwoLimits,
  ),
  gapEntry(
    미적,
    "함수의 극한의 활용",
    "CA-020",
    "조건 (가)·(나)의 극한으로 다항함수 정하기",
    polyFromConditions,
  ),
  gapEntry(
    미적,
    "함수의 극한값의 계산",
    "CA-021",
    "무한대에서 무리식 차의 극한",
    radicalDifference,
  ),
  gapEntry(
    미적,
    "함수의 극한의 활용",
    "CA-024",
    "두 이차함수 사이에 낀 함수의 극한",
    squeezedAtPoint,
  ),
  gapEntry(
    미적,
    "함수의 극한값의 계산",
    "CA-040",
    "함수의 극한의 성질로 극한값 계산",
    limitAlgebra,
  ),
  gapEntry(
    미적,
    "함수의 극대와 극소",
    "CA-022",
    "극대·극소 조건으로 삼차함수의 극댓값 구하기",
    maxFromExtrema,
  ),
  gapEntry(
    미적,
    "함수의 그래프",
    "CA-031",
    "닫힌구간에서 최댓값과 최솟값의 합",
    extremeSum,
  ),
  gapEntry(
    미적,
    "함수의 그래프",
    "CA-032",
    "닫힌구간 최대·최소 M과 m의 계산",
    extremeMm,
  ),
  gapEntry(
    미적,
    "함수의 증가와 감소",
    "CA-041",
    "삼차함수가 늘 증가·감소할 계수 조건",
    alwaysMonotone,
  ),
  gapEntry(
    미적,
    "정적분의 활용_속도와 거리",
    "CA-015",
    "속도로 움직인 거리와 위치 구하기",
    travelled,
  ),
  gapEntry(
    미적,
    "정적분의 활용_넓이(2)",
    "CA-030",
    "두 곡선으로 둘러싸인 도형의 넓이",
    areaBetween,
  ),
  gapEntry(
    미적,
    "정적분의 활용_속도와 거리",
    "CA-037",
    "속도 그래프로 위치·거리의 참거짓 판단",
    velocityGraph,
  ),
  gapEntry(
    미적,
    "롤의 정리와 평균값 정리",
    "CA-003",
    "평균값 정리를 만족시키는 실수 구하기",
    meanValue,
  ),
];
