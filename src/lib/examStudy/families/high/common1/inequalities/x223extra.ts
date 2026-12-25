/**
 * HC10223 일차부등식 · 연립일차부등식 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조만 둔다. `args`는 비우고 `more`로 조건을 고른다. 이차부등식
 * (HC10226)의 결과와 문자가 든 연립부등식의 거꾸로 된 조건(HC10224 — 정수인 해의 개수로 상수의 범위 구하기 등)은
 * 쓰지 않는다. 검산은 `check.ts`만 쓴다(발문의 글을 다시 읽어 풀고, 문자의 값은 넣어 보아 찾는다).
 */
import {
  E,
  coef,
  n,
  need,
  only,
  plus,
  put,
  q,
  rat,
  res,
  times,
  val,
} from "../../check";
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
  apart,
  cx,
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
      // 2026-12-24 검토 49: 구하는 식이 주어진 식의 배수이면(2x+2 와 4x+4) 각 변을 나누기만 해도 되어 x의 범위를
      // 거치는 뜻이 없다.
      if (r * q === p * c) return "주어진 식의 배수";
      // 기준 1 의 흔한 오류(상수를 없애지 않고 p로 나눔)대로 해도 정답이 나오면 버린다.
      if (p > 0) {
        const slip = exprRange(lo, li, hi, hiIn, p, 0, r, c);
        if (slip.count === x.count) return "오류대로 해도 정답";
      }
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
          `$${lo}${loIn ? "\\le " : "<"}${P}$와 $${P}${hiIn ? "\\le " : "<"}${hi}$를 각각 풀어 공통부분으로 $x$의 범위를 구해도 된다. $x$의 범위를 따로 쓰지 않은 풀이는, 주어진 범위에서 구하는 식의 $x$항의 범위를 두 끝과 등호까지 바르게 구하고 상수를 더하거나 빼어 구하는 식의 범위까지 바르게 얻었을 때만 이 기준과 다음 기준의 점수를 준다.`, // 2026-12-24 검토 49 ~ 52 · 재검토 51 ~ 54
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
  difficulty: "응용", // 2026-12-24 검토 58 ~ 61: 경우 나누기가 없고 대입이 한 번 더 있을 뿐이라 응용으로 내린다.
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

/* ── 2차(2026-12-24 총괄 지시 2): 심화중 · 심화상 ── */

type OnSpan = [
  lo: number,
  hi: number,
  u: number,
  v: number,
  w: number,
  closed: boolean,
];
/** 정수 k의 최솟값: k > f(또는 k ≥ f) */
const leastAbove = (f: Frac, closed: boolean) => {
  const x = f.n / f.d;
  return closed ? Math.ceil(x) : Math.floor(x) + 1;
};
/** lo≤x≤hi 인 모든 x에서 (k+u)x+vk+w (>, ≥) 0 */
function onSpan(
  lo: number,
  hi: number,
  u: number,
  v: number,
  w: number,
  closed: boolean,
) {
  // x에서의 값은 (x+v)k + (ux+w). x+v>0 이면 k에 대한 아래 끝을 준다.
  const bound = (x: number) => F(-(u * x + w), x + v);
  const [c1, c2] = [bound(lo), bound(hi)];
  const left = c1.n * c2.d > c2.n * c1.d;
  const M = left ? c1 : c2;
  const m = leastAbove(M, closed);
  return {
    c1,
    c2,
    left,
    M,
    m,
    /** 묶지 않는 끝 하나만 보았을 때 */
    other: leastAbove(left ? c2 : c1, closed),
    /** x의 계수가 양수여야 한다고 보아 k > −u 를 더했을 때 */
    positive: Math.max(m, -u + 1),
    /** 끝이 정수일 때 등호를 거꾸로 다루었을 때 */
    edge: M.d === 1 ? (closed ? M.n + 1 : M.n) : Math.floor(M.n / M.d),
  };
}
/** (k+u)x+vk+w 의 글 */
const spanPoly = (u: number, v: number, w: number) =>
  `(k${tail(u)})x${v === 1 ? "+k" : v === -1 ? "-k" : v > 0 ? `+${v}k` : `${v}k`}${tail(w)}`;

const allOnSpan = spec({
  key: "all-on-span-least-integer",
  format: "단답형",
  difficulty: "심화중",
  title: "주어진 범위의 모든 x에서 성립하는 일차부등식의 정수 k의 최솟값",
  ability: "reasoning",
  plan: "x에 대한 일차식의 값은 범위의 두 끝에서의 값 사이에 있으므로 두 끝에서 성립하는 조건을 k에 대하여 각각 풀고, 둘을 함께 만족시키는 정수 k의 최솟값을 구한다.",
  why: "x의 계수에 k가 있어 부호를 정할 수 없을 때 두 끝만 보면 된다는 판단, 두 끝에서 나온 k의 범위 가운데 어느 쪽이 정하는지 견주는 판단, 끝에서 등호에 따라 정수를 정하는 판단이 있다.",
  concepts: [4],
  pre: [ORDER, BY_NEGATIVE, SIGNS],
  prompt:
    "$@\\le x\\le @$인 모든 실수 $x$에 대하여 부등식 $@$이 성립하도록 하는 정수 $k$의 최솟값을 구하시오.",
  args: [],
  more: {
    domain:
      "범위 lo~hi(−4~6, 폭 1~6), 식 (k+u)x+vk+w(u ±1~6, v ±1~4, w −12~12), 부등호 > / ≥",
    when: "두 끝에서 x+v>0 이다. 두 끝에서 나온 k의 아래 끝이 다르다. 오른쪽 끝이 정하면 정수 k의 최솟값에서 x의 계수 k+u가 0 이하이다(«x의 계수가 양수여야 한다»고 보면 답이 달라진다). 한 끝만 본 답 · 등호를 거꾸로 한 답은 정답과 다르다.",
    // 2026-12-24 재검토 85 ~ 88: 오른쪽 끝만 정하면 오른쪽 끝 하나만 넣은 풀이도 늘 맞는다. 왼쪽 끝이 정하는 조건
    // (그때 x의 계수는 양수다)을 함께 두고, 갈래를 «어느 끝이 정하는가 × 등호»로 나누어 넷이 하나씩 들게 한다.
    branch: "왼쪽 · 오른쪽 끝이 정함 × 등호가 있음 / 없음",
    load: "k의 최솟값의 절댓값 20 이하, 끝값의 분모 9 이하",
    each: () =>
      sample(
        6000,
        36,
        range(-4, 4),
        range(1, 6),
        nz(-6, 6),
        nz(-4, 4),
        range(-12, 12),
        [true, false],
      ).map(
        ([lo, width, u, v, w, closed]) =>
          [lo, lo + width, u, v, w, closed] as OnSpan,
      ),
    test: (lo, hi, u, v, w, closed) => {
      if (lo + v <= 0) return "x+v가 양수가 아님";
      if (lo === 0 || hi === 0) return "끝이 0";
      const z = onSpan(lo, hi, u, v, w, closed);
      if (z.c1.n * z.c2.d === z.c2.n * z.c1.d) return "두 끝의 조건이 같음";
      if (!z.left && z.m + u > 0) return "계수가 양수여도 답이 같음";
      if (Math.abs(z.m) > 20 || z.c1.d > 9 || z.c2.d > 9) return "큼";
      // 왼쪽 끝이 정하면 x의 계수는 양수라 «계수가 양수여야 한다»는 오류는 답을 바꾸지 않는다. 남는 두 오류를 본다.
      const errs = z.left ? [z.other, z.edge] : [z.other, z.positive, z.edge];
      if (new Set([z.m, ...errs]).size < errs.length + 1)
        return "흔한 오류가 정답에 이름";
      return false;
    },
    twin: (lo, hi, u, v, w, closed) => {
      const z = onSpan(lo, hi, u, v, w, closed);
      return `${z.m}`;
    },
    // 갈래 둘의 상한(절반)으로 넷이다.
    count: 4,
  },
  make(
    lo: number,
    hi: number,
    u: number,
    v: number,
    w: number,
    closed: boolean,
  ) {
    const z = onSpan(lo, hi, u, v, w, closed);
    need(lo + v > 0 && (z.left || z.m + u <= 0), "조건이 맞지 않습니다.");
    apart(`$${z.m}$`, `$${z.other}$`, "한 끝만 본 오류");
    if (!z.left)
      apart(`$${z.m}$`, `$${z.positive}$`, "x의 계수를 양수로 본 오류");
    apart(`$${z.m}$`, `$${z.edge}$`, "등호의 오류");
    const poly = spanPoly(u, v, w);
    const r = closed ? "\\ge " : ">";
    const at = (x: number) => {
      const a = x + v;
      const b = u * x + w;
      const c = F(-b, a);
      const kRel = `k${r}${t(c)}`;
      const body = lin(a, b, "k");
      return a === 1
        ? `$x=${x}$이면 $${body}${r}0$, 곧 $${kRel}$이다.`
        : `$x=${x}$이면 $${body}${r}0$이고, 양변을 $${a}$로 나누면 $${kRel}$이다.`;
    };
    const [win, lose] = z.left ? [z.c1, z.c2] : [z.c2, z.c1];
    return {
      branch: `${z.left ? "왼쪽" : "오른쪽"} 끝이 정함, ${closed ? "등호가 있음" : "등호가 없음"}`,
      slots: [lo, hi, `${poly}${r}0`],
      answer: `$${z.m}$`,
      steps: [
        `좌변 $${poly}$는 $x$에 대한 일차식이거나 상수이므로, $${lo}\\le x\\le ${hi}$에서 그 값은 두 끝 $x=${lo}$, $x=${hi}$에서의 값 사이에 있다. 따라서 모든 $x$에 대하여 성립하려면 두 끝에서 성립하면 되고, 또 두 끝에서 성립해야 한다. 이때 $x$의 계수 $k${tail(u)}$의 부호는 따로 정하지 않아도 된다.`,
        at(lo),
        at(hi),
        `두 조건을 함께 만족시키려면 $${t(win)}$이 $${t(lose)}$보다 크므로 $k${r}${t(win)}$이어야 한다.`,
        z.left
          ? `따라서 정수 $k$의 최솟값은 $${z.m}$이다. 이때 $x$의 계수는 $${z.m + u}$로 양수이므로 좌변은 $x=${lo}$에서 가장 작고, 그 값이 ${closed ? "$0$ 이상" : "양수"}이므로 부등식이 성립한다.`
          : `따라서 정수 $k$의 최솟값은 $${z.m}$이다. 이때 $x$의 계수는 $${z.m + u}$로 ${z.m + u === 0 ? "$0$이지만" : "음수이지만"} 두 끝에서 좌변이 ${closed ? "$0$ 이상" : "양수"}이므로 부등식이 성립한다.`,
      ],
    };
  },
  check([lo, hi, ineq]) {
    const span = [`x\\ge ${lo}`, `x\\le ${hi}`];
    const base = writeRegion(solve(span));
    const ok = (k: number) =>
      writeRegion(solve([...span, String(ineq)], { k })) === base;
    const poly = String(ineq).split(/>|\\ge/)[0];
    const good = Array.from({ length: 81 }, (_, i) => i - 40).filter(ok);
    need(
      good.length > 0 && good[good.length - 1] === 40,
      "위로 열린 범위가 아닙니다.",
    );
    const m = good[0];
    need(
      good.length === 40 - m + 1 && m > -40,
      "정수 k의 범위가 이어지지 않습니다.",
    );
    // 두 끝에서의 k의 아래 끝(해설의 «k > c»)
    const f = E(poly);
    const ends = [Number(lo), Number(hi)].map((x) => {
      const g = put(f, "x", x);
      return rat(
        val(coef(g, "k", 0))
          .neg()
          .div(val(coef(g, "k", 1))),
      );
    });
    return res(n(m), ends);
  },
});

type Lattice = [p: number, q: number, c: number, d: number, closed: boolean];
/** 자연수 x, y 에서 px+qy ≤ c, x−y (≥, >) d 의 순서쌍을 y마다 센다 */
function lattice(p: number, q: number, c: number, d: number, closed: boolean) {
  const rows: { y: number; lo: number; hi: number; floor1: boolean }[] = [];
  for (let y = 1; q * y + p <= c; y++) {
    const fromD = closed ? y + d : y + d + 1;
    const lo = Math.max(1, fromD);
    const hi = Math.floor((c - q * y) / p);
    if (lo > hi) break;
    rows.push({ y, lo, hi, floor1: fromD < 1 });
  }
  const count = rows.reduce((s, r) => s + r.hi - r.lo + 1, 0);
  // x ≥ 1 을 잊고 x−y 의 조건만으로 아래 끝을 잡았을 때(0 이하의 x도 셈)
  const noNatural = rows.reduce(
    (s, r) => s + r.hi - (closed ? r.y + d : r.y + d + 1) + 1,
    0,
  );
  // x−y 의 조건을 빼고 셌을 때
  let noGap = 0;
  for (let y = 1; q * y + p <= c; y++) noGap += Math.floor((c - q * y) / p);
  // 부등호의 등호를 거꾸로 했을 때
  let flipped = 0;
  for (let y = 1; q * y + p <= c; y++) {
    const lo = Math.max(1, closed ? y + d + 1 : y + d);
    const hi = Math.floor((c - q * y) / p);
    if (lo <= hi) flipped += hi - lo + 1;
  }
  return { rows, count, noNatural, noGap, flipped };
}
const naturalLattice = spec({
  key: "natural-pairs-two-inequalities",
  format: "단답형",
  difficulty: "심화상",
  title: "두 일차부등식을 만족시키는 자연수의 순서쌍의 개수",
  ability: "problem_solving",
  plan: "y의 값마다 두 부등식을 x에 대한 연립일차부등식으로 풀고, x의 아래 끝이 1인지 y에서 정해지는지 가려 자연수 x의 개수를 센 뒤 더한다.",
  why: "y의 값마다 x에 대한 연립일차부등식으로 바꾸는 판단, x가 자연수라는 조건과 다른 부등식이 주는 아래 끝 가운데 큰 쪽이 y에 따라 바뀌는 판단, 셀 y의 끝을 정하는 판단이 있다.",
  concepts: [4],
  pre: [ORDER, GIVEN],
  prompt:
    "부등식 $@\\le @$, $@$를 모두 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$의 개수를 구하시오.",
  args: [],
  more: {
    domain: "px+qy ≤ c(p 1~3, q 1~3, c 8~24), x−y (≥, >) d(d −4~−1)",
    when: "y가 작을 때는 x≥1이, y가 크면 x−y의 조건이 아래 끝을 정한다(두 경우가 모두 나온다). 셀 y가 셋 이상 여섯 이하이다. 흔한 오류(x≥1을 잊음 · x−y의 조건을 뺌 · 등호를 거꾸로)가 정답과 다르다.",
    branch: "x−y의 조건에 등호가 있음 / 없음",
    load: "개수 5~30",
    each: () =>
      sample(4000, 37, range(1, 3), range(1, 3), range(8, 24), range(-4, -1), [
        true,
        false,
      ]) as Lattice[],
    test: (p, q, c, d, closed) => {
      if (p === q) return "두 계수가 같음";
      const z = lattice(p, q, c, d, closed);
      if (z.rows.length < 3 || z.rows.length > 6) return "셀 y의 수";
      if (!z.rows.some((r) => r.floor1) || z.rows.every((r) => r.floor1))
        return "아래 끝이 한쪽만";
      if (z.count < 5 || z.count > 30) return "개수";
      if (new Set([z.count, z.noNatural, z.noGap, z.flipped]).size < 4)
        return "흔한 오류가 정답에 이름";
      return false;
    },
    twin: (p, q, c, d, closed) => `${lattice(p, q, c, d, closed).count}`,
    count: 4,
  },
  make(p: number, q: number, c: number, d: number, closed: boolean) {
    const z = lattice(p, q, c, d, closed);
    need(z.rows.length >= 3, "셀 y가 모자랍니다.");
    apart(`$${z.count}$`, `$${z.noNatural}$`, "자연수 조건을 잊은 오류");
    apart(`$${z.count}$`, `$${z.noGap}$`, "조건을 뺀 오류");
    apart(`$${z.count}$`, `$${z.flipped}$`, "등호의 오류");
    const first = `${p === 1 ? "" : p}x+${q === 1 ? "" : q}y`;
    const r = closed ? "\\ge " : ">";
    const last = z.rows[z.rows.length - 1];
    const nextY = last.y + 1;
    const nextLo = Math.max(1, closed ? nextY + d : nextY + d + 1);
    const nextHi = Math.floor((c - q * nextY) / p);
    const rowT = (row: (typeof z.rows)[number]) => {
      const many =
        row.lo === row.hi
          ? `$x=${row.lo}$ 하나`
          : `$x$는 $${row.lo}$부터 $${row.hi}$까지 $${row.hi - row.lo + 1}$개`;
      const top = `$y=${row.y}$이면 $x\\le ${t(F(c - q * row.y, p))}$이고 $x${r}${row.y + d}$`;
      return row.floor1
        ? `${top}보다 $x\\ge 1$이 더 좁으므로 ${many}`
        : `${top}이므로 ${many}`;
    };
    return {
      branch: closed ? "x−y의 조건에 등호가 있음" : "x−y의 조건에 등호가 없음",
      slots: [first, c, `x-y${r}${d}`],
      answer: `$${z.count}$`,
      steps: [
        `$y$의 값을 하나 정하면 두 부등식은 $x$에 대한 연립일차부등식이 된다. $${first}\\le ${c}$에서 $${cx(p)}\\le ${c}-${q === 1 ? "" : q}y$이고, $x-y${r}${d}$에서 $x${r}y${tail(d)}$이다. 또 $x$는 자연수이므로 $x\\ge 1$이다. 따라서 $x$의 아래 끝은 ${closed ? `$y${tail(d)}$와 $1$` : `$y${tail(d)}$보다 큰 가장 작은 정수와 $1$`} 가운데 큰 쪽이다.`,
        `${z.rows.map(rowT).join(", ")}이다.`,
        nextHi < 1
          ? `$y=${nextY}$이면 $${first}$의 값이 $x=1$에서도 $${c}$보다 커서 $x$가 없고, $y$가 더 커도 마찬가지이다.`
          : `$y=${nextY}$이면 아래 끝 $${nextLo}$가 위 끝 $${nextHi}$보다 커서 $x$가 없고, $y$가 더 커지면 아래 끝은 커지고 위 끝은 작아지므로 마찬가지이다.`,
        `따라서 순서쌍의 개수는 $${z.rows.map((row) => row.hi - row.lo + 1).join("+")}=${z.count}$이다.`,
      ],
    };
  },
  check([first, c, second]) {
    const f = E(String(first));
    const [left, d] = String(second).split(/>|\\ge/);
    const g = E(left);
    const closed = String(second).includes("\\ge");
    let count = 0;
    let top = 0;
    for (let y = 1; y <= 60; y++)
      for (let x = 1; x <= 60; x++) {
        const at = (h: typeof f) => val(put(put(h, "x", x), "y", y));
        const a = at(f).sub(q(Number(c)));
        const b = at(g).sub(q(Number(d)));
        const okA = a.n <= BigInt(0);
        const okB = closed ? b.n >= BigInt(0) : b.n > BigInt(0);
        if (okA && okB) {
          count++;
          top = Math.max(top, y);
        }
      }
    return res(n(count), [n(top)]);
  },
});

export const X223_EXTRA = [
  sameSolutionConstant,
  expressionRangeInverse,
  misreadConstant,
  substitutionRange,
  allOnSpan,
  naturalLattice,
];
