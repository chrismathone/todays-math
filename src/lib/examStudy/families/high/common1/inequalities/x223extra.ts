/**
 * HC10223 일차부등식 · 연립일차부등식 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조만 둔다. `args`는 비우고 `more`로 조건을 고른다. 이차부등식
 * (HC10226)의 결과와 문자가 든 연립부등식의 거꾸로 된 조건(HC10224 — 정수인 해의 개수로 상수의 범위 구하기 등)은
 * 쓰지 않는다. 검산은 `check.ts`만 쓴다(발문의 글을 다시 읽어 풀고, 문자의 값은 넣어 보아 찾는다).
 */
import { E, coef, n, need, only, plus, res, times } from "../../check";
import { spec } from "../../spec";
import {
  integers,
  size,
  solve,
  writeRegion,
  type Iv,
  type Region as Solved,
  type Sum,
} from "./check";
import {
  F,
  fadd,
  fdiv,
  flip,
  fmul,
  lin,
  rs,
  strict,
  t,
  texts,
  toggle,
  type Frac,
  type Rel,
} from "./kit";
import { RELS, nz, range, rayKey, sample, spanKey } from "./xkit";

const ORDER = "m2-02-02-c3";
const BY_NEGATIVE = "m2-02-02-c7";
const EXPRESSION_RANGE = "m2-02-01-c10";
const PROPERTY_NEG = "m2-02-01-c9";
const GIVEN = "m2-02-03-c2";
const SIGNS = "m1-02-02-c6";

const big = (r: Rel) => r === ">" || r === "\\ge";
const relOf = (up: boolean, closed: boolean): Rel =>
  up ? (closed ? "\\ge" : ">") : closed ? "\\le" : "<";
/** 더하는 상수의 글(0이면 비움) */
const tail = (v: number) => (v === 0 ? "" : v > 0 ? `+${v}` : `${v}`);
/** 문자의 일차식 (a-n)의 글 */
const letterMinus = (letter: string, k: number) =>
  k === 0 ? letter : `${letter}${tail(-k)}`;
/** Ax (rel) C를 x에 대하여 푼 글과 해의 부등호 · 끝점 */
function divided(
  A: number,
  rel: Rel,
  C: number,
): { text: string; rel: Rel; e: Frac } {
  const e = F(C, A);
  if (A === 1) return { text: `해는 $x${rs(rel)}${C}$이다`, rel, e };
  if (A > 0)
    return { text: `양변을 $${A}$로 나누면 $x${rs(rel)}${t(e)}$이다`, rel, e };
  return {
    text: `양변을 음수 $${A}$로 나누면 부등호의 방향이 바뀌어 $x${rs(flip(rel))}${t(e)}$이다`,
    rel: flip(rel),
    e,
  };
}
/** 정수 first부터 last까지의 개수를 세는 식의 글(0에서 빼는 꼴은 쓰지 않는다) */
const countOf = (first: number, last: number) =>
  first === 0
    ? `${last}+1`
    : last === 0
      ? `${-first}+1`
      : `${last}-${first < 0 ? `(${first})` : first}+1`;
/** 검산: 구간을 일차식 kx+c로 옮긴 범위 */
function image(r: Solved, k: Sum, c: Sum): Solved {
  const neg = size(k) < 0;
  const to = (e?: Iv["lo"]) => e && { v: plus(times(k, e.v), c), in: e.in };
  return r.map(({ lo, hi }) =>
    neg ? { lo: to(hi), hi: to(lo) } : { lo: to(lo), hi: to(hi) },
  );
}
/** 검산: 끝이 둘인 구간 하나 */
const oneSpan = (r: Solved) => {
  need(
    r.length === 1 && !!r[0].lo && !!r[0].hi,
    "양 끝이 있는 구간이 아닙니다.",
  );
  return r[0] as Required<Iv>;
};

/* ── 응용 단답형: 해가 같은 두 부등식 ─────────────────────────────────────── */

const sameSolutionConstant = spec({
  key: "same-solution-constant",
  format: "단답형",
  difficulty: "응용",
  title: "해가 같은 두 일차부등식의 문자 계수",
  ability: "understanding",
  plan: "문자가 없는 부등식의 해를 먼저 구하고, 다른 부등식을 정리한 뒤 부등호의 방향으로 계수의 부호를 정해 끝점을 견준다.",
  why: "한 부등식을 풀어 얻은 해를 다른 부등식의 해로 옮겨 계수의 부호와 끝점 두 가지를 맞춰야 한다.",
  concepts: [2, 3],
  pre: [ORDER, BY_NEGATIVE, GIVEN],
  prompt:
    "$x$에 대한 두 일차부등식 $@$, $@$의 해가 서로 같을 때, 상수 $a$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "px+b (rel) qx+s(p, q는 1~6, 끝점 e는 ±1~6), ax+m (rel') nx+k(n은 -3~3, a-n=t는 ±1~4)",
    when: "두 부등식의 해의 등호가 같다. 두 식의 x의 계수가 다르다.",
    branch: "둘째 부등식의 계수가 양수 / 음수",
    load: "상수의 절댓값 15 이하",
    each: () =>
      sample(
        4000,
        31,
        range(1, 6),
        nz(-9, 9),
        RELS,
        range(1, 6),
        nz(-6, 6),
        range(-3, 3),
        range(-9, 9),
        nz(-4, 4),
      ).map(
        ([p, b, rel, q, e, nn, m, tt]) =>
          [p, b, rel, q, e, nn, m, tt] as [
            number,
            number,
            Rel,
            number,
            number,
            number,
            number,
            number,
          ],
      ),
    test: (p, b, rel, q, e, nn, m, tt) => {
      if (p === q) return "계수";
      const s = b + (p - q) * e;
      const k = m + tt * e;
      if (Math.abs(s) > 15 || Math.abs(k) > 15) return "상수";
      if (nn + tt === 0) return "a";
      // 첫째 부등식의 상수항이 같으면(«3x+2>x+2») 쓰지 않는다.
      return (s === b || k === m) && "같은 상수항";
    },
    // 답에 쓰이는 값: 첫째 해(옮김 · 부호를 지운 반직선)와 둘째 계수의 부호
    twin: (p, b, rel, q, e, nn, m, tt) =>
      `${rayKey(p - q, rel, (p - q) * e)}|${Math.sign(tt)}`,
    // 상수만 달라 판단이 같은 문항은 다섯까지. 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(
    p: number,
    b: number,
    rel: Rel,
    q: number,
    e: number,
    nn: number,
    m: number,
    tt: number,
  ) {
    const s = b + (p - q) * e;
    const k = m + tt * e;
    const a = nn + tt;
    const first = divided(p - q, rel, s - b);
    const up = big(first.rel);
    const rel2 = relOf(tt > 0 ? up : !up, !strict(rel));
    const T1 = `${lin(p, b)}${rs(rel)}${lin(q, s)}`;
    const T2 = `ax${tail(m)}${rs(rel2)}${nn === 0 ? k : lin(nn, k)}`;
    const cT = nn === 0 ? "a" : `(${letterMinus("a", nn)})`;
    const coefT = nn === 0 ? "a" : letterMinus("a", nn);
    const sol = `x${rs(first.rel)}${e}`;
    const same = tt > 0;
    return {
      branch: same ? "둘째 부등식의 계수가 양수" : "둘째 부등식의 계수가 음수",
      slots: [T1, T2],
      answer: `$${a}$`,
      steps: [
        `첫째 부등식을 이항하여 정리하면 $${p - q === 1 ? "x" : p - q === -1 ? "-x" : `${p - q}x`}${rs(rel)}${s - b}$이고, ${first.text}.`,
        `둘째 부등식을 이항하여 정리하면 $${cT}x${rs(rel2)}${k - m}$이다.`,
        same
          ? `두 해가 같으려면 둘째 부등식의 해도 $${sol}$이어야 한다. 이 해의 부등호가 정리한 식의 부등호와 같은 방향이므로 양변을 양수로 나눈 것이다. 곧 $${coefT}>0$이고 해는 $x${rs(rel2)}\\dfrac{${k - m}}{${coefT}}$이다.`
          : `두 해가 같으려면 둘째 부등식의 해도 $${sol}$이어야 한다. 이 해의 부등호가 정리한 식의 부등호와 반대 방향이므로 양변을 음수로 나눈 것이다. 곧 $${coefT}<0$이고 해는 $x${rs(flip(rel2))}\\dfrac{${k - m}}{${coefT}}$이다.`,
        `$\\dfrac{${k - m}}{${coefT}}=${e}$에서 $${coefT}=${tt}$이므로 $a=${a}$이다. 이때 $${coefT}=${tt}$는 ${same ? "양수" : "음수"}이므로 조건에 맞는다.`,
      ],
    };
  },
  check([T1, T2]) {
    const R1 = writeRegion(solve([T1]));
    const found = range(-30, 30).filter(
      (a) => writeRegion(solve([T2], { a })) === R1,
    );
    return res(n(only(found)));
  },
});

/* ── 응용 서술형: 식의 범위에서 x의 범위를 거쳐 다른 식의 범위로 ─────────── */

type ExprRange = readonly [
  lo: number,
  loIn: boolean,
  hi: number,
  hiIn: boolean,
  p: number,
  q: number,
  r: number,
  c: number,
];
function exprRange(
  lo: number,
  loIn: boolean,
  hi: number,
  hiIn: boolean,
  p: number,
  q: number,
  r: number,
  c: number,
) {
  const ends = [F(lo - q), F(hi - q)].map((v) => fdiv(v, F(p)));
  const [xLo, xHi, xLoIn, xHiIn] =
    p > 0 ? [ends[0], ends[1], loIn, hiIn] : [ends[1], ends[0], hiIn, loIn];
  const img = [xLo, xHi].map((v) => fadd(fmul(v, F(r)), F(c)));
  const [yLo, yHi, yLoIn, yHiIn] =
    r > 0 ? [img[0], img[1], xLoIn, xHiIn] : [img[1], img[0], xHiIn, xLoIn];
  const fv = (f: Frac) => f.n / f.d;
  const isWhole = (f: Frac) => f.d === 1;
  let first = Math.ceil(fv(yLo));
  if (isWhole(yLo) && !yLoIn) first += 1;
  let last = Math.floor(fv(yHi));
  if (isWhole(yHi) && !yHiIn) last -= 1;
  return {
    xLo,
    xHi,
    xLoIn,
    xHiIn,
    yLo,
    yHi,
    yLoIn,
    yHiIn,
    first,
    last,
    count: last - first + 1,
  };
}
const chainT = (
  lo: string,
  loIn: boolean,
  mid: string,
  hi: string,
  hiIn: boolean,
) => `${lo}${loIn ? "\\le " : "<"}${mid}${hiIn ? "\\le " : "<"}${hi}`;

const expressionRangeInverse = spec({
  key: "expression-range-inverse",
  format: "서술형",
  difficulty: "응용",
  title: "식의 값의 범위로 구하는 다른 식의 값의 범위",
  ability: "problem_solving",
  plan: "주어진 식의 범위에서 각 변에 같은 수를 빼고 나누어 x의 범위를 구한 뒤, 다른 식으로 옮겨 정수를 센다.",
  why: "범위를 거꾸로(식에서 x로) 한 번, 바로(x에서 식으로) 한 번 옮기며 음수일 때마다 부등호의 방향과 등호를 따라가야 한다.",
  concepts: [1, 6],
  pre: [EXPRESSION_RANGE, PROPERTY_NEG],
  prompt:
    "실수 $x$에 대하여 $@$일 때, $@$의 값이 될 수 있는 정수의 개수를 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "lo (≤,<) px+q (≤,<) hi(p는 ±2~4, q는 ±1~6, 끝 -12~12), 구하는 식 rx+c(r는 -4~4, c는 ±1~6)",
    when: "|r|와 |p|가 다르고 r는 1이 아니다. 정수가 3~15개이다.",
    branch: "음수로 나누어 x의 범위가 뒤집힘 / 양수로 나눔",
    load: "x의 범위의 끝의 분모 4 이하, 식의 끝값의 절댓값 30 이하",
    each: () =>
      sample(
        4000,
        32,
        range(-12, 6),
        [true, false],
        range(2, 12),
        [true, false],
        [2, 3, 4, -2, -3, -4],
        nz(-6, 6),
        [-4, -3, -2, -1, 2, 3, 4],
        nz(-6, 6),
      ).map(
        ([lo, li, len, hi, p, q, r, c]) =>
          [lo, li, lo + len, hi, p, q, r, c] as unknown as ExprRange,
      ),
    test: (lo, li, hi, hiIn, p, q, r, c) => {
      if (Math.abs(r) === Math.abs(p) || r === 1) return "계수";
      const x = exprRange(lo, li, hi, hiIn, p, q, r, c);
      if (
        Math.max(Math.abs(x.yLo.n / x.yLo.d), Math.abs(x.yHi.n / x.yHi.d)) > 30
      )
        return "큼";
      if (x.xLo.d > 4 || x.xHi.d > 4) return "분모";
      // 등호를 따지는 끝이 하나는 있게 한다(정수 끝).
      if (x.yLo.d !== 1 && x.yHi.d !== 1) return "정수 끝 없음";
      return (x.count < 3 || x.count > 15) && "개수";
    },
    twin: (lo, li, hi, hiIn, p, q, r, c) => {
      const x = exprRange(lo, li, hi, hiIn, p, q, r, c);
      return spanKey(x.yLo, x.yLoIn, x.yHi, x.yHiIn);
    },
    // 상수만 달라 판단이 같은 문항은 다섯까지. 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(
    lo: number,
    loIn: boolean,
    hi: number,
    hiIn: boolean,
    p: number,
    q: number,
    r: number,
    c: number,
  ) {
    const x = exprRange(lo, loIn, hi, hiIn, p, q, r, c);
    const P = lin(p, q);
    const R = lin(r, c);
    const px = p === -1 ? "-x" : `${p}x`;
    const rx = r === -1 ? "-x" : `${r}x`;
    const xRange = chainT(t(x.xLo), x.xLoIn, "x", t(x.xHi), x.xHiIn);
    const pRange = chainT(`${lo - q}`, loIn, px, `${hi - q}`, hiIn);
    const rRange =
      r > 0
        ? chainT(
            t(fmul(x.xLo, F(r))),
            x.xLoIn,
            rx,
            t(fmul(x.xHi, F(r))),
            x.xHiIn,
          )
        : chainT(
            t(fmul(x.xHi, F(r))),
            x.xHiIn,
            rx,
            t(fmul(x.xLo, F(r))),
            x.xLoIn,
          );
    const yRange = chainT(t(x.yLo), x.yLoIn, R, t(x.yHi), x.yHiIn);
    const qT = q > 0 ? `각 변에서 $${q}$를 빼면` : `각 변에 $${-q}$를 더하면`;
    const cT = c > 0 ? `각 변에 $${c}$를 더하면` : `각 변에서 $${-c}$를 빼면`;
    const open = [
      x.yLo.d === 1 && !x.yLoIn ? x.yLo.n : undefined,
      x.yHi.d === 1 && !x.yHiIn ? x.yHi.n : undefined,
    ].filter((v): v is number => v !== undefined);
    const shut = [
      x.yLo.d === 1 && x.yLoIn ? x.yLo.n : undefined,
      x.yHi.d === 1 && x.yHiIn ? x.yHi.n : undefined,
    ].filter((v): v is number => v !== undefined);
    const countT = countOf(x.first, x.last);
    return {
      branch: p < 0 ? "음수로 나누어 x의 범위가 뒤집힘" : "양수로 나눔",
      slots: [chainT(`${lo}`, loIn, P, `${hi}`, hiIn), R],
      answer: `$${x.count}$`,
      steps: [
        [
          `$${chainT(`${lo}`, loIn, P, `${hi}`, hiIn)}$의 ${qT} $${pRange}$이고, ${
            p > 0
              ? `각 변을 $${p}$로 나누면 $${xRange}$이다.`
              : `각 변을 음수 $${p}$로 나누면 부등호의 방향이 바뀌어 $${xRange}$이다.`
          }`,
          `각 변에서 상수를 없앴으나 $${p}$로 나누어 $x$의 범위를 바르게 구하지 못했다.`,
          `$${lo}${loIn ? "\\le " : "<"}${P}$와 $${P}${hiIn ? "\\le " : "<"}${hi}$를 각각 풀어 공통부분으로 $x$의 범위를 구해도 된다.`,
          p < 0
            ? `음수 $${p}$로 나누면서 부등호의 방향을 바꾸지 않았다.`
            : `각 변의 상수를 없애지 않고 $${p}$로 나누었다.`,
        ],
        [
          `$${xRange}$의 ${r > 0 ? `각 변에 $${r}$를 곱하면` : `각 변에 음수 $${r}$를 곱하면 부등호의 방향이 바뀌어`} $${rRange}$이고, ${cT} $${yRange}$이다.`,
          `$${r}$를 곱했으나 상수를 ${c > 0 ? "더하는" : "빼는"} 데서 끝값을 하나 틀렸다.`,
          `$x$의 범위의 양 끝값을 $${R}$에 넣어 끝값을 구하고, ${r > 0 ? "작은 쪽과 큰 쪽" : "$x$가 클수록 값이 작아짐"}을 따져 등호를 옮겨도 된다.`,
          r < 0
            ? `음수 $${r}$를 곱하면서 부등호의 방향을 바꾸지 않았다.`
            : `각 변에 $${r}$를 곱하지 않고 상수만 더했다.`,
        ],
        [
          `${
            open.length
              ? `끝값 ${open.map((v) => `$${v}$`).join(", ")}${open.length === 2 ? "는 모두" : "는"} 범위에 속하지 않${shut.length ? "고, " : "으므로 "}`
              : ""
          }${shut.length ? `끝값 ${shut.map((v) => `$${v}$`).join(", ")}${shut.length === 2 ? "는 모두" : "는"} 범위에 속하므로 ` : ""}$${R}$의 값이 될 수 있는 정수는 $${x.first}$부터 $${x.last}$까지이고, 그 개수는 $${countT}=${x.count}$이다.`,
          `범위는 바르게 구했으나 끝값의 등호를 잘못 따져 정수의 개수를 틀렸다.`,
          `범위에 드는 정수를 모두 적어 세어도 된다.`,
          open.length
            ? `범위에 속하지 않는 끝값 $${open[0]}$도 세었다.`
            : `범위에 속하는 끝값 $${shut[0]}$을 빼고 세었다.`,
        ],
        `실제로 $${R}=${x.first}$이 되는 $x=${t(F(x.first - c, r))}$와 $${R}=${x.last}$가 되는 $x=${t(F(x.last - c, r))}$는 모두 $${xRange}$에 속한다.`,
        `따라서 구하는 정수의 개수는 $${x.count}$이다.`,
      ],
    };
  },
  check([S, R]) {
    const X = oneSpan(solve([S]));
    const f = E(R);
    const Y = oneSpan(image([X], coef(f, "x", 1), coef(f, "x", 0)));
    const list = integers([Y]);
    need(list.length > 0, "정수가 없습니다.");
    return res(
      n(list.length),
      [X.lo.v, X.hi.v],
      [Y.lo.v, Y.hi.v],
      [n(list[0]), n(list[list.length - 1])],
    );
  },
});

/* ── 응용 객관식: 상수항을 잘못 보고 푼 해에서 바른 해 ───────────────────── */

const misreadConstant = spec({
  key: "misread-constant-solution",
  format: "객관식",
  difficulty: "응용",
  title: "상수항을 잘못 보고 얻은 해로 구하는 바른 해",
  ability: "problem_solving",
  plan: "잘못 본 부등식을 정리해 주어진 해와 견주어 문자 계수를 구하고, 처음 부등식에 넣어 다시 푼다.",
  why: "잘못 본 해에서 계수의 부호와 크기를 되찾은 뒤 바른 상수항으로 다시 풀어야 하는 두 단계이다.",
  concepts: [2, 3],
  pre: [ORDER, BY_NEGATIVE, GIVEN],
  prompt:
    "$x$에 대한 일차부등식 $@$을 푸는데, 우변의 상수항 $@$를 $@$로 잘못 보고 풀어 해 $@$를 얻었다. 처음 부등식의 바른 해는? (단, $a$는 상수이다.)",
  args: [],
  more: {
    domain:
      "ax+b (rel) cx+d(c는 -4~4, a-c=t는 ±2~5, b는 ±1~9), 잘못 본 상수항 d'(끝점 e는 ±1~6)",
    when: "d와 d'이 다르다. 바른 끝점과 잘못 본 끝점이 다르다. 실제 잘못의 보기가 넷 이상이다.",
    branch: "x의 계수가 양수 / 음수",
    load: "상수의 절댓값 12 이하, 바른 끝점의 분모 5 이하",
    each: () =>
      sample(
        4000,
        33,
        range(-4, 4),
        [2, 3, 4, 5, -2, -3, -4, -5],
        nz(-9, 9),
        RELS,
        nz(-6, 6),
        range(-12, 12),
      ).map(
        ([c, tt, b, rel, e, d]) =>
          [c, tt, b, rel, e, d] as [
            number,
            number,
            number,
            Rel,
            number,
            number,
          ],
      ),
    test: (c, tt, b, rel, e, d) => {
      const d2 = b + tt * e;
      if (Math.abs(d2) > 12 || d === d2 || d === b) return "상수";
      if (c + tt === 0) return "계수";
      const wrong = misreadWrongs(c, tt, b, rel, e, d);
      return !wrong && "오답";
    },
    twin: (c, tt, b, rel, e, d) =>
      `${rayKey(tt, rel, d - b)}|${e - (d - b) / tt}`,
    // 상수만 달라 판단이 같은 문항은 다섯까지. 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(c: number, tt: number, b: number, rel: Rel, e: number, d: number) {
    const d2 = b + tt * e;
    const a = c + tt;
    const left = `ax${tail(b)}`;
    const right = (k: number) => (c === 0 ? `${k}` : lin(c, k));
    const coefT = c === 0 ? "a" : letterMinus("a", c);
    const cT = c === 0 ? "a" : `(${coefT})`;
    const solRel = tt > 0 ? rel : flip(rel);
    const misSol = `x${rs(solRel)}${e}`;
    const sol = `x${rs(solRel)}${t(F(d - b, tt))}`;
    const wrong = misreadWrongs(c, tt, b, rel, e, d)!;
    return {
      branch: tt > 0 ? "x의 계수가 양수" : "x의 계수가 음수",
      slots: [`${left}${rs(rel)}${right(d)}`, d, d2, misSol],
      answer: `$${sol}$`,
      steps: [
        `잘못 본 부등식 $${left}${rs(rel)}${right(d2)}$을 이항하여 정리하면 $${cT}x${rs(rel)}${d2 - b}$이다.`,
        `얻은 해 $${misSol}$의 부등호가 정리한 식의 부등호와 ${tt > 0 ? "같은 방향이므로 양수로 나눈 것이다. 곧 " + `$${coefT}>0$` : "반대 방향이므로 음수로 나눈 것이다. 곧 " + `$${coefT}<0$`}이고 $\\dfrac{${d2 - b}}{${coefT}}=${e}$에서 ${c === 0 ? `$a=${a}$` : `$${coefT}=${tt}$, $a=${a}$`}이다.`,
        `처음 부등식에 $a=${a}$를 넣어 정리하면 $${tt === 1 ? "" : tt === -1 ? "-" : tt}x${rs(rel)}${d - b}$이고, ${divided(tt, rel, d - b).text}.`,
      ],
      wrong,
    };
  },
  check([T, d, d2, misSol]) {
    // 잘못 본 부등식: 우변의 상수항 d 대신 d'이므로 우변에 (d'-d)를 더한 것
    const D = Number(d2) - Number(d);
    const shifted = `${T}${D > 0 ? "+" : ""}${D}`;
    const want = writeRegion(solve([misSol]));
    const found = range(-30, 30).filter(
      (a) => writeRegion(solve([shifted], { a })) === want,
    );
    const a = only(found);
    return res(writeRegion(solve([T], { a })), [n(a)]);
  },
});
/** 상수항을 잘못 본 문항의 오답 넷(모자라면 undefined) */
function misreadWrongs(
  c: number,
  tt: number,
  b: number,
  rel: Rel,
  e: number,
  d: number,
) {
  const solRel = tt > 0 ? rel : flip(rel);
  const right = `$x${rs(solRel)}${t(F(d - b, tt))}$`;
  const list: (readonly [string, string])[] = [
    [
      `$x${rs(solRel)}${e}$`,
      "잘못 본 부등식의 해를 처음 부등식의 해로 그대로 답했다.",
    ],
    [
      `$x${rs(flip(solRel))}${t(F(d - b, tt))}$`,
      tt > 0
        ? "처음 부등식을 다시 풀 때 양수로 나누면서 부등호의 방향을 바꾸었다."
        : "처음 부등식을 다시 풀 때 음수로 나누면서 부등호의 방향을 바꾸지 않았다.",
    ],
    [
      `$x${rs(toggle(solRel))}${t(F(d - b, tt))}$`,
      "끝점에서 등호가 성립하는지를 반대로 옮겨 적었다.",
    ],
    [
      `$x${rs(solRel)}${t(F(d + b, tt))}$`,
      "처음 부등식을 다시 풀 때 좌변의 상수항을 이항하면서 부호를 바꾸지 않았다.",
    ],
    [
      `$x${rs(-tt > 0 ? rel : flip(rel))}${t(F(d - b, -tt))}$`,
      `잘못 본 해에서 $x$의 계수를 $${-tt}$로 부호를 반대로 구해 처음 부등식을 $${-tt === 1 ? "" : -tt === -1 ? "-" : -tt}x${rs(rel)}${d - b}$로 풀었다.`,
    ],
  ];
  if (Math.abs(F(d - b, tt).d) > 5) return undefined;
  try {
    return texts(right, list).slice(0, 4);
  } catch {
    return undefined;
  }
}

/* ── 심화하 단답형: 관계식으로 한 문자를 지우고 두 조건을 x의 범위로 ─────── */

/**
 * x+y=s, x (≥, >) x0, y (≥, >) y0. 둘 다 한쪽 끝만 있어 y의 조건이 x의 위 끝이 되고, 모든 수가 답에 쓰인다
 * (양 끝이 있는 두 범위는 쓰이지 않는 끝이 생겨 그 수를 바꾸어도 답이 그대로다).
 */
type Sub = readonly [
  s: number,
  x0: number,
  xIn: boolean,
  y0: number,
  yIn: boolean,
  al: number,
  be: number,
];
function subRange(
  s: number,
  x0: number,
  xIn: boolean,
  y0: number,
  yIn: boolean,
  al: number,
  be: number,
) {
  const top = s - y0;
  // 구하는 식 al·x + be·y = (al-be)x + be·s
  const k = al - be;
  const ends = [x0 * k + be * s, top * k + be * s];
  const [zLo, zHi, zLoIn, zHiIn] =
    k > 0 ? [ends[0], ends[1], xIn, yIn] : [ends[1], ends[0], yIn, xIn];
  const first = zLo + (zLoIn ? 0 : 1);
  const last = zHi - (zHiIn ? 0 : 1);
  return {
    top,
    k,
    zLo,
    zHi,
    zLoIn,
    zHiIn,
    first,
    last,
    count: last - first + 1,
  };
}
const twoT = (al: number, be: number) =>
  `${al === 1 ? "" : al === -1 ? "-" : al}x${be === 1 ? "+" : be === -1 ? "-" : be > 0 ? `+${be}` : be}y`;

const substitutionRange = spec({
  key: "substitution-range-count",
  format: "단답형",
  difficulty: "심화하",
  title: "합이 정해진 두 수의 조건으로 구하는 식의 값의 정수",
  ability: "problem_solving",
  plan: "관계식으로 y를 x의 식으로 바꿔 y의 조건을 x의 위 끝으로 옮기고, x의 조건과 함께 x의 범위를 정한 뒤 식의 범위를 구한다.",
  why: "y의 조건을 x의 조건으로 옮길 때 방향이 뒤집히고, 구하는 식도 x만의 식으로 바꾼 뒤 계수의 부호에 따라 끝과 등호를 맞바꿔야 한다.",
  concepts: [4, 6],
  pre: [EXPRESSION_RANGE, PROPERTY_NEG, SIGNS],
  prompt:
    "두 실수 $x$, $y$에 대하여 $x+y=@$, $@$, $@$일 때, $@$의 값이 될 수 있는 정수의 개수를 구하시오.",
  args: [],
  more: {
    domain:
      "x+y=s(s는 ±1~10), x (≥, >) x0, y (≥, >) y0(x0, y0은 -5~5), 구하는 식 αx+βy(α, β는 ±1~3, |α|≠|β|)",
    when: "x의 범위가 양 끝을 가진다(x0 < s-y0). 정수가 3~20개이다.",
    branch: "x만의 식의 계수가 양수 / 음수",
    load: "식의 끝값의 절댓값 30 이하",
    each: () =>
      sample(
        5000,
        34,
        nz(-10, 10),
        range(-5, 5),
        [true, false],
        range(-5, 5),
        [true, false],
        [1, 2, 3, -1, -2, -3],
        [1, 2, 3, -1, -2, -3],
      ).map((row) => row as unknown as Sub),
    test: (s, x0, xIn, y0, yIn, al, be) => {
      if (Math.abs(al) === Math.abs(be)) return "식";
      if (s - y0 <= x0) return "공통부분";
      // 끝이 0이면 «각 변에 0을 곱하면»처럼 쓰지 않을 말이 생기지 않게 0인 끝은 피한다.
      if (x0 === 0 || y0 === 0 || s - y0 === 0) return "0인 끝";
      const z = subRange(s, x0, xIn, y0, yIn, al, be);
      if (Math.max(Math.abs(z.zLo), Math.abs(z.zHi)) > 30) return "큼";
      return (z.count < 3 || z.count > 20) && "개수";
    },
    twin: (s, x0, xIn, y0, yIn, al, be) => {
      const z = subRange(s, x0, xIn, y0, yIn, al, be);
      return spanKey(F(z.zLo), z.zLoIn, F(z.zHi), z.zHiIn);
    },
    // 상수만 달라 판단이 같은 문항은 다섯까지. 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(
    s: number,
    x0: number,
    xIn: boolean,
    y0: number,
    yIn: boolean,
    al: number,
    be: number,
  ) {
    const z = subRange(s, x0, xIn, y0, yIn, al, be);
    const target = twoT(al, be);
    const kx = `${z.k === 1 ? "" : z.k === -1 ? "-" : z.k}x`;
    const sub = `${kx}${tail(be * s)}`;
    const xT = `x${xIn ? "\\ge " : ">"}${x0}`;
    const yT = `y${yIn ? "\\ge " : ">"}${y0}`;
    const common = chainT(`${x0}`, xIn, "x", `${z.top}`, yIn);
    const kEnds = z.k > 0 ? [x0 * z.k, z.top * z.k] : [z.top * z.k, x0 * z.k];
    const kIn = z.k > 0 ? [xIn, yIn] : [yIn, xIn];
    const kT = chainT(`${kEnds[0]}`, kIn[0], kx, `${kEnds[1]}`, kIn[1]);
    const zT = chainT(`${z.zLo}`, z.zLoIn, target, `${z.zHi}`, z.zHiIn);
    const countT = countOf(z.first, z.last);
    const be1 = be === 1 ? "+" : be === -1 ? "-" : be > 0 ? `+${be}` : `${be}`;
    return {
      branch: z.k > 0 ? "x만의 식의 계수가 양수" : "x만의 식의 계수가 음수",
      slots: [s, xT, yT, target],
      answer: `$${z.count}$`,
      steps: [
        `$x+y=${s}$에서 $y=${s}-x$이므로 $${yT}$에서 $${s}-x${yIn ? "\\ge " : ">"}${y0}$이고, 이항하여 정리하면 $-x${yIn ? "\\ge " : ">"}${y0 - s}$이다. 양변에 음수 $-1$을 곱하면 부등호의 방향이 바뀌어 $x${yIn ? "\\le " : "<"}${z.top}$이다.`,
        `이것과 $${xT}$를 함께 만족시키는 $x$의 범위는 $${common}$이다.`,
        `구하는 식은 $${target}=${al === 1 ? "" : al === -1 ? "-" : al}x${be1}(${s}-x)=${sub}$이다. ${
          z.k === 1
            ? `$${common}$의`
            : z.k > 0
              ? `각 변에 $${z.k}$를 곱하면 $${kT}$이고,`
              : `각 변에 음수 $${z.k}$를 곱하면 부등호의 방향이 바뀌어 $${kT}$이고,`
        } ${be * s > 0 ? `각 변에 $${be * s}$를 더하면` : `각 변에서 $${-be * s}$를 빼면`} $${zT}$이다.`,
        `이 범위의 정수는 $${z.first}$부터 $${z.last}$까지이므로 그 개수는 $${countT}=${z.count}$이다.`,
      ],
    };
  },
  check([s, X, Y, target]) {
    const S = Number(s);
    const R = oneSpan(solve([X, Y.replace(/y/g, `(${S}-x)`)]));
    const f = E(target.replace(/y/g, `(${S}-x)`));
    const Z = oneSpan(image([R], coef(f, "x", 1), coef(f, "x", 0)));
    const list = integers([Z]);
    need(list.length > 0, "정수가 없습니다.");
    return res(n(list.length), [R.lo.v, R.hi.v, Z.lo.v, Z.hi.v]);
  },
});

export const X223_EXTRA = [
  sameSolutionConstant,
  expressionRangeInverse,
  misreadConstant,
  substitutionRange,
];
