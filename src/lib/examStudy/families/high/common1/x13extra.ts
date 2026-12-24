/**
 * HC10113 여러 가지 인수분해 2 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 유형과 «주어진 것 → 묻는 것»이 다른 구조를 칸마다 둔다. `args`는 비우고 `more`로 조건을 고른다. HC10104
 * 검토 뒤의 기준을 처음부터 따른다: 오답 설명은 그 보기의 값을 실제로 계산한 잘못이고, 채점의 오류는 정답에 이르지
 * 않으며 대안은 정답에 이른다. 차시 전체 «같은 수» 열쇠(`poly:` · `ln:` · `sym:`)로 공개한 문항 · 늘린 문항과 같은
 * 식을 다시 쓰지 않는다.
 *
 * 조립제법(HC10106)과 인수정리(HC10110)는 이 차시보다 앞이므로 쓴다(`reasoning/high/curriculum.ts`). 근의 공식과
 * 판별식(HC10206 이후)은 쓰지 않는다 — 이차식은 곱과 합으로 두 정수를 찾아 인수분해한다.
 *
 * 검산(check)은 풀이와 다른 길로 값을 다시 구한다: 정수 근은 범위의 정수를 모두 넣어 찾고, 미지의 계수는 연립방정식을
 * 풀어 구하며, 대칭식의 값은 항등식 대신 실제 세 수를 찾아 견준다.
 *
 * 새 유형은 네 문항이다(총괄 2026-12-24 «유형마다 다섯, 유형 수를 늘린다» — 갈래가 둘이라 갈래의 상한(절반)으로는
 * 다섯째를 넣을 수 없다). 발문의 수 하나를 바꾸어도 답이 같은 조건(변조 시험)은 `test`로 뺀다.
 */
import {
  E,
  at,
  coef,
  degree,
  divide,
  eq,
  int,
  isNil,
  minus,
  n,
  need,
  only,
  plus,
  put,
  range,
  res,
  same,
  times,
  type Sum,
} from "../check";
import { seat, signSafe } from "../more";
import { P, frac, sgn } from "../mp";
import { spec, type HighSpec, type Wrong } from "../spec";
import { grid, nonzero, span, spread } from "./grid";
import { tail } from "./kit";
import { gaps } from "./same";

const EXPAND = "m2-01-08-c1";
const CROSS = "m3-02-02-c7";
const ARRANGE = "m3-02-03-c1";
const VALUE = "m3-02-03-c5";
const ZERO = "m3-03-01-c4";

const X = P.v("x");
const Y = P.v("y");
const Z = P.v("z");
const C = (...cs: number[]) => P.coef(cs);
/** 계수의 절댓값이 모두 lim 이하(x에 대한 한 문자 식) */
const small = (f: P, lim: number) =>
  span(0, f.deg()).every((e) => Math.abs(f.at("x", e).frac.n) <= lim);
/** 값이 0이 되는 정수가 있는가(x에 대한 정수 계수 식) */
const intRoot = (f: P) => span(-40, 40).some((v) => f.put("x", v).zero);
/** x를 -x로 바꾸고 최고차항의 부호를 되돌린 식 */
const flipX = (f: P) => {
  const g = f.put("x", X.times(-1));
  return f.deg() % 2 ? g.times(-1) : g;
};
/** 같은 다항식의 열쇠(x를 -x로 바꾼 것을 지운다 — `x13.ts`의 것과 같은 글) */
export const polyKey = (f: P) => `poly:${[f.tex, flipX(f).tex].sort()[0]}`;
/** 정수 계수 이차식 v²+pv+c를 «(v+e)²+f» 꼴로(p가 홀수이면 분수) */
export const squareForm = (p: number, c: number, v = "x") => {
  if (p === 0) return `${v}^2${sgn(c)}`;
  if (p % 2 === 0)
    return `(${v}${sgn(p / 2)})^2${c === (p * p) / 4 ? "" : sgn(c - (p * p) / 4)}`;
  const top = 4 * c - p * p;
  return `\\left(${v}${p > 0 ? "+" : "-"}\\dfrac{${Math.abs(p)}}{2}\\right)^2${top < 0 ? "-" : "+"}\\dfrac{${Math.abs(top)}}{4}`;
};
/** -p/2를 TeX로 */
const halfOf = (p: number) =>
  p % 2 === 0 ? `${-p / 2}` : `${p > 0 ? "-" : ""}\\dfrac{${Math.abs(p)}}{2}`;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** 여러 조건 가운데 가장 작은 글 */
const least = (...list: readonly (readonly unknown[])[]) =>
  list.map((v) => JSON.stringify(v)).sort()[0];
/** 같은 값 · 정답과 같은 값을 뺀 오답 */
const distinct = (answer: string, list: readonly Wrong[]): Wrong[] => {
  const seen = new Set([answer]);
  return list.filter(
    ([v]) => !seen.has(String(v)) && Boolean(seen.add(String(v))),
  );
};
/** 정수 근(작은 것부터) — 검산용 */
const rootsOf = (f: Sum) => range(-40, 40).filter((v) => at(f, "x", v) === 0);
/** 일차식 x-r의 글 */
const lin = (r: number) => X.minus(r).tex;
/** 괄호를 친 음수 */
const w = (v: number) => (v < 0 ? `(${v})` : `${v}`);
/** 계수 c와 식 base의 곱을 부호와 함께 쓴다(계수가 ±1이면 1을 쓰지 않는다 — HC10113 검토 «-1×(-2)²») */
const times1 = (c: number, base: string) =>
  c === 1 ? `+${base}` : c === -1 ? `-${base}` : `${sgn(c)}\\times ${base}`;
/** 다른 문자가 계수에 든 식을 x의 최고차항의 계수가 1인 식으로 나눈 몫. 나머지가 있으면 거절한다(`p13.ts`의 것). */
function quotient(a: Sum, b: Sum): Sum {
  const d = degree(b);
  need(same(coef(b, "x", d), n(1)));
  let rest = a;
  let out = n(0);
  while (!isNil(rest)) {
    const e = degree(rest);
    need(e >= d, "나누어떨어지지 않습니다.");
    const term = times(coef(rest, "x", e), e > d ? E(`x^${e - d}`) : n(1));
    out = plus(out, term);
    rest = minus(rest, times(term, b));
  }
  return out;
}
/** 조립제법의 한 줄(맨 앞 계수부터) */
function synthetic(cs: readonly number[], r: number): number[] {
  const out: number[] = [];
  for (const c of cs) out.push(out.length ? c + out[out.length - 1] * r : c);
  return out;
}

/* ── 기본 ─────────────────────────────────────────────────────────────── */

/** f(x)=x³+ax²+bx+k가 x-r을 인수로 가질 때 k */
function constantWrongs(r: number, a: number, b: number) {
  const k = -(r ** 3 + a * r * r + b * r);
  const c2 = r * r + a * r + b;
  const list: Wrong[] = [
    [
      -(-(r ** 3) + a * r * r - b * r),
      `인수가 $${lin(r)}$이면 $f(${-r})=0$이라고 보았다.`,
    ],
    [-k, `$f(${r})=0$에서 $k$를 우변으로 옮길 때 부호를 바꾸지 않았다.`],
    [
      -c2,
      `조립제법의 마지막 칸에서 $${c2}$에 $${r}$를 곱하지 않고 $k$와 더하여 $0$으로 놓았다.`,
    ],
    [
      -(r ** 3 + a * r + b * r),
      `$f(${r})$를 계산할 때 $${C(a, 0, 0).tex}$의 값을 제곱하지 않고 $${a}\\times ${w(r)}=${a * r}$로 계산했다.`,
    ],
    [
      -(r ** 3 + a * r * r - b * r),
      `$f(${r})$를 계산할 때 $${C(b, 0).tex}$의 부호를 반대로 보았다.`,
    ],
  ];
  return { k, wrong: distinct(String(k), list) };
}

const constantMakingAFactor = spec({
  key: "constant-making-a-factor",
  format: "객관식",
  difficulty: "기본",
  title: "주어진 일차식을 인수로 갖게 하는 상수항",
  ability: "calculation",
  plan: "x-r이 인수이면 f(r)=0이므로 r을 넣은 값이 0이 되게 상수를 정한다.",
  why: "인수정리를 한 번 쓰는 계산이다.",
  concepts: [1],
  pre: [ZERO, VALUE],
  prompt: "다항식 $f(x)=x^3@+k$가 $@$를 인수로 가질 때, 상수 $k$의 값은?",
  args: [],
  more: {
    domain: "r은 ±1~3, a는 ±1~5, b는 ±1~9",
    when: "k는 0이 아니다. 실제로 그렇게 계산한 오답이 넷 이상이다.",
    branch: "인수의 상수항이 음수(r>0) / 양수(r<0)",
    load: "k의 절댓값 40 이하",
    each: () =>
      spread(
        grid(nonzero(3), nonzero(5), nonzero(9)),
        "constant-making-a-factor",
      ),
    test: (r, a, b) => {
      const { k, wrong } = constantWrongs(r, a, b);
      return (
        (k === 0 && "k가 0") ||
        (Math.abs(k) > 40 && "값이 큼") ||
        (wrong.length < 4 && "오답이 모자람")
      );
    },
    // x를 -x로 바꾸면 (r, a, b)가 (-r, -a, b)이다.
    twin: (r, a, b) => least([r, a, b], [-r, -a, b]),
    same: (r, a, b) => [polyKey(C(1, a, b, -(r ** 3 + a * r * r + b * r)))],
    count: 4,
  },
  make(r: number, a: number, b: number) {
    const { k, wrong } = constantWrongs(r, a, b);
    const v = r ** 3 + a * r * r + b * r;
    return signSafe(
      {
        branch:
          r > 0 ? "인수의 상수항이 음수(r>0)" : "인수의 상수항이 양수(r<0)",
        slots: [tail(C(a, b, 0)), lin(r)],
        answer: `$${k}$`,
        steps: [
          `$${lin(r)}$이 $f(x)$의 인수이면 $f(x)$를 $${lin(r)}$로 나눈 나머지가 $0$이므로 $f(${r})=0$이다.`,
          `$f(${r})=${w(r)}^3${times1(a, `${w(r)}^2`)}${times1(b, w(r))}+k=${v}+k$이다.`,
          `$${v}+k=0$이므로 $k=${k}$이다.`,
        ],
        wrong,
      },
      seat([r, a, b]),
    );
  },
  check([mid, line]) {
    const f = E(`x^3${mid}`);
    const r = only(rootsOf(E(line)));
    const k = -at(f, "x", r);
    return res(k, eq("k", k));
  },
});

/** 두 수 p에서 f(p)=0이 되게 하는 a, b: a p² + b p = -p³ - c. flip=-1이면 우변의 부호를 바꾸지 않은 것. */
function solveTwo(
  p1: number,
  p2: number,
  c: number,
  flip = 1,
): [number, number] | undefined {
  const r1 = flip * -(p1 ** 3 + c);
  const r2 = flip * -(p2 ** 3 + c);
  const det = p1 * p1 * p2 - p2 * p2 * p1;
  if (!det) return undefined;
  const a = (r1 * p2 - r2 * p1) / det;
  const b = (p1 * p1 * r2 - p2 * p2 * r1) / det;
  return Number.isInteger(a) && Number.isInteger(b) ? [a, b] : undefined;
}
function twoFactorWrongs(r: number, s: number, t: number) {
  const c = -r * s * t;
  const a = -(r + s + t);
  const b = r * s + r * t + s * t;
  const list: Wrong[] = [];
  const neg = solveTwo(-r, -s, c);
  if (neg)
    list.push([
      neg[0] + neg[1],
      `$${lin(r)}$, $${lin(s)}$로 나누어떨어지는 것을 $f(${-r})=0$, $f(${-s})=0$으로 보았다.`,
    ]);
  list.push([
    r * s - r - s,
    `$f(${r})=0$, $f(${s})=0$의 식을 세울 때 상수항 $${c}$를 빠뜨렸다.`,
  ]);
  list.push([1 + a + b + c, `$a+b$ 대신 $f(1)=1+a+b${sgn(c)}$의 값을 답했다.`]);
  const flip = solveTwo(r, s, c, -1);
  if (flip)
    list.push([
      flip[0] + flip[1],
      "두 식에서 $a$, $b$가 없는 항을 우변으로 옮길 때 부호를 바꾸지 않았다.",
    ]);
  list.push([a - b, "$a$, $b$를 바르게 구한 뒤 $a+b$ 대신 $a-b$를 계산했다."]);
  return { a, b, c, wrong: distinct(String(a + b), list) };
}

const coefficientsFromTwoFactors = spec({
  key: "coefficients-from-two-factors",
  format: "객관식",
  difficulty: "기본",
  title: "두 일차식으로 나누어떨어지는 삼차식의 계수",
  ability: "calculation",
  plan: "두 인수에서 각각 f(r)=0을 세워 a, b에 대한 연립방정식을 푼다.",
  why: "인수정리를 두 번 쓰고 일차 연립방정식을 푸는 계산이다.",
  concepts: [1],
  pre: [ZERO, VALUE],
  prompt:
    "다항식 $f(x)=x^3+ax^2+bx@$가 $@$와 $@$로 각각 나누어떨어질 때, 두 상수 $a$, $b$에 대하여 $a+b$의 값은?",
  args: [],
  more: {
    domain: "세 근 r, s, t는 -4~4에서 0과 1이 아닌 정수(r<s)",
    when: "상수항 -rst와 두 인수가 발문에 있다. 1이 근이면 f(1)=0 하나로 a+b가 바로 나와 연립이 필요 없으므로 뺀다. 실제로 그렇게 계산한 오답이 넷 이상이다.",
    branch: "두 인수의 근의 부호가 같음 / 다름",
    load: "계수의 절댓값 30 이하",
    each: () =>
      spread(
        grid(nonzero(4), nonzero(4), nonzero(4)).filter(
          ([r, s, t]) => r < s && ![r, s, t].includes(1),
        ),
        "coefficients-from-two-factors",
      ),
    test: (r, s, t) => {
      const { a, b, c, wrong } = twoFactorWrongs(r, s, t);
      return (
        (Math.max(Math.abs(a), Math.abs(b), Math.abs(c)) > 30 && "값이 큼") ||
        (a + b === 0 && "답이 0") ||
        (wrong.length < 4 && "오답이 모자람") ||
        // 인수의 수를 하나 키우거나 부호를 바꾼 근이 셋째 근이면 같은 다항식이 되어 발문의 인수가 답을 정하지 못한다.
        ([r, s].some((v) =>
          [Math.sign(v) * (Math.abs(v) + 1), -v].includes(t),
        ) &&
          "인수를 바꾸어도 같은 식")
      );
    },
    twin: (r, s, t) =>
      least(
        [r, s, t].sort((u, v) => u - v),
        [-r, -s, -t].sort((u, v) => u - v),
      ),
    same: (r, s, t) => [
      polyKey(X.minus(r).times(X.minus(s)).times(X.minus(t))),
    ],
    count: 4,
  },
  make(r: number, s: number, t: number) {
    const { a, b, c, wrong } = twoFactorWrongs(r, s, t);
    const lhs = (p: number) =>
      `${p * p === 1 ? "" : p * p}a${p === 1 ? "+" : p === -1 ? "-" : sgn(p)}b`;
    return signSafe(
      {
        branch:
          r * s > 0
            ? "두 인수의 근의 부호가 같음"
            : "두 인수의 근의 부호가 다름",
        slots: [tail(C(c)), lin(r), lin(s)],
        answer: `$${a + b}$`,
        steps: [
          `$f(x)$가 $${lin(r)}$, $${lin(s)}$로 각각 나누어떨어지므로 $f(${r})=0$, $f(${s})=0$이다.`,
          `$f(${r})=${w(r)}^3+${w(r)}^2a+${w(r)}b${sgn(c)}=0$에서 $${lhs(r)}=${-(r ** 3 + c)}$이고, $f(${s})=${w(s)}^3+${w(s)}^2a+${w(s)}b${sgn(c)}=0$에서 $${lhs(s)}=${-(s ** 3 + c)}$이다.`,
          `두 식을 연립하여 풀면 $a=${a}$, $b=${b}$이다. 따라서 $a+b=${a + b}$이다.`,
        ],
        wrong,
      },
      seat([r, s, t]),
    );
  },
  check([cc, l1, l2]) {
    const c = int(E(`0${cc}`));
    const [p1, p2] = [only(rootsOf(E(l1))), only(rootsOf(E(l2)))];
    need(p1 !== p2 && p1 * p2 !== 0);
    const got = solveTwo(p1, p2, c);
    need(Boolean(got));
    const [a, b] = got!;
    return res(a + b, eq("a", a), eq("b", b));
  },
});

/** f(x)=(x-r)²(x²+px+q) */
const repeatedFactorQuartic = spec({
  key: "repeated-factor-quartic",
  format: "단답형",
  difficulty: "기본",
  title: "같은 인수가 두 번 나오는 사차식",
  ability: "calculation",
  plan: "값이 0이 되는 정수로 조립제법을 하고, 몫에 같은 수를 다시 넣어 본다.",
  why: "몫에도 같은 인수가 남는지 다시 확인하는 것이 한 번 더 필요하다.",
  concepts: [1],
  pre: [ZERO, VALUE],
  prompt:
    "다항식 $@$를 인수분해하면 $(x+a)^2(x^2+bx+c)$일 때, 세 정수 $a$, $b$, $c$에 대하여 $a+b+c$의 값을 구하시오.",
  args: [],
  more: {
    domain: "r은 ±1~3, 남은 이차식 x²+px+q의 p는 -4~4, q는 ±1~7",
    when: "x²+px+q는 값이 0이 되는 정수가 없어 더 나뉘지 않는다.",
    branch: "같은 인수의 근이 양수 / 음수",
    load: "계수의 절댓값 40 이하",
    each: () =>
      spread(
        grid(nonzero(3), span(-4, 4), nonzero(7)),
        "repeated-factor-quartic",
      ),
    test: (r, p, q) => {
      const f = X.minus(r)
        .pow(2)
        .times(C(1, p, q));
      return (
        (intRoot(C(1, p, q)) && "이차식이 더 나뉨") ||
        (!small(f, 40) && "계수가 큼") ||
        (p - r + q === 0 && "답이 0")
      );
    },
    twin: (r, p, q) => least([r, p, q], [-r, -p, q]),
    same: (r, p, q) => [
      polyKey(
        X.minus(r)
          .pow(2)
          .times(C(1, p, q)),
      ),
    ],
    count: 4,
  },
  make(r: number, p: number, q: number) {
    const G = C(1, p, q);
    const H = X.minus(r).times(G);
    const F = X.minus(r).times(H);
    const cs = [4, 3, 2, 1, 0].map((e) => F.at("x", e).n);
    const first = synthetic(cs, r);
    const second = synthetic(first.slice(0, 4), r);
    return {
      branch: r > 0 ? "같은 인수의 근이 양수" : "같은 인수의 근이 음수",
      slots: [F.tex],
      answer: `$${-r + p + q}$`,
      steps: [
        `$x=${r}$을 넣으면 $0$이 되므로 $${lin(r)}$이 인수이다. 조립제법으로 나누면 몫의 계수는 차례로 $${first.slice(0, 4).join("$, $")}$이고 나머지는 $0$이다. 몫은 $${H.tex}$이다.`,
        `몫에 다시 $x=${r}$을 넣으면 $0$이 되므로 $${lin(r)}$이 한 번 더 인수이다. 조립제법으로 나누면 몫의 계수는 차례로 $${second.slice(0, 3).join("$, $")}$이고 나머지는 $0$이다. 몫은 $${G.tex}$이다.`,
        `$${G.tex}$는 값이 $0$이 되는 정수가 없어 더 인수분해되지 않으므로 주어진 식은 $(${lin(r)})^2(${G.tex})$이다.`,
        `따라서 $a=${-r}$, $b=${p}$, $c=${q}$이고 $a+b+c=${-r + p + q}$이다.`,
      ],
    };
  },
  check([text]) {
    const f = E(text);
    const r = only(rootsOf(f));
    const [h, rest] = divide(f, E(`x-(${r})`));
    const [g, rest2] = divide(h, E(`x-(${r})`));
    need(
      rest.size === 0 &&
        rest2.size === 0 &&
        rootsOf(g).length === 0 &&
        degree(g) === 2,
    );
    const [p, q] = [int(coef(g, "x", 1)), int(coef(g, "x", 0))];
    return res(-r + p + q, g, eq("a", -r), eq("b", p), eq("c", q));
  },
});

/** (a+b)(b+c)(c+a)=(a+b+c)(ab+bc+ca)-abc */
const pairSumIdentity = spec({
  key: "pair-sum-product-identity",
  format: "단답형",
  difficulty: "기본",
  title: "두 수씩 더한 세 식의 곱과 세 수의 합 · 곱",
  ability: "understanding",
  plan: "a에 대하여 정리하여 (a+b)(b+c)(c+a)=(a+b+c)(ab+bc+ca)-abc를 얻고 값을 넣는다.",
  why: "문자를 돌려 쓰는 식을 한 문자로 정리해 얻은 등식을 한 번 쓴다.",
  concepts: [3],
  pre: [ARRANGE, EXPAND],
  prompt:
    "세 수 $a$, $b$, $c$에 대하여 $a+b+c=@$, $abc=@$, $(a+b)(b+c)(c+a)=@$일 때, $ab+bc+ca$의 값을 구하시오.",
  args: [],
  more: {
    domain: "세 정수 a≤b≤c는 -5~6, a+b+c와 abc는 0이 아님",
    when: "실제로 있는 세 정수에서 값을 만든다.",
    branch: "세 수의 곱이 양수 / 음수",
    load: "곱의 절댓값 300 이하",
    each: () =>
      spread(
        grid(span(-5, 6), span(-5, 6), span(-5, 6)).filter(
          ([a, b, c]) => a <= b && b <= c && a + b + c !== 0 && a * b * c !== 0,
        ),
        "pair-sum-product-identity",
      ),
    test: (a, b, c) => Math.abs((a + b) * (b + c) * (c + a)) > 300 && "값이 큼",
    // 세 수의 부호를 모두 바꾸면 답이 같다. 합과 곱이 같으면 같은 문항이다.
    twin: (a, b, c) =>
      least([a + b + c, a * b * c], [-(a + b + c), -(a * b * c)]),
    same: (a, b, c) => [
      `sym:${least([a + b + c, a * b * c], [-(a + b + c), -(a * b * c)])}`,
    ],
    count: 4,
  },
  make(a: number, b: number, c: number) {
    const s = a + b + c;
    const u = a * b * c;
    const V = (a + b) * (b + c) * (c + a);
    const t = a * b + b * c + c * a;
    return {
      branch: u > 0 ? "세 수의 곱이 양수" : "세 수의 곱이 음수",
      slots: [s, u, V],
      answer: `$${t}$`,
      steps: [
        `$(a+b)(b+c)(c+a)$를 전개하여 $a$에 대하여 정리하면 $(b+c)a^2+(b+c)^2a+bc(b+c)$이다.`,
        `$(a+b+c)(ab+bc+ca)$를 $a$에 대하여 정리하면 $(b+c)a^2+(b+c)^2a+abc+bc(b+c)$이므로 $(a+b)(b+c)(c+a)=(a+b+c)(ab+bc+ca)-abc$이다.`,
        `값을 넣으면 $${V}=${w(s)}\\times(ab+bc+ca)${sgn(-u)}$이므로 $ab+bc+ca=${V + u}\\div ${w(s)}=${t}$이다.`,
      ],
    };
  },
  check([s, u, V]) {
    // 세 정수를 실제로 찾아 견준다.
    const [S, U, W] = [int(String(s)), int(String(u)), int(String(V))];
    const found = grid(span(-12, 12), span(-12, 12), span(-12, 12)).filter(
      ([a, b, c]) =>
        a <= b &&
        b <= c &&
        a + b + c === S &&
        a * b * c === U &&
        (a + b) * (b + c) * (c + a) === W,
    );
    const ts = [...new Set(found.map(([a, b, c]) => a * b + b * c + c * a))];
    return res(only(ts), only(ts));
  },
});

/** f(x)=x³+ax²+Bx+C(a는 미지수)가 x-r을 인수로 가질 때 a와 인수분해 */
const coefficientThenFactor = spec({
  key: "coefficient-then-factor",
  format: "서술형",
  difficulty: "기본",
  title: "인수에서 계수를 정하고 마저 인수분해하기",
  ability: "calculation",
  plan: "f(r)=0에서 계수를 구하고, 조립제법으로 나눈 몫을 다시 인수분해한다.",
  why: "인수정리로 계수를 정한 뒤 조립제법과 이차식의 인수분해를 이어 쓴다.",
  concepts: [1],
  pre: [ZERO, CROSS],
  prompt:
    "다항식 $f(x)=x^3+ax^2@$가 $@$를 인수로 가질 때, 상수 $a$의 값을 구하고 $f(x)$를 인수분해하시오. 그 과정도 서술하시오.",
  args: [],
  more: {
    domain: "세 근 r, s, t는 ±1~5의 서로 다른 정수",
    when: "a와 x의 계수가 0이 아니다. 발문의 인수 x-r 말고 두 근은 몫에서 찾는다.",
    branch: "나머지 두 근의 부호가 같음 / 다름",
    load: "계수의 절댓값 40 이하",
    each: () =>
      spread(
        grid(nonzero(5), nonzero(5), nonzero(5)).filter(
          ([r, s, t]) => s < t && r !== s && r !== t,
        ),
        "coefficient-then-factor",
      ),
    // HC10113 검토: f(-r)=0으로 잘못 놓아도 같은 a가 나오거나(기준 1의 오류가 정답에 이름) x+r도 인수이면(기준 2의
    // 오류 «나머지가 0이 아닌데»가 거짓) 채점의 오류가 서지 않는다.
    test: (r, s, t) => {
      const a = -(r + s + t);
      const B = r * s + r * t + s * t;
      const Cc = -r * s * t;
      return (
        ((a === 0 || B === 0) && "계수가 0") ||
        (Math.max(Math.abs(a), Math.abs(B), Math.abs(r * s * t)) > 40 &&
          "값이 큼") ||
        (r ** 3 + B * r - Cc === a * r * r && "f(-r)=0으로 놓아도 같은 a") ||
        ([s, t].includes(-r) && "x+r도 인수")
      );
    },
    twin: (r, s, t) => least([r, s, t], [-r, -t, -s]),
    same: (r, s, t) => [
      polyKey(X.minus(r).times(X.minus(s)).times(X.minus(t))),
    ],
    count: 4,
  },
  make(r: number, s: number, t: number) {
    const a = -(r + s + t);
    const B = r * s + r * t + s * t;
    const Cc = -r * s * t;
    const Q = X.minus(s).times(X.minus(t));
    const wrongA = P.num(frac(-(-(r ** 3) - B * r + Cc), r * r));
    const v0 = r ** 3 + B * r + Cc;
    const row = synthetic([1, a, B, Cc], r);
    return {
      branch:
        s * t > 0 ? "나머지 두 근의 부호가 같음" : "나머지 두 근의 부호가 다름",
      slots: [tail(C(B, Cc)), lin(r)],
      answer: `$a=${a}$, $f(x)=(${lin(r)})(${lin(s)})(${lin(t)})$`,
      steps: [
        "인수정리로 $a$를 먼저 정하고, 알게 된 인수로 나눈 몫을 다시 인수분해한다.",
        [
          `$${lin(r)}$이 인수이므로 $f(${r})=0$이다. $f(${r})=${w(r)}^3+${w(r)}^2a${times1(B, w(r))}${sgn(Cc)}=${r * r === 1 ? "" : r * r}a${sgn(v0)}$이고 이 값이 $0$이므로 $a=${a}$이다.`,
          `$f(${r})=0$을 세웠다.`,
          `조립제법으로 $${lin(r)}$로 나눈 나머지를 $a$에 대한 식으로 나타내어 $0$으로 놓아도 된다.`,
          `$f(${-r})=0$으로 놓아 $a=${wrongA.tex}$로 구했다.`,
        ],
        [
          `$f(x)=${C(1, a, B, Cc).tex}$를 조립제법으로 $${lin(r)}$로 나누면 몫의 계수는 차례로 $${row.slice(0, 3).join("$, $")}$이고 나머지는 $0$이다. 몫은 $${Q.tex}$이다.`,
          `조립제법(또는 나눗셈)의 틀은 바르게 세웠으나 몫의 계수 가운데 하나를 잘못 구했다.`,
          `직접 나누거나, 몫을 $x^2+px+q$로 놓고 $(${lin(r)})(x^2+px+q)$를 전개하여 계수를 견주어도 된다.`,
          `조립제법에서 $${r}$ 대신 $${-r}$를 곱해 내려 나머지가 $0$이 아닌데 몫을 그대로 썼다.`,
        ],
        [
          `몫 $${Q.tex}$는 곱이 $${s * t}$, 합이 $${-(s + t)}$인 두 수 $${-s}$, $${-t}$로 인수분해되어 $(${lin(s)})(${lin(t)})$이다. 따라서 $f(x)=(${lin(r)})(${lin(s)})(${lin(t)})$이다.`,
          `몫을 두 일차식의 곱으로 바르게 인수분해했으나 $${lin(r)}$를 곱하여 $f(x)$의 인수분해로 쓰지 않았다.`,
          `몫에 다시 $x=${s}$를 넣어 $0$이 되는 것을 확인하고 조립제법으로 나누어도 된다.`,
          `곱이 $${s * t}$, 합이 $${s + t}$인 두 수를 골라 $(x${sgn(s)})(x${sgn(t)})$로 썼다.`,
        ],
        `따라서 $a=${a}$이고 $f(x)=(${lin(r)})(${lin(s)})(${lin(t)})$이다.`,
      ],
    };
  },
  check([rest, line]) {
    const r = only(rootsOf(E(line)));
    const fa = E(`x^3+ax^2${rest}`);
    const a = only(
      range(-60, 60).filter((v) => at(put(fa, "a", v), "x", r) === 0),
    );
    const f = put(fa, "a", a);
    const roots = rootsOf(f);
    need(roots.length === 3);
    const [q] = divide(f, E(`x-(${r})`));
    const [s, t] = roots.filter((v) => v !== r);
    const text = `$a=${a}$, $f(x)=(${lin(r)})(${lin(s)})(${lin(t)})$`;
    return res(text, [eq("a", a)], [q], [times(E(`x-(${s})`), E(`x-(${t})`))]);
  },
});

/** (x+rz)(x+py+q): y와 z에 대하여 일차 */
const arrangeThreeLetters = spec({
  key: "arrange-three-letters-by-a-linear-letter",
  format: "서술형",
  difficulty: "기본",
  title: "세 문자의 식을 일차인 문자로 정리하기",
  ability: "understanding",
  plan: "차수가 가장 낮은 y에 대하여 정리하고, y가 없는 부분을 인수분해하여 공통인수로 묶는다.",
  why: "문자가 셋이어도 차수가 낮은 문자를 기준으로 정하면 한 번의 묶음으로 끝난다.",
  concepts: [2],
  pre: [ARRANGE, CROSS],
  prompt: "다항식 $@$를 인수분해하시오. 그 과정도 서술하시오.",
  args: [],
  more: {
    domain: "(x+rz)(x+py+q)에서 p는 ±1~3, q는 ±1~5, r은 ±1~3",
    when: "y와 z는 모두 일차이고 x는 이차이다. y로 정리하면 y가 없는 부분이 (x+rz)를 인수로 갖는다.",
    branch: "y가 없는 부분의 상수 q가 양수 / 음수",
    load: "계수의 절댓값 15 이하",
    each: () =>
      spread(
        grid(nonzero(3), nonzero(5), nonzero(3)),
        "arrange-three-letters-by-a-linear-letter",
      ),
    test: (p, q, r) => Math.abs(p * r * q) > 15 && "계수가 큼",
    // y, z의 부호를 바꾸거나 x, y, z를 모두 -로 바꾼 것은 같은 문항이다.
    twin: (p, q, r) => `${Math.abs(p)},${Math.abs(q)},${Math.abs(r)}`,
    same: (p, q, r) => [`xyz:${Math.abs(p)},${Math.abs(q)},${Math.abs(r)}`],
    count: 4,
  },
  make(p: number, q: number, r: number) {
    const L = X.plus(Z.times(r));
    const M = X.plus(Y.times(p)).plus(q);
    const F = L.times(M);
    const rest = L.times(X.plus(q));
    const xq = X.plus(q);
    return {
      branch:
        q > 0
          ? "y가 없는 부분의 상수 q가 양수"
          : "y가 없는 부분의 상수 q가 음수",
      slots: [F.tex],
      answer: `$(${L.tex})(${M.tex})$`,
      steps: [
        "문자마다 차수를 보고 차수가 가장 낮은 문자에 대하여 정리한다.",
        // HC10113 검토: 부분 점수를 «한 것과 빠진 것»으로 적고, z로 정리하는 풀이 · x에 대한 이차식으로 바로 나누는
        // 풀이를 기준마다 받는다. 마지막 기준의 오류는 정답에 이르지 않는 것으로 적는다.
        [
          `$x$는 이차, $y$와 $z$는 일차이므로 $y$에 대하여 정리하면 $(${L.times(p).tex})y$와 $y$가 없는 부분 $${rest.tex}$의 합이다.`,
          "차수가 가장 낮은 문자 $y$를 골랐으나 $y$의 계수나 $y$가 없는 부분을 잘못 모았다.",
          `$z$에 대하여 정리하면 $(${M.times(r).tex})z$와 $z$가 없는 부분 $${X.times(M).tex}$의 합이고, 공통인수 $${M.tex}$로 묶어도 된다. 또 $x$에 대한 이차식 $x^2+(${Y.times(p).plus(Z.times(r)).plus(q).tex})x+(${Z.times(r).times(Y.times(p).plus(q)).tex})$로 정리하여 곱이 $${Z.times(r).times(Y.times(p).plus(q)).tex}$, 합이 $${Y.times(p).plus(Z.times(r)).plus(q).tex}$인 두 식 $${Z.times(r).tex}$, $${Y.times(p).plus(q).tex}$로 바로 인수분해해도 된다.`,
          "$x$에 대하여 정리하여 이차식으로 인수분해하려다 계수에 두 문자가 섞여 공통인수를 찾지 못했다.",
        ],
        [
          `$y$가 없는 부분을 $x$에 대한 이차식으로 보면 곱이 $${Z.times(r * q).tex}$, 합이 $${Z.times(r).plus(q).tex}$인 두 식 $${Z.times(r).tex}$, $${q}$로 인수분해되어 $(${L.tex})(${xq.tex})$이다. 따라서 $y$의 계수와 $y$가 없는 부분에 공통인 인수는 $${L.tex}$이다.`,
          "$y$가 없는 부분을 $x$에 대한 이차식으로 보았으나 두 인수 가운데 하나를 잘못 구했다.",
          `$y$가 없는 부분을 $${Z.times(r).tex}(${xq.tex})+x(${xq.tex})$로 묶어도 된다. $z$에 대하여 정리했으면 $z$가 없는 부분을 $x(${M.tex})$로 묶은 것을, $x$에 대한 이차식으로 바로 나누었으면 그 인수분해를 이 기준의 답으로 본다.`,
          `$y$가 없는 부분을 $(${L.tex})(${X.minus(q).tex})$로 써서 상수의 부호를 반대로 보았다.`,
        ],
        [
          `따라서 주어진 식은 $${p === 1 ? "" : p === -1 ? "-" : p}(${L.tex})y+(${L.tex})(${xq.tex})=(${L.tex})(${M.tex})$이다.`,
          `공통인수 $${L.tex}$를 찾았으나 묶은 뒤 남는 인수를 잘못 썼다.`,
          "두 일차식의 곱을 전개하여 처음 식과 같은지 확인해도 된다.",
          `공통인수 $${L.tex}$로 묶을 때 $y$의 항을 빠뜨리고 $(${L.tex})(${xq.tex})$로 썼다.`,
        ],
        `인수분해한 결과는 $(${L.tex})(${M.tex})$이다.`,
      ],
    };
  },
  check([text]) {
    const f = E(text);
    need(degree(f, "y") === 1 && degree(f, "z") === 1 && degree(f, "x") === 2);
    const yc = coef(f, "y", 1);
    const rest = coef(f, "y", 0);
    // y의 계수를 p(x+rz)로 보고, y가 없는 부분이 x+rz로 나누어떨어지는지 본다.
    const p = int(coef(yc, "x", 1));
    const rz = int(coef(coef(yc, "z", 1), "x", 0));
    need(rz % p === 0);
    const L = E(`x+(${rz / p})z`);
    // y가 없는 부분이 L로 나누어떨어져야 한다(나누어떨어지지 않으면 quotient가 멈춘다). 채점 줄 2는 공통인수 L을 본다.
    quotient(rest, L);
    return res(f, [rest], [L], [f]);
  },
});

/* ── 응용 ─────────────────────────────────────────────────────────────── */

/** a³(b-c)+b³(c-a)+c³(a-b)=-(a-b)(b-c)(c-a)(a+b+c), a-b=p, b-c=q, a+b+c=s */
function cubeCycleWrongs(p: number, q: number, s: number) {
  const V = p * q * (p + q) * s;
  const list: Wrong[] = [
    [-V, "인수분해한 식 앞의 음의 부호를 빠뜨렸다."],
    [
      p * q * (p + q),
      "인수 $a+b+c$를 빠뜨리고 $-(a-b)(b-c)(c-a)$의 값만 구했다.",
    ],
    [p * q * (p - q) * s, `$a-c$를 $(a-b)-(b-c)=${p - q}$로 계산했다.`],
    [-p * q * s, "세 차 가운데 $c-a$를 빠뜨렸다."],
    [p * q * (p + q) + s, "$-(a-b)(b-c)(c-a)$와 $a+b+c$를 곱하지 않고 더했다."],
  ];
  return { V, wrong: distinct(String(V), list) };
}
/** 세 수의 이웃한 차의 열쇠(`same.ts`의 gaps와 같은 정규화) */
const gapsOf = (p: number, q: number) => {
  const t = [p + q, q, 0].sort((u, v) => u - v);
  return gaps(t[1] - t[0], t[2] - t[1]);
};

const cubeCycleValue = spec({
  key: "cube-cycle-from-gaps-and-sum",
  format: "객관식",
  difficulty: "응용",
  title: "세제곱을 돌려 쓴 식의 값과 두 차 · 합",
  ability: "problem_solving",
  plan: "a에 대하여 정리하여 -(a-b)(b-c)(c-a)(a+b+c)로 인수분해하고, c-a를 두 차로 나타내어 값을 넣는다.",
  why: "돌려 쓴 식을 인수분해하고 남은 한 차를 주어진 두 차로 바꾸는 두 단계이다.",
  concepts: [3],
  pre: [ARRANGE, CROSS],
  prompt:
    "세 수 $a$, $b$, $c$에 대하여 $a-b=@$, $b-c=@$, $a+b+c=@$일 때, $a^3(b-c)+b^3(c-a)+c^3(a-b)$의 값은?",
  args: [],
  more: {
    // HC10113 검토: 세 수가 작은 정수이면 값을 넣어 보아 바로 풀린다. 세 수가 정수가 아닌 합만 쓴다.
    domain:
      "a-b=p, b-c=q는 ±1~5(p+q≠0, p≠q), a+b+c=s는 ±1~12(세 수가 정수가 아님 — 값을 넣어 보아 풀 수 없음)",
    when: "실제로 그렇게 계산한 오답이 넷 이상이다.",
    branch: "세 수의 합이 양수 / 음수",
    load: "값의 절댓값 800 이하",
    each: () =>
      spread(
        grid(nonzero(5), nonzero(5), nonzero(12)).filter(
          ([p, q, s]) =>
            p + q !== 0 && p !== q && (((s - p - 2 * q) % 3) + 3) % 3 !== 0,
        ),
        "cube-cycle-from-gaps-and-sum",
      ),
    test: (p, q, s) => {
      const { V, wrong } = cubeCycleWrongs(p, q, s);
      return (
        (Math.abs(V) > 800 && "값이 큼") ||
        (wrong.length < 4 && "오답이 모자람")
      );
    },
    // 두 차의 짝(배수 · 순서 · 부호를 지움)이 같으면 합만 바꾼 같은 문항이다(HC10113 검토 — 두 차가 같고 합만 다른
    // 두 문항).
    twin: (p, q) => gapsOf(p, q),
    same: (p, q) => [`cub:${gapsOf(p, q)}`],
    count: 4,
  },
  make(p: number, q: number, s: number) {
    const { V, wrong } = cubeCycleWrongs(p, q, s);
    return signSafe(
      {
        branch: s > 0 ? "세 수의 합이 양수" : "세 수의 합이 음수",
        slots: [p, q, s],
        answer: `$${V}$`,
        steps: [
          "주어진 식을 $a$에 대하여 정리하면 $(b-c)a^3-(b^3-c^3)a+bc(b^2-c^2)=(b-c)\\{a^3-(b^2+bc+c^2)a+bc(b+c)\\}$이다.",
          "중괄호 안의 식은 $a=b$일 때 $0$이므로 $a-b$를 인수로 갖고, 나누면 $(a-b)(a^2+ab-c^2-bc)=(a-b)(a-c)(a+b+c)$이다. 따라서 주어진 식은 $-(a-b)(b-c)(c-a)(a+b+c)$이다.",
          `$c-a=-\\{(a-b)+(b-c)\\}=${-(p + q)}$이므로 값은 $-${w(p)}\\times ${w(q)}\\times ${w(-(p + q))}\\times ${w(s)}=${V}$이다.`,
        ],
        wrong,
      },
      seat([p, q, s]),
    );
  },
  check([p0, q0, s0]) {
    const [p, q, s] = [int(String(p0)), int(String(q0)), int(String(s0))];
    // 세 수를 3배 한 정수로 계산한다(식은 4차 동차식이므로 값은 3⁴로 나눈 것).
    const c = s - p - 2 * q;
    need(c % 3 !== 0);
    const b = c + 3 * q;
    const a = b + 3 * p;
    const top = a ** 3 * (b - c) + b ** 3 * (c - a) + c ** 3 * (a - b);
    need(top % 81 === 0);
    return res(top / 81, (c - a) / 3);
  },
});

/** (n³+an²+bn+c)/(n+d)가 정수가 되는 자연수 n */
function quotientCounts(a: number, b: number, c: number, d: number) {
  const f = (v: number) => v ** 3 + a * v * v + b * v + c;
  const R = f(-d);
  const divs = (v: number) => span(1, Math.abs(v)).filter((e) => v % e === 0);
  const good = divs(R).filter((e) => e > d).length;
  const list: Wrong[] = [
    [
      divs(R).length,
      `$n+${d}\\ge ${d + 1}$을 생각하지 않고 $${Math.abs(R)}$의 양의 약수를 모두 세었다.`,
    ],
    [
      2 * divs(R).length,
      `$n+${d}$에 음의 약수까지 넣어 $${Math.abs(R)}$의 약수를 양과 음 모두 세었다.`,
    ],
    ...(f(d) !== 0
      ? [
          [
            divs(f(d)).filter((e) => e > d).length,
            `나머지를 $n=${d}$을 넣은 값 $${f(d)}$로 구했다.`,
          ] as Wrong,
        ]
      : []),
    [
      divs(R).filter((e) => e >= d).length,
      `$n+${d}=${d}$인 경우, 곧 $n=0$도 세었다.`,
    ],
    ...(R - c !== 0
      ? [
          [
            divs(R - c).filter((e) => e > d).length,
            `조립제법의 마지막 칸에서 상수항 $${c}$를 더하지 않아 나머지를 $${R - c}$로 구했다.`,
          ] as Wrong,
        ]
      : []),
    [
      divs(R).filter((e) => e > d && e <= 10).length,
      "$n$을 $1$부터 차례로 넣다가 열 번째에서 멈추었다.",
    ],
  ];
  return {
    R,
    good,
    wrong: distinct(
      String(good),
      list.filter(([v]) => Number(v) > 0),
    ),
  };
}
const nOf = (f: P) => f.tex.replace(/x/g, "n");

const integerQuotientCount = spec({
  key: "natural-numbers-making-an-integer-quotient",
  format: "객관식",
  difficulty: "응용",
  title: "몫이 정수가 되는 자연수의 개수",
  ability: "problem_solving",
  plan: "조립제법으로 나누어 f(n)=(n+d)Q(n)+R로 고치고, n+d가 R의 약수인 자연수 n을 센다.",
  why: "다항식의 나눗셈으로 바꾼 뒤 약수의 범위를 따지는 두 단계이다.",
  concepts: [5],
  pre: [ZERO, VALUE],
  prompt: "$\\dfrac{@}{@}$의 값이 정수가 되도록 하는 자연수 $n$의 개수는?",
  args: [],
  more: {
    domain: "분자 n³+an²+bn+c의 a, b는 ±1~5, c는 ±1~9, 분모 n+d의 d는 1~4",
    when: "나머지 R은 0이 아니고 |R|은 60 이하이다. 알맞은 n이 하나 이상이다.",
    branch: "d가 |R|의 약수(n=0을 빼야 함) / 약수가 아님",
    load: "|R| 60 이하",
    each: () =>
      spread(
        grid(nonzero(5), nonzero(5), nonzero(9), span(1, 4)),
        "natural-numbers-making-an-integer-quotient",
      ),
    test: (a, b, c, d) => {
      const { R, good, wrong } = quotientCounts(a, b, c, d);
      return (
        (R === 0 && "나누어떨어짐") ||
        (Math.abs(R) > 60 && "값이 큼") ||
        (good === 0 && "알맞은 n이 없음") ||
        (wrong.length < 4 && "오답이 모자람")
      );
    },
    // 나머지와 분모가 같으면 세는 일이 같다.
    twin: (a, b, c, d) => `${Math.abs(quotientCounts(a, b, c, d).R)},${d}`,
    same: (a, b, c, d) => [`iq:${Math.abs(quotientCounts(a, b, c, d).R)},${d}`],
    count: 4,
  },
  make(a: number, b: number, c: number, d: number) {
    const F = C(1, a, b, c);
    const { R, good, wrong } = quotientCounts(a, b, c, d);
    const [Q] = F.div(X.plus(d));
    const row = synthetic([1, a, b, c], -d);
    const ok = span(1, Math.abs(R)).filter((e) => R % e === 0 && e > d);
    return signSafe(
      {
        branch:
          R % d === 0
            ? "d가 |R|의 약수(n=0을 빼야 함)"
            : "d가 |R|의 약수가 아님",
        slots: [nOf(F), nOf(X.plus(d))],
        answer: `$${good}$`,
        steps: [
          `분자를 조립제법으로 $n+${d}$로 나누면 몫의 계수는 차례로 $${row.slice(0, 3).join("$, $")}$이고 나머지는 $${R}$이다. 따라서 주어진 식은 $${nOf(Q)}${R < 0 ? "-" : "+"}\\dfrac{${Math.abs(R)}}{n+${d}}$이다.`,
          `$${nOf(Q)}$은 정수이므로 $n+${d}$가 $${R}$의 약수이어야 한다. $n$이 자연수이므로 $n+${d}\\ge ${d + 1}$이다.`,
          `$${Math.abs(R)}$의 양의 약수 가운데 $${d + 1}$ 이상인 것은 $${ok.join("$, $")}$이므로 $n$은 $${ok.map((e) => e - d).join("$, $")}$이고 개수는 $${good}$이다.`,
        ],
        wrong,
      },
      seat([a, b, c, d]),
    );
  },
  check([num, den]) {
    const f = E(String(num));
    const g = E(String(den));
    const d = int(coef(g, "n", 0));
    need(int(coef(g, "n", 1)) === 1 && d > 0);
    const R = at(f, "n", -d);
    need(R !== 0);
    const ns = range(1, Math.abs(R) + d).filter(
      (v) => at(f, "n", v) % (v + d) === 0,
    );
    return res(ns.length, R);
  },
});

/** 두 삼차식의 공통인 일차 인수 */
const commonLinearFactor = spec({
  key: "common-linear-factor-of-two-cubics",
  format: "단답형",
  difficulty: "응용",
  title: "두 삼차식에 공통인 일차 인수",
  ability: "problem_solving",
  plan: "두 식을 각각 인수정리와 조립제법으로 인수분해하여 공통인 인수를 찾는다.",
  why: "두 식을 모두 인수분해하고 견주어야 한다.",
  concepts: [1],
  pre: [ZERO, VALUE],
  prompt:
    "두 다항식 $@$, $@$에 공통인 인수 가운데 일차식이 $x+k$일 때, 정수 $k$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "공통인 근 r은 ±1~4, 남은 이차식 x²+px+q의 p는 -3~3, q는 ±1~6(두 식이 다름)",
    when: "두 이차식은 값이 0이 되는 정수가 없어 공통인 일차 인수는 하나뿐이다.",
    branch: "공통인 근이 양수 / 음수",
    load: "계수의 절댓값 30 이하",
    each: () =>
      spread(
        grid(
          nonzero(4),
          span(-3, 3),
          nonzero(6),
          span(-3, 3),
          nonzero(6),
        ).filter(([, p1, q1, p2, q2]) => p1 < p2 || (p1 === p2 && q1 < q2)),
        "common-linear-factor-of-two-cubics",
      ),
    test: (r, p1, q1, p2, q2) =>
      ((intRoot(C(1, p1, q1)) || intRoot(C(1, p2, q2))) &&
        "이차식이 더 나뉨") ||
      ((!small(X.minus(r).times(C(1, p1, q1)), 30) ||
        !small(X.minus(r).times(C(1, p2, q2)), 30)) &&
        "계수가 큼"),
    // 공통인 근 · 두 이차식이 같으면 같은 문항이다(x를 -x로 바꾼 것도).
    twin: (r, p1, q1, p2, q2) =>
      least(
        [
          r,
          ...[
            [p1, q1],
            [p2, q2],
          ]
            .map((v) => v.join(","))
            .sort(),
        ],
        [
          -r,
          ...[
            [-p1, q1],
            [-p2, q2],
          ]
            .map((v) => v.join(","))
            .sort(),
        ],
      ),
    same: (r, p1, q1, p2, q2) => [
      polyKey(X.minus(r).times(C(1, p1, q1))),
      polyKey(X.minus(r).times(C(1, p2, q2))),
    ],
    count: 4,
  },
  make(r: number, p1: number, q1: number, p2: number, q2: number) {
    const G1 = C(1, p1, q1);
    const G2 = C(1, p2, q2);
    const F1 = X.minus(r).times(G1);
    const F2 = X.minus(r).times(G2);
    return {
      branch: r > 0 ? "공통인 근이 양수" : "공통인 근이 음수",
      slots: [F1.tex, F2.tex],
      answer: `$${-r}$`,
      steps: [
        `첫째 식에 $x=${r}$을 넣으면 $0$이므로 조립제법으로 $${lin(r)}$로 나누면 $${F1.tex}=(${lin(r)})(${G1.tex})$이다.`,
        `둘째 식에 $x=${r}$을 넣으면 $0$이므로 같은 방법으로 $${F2.tex}=(${lin(r)})(${G2.tex})$이다.`,
        `$${G1.tex}$와 $${G2.tex}$는 값이 $0$이 되는 정수가 없으므로 두 식에서 값이 $0$이 되는 정수는 모두 $${r}$ 하나뿐이다. $k$가 정수이면 $x+k$가 두 식의 인수일 때 $x=-k$에서 두 식의 값이 $0$이므로 $-k=${r}$이다. 따라서 공통인 일차 인수는 $${lin(r)}$이고 $k=${-r}$이다.`,
      ],
    };
  },
  check([f1, f2]) {
    const [a, b] = [E(String(f1)), E(String(f2))];
    const r = only(rootsOf(a).filter((v) => rootsOf(b).includes(v)));
    need(rootsOf(a).length === 1 && rootsOf(b).length === 1);
    return res(
      -r,
      divide(a, E(`x-(${r})`))[0],
      divide(b, E(`x-(${r})`))[0],
      eq("k", -r),
    );
  },
});

/**
 * 부피가 (x+α)(x+β)(x+γ)인 직육면체의 가장 넓은 면의 넓이. HC10113 검토: 모서리의 합은 4(3x+α+β+γ)라 x²의 계수만
 * 읽어도 답이 나와 인수분해가 필요 없었다. 가장 넓은 면은 세 길이를 알아야 고를 수 있다.
 */
const boxEdgeSum = spec({
  key: "box-edges-from-a-cubic-volume",
  format: "단답형",
  difficulty: "응용",
  title: "부피의 식을 인수분해하여 구하는 가장 넓은 면의 넓이",
  ability: "problem_solving",
  plan: "부피의 식을 세 일차식의 곱으로 인수분해하고, 주어진 x에서 세 모서리의 길이를 구해 가장 긴 두 모서리로 이루어진 면의 넓이를 구한다.",
  why: "인수분해한 결과를 도형의 길이로 읽는 두 단계이다.",
  concepts: [1, 5],
  pre: [ZERO, VALUE],
  prompt:
    "부피가 $@$인 직육면체의 세 모서리의 길이가 모두 $x$의 계수가 $1$이고 상수항이 정수인 $x$에 대한 일차식이다. $x=@$일 때, 이 직육면체의 면 가운데 넓이가 가장 큰 면의 넓이를 구하시오.",
  args: [],
  more: {
    domain: "세 일차식 x+α, x+β, x+γ의 α<β<γ는 -4~6, x는 5~12",
    when: "x에서 세 길이가 모두 양수이다.",
    branch: "상수항이 음수인 모서리가 있음 / 없음",
    load: "부피의 계수의 절댓값 60 이하",
    each: () =>
      spread(
        grid(nonzero(6), nonzero(6), nonzero(6), span(5, 12)).filter(
          ([a, b, c]) => a < b && b < c && a >= -4,
        ),
        "box-edges-from-a-cubic-volume",
      ),
    test: (a, b, c, k) => {
      const V = X.plus(a).times(X.plus(b)).times(X.plus(c));
      return (
        (k + a <= 0 && "길이가 양수가 아님") || (!small(V, 60) && "계수가 큼")
      );
    },
    // x만 다른 것은 같은 인수분해이다.
    twin: (a, b, c) => `${a},${b},${c}`,
    same: (a, b, c) => [polyKey(X.plus(a).times(X.plus(b)).times(X.plus(c)))],
    count: 4,
  },
  make(a: number, b: number, c: number, k: number) {
    const V = X.plus(a).times(X.plus(b)).times(X.plus(c));
    const lens = [k + a, k + b, k + c];
    const total = lens[1] * lens[2];
    const r = -a;
    const [Q] = V.div(X.minus(r));
    return {
      branch:
        a < 0
          ? "상수항이 음수인 모서리가 있음"
          : "상수항이 음수인 모서리가 없음",
      slots: [V.tex, k],
      answer: `$${total}$`,
      steps: [
        `$x=${r}$을 넣으면 부피의 식이 $0$이 되므로 $${lin(r)}$이 인수이고, 조립제법으로 나누면 몫은 $${Q.tex}$이다.`,
        `$${Q.tex}=(${X.plus(b).tex})(${X.plus(c).tex})$이므로 부피의 식은 $(${X.plus(a).tex})(${X.plus(b).tex})(${X.plus(c).tex})$이고, 세 모서리의 길이는 $${X.plus(a).tex}$, $${X.plus(b).tex}$, $${X.plus(c).tex}$이다.`,
        `$x=${k}$일 때 세 모서리의 길이는 $${lens.join("$, $")}$이다. 직육면체의 면은 두 모서리로 이루어진 직사각형이므로 가장 넓은 면은 긴 두 모서리 $${lens[2]}$, $${lens[1]}$로 이루어지고, 넓이는 $${lens[2]}\\times ${lens[1]}=${total}$이다.`,
      ],
    };
  },
  check([text, k0]) {
    const f = E(String(text));
    const k = int(String(k0));
    const rs = rootsOf(f);
    need(rs.length === 3 && rs.every((v) => k - v > 0));
    const ls = rs.map((v) => k - v).sort((u, v) => u - v);
    return res(ls[1] * ls[2], ...ls);
  },
});

/** xy+ax+by=c ⇔ (x+b)(y+a)=c+ab */
function xyPairs(a: number, b: number, N: number) {
  const out: [number, number][] = [];
  for (const d of span(-Math.abs(N), Math.abs(N))) {
    if (!d || N % d) continue;
    const [x, y] = [d - b, N / d - a];
    if (x >= 1 && y >= 1) out.push([x, y]);
  }
  return out.sort((u, v) => u[0] - v[0]);
}
const xyLinear = spec({
  key: "natural-pairs-of-xy-plus-linear",
  format: "서술형",
  difficulty: "응용",
  title: "xy와 일차항이 있는 등식의 자연수 해",
  ability: "reasoning",
  plan: "좌변에 상수를 더해 (x+b)(y+a)로 묶고, 두 인수의 범위를 정해 약수의 짝을 찾는다.",
  why: "두 일차식의 곱으로 고친 뒤 범위로 약수의 짝을 가려야 한다.",
  concepts: [5],
  pre: [ARRANGE, ZERO],
  prompt:
    "등식 $@$를 만족시키는 자연수 $x$, $y$의 순서쌍 $(x, y)$를 모두 구하시오. 그 과정도 서술하시오.",
  args: [],
  more: {
    domain: "xy+ax+by=c에서 a, b는 ±1~4, (x+b)(y+a)=N의 N은 ±2~36(N≠0)",
    when: "알맞은 순서쌍이 둘 이상 여섯 이하이다. c는 0이 아니다.",
    branch: "음의 약수의 짝에서도 해가 나옴 / 양의 약수의 짝에서만 해가 나옴",
    load: "순서쌍 여섯 이하",
    each: () =>
      spread(
        grid(nonzero(4), nonzero(4), [...span(-36, -2), ...span(2, 36)]),
        "natural-pairs-of-xy-plus-linear",
      ),
    test: (a, b, N) => {
      const got = xyPairs(a, b, N);
      return (
        (N - a * b === 0 && "c가 0") ||
        ((got.length < 2 || got.length > 6) && "순서쌍의 수가 맞지 않음")
      );
    },
    // x와 y를 맞바꾼 것은 같은 문항이다.
    twin: (a, b, N) => least([a, b, N], [b, a, N]),
    same: (a, b, N) => [`xy:${least([a, b, N], [b, a, N])}`],
    count: 4,
  },
  make(a: number, b: number, N: number) {
    const c = N - a * b;
    const pairs = xyPairs(a, b, N);
    const neg = pairs.some(([x]) => x + b < 0);
    const L = X.times(Y).plus(X.times(a)).plus(Y.times(b));
    const list = pairs.map(([x, y]) => `$(${x}, ${y})$`).join(", ");
    const facts = pairs.map(([x, y]) => `(${x + b}, ${y + a})`).join(", ");
    return {
      branch: neg
        ? "음의 약수의 짝에서도 해가 나옴"
        : "양의 약수의 짝에서만 해가 나옴",
      slots: [`${L.tex}=${c}`],
      answer: list,
      steps: [
        "좌변이 두 일차식의 곱이 되도록 양변에 같은 수를 더한다.",
        [
          `양변에 $${a * b}$를 더하면 $xy${sgn(a)}x${sgn(b)}y${sgn(a * b)}=${N}$이고, 좌변은 $(${X.plus(b).tex})(${Y.plus(a).tex})$이므로 $(${X.plus(b).tex})(${Y.plus(a).tex})=${N}$이다.`,
          "좌변을 두 일차식의 곱으로 바르게 고쳤다.",
          `$x$에 대하여 정리하여 $x=\\dfrac{${c}${sgn(-b)}y}{y${sgn(a)}}$로 놓고, 분자를 분모로 나누어 $y${sgn(a)}$가 $${N}$의 약수인 경우를 찾아도 된다.`,
          `$(${X.plus(a).tex})(${Y.plus(b).tex})$로 짝을 바꾸어 묶었다.`,
        ],
        [
          `$x$, $y$가 자연수이므로 $${X.plus(b).tex}\\ge ${1 + b}$, $${Y.plus(a).tex}\\ge ${1 + a}$이다. 곱이 $${N}$인 정수의 짝 가운데 이 범위에 드는 $(${X.plus(b).tex}, ${Y.plus(a).tex})$는 ${facts.replace(/\(/g, "$(").replace(/\)/g, ")$")}이다.`,
          "두 인수의 범위를 정했으나 그 범위에 드는 약수의 짝 가운데 일부를 빠뜨렸다.",
          `곱이 $${N}$인 정수의 짝을 모두 넣어 $x$, $y$가 자연수인 것만 남겨도 된다.`,
          neg
            ? `두 인수를 양수로만 보아 음수인 약수의 짝을 빠뜨렸다.`
            : `두 인수가 모두 양수라고만 보고 각 인수의 아래쪽 범위 $${1 + b}$, $${1 + a}$를 따지지 않았다.`,
        ],
        [
          `각 짝에서 $x$, $y$를 구하면 ${list}이고 모두 $${pairs.length}$개이다.`,
          "짝에서 순서쌍을 구했으나 한 짝에서 $x$나 $y$를 잘못 구했다.",
          "구한 순서쌍을 처음 등식에 넣어 성립하는지 확인해도 된다.",
          `각 짝에서 $x$를 구할 때 $${b}$를 빼야 할 것을 더하였다.`,
        ],
        `따라서 구하는 순서쌍은 ${list}이다.`,
      ],
    };
  },
  check([text]) {
    const [lhs, rhs] = String(text).split("=");
    const f = E(lhs);
    const c = int(rhs);
    const a = int(coef(coef(f, "y", 0), "x", 1));
    const b = int(coef(coef(f, "x", 0), "y", 1));
    need(int(coef(coef(f, "x", 1), "y", 1)) === 1);
    const got: [number, number][] = [];
    for (const x of range(1, 80))
      for (const y of range(1, 80))
        if (x * y + a * x + b * y === c) got.push([x, y]);
    need(got.length >= 2);
    return res(
      got.map(([x, y]) => `$(${x}, ${y})$`).join(", "),
      [c + a * b],
      [c + a * b],
      [got.length],
    );
  },
});

/* ── 심화하 ───────────────────────────────────────────────────────────── */

/** f(x)=x³+(p-r)x²+(k-pr)x-rk=(x-r)(x²+px+k) — k에 대하여 정리하면 x-r이 늘 인수이다. */
const kTerm = (c: number) => (c === 1 ? "+k" : c === -1 ? "-k" : `${sgn(c)}k`);
const withK = (r: number, p: number) =>
  `x^3${p - r ? `${p - r === 1 ? "+" : p - r === -1 ? "-" : sgn(p - r)}x^2` : ""}+(k${sgn(-p * r)})x${kTerm(-r)}`;
/** k의 값과 관계없는 다항식의 열쇠 */
const kfKey = (r: number, p: number) => `kf:${least([r, p], [-r, -p])}`;
/** 정수 근이 겹치는(같은 인수가 두 번 나오는) k — 검산용 */
function doubleKs(f: Sum, lo: number, hi: number) {
  return range(lo, hi).filter((v) => {
    const g = put(f, "k", v);
    return rootsOf(g).some((t) => {
      const [h] = divide(g, E(`x-(${t})`));
      return at(h, "x", t) === 0;
    });
  });
}
function doubleWrongs(r: number, p: number) {
  const k1 = -r * (r + p);
  const k2 = (p * p) / 4;
  const list: Wrong[] = [
    [k1, `$x^2${sgn(p)}x+k$가 완전제곱식이 되는 경우를 빠뜨렸다.`],
    [k2, `$${lin(r)}$이 한 번 더 인수가 되는 경우를 빠뜨렸다.`],
    [
      -r * (r - p) + k2,
      `$x=${r}$을 $x^2${sgn(p)}x+k$에 넣을 때 $${p}x$의 부호를 반대로 보아 $k=${-r * (r - p)}$로 구했다.`,
    ],
    [
      k1 - k2,
      `완전제곱식이 되는 조건을 $k=-\\left(\\dfrac{${p}}{2}\\right)^2$으로 놓았다.`,
    ],
    [
      k1 + k2 * 2,
      `완전제곱식이 되는 조건을 $k=\\dfrac{${w(p)}^2}{2}$로 놓았다.`,
    ],
  ];
  return { k1, k2, wrong: distinct(String(k1 + k2), list) };
}

const doubleFactorConstants = spec({
  key: "constants-giving-a-squared-factor",
  format: "객관식",
  difficulty: "심화하",
  title: "같은 인수가 두 번 나오게 하는 상수",
  ability: "reasoning",
  plan: "k에 대하여 정리하여 (x-r)(x²+px+k)로 인수분해하고, 같은 인수가 두 번 나오는 두 경우를 나누어 k를 구한다.",
  why: "문자 k로 정리하는 인수분해 뒤에 «이미 있는 인수가 또 나옴»과 «이차식이 완전제곱식»의 두 경우를 모두 따져야 한다.",
  concepts: [1, 2],
  pre: [ARRANGE, ZERO],
  prompt:
    "다항식 $@$가 $(x-\\alpha)^2$ 꼴의 인수를 갖도록 하는 모든 상수 $k$의 값의 합은? (단, $\\alpha$는 상수이다.)",
  args: [],
  more: {
    domain: "r은 ±1~3, p는 ±2, ±4, ±6",
    when: "두 경우의 k가 다르다(같으면 세 번 겹치는 인수라 값이 하나). 실제로 그렇게 계산한 오답이 넷 이상이다.",
    branch: "이미 있는 인수가 또 나오는 k가 음수 / 양수",
    load: "k의 절댓값 30 이하",
    each: () =>
      spread(
        grid(nonzero(3), [2, 4, 6, -2, -4, -6]),
        "constants-giving-a-squared-factor",
      ),
    test: (r, p) => {
      const { k1, k2, wrong } = doubleWrongs(r, p);
      return (
        (k1 === k2 && "두 경우가 같음") ||
        (Math.abs(k1) > 30 && "값이 큼") ||
        (wrong.length < 4 && "오답이 모자람") ||
        // p=r이면 x²의 항이 없어, 상수항의 부호만 바꾼 식(x를 -x로 바꾼 식)도 답이 같다.
        (p === r && "상수항의 부호를 바꾸어도 답이 같음")
      );
    },
    twin: (r, p) => least([r, p], [-r, -p]),
    same: (r, p) => [kfKey(r, p)],
    count: 4,
  },
  make(r: number, p: number) {
    const { k1, k2, wrong } = doubleWrongs(r, p);
    const half = p / 2;
    return signSafe(
      {
        branch:
          k1 < 0
            ? "이미 있는 인수가 또 나오는 k가 음수"
            : "이미 있는 인수가 또 나오는 k가 양수",
        slots: [withK(r, p)],
        answer: `$${k1 + k2}$`,
        steps: [
          `$k$에 대하여 정리하면 $${C(1, p - r, -p * r, 0).tex}+k(${lin(r)})$이고, $${C(1, p - r, -p * r, 0).tex}=x(${lin(r)})(${X.plus(p).tex})$이므로 주어진 식은 $(${lin(r)})(x^2${sgn(p)}x+k)$이다.`,
          `$(x-\\alpha)^2$ 꼴의 인수가 생기려면 이차식 $x^2${sgn(p)}x+k$가 남은 일차식 $${lin(r)}$을 인수로 갖거나, 스스로 완전제곱식이어야 한다. $x^2${sgn(p)}x+k$가 $${lin(r)}$을 인수로 가지면 $${r * r}${sgn(p * r)}+k=0$이므로 $k=${k1}$이다.`,
          `$x^2${sgn(p)}x+k$가 완전제곱식이면 $(x${sgn(half)})^2$이므로 $k=${k2}$이다.`,
          `두 값은 서로 다르므로 구하는 합은 $${k1}${sgn(k2)}=${k1 + k2}$이다.`,
        ],
        wrong,
      },
      seat([r, p]),
    );
  },
  check([text]) {
    const f = E(String(text));
    const ks = doubleKs(f, -40, 40);
    need(ks.length === 2);
    return res(ks[0] + ks[1], ...ks);
  },
});

/** (x-r)(x²+px+k)가 세 일차식으로 나뉘는 정수 k의 개수 */
function splitKs(p: number, M: number) {
  return [...new Set(span(-40, 40).map((u) => -u * u - p * u))]
    .filter((k) => Math.abs(k) <= M)
    .sort((a, b) => a - b);
}
const threeLinearKs = spec({
  key: "constants-splitting-into-three-linear-factors",
  format: "단답형",
  difficulty: "심화하",
  title: "세 일차식으로 인수분해되게 하는 정수의 개수",
  ability: "reasoning",
  plan: "k에 대하여 정리하여 (x-r)(x²+px+k)로 고치고, x²+px+k가 두 정수 u, v(u+v=-p)로 나뉘는 k=uv를 겹치지 않게 센다.",
  why: "인수분해한 뒤 남은 이차식이 나뉘는 조건을 두 수의 합과 곱으로 바꾸고, 같은 곱을 두 번 세지 않아야 한다.",
  concepts: [1, 2],
  pre: [ARRANGE, CROSS],
  prompt:
    "다항식 $@$가 $x$의 계수가 $1$이고 상수항이 정수인 세 일차식의 곱으로 인수분해되도록 하는 정수 $k$ 가운데 절댓값이 $@$ 이하인 것의 개수를 구하시오.",
  args: [],
  more: {
    domain: "r은 ±1~3, p는 ±1~7, 절댓값의 상한 M은 8~40",
    when: "알맞은 k가 넷 이상이다. 상한을 하나 늘리면 개수가 바뀐다(상한이 답을 정하는 조건이 되게).",
    branch: "p가 짝수(두 수가 같은 경우가 있음) / 홀수",
    load: "k의 개수 15 이하",
    each: () =>
      spread(
        grid(nonzero(3), nonzero(7), span(8, 40)),
        "constants-splitting-into-three-linear-factors",
      ),
    test: (_r, p, M) => {
      const ks = splitKs(p, M);
      return (
        (ks.length < 4 && "개수가 적음") ||
        (ks.length > 15 && "개수가 많음") ||
        (splitKs(p, M + 1).length === ks.length && "상한을 늘려도 개수가 같음")
      );
    },
    // 개수는 p의 크기와 M만으로 정해진다.
    twin: (_r, p, M) => `${Math.abs(p)},${M}`,
    same: (r, p) => [kfKey(r, p)],
    count: 4,
  },
  make(r: number, p: number, M: number) {
    const ks = splitKs(p, M);
    const pairs = ks.map((k) => {
      const u = span(-40, 40).find((v) => -v * v - p * v === k)!;
      const [a, b] = [u, -p - u].sort((s, t) => s - t);
      return { k, a, b };
    });
    return {
      branch: p % 2 === 0 ? "p가 짝수(두 수가 같은 경우가 있음)" : "p가 홀수",
      slots: [withK(r, p), M],
      answer: `$${ks.length}$`,
      steps: [
        `$k$에 대하여 정리하면 $${C(1, p - r, -p * r, 0).tex}+k(${lin(r)})=x(${lin(r)})(${X.plus(p).tex})+k(${lin(r)})$이므로 주어진 식은 $(${lin(r)})(x^2${sgn(p)}x+k)$이다.`,
        `$x^2${sgn(p)}x+k$가 $(x-u)(x-v)$로 나뉘려면 정수 $u$, $v$가 $u+v=${-p}$, $uv=k$이어야 한다. $u$와 $v$를 맞바꾸어도 $k$는 같으므로 $u\\le v$인 짝만 본다.`,
        `$v=${-p}-u$이므로 $k=u(${-p}-u)$이고, $u$가 $${p % 2 ? `${p > 0 ? "-" : ""}\\dfrac{${Math.abs(p)}}{2}` : -p / 2}$에서 멀어질수록 $k$가 작아진다. $|k|\\le ${M}$인 짝은 ${pairs.map(({ a, b, k }) => `$(${a}, ${b})$에서 $k=${k}$`).join(", ")}이다.`,
        `따라서 구하는 $k$의 개수는 $${ks.length}$이다.`,
      ],
    };
  },
  check([text, M0]) {
    const f = E(String(text));
    const M = int(String(M0));
    const r = only(rootsOf(coef(f, "k", 1)));
    const ks = range(-M, M).filter((v) => {
      const g = put(f, "k", v);
      const [h, left] = divide(g, E(`x-(${r})`));
      return left.size === 0 && rootsOf(h).length > 0;
    });
    return res(ks.length, eq("k", ks[0]));
  },
});

/** f(n)=(n-r)(n²+pn+q)가 소수인 자연수 n */
function primeNs(r: number, p: number, q: number) {
  const B = (n: number) => n * n + p * n + q;
  const isP = (v: number) =>
    v > 1 && span(2, Math.floor(Math.sqrt(v))).every((d) => v % d);
  const one = span(1, 40).filter((n) => B(n) === 1);
  const all = span(1, 60).filter((n) => isP((n - r) * B(n)));
  return { B, one, all, isP };
}
const primeValuesOfCubic = spec({
  key: "natural-numbers-making-a-cubic-prime",
  format: "서술형",
  difficulty: "심화하",
  title: "삼차식의 값이 소수가 되는 자연수",
  ability: "reasoning",
  plan: "인수정리로 (n-r)(n²+pn+q)로 인수분해하고, 소수가 두 자연수의 곱이면 하나가 1인 것을 써서 경우를 나눈다.",
  why: "인수분해 뒤에 두 인수의 부호와 «어느 인수가 1인가»의 두 경우를 따져야 한다.",
  concepts: [1, 5],
  pre: [ZERO, VALUE],
  prompt:
    "$@$의 값이 소수가 되도록 하는 자연수 $n$의 값을 모두 구하시오. 그 과정도 서술하시오.",
  args: [],
  more: {
    domain: "r은 1~4, 이차식 n²+pn+q의 p는 -4~3, q는 1~9",
    when: "자연수 n에서 n²+pn+q≥1이다. 알맞은 n이 하나 이상이다.",
    branch: "이차식이 1이 되는 자연수가 있음 / 없음",
    load: "계수의 절댓값 40 이하",
    each: () =>
      spread(
        grid(span(1, 4), span(-4, 3), span(1, 9)),
        "natural-numbers-making-a-cubic-prime",
      ),
    test: (r, p, q) => {
      const { B, all } = primeNs(r, p, q);
      const f = X.minus(r).times(C(1, p, q));
      return (
        (span(1, 40).some((n) => B(n) < 1) && "이차식이 1보다 작아짐") ||
        (intRoot(C(1, p, q)) && "이차식이 더 나뉨") ||
        (!all.length && "알맞은 n이 없음") ||
        (!small(f, 40) && "계수가 큼")
      );
    },
    twin: (r, p, q) => `${r},${p},${q}`,
    same: (r, p, q) => [polyKey(X.minus(r).times(C(1, p, q)))],
    count: 4,
  },
  make(r: number, p: number, q: number) {
    const { B, one, all, isP } = primeNs(r, p, q);
    const G = C(1, p, q);
    const F = X.minus(r).times(G);
    const nG = nOf(G);
    const b1 = B(r + 1);
    const ans = all.map((n) => `$n=${n}$`).join(", ");
    // HC10113 검토: 값이 하나뿐인데 «이 가운데 소수인 것은 없다»로 여럿처럼 썼다.
    const good = one.filter((n) => isP(n - r));
    const oneText = !one.length
      ? `$${nG}=1$인 자연수는 없다.`
      : one.length === 1
        ? `$${nG}=1$인 자연수는 $n=${one[0]}$이고, 이때 $n${sgn(-r)}=${one[0] - r}$이므로 소수${good.length ? "이다" : "가 아니다"}.`
        : `$${nG}=1$인 자연수는 $${one.join("$, $")}$이고, 이때 $n${sgn(-r)}$의 값은 차례로 $${one.map((n) => n - r).join("$, $")}$이다. ${
            good.length
              ? `이 가운데 소수가 되는 것은 ${good.map((n) => `$n=${n}$`).join(", ")}일 때이다.`
              : "어느 값도 소수가 아니다."
          }`;
    // 자연수에서 이차식의 가장 작은 값(꼭짓점에 가장 가까운 자연수)
    const low = span(1, 40).reduce((m, n) => (B(n) < B(m) ? n : m), 1);
    return {
      branch: one.length
        ? "이차식이 1이 되는 자연수가 있음"
        : "이차식이 1이 되는 자연수가 없음",
      slots: [nOf(F)],
      answer: ans,
      steps: [
        `$n=${r}$을 넣으면 $0$이 되므로 $n${sgn(-r)}$이 인수이다.`,
        [
          `조립제법으로 나누면 몫은 $${nG}$이므로 주어진 식은 $(n${sgn(-r)})(${nG})$이다.`,
          `$n${sgn(-r)}$이 인수임은 찾았으나 몫의 계수를 잘못 구했다.`,
          `직접 나누거나, 몫을 $n^2+an+b$로 놓고 $(n${sgn(-r)})(n^2+an+b)$를 전개하여 계수를 견주어도 된다.`,
          `$n=${-r}$을 넣어 인수를 $n${sgn(r)}$로 보았다.`,
        ],
        [
          `$${nG}=${squareForm(p, q, "n")}$이므로 이 값은 $n$이 $${halfOf(p)}$에 가까울수록 작고, 자연수 $n$에서 가장 작은 값은 $n=${low}$일 때의 $${B(low)}$이다. 따라서 자연수 $n$에서 $${nG}\\ge ${B(low)}$이므로, 주어진 식의 값이 양수이려면 $n${sgn(-r)}\\ge 1$이어야 한다. 소수는 $1$과 자기 자신의 곱으로만 나타나므로 두 인수 가운데 하나가 $1$이다.`,
          `두 인수 가운데 하나가 $1$이어야 함은 밝혔으나 $${nG}$가 늘 양수인 까닭이나 $n${sgn(-r)}$의 부호를 따지지 않았다.`,
          `$n=1$부터 차례로 넣어 값을 구하고, $n${sgn(-r)}$과 $${nG}$가 모두 $2$ 이상이면 소수가 아님을 써서 확인해도 된다.`,
          `$n${sgn(-r)}=1$인 경우만 보고 $${nG}=1$인 경우를 따지지 않았다.`,
        ],
        [
          `$n${sgn(-r)}=1$이면 $n=${r + 1}$이고, 이때 $${nG}=${b1}$이므로 소수${isP(b1) ? "이다" : "가 아니다"}. ${oneText}`,
          "두 경우를 나누었으나 한 경우에서 다른 인수가 소수인지 판단을 잘못했다.",
          "구한 $n$을 처음 식에 넣어 값이 소수인지 확인해도 된다.",
          "두 인수 가운데 하나가 $1$일 때 다른 인수가 소수인지 확인하지 않았다.",
        ],
        `따라서 구하는 자연수는 ${ans}이다.`,
      ],
    };
  },
  check([text]) {
    const f = E(String(text));
    const isP = (v: number) =>
      v > 1 && range(2, Math.floor(Math.sqrt(v))).every((d) => v % d !== 0);
    const ns = range(1, 80).filter((v) => isP(at(f, "n", v)));
    need(ns.length >= 1);
    const r = only(range(-20, 20).filter((v) => at(f, "n", v) === 0));
    return res(
      ns.map((v) => `$n=${v}$`).join(", "),
      [divide(f, E(`n-(${r})`), "n")[0]],
      [E(`n-(${r})`)],
      [r + 1],
    );
  },
});

/* ── 심화중 ───────────────────────────────────────────────────────────── */

/** f(x)=(x-r)(x²+px+k)와 g(x)=(x-s)(x-t)가 공통인 일차 인수를 갖는 k */
function sharedWrongs(r: number, p: number, s: number, t: number) {
  const k = (v: number, q = p) => -v * (v + q);
  const list: Wrong[] = [
    [k(s), `$${lin(t)}$이 공통인수가 되는 경우를 빠뜨렸다.`],
    [k(t), `$${lin(s)}$이 공통인수가 되는 경우를 빠뜨렸다.`],
    [k(-s) + k(-t), `$g(x)$를 $(${lin(-s)})(${lin(-t)})$로 잘못 인수분해했다.`],
    [
      k(s, -p) + k(t, -p),
      `$x^2${sgn(p)}x+k$에 수를 넣을 때 $${p}x$의 부호를 반대로 보았다.`,
    ],
    [
      k(s) + k(t) + k(r),
      `$${lin(r)}$도 공통인수가 된다고 보아 $x^2${sgn(p)}x+k$가 $${lin(r)}$을 인수로 갖는 $k=${k(r)}$까지 더했다.`,
    ],
  ];
  return { ks: k(s), kt: k(t), wrong: distinct(String(k(s) + k(t)), list) };
}
const sharedFactorConstants = spec({
  key: "constants-giving-a-shared-linear-factor",
  format: "객관식",
  // HC10113 검토: 같은 차시의 심화하 «같은 인수가 두 번 나오게 하는 상수»와 생각의 걸음이 같다.
  difficulty: "심화하",
  title: "두 다항식이 공통인 일차 인수를 갖게 하는 상수",
  ability: "reasoning",
  plan: "k에 대하여 정리하여 f(x)=(x-r)(x²+px+k)로 고치고, g(x)의 두 인수가 각각 x²+px+k의 인수가 되는 경우로 나눈다.",
  why: "k를 품은 식의 인수분해, 다른 식의 인수분해, 그리고 공통인수의 두 경우를 이어 따져야 한다.",
  concepts: [1, 2],
  pre: [ARRANGE, ZERO],
  prompt:
    "두 다항식 $f(x)=@$, $g(x)=@$가 $x$의 계수가 $1$인 일차식을 공통인 인수로 갖도록 하는 모든 상수 $k$의 값의 합은?",
  args: [],
  more: {
    domain: "r은 ±1~3, p는 ±1~5, g(x)=(x-s)(x-t)의 s<t는 ±1~5(r이 아님)",
    when: "g(r)≠0이어서 x-r은 공통인수가 아니다. 두 경우의 k가 다르다. 실제로 그렇게 계산한 오답이 넷 이상이다.",
    branch: "두 경우의 k의 부호가 같음 / 다름",
    load: "k의 절댓값 40 이하",
    each: () =>
      spread(
        grid(nonzero(3), nonzero(5), nonzero(5), nonzero(5)).filter(
          ([r, , s, t]) => s < t && s !== r && t !== r,
        ),
        "constants-giving-a-shared-linear-factor",
      ),
    test: (r, p, s, t) => {
      const { ks, kt, wrong } = sharedWrongs(r, p, s, t);
      return (
        (ks === kt && "두 경우가 같음") ||
        (Math.max(Math.abs(ks), Math.abs(kt)) > 40 && "값이 큼") ||
        (ks + kt === 0 && "답이 0") ||
        (wrong.length < 4 && "오답이 모자람")
      );
    },
    twin: (r, p, s, t) => least([r, p, s, t], [-r, -p, -t, -s]),
    same: (r, p) => [kfKey(r, p)],
    count: 4,
  },
  make(r: number, p: number, s: number, t: number) {
    const { ks, kt, wrong } = sharedWrongs(r, p, s, t);
    const G = X.minus(s).times(X.minus(t));
    return signSafe(
      {
        branch:
          ks * kt > 0
            ? "두 경우의 k의 부호가 같음"
            : "두 경우의 k의 부호가 다름",
        slots: [withK(r, p), G.tex],
        answer: `$${ks + kt}$`,
        steps: [
          `$f(x)$를 $k$에 대하여 정리하면 $${C(1, p - r, -p * r, 0).tex}+k(${lin(r)})=x(${lin(r)})(${X.plus(p).tex})+k(${lin(r)})$이므로 $f(x)=(${lin(r)})(x^2${sgn(p)}x+k)$이다.`,
          `$g(x)=(${lin(s)})(${lin(t)})$이고 $g(${r})\\ne 0$이므로 $${lin(r)}$은 공통인수가 아니다. 공통인수는 $${lin(s)}$ 또는 $${lin(t)}$이고, 그것이 $x^2${sgn(p)}x+k$의 인수이어야 한다.`,
          `$${lin(s)}$이면 $${s * s}${sgn(p * s)}+k=0$에서 $k=${ks}$이고, $${lin(t)}$이면 $${t * t}${sgn(p * t)}+k=0$에서 $k=${kt}$이다.`,
          `따라서 구하는 합은 $${ks}${sgn(kt)}=${ks + kt}$이다.`,
        ],
        wrong,
      },
      seat([r, p, s, t]),
    );
  },
  check([ftext, gtext]) {
    const f = E(String(ftext));
    const g = E(String(gtext));
    const gs = rootsOf(g);
    const ks = range(-60, 60).filter((v) => {
      const fk = put(f, "k", v);
      return gs.some((t) => at(fk, "x", t) === 0);
    });
    need(ks.length === 2);
    return res(ks[0] + ks[1], ...ks);
  },
});

/** a≤b≤c 자연수, a+b+c=s, (a+b)(b+c)(c+a)=V → abc (순서를 뺀 세 수) */
function sumProductTriples(s: number, V: number) {
  const out: number[][] = [];
  for (const a of span(1, s))
    for (const b of span(a, s))
      for (const c of span(b, s))
        if (a + b + c === s && (a + b) * (b + c) * (c + a) === V)
          out.push([a, b, c]);
  return out;
}
/** 소인수분해의 글 `2^4\times 3^2\times 13` */
function factorTex(V: number) {
  const out: string[] = [];
  let m = V;
  for (let p = 2; p <= m; p++) {
    let e = 0;
    while (m % p === 0) {
      m /= p;
      e++;
    }
    if (e) out.push(e === 1 ? `${p}` : `${p}^${e}`);
  }
  return out.join("\\times ");
}
/**
 * 재검토 119~122: 세 수를 좁히는 까닭. A, B, C는 모두 s-1 이하이고, V의 가장 큰 소인수 p의 배수가 하나 있다. 그 배수
 * X마다 나머지 둘을 «곱 V/X, 합 2s-X»인 두 자연수로 찾고, s-1을 넘으면 버린다.
 */
function narrowTriples(s: number, V: number) {
  let p = 1;
  for (let d = 2; d <= V; d++)
    if (V % d === 0 && span(2, d - 1).every((e) => d % e)) p = d;
  const cands = span(1, s - 1).filter((X) => X % p === 0 && V % X === 0);
  const cases = cands.map((X) => {
    const [P0, Q0] = [V / X, 2 * s - X];
    const pairs = span(1, Q0)
      .filter((m) => m * 2 >= Q0 && m * (Q0 - m) === P0)
      .map((m) => [m, Q0 - m]);
    const fit = pairs.filter(([m]) => m <= s - 1);
    return { X, P0, Q0, pairs, fit };
  });
  return { p, cands, cases };
}
const pairSumsToProduct = spec({
  key: "product-of-three-from-sum-and-pair-sums",
  format: "단답형",
  // HC10113 검토: 같은 차시의 심화하와 생각의 걸음이 같다. 쓰이지 않던 조건 a<b<c를 뺐다.
  difficulty: "심화하",
  title: "합과 두 수씩의 합의 곱으로 정하는 세 수의 곱",
  ability: "reasoning",
  plan: "a+b=s-c처럼 바꾸어 (s-a)(s-b)(s-c)=V로 놓고, 합이 2s인 V의 세 약수를 찾아 a, b, c를 정한다.",
  why: "돌려 쓴 식을 합으로 바꾸고, 약수의 조합을 크기와 합의 조건으로 줄여야 한다.",
  concepts: [3, 5],
  pre: [ARRANGE, VALUE],
  prompt:
    "세 자연수 $a$, $b$, $c$가 $a+b+c=@$, $(a+b)(b+c)(c+a)=@$를 만족시킬 때, $abc$의 값을 구하시오.",
  args: [],
  more: {
    domain: "세 자연수 a<b<c는 1~20",
    when: "조건을 만족시키는 세 수가 하나뿐이다.",
    branch: "큰 소인수의 배수인 후보가 둘 / 셋",
    load: "곱 V 5,000 이하, 후보 셋 이하",
    each: () =>
      spread(
        grid(span(1, 20), span(1, 20), span(1, 20)).filter(
          ([a, b, c]) => a < b && b < c,
        ),
        "product-of-three-from-sum-and-pair-sums",
        // 재검토가 바르다고 본 두 문항((15, 8, 7)과 (16, 9, 7)이 걸러지는 수)은 그대로 둔다.
      ).sort(
        (u, v) =>
          Number(["1,5,9", "2,4,10"].includes(v.join(","))) -
          Number(["1,5,9", "2,4,10"].includes(u.join(","))),
      ),
    test: (a, b, c) => {
      const s = a + b + c;
      const V = (a + b) * (b + c) * (c + a);
      const { p, cands, cases } = narrowTriples(s, V);
      return (
        (V > 5000 && "값이 큼") ||
        (sumProductTriples(s, V).length !== 1 && "세 수가 하나가 아님") ||
        // 재검토 119 · 121: 범위(s-1 이하)가 아무것도 거르지 않으면 심화하에 못 미친다.
        (p < 5 && "큰 소인수가 작아 후보가 많음") ||
        ((cands.length < 2 || cands.length > 3) && "후보가 둘이나 셋이 아님") ||
        (!cases.some((c) => c.pairs.length > c.fit.length) &&
          "범위가 거르는 짝이 없음") ||
        (cases.filter((c) => c.fit.length).length !== 1 &&
          "남는 후보가 하나가 아님")
      );
    },
    twin: (a, b, c) => `${a},${b},${c}`,
    // 같은 세 수(배수 포함)를 «두 수씩의 합의 곱» 유형과 다시 쓰지 않는다.
    same: (a, b, c) => {
      const g = gcd(gcd(a, b), c);
      return [`ps:${a / g},${b / g},${c / g}`];
    },
    // 합의 조건으로 버리는 조합이 있는 세 수가 적어 갈래의 상한(절반)에 걸린다.
    count: 4,
  },
  make(a: number, b: number, c: number) {
    const s = a + b + c;
    const V = (a + b) * (b + c) * (c + a);
    const { p, cands, cases } = narrowTriples(s, V);
    const said = cases.map(({ X, P0, Q0, pairs, fit }) =>
      fit.length
        ? `$${X}$이면 나머지 둘은 곱이 $${P0}$, 합이 $${Q0}$인 두 자연수이므로 $${fit[0][0]}$, $${fit[0][1]}$이다`
        : pairs.length
          ? `$${X}$이면 나머지 둘은 곱이 $${P0}$, 합이 $${Q0}$인 $${pairs[0][0]}$, $${pairs[0][1]}$인데 $${pairs[0][0]}$이 $${s - 1}$보다 커서 맞지 않는다`
          : `$${X}$이면 나머지 둘은 곱이 $${P0}$, 합이 $${Q0}$인 두 자연수인데 그런 두 수가 없다`,
    );
    return {
      branch:
        cands.length === 2
          ? "큰 소인수의 배수인 후보가 둘"
          : "큰 소인수의 배수인 후보가 셋",
      slots: [s, V],
      answer: `$${a * b * c}$`,
      steps: [
        `$a+b=${s}-c$, $b+c=${s}-a$, $c+a=${s}-b$이므로 $(${s}-a)(${s}-b)(${s}-c)=${V}$이다.`,
        `$A=${s}-a$, $B=${s}-b$, $C=${s}-c$로 놓으면 $A+B+C=${2 * s}$, $ABC=${V}$이다. $a$, $b$, $c$가 $1$ 이상이므로 $A$, $B$, $C$는 모두 $${s - 1}$ 이하의 자연수이다.`,
        `$${V}=${factorTex(V)}$이므로 $A$, $B$, $C$ 가운데 하나는 $${p}$의 배수이고, $${s - 1}$ 이하인 $${p}$의 배수 가운데 $${V}$의 약수는 $${cands.join("$, $")}$이다. ${said.join(". ")}.`,
        `따라서 $A$, $B$, $C$는 순서를 생각하지 않으면 $${s - a}$, $${s - b}$, $${s - c}$이고, $a$, $b$, $c$는 순서를 생각하지 않으면 $${a}$, $${b}$, $${c}$이므로 $abc=${a * b * c}$이다.`,
      ],
    };
  },
  check([s0, V0]) {
    const [s, V] = [int(String(s0)), int(String(V0))];
    const found = sumProductTriples(s, V);
    const [a, b, c] = only(found);
    return res(a * b * c, a, b, c);
  },
});

/* ── 심화상 ───────────────────────────────────────────────────────────── */

/** f(n)=g(n)(n+m)+(un+v), g(n)=n²+pn+q */
function quotientIntegers(p: number, q: number, u: number, v: number) {
  const g = (n: number) => n * n + p * n + q;
  const R = (n: number) => u * n + v;
  const near = span(-60, 60).filter((n) => Math.abs(g(n)) <= Math.abs(R(n)));
  const zero = v % u === 0 ? [-v / u] : [];
  const good = [
    ...new Set([...zero, ...near.filter((n) => R(n) % g(n) === 0)]),
  ].sort((x, y) => x - y);
  return { g, R, near, zero, good };
}
/**
 * n²+cn+d≤0의 정수해를 까닭과 함께(HC10113 검토 — «이 부등식을 만족시키는 정수는 …뿐이다»에 까닭이 없었다).
 * c가 짝수이면 (n+c/2)²≤K, 홀수이면 양변에 4를 곱해 (2n+c)²≤D로 범위를 좁힌다.
 */
function ineqText(c: number, d: number) {
  const sols = span(-60, 60).filter((n) => n * n + c * n + d <= 0);
  const h = nOf(C(1, c, d));
  const list = sols.length
    ? `정수 $n$은 $${sols.join("$, $")}$이다`
    : "만족시키는 정수 $n$이 없다";
  if (c % 2 === 0) {
    const e = c / 2;
    const K = e * e - d;
    const sq = e === 0 ? "n^2" : `(n${sgn(e)})^2`;
    if (K < 0)
      return {
        sols,
        text: `$${h}\\le 0$인데 $${e === 0 ? h : `${h}=${sq}${sgn(-K)}`}>0$이므로 ${list}`,
      };
    const s = Math.floor(Math.sqrt(K));
    return {
      sols,
      text: `$${h}\\le 0$, 곧 $${sq}\\le ${K}$이므로 $${-e - s}\\le n\\le ${-e + s}$이고, ${list}`,
    };
  }
  const D = c * c - 4 * d;
  const sq = `(2n${sgn(c)})^2`;
  // 재검토 149: 오른쪽이 음수이면 까닭은 «제곱은 0 이상»이다. 홀수라는 까닭은 오른쪽이 0일 때만 쓴다.
  if (D < 0)
    return {
      sols,
      text: `$${h}\\le 0$이고 양변에 $4$를 곱하면 $${sq}\\le ${D}$인데 $${sq}$은 $0$ 이상이므로 ${list}`,
    };
  if (D === 0)
    return {
      sols,
      text: `$${h}\\le 0$이고 양변에 $4$를 곱하면 $${sq}\\le 0$인데 $2n${sgn(c)}$는 홀수이므로 ${list}`,
    };
  const s = Math.floor(Math.sqrt(D));
  return {
    sols,
    text: `$${h}\\le 0$이고 양변에 $4$를 곱하면 $${sq}\\le ${D}$이므로 $|2n${sgn(c)}|\\le ${s}$이고, ${list}`,
  };
}
const polynomialQuotientIntegers = spec({
  key: "integers-making-a-polynomial-quotient-integer",
  format: "단답형",
  difficulty: "심화상",
  title: "이차식으로 나눈 값이 정수가 되는 정수",
  ability: "reasoning",
  plan: "나눗셈으로 몫과 일차인 나머지를 얻고, 나머지가 0인 경우와 0이 아닌 경우(이차식의 크기가 나머지보다 크지 않음)로 나누어 후보를 줄인다.",
  why: "나머지가 0이 아니면 크기의 비교로 정수를 유한하게 줄이는 판단과 나머지가 0인 경우를 따로 보는 판단이 둘 다 필요하다.",
  concepts: [5],
  pre: [VALUE, ZERO],
  prompt:
    "$\\dfrac{@}{@}$의 값이 정수가 되도록 하는 정수 $n$의 개수를 구하시오.",
  args: [],
  more: {
    domain:
      "나누는 식 n²+pn+q(p는 -3~3, q는 1~6, 정수 n에서 0이 아님), 몫 n+m(m은 ±1~3), 나머지 un+v(u는 ±1~4, v는 -6~6)",
    when: "알맞은 정수가 둘 이상 여섯 이하이다.",
    branch: "나머지가 0이 되는 정수가 있음 / 없음",
    load: "분자의 계수의 절댓값 30 이하",
    each: () =>
      spread(
        grid(span(-3, 3), span(1, 6), nonzero(3), nonzero(4), span(-6, 6)),
        "integers-making-a-polynomial-quotient-integer",
      ),
    test: (p, q, m, u, v) => {
      const { g, R, near, good } = quotientIntegers(p, q, u, v);
      const F = C(1, p, q).times(X.plus(m)).plus(C(u, v));
      // 해설의 두 부등식에서 얻은 정수가 크기 비교로 남는 후보와 같아야 한다.
      const both = [
        ...new Set([
          ...ineqText(p - u, q - v).sols,
          ...ineqText(p + u, q + v).sols,
        ]),
      ].sort((x, y) => x - y);
      const cand = near.filter((n) => R(n) !== 0);
      return (
        (both.join() !== cand.join() && "해설의 후보가 맞지 않음") ||
        (span(-60, 60).some((n) => g(n) < 1) && "나누는 식이 양수가 아님") ||
        ((good.length < 2 || good.length > 6) && "개수가 맞지 않음") ||
        (!small(F, 30) && "계수가 큼")
      );
    },
    // n을 -n으로 바꾼 것과 몫만 다른 것은 같은 문항이다.
    twin: (p, q, _m, u, v) => least([p, q, u, v], [-p, q, -u, v]),
    same: (p, q, _m, u, v) => [`pq:${least([p, q, u, v], [-p, q, -u, v])}`],
    count: 4,
  },
  make(p: number, q: number, m: number, u: number, v: number) {
    const G = C(1, p, q);
    const F = G.times(X.plus(m)).plus(C(u, v));
    const { g, R, near, zero, good } = quotientIntegers(p, q, u, v);
    const Rt = nOf(C(u, v));
    const cand = near.filter((n) => R(n) !== 0);
    return {
      branch: zero.length
        ? "나머지가 0이 되는 정수가 있음"
        : "나머지가 0이 되는 정수가 없음",
      slots: [nOf(F), nOf(G)],
      answer: `$${good.length}$`,
      steps: [
        `분자를 분모로 나누면 몫은 $${nOf(X.plus(m))}$, 나머지는 $${Rt}$이므로 주어진 식은 $${nOf(X.plus(m))}${u < 0 ? `-\\dfrac{${nOf(C(-u, -v))}}` : `+\\dfrac{${Rt}}`}{${nOf(G)}}$이다. 따라서 $${nOf(G)}$가 $${Rt}$의 약수이면 된다.`,
        zero.length
          ? `$${Rt}=0$이면 $n=${zero[0]}$이고, 이때 값은 정수이다.`
          : `$${Rt}=0$이 되는 정수 $n$은 없다.`,
        `$${nOf(G)}=${squareForm(p, q, "n")}>0$이므로 정수 $n$에서 $${nOf(G)}$는 $1$ 이상의 정수이다. $${Rt}\\ne 0$이면 $${nOf(G)}$가 $${Rt}$의 약수이므로 $${nOf(G)}\\le|${Rt}|$이어야 하고, 나머지의 부호에 따라 $${Rt}>0$일 때 $${nOf(G)}\\le ${Rt}$, $${Rt}<0$일 때 $${nOf(G)}\\le ${nOf(C(-u, -v))}$이다.`,
        `$${nOf(G)}\\le ${Rt}$이면 ${ineqText(p - u, q - v).text}. $${nOf(G)}\\le ${nOf(C(-u, -v))}$이면 ${ineqText(p + u, q + v).text}. 따라서 후보는 $${cand.join("$, $")}$뿐이다.`,
        `이 가운데 실제로 나누어떨어지는 것은 ${
          cand
            .filter((n) => R(n) % g(n) === 0)
            .map(
              (n) => `$n=${n}$일 때 $${R(n)}\\div ${w(g(n))}=${R(n) / g(n)}$`,
            )
            .join(", ")
            .replace(/(.+)/, "$1이다") || "없다"
        }.`,
        `따라서 알맞은 정수는 $${good.join("$, $")}$이고 개수는 $${good.length}$이다.`,
      ],
    };
  },
  check([num, den]) {
    const f = E(String(num));
    const g = E(String(den));
    const ns = range(-200, 200).filter((v) => {
      const d = at(g, "n", v);
      return d !== 0 && at(f, "n", v) % d === 0;
    });
    // 몫 · 나머지와 알맞은 정수를 모두 견주어, 분자 · 분모를 바꾸어 개수만 같아진 식을 통과시키지 않는다.
    const [q, left] = divide(f, g, "n");
    return res(ns.length, q, left, ...ns);
  },
});

export const x13Extra: readonly HighSpec[] = [
  constantMakingAFactor,
  coefficientsFromTwoFactors,
  repeatedFactorQuartic,
  pairSumIdentity,
  coefficientThenFactor,
  arrangeThreeLetters,
  cubeCycleValue,
  integerQuotientCount,
  commonLinearFactor,
  boxEdgeSum,
  xyLinear,
  doubleFactorConstants,
  threeLinearKs,
  primeValuesOfCubic,
  sharedFactorConstants,
  pairSumsToProduct,
  polynomialQuotientIntegers,
];
