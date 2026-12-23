/** HC10206 이차방정식. 절댓값 방정식, 판별식, 근과 계수의 관계는 뒤 차시로 미룬다. */
import {
  E,
  cells,
  coef,
  eq,
  int,
  ints,
  isNil,
  minus,
  n,
  need,
  only,
  plus,
  put,
  q,
  range,
  rat,
  res,
  same,
  solve,
  times,
  total,
  val,
  type Sum,
} from "../../check";
import { P, lin, sgn, wrap } from "../../mp";
import { spec, type HighLessonSpecs } from "../../spec";
import { boxed, list, split } from "../kit";
import {
  C,
  approx,
  atRoot,
  bothRoots,
  close,
  conj,
  div,
  gadd,
  gap,
  gmul,
  gpow,
  im,
  isReal,
  mul,
  ndiv,
  quadRoots,
  re,
  reduce,
  rn,
  rootOf,
  square,
  whole,
  writeAll,
  type G,
} from "./check";
import {
  bothText,
  chain,
  factored,
  formula,
  ratio,
  rootText,
  rt,
  surd,
  turn,
  type Root,
} from "./kit";

const PARTS = "h1-02-01-c3";
const KINDS = "h1-02-01-c4";
const EQUAL = "h1-02-01-c1";
const DIVIDE = "h1-02-02-c1";
const MULTIPLY = "h1-02-02-c3";
const CONJ = "h1-02-03-c1";
const PAIR = "h1-02-03-c4";
const POWER = "h1-02-04-c4";
const CYCLE = "h1-02-04-c1";
const NEGATIVE = "h1-02-05-c2";
const IDENTITY = "h1-01-07-c1";
const SOLUTION = "m3-03-01-c2";
const ZERO = "m3-03-01-c4";
const FACTOR = "m3-03-01-c5";
const BY_ROOT = "m3-03-01-c7";
const FORMULA = "m3-03-02-c1";
const COMPLETE = "m3-03-02-c5";
const AREA = "m3-03-03-c5";
const SQUARE = "m3-02-01-c3";
const RATIONAL = "m3-02-01-c8";
const COMMON = "m3-02-02-c3";
const LEAST = "m3-04-03-c5";
const LINEAR = "m1-03-06-c5";
const ADDING = "m2-03-02-c3";
const DIVISOR = "m1-01-02-c5";

/* ── 저작 쪽 표기 ── */
const tri = (a: number, b: number, c: number, letter = "x") =>
  P.coef([a, b, c], letter).tex;
/** 부호만 남은 계수 자리 */
const lead = (c: number) => (c === 1 ? "+" : c === -1 ? "-" : sgn(c));
const alpha = (text: string) => text.replace(/x/g, "\\alpha");
const beta = (text: string) => text.replace(/x/g, "\\beta");
const orRoots = (r: Root) => `$x=${rootText(r)}$ 또는 $x=${rootText(r, -1)}$`;
const pairText = (r: Root) => `$${rootText(r)}$, $${rootText(r, -1)}$`;
/** 근의 공식에 넣어 정리하는 과정 */
function byFormula(a: number, b: number, c: number): string {
  const D = b * b - 4 * a * c;
  const top = `-${wrap(b)}\\pm `;
  return chain(
    "x",
    `\\dfrac{${top}\\sqrt{${wrap(b)}^2-4\\times ${a}\\times ${wrap(c)}}}{2\\times ${a}}`,
    `\\dfrac{${-b}\\pm \\sqrt{${D}}}{${2 * a}}`,
    bothText(formula(a, b, c)),
  );
}
const under = (a: number, b: number, c: number) => b * b - 4 * a * c;
/** 두 근이 p±k√m i이고 최고차항의 계수가 1인 식의 계수 */
const from = (p: number, k: number, m: number) =>
  [-2 * p, p * p + k * k * m] as const;
const rootOfForm = (p: number, k: number, m: number): Root => ({
  p,
  k: Math.abs(k),
  m,
  d: 1,
  imaginary: true,
});
/** p+k√m i. k의 부호를 그대로 쓴다. */
const point = (p: number, k: number, m: number) =>
  rootText(rootOfForm(p, k, m), k < 0 ? -1 : 1);
/** p+k√m i의 제곱 */
const squared = (p: number, k: number, m: number) => {
  const [a, b] = [p * p - k * k * m, 2 * p * k];
  return b ? point(a, b, m) : `${a}`;
};
const shifted = (p: number, letter = "x") =>
  p ? `(${letter}${sgn(-p)})^2` : `${letter}^2`;

/* ── 검산 쪽: 인쇄된 근을 대입하거나 일차항을 없애어 다시 푼다. ── */
const X = E("x");
const roots = (text: string) => quadRoots(E(text));
/** 근호 안의 수와 그 값. 해설의 `\sqrt{-11}=\sqrt{11}i`를 확인한다. */
const radicand = (f: Sum) => {
  const { a, v } = square(f);
  const D = v.mul(a).mul(a).mul(q(4));
  return eq(`\\sqrt{${int(rat(D))}}`, rootOf(D));
};
/** (x-z)(x-w)의 전개 */
const through = (z: Sum, w: Sum) => reduce(times(minus(X, z), minus(X, w)));
const other = (f: Sum, z: Sum): Sum =>
  only(quadRoots(f).filter((w) => !same(w, z)));
const alike = (a: string, b: string) =>
  need(a === b, "되풀이되는 수가 서로 다릅니다.");
const real = (z: G) => {
  need(Math.abs(z[1]) < 1e-6);
  return whole(z[0]);
};
const poly2 = (b: number, c: number): Sum =>
  total(E("x^2"), times(n(b), X), n(c));
const numeric = (a: number, b: number, c: number): [G, G] => {
  const h = -b / (2 * a);
  const r = rn(h * h - c / a);
  return [gadd([h, 0], r), gadd([h, 0], [-r[0], -r[1]])];
};
const value = (a: number, b: number, c: number, z: G): G =>
  gadd(gmul([a, 0], gmul(z, z)), gmul([b, 0], z), [c, 0]);

/* ── <보기>의 명제 ── x^2+ax+b=0, a와 b는 실수 */
const TURNED =
  "주어진 방정식은 $\\left(x+\\dfrac{a}{2}\\right)^2=\\dfrac{a^2}{4}-b$와 같다.";
const claims: readonly (readonly [string, boolean, string, string])[] = [
  [
    "한 근이 허수이면 다른 한 근도 허수이다.",
    true,
    `${TURNED} 허수인 근은 우변이 음수일 때에만 나오고, 이때 두 근은 모두 허수이다.`,
    "허근이 하나만 있을 수 있다고 보았다.",
  ],
  [
    "$b$가 양수이면 두 근은 모두 허수이다.",
    false,
    "$a=-3$, $b=2$이면 $x^2-3x+2=0$의 두 근은 $1$, $2$로 모두 실수이다.",
    "상수항의 부호만으로 허근을 갖는다고 판단했다.",
  ],
  [
    "두 근이 모두 허수이면 $b$는 양수이다.",
    true,
    `${TURNED} 두 근이 허수이면 우변이 음수이므로 $b$는 $\\dfrac{a^2}{4}$보다 크고, $\\dfrac{a^2}{4}$은 $0$ 이상이므로 $b$는 양수이다.`,
    "허근을 가질 때의 상수항의 부호를 살피지 않았다.",
  ],
  [
    "$\\alpha$가 이 방정식의 근이면 $-\\alpha$는 이차방정식 $x^2-ax+b=0$의 근이다.",
    true,
    "$x=-\\alpha$를 $x^2-ax+b$에 대입하면 $\\alpha^2+a\\alpha+b$가 되고, 이 값은 $0$이다.",
    "근의 부호를 바꾼 수를 대입하지 않았다.",
  ],
  [
    "$0$이 아닌 수 $\\alpha$가 이 방정식의 근이면 $x=\\dfrac{1}{\\alpha}$은 등식 $bx^2+ax+1=0$을 만족한다.",
    true,
    "$\\alpha^2+a\\alpha+b=0$의 양변을 $\\alpha^2$으로 나누면 $1+\\dfrac{a}{\\alpha}+\\dfrac{b}{\\alpha^2}=0$이다. 이 식은 $bx^2+ax+1=0$에 $x=\\dfrac{1}{\\alpha}$을 대입한 것과 같다.",
    "근의 역수를 대입한 식을 정리하지 못했다.",
  ],
  [
    "순허수인 근을 가지면 $a=0$이다.",
    true,
    "$0$이 아닌 실수 $q$에 대하여 $x=qi$를 대입하면 $(-q^2+b)+aqi=0$이다. 허수부분이 $0$이고 $q$는 $0$이 아니므로 $a=0$이다.",
    "순허수를 대입하여 허수부분을 살피지 않았다.",
  ],
  [
    "$a=0$이면 순허수인 근을 가진다.",
    false,
    "$a=0$, $b=-1$이면 $x^2-1=0$의 두 근은 $1$, $-1$로 모두 실수이다.",
    "상수항이 음수인 경우를 놓쳤다.",
  ],
  [
    "$b$가 음수이면 두 근은 서로 다른 두 실수이다.",
    true,
    `${TURNED} $\\dfrac{a^2}{4}$은 $0$ 이상이고 $-b$는 양수이므로 우변은 양수이다. 따라서 서로 다른 두 실근을 갖는다.`,
    "상수항이 음수일 때 완전제곱식의 우변의 부호를 놓쳤다.",
  ],
  [
    "$\\alpha$가 이 방정식의 근이면 $\\overline{\\alpha}$도 이 방정식의 근이다.",
    true,
    "$\\alpha^2+a\\alpha+b=0$의 양변의 켤레복소수를 구하면 $a$, $b$가 실수이므로 $(\\overline{\\alpha})^2+a\\overline{\\alpha}+b=0$이다.",
    "계수가 실수일 때의 켤레복소수의 성질을 쓰지 않았다.",
  ],
  [
    "$\\alpha$가 이 방정식의 근이면 $\\alpha^2$은 이차방정식 $x^2+a^2x+b^2=0$의 근이다.",
    false,
    "$a=-3$, $b=2$이면 $\\alpha=1$이 근이지만 $x^2+9x+4$에 $x=1$을 대입한 값은 $14$이다.",
    "계수를 제곱하면 근도 제곱된다고 보았다.",
  ],
];
const zeroAt = (a: number, b: number, c: number, z: G) =>
  close(value(a, b, c, z), [0, 0]);
const holds: readonly ((a: number, b: number, z: G, w: G) => boolean)[] = [
  (_a, _b, z, w) => !z[1] || !!w[1],
  (_a, b, z, w) => b <= 0 || (!!z[1] && !!w[1]),
  (_a, b, z, w) => !z[1] || !w[1] || b > 0,
  (a, b, z, w) => [z, w].every((v) => zeroAt(1, -a, b, [-v[0], -v[1]])),
  (a, b, z, w) =>
    [z, w].every((v) => close(v, [0, 0]) || zeroAt(b, a, 1, ndiv([1, 0], v))),
  (a, _b, z, w) => ![z, w].some((v) => !v[0] && !!v[1]) || a === 0,
  (a, _b, z, w) => a !== 0 || [z, w].some((v) => !v[0] && !!v[1]),
  (_a, b, z, w) => b >= 0 || (!z[1] && !w[1] && !close(z, w)),
  (a, b, z, w) => [z, w].every((v) => zeroAt(1, a, b, [v[0], -v[1]])),
  (a, b, z, w) => [z, w].every((v) => zeroAt(1, a * a, b * b, gmul(v, v))),
];
const boxes = [
  [0, 1, 3],
  [1, 2, 5],
  [7, 6, 9],
  [2, 4, 8],
  [9, 6, 5],
];

export const c06: HighLessonSpecs = {
  lesson: "HC10206",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "root-with-positive-imaginary-part",
      format: "객관식",
      difficulty: "기본",
      title: "근의 공식으로 구하는 허근",
      ability: "calculation",
      plan: "근의 공식에 계수를 넣고 근호 안의 음수를 허수단위로 나타낸다.",
      why: "근의 공식을 한 번 쓰고 음수의 제곱근을 정리하면 된다.",
      concepts: [1, 2],
      pre: [FORMULA, NEGATIVE, PARTS],
      prompt: `이차방정식 $@=0$의 두 근 가운데 허수부분이 양수인 것은?`,
      args: [
        [1, -1, 3],
        [1, 4, 7],
        [2, -2, 1],
        [1, -6, 13],
        [3, 2, 1],
      ] as [a: number, b: number, c: number][],
      make(a: number, b: number, c: number) {
        const r = formula(a, b, c);
        const show = (o: Partial<Root>, side: 1 | -1 = 1) =>
          rootText({ ...r, ...o }, side);
        return {
          branch: r.d > 1 ? "분모가 남는 허근" : "분모가 없어지는 허근",
          slots: [tri(a, b, c)],
          answer: `$${show({})}$`,
          steps: [
            `근의 공식에 계수를 넣으면 $${byFormula(a, b, c)}$이다.`,
            `여기에서 $${turn(under(a, b, c))}$를 이용했다.`,
            `두 근 가운데 허수부분이 양수인 것은 $${show({})}$이다.`,
          ],
          wrong: [
            [show({ p: -r.p }), "$-b$에서 부호를 바꾸지 않았다."],
            [show({}, -1), "허수부분이 음수인 근을 골랐다."],
            [show({ imaginary: false }), "근호 안의 음의 부호를 버렸다."],
            [show({ d: 2 * r.d }), "분모의 값을 잘못 계산했다."],
            [show({ k: r.k + 1 }), "근호 안의 수를 잘못 정리했다."],
          ],
        };
      },
      check([f]) {
        return res(roots(f)[0], radicand(E(f)));
      },
    }),
    spec({
      key: "equation-having-given-root",
      format: "객관식",
      difficulty: "기본",
      title: "주어진 허수를 근으로 갖는 이차방정식",
      ability: "understanding",
      plan: "주어진 근에서 실수부분을 이항하고 양변을 제곱하여 이차방정식을 만든다.",
      why: "근이 방정식을 만족하는 값임을 알고 한 번 제곱하여 식을 얻으면 된다.",
      concepts: [2, 3],
      pre: [SOLUTION, SQUARE, NEGATIVE],
      prompt: `다음 이차방정식 가운데 $@$를 근으로 갖는 것은?`,
      args: [
        [1, 2, 1],
        [-2, 1, 3],
        [3, 1, 2],
        [-1, 3, 1],
        [2, 1, 5],
      ] as [p: number, k: number, m: number][],
      make(p: number, k: number, m: number) {
        const [b, c] = from(p, k, m);
        const v = -k * k * m;
        const text = (s: number, t: number) => `$${tri(1, s, t)}=0$`;
        return {
          branch: m === 1 ? "허수부분이 정수" : "허수부분이 무리수",
          slots: [point(p, k, m)],
          answer: text(b, c),
          steps: [
            `$x=${point(p, k, m)}$라 하면 $x${sgn(-p)}=${surd([k, m], true)}$이다.`,
            `양변을 제곱하면 $${shifted(p)}=${v}$이다.`,
            `좌변을 전개하여 정리하면 $${tri(1, b, c)}=0$이다. 나머지 이차방정식에 이 수를 대입하면 $0$이 되지 않는다.`,
          ],
          wrong: [
            [text(-b, c), "실수부분을 이항할 때 부호를 바꾸지 않았다."],
            [text(b, p * p + v), "제곱한 값의 음의 부호를 놓쳤다."],
            [text(b, -c), "상수항의 부호를 반대로 썼다."],
            [text(b, c + 1), "상수항을 잘못 계산했다."],
          ],
        };
      },
      check([t], _, choices) {
        const z = C(t);
        const hit = only(choices.filter((c) => isNil(atRoot(gap(c), z))));
        const p = re(z);
        const move = minus(X, p);
        return res(hit, [
          eq("x", z),
          times(move, move),
          rat(val(mul(minus(z, p), minus(z, p)))),
        ]);
      },
    }),
    spec({
      key: "other-root-from-one-root",
      format: "단답형",
      difficulty: "기본",
      title: "한 근을 알 때 다른 한 근",
      ability: "understanding",
      plan: "주어진 근을 대입하여 상수를 정하고 이차방정식을 다시 푼다.",
      why: "근을 대입하는 일과 인수분해로 푸는 일을 차례로 하면 된다.",
      concepts: [3, 4],
      pre: [SOLUTION, FACTOR],
      prompt: [
        `이차방정식 $@+k=0$의 한 근이 $@$일 때, 다른 한 근을 구하시오. (단, $k$는 상수이다.)`,
        `이차방정식 $x^2+kx@=0$의 한 근이 $@$일 때, 다른 한 근을 구하시오. (단, $k$는 상수이다.)`,
      ],
      args: [
        [0, 2, 5],
        [0, -1, 4],
        [1, 3, -4],
        [1, -2, -6],
        [0, -3, -2],
      ] as [form: number, r: number, s: number][],
      make(form: number, r: number, s: number) {
        const [b, c] = [-r - s, r * s];
        const k = form ? b : c;
        const put = form
          ? `${wrap(r)}^2+k\\times ${wrap(r)}${sgn(c)}=0`
          : `${wrap(r)}^2${b < 0 ? "-" : "+"}${Math.abs(b)}\\times ${wrap(r)}+k=0`;
        return {
          branch: form ? "일차항의 계수를 모름" : "상수항을 모름",
          form,
          slots: form ? [sgn(c), r] : [tri(1, b, 0), r],
          answer: `$${s}$`,
          steps: [
            `$x=${r}$가 근이므로 대입하면 $${put}$이고, 이를 풀면 $k=${k}$이다.`,
            `따라서 주어진 방정식은 $${tri(1, b, c)}=0$이다.`,
            `좌변을 인수분해하면 $${factored(r, s)}=0$이므로 $x=${r}$ 또는 $x=${s}$이다.`,
            `그러므로 다른 한 근은 $${s}$이다.`,
          ],
        };
      },
      check([s, t], form) {
        const f = form
          ? total(E("x^2"), times(E("k"), X), E(s))
          : plus(E(s), E("k"));
        const r = E(t);
        const [k] = solve([put(f, "x", r)], ["k"]);
        const z = other(put(f, "k", rat(k)), r);
        need(isReal(z));
        return res(z, eq("k", k));
      },
    }),
    spec({
      key: "squares-of-two-imaginary-roots",
      format: "단답형",
      difficulty: "기본",
      title: "완전제곱식으로 주어진 방정식의 두 근의 제곱의 합",
      ability: "calculation",
      plan: "제곱근을 구하여 두 허근을 정하고 각각 제곱하여 더한다.",
      why: "두 근이 바로 나오고 허수를 제곱하는 계산만 하면 된다.",
      concepts: [2],
      pre: [BY_ROOT, NEGATIVE, MULTIPLY],
      prompt: `이차방정식 $(x@)^2=@$의 두 근을 $\\alpha$, $\\beta$라 할 때, $\\alpha^2+\\beta^2$의 값을 구하시오.`,
      args: [
        [2, 3, 1],
        [-1, 1, 5],
        [3, 1, 2],
        [-2, 4, 1],
        [1, 2, 3],
      ] as [p: number, k: number, m: number][],
      make(p: number, k: number, m: number) {
        const w = k * k * m;
        const s = surd([k, m], true);
        const v = 2 * (p * p - w);
        return {
          branch: m === 1 ? "허수부분이 정수" : "허수부분이 무리수",
          slots: [sgn(-p), -w],
          answer: `$${v}$`,
          steps: [
            `제곱하여 $${-w}$가 되는 수는 $${s}$와 $-${s}$이므로 $x${sgn(-p)}=${s}$ 또는 $x${sgn(-p)}=-${s}$이다.`,
            `두 근을 $\\alpha=${point(p, k, m)}$, $\\beta=${point(p, -k, m)}$로 둔다.`,
            `각각 제곱하면 $\\alpha^2=${squared(p, k, m)}$, $\\beta^2=${squared(p, -k, m)}$이다.`,
            `두 식을 더하면 허수부분이 없어지므로 $\\alpha^2+\\beta^2=${v}$이다.`,
          ],
        };
      },
      check([s, t]) {
        const m = E(`x${s}`);
        const [z, w] = quadRoots(minus(times(m, m), E(t)));
        return res(
          plus(mul(z, z), mul(w, w)),
          [eq("\\alpha", z), eq("\\beta", w)],
          [eq("\\alpha^2", mul(z, z)), eq("\\beta^2", mul(w, w))],
        );
      },
    }),
    spec({
      key: "solve-by-completing-square",
      format: "서술형",
      difficulty: "기본",
      title: "완전제곱식으로 고쳐 푸는 이차방정식",
      ability: "calculation",
      plan: "상수항을 이항하고 양변에 같은 수를 더하여 완전제곱식을 만든다.",
      why: "정해진 차례대로 식을 고치고 음수의 제곱근을 구하면 된다.",
      concepts: [1, 2],
      pre: [COMPLETE, BY_ROOT, NEGATIVE],
      prompt: `이차방정식 $@=0$을 완전제곱식을 이용하여 풀고, 그 과정을 서술하시오.`,
      args: [
        [1, 3, 2, 1],
        [1, -1, 1, 5],
        [2, 2, 1, 3],
        [3, -1, 2, 1],
        [1, 5, 1, 2],
      ] as [a: number, p: number, k: number, m: number][],
      make(a: number, p: number, k: number, m: number) {
        const [b, c] = from(p, k, m);
        const w = k * k * m;
        const r = rootOfForm(p, k, m);
        const s = surd([k, m], true);
        return {
          branch: a === 1 ? "x²의 계수가 1" : "x²의 계수로 나눔",
          slots: [tri(a, a * b, a * c)],
          answer: pairText(r),
          steps: [
            a === 1
              ? `$x^2$의 계수가 $1$이므로 상수항만 우변으로 이항하면 $${tri(1, b, 0)}=${-c}$이다.`
              : `양변을 $${a}$로 나누면 $${tri(1, b, c)}=0$이고, 상수항을 우변으로 이항하면 $${tri(1, b, 0)}=${-c}$이다.`,
            `$x$의 계수의 절반인 $${-p}$를 제곱한 수 $${p * p}$를 양변에 더하면 $${tri(1, b, p * p)}=${-c}+${p * p}$이다.`,
            [
              `좌변을 완전제곱식으로 고치면 $${shifted(p)}=${-w}$이다.`,
              `양변에 같은 수를 더하여 좌변을 완전제곱식으로 만들었다.`,
              `$${tri(1, b, c)}$를 $${shifted(p)}+${w}$로 바로 고쳐도 된다.`,
              `완전제곱식을 만들 때 더한 수를 우변에는 더하지 않았다.`,
            ],
            [
              `제곱하여 $${-w}$가 되는 수는 $${s}$와 $-${s}$이므로 ${orRoots(r)}이다.`,
              `두 근 가운데 하나를 바르게 구했다.`,
              `근의 공식에 계수를 넣어 같은 두 근을 얻어도 된다.`,
              `음수의 제곱근은 없다고 보아 근이 없다고 답했다.`,
            ],
            `구한 두 수를 $x$에 대입하면 $${shifted(p)}$의 값이 모두 $${-w}$이므로 두 수는 주어진 방정식의 근이다.`,
          ],
        };
      },
      check([f]) {
        const g = E(f);
        const { h, v } = square(g);
        const m = plus(X, rat(h));
        const [z, w] = quadRoots(g);
        return res(
          writeAll([z, w]),
          [times(m, m), rat(v)],
          [eq("x", z), eq("x", w)],
        );
      },
    }),
    spec({
      key: "verify-root-and-find-other",
      format: "서술형",
      difficulty: "기본",
      title: "허수가 근임을 확인하고 다른 한 근 구하기",
      ability: "understanding",
      plan: "주어진 수를 대입하여 값이 0임을 보이고 완전제곱식으로 나머지 근을 찾는다.",
      why: "근의 뜻에 따라 대입하고 정리된 식에서 다른 근을 읽으면 된다.",
      concepts: [2, 3],
      pre: [SOLUTION, MULTIPLY, BY_ROOT],
      prompt: `복소수 $@$가 이차방정식 $@=0$의 근임을 보이고, 다른 한 근을 구하는 과정을 서술하시오.`,
      args: [
        [1, 2, 1, 1],
        [1, -1, 1, 3],
        [2, 1, 2, 1],
        [3, -2, 1, 1],
        [1, 3, -1, 5],
      ] as [a: number, p: number, k: number, m: number][],
      make(a: number, p: number, k: number, m: number) {
        const [b, c] = from(p, k, m);
        const z = point(p, k, m);
        const w = point(p, -k, m);
        const s = surd([Math.abs(k), m], true);
        const z2 = squared(p, k, m);
        const lift = a === 1 ? `(${z2})` : `${a}(${z2})`;
        return {
          branch: a === 1 ? "x²의 계수가 1" : "x²의 계수가 1이 아님",
          slots: [z, tri(a, a * b, a * c)],
          answer: `$${w}$`,
          steps: [
            [
              `먼저 $${z}$를 제곱하면 $(${z})^2=${z2}$이다.`,
              `허수단위의 제곱을 $-1$로 바꾸어 정리했다.`,
              `$x=${z}$에서 실수부분을 이항한 뒤 제곱하여 확인해도 된다.`,
              `$i^2$을 $1$로 계산했다.`,
            ],
            `이를 주어진 방정식의 좌변에 대입하면 $${lift}${sgn(a * b)}(${z})${sgn(a * c)}=0$이다.`,
            `좌변의 값이 $0$이므로 $${z}$는 주어진 이차방정식의 근이다.`,
            `한편 주어진 방정식을 완전제곱식으로 고치면 $${shifted(p)}=${-k * k * m}$이다.`,
            [
              `제곱하여 $${-k * k * m}$이 되는 수는 $${s}$와 $-${s}$이므로 ${orRoots(rootOfForm(p, k, m))}이다.`,
              `제곱근을 두 개 모두 찾았다.`,
              `근의 공식으로 두 근을 구하여 확인해도 된다.`,
              `다른 한 근의 실수부분의 부호까지 바꾸었다.`,
            ],
            `따라서 다른 한 근은 $${w}$이다.`,
          ],
        };
      },
      check([t, s]) {
        const z = C(t);
        const f = E(s);
        need(isNil(atRoot(f, z)));
        const w = other(f, z);
        return res(w, eq(`(${t})^2`, mul(z, z)), [eq("x", z), eq("x", w)]);
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "irrational-leading-coefficient",
      format: "객관식",
      difficulty: "응용",
      title: "이차항의 계수가 무리수인 이차방정식",
      ability: "calculation",
      plan: "이차항의 계수가 유리수가 되도록 양변에 무리수를 곱한 뒤 인수분해한다.",
      why: "곱할 수를 골라 식을 간단히 하고 무리수가 있는 식을 인수분해해야 한다.",
      concepts: [4],
      pre: [RATIONAL, FACTOR],
      prompt: `이차방정식 $@=0$의 두 근 가운데 무리수인 것은?`,
      args: [
        [2, 1, 1, 3],
        [5, 2, -1, 1],
        [10, 3, 1, 2],
        [17, 4, -1, 2],
        [2, 1, -1, 2],
      ] as [m: number, k: number, r: 1 | -1, t: number][],
      make(m: number, k: number, r: 1 | -1, t: number) {
        const root = rt(m);
        const inside = r > 0 ? t - k : -k - t;
        const f = `(${root}-${k})x^2${r > 0 ? "-" : "+"}(${root}${sgn(inside)})x${sgn(r * t)}`;
        const times = (c: number, d: number) =>
          `${c === 1 ? "" : c === -1 ? "-" : c}${root}${sgn(d)}`;
        const w = times(t, t * k);
        const by = `${root}+${k}`;
        const mid =
          r > 0 ? `-(${times(t, t * k + 1)})x` : `-(${times(t, t * k - 1)})x`;
        const last = r > 0 ? `+(${w})` : `-(${w})`;
        return {
          branch: r > 0 ? "유리수인 근이 1" : "유리수인 근이 -1",
          slots: [f],
          answer: `$${w}$`,
          steps: [
            `$(${root}-${k})(${by})=1$이므로 주어진 방정식의 양변에 $${by}$를 곱한다.`,
            `정리하면 $x^2${mid}${last}=0$이다.`,
            `좌변을 인수분해하면 $(x${sgn(-r)})(x-(${w}))=0$이므로 $x=${r}$ 또는 $x=${w}$이다.`,
            `두 근 가운데 무리수인 것은 $${w}$이다.`,
          ],
          wrong: [
            [times(t, -t * k), "양변에 곱한 수를 바르게 고르지 않았다."],
            [times(-t, -t * k), "인수분해한 뒤 근의 부호를 바꾸지 않았다."],
            [times(t, t * k + 1), "일차항의 계수를 그대로 근으로 보았다."],
            [times(t, t * k - 1), "두 근의 합에서 다른 근을 빼지 않았다."],
            [times(t, t * k + 2), "상수항을 정리할 때 계산이 틀렸다."],
          ],
        };
      },
      check([t], _, choices) {
        const f = E(t);
        const r = only(range(-20, 20).filter((v) => isNil(put(f, "x", v))));
        const hit = only(
          choices.filter((c) => {
            const z = E(c.replace(/\$/g, ""));
            return (
              [...z.keys()].some((k) => k !== "1|") && isNil(put(f, "x", z))
            );
          }),
        );
        return res(hit, eq("x", r));
      },
    }),
    spec({
      key: "rearranged-equation-parts",
      format: "객관식",
      difficulty: "응용",
      title: "전개하여 정리한 이차방정식의 허근",
      ability: "calculation",
      plan: "좌변을 전개하고 모든 항을 한쪽으로 모은 뒤 근의 공식을 쓴다.",
      why: "전개, 이항, 근의 공식을 차례로 정확히 이어야 한다.",
      concepts: [1, 2],
      pre: ["m3-02-01-c7", FORMULA, NEGATIVE],
      prompt: `이차방정식 $@=@$의 두 근이 $p\\pm \\sqrt{q}i$일 때, $p+q$의 값은? (단, $p$, $q$는 유리수이다.)`,
      args: [
        [1, 1, 1, -3, 1, 2, 3, 1],
        [1, 2, 1, 3, 1, -1, 2, 3],
        [2, -1, 1, 3, 1, 3, 5, 2],
        [3, 1, 1, -2, 1, -2, 6, 1],
        [1, -5, 1, 1, 2, 1, 5, 3],
      ] as [
        a: number,
        b: number,
        c: number,
        d: number,
        m: number,
        p: number,
        w: number,
        less: number,
      ][],
      make(
        a: number,
        b: number,
        c: number,
        d: number,
        m: number,
        p: number,
        w: number,
        less: number,
      ) {
        const L = [a * c, a * d + b * c, b * d];
        const [u, t] = from(p, 1, w);
        const N = [m, m * u, m * t];
        const right = P.coef([L[0] - N[0], L[1] - N[1], L[2] - N[2]]);
        const v = p + w;
        return {
          branch: L[0] === N[0] ? "우변이 일차식 이하" : "우변이 이차식",
          slots: [`(${P.coef([a, b]).tex})(${P.coef([c, d]).tex})`, right.tex],
          answer: `$${v}$`,
          steps: [
            `좌변을 전개하면 $${P.coef(L).tex}=${right.tex}$이다.`,
            `우변의 항을 모두 이항하여 정리하면 $${P.coef(N).tex}=0$${m === 1 ? "" : `이고, 양변을 $${m}$로 나누면 $${tri(1, u, t)}=0$`}이다.`,
            `근의 공식에서 $${byFormula(1, u, t)}$이다.`,
            `따라서 $p=${p}$, $q=${w}$이므로 $p+q=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [-p + w, "실수부분의 부호를 반대로 썼다."],
              [2 * p + 4 * w, "분모로 나누기 전의 수를 더했다."],
              [p - w, "근호 안의 음의 부호를 그대로 두었다."],
              [v + 1, "정리하는 과정에서 계산이 틀렸다."],
            ],
            less,
          ),
        };
      },
      check([l, r]) {
        const [z] = quadRoots(minus(E(l), E(r)));
        need(!isReal(z));
        const p = re(z);
        const w = times(im(z), im(z));
        return res(plus(p, w), [eq("p", p), eq("q", w)]);
      },
    }),
    spec({
      key: "real-coefficients-from-complex-root",
      format: "단답형",
      difficulty: "응용",
      title: "한 허근으로 정해지는 두 실수 계수",
      ability: "calculation",
      plan: "허근을 대입한 등식에서 실수부분과 허수부분을 각각 0으로 둔다.",
      why: "근의 뜻과 복소수가 서로 같을 조건을 함께 써서 두 식을 얻어야 한다.",
      concepts: [3, 4],
      pre: [EQUAL, MULTIPLY, SOLUTION],
      prompt: [
        `두 실수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$의 한 근이 $@$일 때, $ab$의 값을 구하시오.`,
        `두 실수 $a$, $b$에 대하여 이차방정식 $ax^2@x+b=0$의 한 근이 $@$일 때, $ab$의 값을 구하시오.`,
      ],
      args: [
        [0, 1, 2, -3, 1],
        [0, 1, -3, 1, 2],
        [1, 2, 1, 2, 1],
        [1, 3, -2, 1, 3],
        [0, 1, 1, -4, 1],
      ] as [form: number, a: number, p: number, k: number, m: number][],
      make(form: number, lead2: number, p: number, k: number, m: number) {
        const [u, t] = from(p, k, m);
        const [a, b] = form ? [lead2, lead2 * t] : [u, t];
        const z = point(p, k, m);
        const s = p * p - k * k * m;
        const mid = 2 * p * lead2;
        const A = P.v("a");
        const realPart = form
          ? A.times(s)
              .plus(P.v("b"))
              .plus(-mid * p)
          : A.times(p).plus(P.v("b")).plus(s);
        const inner = form ? A.times(2 * p).plus(-mid) : A.plus(2 * p);
        const head = surd([k, m]);
        const imagPart = head === "1" ? inner.tex : `${head}(${inner.tex})`;
        return {
          branch: form ? "이차항의 계수를 모름" : "일차항의 계수를 모름",
          form,
          slots: form ? [lead(-mid), z] : [z],
          answer: `$${a * b}$`,
          steps: [
            `$x=${z}$를 제곱하면 $x^2=${squared(p, k, m)}$이다.`,
            `이를 방정식에 대입하고 정리하면 실수부분은 $${realPart.tex}$, 허수부분은 $${imagPart}$이다.`,
            `$a$, $b$가 실수이고 전체가 $0$이므로 두 부분은 모두 $0$이다.`,
            `허수부분에서 $${inner.tex}=0$이므로 $a=${a}$이고, 이를 실수부분에 넣으면 $b=${b}$이다.`,
            `따라서 $ab=${a * b}$이다.`,
          ],
        };
      },
      check(slots, form) {
        const z = C(slots[form ? 1 : 0]);
        const zz = mul(z, z);
        const f = form
          ? total(times(E("a"), zz), times(E(slots[0]), z), E("b"))
          : total(zz, times(E("a"), z), E("b"));
        // 허수부분에는 근호가 있을 수 있어 z의 허수부분을 한 번 더 곱한다.
        const [a, b] = solve([re(f), times(im(f), im(z))], ["a", "b"]);
        return res(rat(a.mul(b)), eq("x^2", zz), [eq("a", a), eq("b", b)]);
      },
    }),
    spec({
      key: "chosen-root-shared-with-another",
      format: "단답형",
      difficulty: "응용",
      title: "고른 근이 다른 이차방정식의 근일 때",
      ability: "problem_solving",
      plan: "첫째 방정식을 풀어 조건에 맞는 근을 고르고 둘째 방정식에 대입한다.",
      why: "두 근의 크기를 견주어 알맞은 것을 고른 뒤 다른 방정식의 조건으로 옮겨야 한다.",
      concepts: [3, 4],
      pre: [FACTOR, SOLUTION, LINEAR],
      prompt: [
        `이차방정식 $@=0$의 두 근 가운데 작은 것이 이차방정식 $x^2+kx@=0$의 근일 때, 상수 $k$의 값을 구하시오.`,
        `이차방정식 $@=0$의 두 근 가운데 큰 것이 이차방정식 $x^2+kx@=0$의 근일 때, 상수 $k$의 값을 구하시오.`,
      ],
      args: [
        [0, 2, 5, -3],
        [1, -4, 3, 1],
        [1, -6, -2, 5],
        [0, -3, 4, -1],
        [0, -5, -1, 7],
      ] as [form: number, r: number, s: number, k: number][],
      make(form: number, r: number, s: number, k: number) {
        const v = form ? s : r;
        const c = -v * v - k * v;
        return {
          branch: form ? "큰 근을 대입" : "작은 근을 대입",
          form,
          slots: [tri(1, -r - s, r * s), sgn(c)],
          answer: `$${k}$`,
          steps: [
            `첫째 방정식의 좌변을 인수분해하면 $${factored(r, s)}=0$이므로 $x=${r}$ 또는 $x=${s}$이다.`,
            `두 근 가운데 ${form ? "큰" : "작은"} 것은 $${v}$이다.`,
            `$x=${v}$를 둘째 방정식에 대입하면 $${wrap(v)}^2+k\\times ${wrap(v)}${sgn(c)}=0$이다.`,
            `정리하면 $${lead(v).replace("+", "")}k=${-v * v - c}$이므로 $k=${k}$이다.`,
          ],
        };
      },
      check([f, c], form) {
        const two = roots(f);
        const [z, w] = two.map((r) => approx(r));
        need(!z[1] && z[0] > w[0]);
        const v = two[form ? 0 : 1];
        const [k] = solve([total(times(v, v), times(E("k"), v), E(c))], ["k"]);
        return res(rat(k), [eq("x", two[0]), eq("x", two[1])]);
      },
    }),
    spec({
      key: "reciprocal-sums-from-equation",
      format: "서술형",
      difficulty: "응용",
      title: "근을 직접 구하지 않고 얻는 역수의 식",
      ability: "problem_solving",
      plan: "근을 대입한 등식을 근으로 나누어 역수가 있는 식의 값을 먼저 구한다.",
      why: "근이 0이 아님을 확인하고 양변을 나눈 뒤 곱셈 공식을 변형하여 써야 한다.",
      concepts: [3],
      pre: ["h1-01-04-c3", "h1-01-04-c2", SOLUTION],
      prompt: [
        `이차방정식 $x^2@x+1=0$의 한 근을 $\\alpha$라 할 때, $\\alpha^2+\\dfrac{1}{\\alpha^2}$과 $\\alpha^3+\\dfrac{1}{\\alpha^3}$의 값을 각각 구하고, 그 과정을 서술하시오.`,
        `이차방정식 $x^2@x-1=0$의 한 근을 $\\alpha$라 할 때, $\\alpha^2+\\dfrac{1}{\\alpha^2}$과 $\\alpha^3-\\dfrac{1}{\\alpha^3}$의 값을 각각 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [0, 3],
        [1, 2],
        [0, 5],
        [1, -3],
        [0, -4],
      ] as [form: number, k: number][],
      make(form: number, k: number) {
        const o = form ? "-" : "+";
        const e = form ? -1 : 1;
        const two = k * k - 2 * e;
        const three = k ** 3 - 3 * e * k;
        const one = `\\alpha${o}\\dfrac{1}{\\alpha}`;
        const cube = `\\alpha^3${o}\\dfrac{1}{\\alpha^3}`;
        return {
          branch: form ? "상수항이 -1" : "상수항이 1",
          form,
          slots: [lead(-k)],
          answer: `$\\alpha^2+\\dfrac{1}{\\alpha^2}=${two}$, $${cube}=${three}$`,
          steps: [
            `$x=0$을 대입하면 좌변은 $${e}$이므로 $0$은 근이 아니다. 따라서 $\\alpha$는 $0$이 아니다.`,
            [
              `$${alpha(tri(1, -k, e))}=0$의 양변을 $\\alpha$로 나누어 정리하면 $${one}=${k}$이다.`,
              `근을 대입한 등식의 양변을 $\\alpha$로 나누었다.`,
              `근의 공식으로 $\\alpha$를 구한 뒤 역수를 유리화하여 더해도 된다.`,
              `상수항을 나눌 때 부호를 잘못 썼다.`,
            ],
            [
              `양변을 제곱하면 $\\left(${one}\\right)^2=\\alpha^2${form ? "-" : "+"}2+\\dfrac{1}{\\alpha^2}$이므로 $\\alpha^2+\\dfrac{1}{\\alpha^2}=${wrap(k)}^2${form ? "+" : "-"}2=${two}$이다.`,
              `제곱한 식에서 가운데 항을 바르게 처리했다.`,
              `$\\alpha^2=${tri(0, k, -e).replace(/x/g, "\\alpha")}$를 이용하여 차수를 낮추어도 된다.`,
              `제곱할 때 생기는 가운데 항 $2$를 빠뜨렸다.`,
            ],
            `또 $\\left(${one}\\right)^3=${cube}${form ? "-" : "+"}3\\left(${one}\\right)$이다.`,
            [
              `그러므로 $${cube}=${wrap(k)}^3${form ? "+" : "-"}3\\times ${wrap(k)}=${three}$이다.`,
              `세제곱한 식을 바르게 변형했다.`,
              `$\\alpha^2+\\dfrac{1}{\\alpha^2}$의 값에 $${one}$의 값을 곱하여 구해도 된다.`,
              `세제곱한 값에서 $3$배한 항을 처리하지 않았다.`,
            ],
          ],
        };
      },
      check([s], form) {
        const e = form ? -1 : 1;
        const o = form ? "-" : "+";
        const cube = `\\alpha^3${o}\\dfrac{1}{\\alpha^3}`;
        const values = numeric(1, int(s), e).map((z) => {
          const w = ndiv([1, 0], z);
          return [1, 2, 3].map((k) =>
            real(
              gadd(gpow(z, k), gmul([form && k !== 2 ? -1 : 1, 0], gpow(w, k))),
            ),
          );
        });
        need(values[0].every((v, i) => v === values[1][i]));
        const [a, b, c] = values[0];
        return res(
          `$\\alpha^2+\\dfrac{1}{\\alpha^2}=${b}$, $${cube}=${c}$`,
          eq(`\\alpha${o}\\dfrac{1}{\\alpha}`, a),
          eq("\\alpha^2+\\dfrac{1}{\\alpha^2}", b),
          eq(cube, c),
        );
      },
    }),
    spec({
      key: "parameter-keeping-equation-quadratic",
      format: "서술형",
      difficulty: "응용",
      title: "이차항의 계수가 0이 아니어야 하는 조건",
      ability: "reasoning",
      plan: "한 근을 대입하여 문자의 값을 구하고 이차방정식이 되지 않는 값을 뺀다.",
      why: "문자의 값이 둘 나오지만 하나는 이차항을 없애므로 조건을 다시 확인해야 한다.",
      concepts: [3, 4],
      pre: ["m3-03-01-c1", FACTOR, SOLUTION],
      prompt: `$x$에 대한 이차방정식 $(k@)x^2+(k^2@k)x@=0$의 한 근이 $1$일 때, 상수 $k$의 값과 다른 한 근을 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 2],
        [2, 3],
        [3, 1],
        [2, 1],
        [-1, 2],
      ] as [p: number, r: number][],
      make(p: number, r: number) {
        const m = p + r + 1;
        const c = p * (r + 1);
        const a = r - p;
        const b = r * r - m * r;
        const w = c / a;
        return {
          branch: a > 0 ? "이차항의 계수가 양수" : "이차항의 계수가 음수",
          slots: [sgn(-p), lead(-m), sgn(c)],
          answer: `$k=${r}$, 다른 한 근은 $${w}$`,
          steps: [
            `$x=1$을 대입하면 $(k${sgn(-p)})+(k^2${lead(-m)}k)${sgn(c)}=0$이다.`,
            [
              `이를 정리하면 $${tri(1, -p - r, p * r, "k")}=0$이고, 좌변을 인수분해하면 $${factored(p, r, "k")}=0$이므로 $k=${p}$ 또는 $k=${r}$이다.`,
              `한 근을 대입하여 $k$에 대한 이차방정식을 세웠다.`,
              `근의 공식으로 $k$의 값을 구해도 된다.`,
              `$x=1$을 대입할 때 일차항의 계수를 빠뜨렸다.`,
            ],
            `그런데 $k=${p}$이면 $x^2$의 계수가 $0$이 되어 이차방정식이 아니다. 따라서 $k=${r}$이다.`,
            `이 값을 넣으면 주어진 방정식은 $${tri(a, b, c)}=0$이다.`,
            [
              `좌변을 인수분해하면 $${a === 1 ? "" : a === -1 ? "-" : a}(x-1)${lin(w)}=0$이므로 다른 한 근은 $x=${w}$이다.`,
              `정한 $k$의 값을 넣어 이차방정식을 바르게 썼다.`,
              `좌변을 $x-1$로 나눈 몫에서 다른 한 근을 구해도 된다.`,
              `이차방정식이 되지 않는 $k$의 값을 넣어 근을 구했다.`,
            ],
          ],
        };
      },
      check([p, m, c]) {
        const f = total(
          times(E(`k${p}`), E("x^2")),
          times(E(`k^2${m}k`), X),
          E(c),
        );
        const both = bothRoots(put(f, "x", 1), "k");
        const k = only(both.filter((v) => !isNil(put(E(`k${p}`), "k", v))));
        const w = other(put(f, "k", k), n(1));
        return res(
          `$k=${k}$, 다른 한 근은 $${int(w)}$`,
          both.map((v) => eq("k", v)),
          eq("x", w),
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "judge-statements-on-roots",
      format: "객관식",
      difficulty: "심화하",
      title: "이차방정식의 근에 대한 명제의 참과 거짓",
      ability: "reasoning",
      plan: "완전제곱식으로 고치거나 근을 대입하여 판단하고 거짓인 것은 반례를 찾는다.",
      why: "계수와 근의 종류를 일반적으로 따지고 거짓인 명제에는 알맞은 반례를 들어야 한다.",
      concepts: [2, 3],
      pre: [COMPLETE, KINDS, CONJ],
      prompt: boxes.map(
        (keys) =>
          `두 실수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$이 있다. <보기>에서 옳은 것만을 있는 대로 고른 것은?\n\n<보기>\n${keys.map((k, i) => `${"ㄱㄴㄷ"[i]}. ${claims[k][0]}`).join("\n")}`,
      ),
      args: [[0], [1], [2], [3], [4]] as [form: number][],
      make(form: number) {
        const three = boxes[form].map((k) => claims[k]);
        const ok = three.map((c) => c[1]);
        const { answer, wrong } = boxed(
          ok,
          three.map((c) => c[3]) as [string, string, string],
        );
        return {
          branch: ok.every(Boolean)
            ? "식을 고쳐 모두 보임"
            : "반례로 거짓임을 보임",
          form,
          slots: [],
          answer,
          steps: [
            ...three.map(
              (c, i) =>
                `${"ㄱㄴㄷ"[i]}. ${c[2]} ${"ㄱㄴㄷ"[i]}은 ${c[1] ? "옳다" : "옳지 않다"}.`,
            ),
            `그러므로 옳은 것은 ${answer}이다.`,
          ],
          wrong,
        };
      },
      check(_, form) {
        const r = range(-6, 6);
        const ok = boxes[form].map((k) =>
          r.every((a) => r.every((b) => holds[k](a, b, ...numeric(1, a, b)))),
        );
        return res(["ㄱ", "ㄴ", "ㄷ"].filter((_, i) => ok[i]).join(", "));
      },
    }),
    spec({
      key: "product-of-expressions-at-both-roots",
      format: "객관식",
      difficulty: "심화하",
      title: "두 근을 각각 대입한 식의 곱",
      ability: "problem_solving",
      plan: "두 근이 만족하는 등식에서 공통인 이차식의 값을 구해 각 인수에 넣는다.",
      why: "근을 구하지 않고 각 인수에서 같은 식을 찾아내야 계산이 간단해진다.",
      concepts: [3],
      pre: [SOLUTION, COMMON],
      prompt: `이차방정식 $@=0$의 두 근을 $\\alpha$, $\\beta$라 할 때, $(@)(@)$의 값은?`,
      args: [
        [-3, 5, 1, 2, 1, 8, 3],
        [2, 7, 2, 9, 1, 3, 0],
        [-4, 6, 1, 1, 2, 15, 2],
        [5, -3, 1, 1, 2, -2, 1],
        [-1, 4, 3, 10, 1, -1, 4],
      ] as [
        b: number,
        c: number,
        s: number,
        e: number,
        t: number,
        w: number,
        less: number,
      ][],
      make(
        b: number,
        c: number,
        s: number,
        e: number,
        t: number,
        w: number,
        less: number,
      ) {
        const base = tri(1, b, 0);
        const [g, h] = [tri(s, s * b, e), tri(t, t * b, w)];
        const [A, B] = [e - s * c, w - t * c];
        const v = A * B;
        const step = (
          put: (x: string) => string,
          text: string,
          k: number,
          rest: number,
          r: number,
        ) =>
          `$${chain(put(text), `${k === 1 ? "" : k}(${put(base)})${sgn(rest)}`, `${k === 1 ? "" : `${k}\\times `}${k === 1 ? -c : wrap(-c)}${sgn(rest)}`, `${r}`)}$`;
        return {
          branch: s === 1 && t === 1 ? "식을 그대로 대입" : "식의 배수로 대입",
          slots: [tri(1, b, c), alpha(g), beta(h)],
          answer: `$${v}$`,
          steps: [
            `$\\alpha$, $\\beta$가 근이므로 $${alpha(base)}=${-c}$, $${beta(base)}=${-c}$이다.`,
            `앞의 인수는 ${step(alpha, g, s, e, A)}이다.`,
            `뒤의 인수는 ${step(beta, h, t, w, B)}이다.`,
            `따라서 구하는 값은 $${wrap(A)}\\times ${wrap(B)}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [(e + s * c) * (w + t * c), "상수항을 이항할 때 부호를 놓쳤다."],
              [-v, "두 인수의 부호를 잘못 곱했다."],
              [A + B, "두 인수의 값을 더했다."],
              [e * w, "근을 대입한 부분을 모두 0으로 보았다."],
            ],
            less,
          ),
        };
      },
      check([f, g, h]) {
        const two = quadRoots(E(f));
        const at = (text: string, letter: string, z: Sum) =>
          atRoot(E(text.replace(new RegExp(`\\\\${letter}`, "g"), "x")), z);
        const [A, B] = [at(g, "alpha", two[0]), at(h, "beta", two[1])];
        need(same(A, at(g, "alpha", two[1])) && same(B, at(h, "beta", two[0])));
        return res(mul(A, B), [eq(g, A), eq(h, B)]);
      },
    }),
    spec({
      key: "real-root-with-complex-coefficients",
      format: "단답형",
      difficulty: "심화하",
      title: "계수에 허수가 있는 이차방정식의 실근",
      ability: "reasoning",
      plan: "실근을 대입하여 실수부분과 허수부분으로 나누고 두 식을 함께 만족시킨다.",
      why: "허수부분에서 실근의 후보를 찾은 뒤 후보마다 문자의 값을 구해야 한다.",
      concepts: [3, 4],
      pre: [EQUAL, FACTOR, LINEAR],
      prompt: `$x$에 대한 이차방정식 $(1+i)x^2+(k@i)x+(@)=0$이 실근을 가질 때, 서로 다른 모든 실수 $k$의 값의 합을 구하시오.`,
      args: [
        [1, -2, 4],
        [1, 3, 6],
        [2, 3, 6],
        [2, -1, 2],
        [1, 2, 4],
      ] as [r: number, s: number, c: number][],
      make(r: number, s: number, c: number) {
        const k = (t: number) => -(t * t + c) / t;
        const ks = [...new Set([k(r), k(s)])];
        const sum = ks.reduce((a, b) => a + b, 0);
        const T = (a: number, b: number, d: number) => tri(a, b, d, "t");
        return {
          branch: ks.length > 1 ? "k의 값이 둘" : "k의 값이 하나",
          slots: [lead(-r - s), `${c}${lead(r * s)}i`],
          answer: `$${sum}$`,
          steps: [
            `실근을 $t$라 하고 대입하여 실수부분과 허수부분으로 나누면 $(t^2+kt+${c})+(${T(1, -r - s, r * s)})i=0$이다.`,
            `$t$, $k$가 실수이므로 두 부분은 모두 $0$이다.`,
            `허수부분에서 $${factored(r, s, "t")}=0$이므로 $t=${r}$ 또는 $t=${s}$이다.`,
            `이를 실수부분에 넣으면 $t=${r}$일 때 $k=${k(r)}$이고, $t=${s}$일 때 $k=${k(s)}$이다.`,
            ks.length > 1
              ? `따라서 구하는 합은 $${ks[0]}+${wrap(ks[1])}=${sum}$이다.`
              : `두 경우의 $k$의 값이 같으므로 구하는 합은 $${sum}$이다.`,
          ],
        };
      },
      check([u, v]) {
        const f = total(times(C("1+i"), E("x^2")), times(E(`k${u}i`), X), C(v));
        const ts = bothRoots(im(f));
        const ks = ts.map((t) => ints([put(re(f), "x", t)], ["k"])[0]);
        return res(
          [...new Set(ks)].reduce((a, b) => a + b, 0),
          [...ts.map((t) => eq("t", t)), ...ks.map((k) => eq("k", k))],
        );
      },
    }),
    spec({
      key: "count-constants-with-integer-parts",
      format: "단답형",
      difficulty: "심화하",
      title: "두 부분이 모두 정수인 근을 갖는 자연수의 개수",
      ability: "problem_solving",
      plan: "완전제곱식으로 고쳐 우변이 어떤 정수의 제곱이거나 그 반대인 수가 되는 경우를 센다.",
      why: "근이 정수 부분을 갖는 조건을 제곱인 수의 조건으로 바꾸고 범위 안에서 빠짐없이 세어야 한다.",
      concepts: [2, 4],
      pre: [COMPLETE, "m1-01-02-c7", PARTS],
      prompt: [
        `$@$ 이하의 자연수 $n$ 가운데 이차방정식 $@+n=0$이 허근을 갖고, 그 허근의 실수부분과 허수부분이 모두 정수가 되는 $n$의 개수를 구하시오.`,
        `$@$ 이하의 자연수 $n$ 가운데 이차방정식 $@+n=0$의 두 근의 실수부분과 허수부분이 모두 정수가 되는 $n$의 개수를 구하시오. (단, 실수의 허수부분은 $0$이다.)`,
      ],
      args: [
        [0, 50, 2],
        [0, 60, -3],
        [1, 40, 4],
        [1, 30, -3],
        [0, 100, 5],
      ] as [form: number, N: number, p: number][],
      make(form: number, N: number, p: number) {
        const w = p * p;
        const top = N - w;
        const far = Math.floor(Math.sqrt(top));
        const reals = range(0, Math.abs(p) - 1).map((j) => w - j * j);
        const v = far + (form ? reals.length : 0);
        const shape = `$${shifted(p)}=${w}-n$`;
        const complex = `허수부분이 정수이려면 자연수 $j$에 대하여 $${w}-n=-j^2$이어야 하므로 $n=${w}+j^2$이다. $n$은 $${N}$ 이하이므로 $j^2$은 $${top}$ 이하이고, $j$는 $1$부터 $${far}$까지 $${far}$개이다.`;
        return {
          branch: form ? "실근과 허근을 나누어 셈" : "허근인 경우만 셈",
          form,
          slots: [N, tri(1, -2 * p, 0)],
          answer: `$${v}$`,
          steps: [
            `주어진 방정식을 완전제곱식으로 고치면 ${shape}이다. ${
              form
                ? `우변이 $0$ 이상이면 두 근은 모두 실수이고, 우변이 음수이면 두 근은 실수부분이 $${p}$인 허수이다.`
                : `허근을 가지려면 우변이 음수이어야 하고, 이때 허근의 실수부분은 정수 $${p}$이다.`
            }`,
            ...(form
              ? [
                  `우변이 $0$ 이상일 때에는 $${w}-n$이 어떤 정수의 제곱이어야 한다. 이때 자연수 $n$은 ${list(reals)}로 $${reals.length}$개이다.`,
                  complex,
                  `두 경우의 $n$은 서로 다르므로 구하는 개수는 $${reals.length}+${far}=${v}$이다.`,
                ]
              : [complex, `따라서 구하는 개수는 $${v}$이다.`]),
          ],
        };
      },
      check([N, f], form) {
        const g = E(f);
        const { h } = square(g);
        const m = plus(X, rat(h));
        const p = int(rat(h));
        const good = range(1, int(N)).filter((c) => {
          const [z] = numeric(1, 2 * p, c);
          return (
            (form || z[1]) && z.every((v) => Math.abs(v - Math.round(v)) < 1e-9)
          );
        });
        return res(good.length, [times(m, m), int(N) - p * p]);
      },
    }),
    spec({
      key: "rectangle-with-perimeter-and-area",
      format: "서술형",
      difficulty: "심화하",
      title: "둘레의 길이와 넓이가 정해진 직사각형",
      ability: "problem_solving",
      plan: "한 변의 길이를 미지수로 두고 이차방정식을 세운 뒤 근이 실수인지 확인한다.",
      why: "방정식의 근이 허수이면 도형이 없다는 뜻으로 해석해야 한다.",
      concepts: [2, 4],
      pre: [AREA, COMPLETE, KINDS],
      prompt: `둘레의 길이가 $@$이고 넓이가 $@$인 직사각형이 있는지 알아보려고 한다. 있으면 이웃한 두 변의 길이를 구하고, 없으면 없다고 답하시오. 또 그 과정을 서술하시오.`,
      args: [
        [20, 24],
        [16, 20],
        [24, 32],
        [12, 11],
        [28, 45],
      ] as [L: number, S: number][],
      make(L: number, S: number) {
        const h = L / 4;
        const v = h * h - S;
        const r = formula(1, -2 * h, S);
        const ok = v > 0;
        const [lo, hi] = [rootText(r, -1), rootText(r)];
        return {
          branch: ok ? "실근이어서 있음" : "허근이어서 없음",
          slots: [L, S],
          answer: ok ? `$${lo}$, $${hi}$` : "없다",
          steps: [
            `한 변의 길이를 $x$라 하면 둘레의 길이가 $${L}$이므로 이웃한 변의 길이는 $${2 * h}-x$이다.`,
            [
              `넓이가 $${S}$이므로 $x(${2 * h}-x)=${S}$이고, 이를 정리하면 $${tri(1, -2 * h, S)}=0$이다.`,
              `이웃한 두 변의 길이를 한 문자로 나타냈다.`,
              `두 변의 길이를 두 문자로 두고 연립방정식을 세워도 된다.`,
              `둘레의 길이를 두 변의 길이의 합으로 보고 식을 세웠다.`,
            ],
            [
              `완전제곱식으로 고치면 $${shifted(h)}=${v}$이므로 ${orRoots(r)}이다.`,
              `이차방정식을 완전제곱식으로 바르게 고쳤다.`,
              `근의 공식으로 근을 구해도 된다.`,
              `완전제곱식으로 고칠 때 우변의 부호를 잘못 계산했다.`,
            ],
            ok
              ? `두 값은 모두 양수이고 합이 $${2 * h}$이므로 직사각형의 이웃한 두 변의 길이가 될 수 있다.`
              : `변의 길이는 양의 실수이어야 하는데 두 근이 모두 허수이므로 조건에 맞는 $x$의 값은 없다.`,
            ok
              ? `따라서 이러한 직사각형이 있고, 이웃한 두 변의 길이는 $${lo}$, $${hi}$이다.`
              : `따라서 이러한 직사각형은 없다.`,
          ],
        };
      },
      check([l, s]) {
        const h = rat(val(E(l)).div(q(2)));
        // 넓이에서 이웃한 두 변의 곱을 뺀 식
        const f = minus(E(s), times(X, minus(h, X)));
        const { h: g, v } = square(f);
        const m = plus(X, rat(g));
        const two = quadRoots(f);
        return res(isReal(two[0]) ? writeAll([two[1], two[0]]) : "없다", f, [
          times(m, m),
          rat(v),
          eq("x", two[0]),
          eq("x", two[1]),
        ]);
      },
    }),
    spec({
      key: "single-common-root",
      format: "서술형",
      difficulty: "심화하",
      title: "공통인 근이 하나뿐인 두 이차방정식",
      ability: "reasoning",
      plan: "공통인 근을 두 방정식에 대입하여 변끼리 빼고 두 식이 같아지는 경우를 뺀다.",
      why: "뺀 식을 인수분해하여 두 경우로 나누고 근이 하나라는 조건으로 한 경우를 버려야 한다.",
      concepts: [3, 4],
      pre: [ZERO, COMMON, SOLUTION],
      prompt: `두 이차방정식 $x^2@x@k=0$, $x^2+kx@=0$이 오직 하나의 공통인 근을 가질 때, 상수 $k$의 값과 그 공통인 근을 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [3, 1],
        [-5, 2],
        [4, -1],
        [-2, -3],
        [1, 2],
      ] as [p: number, m: number][],
      make(p: number, m: number) {
        const k = -m - p;
        const T = (text: string) => text.replace(/x/g, "t");
        const one = `x^2${lead(p)}x${lead(m)}k`;
        const two = `x^2+kx${sgn(m * p)}`;
        return {
          branch: m > 0 ? "공통인 근이 양수" : "공통인 근이 음수",
          slots: [lead(p), lead(m), sgn(m * p)],
          answer: `$k=${k}$, 공통인 근은 $${m}$`,
          steps: [
            `공통인 근을 $t$라 하면 $${T(one)}=0$, $${T(two)}=0$이다.`,
            [
              `앞의 식에서 뒤의 식을 변끼리 빼어 정리하면 $(${P.num(p).minus(P.v("k")).tex})(t${sgn(-m)})=0$이므로 $k=${p}$ 또는 $t=${m}$이다.`,
              `공통인 근을 두 방정식에 대입하여 이차항을 없앴다.`,
              `뒤의 식에서 $k$를 $t$로 나타내어 앞의 식에 대입해도 된다.`,
              `$k=${p}$인 경우를 살피지 않고 양변을 나누었다.`,
            ],
            `$k=${p}$이면 두 방정식은 모두 $${tri(1, p, m * p)}=0$으로 같다. 이 방정식은 서로 다른 두 근을 가지므로 공통인 근이 둘이 되어 조건에 맞지 않는다.`,
            [
              `따라서 $t=${m}$이고, 이를 뒤의 식에 대입하면 $${m * m}${lead(m)}k${sgn(m * p)}=0$이므로 $k=${k}$이다.`,
              `공통인 근의 값을 방정식에 대입했다.`,
              `앞의 식에 대입하여 $k$의 값을 구해도 된다.`,
              `공통인 근을 대입할 때 부호를 잘못 계산했다.`,
            ],
            `이때 두 방정식은 $${tri(1, p, m * k)}=0$, $${tri(1, k, m * p)}=0$이고, 공통인 근은 $${m}$ 하나뿐이다.`,
          ],
        };
      },
      check([p, m, c]) {
        const both = range(-40, 40).flatMap((k) => {
          const f = put(E(`x^2${p}x${m}k`), "k", k);
          const g = put(E(`x^2+kx${c}`), "k", k);
          const hit = quadRoots(f).filter((z) => isNil(atRoot(g, z)));
          return hit.length === 1 ? [[k, hit[0]] as const] : [];
        });
        const [k, z] = only(both);
        const t = int(z);
        return res(
          `$k=${k}$, 공통인 근은 $${t}$`,
          [eq("k", E(p)), eq("t", t)],
          eq("k", k),
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "difference-of-factored-roots",
      format: "객관식",
      difficulty: "심화중",
      title: "문자 계수 이차방정식의 두 근의 차",
      ability: "calculation",
      plan: "상수항을 문자에 대하여 인수분해하여 두 근을 구하고 차의 조건을 두 경우로 나눈다.",
      why: "문자가 있는 이차식을 두 번 인수분해하고 두 근의 크기를 모르는 상태에서 경우를 나누어야 한다.",
      concepts: [4],
      pre: ["m3-02-02-c9", FACTOR, "m1-02-02-c4"],
      prompt: `$x$에 대한 이차방정식 $@=0$의 두 근의 차가 $@$일 때, 모든 실수 $k$의 값의 곱은?`,
      args: [
        [0, 1, -2, 5, 1],
        [0, -2, 1, 4, 3],
        [1, 1, 4, 5, 2],
        [1, -3, 2, 1, 0],
        [0, 2, -1, 1, 4],
      ] as [form: number, p: number, r: number, d: number, less: number][],
      make(form: number, p: number, r: number, d: number, less: number) {
        const K = P.v("k");
        const [A, B] = [K.plus(p), K.times(form ? -1 : 2).plus(r)];
        const [S, T] = [A.plus(B), A.times(B)];
        const middle = S.deg("k") ? `-(${S.tex})x` : `${lead(-S.n)}x`;
        const last = T.tex.startsWith("-") ? T.tex : `+${T.tex}`;
        const D = form ? A.minus(B) : B.minus(A);
        const c = D.put("k", 0).n;
        const slope = form ? 2 : 1;
        const [k1, k2] = [(d - c) / slope, (-d - c) / slope];
        const v = k1 * k2;
        return {
          branch: form ? "두 근의 합이 일정함" : "두 근의 합에 k가 있음",
          slots: [`x^2${middle}${last}`, d],
          answer: `$${v}$`,
          steps: [
            `상수항을 $k$에 대하여 인수분해하면 $${T.tex}=(${A.tex})(${B.tex})$이다.`,
            `두 인수의 합이 $${S.tex}$이므로 주어진 방정식은 $(x-(${A.tex}))(x-(${B.tex}))=0$이고, 두 근은 $x=${A.tex}$, $x=${B.tex}$이다.`,
            `두 근의 차는 $${D.tex}$의 절댓값이므로 $${D.tex}=${d}$ 또는 $${D.tex}=${-d}$이다.`,
            `이를 풀면 $k=${k1}$ 또는 $k=${k2}$이므로 구하는 곱은 $${wrap(k1)}\\times ${wrap(k2)}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [k1 + k2, "두 값을 곱하지 않고 더했다."],
              [-v, "음수인 값의 부호를 놓쳤다."],
              [k1, "차가 양수인 경우 하나만 살폈다."],
              [k2, "차가 음수인 경우 하나만 살폈다."],
            ],
            less,
          ),
        };
      },
      check([f, d]) {
        const g = E(f);
        const ks = range(-40, 40).filter((k) => {
          const [z, w] = quadRoots(put(g, "k", k)).map(approx);
          return !z[1] && close([z[0] - w[0], 0], [int(d), 0]);
        });
        need(ks.length === 2);
        // 일차항을 없앤 식도 k에 대한 완전제곱식이므로 두 근을 k의 식으로 쓸 수 있다.
        const half = times(coef(g, "x", 1), n(-1, 2));
        const s = square(minus(times(half, half), coef(g, "x", 0)), "k");
        need(!rat(s.v).size);
        const side = times(rootOf(s.a), plus(E("k"), rat(s.h)));
        return res(ks[0] * ks[1], [
          ...ks.map((k) => eq("k", k)),
          eq("x", plus(half, side)),
          eq("x", minus(half, side)),
        ]);
      },
    }),
    spec({
      key: "powers-of-imaginary-root",
      format: "객관식",
      difficulty: "심화중",
      title: "허근의 거듭제곱이 실수가 되는 지수의 개수",
      ability: "reasoning",
      plan: "허근을 구해 제곱과 네제곱을 계산하고 지수를 4로 나눈 나머지로 경우를 나눈다.",
      why: "거듭제곱의 규칙을 찾고 부호까지 따져 알맞은 지수의 개수를 세어야 한다.",
      concepts: [1, 2],
      pre: [POWER, CYCLE, "m1-01-05-c4"],
      prompt: [
        `이차방정식 $@=0$의 한 허근을 $\\alpha$라 할 때, $\\alpha^n$이 양의 실수가 되는 $@$ 이하의 자연수 $n$의 개수는?`,
        `이차방정식 $@=0$의 한 허근을 $\\alpha$라 할 때, $\\alpha^n$이 음의 실수가 되는 $@$ 이하의 자연수 $n$의 개수는?`,
        `이차방정식 $@=0$의 한 허근을 $\\alpha$라 할 때, $\\alpha^n$이 실수가 되는 $@$ 이하의 자연수 $n$의 개수는?`,
      ],
      args: [
        [0, 1, 50, 2],
        [1, 2, 45, 3],
        [2, -1, 30, 1],
        [0, -2, 70, 4],
        [1, 1, 61, 0],
      ] as [form: number, p: number, N: number, less: number][],
      make(form: number, p: number, N: number, less: number) {
        const r = formula(1, -2 * p, 2 * p * p);
        const s = 2 * p * Math.abs(p);
        const four = -4 * p ** 4;
        const by = form === 2 ? 4 : 8;
        const v = form === 1 ? Math.floor((N + 4) / 8) : Math.floor(N / by);
        const rule = [
          `$\\alpha^n$이 양의 실수가 되려면 $\\alpha^4$을 짝수 번 곱해야 하므로 $n$은 $8$의 배수이다.`,
          `$\\alpha^n$이 음의 실수가 되려면 $\\alpha^4$을 홀수 번 곱해야 하므로 $n$은 $8$로 나눈 나머지가 $4$인 수이다.`,
          `$\\alpha^4$의 거듭제곱은 모두 실수이므로 $\\alpha^n$이 실수가 되는 $n$은 $4$의 배수이다.`,
        ][form];
        const rest = N % by;
        return {
          branch: ["양의 실수", "음의 실수", "실수"][form],
          form,
          slots: [tri(1, -2 * p, 2 * p * p), N],
          answer: `$${v}$`,
          steps: [
            `근의 공식에서 $${byFormula(1, -2 * p, 2 * p * p)}$이다. 두 허근은 서로 켤레이므로 거듭제곱이 실수인지와 그 부호는 어느 것을 골라도 같다.`,
            `$\\alpha=${rootText(r)}$로 두면 $\\alpha^2=${s}i$이고 $\\alpha^4=(${s}i)^2=${four}$이다.`,
            `$\\alpha$, $\\alpha^2$, $\\alpha^3$은 모두 실수가 아니고 $\\alpha^4$은 음의 실수이므로, $\\alpha^n$이 실수가 되는 것은 $n$이 $4$의 배수일 때뿐이다.`,
            rule,
            form === 1
              ? `이러한 수는 자연수 $j$에 대하여 $8j-4$이고 $${N}$ 이하인 것은 $j$가 $1$부터 $${v}$까지일 때이므로 구하는 개수는 $${v}$이다.`
              : `$${N}=${by}\\times ${v}${sgn(rest)}$이므로 구하는 개수는 $${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [Math.floor(N / 4), "부호를 따지지 않고 실수인 경우를 세었다."],
              [Math.floor(N / 2), "제곱이 이미 실수라고 보았다."],
              [v + 1, "범위의 끝에 있는 수를 잘못 세었다."],
            ],
            less,
          ),
        };
      },
      check([f, t], form) {
        const [z] = roots(f);
        const w = approx(z);
        need(!!w[1]);
        const N = int(t);
        const hit = range(1, N).filter((k) => {
          const v = gpow(w, k);
          const flat = Math.abs(v[1]) <= 1e-9 * Math.abs(v[0]);
          return flat && [v[0] > 0, v[0] < 0, true][form];
        });
        return res(hit.length, [
          eq("\\alpha", z),
          eq("\\alpha^4", real(gpow(w, 4))),
          ...(form === 1 ? [N] : [eq(`${N}`, N)]),
        ]);
      },
    }),
    spec({
      key: "roots-from-two-misread-equations",
      format: "단답형",
      difficulty: "심화중",
      title: "계수를 잘못 보고 푼 두 결과에서 찾는 올바른 근",
      ability: "problem_solving",
      plan: "잘못 본 방정식을 각각 근으로 만들어 바르게 본 계수만 모은다.",
      why: "두 결과에서 믿을 수 있는 계수를 구별하고 새 이차방정식을 세워 풀어야 한다.",
      concepts: [2, 4],
      pre: ["m2-03-04-c5", PAIR, FORMULA],
      prompt: `이차방정식 $x^2+ax+b=0$을 푸는데, 한 학생은 $a$를 잘못 보고 풀어 두 근 $@$, $@$를 얻었고, 다른 학생은 $b$를 잘못 보고 풀어 두 근 $@$, $@$를 얻었다. 이 이차방정식의 올바른 두 근을 구하시오. (단, $a$, $b$는 실수이다.)`,
      args: [
        [1, 2, 1, 5, -1, 0],
        [2, 3, 1, -5, -1, 0],
        [1, 3, 1, 3, 4, 0],
        [2, 1, 2, -4, -1, 0],
        [3, 1, 1, -1, 4, 1],
      ] as [
        p: number,
        k: number,
        m: number,
        r: number,
        s: number,
        imaginary: 0 | 1,
      ][],
      make(
        p: number,
        k: number,
        m: number,
        r: number,
        s: number,
        imaginary: 0 | 1,
      ) {
        const [u, b] = from(p, k, m);
        const [a, w] = imaginary ? from(r, s, 1) : [-r - s, r * s];
        const second = imaginary
          ? [point(r, s, 1), point(r, -s, 1)]
          : [`${r}`, `${s}`];
        const ans = formula(1, a, b);
        return {
          branch: ans.imaginary ? "올바른 근이 허수" : "올바른 근이 실수",
          slots: [point(p, k, m), point(p, -k, m), ...second],
          answer: pairText(ans),
          steps: [
            `$${point(p, k, m)}$, $${point(p, -k, m)}$를 두 근으로 갖고 $x^2$의 계수가 $1$인 이차방정식은 $${shifted(p)}=${-k * k * m}$, 곧 $${tri(1, u, b)}=0$이다.`,
            `첫째 학생은 $b$를 바르게 보았으므로 $b=${b}$이다.`,
            `$${second[0]}$, $${second[1]}$를 두 근으로 갖고 $x^2$의 계수가 $1$인 이차방정식은 $${imaginary ? shifted(r) + `=${-s * s}` : `${factored(r, s)}=0`}$, 곧 $${tri(1, a, w)}=0$이다.`,
            `둘째 학생은 $a$를 바르게 보았으므로 $a=${a}$이다.`,
            `따라서 원래 방정식은 $${tri(1, a, b)}=0$이고, ${
              ans.imaginary
                ? `근의 공식에서 $${byFormula(1, a, b)}$이다.`
                : `좌변을 인수분해하면 $${factored(Number(rootText(ans, -1)), Number(rootText(ans)))}=0$이므로 ${orRoots(ans)}이다.`
            }`,
          ],
        };
      },
      check(slots) {
        const [z, w, r, s] = slots.map(C);
        const b = val(put(through(z, w), "x", 0));
        const a = val(coef(through(r, s), "x", 1));
        // 두 결과가 저마다 실수 계수인 이차방정식의 두 근이어야 한다.
        need(isReal(plus(z, w)) && isReal(mul(r, s)));
        return res(
          writeAll(quadRoots(total(E("x^2"), times(rat(a), X), rat(b)))),
          [eq("a", a), eq("b", b)],
        );
      },
    }),
    spec({
      key: "roots-of-reversed-coefficients",
      format: "단답형",
      difficulty: "심화중",
      title: "계수의 차례를 바꾼 이차방정식의 두 근",
      ability: "reasoning",
      plan: "근을 대입한 등식을 근의 제곱으로 나누어 새 방정식의 근을 원래 근으로 나타낸다.",
      why: "계수를 모르는 상태에서 두 방정식의 구조를 견주어 근 사이의 관계를 찾아야 한다.",
      concepts: [3, 4],
      pre: [CONJ, DIVIDE, SOLUTION],
      prompt: [
        `세 실수 $a$, $b$, $c$에 대하여 이차방정식 $ax^2+bx+c=0$의 한 근이 $@$일 때, 이차방정식 $cx^2+bx+a=0$의 두 근을 구하시오.`,
        `세 실수 $a$, $b$, $c$에 대하여 이차방정식 $ax^2+bx+c=0$의 한 근이 $@$일 때, 이차방정식 $cx^2-bx+a=0$의 두 근을 구하시오.`,
      ],
      args: [
        [0, 1, 2, 1],
        [1, 2, 1, 1],
        [0, 1, -1, 1],
        [0, 3, 1, 1],
        [1, 1, 1, 2],
      ] as [form: number, p: number, k: number, m: number][],
      make(form: number, p: number, k: number, m: number) {
        const e = form ? -1 : 1;
        const size = p * p + k * k * m;
        const root: Root = {
          p: e * p,
          k: Math.abs(k),
          m,
          d: size,
          imaginary: true,
        };
        const g = [p, k, size].reduce(function gcd(
          x: number,
          y: number,
        ): number {
          return y ? gcd(y, x % y) : Math.abs(x);
        });
        const r = { ...root, p: root.p / g, k: root.k / g, d: size / g };
        const inv = (side: number) =>
          rootText(
            { p: p / g, k: Math.abs(k) / g, m, d: size / g, imaginary: true },
            side * k > 0 ? 1 : -1,
          );
        const [z, w] = [point(p, k, m), point(p, -k, m)];
        return {
          branch: form ? "역수의 부호가 바뀐 근" : "역수인 근",
          form,
          slots: [z],
          answer: pairText(r),
          steps: [
            `$\\alpha=${z}$라 하면 계수가 모두 실수이므로 그 켤레복소수 $\\overline{\\alpha}=${w}$도 $ax^2+bx+c=0$의 근이다.`,
            `$\\alpha$는 허수이므로 $0$이 아니다. $a\\alpha^2+b\\alpha+c=0$의 양변을 $\\alpha^2$으로 나누면 $c\\left(\\dfrac{1}{\\alpha}\\right)^2+b\\times \\dfrac{1}{\\alpha}+a=0$이다.`,
            form
              ? `이 등식은 $cx^2-bx+a=0$에 $x=-\\dfrac{1}{\\alpha}$을 대입한 것과 같다. $\\overline{\\alpha}$에 대해서도 마찬가지이므로 새 방정식의 두 근은 $-\\dfrac{1}{\\alpha}$, $-\\dfrac{1}{\\overline{\\alpha}}$이다.`
              : `이 등식은 $cx^2+bx+a=0$에 $x=\\dfrac{1}{\\alpha}$을 대입한 것과 같다. $\\overline{\\alpha}$에 대해서도 마찬가지이므로 새 방정식의 두 근은 $\\dfrac{1}{\\alpha}$, $\\dfrac{1}{\\overline{\\alpha}}$이다.`,
            `분모를 실수로 고치면 $\\dfrac{1}{${z}}=${inv(-1)}$, $\\dfrac{1}{${w}}=${inv(1)}$이다.`,
            form
              ? `부호를 바꾸면 구하는 두 근은 ${pairText(r)}이다.`
              : `따라서 구하는 두 근은 ${pairText(r)}이다.`,
          ],
        };
      },
      check([t], form) {
        const z = C(t);
        need(!isReal(z));
        const f = through(z, conj(z));
        const [c, b] = [0, 1].map((e) => coef(f, "x", e));
        const g = total(
          times(c, E("x^2")),
          times(form ? minus(n(0), b) : b, X),
          n(1),
        );
        return res(writeAll(quadRoots(g)), [
          eq("\\alpha", z),
          eq(`\\dfrac{1}{${t}}`, div(n(1), z)),
        ]);
      },
    }),
    spec({
      key: "prove-conjugate-is-root",
      format: "서술형",
      difficulty: "심화중",
      title: "실수 계수 이차방정식에서 켤레복소수도 근인 까닭",
      ability: "reasoning",
      plan: "근을 대입한 등식의 켤레복소수를 구해 증명하고 두 근으로 식을 만든다.",
      why: "켤레복소수의 성질로 일반적인 증명을 쓰고 그 결과를 구체적인 계수를 구하는 데 이어야 한다.",
      concepts: [2, 3],
      pre: [CONJ, PAIR, FACTOR],
      prompt: `세 실수 $a$, $b$, $c$에 대하여 복소수 $z$가 이차방정식 $ax^2+bx+c=0$의 근이면 $\\overline{z}$도 이 방정식의 근임을 증명하시오. 또 이를 이용하여 이차방정식 $x^2+mx+n=0$의 한 근이 $@$일 때, 두 실수 $m$, $n$의 값을 구하시오.`,
      args: [
        [2, 1, 3],
        [-1, 2, 1],
        [3, -1, 2],
        [-2, -3, 1],
        [1, 1, 5],
      ] as [p: number, k: number, m: number][],
      make(p: number, k: number, m: number) {
        const [b, c] = from(p, k, m);
        const [z, w] = [point(p, k, m), point(p, -k, m)];
        return {
          branch: m === 1 ? "허수부분이 정수" : "허수부분이 무리수",
          slots: [z],
          answer: `$m=${b}$, $n=${c}$`,
          steps: [
            `$z$가 근이므로 $az^2+bz+c=0$이다. 양변의 켤레복소수를 구하면 $\\overline{az^2+bz+c}=0$이다.`,
            `$a$, $b$, $c$는 실수이므로 켤레복소수의 성질에서 $\\overline{az^2+bz+c}=a(\\overline{z})^2+b\\overline{z}+c$이다.`,
            `따라서 $a(\\overline{z})^2+b\\overline{z}+c=0$이고, 이것은 $\\overline{z}$가 이차방정식 $ax^2+bx+c=0$의 근임을 뜻한다.`,
            [
              `이제 $z=${z}$라 하면 $m$, $n$이 실수이므로 증명한 사실에서 $\\overline{z}=${w}$도 $x^2+mx+n=0$의 근이다.`,
              `켤레복소수가 근이 되는 까닭에 실수 계수라는 조건을 썼다.`,
              `한 근만 대입하여 실수부분과 허수부분을 각각 $0$으로 두어도 된다.`,
              `계수가 실수라는 조건을 쓰지 않고 결과만 적었다.`,
            ],
            `$x^2$의 계수가 $1$이므로 $x^2+mx+n=(x-(${z}))(x-(${w}))$이다.`,
            [
              `우변을 정리하면 $${shifted(p)}+${k * k * m}=${tri(1, b, c)}$이므로 $m=${b}$, $n=${c}$이다.`,
              `두 근으로 이차식을 바르게 만들었다.`,
              `두 근을 각각 대입한 두 식을 연립하여 풀어도 된다.`,
              `일차항의 계수의 부호를 반대로 썼다.`,
            ],
          ],
        };
      },
      check([t]) {
        const z = C(t);
        need(!isReal(z));
        const f = total(mul(z, z), times(E("m"), z), E("n"));
        const [a, b] = ints([re(f), times(im(f), im(z))], ["m", "n"]);
        return res(`$m=${a}$, $n=${b}$`, eq("\\overline{z}", conj(z)), [
          eq("m", a),
          eq("n", b),
        ]);
      },
    }),
    spec({
      key: "root-independent-of-parameter",
      format: "서술형",
      difficulty: "심화중",
      title: "문자의 값에 관계없이 항상 같은 근을 갖는 이차방정식",
      ability: "problem_solving",
      plan: "근을 대입한 등식을 문자에 대한 항등식으로 보고 상수를 정한 뒤 인수분해한다.",
      why: "항등식의 조건으로 두 상수를 구하고 두 근이 같아지는 조건까지 이어서 풀어야 한다.",
      concepts: [3, 4],
      pre: [IDENTITY, FACTOR, "m3-03-01-c6"],
      prompt: `$x$에 대한 이차방정식 $x^2+(@k@)x+mk+n=0$이 실수 $k$의 값에 관계없이 항상 $@$를 근으로 가질 때, 두 상수 $m$, $n$의 값과 이 방정식이 중근을 갖는 $k$의 값을 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [2, 2, 1],
        [1, -3, 2],
        [-1, 4, -3],
        [3, -2, -2],
        [-2, 2, 3],
      ] as [t: number, a: number, r: number][],
      make(t: number, a: number, r: number) {
        const [m, c] = [-t * r, -r * r - a * r];
        const k = (-a - 2 * r) / t;
        const K = P.v("k");
        const last = K.times(t).plus(a + r);
        const group = P.v("m").plus(t * r);
        const rest = P.v("n").plus(r * r + a * r);
        return {
          branch: t > 0 ? "k의 계수가 양수" : "k의 계수가 음수",
          slots: [t === 1 ? "" : t === -1 ? "-" : t, sgn(a), r],
          answer: `$m=${m}$, $n=${c}$, $k=${k}$`,
          steps: [
            `$x=${r}$를 대입하면 $${r * r}${r === 1 ? "+" : sgn(r)}(${K.times(t).plus(a).tex})+mk+n=0$이다.`,
            [
              `$k$에 대하여 정리하면 $(${group.tex})k+(${rest.tex})=0$이다. 이 등식이 $k$에 대한 항등식이므로 $m=${m}$, $n=${c}$이다.`,
              `근을 대입한 등식을 $k$에 대하여 정리했다.`,
              `$k$에 서로 다른 두 수를 넣어 얻은 두 식을 연립해도 된다.`,
              `$k$의 계수와 상수항을 각각 $0$으로 두지 않고 하나의 $k$의 값만 구했다.`,
            ],
            `이 값을 넣으면 $x=${r}$가 항상 근이므로 좌변은 $${lin(r)}(x+(${last.tex}))$로 인수분해된다.`,
            `따라서 다른 한 근은 $x=${last.times(-1).tex}$이다.`,
            [
              `중근을 가지려면 두 근이 같아야 하므로 $${last.times(-1).tex}=${r}$에서 $k=${k}$이다.`,
              `다른 한 근을 $k$의 식으로 바르게 나타냈다.`,
              `좌변이 완전제곱식이 될 조건에서 $k$의 값을 구해도 된다.`,
              `다른 한 근의 부호를 반대로 썼다.`,
            ],
          ],
        };
      },
      check([t, a, r]) {
        const f = total(E("x^2"), times(E(`${t}k${a}`), X), E("mk"), E("n"));
        const g = put(f, "x", E(r));
        const [m, c] = ints(cells(g, ["k"]), ["m", "n"]);
        const h = put(put(f, "m", m), "n", c);
        const k = only(
          range(-60, 60).filter((v) => {
            const [z, w] = quadRoots(put(h, "k", v));
            return same(z, w);
          }),
        );
        return res(
          `$m=${m}$, $n=${c}$, $k=${k}$`,
          [eq("m", m), eq("n", c)],
          eq("k", k),
        );
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "real-cube-of-imaginary-root",
      format: "객관식",
      difficulty: "심화상",
      title: "세제곱이 실수인 허근을 갖는 이차방정식",
      ability: "reasoning",
      plan: "허근을 두 실수로 나타내어 세제곱의 허수부분을 0으로 두고 계수 사이의 관계를 얻는다.",
      why: "허근의 조건을 계수의 관계로 옮기고 허근이 되지 않는 값을 가려내야 한다.",
      concepts: [2, 4],
      pre: ["h1-01-03-c2", EQUAL, FACTOR],
      prompt: `두 실수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$이 허근 $z$를 갖고, $z^3$은 실수이다. $b@a=@$일 때, 가능한 모든 $a$의 값의 합은?`,
      args: [
        [3, -5, 1],
        [4, -1, 3],
        [-6, 2, 2],
        [5, 0, 0],
        [-4, 0, 4],
      ] as [u: number, v: number, less: number][],
      make(u: number, v: number, less: number) {
        const [m, c] = [-u - v, -u * v];
        const as = [u, v].filter((x) => x);
        const sum = as.reduce((x, y) => x + y, 0);
        const form = tri(1, m, -c, "a");
        return {
          branch: as.length > 1 ? "가능한 값이 둘" : "허근이 아닌 값을 제외함",
          slots: [lead(m), c],
          answer: `$${sum}$`,
          steps: [
            `두 실수 $p$, $q$에 대하여 $z=p+qi$라 하면 $z$가 허수이므로 $q$는 $0$이 아니다.`,
            `$z^3=(p^3-3pq^2)+(3p^2q-q^3)i$가 실수이므로 $q(3p^2-q^2)=0$이고, $q$는 $0$이 아니므로 $q^2=3p^2$이다.`,
            `$x=p+qi$에서 $(x-p)^2=-q^2$이므로 $z$를 근으로 갖고 계수가 모두 실수이며 $x^2$의 계수가 $1$인 이차방정식은 $x^2-2px+p^2+q^2=0$이다. 따라서 $a=-2p$이고 $b=p^2+q^2=4p^2=a^2$이다.`,
            `이를 주어진 조건에 넣으면 $${form}=0$이고, 좌변을 인수분해하면 $${factored(u, v, "a")}=0$이므로 $a=${u}$ 또는 $a=${v}$이다.`,
            as.length > 1
              ? `두 값 모두 $a$가 $0$이 아니므로 $q$도 $0$이 아니어서 허근을 갖는다. 그러므로 구하는 합은 $${u}+${wrap(v)}=${sum}$이다.`
              : `$a=0$이면 $p=0$이고 $q=0$이 되어 $z$가 허수라는 조건에 맞지 않는다. 그러므로 가능한 값은 $${sum}$뿐이고 구하는 합도 $${sum}$이다.`,
          ],
          wrong: split(
            sum,
            [
              [-sum, "인수분해한 뒤 근의 부호를 바꾸지 않았다."],
              [Math.abs(u) + Math.abs(v), "두 값의 절댓값을 더했다."],
              [Math.max(u, v), "양수인 값만 답으로 보았다."],
              [Math.min(u, v), "음수인 값만 답으로 보았다."],
            ],
            less,
          ),
        };
      },
      check([m, t]) {
        const c = int(t);
        const hit = range(-60, 60).filter((a) => {
          const [z] = numeric(1, a, c - int(m) * a);
          return !!z[1] && Math.abs(gpow(z, 3)[1]) < 1e-6;
        });
        need(hit.length > 0);
        return res(
          hit.reduce((a, b) => a + b, 0),
          hit.map((a) => eq("a", a)),
        );
      },
    }),
    spec({
      key: "count-natural-coefficient-pairs",
      format: "객관식",
      difficulty: "심화상",
      title: "두 부분이 모두 정수인 허근을 갖는 순서쌍의 개수",
      ability: "problem_solving",
      plan: "두 부분을 정수로 두어 상수항을 제곱의 합으로 나타내고 범위 안의 경우를 나누어 센다.",
      why: "허근의 조건을 제곱의 합으로 바꾸고 실수부분의 값마다 빠짐없이 세어야 한다.",
      concepts: [2, 4],
      pre: [COMPLETE, "m1-01-02-c7", PARTS],
      prompt: [
        `$@$ 이하인 두 자연수 $a$, $b$에 대하여 이차방정식 $x^2-2ax+b=0$이 허근을 갖고, 그 허근의 실수부분과 허수부분이 모두 정수이다. 순서쌍 $(a, b)$의 개수는?`,
        `$@$ 이하인 두 자연수 $a$, $b$에 대하여 이차방정식 $x^2+ax+b=0$이 허근을 갖고, 그 허근의 실수부분과 허수부분이 모두 정수이다. 순서쌍 $(a, b)$의 개수는?`,
      ],
      args: [
        [0, 20, 1],
        [1, 10, 3],
        [0, 30, 2],
        [1, 25, 0],
        [0, 15, 4],
      ] as [form: number, N: number, less: number][],
      make(form: number, N: number, less: number) {
        const rows = range(1, N)
          .filter((s) => N - s * s >= 1)
          .map((s) => ({
            s,
            top: N - s * s,
            count: Math.floor(Math.sqrt(N - s * s)),
          }));
        const v = rows.reduce((t, w) => t + w.count, 0);
        const S = form ? "s" : "a";
        return {
          branch: form ? "a가 짝수임을 밝혀 셈" : "a의 값마다 셈",
          form,
          slots: [N],
          answer: `$${v}$`,
          steps: [
            form
              ? `근의 공식에서 허근의 실수부분은 $-\\dfrac{a}{2}$이고 이 값이 정수이므로 $a$는 짝수이다. 자연수 $s$에 대하여 $a=2s$라 하면 주어진 방정식은 $(x+s)^2=s^2-b$이다.`
              : `주어진 방정식을 완전제곱식으로 고치면 $(x-a)^2=a^2-b$이다. 허근의 실수부분은 $a$이므로 항상 정수이다.`,
            `허근을 갖고 허수부분이 정수이려면 자연수 $j$에 대하여 $${S}^2-b=-j^2$, 곧 $b=${S}^2+j^2$이어야 한다.`,
            `$b$는 $${N}$ 이하이므로 $${S}$의 값에 따라 $j^2$의 범위를 정한다. ${rows
              .map(
                (w) =>
                  `$${S}=${w.s}$이면 $j^2$은 $${w.top}$ 이하이므로 $j$는 $${w.count}$개`,
              )
              .join(", ")}이다.`,
            `${form ? "이때 $a=2s$도 모두 범위 안에 있다. " : ""}$${S}$가 $${rows.length + 1}$ 이상이면 $b$가 $${N}$보다 크므로 알맞은 $j$가 없다.`,
            `따라서 구하는 개수는 $${rows.map((w) => w.count).join("+")}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [v + rows.length, "허수부분이 0인 경우까지 세었다."],
              [v - rows[rows.length - 1].count, "마지막 경우를 빠뜨렸다."],
              [2 * v, "켤레인 두 허근을 따로 세었다."],
              [v + 1, "범위의 끝에서 한 경우를 더 세었다."],
            ],
            less,
          ),
        };
      },
      check([t], form) {
        const N = int(t);
        need(N > 0);
        const near = (v: number) => Math.abs(v - Math.round(v)) < 1e-9;
        const pairs = range(1, N).flatMap((a) =>
          range(1, N).filter((b) => {
            const [z] = numeric(1, form ? a : -2 * a, b);
            return !!z[1] && z.every(near);
          }),
        );
        return res(pairs.length, [N, N - 1, N - 4]);
      },
    }),
    spec({
      key: "telescoping-over-equations",
      format: "단답형",
      difficulty: "심화상",
      title: "자연수마다 정해지는 이차방정식의 두 근의 곱",
      ability: "problem_solving",
      plan: "두 근을 구해 곱을 자연수의 식으로 나타내고 분수를 두 분수의 차로 나눈다.",
      why: "문자가 있는 근을 구하고 곱의 역수가 이웃한 항끼리 지워지도록 변형해야 한다.",
      concepts: [1, 4],
      pre: [COMPLETE, PAIR, "m3-02-01-c5"],
      prompt: [
        `자연수 $n$에 대하여 이차방정식 $x^2-2nx+n^2+n=0$의 두 근을 $\\alpha_n$, $\\beta_n$이라 할 때, $\\dfrac{1}{\\alpha_1\\beta_1}+\\dfrac{1}{\\alpha_2\\beta_2}+\\cdots+\\dfrac{1}{\\alpha_{@}\\beta_{@}}$의 값을 구하시오.`,
        `자연수 $n$에 대하여 이차방정식 $x^2-4nx+4n^2-1=0$의 두 근을 $\\alpha_n$, $\\beta_n$이라 할 때, $\\dfrac{1}{\\alpha_1\\beta_1}+\\dfrac{1}{\\alpha_2\\beta_2}+\\cdots+\\dfrac{1}{\\alpha_{@}\\beta_{@}}$의 값을 구하시오.`,
      ],
      args: [
        [0, 9],
        [1, 10],
        [0, 19],
        [1, 7],
        [0, 24],
      ] as [form: number, N: number][],
      make(form: number, N: number) {
        const [lo, hi] = form ? [2 * N - 1, 2 * N + 1] : [N, N + 1];
        const v = ratio(N, form ? 2 * N + 1 : N + 1);
        const last = `$\\alpha_{${N}}\\beta_{${N}}=${lo}\\times ${hi}=${lo * hi}$`;
        return {
          branch: form ? "두 근이 실수" : "두 근이 허수",
          form,
          slots: [N, N],
          answer: `$${v}$`,
          steps: form
            ? [
                `주어진 방정식을 완전제곱식으로 고치면 $(x-2n)^2=1$이므로 두 근은 $2n+1$, $2n-1$이다.`,
                `두 근의 곱은 $\\alpha_n\\beta_n=(2n-1)(2n+1)$이고, 마지막 항에서는 ${last}이다.`,
                `두 분수의 차를 통분하면 $\\dfrac{1}{2n-1}-\\dfrac{1}{2n+1}=\\dfrac{2}{(2n-1)(2n+1)}$이므로 각 항은 $\\dfrac{1}{2}\\left(\\dfrac{1}{2n-1}-\\dfrac{1}{2n+1}\\right)$이다.`,
                `$n$에 $1$부터 $${N}$까지 차례로 넣어 더하면 이웃한 항이 서로 지워지고 처음과 마지막 분수만 남는다.`,
                `따라서 구하는 값은 $\\dfrac{1}{2}\\left(1-\\dfrac{1}{${hi}}\\right)=${v}$이다.`,
              ]
            : [
                `주어진 방정식을 완전제곱식으로 고치면 $(x-n)^2=-n$이므로 두 근은 $n+\\sqrt{n}i$, $n-\\sqrt{n}i$이다.`,
                `두 근의 곱은 $\\alpha_n\\beta_n=n^2+n=n(n+1)$이고, 마지막 항에서는 ${last}이다.`,
                `두 분수의 차를 통분하면 $\\dfrac{1}{n}-\\dfrac{1}{n+1}=\\dfrac{1}{n(n+1)}$이므로 각 항은 $\\dfrac{1}{n}-\\dfrac{1}{n+1}$이다.`,
                `$n$에 $1$부터 $${N}$까지 차례로 넣어 더하면 이웃한 항이 서로 지워지고 처음과 마지막 분수만 남는다.`,
                `따라서 구하는 값은 $1-\\dfrac{1}{${hi}}=${v}$이다.`,
              ],
        };
      },
      check([s, t], form) {
        alike(s, t);
        const N = int(s);
        const products = range(1, N).map((k) => {
          const [z, w] = quadRoots(
            form ? poly2(-4 * k, 4 * k * k - 1) : poly2(-2 * k, k * k + k),
          );
          return val(mul(z, w));
        });
        return res(
          rat(products.reduce((a, v) => a.add(q(1).div(v)), q(0))),
          eq(`\\alpha_{${s}}\\beta_{${s}}`, products[N - 1]),
        );
      },
    }),
    spec({
      key: "common-imaginary-root",
      format: "단답형",
      difficulty: "심화상",
      title: "공통인 허근을 갖는 두 이차방정식",
      ability: "reasoning",
      plan: "두 식에서 이차항을 없앤 일차식이 허수에서 0이 되려면 계수가 모두 0이어야 함을 쓴다.",
      why: "실수 계수 일차방정식은 허근을 가질 수 없다는 관찰로 두 식을 얻고 허근인지 다시 확인해야 한다.",
      concepts: [2, 3, 4],
      pre: [EQUAL, ADDING, COMPLETE],
      prompt: `두 실수 $a$, $b$에 대하여 두 이차방정식 $x^2+ax+b=0$, $@=0$이 공통인 허근을 가질 때, $a$, $b$의 값을 각각 구하시오.`,
      args: [
        [2, -2, 5],
        [3, 1, 2],
        [-3, 2, 4],
        [2, -3, 4],
        [-2, 1, 3],
      ] as [m: number, a: number, b: number][],
      make(m: number, a: number, b: number) {
        const [u, v] = [m * a - b, m * b - a];
        const [A, B] = [P.v("a"), P.v("b")];
        const one = B.plus(u);
        const two = A.plus(v);
        const linear = (f: P) => (f.tex.startsWith("-") ? f.tex : `+${f.tex}`);
        const text = `${m}x^2+(${one.tex})x${linear(two)}`;
        const [f, g] = [one.minus(A.times(m)), two.minus(B.times(m))];
        const w = a * a - 4 * b;
        if (w >= 0) throw Error("허근이 아닙니다.");
        return {
          branch: m > 0 ? "이차항의 계수가 양수" : "이차항의 계수가 음수",
          slots: [text],
          answer: `$a=${a}$, $b=${b}$`,
          steps: [
            `공통인 허근을 $z$라 하고 두 방정식에 대입한다. 둘째 식에서 첫째 식에 $${m}$를 곱한 식을 변끼리 빼면 $(${f.tex})z+(${g.tex})=0$이다.`,
            `$a$, $b$가 실수이므로 $z$의 계수가 $0$이 아니면 $z$는 실수가 된다. $z$는 허수이므로 $z$의 계수는 $0$이고 상수항도 $0$이다.`,
            `따라서 $${f.tex}=0$, $${g.tex}=0$이고, 앞의 식에서 얻은 $b=${A.times(m).plus(-u).tex}$를 뒤의 식에 대입하여 풀면 $a=${a}$, $b=${b}$이다.`,
            `이때 첫째 방정식은 $${tri(1, a, b)}=0$이고, 둘째 방정식은 이 식의 양변에 $${m}$를 곱한 것과 같다.`,
            `근의 공식의 근호 안의 수는 $${wrap(a)}^2-4\\times 1\\times ${b}=${w}$로 음수이므로 두 방정식은 실제로 공통인 허근을 갖는다.`,
          ],
        };
      },
      check([t]) {
        const f = E(t);
        const m = coef(f, "x", 2);
        const [a, b] = solve(
          [
            minus(coef(f, "x", 1), times(m, E("a"))),
            minus(coef(f, "x", 0), times(m, E("b"))),
          ],
          ["a", "b"],
        );
        const [z] = quadRoots(total(E("x^2"), times(rat(a), X), rat(b)));
        need(!isReal(z));
        need(isNil(atRoot(put(put(f, "a", rat(a)), "b", rat(b)), z)));
        return res(`$a=${int(rat(a))}$, $b=${int(rat(b))}$`, [
          eq("a", a),
          eq("b", b),
        ]);
      },
    }),
    spec({
      key: "always-imaginary-with-least-part",
      format: "서술형",
      difficulty: "심화상",
      title: "항상 허근을 갖는 이차방정식과 허수부분의 최소",
      ability: "reasoning",
      plan: "완전제곱식으로 고친 우변이 항상 음수임을 보이고 그 절댓값이 최소인 때를 찾는다.",
      why: "문자가 있는 식을 두 번 완전제곱식으로 고쳐 모든 값에 대한 증명과 최솟값을 함께 다루어야 한다.",
      concepts: [2, 4],
      pre: [COMPLETE, LEAST, NEGATIVE],
      prompt: `$x$에 대한 이차방정식 $@=0$이 실수 $k$의 값에 관계없이 항상 허근을 가짐을 보이시오. 또 그 허근의 허수부분의 제곱이 최소가 되는 $k$의 값과 그때의 두 근을 구하고, 그 과정을 서술하시오.`,
      args: [
        [0, 1, 2, 5],
        [1, 1, 1, 4],
        [0, 2, -1, 3],
        [0, 1, -3, 2],
        [-2, 1, 1, 1],
      ] as [e: number, w: number, s: number, t: number][],
      make(e: number, w: number, s: number, t: number) {
        const K = P.v("k");
        const half = K.plus(e);
        const D = K.minus(s).pow(2).times(w).plus(t);
        const last = half.pow(2).plus(D).tex;
        const move = e ? `x-(${half.tex})` : "x-k";
        const least = `${w === 1 ? "" : w}(k${sgn(-s)})^2+${t}`;
        const r = formula(1, -2 * (s + e), (s + e) ** 2 + t);
        return {
          branch: e ? "일차항의 계수가 k의 일차식" : "일차항의 계수가 k의 배수",
          slots: [`x^2-2${e ? `(${half.tex})` : "k"}x+${last}`],
          answer: `$k=${s}$, ${pairText(r)}`,
          steps: [
            [
              `$x$에 대하여 완전제곱식으로 고치면 $(${move})^2=-(${D.tex})$이다.`,
              `$x$에 대한 완전제곱식을 바르게 만들었다.`,
              `근의 공식에 넣어 근호 안의 식을 정리해도 된다.`,
              `우변으로 옮긴 식의 부호를 바꾸지 않았다.`,
            ],
            [
              `우변의 괄호 안을 다시 완전제곱식으로 고치면 $${D.tex}=${least}$이다.`,
              `$k$에 대한 이차식을 완전제곱식으로 고쳤다.`,
              `$k$에 대한 이차함수의 그래프가 $k$축보다 위에 있음을 보여도 된다.`,
              `몇 가지 $k$의 값만 넣어 보고 항상 성립한다고 했다.`,
            ],
            `실수의 제곱은 $0$ 이상이므로 이 값은 항상 $${t}$ 이상이다. 따라서 $(${move})^2$은 항상 음수이고, 주어진 방정식은 $k$의 값에 관계없이 허근을 갖는다.`,
            `허근의 허수부분의 제곱은 $${D.tex}$이다.`,
            [
              `이 값은 $k=${s}$일 때 최솟값 $${t}$를 갖는다.`,
              `허수부분의 제곱을 $k$의 식으로 나타냈다.`,
              `이차함수의 꼭짓점의 좌표에서 구해도 된다.`,
              `최솟값과 최솟값을 갖는 $k$의 값을 바꾸어 답했다.`,
            ],
            [
              `이때 주어진 방정식은 $${shifted(s + e)}=${-t}$이므로 두 근은 ${orRoots(r)}이다.`,
              `정한 $k$의 값을 넣어 방정식을 바르게 썼다.`,
              `$k$의 값을 넣은 이차방정식에 근의 공식을 써도 된다.`,
              `두 근 가운데 하나만 답했다.`,
            ],
          ],
        };
      },
      check([f]) {
        const g = E(f);
        const half = times(coef(g, "x", 1), n(-1, 2));
        const D = minus(coef(g, "x", 0), times(half, half));
        const { a, h, v } = square(D, "k");
        const least = v.mul(a).neg();
        need(approx(rat(a))[0] > 0 && approx(rat(least))[0] > 0);
        const k = h.neg();
        const [z, w] = quadRoots(put(g, "k", rat(k)));
        return res(
          `$k=${int(rat(k))}$, ${writeAll([z, w])}`,
          minus(n(0), D),
          D,
          [eq("k", k), rat(least)],
          [eq("x", z), eq("x", w)],
        );
      },
    }),
    spec({
      key: "integer-root-with-integer-parameter",
      format: "서술형",
      difficulty: "심화상",
      title: "정수인 근을 갖도록 하는 정수의 값",
      ability: "problem_solving",
      plan: "문자를 근의 식으로 나타내어 분모가 약수가 되는 조건으로 바꾸고 모든 경우를 확인한다.",
      why: "근을 바로 구하지 않고 약수의 조건으로 바꾸어 음의 약수까지 빠짐없이 살펴야 한다.",
      concepts: [3, 4],
      pre: [DIVISOR, "m3-02-02-c6", SOLUTION],
      prompt: `정수 $k$에 대하여 $x$에 대한 이차방정식 $x^2-kx@k@=0$이 정수인 근을 가질 때, 모든 $k$의 값을 구하고, 그 과정을 서술하시오.`,
      args: [
        [2, 1],
        [1, 3],
        [-1, 6],
        [3, -3],
        [-2, -1],
      ] as [m: number, c: number][],
      make(m: number, c: number) {
        const N = c + m * m;
        const ds = range(-N, N).filter((d) => d && N % d === 0);
        const kOf = (d: number) => d + N / d + 2 * m;
        const ks = [...new Set(ds.map(kOf))].sort((a, b) => a - b);
        const T = `t${sgn(-m)}`;
        return {
          branch: ks.length > 2 ? "약수가 여럿" : "약수가 둘",
          slots: [lead(m), sgn(c)],
          answer: list(ks),
          steps: [
            `정수인 근을 $t$라 하면 $t^2-kt${lead(m)}k${sgn(c)}=0$이고, $k$에 대하여 정리하면 $k(${T})=t^2${sgn(c)}$이다.`,
            [
              `$t^2${sgn(c)}=(${T})(t${sgn(m)})+${N}$이므로 $(${T})(k-t${sgn(-m)})=${N}$이다.`,
              `등식을 $k$에 대하여 정리했다.`,
              `$t^2${sgn(c)}$를 $${T}$로 나눈 몫과 나머지를 이용해도 된다.`,
              `나머지를 구할 때 상수항의 부호를 잘못 계산했다.`,
            ],
            `$${T}$와 $k-t${sgn(-m)}$는 모두 정수이므로 $${T}$는 $${N}$의 약수이거나 약수에 음의 부호를 붙인 수이다.`,
            [
              `곧 $${T}$의 값은 ${list(ds)}이고, 이에 따라 ${ds.map((d) => `$t=${d + m}$`).join(", ")}이다.`,
              `양의 약수에 대한 $t$의 값을 모두 구했다.`,
              `두 정수의 곱이 $${N}$이 되는 경우를 표로 나열해도 된다.`,
              `음의 부호를 붙인 수를 빠뜨렸다.`,
            ],
            [
              `각각의 경우에 $k$의 값을 구하면 차례로 ${ds.map((d) => `$k=${kOf(d)}$`).join(", ")}이다.`,
              `한 경우의 $k$의 값을 바르게 구했다.`,
              `구한 $t$의 값을 처음 방정식에 넣어 $k$의 값을 구해도 된다.`,
              `$t$의 값을 $k$의 값으로 답했다.`,
            ],
            `따라서 구하는 $k$의 값은 ${list(ks)}이다.`,
          ],
        };
      },
      check([m, c]) {
        const [u, v] = [int(m), int(c)];
        const hits = range(-120, 120).flatMap((k) =>
          range(-150, 150)
            .filter((x) => x * x - k * x + u * k + v === 0)
            .map((x) => [k, x] as const),
        );
        need(hits.length > 0);
        const ks = [...new Set(hits.map(([k]) => k))];
        return res(
          list(ks),
          v + u * u,
          hits.map(([, x]) => eq("t", x)),
          ks.map((k) => eq("k", k)),
        );
      },
    }),
  ],
};
