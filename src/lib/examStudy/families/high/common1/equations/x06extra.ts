/**
 * HC10206 이차방정식 — 확장 판의 새 구조 (공통수학1 3만 문항 계획 3절).
 *
 * 공개한 30유형과 풀이의 첫 판단이 다른 구조만 둔다: 같은 인수를 나누지 않고 묶기 · A²=B²을 두 일차식으로 가르기
 * (x의 계수가 같으면 근이 하나) · 분수 계수를 정수로 고친 뒤 근의 공식 · 일차식을 치환한 방정식 · 복소수의 나눗셈
 * 이나 제곱으로 주어진 근 · 허근을 대입한 식의 차수 낮추기 · 무리수 계수의 근의 유리화 · 실수부분이나 허수부분만
 * 주어진 허근. 판별식 · 근과 계수의 관계 · 절댓값 방정식(뒤 차시)은 해설 · 오답 설명 · 다른 풀이 어디에도 쓰지
 * 않는다. 두 근으로 이차식을 만드는 것(HC10210)도 쓰지 않고, 계수는 근을 대입하여 실수부분과 허수부분으로 나눈다.
 *
 * 검산(check)은 인쇄된 발문만 다시 읽는다: 등식은 좌변에서 우변을 뺀 식의 근을 일차항을 없애어 구하고
 * (`quadRoots`), 문자의 값은 정수를 모두 넣어 보고, 무리수 계수의 근은 근을 대입한 값이 0인지 정확히 본다.
 * 객관식 오답은 설명대로 다시 계산한 값과 견준다(`audit`).
 */
import {
  E,
  coef,
  degree,
  eq,
  int,
  n,
  need,
  only,
  plus,
  q,
  range,
  rat,
  res,
  same,
  times,
  val,
  type Sum,
} from "../../check";
import { seat, signSafe } from "../../more";
import { P, sgn } from "../../mp";
import { spec, type HighCase, type HighSpec, type Wrong } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import {
  C,
  atRoot,
  div,
  gap,
  im,
  isReal,
  mul,
  quadRoots,
  re,
  writeAll,
  type G,
} from "./check";
import {
  cnum,
  factored,
  formula,
  pull,
  ratio,
  rootText,
  surd,
  zover,
  type Root,
} from "./kit";
import { gcd, isSquare, qkey, qkeyOfRoots, signless, valueOf } from "./xgkit";

const FORMULA = "m3-03-02-c1";
const FACTOR = "m3-03-01-c5";
const ZERO = "m3-03-01-c4";
const SOLUTION = "m3-03-01-c2";
const RATIONAL = "m3-02-01-c8";
const COMMON = "m3-02-02-c3";
const EQUAL = "h1-02-01-c1";
const DIVIDE = "h1-02-02-c1";
const MULTIPLY = "h1-02-02-c3";
const NEGATIVE = "h1-02-05-c2";

/* ── 저작 쪽 표기 ── */
const tri = (a: number, b: number, c: number, letter = "x") =>
  P.coef([a, b, c], letter).tex;
const lin = (a: number, b: number) => P.coef([a, b]).tex;
/** 괄호 앞 · 문자 앞의 계수(1은 쓰지 않고 -1은 부호만) */
const lead = (c: number) => (c === 1 ? "" : c === -1 ? "-" : `${c}`);
/** 더하는 항의 계수(+를 붙인다) */
const plusLead = (c: number) => (c > 0 ? `+${lead(c)}` : lead(c));
/** x-v */
const bin = (v: number) => `x${sgn(-v)}`;
const par = (v: number) => `(${bin(v)})`;
const orRoots = (r: Root) => `$x=${rootText(r)}$ 또는 $x=${rootText(r, -1)}$`;
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;
const wrapN = (v: number) => (v < 0 ? `(${v})` : `${v}`);

/** 서로 다르고 정답과도 다른 오답의 수(수 보기) */
const distinct = (answer: number, wrong: readonly Wrong[]) =>
  new Set(wrong.map(([v]) => Number(v)).filter((v) => v !== answer)).size;
const closeG = (a: G, b: G) =>
  Math.abs(a[0] - b[0]) < 1e-9 && Math.abs(a[1] - b[1]) < 1e-9;
/** 복소수 보기에서 서로 다르고 정답과도 다른 오답의 수 */
function distinctG(answer: G, wrong: readonly Wrong[]) {
  const seen: G[] = [answer];
  for (const [v] of wrong) {
    const g = valueOf(v);
    if (!seen.some((s) => closeG(s, g))) seen.push(g);
  }
  return seen.length - 1;
}
/** 오답마다 설명대로 다시 계산한 값(`expect`)과 보기의 값이 같은지 본다. 흠이 있으면 그 까닭. */
function audit(item: HighCase, expect: ReadonlyMap<string, G>): string | false {
  const answer = valueOf(item.answer);
  for (const [v, why] of item.wrong ?? []) {
    const want = expect.get(why);
    if (!want) return `설명을 계산으로 확인하지 못한 오답: ${why}`;
    const got = valueOf(v);
    if (!closeG(got, want))
      return `«${why}»대로 하면 ${want.join(",")}인데 보기는 ${v}`;
    if (closeG(got, answer)) return `오류대로 해도 정답이 나온다: ${why}`;
  }
  return false;
}
/** 복소수의 근삿값 연산 */
const gm = (a: G, b: G): G => [
  a[0] * b[0] - a[1] * b[1],
  a[0] * b[1] + a[1] * b[0],
];
const ga = (...list: G[]): G =>
  list.reduce<G>((s, z) => [s[0] + z[0], s[1] + z[1]], [0, 0]);
const gk = (k: number, z: G): G => [k * z[0], k * z[1]];

/* ── 기본 ─────────────────────────────────────────────────────────────── */

/** (x-p)(x-q)=r(x-p) 꼴: 나누지 않고 묶는다. form 1은 우변이 r(p-x). */
function commonCase(form: number, p: number, q0: number, r: number) {
  const t = form ? q0 - r : q0 + r;
  const answer = p + t;
  const wrong: Wrong[] = [
    [t, `양변을 $${bin(p)}$로 나누어 $x=${p}$인 근을 잃었다.`],
    form
      ? [p + q0 + r, `우변의 $${p}-x$를 $${bin(p)}$와 같다고 보고 묶었다.`]
      : [
          p + q0 - r,
          `우변을 좌변으로 옮길 때 $${lead(r)}${par(p)}$의 부호를 바꾸지 않았다.`,
        ],
    [p * t, "모든 근의 합 대신 두 근의 곱을 구했다."],
    [t - p, `$${bin(p)}=0$에서 $x=${-p}$로 구했다.`],
  ];
  return { t, answer, wrong };
}
/** 일차 등식의 근 */
function linRoot(text: string) {
  const f = gap(text);
  need(degree(f) === 1, "일차방정식이 아닙니다.");
  const x = val(coef(f, "x", 0))
    .neg()
    .div(val(coef(f, "x", 1)));
  return Number(x.n) / Number(x.d);
}
function sumOfRoots(text: string) {
  const f = gap(text);
  need(degree(f) === 2, "이차방정식이 아닙니다.");
  const [z, w] = quadRoots(f);
  need(!same(z, w), "중근입니다.");
  return { z, w, sum: plus(z, w) };
}

const commonFactor: HighSpec = spec({
  key: "keep-common-factor",
  format: "객관식",
  difficulty: "기본",
  title: "같은 인수로 나누지 않고 묶어 구한 모든 근의 합",
  ability: "calculation",
  plan: "우변을 좌변으로 옮겨 공통인 인수로 묶고, 인수가 0이 되는 근도 함께 센다.",
  why: "양변을 같은 일차식으로 나누면 근이 사라짐을 알고 묶어서 풀면 된다.",
  concepts: [1],
  pre: [COMMON, ZERO, SOLUTION],
  prompt: "방정식 $@$의 모든 근의 합은?",
  args: [],
  more: {
    domain:
      "form 0 (x-p)(x-q)=r(x-p) · form 1 (x-p)(x-q)=r(p-x), p, q는 ±1~6(form 1은 p>0), r는 ±1~5",
    when: "q≠p, 다른 근 t는 p와 다르고 0이 아니다. 오답의 식도 서로 다른 두 근을 갖는다. 실제 잘못으로 센 오답이 넷이어야 한다.",
    branch: "우변이 같은 인수의 배수 / 우변이 부호가 바뀐 인수의 배수",
    load: "모든 근의 합의 절댓값 15 이하",
    each: () =>
      spread(
        grid([0, 1], nonzero(6), nonzero(6), nonzero(5)).filter(
          ([f, p]) => !f || p > 0,
        ),
        "x06-keep-common-factor",
      ),
    test: (form: number, p: number, q0: number, r: number) => {
      const { t, answer, wrong } = commonCase(form, p, q0, r);
      const slip = form ? q0 + r : q0 - r;
      return (
        (q0 === p && "같은 인수") ||
        (t === p && "중근") ||
        (t === 0 && "0인 근") ||
        (slip === p && "오답의 식이 중근") ||
        (Math.abs(answer) > 15 && "합이 큼") ||
        (distinct(answer, wrong) < 4 && "오답이 모자람")
      );
    },
    // x를 x+h로 옮기면 p, q만 같이 움직이고, x를 -x로 바꾸면 (q-p, r)의 부호가 함께 바뀐다.
    twin: (form: number, p: number, q0: number, r: number) =>
      `${form}|${signless(q0 - p, r)}`,
    same: (form: number, p: number, q0: number, r: number) => {
      const t = form ? q0 - r : q0 + r;
      return [qkey(1, -(p + t), p * t)];
    },
    audit: (form: number, p: number, q0: number, r: number) => {
      const item = commonFactor.make(form, p, q0, r);
      // 설명대로 식을 고쳐 다시 푼 값
      const L = `${par(p)}${par(q0)}`;
      const sumOf = (text: string): G => [int(sumOfRoots(text).sum), 0];
      const t = form ? q0 - r : q0 + r;
      const expect = new Map<string, G>([
        [
          `양변을 $${bin(p)}$로 나누어 $x=${p}$인 근을 잃었다.`,
          [linRoot(`${bin(q0)}=${form ? -r : r}`), 0],
        ],
        ["모든 근의 합 대신 두 근의 곱을 구했다.", [p * t, 0]],
        [`$${bin(p)}=0$에서 $x=${-p}$로 구했다.`, [-p + t, 0]],
        form
          ? [
              `우변의 $${p}-x$를 $${bin(p)}$와 같다고 보고 묶었다.`,
              sumOf(`${L}=${lead(r)}${par(p)}`),
            ]
          : [
              `우변을 좌변으로 옮길 때 $${lead(r)}${par(p)}$의 부호를 바꾸지 않았다.`,
              sumOf(`${L}=${lead(-r)}${par(p)}`),
            ],
      ]);
      return audit(item, expect);
    },
    count: 4,
  },
  make(form: number, p: number, q0: number, r: number) {
    const { t, answer, wrong } = commonCase(form, p, q0, r);
    const left = `${par(p)}${par(q0)}`;
    const right = form ? `${lead(r)}(${p}-x)` : `${lead(r)}${par(p)}`;
    // 우변을 옮긴 식: form 0은 -r(x-p), form 1은 r(p-x)=-r(x-p)를 옮겨 +r(x-p)
    const moved = `${left}${plusLead(form ? r : -r)}${par(p)}`;
    return signSafe(
      {
        branch: form
          ? "우변이 부호가 바뀐 인수의 배수"
          : "우변이 같은 인수의 배수",
        slots: [`${left}=${right}`],
        answer: `$${answer}$`,
        steps: [
          ...(form
            ? [
                `$${p}-x=-(${bin(p)})$이므로 우변은 $${lead(-r)}${par(p)}$와 같다.`,
              ]
            : []),
          `우변을 좌변으로 옮기면 $${moved}=0$이다.`,
          `공통인 인수 $${bin(p)}$로 묶으면 $${factored(p, t)}=0$이므로 $x=${p}$ 또는 $x=${t}$이다.`,
          `양변을 $${bin(p)}$로 나누면 $x=${p}$인 근을 잃으므로 나누지 않는다. 따라서 모든 근의 합은 $${p}${sgn(t)}=${answer}$이다.`,
        ],
        wrong,
      },
      seat([form, p, q0, r]),
    );
  },
  check([text]) {
    const { z, w, sum } = sumOfRoots(text);
    return res(sum, [eq("x", z), eq("x", w)]);
  },
});

/** (ax+b)²=(cx+d)²의 근. a=c이면 근이 하나이다. */
function squaresCase(a: number, b: number, c: number, d: number) {
  if (a === c)
    return {
      roots: [[-(b + d), 2 * a]] as [number, number][],
      num: -(b + d),
      den: 2 * a,
    };
  const roots: [number, number][] = [
    [d - b, a - c],
    [-(b + d), a + c],
  ];
  return {
    roots,
    num: (d - b) * (a + c) - (b + d) * (a - c),
    den: (a - c) * (a + c),
  };
}

const squares = spec({
  key: "square-equals-square",
  format: "단답형",
  difficulty: "기본",
  title: "두 일차식의 제곱이 같은 방정식의 모든 근의 합",
  ability: "calculation",
  plan: "우변을 옮겨 제곱의 차를 인수분해하고, 두 일차방정식을 따로 푼다.",
  why: "A²=B²을 A=B 또는 A=-B로 나누고, x의 계수가 같으면 한쪽이 근을 갖지 않음을 확인한다.",
  concepts: [1],
  pre: [FACTOR, ZERO, SOLUTION],
  prompt: "방정식 $@$의 모든 근의 합을 구하시오.",
  args: [],
  more: {
    domain:
      "(ax+b)²=(cx+d)², a, c는 1~3, b, d는 ±1~6, a, b, c, d의 최대공약수는 1",
    when: "a=c이면 b≠d(항등식이 아님). a≠c이면 두 근이 서로 다르다.",
    branch: "두 일차방정식이 모두 근을 가짐 / x의 계수가 같아 근이 하나",
    load: "계수 6 이하",
    each: () =>
      spread(
        grid([1, 2, 3], nonzero(6), [1, 2, 3], nonzero(6)),
        "x06-square-equals-square",
      ),
    test: (a: number, b: number, c: number, d: number) => {
      const { roots } = squaresCase(a, b, c, d);
      const same2 =
        roots.length === 2 &&
        roots[0][0] * roots[1][1] === roots[1][0] * roots[0][1];
      return (
        (gcd(gcd(a, b), gcd(c, d)) !== 1 && "공약수") ||
        (a === c && b === d && "항등식") ||
        (same2 && "중근")
      );
    },
    // 좌변과 우변을 바꾸어도, x를 -x나 x+h로 바꾸어도 {a, c}와 |ad-bc|는 그대로이다.
    twin: (a: number, b: number, c: number, d: number) =>
      `${Math.min(a, c)},${Math.max(a, c)}|${Math.abs(a * d - b * c)}`,
    same: (a: number, b: number, c: number, d: number) =>
      a === c ? [] : [qkey(a * a - c * c, 2 * (a * b - c * d), b * b - d * d)],
    count: 4,
  },
  make(a: number, b: number, c: number, d: number) {
    const [L, R] = [lin(a, b), lin(c, d)];
    const { roots, num, den } = squaresCase(a, b, c, d);
    const answer = ratio(num, den);
    const factor = `\\{(${L})-(${R})\\}\\{(${L})+(${R})\\}=0`;
    const second = lin(a + c, b + d);
    return {
      branch:
        a === c
          ? "x의 계수가 같아 근이 하나"
          : "두 일차방정식이 모두 근을 가짐",
      slots: [`(${L})^2=(${R})^2`],
      answer: `$${answer}$`,
      steps:
        a === c
          ? [
              `우변을 좌변으로 옮겨 인수분해하면 $${factor}$이다.`,
              `$(${L})-(${R})=${b - d}$은 $0$이 아니므로 $${second}=0$이어야 하고, $x=${ratio(-(b + d), a + c)}$이다.`,
              `따라서 근은 하나뿐이고 모든 근의 합은 $${answer}$이다.`,
            ]
          : [
              `우변을 좌변으로 옮겨 인수분해하면 $${factor}$, 즉 $${a < c ? `-(${lin(c - a, d - b)})` : `(${lin(a - c, b - d)})`}(${second})=0$이다.`,
              `$x=${ratio(...roots[0])}$ 또는 $x=${ratio(...roots[1])}$이다.`,
              `따라서 모든 근의 합은 $${ratio(...roots[0])}${
                roots[1][0] * roots[1][1] < 0
                  ? `+\\left(${ratio(...roots[1])}\\right)`
                  : `+${ratio(...roots[1])}`
              }=${answer}$이다.`,
            ],
    };
  },
  check([text]) {
    const f = gap(text);
    if (degree(f) === 1) {
      const x = val(coef(f, "x", 0))
        .neg()
        .div(val(coef(f, "x", 1)));
      return res(rat(x), eq("x", rat(x)));
    }
    const { z, w, sum } = sumOfRoots(text);
    need(isReal(z) && isReal(w));
    return res(sum, [eq("x", z), eq("x", w)]);
  },
});

/** 분수 계수 Ax²+Bx+C를 L로 나눈 식의 글 */
function fractionText(A: number, B: number, C0: number, L: number) {
  const term = (v: number, e: number, first: boolean) => {
    if (!v) return "";
    const g = gcd(v, L);
    const [top, bot] = [v / g, L / g];
    const x = e === 2 ? "x^2" : e === 1 ? "x" : "";
    const sign = top < 0 ? "-" : first ? "" : "+";
    const size = Math.abs(top);
    const body =
      bot === 1
        ? size === 1 && x
          ? x
          : `${size}${x}`
        : `\\dfrac{${size}}{${bot}}${x}`;
    return `${sign}${body}`;
  };
  return `${term(A, 2, true)}${term(B, 1, false)}${term(C0, 0, false)}`;
}
/** 약분한 분모들의 최소공배수 */
const denomLcm = (vs: readonly number[], L: number) =>
  vs.reduce((m, v) => lcm(m, L / gcd(v, L)), 1);

const fractionFormula = spec({
  key: "fraction-coefficients-by-formula",
  format: "서술형",
  difficulty: "기본",
  title: "계수가 분수인 이차방정식을 정수 계수로 고쳐 풀기",
  ability: "calculation",
  plan: "분모의 최소공배수를 양변에 곱하여 정수 계수로 고친 뒤 근의 공식에 넣는다.",
  why: "계수를 정수로 고치는 한 단계를 더하면 근의 공식을 그대로 쓸 수 있다.",
  concepts: [1, 2],
  pre: [FORMULA, NEGATIVE],
  prompt: "이차방정식 $@=0$을 풀고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain:
      "정수 계수 Ax²+Bx+C(A는 1~4, B, C는 ±1~8, 최대공약수 1)를 L(2, 3, 4, 6)로 나눈 식",
    when: "근호 안의 수 B²-4AC가 제곱수가 아니고, 분모의 최소공배수가 L이며 분수인 계수가 둘 이상이다.",
    branch: "두 근이 무리수 / 두 근이 허수",
    load: "근호 안의 수의 절댓값 80 이하",
    each: () =>
      spread(
        grid([2, 3, 4, 6], span(1, 4), nonzero(8), nonzero(8)),
        "x06-fraction-formula",
      ),
    test: (L: number, A: number, B: number, C0: number) => {
      const D = B * B - 4 * A * C0;
      const fractional = [A, B, C0].filter((v) => v % L !== 0).length;
      return (
        (gcd(gcd(A, B), C0) !== 1 && "공약수") ||
        (D === 0 && "중근") ||
        (D > 0 && isSquare(D) && "유리수인 근") ||
        (Math.abs(D) > 80 && "근호 안의 수가 큼") ||
        (denomLcm([A, B, C0], L) !== L && "분모의 최소공배수가 L이 아님") ||
        (fractional < 2 && "분수인 계수가 하나")
      );
    },
    // 같은 정수 계수 식을 다른 L로 나눈 것 · x를 -x로 바꾼 것 · 평행이동은 근의 차의 제곱 D/A²이 같다.
    twin: (_L: number, A: number, B: number, C0: number) => {
      const D = B * B - 4 * A * C0;
      const g = gcd(D, A * A);
      return `${D / g}/${(A * A) / g}`;
    },
    same: (_L: number, A: number, B: number, C0: number) => [qkey(A, B, C0)],
    count: 4,
  },
  make(L: number, A: number, B: number, C0: number) {
    const D = B * B - 4 * A * C0;
    const r = formula(A, B, C0);
    const dens = [
      ...new Set([A, B, C0].map((v) => L / gcd(v, L)).filter((d) => d > 1)),
    ];
    const inner =
      D < 0
        ? `\\sqrt{${D}}=${surd(pull(-D), true)}`
        : `\\sqrt{${D}}=${surd(pull(D))}`;
    return {
      branch: D < 0 ? "두 근이 허수" : "두 근이 무리수",
      slots: [fractionText(A, B, C0, L)],
      answer: `$${rootText(r)}$, $${rootText(r, -1)}$`,
      steps: [
        `계수의 분모는 ${dens.map((d) => `$${d}$`).join(", ")}이다.`,
        [
          `분모의 최소공배수 $${L}$을 양변에 곱하면 $${tri(A, B, C0)}=0$이다.`,
          `양변에 $${L}$을 곱한다고 썼으나 정리한 식의 계수 하나를 틀렸다.`,
          `분모를 없애지 않고 분수인 계수를 그대로 근의 공식에 넣어도 되고, 양변을 $x^2$의 계수로 나눈 뒤 완전제곱식으로 고쳐도 된다.`,
          `양변에 $${L}$을 곱할 때 상수항에는 곱하지 않았다.`,
        ],
        `근의 공식에 넣으면 $x=\\dfrac{${-B}\\pm \\sqrt{${B * B}-4\\times ${A}\\times ${wrapN(C0)}}}{${2 * A}}=\\dfrac{${-B}\\pm \\sqrt{${D}}}{${2 * A}}$이다.`,
        [
          `$${inner}$이므로 ${orRoots(r)}이다.`,
          `근호 안의 수를 정리했으나 두 근 가운데 하나만 바르게 썼다.`,
          `앞 기준에서 분모를 없애지 않았다면 분수인 계수를 근의 공식에 넣고 분자와 분모에 $${L}$을 곱하여 정리해도 되고, 완전제곱식으로 고쳤다면 우변의 제곱근을 구하여 두 근을 써도 된다.`,
          D < 0
            ? `근호 안의 수가 음수여서 근이 없다고 답했다.`
            : `근호 안의 수를 정리할 때 분자만 약분하고 분모는 그대로 두었다.`,
        ],
        `따라서 두 근은 $${rootText(r)}$, $${rootText(r, -1)}$이다.`,
      ],
    };
  },
  check([text]) {
    const f = E(text);
    const L = [0, 1, 2].reduce(
      (m, e) => lcm(m, Number(val(coef(f, "x", e)).d)),
      1,
    );
    const g = times(f, n(L));
    const [z, w] = quadRoots(g);
    need(!same(z, w));
    return res(writeAll([z, w]), [g], [eq("x", z), eq("x", w)]);
  },
});

/* ── 응용 ─────────────────────────────────────────────────────────────── */

/**
 * (ux+h)²+b(ux+h)+c=0, t의 두 근 s±wi. 묻는 값은 허수부분이 양수인 근의 실수부분과 허수부분의 합이다(보기가 근이면
 * 보기를 대입하기만 해도 정답이 남는다). 오답은 [설명대로 구한 근의 분자, 분모, 설명]이다.
 */
function substituteCase(u: number, h: number, s: number, w: number) {
  const back = u > 1 ? `\\dfrac{t${sgn(h)}}{${u}}` : `t${sgn(h)}`;
  const list: [[number, number], number, string][] = [
    [[s, w], 1, "치환한 $t$의 값을 $x$의 값으로 보았다."],
    [[s + h, w], u, `$${lin(u, h)}=t$에서 $x$를 $${back}$로 구했다.`],
    [
      [-s - h, w],
      u,
      `$t$에 대한 방정식을 근의 공식으로 풀 때 $-b$를 $b$로 써서 $t=${cnum(-s, w)}$로 구했다.`,
    ],
    [
      [2 * s - h, 2 * w],
      u,
      "$t$에 대한 방정식을 근의 공식으로 풀 때 분모 $2$로 나누지 않았다.",
    ],
    ...(u > 1
      ? ([
          [
            [s - h, w],
            1,
            `$${lin(u, h)}=t$에서 $x$의 계수 $${u}$로 나누지 않았다.`,
          ],
          [[s - h, w * u], u, `$x$를 구할 때 실수부분만 $${u}$로 나누었다.`],
        ] as [[number, number], number, string][])
      : []),
  ];
  const wrong: Wrong[] = list.map(([z, d, why]) => [
    ratio(z[0] + z[1], d),
    why,
  ]);
  return {
    answer: [(s - h + w) / u, 0] as G,
    answerText: ratio(s - h + w, u),
    wrong,
  };
}

const substitute: HighSpec = spec({
  key: "substitute-linear-expression",
  format: "객관식",
  difficulty: "응용",
  title: "일차식을 치환한 이차방정식의 허근",
  ability: "calculation",
  plan: "되풀이되는 일차식을 한 문자로 놓고 푼 뒤, 그 일차식에 대한 일차방정식으로 되돌린다.",
  why: "치환한 문자의 값에서 x를 다시 구하는 단계를 빠뜨리지 않아야 한다.",
  concepts: [1, 2],
  pre: [FORMULA, NEGATIVE, DIVIDE],
  prompt:
    "방정식 $@=0$의 두 근 가운데 허수부분이 양수인 근을 $a+bi$ ($a$, $b$는 실수)라 할 때, $a+b$의 값은?",
  args: [],
  more: {
    domain:
      "(ux+h)²+b(ux+h)+c=0, u는 1~3, h는 ±1~5, t²+bt+c=0의 두 근 s±wi에서 s는 ±1~4, w는 1~4",
    when: "보기는 근이 아니라 a+b의 값이다(근을 보기로 두면 대입만 해도 정답이 남는다). 오답은 허수부분이 양수인 근을 잘못 구한 것뿐이다.",
    branch: "치환한 식의 x의 계수가 1 / x의 계수가 1이 아님",
    load: "t의 방정식의 상수항 25 이하",
    each: () =>
      spread(
        grid([1, 2, 3], nonzero(5), nonzero(4), span(1, 4)),
        "x06-substitute",
      ),
    test: (u: number, h: number, s: number, w: number) => {
      const { answer, wrong } = substituteCase(u, h, s, w);
      return (
        (s * s + w * w > 25 && "상수항이 큼") ||
        (gcd(u, h) !== 1 && "치환한 식에 공약수") ||
        (distinctG(answer, wrong) < 4 && "오답이 모자람")
      );
    },
    // x의 근은 (s-h±wi)/u이다. x를 옮기거나 -x로 바꾸어도, t의 방정식을 옮겨도(s) 허수부분 w/u와 치환한 식의
    // x의 계수 u는 그대로이다(HC10206 검토 36과 38 — «x²=-16»과 «(x-7)²=-16»). u와 w를 같은 배로 늘인 것도 x의 근의
    // 허수부분 w/u가 같아 같은 문항이다(차시 시험의 평행이동 검사가 찾았다).
    twin: (u: number, _h: number, _s: number, w: number) => {
      const g = (x: number, y: number): number =>
        y ? g(y, x % y) : Math.abs(x);
      return `${u / g(u, w)}|${w / g(u, w)}`;
    },
    same: (u: number, h: number, s: number, w: number) => {
      const [b, c] = [-2 * s, s * s + w * w];
      return [qkey(u * u, 2 * u * h + b * u, h * h + b * h + c)];
    },
    audit: (u: number, h: number, s: number, w: number) => {
      const item = substitute.make(u, h, s, w);
      // 설명대로 다시 센 값: t를 구하고 ux+h=t를 설명대로 되돌린다.
      const t: G = [s, w];
      const toX = (z: G): G => gk(1 / u, ga(z, [-h, 0]));
      const back = u > 1 ? `\\dfrac{t${sgn(h)}}{${u}}` : `t${sgn(h)}`;
      const sum = (z: G): G => [z[0] + z[1], 0];
      const want = new Map<string, G>([
        ["치환한 $t$의 값을 $x$의 값으로 보았다.", sum(t)],
        [
          `$${lin(u, h)}=t$에서 $x$를 $${back}$로 구했다.`,
          sum(gk(1 / u, ga(t, [h, 0]))),
        ],
        [
          `$t$에 대한 방정식을 근의 공식으로 풀 때 $-b$를 $b$로 써서 $t=${cnum(-s, w)}$로 구했다.`,
          sum(toX([-s, w])),
        ],
        [
          "$t$에 대한 방정식을 근의 공식으로 풀 때 분모 $2$로 나누지 않았다.",
          sum(toX(gk(2, t))),
        ],
        [
          `$${lin(u, h)}=t$에서 $x$의 계수 $${u}$로 나누지 않았다.`,
          sum(ga(t, [-h, 0])),
        ],
        [`$x$를 구할 때 실수부분만 $${u}$로 나누었다.`, [(s - h) / u + w, 0]],
      ]);
      return audit(item, want);
    },
    count: 4,
  },
  make(u: number, h: number, s: number, w: number) {
    const [b, c] = [-2 * s, s * s + w * w];
    const L = lin(u, h);
    const { answerText, wrong } = substituteCase(u, h, s, w);
    return signSafe(
      {
        branch:
          u === 1
            ? "치환한 식의 x의 계수가 1"
            : "치환한 식의 x의 계수가 1이 아님",
        slots: [`(${L})^2${plusLead(b)}(${L})${sgn(c)}`],
        answer: `$${answerText}$`,
        steps: [
          `$${L}=t$로 놓으면 $${tri(1, b, c, "t")}=0$이다.`,
          `근의 공식에서 $t=\\dfrac{${-b}\\pm \\sqrt{${b * b - 4 * c}}}{2}=\\dfrac{${-b}\\pm ${cnum(0, 2 * w)}}{2}$이므로 $t=${cnum(s, w)}$ 또는 $t=${cnum(s, -w)}$이다.`,
          `$${L}=${cnum(s, w)}$에서 $x=${zover([s - h, w], u)}$이고, $${L}=${cnum(s, -w)}$에서 $x=${zover([s - h, -w], u)}$이다.`,
          `허수부분이 양수인 근은 $${zover([s - h, w], u)}$이므로 $a=${ratio(s - h, u)}$, $b=${ratio(w, u)}$이고, $a+b=${answerText}$이다.`,
        ],
        wrong,
      },
      seat([u, h, s, w]),
    );
  },
  check([text]) {
    const [z] = quadRoots(gap(`${text}=0`));
    need(!isReal(z));
    return res(plus(re(z), im(z)), [eq("a", re(z)), eq("b", im(z))]);
  },
});

/**
 * 근이 z/(1+ei) 또는 (x1+x2·i)(e+i)로 주어진 x²+ax+b=0. 처음에는 form 1을 s+t·iⁿ으로 두었으나, t의 부호를
 * 바꾸면 켤레복소수가 되어 a, b가 그대로였다(발문 변조가 통과). 곱의 꼴은 한 수의 부호를 바꾸어도 켤레가 되지 않는다.
 */
/** `+3i`, `-i` (계수 1은 쓰지 않는다) */
const iTerm = (c: number) => `${c === 1 ? "+" : c === -1 ? "-" : sgn(c)}i`;
function quotientCase(form: number, x1: number, x2: number, e: number) {
  const [s, t] = form ? [x1 * e - x2, x1 + x2 * e] : [x1, x2];
  return { s, t, a: -2 * s, b: s * s + t * t };
}

const quotientRoot = spec({
  key: "root-given-as-quotient-or-power",
  format: "단답형",
  difficulty: "응용",
  title: "복소수의 나눗셈이나 곱으로 주어진 근에서 구하는 실수 계수",
  ability: "calculation",
  plan: "주어진 근을 a+bi 꼴로 고친 뒤 대입하여 실수부분과 허수부분이 모두 0이 되게 한다.",
  why: "근을 먼저 복소수의 계산으로 정리해야 대입하여 두 식을 세울 수 있다.",
  concepts: [2, 3],
  pre: [MULTIPLY, DIVIDE, EQUAL],
  prompt: [
    "실수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$의 한 근이 $\\dfrac{@}{@}$일 때, $a+b$의 값을 구하시오.",
    "실수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$의 한 근이 $(@)(@)$일 때, $a+b$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "form 0 근 s+ti를 (s+ti)(1+ei)/(1+ei)로, s는 ±6 이하, t는 ±1~7, e는 ±1, ±2 · form 1 근 (x1+x2·i)(e+i), x1, x2는 ±1~5, e는 ±1~3",
    when: "근의 허수부분은 0이 아니다. 근과 그 켤레복소수는 같은 방정식이어서 한쪽만 둔다. b는 85 이하.",
    branch: "근이 복소수의 나눗셈 꼴 / 근이 복소수의 곱 꼴",
    load: "b 85 이하",
    each: () =>
      spread(
        [
          ...grid(span(-6, 6), nonzero(7), [1, -1, 2, -2]).map(([s, t, e]) => [
            0,
            s,
            t,
            e,
          ]),
          ...grid(nonzero(5), nonzero(5), nonzero(3)).map(([x1, x2, e]) => [
            1,
            x1,
            x2,
            e,
          ]),
        ],
        "x06-quotient-root",
      ),
    test: (form: number, x1: number, x2: number, e: number) => {
      const { s, t, b } = quotientCase(form, x1, x2, e);
      return (
        (t === 0 && "실수인 근") ||
        (b > 85 && "b가 큼") ||
        (!form &&
          (s - e * t === 0 || t + e * s === 0) &&
          "분자가 실수이거나 순허수")
      );
    },
    // 근과 켤레, x를 -x로 바꾼 것(s의 부호)은 같은 문항이다.
    twin: (form: number, x1: number, x2: number, e: number) => {
      const { s, t } = quotientCase(form, x1, x2, e);
      return `${form}|${Math.abs(s)}|${Math.abs(t)}`;
    },
    same: (form: number, x1: number, x2: number, e: number) => {
      const { s, t } = quotientCase(form, x1, x2, e);
      return [qkeyOfRoots(s, t * t)];
    },
    count: 4,
  },
  make(form: number, x1: number, x2: number, e: number) {
    const { s, t, a, b } = quotientCase(form, x1, x2, e);
    const z = cnum(s, t);
    const reP = P.num(s * s - t * t)
      .plus(P.v("a").times(s))
      .plus(P.v("b"));
    const imP = P.num(2 * s * t).plus(P.v("a").times(t));
    const k = 1 + e * e;
    const first = form
      ? `전개하면 $(${cnum(x1, x2)})(${cnum(e, 1)})=${x1 * e}${iTerm(x1)}${iTerm(x2 * e)}${iTerm(x2)}^2=${z}$이다.`
      : `분모와 분자에 $${cnum(1, -e)}$을 곱하면 $\\dfrac{(${cnum(s - e * t, t + e * s)})(${cnum(1, -e)})}{${k}}=\\dfrac{${cnum(s * k, t * k)}}{${k}}=${z}$이다.`;
    return {
      branch: form ? "근이 복소수의 곱 꼴" : "근이 복소수의 나눗셈 꼴",
      form,
      slots: form
        ? [cnum(x1, x2), cnum(e, 1)]
        : [cnum(s - e * t, t + e * s), cnum(1, e)],
      answer: `$${a + b}$`,
      steps: [
        first,
        `$x=${z}$를 대입하면 $(${z})^2+a(${z})+b=0$, 즉 $(${reP.tex})+(${imP.tex})i=0$이다.`,
        `$a$, $b$는 실수이므로 $${imP.tex}=0$, $${reP.tex}=0$이고, 앞의 식에서 $a=${a}$, 뒤의 식에서 $b=${b}$이다.`,
        `따라서 $a+b=${a + b}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const z = form
      ? mul(C(slots[0]), C(slots[1]))
      : div(C(slots[0]), C(slots[1]));
    need(!isReal(z));
    // 대입한 값의 허수부분이 0이 되는 a를 정수에서 찾고, 실수부분이 0이 되게 b를 정한다.
    const zz = mul(z, z);
    const found = range(-60, 60).flatMap((a) => {
      const rest = plus(zz, times(n(a), z));
      return im(rest).size ? [] : [[a, -int(re(rest))] as const];
    });
    const [a, b] = only(found);
    return res(a + b, [eq("a", a), eq("b", b)]);
  },
});

/* ── 심화하 ─────────────────────────────────────────────────────────────── */

/**
 * x²-2px+(p²+w²m)=0의 근 α=p+w√m i에서 α²+uα+v. 값은 [실수부분, √m i의 계수]의 정수 짝으로 센다.
 */
type Zm = readonly [re: number, k: number];
function reduceCase(p: number, w: number, m: number, u: number, v: number) {
  const c = p * p + w * w * m;
  const mul2 = (a: Zm, b: Zm): Zm => [
    a[0] * b[0] - a[1] * b[1] * m,
    a[0] * b[1] + a[1] * b[0],
  ];
  const add2 = (...l: Zm[]): Zm =>
    l.reduce<Zm>((s, z) => [s[0] + z[0], s[1] + z[1]], [0, 0]);
  const k2 = (k: number, z: Zm): Zm => [k * z[0], k * z[1]];
  const alpha: Zm = [p, w];
  const at = (z: Zm): Zm => add2(mul2(z, z), k2(u, z), [v, 0]);
  const answer = at(alpha);
  const list: [Zm, string][] = [
    [at([p, -w]), "허수부분이 음수인 근을 대입했다."],
    [
      add2(k2(2 * p + u, alpha), [v + c, 0]),
      `$\\alpha^2$을 $${lead(2 * p)}\\alpha+${c}$로 바꾸어 상수항의 부호를 반대로 썼다.`,
    ],
    [
      add2(k2(u - 2 * p, alpha), [v - c, 0]),
      `$\\alpha^2$을 $${lead(-2 * p)}\\alpha-${c}$로 바꾸어 일차항의 부호를 반대로 썼다.`,
    ],
    [
      add2([p * p + w * w * m, 2 * p * w], k2(u, alpha), [v, 0]),
      "$\\alpha^2$을 계산할 때 $i^2$을 $1$로 계산했다.",
    ],
    [
      at([2 * p, 2 * w]),
      "근의 공식에서 분모 $2$로 나누지 않은 수를 $\\alpha$로 썼다.",
    ],
  ];
  const text = (z: Zm) =>
    z[1]
      ? rootText(
          { p: z[0], k: Math.abs(z[1]), m, d: 1, imaginary: true },
          z[1] < 0 ? -1 : 1,
        )
      : `${z[0]}`;
  // 값이 실수인 갈래에서는 켤레근을 대입해도 같은 값이라 그 오답을 뺀다.
  const wrong: Wrong[] = list
    .filter(([z]) => z[0] !== answer[0] || z[1] !== answer[1])
    .map(([z, why]) => [text(z), why]);
  const g = (z: Zm): G => [z[0], z[1] * Math.sqrt(m)];
  return {
    c,
    answer,
    answerG: g(answer),
    result: text(answer),
    alphaText: text(alpha),
    wrong,
  };
}
const alphaPoly = (u: number, v: number) =>
  `\\alpha^2${u === 0 ? "" : u === 1 ? "+\\alpha" : u === -1 ? "-\\alpha" : `${sgn(u)}\\alpha`}${sgn(v)}`;

// HC10206 검토 65~68: 식 하나로 차수를 낮추어 대입하는 한 갈래 풀이여서 응용이다. 구하는 값이 실수인 조건
// (2p+u=0)은 α가 사라져 «허수부분이 양수인 근»이 쓸모없는 조건이 되므로 뺀다.
const reduceDegree: HighSpec = spec({
  key: "value-at-imaginary-root",
  format: "객관식",
  difficulty: "응용",
  title: "허근을 대입한 이차식의 값",
  ability: "calculation",
  plan: "허수부분이 양수인 근을 고르고, 근이 만족하는 등식으로 α²을 일차식으로 바꾸어 대입한다.",
  why: "두 근 가운데 조건에 맞는 근을 고르고, 등식으로 차수를 낮춘 뒤 복소수를 계산해야 한다.",
  concepts: [2, 3],
  pre: [FORMULA, NEGATIVE, MULTIPLY],
  prompt:
    "이차방정식 $@=0$의 두 근 가운데 허수부분이 양수인 근을 $\\alpha$라 할 때, $@$의 값은?",
  args: [],
  more: {
    domain:
      "x²-2px+(p²+w²m)=0, p는 ±1~4, 근의 허수부분 w√m에서 w는 1~3, m은 1, 2, 3, 5, 6, 7, α²+uα+v의 u는 ±6 이하, v는 ±1~9",
    when: "상수항 p²+w²m은 40 이하. 실제 잘못으로 센 오답이 넷이어야 한다. 2p+u=0이면 값이 실수이고 어느 근을 넣어도 같아 «허수부분이 양수인 근»이 쓸모없으므로 뺀다.",
    branch: "구하는 식에 α의 일차항이 있음 / 없음",
    load: "값의 실수부분 30 이하",
    each: () =>
      spread(
        grid(
          nonzero(4),
          span(1, 3),
          [1, 2, 3, 5, 6, 7],
          span(-6, 6),
          nonzero(9),
        ).filter(([p, w, m]) => p * p + w * w * m <= 40),
        "x06-value-at-root",
      ),
    test: (p: number, w: number, m: number, u: number, v: number) => {
      const { answer, answerG, wrong } = reduceCase(p, w, m, u, v);
      return (
        (2 * p + u === 0 && "값이 실수여서 근을 고르는 조건이 쓸모없음") ||
        (Math.abs(answer[0]) > 30 && "값이 큼") ||
        (distinctG(answerG, wrong) < 4 && "오답이 모자람")
      );
    },
    // 근의 중심 p로 옮긴 식 (x-p)²+(2p+u)(x-p)+g(p)와 근의 허수부분이 같으면 평행이동이다. x를 -x로 바꾸면 2p+u의
    // 부호만 바뀐다.
    twin: (p: number, w: number, m: number, u: number, v: number) =>
      `${w}|${m}|${Math.abs(2 * p + u)}|${p * p + u * p + v}`,
    same: (p: number, w: number, m: number) => [qkeyOfRoots(p, w * w * m)],
    audit: (p: number, w: number, m: number, u: number, v: number) => {
      const item = reduceDegree.make(p, w, m, u, v);
      // 설명대로 다시 센 값: 대입은 근삿값 복소수의 곱으로 직접 계산한다.
      const direct = (z: G): G => ga(gm(z, z), gk(u, z), [v, 0]);
      const c = p * p + w * w * m;
      const r = w * Math.sqrt(m);
      const A: G = [p, r];
      const want = new Map<string, G>([
        ["허수부분이 음수인 근을 대입했다.", direct([p, -r])],
        [
          `$\\alpha^2$을 $${lead(2 * p)}\\alpha+${c}$로 바꾸어 상수항의 부호를 반대로 썼다.`,
          ga(gk(2 * p, A), [c, 0], gk(u, A), [v, 0]),
        ],
        [
          `$\\alpha^2$을 $${lead(-2 * p)}\\alpha-${c}$로 바꾸어 일차항의 부호를 반대로 썼다.`,
          ga(gk(-2 * p, A), [-c, 0], gk(u, A), [v, 0]),
        ],
        [
          "$\\alpha^2$을 계산할 때 $i^2$을 $1$로 계산했다.",
          ga([p * p + r * r, 2 * p * r], gk(u, A), [v, 0]),
        ],
        [
          "근의 공식에서 분모 $2$로 나누지 않은 수를 $\\alpha$로 썼다.",
          direct([2 * p, 2 * r]),
        ],
      ]);
      return (
        audit(item, want) ||
        (!closeG(valueOf(item.answer), direct(A)) &&
          "정답이 직접 대입한 값과 다름")
      );
    },
    count: 4,
  },
  make(p: number, w: number, m: number, u: number, v: number) {
    const { c, result, alphaText, wrong } = reduceCase(p, w, m, u, v);
    const k = 2 * p + u;
    const linear = k === 0 ? `${v - c}` : `${lead(k)}\\alpha${sgn(v - c)}`;
    return {
      branch:
        u === 0
          ? "구하는 식에 α의 일차항이 없음"
          : "구하는 식에 α의 일차항이 있음",
      slots: [tri(1, -2 * p, c), alphaPoly(u, v)],
      answer: `$${result}$`,
      steps: [
        `근의 공식에서 $x=\\dfrac{${2 * p}\\pm \\sqrt{${-4 * w * w * m}}}{2}=${p}\\pm ${surd([w, m], true)}$이므로 $\\alpha=${alphaText}$이다.`,
        `$\\alpha$는 $${tri(1, -2 * p, c)}=0$의 근이므로 $\\alpha^2=${lead(2 * p)}\\alpha-${c}$이다.`,
        `$${alphaPoly(u, v)}=(${lead(2 * p)}\\alpha-${c})${u ? `${u > 0 ? "+" : ""}${lead(u)}\\alpha` : ""}${sgn(v)}=${linear}$이다.`,
        k === 0
          ? `따라서 구하는 값은 $${result}$이다.`
          : `따라서 구하는 값은 $${lead(k)}(${alphaText})${sgn(v - c)}=${result}$이다.`,
      ],
      wrong,
    };
  },
  check([f, g]) {
    const [z] = quadRoots(E(f));
    need(!isReal(z));
    return res(atRoot(E(g.replace(/\\alpha/g, "x")), z));
  },
});

/** 무리수 계수 Sum에서 1과 √m의 계수 */
function partsOf(s: Sum, m: number) {
  let [r, k] = [q(0), q(0)];
  for (const [key, c] of s) {
    const [root, letters] = key.split("|");
    need(!letters, "문자가 남았습니다.");
    if (root === "1") r = r.add(c);
    else if (root === String(m)) k = k.add(c);
    else throw Error("다른 근호가 있습니다.");
  }
  return [r, k] as const;
}

// HC10206 검토 72~75: 근의 공식과 분모의 유리화 한 갈래이고, 같은 생각의 공개 유형(irrational-leading-
// coefficient)이 응용이다.
const rationalize = spec({
  key: "rationalize-irrational-root",
  format: "단답형",
  difficulty: "응용",
  title: "계수가 무리수인 이차방정식의 근을 유리화하기",
  ability: "calculation",
  plan: "근의 공식에 무리수 계수를 넣어 근호 안을 정리하고, 분모의 무리수를 유리화한다.",
  why: "근호 안의 식이 제곱수로 정리됨을 보고, 두 근 가운데 하나는 정수로 하나는 분모를 유리화하여 써야 한다.",
  concepts: [1, 4],
  pre: [FORMULA, RATIONAL],
  prompt:
    "이차방정식 $@=0$의 두 근 가운데 무리수인 근을 $a+b\\sqrt{@}$ ($a$, $b$는 유리수)로 나타낼 때, $a+b$의 값을 구하시오.",
  args: [],
  more: {
    domain: "(√m-t)x²-2tx-(√m+t)=0, m은 제곱수가 아닌 2~15, t는 ±1~3",
    when: "m≠t². 다른 근은 -1이다.",
    branch: "유리화한 분모가 양수 / 음수",
    load: "m 15 이하",
    each: () => spread(grid(span(2, 15), nonzero(3)), "x06-rationalize"),
    test: (m: number, t: number) =>
      (isSquare(m) && "제곱수") || (m === t * t && "분모가 0"),
    twin: (m: number, t: number) => `${m}|${Math.abs(t)}`,
    same: (m: number, t: number) => [`irr:${m}|${t}`],
    count: 4,
  },
  make(m: number, t: number) {
    const den = m - t * t;
    const R = `\\sqrt{${m}}`;
    const A = `${R}${sgn(-t)}`;
    const C0 = `${R}${sgn(t)}`;
    const [a, b, sum] = [
      ratio(m + t * t, den),
      ratio(2 * t, den),
      ratio(m + t * t + 2 * t, den),
    ];
    // 분모가 1이면 쓰지 않고, 음수이면 부호를 분수 앞으로 뺀다.
    const num = `${m + t * t}${sgn(2 * t)}${R}`;
    const [lead, d] = [den < 0 ? "-" : "", Math.abs(den)];
    const over = (top: string, wrap: boolean) =>
      d === 1
        ? `${lead}${lead && wrap ? `(${top})` : top}`
        : `${lead}\\dfrac{${top}}{${d}}`;
    return {
      branch: den > 0 ? "유리화한 분모가 양수" : "유리화한 분모가 음수",
      slots: [`(${A})x^2${plusLead(-2 * t)}x-(${C0})`, `${m}`],
      answer: `$${sum}$`,
      steps: [
        `근의 공식에 넣으면 근호 안은 $${4 * t * t}+4(${A})(${C0})=${4 * t * t}+4\\times ${wrapN(den)}=${4 * m}$이므로 $x=\\dfrac{${2 * t}\\pm 2${R}}{2(${A})}=\\dfrac{${t}\\pm ${R}}{${A}}$이다.`,
        `$\\dfrac{${t}-${R}}{${A}}=-1$이고, 무리수인 근은 $\\dfrac{${C0}}{${A}}=${over(`(${C0})^2`, false)}=${over(num, true)}$이다.`,
        `따라서 $a=${a}$, $b=${b}$이므로 $a+b=${sum}$이다.`,
      ],
    };
  },
  check([text, mText]) {
    const m = Number(mText);
    const f = E(text);
    const [[a0, a1], [c0, c1]] = [2, 0].map((e) => partsOf(coef(f, "x", e), m));
    // 다른 근이 -1임을 대입으로 확인하고, f=(x+1)(Ax+C)에서 무리수인 근 -C/A를 유리화한다.
    need(!atRoot(f, n(-1)).size, "-1이 근이 아닙니다.");
    const den = a0.mul(a0).add(a1.mul(a1).mul(q(m)).neg());
    const ra = c0
      .mul(a0)
      .add(c1.mul(a1).mul(q(m)).neg())
      .neg()
      .div(den);
    const rb = c1.mul(a0).add(c0.mul(a1).neg()).neg().div(den);
    const root = plus(rat(ra), times(rat(rb), E(`\\sqrt{${m}}`)));
    need(!atRoot(f, root).size, "유리화한 근이 근이 아닙니다.");
    return res(rat(ra.add(rb)), [eq("a", rat(ra)), eq("b", rat(rb))]);
  },
});

/* ── 심화중 ─────────────────────────────────────────────────────────────── */

/** x²+2kx+(vk+e)=0. form 0은 허수부분이 √W인 근(k가 둘), form 1은 실수부분이 p인 허근(k가 하나) */
function partCase(form: number, x1: number, x2: number, w: number) {
  if (!form) {
    const [k1, k2] = [Math.min(x1, x2), Math.max(x1, x2)];
    return { v: k1 + k2, e: w - k1 * k2, ks: [k1, k2], W: w };
  }
  // form 1: x1=p(실수부분), x2=v, w=e
  const [p, v, e] = [x1, x2, w];
  return { v, e, ks: [-p], W: -p * p - v * p + e };
}
const constText = (v: number, e: number) =>
  `${v === 0 ? "" : `${v > 0 ? "+" : "-"}${Math.abs(v) === 1 ? "" : Math.abs(v)}k`}${sgn(e)}`;
/** g의 문자 k에 정수를 넣은 식 */
function putK(g: Sum, k: number): Sum {
  let out: Sum = new Map();
  for (const [key, c] of g) {
    const [root, letters] = key.split("|");
    const e = [...letters].filter((l) => l === "k").length;
    const rest = [...letters].filter((l) => l !== "k").join("");
    out = plus(out, new Map([[`${root}|${rest}`, c.mul(q(k ** e))]]));
  }
  return out;
}

// HC10206 검토 100~103: (x+k)²으로 고치면 실수부분이 -k라는 한 줄로 k가 나오거나 k의 이차방정식 하나로 끝나
// 심화하로 옮긴다(대입하여 두 식을 세우는 것과 값을 모두 찾는 경우 나누기는 남는다).
const knownPart = spec({
  key: "imaginary-root-with-one-known-part",
  format: "서술형",
  difficulty: "심화하",
  title: "실수부분이나 허수부분만 알려진 허근",
  ability: "reasoning",
  plan: "허근을 미지수가 든 복소수로 놓고 대입하여 실수부분과 허수부분이 모두 0인 두 식을 세운다.",
  why: "허수부분의 식에서 0이 아닌 수로 나누어 한 문자를 없애고, 남은 식에서 가능한 값을 모두 찾아야 한다.",
  concepts: [2, 3, 4],
  pre: [EQUAL, MULTIPLY, FACTOR],
  prompt: [
    "$x$에 대한 이차방정식 $x^2+2kx@=0$이 허수부분이 $@$인 근을 가질 때, 실수 $k$의 값을 모두 구하고, 그 과정을 서술하시오.",
    "$x$에 대한 이차방정식 $x^2+2kx@=0$이 실수부분이 $@$인 허근을 가질 때, 실수 $k$의 값과 이 방정식의 두 근을 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "form 0 허수부분 √W(W는 1~12)와 두 k의 값 k1<k2(±5 이하) · form 1 실수부분 p(±1~4), 상수항 vk+e의 v는 ±4 이하, e는 ±1~20",
    when: "form 0은 k1≠k2. form 1은 허수부분의 제곱 -p²-vp+e가 양수이다.",
    branch: "허수부분이 주어져 k가 둘 / 실수부분이 주어져 k가 하나",
    load: "상수항의 수 20 이하",
    each: () =>
      spread(
        [
          ...grid(span(-5, 5), span(-5, 5), span(1, 12))
            .filter(([a, b]) => a < b)
            .map(([a, b, w]) => [0, a, b, w]),
          ...grid(nonzero(4), span(-4, 4), nonzero(20)).map(([p, v, e]) => [
            1,
            p,
            v,
            e,
          ]),
        ],
        "x06-known-part",
      ),
    test: (form: number, x1: number, x2: number, w: number) => {
      const { v, e, W } = partCase(form, x1, x2, w);
      return (
        (e === 0 && "상수항이 없음") ||
        (Math.abs(e) > 20 && "상수항이 큼") ||
        (Math.abs(v) > 6 && "k의 계수가 큼") ||
        (W <= 0 && "허근이 아님") ||
        (form === 1 && W > 30 && "허수부분이 큼")
      );
    },
    // x를 x+h로 옮기면 k의 값이 함께 움직인다(form 0은 k1-k2와 W, form 1은 허수부분의 제곱과 v의 홀짝이 남는다).
    twin: (form: number, x1: number, x2: number, w: number) => {
      const { v, W } = partCase(form, x1, x2, w);
      return form ? `1|${W}|${Math.abs(v) % 2}` : `0|${Math.abs(x1 - x2)}|${W}`;
    },
    same: (form: number, x1: number, x2: number, w: number) => {
      const { ks, W } = partCase(form, x1, x2, w);
      // k의 두 값이 부호만 다르면 두 열쇠가 같다(x를 -x로) — 한 번만 낸다.
      return [...new Set(ks.map((k) => qkeyOfRoots(-k, W)))];
    },
    count: 4,
  },
  make(form: number, x1: number, x2: number, w: number) {
    const { v, e, ks, W } = partCase(form, x1, x2, w);
    const tail = constText(v, e);
    const k = P.v("k");
    if (!form) {
      const [k1, k2] = ks;
      const a = P.v("a");
      const reP = a
        .pow(2)
        .plus(k.times(a).times(2))
        .plus(k.times(v))
        .plus(e - W);
      const kq = P.coef([1, -v, -(e - W)], "k");
      const [sk, sm] = pull(W);
      const part = surd([sk, sm]);
      const wi = surd([sk, sm], true);
      const two = surd([2 * sk, sm]);
      const imText = `${two}(a+k)`;
      const rootsOf = (kv: number) => {
        const R: Root = { p: -kv, k: sk, m: sm, d: 1, imaginary: true };
        return `$${rootText(R)}$, $${rootText(R, -1)}$`;
      };
      return {
        branch: "허수부분이 주어져 k가 둘",
        form,
        slots: [tail, part],
        answer: `$${k1}$, $${k2}$`,
        steps: [
          `허수부분이 $${part}$인 근을 $a+${wi}$ ($a$는 실수)라 하고 대입하면 $(a+${wi})^2+2k(a+${wi})${tail}=0$이다.`,
          [
            `실수부분과 허수부분으로 나누면 $(${reP.tex})+${imText}i=0$이고, $a$, $k$는 실수이므로 $${imText}=0$, $${reP.tex}=0$이다. 앞의 식에서 $a=-k$이다.`,
            `실수부분과 허수부분으로 나누어 두 식을 세웠으나 $a=-k$를 끌어내지 못했다.`,
            `$(x+k)^2=k^2${constText(-v, -e)}$로 고쳐 허근의 실수부분이 $-k$이고 허수부분의 제곱이 $-(k^2${constText(-v, -e)})$임을 써도 된다.`,
            `허수부분의 식에서 부호를 잘못 옮겨 $a=k$로 놓았다.`,
          ],
          [
            `$a=-k$를 뒤의 식에 넣으면 $-k^2${constText(v, e - W)}=0$, 즉 $${kq.tex}=0$이므로 $${factored(k1, k2, "k")}=0$에서 $k=${k1}$ 또는 $k=${k2}$이다.`,
            `$k$에 대한 이차방정식을 세웠으나 두 값을 모두 구하지 못했다.`,
            `앞 기준에서 완전제곱식으로 고쳤다면 $-(k^2${constText(-v, -e)})=${W}$에서 같은 이차방정식을 얻는다.`,
            `$k$의 두 값 가운데 하나만 답했다.`,
          ],
          `$k=${k1}$이면 두 근은 ${rootsOf(k1)}이고, $k=${k2}$이면 두 근은 ${rootsOf(k2)}이다.`,
          `따라서 구하는 $k$의 값은 $${k1}$, $${k2}$이다.`,
        ],
      };
    }
    const p = x1;
    const kk = -p;
    const [sk, sm] = pull(W);
    const R: Root = { p, k: sk, m: sm, d: 1, imaginary: true };
    const b = P.v("b");
    const reP = P.num(p * p)
      .minus(b.pow(2))
      .plus(k.times(2 * p))
      .plus(k.times(v))
      .plus(e);
    const imP = b
      .times(k)
      .times(2)
      .plus(b.times(2 * p));
    return {
      branch: "실수부분이 주어져 k가 하나",
      form,
      slots: [tail, `${p}`],
      answer: `$k=${kk}$, $${rootText(R)}$, $${rootText(R, -1)}$`,
      steps: [
        `실수부분이 $${p}$인 허근을 $${p}+bi$ ($b$는 $0$이 아닌 실수)라 하고 대입하면 $(${p}+bi)^2+2k(${p}+bi)${tail}=0$이다.`,
        [
          `실수부분과 허수부분으로 나누면 $(${reP.tex})+(${imP.tex})i=0$이고, $b$, $k$는 실수이므로 $${imP.tex}=0$, $${reP.tex}=0$이다. 앞의 식은 $2b(k${sgn(p)})=0$이고 $b\\ne 0$이므로 $k=${kk}$이다.`,
          `실수부분과 허수부분으로 나누어 두 식을 세웠으나 $b\\ne 0$을 써서 $k$를 구하지 못했다.`,
          `$(x+k)^2=k^2${constText(-v, -e)}$로 고쳐 허근의 실수부분이 $-k$임을 써서 $k=${kk}$를 얻어도 된다.`,
          `허수부분의 식에서 $b=0$으로 놓아 허근이 아닌 경우를 골랐다.`,
        ],
        [
          `$k=${kk}$를 뒤의 식에 넣으면 $b^2=${W}$이므로 $b=\\pm ${surd([sk, sm])}$이고, 두 근은 ${orRoots(R)}이다.`,
          `$k$를 대입하여 $b^2$의 값을 구했으나 두 근을 쓰지 못했다.`,
          `앞 기준에서 완전제곱식으로 고쳤다면 $(x${sgn(kk)})^2=${-W}$에서 같은 두 근을 얻는다.`,
          `$b^2=${W}$에서 $b$의 값을 하나만 써서 근을 하나만 답했다.`,
        ],
        `$b^2=${W}$은 양수이므로 실수부분이 $${p}$인 허근이 실제로 있다.`,
        `따라서 $k=${kk}$이고, 두 근은 $${rootText(R)}$, $${rootText(R, -1)}$이다.`,
      ],
    };
  },
  check([tail, part], form) {
    const g = E(`x^2+2kx${tail}`);
    const hit = range(-40, 40).flatMap((k) => {
      const [z, w] = quadRoots(putK(g, k));
      if (isReal(z)) return [];
      const ok = form ? same(re(z), E(part)) : same(im(z), E(part));
      return ok ? [{ k, z, w }] : [];
    });
    if (!form) {
      need(hit.length === 2, "k가 둘이 아닙니다.");
      const [k1, k2] = hit.map((h) => h.k).sort((a, b) => a - b);
      return res(
        `$${k1}$, $${k2}$`,
        [eq("a", E("-k"))],
        [eq("k", k1), eq("k", k2)],
      );
    }
    const { k, z, w } = only(hit);
    return res(
      `$k=${k}$, ${writeAll([z, w])}`,
      [eq("k", k)],
      [eq("x", z), eq("x", w)],
    );
  },
});

export const x06Extra: readonly HighSpec[] = [
  commonFactor,
  squares,
  fractionFormula,
  substitute,
  quotientRoot,
  reduceDegree,
  rationalize,
  knownPart,
];
