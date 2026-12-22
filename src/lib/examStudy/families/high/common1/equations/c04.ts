/** HC10204 i의 거듭제곱. 세제곱하여 1이 되는 허수와 음수의 제곱근은 뒤 차시로 미룬다. */
import {
  E,
  eq,
  int,
  minus,
  n,
  need,
  only,
  plus,
  range,
  rat,
  res,
  scale,
  solve,
} from "../../check";
import { P, sgn, wrap } from "../../mp";
import { spec, type HighLessonSpecs, type Wrong } from "../../spec";
import { list, pt, split } from "../kit";
import {
  C,
  div,
  gadd,
  gi,
  gmul,
  gpow,
  gs,
  gsame,
  im,
  re,
  type G,
} from "./check";
import {
  chain,
  elim,
  flip,
  nearz,
  product,
  quotient,
  size,
  zadd,
  zmul,
  zp,
  zsub,
  zt,
  type Z,
} from "./kit";

const PARTS = "h1-02-01-c3";
const KINDS = "h1-02-01-c4";
const EQUAL = "h1-02-01-c1";
const DIVIDE = "h1-02-02-c1";
const ADD = "h1-02-02-c2";
const MULTIPLY = "h1-02-02-c3";
const LAWS = "h1-02-02-c4";
const CONJ = "h1-02-03-c1";
const CONJ_REAL = "h1-02-03-c3";
const CONJ_PAIR = "h1-02-03-c4";
const EXP_ADD = "m2-01-05-c4";
const EXP_MUL = "m2-01-05-c5";
const EXP_SPLIT = "m2-01-05-c6";
const COMMON = "m3-02-02-c3";
const SYSTEM = "m2-03-02-c3";

/* ── 저작 쪽 계산: 지수를 4로 나눈 나머지로 값을 정한다. ── */
const UNITS: readonly Z[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];
const mod = (k: number, m = 4) => ((k % m) + m) % m;
const ip = (k: number): Z => UNITS[mod(k)];
const it = (k: number) => zt(ip(k));
const real = (v: number): Z => [v, 0];
const ix = (k: number) => (k === 1 ? "i" : `i^{${k}}`);
/** `i^{50}=(i^4)^{12}\times i^{2}=-1` */
function drop(k: number): string {
  const [q, r] = [Math.floor(k / 4), mod(k)];
  if (!q) return chain(ix(k), it(k));
  const block = q === 1 ? "i^4" : `(i^4)^{${q}}`;
  return chain(ix(k), r ? `${block}\\times ${ix(r)}` : block, it(k));
}
/** 앞에서부터 더하는 식. 음수나 항이 둘인 수는 괄호로 묶는다. */
const adds = (...zs: readonly Z[]) =>
  zs
    .map((z, i) =>
      i && (zt(z).startsWith("-") || (z[0] && z[1])) ? `(${zt(z)})` : zt(z),
    )
    .join("+");
const total = (zs: readonly Z[]) => zs.reduce(zadd, real(0));
/** 실수 c를 곱한 항 `ci^{k}` */
const term = (c: number, k: number, first = false) =>
  `${first ? (c === 1 ? "" : c === -1 ? "-" : c) : c === 1 ? "+" : c === -1 ? "-" : sgn(c)}${ix(k)}`;
/** a와 b의 절댓값이 같은 z의 제곱. `(1-i)^2=1-2i+i^2=-2i` */
const sq = (z: Z) => zmul(z, z);
const sqText = ([a, b]: Z, name = `(${zt([a, b])})^2`) =>
  chain(
    name,
    `${a * a}${sgn(2 * a * b)}i+${b * b === 1 ? "" : b * b}i^2`,
    zt(sq([a, b])),
  );
/** 제곱이 순허수인 z의 짝수 제곱. `z^{10}=(z^2)^{5}=(2i)^{5}=2^{5}\times i^{5}=32i` */
function even(z: Z, k: number, name = "z"): string {
  const [c, h] = [sq(z)[1], k / 2];
  const square = name === "z" ? "z^2" : `\\{${name}^2\\}`;
  if (h === 1) return chain(`${name}^{2}`, zt(sq(z)));
  return chain(
    `${name}^{${k}}`,
    name === "z" ? `(z^2)^{${h}}` : `${square}^{${h}}`,
    `(${zt(sq(z))})^{${h}}`,
    `${wrap(c)}^{${h}}\\times i^{${h}}`,
    zt(zpow(z, k)),
  );
}
const zpow = (z: Z, k: number): Z =>
  Array.from({ length: k }).reduce<Z>((v) => zmul(v, z), real(1));
/** ±i의 거듭제곱 */
const signed = (minusI: boolean, k: number): string =>
  minusI
    ? chain(`(-i)^{${k}}`, `${k % 2 ? "-" : ""}${ix(k)}`, zt(zpow([0, -1], k)))
    : drop(k);
const partial = (N: number) =>
  total(range(1, N).map((k) => zmul(real(k), ip(k))));
/** 앞에서부터 연속한 N항의 합 */
const firstSum = (N: number) => total(range(1, mod(N)).map(ip));
const other = (z: Z, why: string): Wrong[] =>
  nearz(z, why).filter(([w]) => w !== zt(z));
/** 나머지가 r인 1부터 N까지의 자연수 */
const withRest = (N: number, r: number, m = 4) =>
  range(1, N).filter((k) => mod(k, m) === mod(r, m));
const restCounts = (N: number) =>
  [1, 2, 3, 0].map((r) => withRest(N, r).length);

/* ── 검산 쪽: 지수만큼 실제로 곱하고 항을 하나씩 더한다. ── */
const I: G = [0, 1];
const iv = (k: number) => gpow(I, k);
const times = (c: number, z: G): G => [c * z[0], c * z[1]];
const quo = (a: string, b: string): G => {
  const z = div(C(a), C(b));
  return [int(re(z)), int(im(z))];
};
const lists = (values: readonly G[]) =>
  [...new Set(values.map((z) => gText(z)))].map((t) => `$${t}$`).join(", ");
const gText = ([a, b]: G) =>
  !b
    ? `${a}`
    : `${a || ""}${b < 0 ? "-" : a ? "+" : ""}${Math.abs(b) === 1 ? "" : Math.abs(b)}i`;
const weighted = (N: number) =>
  gadd(...range(1, N).map((k) => times(k, iv(k))));

export const c04: HighLessonSpecs = {
  lesson: "HC10204",
  specs: [
    /* ── 기본 ── */
    spec({
      key: "sum-of-two-large-powers",
      format: "객관식",
      difficulty: "기본",
      title: "지수가 큰 두 거듭제곱의 합",
      ability: "calculation",
      plan: "두 지수를 각각 4로 나눈 나머지로 거듭제곱의 값을 정하여 더한다.",
      why: "지수를 나눈 나머지에 따라 네 값 가운데 하나를 바르게 골라야 한다.",
      concepts: [1, 2],
      pre: [EXP_MUL, ADD],
      prompt: `허수단위 $i$에 대하여 $i^{@}@i^{@}$의 값은?`,
      args: [
        [50, 1, 75],
        [34, 3, 49],
        [63, 2, 88],
        [45, -1, 70],
        [102, -4, 57],
      ] as [a: number, c: number, b: number][],
      make(a: number, c: number, b: number) {
        const [A, D] = [ip(a), zmul(real(c), ip(b))];
        const r = zadd(A, D);
        return {
          branch: A[1] ? "앞의 거듭제곱이 허수" : "앞의 거듭제곱이 실수",
          slots: [a, sgn(c), b],
          answer: `$${zt(r)}$`,
          steps: [
            `$i^2=-1$에서 $i^4=1$이므로, 지수를 $4$로 나눈 나머지가 같으면 거듭제곱의 값도 같다.`,
            `$${a}=4\\times ${Math.floor(a / 4)}+${mod(a)}$이므로 $${drop(a)}$이고, ${mod(b) ? `$${b}=4\\times ${Math.floor(b / 4)}+${mod(b)}$` : `$${b}=4\\times ${b / 4}$`}이므로 $${drop(b)}$이다.`,
            `따라서 $${chain(`${ix(a)}${term(c, b)}`, adds(A, D), zt(r))}$이다.`,
          ],
          wrong: [
            [zt(zsub(A, D)), "뒤의 거듭제곱의 부호를 반대로 정했다."],
            [zt(zsub(D, A)), "앞의 거듭제곱의 부호를 반대로 정했다."],
            [zt(zsub(real(0), r)), "두 거듭제곱의 부호를 모두 반대로 정했다."],
            ...other(r, "나머지에 맞는 거듭제곱의 값을 잘못 골랐다."),
          ],
        };
      },
      check([a, c, b]) {
        const [A, D] = [iv(int(a)), iv(int(b))];
        return res(
          gs(gadd(A, times(int(c), D))),
          eq(`i^{${a}}`, gs(A)),
          eq(`i^{${b}}`, gs(D)),
        );
      },
    }),
    spec({
      key: "exponent-making-given-product",
      format: "객관식",
      difficulty: "기본",
      title: "곱의 값에 맞는 지수 고르기",
      ability: "understanding",
      plan: "두 지수의 합을 4로 나눈 나머지가 얼마여야 하는지 정하고 보기에서 고른다.",
      why: "거듭제곱의 값이 지수의 나머지로만 정해진다는 것을 거꾸로 이용해야 한다.",
      concepts: [1],
      pre: [EXP_ADD],
      prompt: `다음 중 $i^{@}\\times i^n=@$을 만족하는 $n$의 값은?`,
      args: [
        [22, 0, 18, [1, 2, 3, 5]],
        [17, 3, 10, [-1, 1, 2, 3]],
        [35, 2, 27, [-2, -1, 1, 2]],
        [41, 1, 16, [-3, -2, -1, 1]],
        [30, 3, 33, [-5, -3, -2, -1]],
      ] as [a: number, t: number, n: number, off: number[]][],
      make(a: number, t: number, n: number, off: number[]) {
        const s = a + n;
        if (mod(s) !== t) throw Error("조건에 맞지 않는 지수");
        return {
          branch: a % 2 ? "앞의 거듭제곱이 허수" : "앞의 거듭제곱이 실수",
          slots: [a, it(t)],
          answer: `$${n}$`,
          steps: [
            `지수법칙에서 $i^{${a}}\\times i^n=i^{${a}+n}$이다.`,
            `허수단위의 거듭제곱의 값은 지수를 $4$로 나눈 나머지로 정해진다. ${t === 1 ? "$i^1=i$" : t ? `$i^${t}=${it(t)}$` : "$i^4=1$"}이므로, 이 값이 $${it(t)}$이려면 ${t ? `$${a}+n$을 $4$로 나눈 나머지가 $${t}$이어야` : `$${a}+n$이 $4$로 나누어떨어져야`} 한다.`,
            `$${drop(a)}$이므로 ${mod(n) ? `$n$을 $4$로 나눈 나머지는 $${mod(n)}$` : "$n$은 $4$의 배수"}이다.`,
            `보기 가운데 이 조건에 맞는 수는 $${n}$뿐이다. 실제로 $${a}+${n}=${s}=${chain(`4\\times ${Math.floor(s / 4)}${t ? `+${t}` : ""}`)}$이다.`,
          ],
          wrong: off.map((d) => [
            n + d,
            `지수의 합 $${s + d}$를 $4$로 나눈 나머지가 $${mod(s + d)}$이므로 값이 $${it(s + d)}$가 된다.`,
          ]),
        };
      },
      check([a, t], _, choices) {
        const hit = only(
          choices.filter((c) =>
            gsame(gmul(iv(int(a)), iv(int(c.replace(/\$/g, "")))), gi(t)),
          ),
        );
        return res(hit, eq(`i^{${a}}`, gs(iv(int(a)))));
      },
    }),
    spec({
      key: "power-in-denominator",
      format: "단답형",
      difficulty: "기본",
      title: "분모에 거듭제곱이 있는 식의 값",
      ability: "calculation",
      plan: "거듭제곱을 먼저 간단히 하고 분모와 분자에 허수단위를 곱하여 분모를 실수로 고친다.",
      why: "분모의 거듭제곱을 간단히 한 다음에도 분모에 남은 허수단위를 없애야 한다.",
      concepts: [2],
      pre: [DIVIDE, EXP_MUL],
      prompt: `$\\dfrac{@}{i^{@}}@i^{@}$의 값을 구하시오.`,
      args: [
        [3, 15, 2, 20],
        [2, 33, -5, 14],
        [4, 26, 1, 39],
        [5, 41, -3, 23],
        [6, 12, -2, 29],
      ] as [p: number, a: number, c: number, b: number][],
      make(p: number, a: number, c: number, b: number) {
        const w = ip(a);
        const A = zmul(real(p), flip(w));
        const D = zmul(real(c), ip(b));
        const r = zadd(A, D);
        return {
          branch: w[1] ? "분모가 허수" : "분모가 실수",
          slots: [p, a, sgn(c), b],
          answer: `$${zt(r)}$`,
          steps: [
            `지수를 $4$로 나눈 나머지를 이용하면 $${drop(a)}$, $${drop(b)}$이다.`,
            w[1]
              ? `분모와 분자에 $i$를 곱하면 $\\dfrac{${p}}{i^{${a}}}=\\dfrac{${p}}{${zt(w)}}=\\dfrac{${p}i}{${w[1] < 0 ? "-" : ""}i^2}=${zt(A)}$이다.`
              : `분모가 실수이므로 $\\dfrac{${p}}{i^{${a}}}=\\dfrac{${p}}{${zt(w)}}=${zt(A)}$이다.`,
            `따라서 식의 값은 $${chain(adds(A, D), zt(r))}$이다.`,
          ],
        };
      },
      check([p, a, c, b]) {
        const A = div(C(p), gs(iv(int(a))));
        return res(
          plus(A, gs(times(int(c), iv(int(b))))),
          eq(`i^{${a}}`, gs(iv(int(a)))),
          eq(`i^{${b}}`, gs(iv(int(b)))),
          eq(`\\dfrac{${p}}{i^{${a}}}`, A),
        );
      },
    }),
    spec({
      key: "power-of-pure-imaginary",
      format: "단답형",
      difficulty: "기본",
      title: "순허수의 거듭제곱의 합",
      ability: "calculation",
      plan: "순허수를 실수와 허수단위의 곱으로 보고 두 부분을 따로 거듭제곱한다.",
      why: "실수인 계수와 허수단위에 지수를 각각 적용하고 음의 계수의 부호까지 정해야 한다.",
      concepts: [2, 4],
      pre: [EXP_SPLIT, "m1-02-04-c5"],
      prompt: `$(@)^{@}+(@)^{@}$의 값을 구하시오.`,
      args: [
        [2, 5, -1, 7],
        [-3, 3, 2, 4],
        [-2, 6, 3, 2],
        [3, 4, -2, 5],
        [5, 2, -4, 3],
      ] as [c: number, a: number, d: number, b: number][],
      make(c: number, a: number, d: number, b: number) {
        const [z, w]: [Z, Z] = [
          [0, c],
          [0, d],
        ];
        const [A, D] = [zpow(z, a), zpow(w, b)];
        const r = zadd(A, D);
        const one = (v: number, k: number, value: Z) =>
          `$${chain(`(${zt([0, v])})^{${k}}`, `${wrap(v)}^{${k}}\\times i^{${k}}`, `${wrap(v ** k)}\\times ${zp(ip(k))}`, zt(value))}$`;
        return {
          branch:
            r[0] && r[1] ? "한 거듭제곱만 실수" : "두 거듭제곱의 종류가 같음",
          slots: [zt(z), a, zt(w), b],
          answer: `$${zt(r)}$`,
          steps: [
            `곱의 거듭제곱은 각 인수의 거듭제곱의 곱이므로 계수와 $i$를 나누어 계산한다.`,
            `앞의 거듭제곱은 ${one(c, a, A)}이다.`,
            `뒤의 거듭제곱은 ${one(d, b, D)}이다.`,
            `따라서 구하는 값은 $${chain(adds(A, D), zt(r))}$이다.`,
          ],
        };
      },
      check([z, a, w, b]) {
        const [A, D] = [gpow(gi(z), int(a)), gpow(gi(w), int(b))];
        return res(
          gs(gadd(A, D)),
          eq(`(${z})^{${a}}`, gs(A)),
          eq(`(${w})^{${b}}`, gs(D)),
        );
      },
    }),
    spec({
      key: "cycle-shown-then-used",
      format: "서술형",
      difficulty: "기본",
      title: "거듭제곱의 값이 되풀이되는 까닭",
      ability: "understanding",
      plan: "허수단위의 네제곱이 1임을 밝혀 지수에서 4를 빼어도 되는 까닭을 설명한다.",
      why: "되풀이되는 까닭을 지수법칙으로 설명하고 세 지수에 각각 적용해야 한다.",
      concepts: [1, 2],
      pre: [EXP_ADD, EXP_MUL],
      prompt: `자연수 $n$에 대하여 $i^{n+4}=i^n$임을 보이고, 이를 이용하여 $i^{@}$, $i^{@}$, $i^{@}$의 값을 각각 구하시오.`,
      args: [
        [9, 18, 31],
        [14, 23, 40],
        [13, 36, 54],
        [27, 29, 50],
        [11, 28, 45],
      ] as [a: number, b: number, c: number][],
      make(a: number, b: number, c: number) {
        const ks = [a, b, c];
        return {
          branch: ks.some((k) => !mod(k))
            ? "지수에 4의 배수가 있음"
            : "지수에 4의 배수가 없음",
          slots: ks,
          answer: ks.map((k) => `$i^{${k}}=${it(k)}$`).join(", "),
          steps: [
            `허수단위의 뜻에서 $i^2=-1$이므로 $i^3=i^2\\times i=-i$이다.`,
            [
              `또 $i^4=(i^2)^2=(-1)^2=1$이다. 그러므로 지수법칙에서 $i^{n+4}=i^n\\times i^4=i^n$이다.`,
              `$i^4$의 값을 바르게 구했다.`,
              `$i^{n+4}=i^n\\times i^2\\times i^2$으로 보고 $-1$을 두 번 곱해도 된다.`,
              `$i^4$의 값을 $-1$로 보았다.`,
            ],
            `따라서 지수에서 $4$를 거듭 빼어도 값이 변하지 않는다. 곧 거듭제곱의 값은 지수를 $4$로 나눈 나머지로 정해진다.`,
            [
              `$${drop(a)}$, $${drop(b)}$이다.`,
              `두 거듭제곱 가운데 하나의 값을 바르게 구했다.`,
              `지수에서 $4$를 차례로 빼어 $4$ 이하의 지수로 고쳐도 된다.`,
              `지수를 $4$로 나눈 몫을 새 지수로 썼다.`,
            ],
            [
              `$${drop(c)}$이다.`,
              `지수를 $4$로 나눈 나머지를 바르게 구했다.`,
              `앞에서 구한 거듭제곱에 남은 지수만큼 $i$를 더 곱해도 된다.`,
              `나머지가 $2$일 때와 $3$일 때의 값을 서로 바꾸었다.`,
            ],
            `그러므로 구하는 값은 차례로 $${it(a)}$, $${it(b)}$, $${it(c)}$이다.`,
          ],
        };
      },
      check(slots) {
        const f = slots.map((k) => eq(`i^{${k}}`, gs(iv(int(k)))));
        return res(
          slots.map((k) => `$i^{${k}}=${gText(iv(int(k)))}$`).join(", "),
          eq("i^4", gs(iv(4))),
          [f[0], f[1]],
          f[2],
        );
      },
    }),
    spec({
      key: "four-in-a-row-cancel",
      format: "서술형",
      difficulty: "기본",
      title: "연속한 네 거듭제곱의 합이 0임을 이용한 계산",
      ability: "reasoning",
      plan: "네 항의 합을 공통인수로 묶어 0임을 보이고 항의 수를 네 개씩 나눈다.",
      why: "어느 지수에서 시작해도 합이 0인 까닭을 밝히고 묶이지 않는 항을 가려야 한다.",
      concepts: [3],
      pre: [COMMON, ADD],
      prompt: `자연수 $n$에 대하여 $i^n+i^{n+1}+i^{n+2}+i^{n+3}=0$임을 보이고, 이를 이용하여 $i^{@}+i^{@}+i^{@}+\\cdots+i^{@}$의 값을 구하시오.`,
      args: [
        [7, 16],
        [10, 22],
        [5, 19],
        [12, 29],
        [21, 43],
      ] as [a: number, b: number][],
      make(a: number, b: number) {
        const m = b - a + 1;
        const [q, r] = [Math.floor(m / 4), mod(m)];
        const rest = range(b - r + 1, b);
        const v = total(rest.map(ip));
        return {
          branch: `묶고 남는 항이 ${r}개`,
          slots: [a, a + 1, a + 2, b],
          answer: `$${zt(v)}$`,
          steps: [
            [
              `공통인수로 묶으면 $i^n+i^{n+1}+i^{n+2}+i^{n+3}=i^n(1+i+i^2+i^3)$이고, $1+i+i^2+i^3=1+i-1-i=0$이다. 따라서 연속한 네 거듭제곱의 합은 $0$이다.`,
              `공통인수 $i^n$으로 바르게 묶었다.`,
              `$i^{n+2}=-i^n$, $i^{n+3}=-i^{n+1}$임을 이용하여 두 항씩 없애도 된다.`,
              `$n$에 한 수만 넣어 보고 모든 자연수에 대하여 성립한다고 했다.`,
            ],
            [
              `더하는 항의 수는 $${b}-${a}+1=${m}$이고, $${m}=4\\times ${q}+${r}$이다.`,
              `항의 수를 바르게 구했다.`,
              `첫 지수부터 $4$씩 건너뛰며 묶음의 첫 항을 세어도 된다.`,
              `항의 수를 $${b}-${a}=${b - a}$로 세었다.`,
            ],
            `앞에서부터 네 항씩 묶으면 $${q}$묶음의 합이 모두 $0$이므로, 마지막 ${r === 1 ? "한" : r === 2 ? "두" : "세"} 항만 남는다.`,
            [
              `남은 항의 값은 ${rest.map((k) => `$i^{${k}}=${it(k)}$`).join(", ")}이다.`,
              `남은 항이 무엇인지 바르게 찾았다.`,
              `뒤에서부터 묶고 앞에 남은 항으로 계산해도 된다.`,
              `남은 항의 지수를 잘못 찾았다.`,
            ],
            `따라서 구하는 값은 $${chain(adds(...rest.map(ip)), zt(v))}$이다.`,
          ],
        };
      },
      check([a, b, c, d]) {
        const [s, e] = [int(a), int(d)];
        need(int(b) === s + 1 && int(c) === s + 2 && e > s + 2);
        const ks = range(s, e);
        const rest = ks.slice(ks.length - (ks.length % 4));
        return res(
          gs(gadd(...ks.map(iv))),
          eq("1+i+i^2+i^3", 0),
          ks.length,
          rest.map((k) => eq(`i^{${k}}`, gs(iv(k)))),
        );
      },
    }),
    /* ── 응용 ── */
    spec({
      key: "sum-from-first-then-conjugate",
      format: "객관식",
      difficulty: "응용",
      title: "거듭제곱의 합과 그 켤레복소수로 만든 식",
      ability: "calculation",
      plan: "네 항씩 묶어 합을 간단히 한 뒤 켤레복소수와의 곱과 실수배를 더한다.",
      why: "거듭제곱의 합을 먼저 구하고 그 결과를 켤레복소수의 식에 다시 넣어야 한다.",
      concepts: [3],
      pre: [CONJ_PAIR, ADD],
      prompt: `$z=i+i^2+i^3+\\cdots+i^{@}$일 때, $z\\overline{z}@z$의 값은?`,
      args: [
        [50, 2],
        [83, 3],
        [101, -2],
        [126, -1],
        [47, 5],
      ] as [N: number, c: number][],
      make(N: number, c: number) {
        const z = firstSum(N);
        const [q, r] = [Math.floor(N / 4), mod(N)];
        const D = zmul(real(c), z);
        const v = zadd(real(size(z)), D);
        const rest = range(N - r + 1, N);
        return {
          branch: z[1] ? "합이 허수" : "합이 실수",
          slots: [N, sgn(c)],
          answer: `$${zt(v)}$`,
          steps: [
            `$i+i^2+i^3+i^4=i-1-i+1=0$이고, 지수가 $4$씩 커져도 값이 같으므로 연속한 네 항의 합은 언제나 $0$이다.`,
            `$${N}=4\\times ${q}+${r}$이므로 앞에서부터 네 항씩 묶으면 마지막 ${["", "한", "두", "세"][r]} 항이 남는다. 따라서 $z=${chain(rest.map(ix).join("+"), adds(...rest.map(ip)), zt(z))}$이다.`,
            `$\\overline{z}=${zt(flip(z))}$이므로 $z\\overline{z}=${size(z)}$이다.`,
            `그러므로 구하는 값은 $${chain(adds(real(size(z)), D), zt(v))}$이다.`,
          ],
          wrong: [
            [
              zt(zadd(zmul(z, z), D)),
              "켤레복소수를 곱하지 않고 $z$를 제곱했다.",
            ],
            [zt(zsub(real(size(z)), D)), "뒤의 항의 부호를 반대로 계산했다."],
            [zt(D), "켤레복소수와의 곱을 $0$으로 보았다."],
            ...other(v, "묶고 남은 항의 값을 잘못 더했다."),
          ],
        };
      },
      check([N, c]) {
        const z = gadd(...range(1, int(N)).map(iv));
        const m = z[0] * z[0] + z[1] * z[1];
        return res(
          gs(gadd([m, 0], times(int(c), z))),
          eq("z", gs(z)),
          eq("z\\overline{z}", m),
        );
      },
    }),
    spec({
      key: "product-of-two-terms-with-quotient-powers",
      format: "객관식",
      difficulty: "응용",
      title: "복소수의 거듭제곱이 포함된 두 식의 곱",
      ability: "calculation",
      plan: "분수를 허수단위로 고쳐 각각의 거듭제곱을 계산한 뒤 두 복소수의 곱을 구한다.",
      why: "분모의 실수화, 지수의 주기, 복소수의 곱을 연결하여 계산해야 한다.",
      concepts: [2, 4],
      pre: [DIVIDE, MULTIPLY, "m1-02-04-c5"],
      prompt: `$z=\\dfrac{1+i}{1-i}$일 때, $(1+z^{@})(2@z^{@})$의 값은?`,
      args: [
        [21, 3, 14],
        [35, 2, 11],
        [41, -2, 27],
        [24, -4, 17],
        [60, 5, 31],
      ] as [a: number, c: number, b: number][],
      make(a: number, c: number, b: number) {
        const v = ip(a);
        const w = ip(b);
        const D = zmul(real(c), w);
        const A = zadd(real(1), v);
        const B = zadd(real(2), D);
        const r = zmul(A, B);
        return {
          branch: a % 2 ? "앞의 식이 허수부분을 가짐" : "앞의 식이 실수",
          slots: [a, sgn(c), b],
          answer: `$${zt(r)}$`,
          steps: [
            `분모를 실수로 고치면 $${quotient([1, 1], [1, -1])}$이므로 $z=i$이다.`,
            `앞의 거듭제곱은 $z^{${a}}=i^{${a}}$이고 $${drop(a)}$이다. 따라서 $1+z^{${a}}=1+${zp(v)}=${zt(A)}$이다.`,
            `뒤의 거듭제곱은 $z^{${b}}=i^{${b}}$이고 $${drop(b)}$이다. 따라서 $2${sgn(c)}z^{${b}}=2${sgn(c)}\\times ${zp(w)}=${zt(B)}$이다.`,
            `두 식을 곱하면 $${product(A, B)}$이다.`,
          ],
          wrong: [
            [zt(zadd(A, B)), "두 식을 곱하지 않고 더했다."],
            [
              zt(zmul(A, zsub(real(2), D))),
              "뒤의 거듭제곱의 부호를 반대로 정했다.",
            ],
            [
              zt(zmul(zsub(real(1), v), B)),
              "앞의 거듭제곱의 부호를 반대로 정했다.",
            ],
            ...other(r, "지수를 $4$로 나눈 나머지에 맞는 값을 잘못 골랐다."),
          ],
        };
      },
      check([a, c, b]) {
        const z = quo("1+i", "1-i");
        const [v, w] = [gpow(z, int(a)), gpow(z, int(b))];
        const A = gadd([1, 0], v);
        const B = gadd([2, 0], times(int(c), w));
        return res(
          gs(gmul(A, B)),
          eq(`i^{${a}}`, gs(v)),
          eq(`i^{${b}}`, gs(w)),
        );
      },
    }),
    spec({
      key: "even-powers-through-square",
      format: "단답형",
      difficulty: "응용",
      title: "제곱이 순허수인 복소수의 짝수 제곱",
      ability: "calculation",
      plan: "제곱이 순허수가 됨을 확인하고 짝수인 지수를 제곱의 거듭제곱으로 고친다.",
      why: "전개하지 않고 제곱을 한 덩어리로 보아 허수단위의 거듭제곱으로 바꾸어야 한다.",
      concepts: [4],
      pre: [MULTIPLY, EXP_MUL],
      prompt: `복소수 $z=@$에 대하여 $z^{@}@z^{@}$의 값을 구하시오.`,
      args: [
        [[1, 1], 10, 2, 4],
        [[1, -1], 8, 3, 6],
        [[-1, 1], 6, -1, 4],
        [[2, 2], 4, -3, 2],
        [[-1, -1], 12, 1, 10],
      ] as [z: Z, a: number, c: number, b: number][],
      make(z: Z, a: number, c: number, b: number) {
        const [A, D] = [zpow(z, a), zpow(z, b)];
        const r = zadd(A, zmul(real(c), D));
        return {
          branch:
            sq(z)[1] > 0 ? "제곱의 허수부분이 양수" : "제곱의 허수부분이 음수",
          slots: [zt(z), a, sgn(c), b],
          answer: `$${zt(r)}$`,
          steps: [
            `제곱하면 $${sqText(z, "z^2")}$이므로 $z$의 짝수 제곱은 순허수의 거듭제곱으로 고칠 수 있다.`,
            `$${even(z, a)}$이다.`,
            b === 2
              ? `$z^2$의 값은 앞에서 구한 $${zt(D)}$이다.`
              : `$${even(z, b)}$이다.`,
            `따라서 구하는 값은 $${chain(adds(A, zmul(real(c), D)), zt(r))}$이다.`,
          ],
        };
      },
      check([t, a, c, b]) {
        const z = gi(t);
        const [A, D] = [gpow(z, int(a)), gpow(z, int(b))];
        return res(
          gs(gadd(A, times(int(c), D))),
          eq("z^2", gs(gmul(z, z))),
          eq(`z^{${a}}`, gs(A)),
          ...(int(b) === 2 ? [] : [eq(`z^{${b}}`, gs(D))]),
        );
      },
    }),
    spec({
      key: "alternating-coefficients",
      format: "단답형",
      difficulty: "응용",
      title: "두 계수가 번갈아 나타나는 거듭제곱의 합",
      ability: "reasoning",
      plan: "계수가 두 항마다 되풀이됨을 이용하여 네 항의 합이 0이 됨을 확인하고 남은 항만 더한다.",
      why: "계수가 하나로 같지 않을 때에도 네 항의 합이 $0$이 되는지 직접 따져야 한다.",
      concepts: [3],
      pre: [ADD, "m1-03-02-c3"],
      prompt: `다음 식은 계수 두 개가 번갈아 나타나는 합이다. $@i@i^2@i^3@i^4+\\cdots@i^{@}$의 값을 구하시오.`,
      args: [
        [1, -1, 22],
        [3, 2, 35],
        [2, -5, 41],
        [5, 3, 27],
        [-4, 1, 38],
      ] as [a: number, b: number, N: number][],
      make(a: number, b: number, N: number) {
        const c = (k: number) => (k % 2 ? a : b);
        const r = mod(N);
        const rest = range(N - r + 1, N);
        const vs = rest.map((k) => zmul(real(c(k)), ip(k)));
        const v = total(vs);
        return {
          branch:
            r === 1
              ? "남는 항이 하나"
              : r === 2
                ? "남는 항이 둘"
                : "남는 항이 셋",
          slots: [a, sgn(b), sgn(a), sgn(b), sgn(c(N)), N],
          answer: `$${zt(v)}$`,
          steps: [
            `첫 네 항의 합은 $${chain(`${term(a, 1, true)}${term(b, 2)}${term(a, 3)}${term(b, 4)}`, `${zt([0, a])}${sgn(-b)}${a > 0 ? "-" : "+"}${Math.abs(a) === 1 ? "" : Math.abs(a)}i${sgn(b)}`, "0")}$이다.`,
            `계수는 두 항마다, $i$의 거듭제곱의 값은 네 항마다 되풀이되므로 그다음 네 항씩의 합도 모두 $0$이다.`,
            `$${N}=4\\times ${Math.floor(N / 4)}+${r}$이므로 남는 항은 ${rest.map((k) => `$${chain(term(c(k), k, true), zt(zmul(real(c(k)), ip(k))))}$`).join(", ")}이다.`,
            `따라서 구하는 값은 $${chain(adds(...vs), zt(v))}$이다.`,
          ],
        };
      },
      check([a, b, a2, b2, last, N]) {
        const [p, q, m] = [int(a), int(b), int(N)];
        need(int(a2) === p && int(b2) === q && int(last) === (m % 2 ? p : q));
        const c = (k: number) => (k % 2 ? p : q);
        const v = gadd(...range(1, m).map((k) => times(c(k), iv(k))));
        const lead = c(m) === 1 ? "" : c(m) === -1 ? "-" : c(m);
        return res(gs(v), eq(`${lead}i^{${m}}`, gs(times(c(m), iv(m)))));
      },
    }),
    spec({
      key: "cases-by-remainder",
      format: "서술형",
      difficulty: "응용",
      title: "지수를 4로 나눈 나머지에 따른 식의 값",
      ability: "reasoning",
      plan: "지수를 4로 나눈 나머지의 네 경우로 나누어 두 거듭제곱을 함께 계산한다.",
      why: "지수가 문자이므로 모든 자연수를 네 경우로 빠짐없이 나누어 조사해야 한다.",
      concepts: [1, 2],
      pre: [EXP_MUL, ADD],
      prompt: `자연수 $n$에 대하여 $i^n@i^{@n}$의 값으로 가능한 것을 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [1, 3],
        [-1, 3],
        [1, 2],
        [-2, 2],
        [2, 3],
      ] as [c: number, m: number][],
      make(c: number, m: number) {
        const v = (r: number) => zadd(ip(r), zmul(real(c), ip(r * m)));
        const values = [1, 2, 3, 0].map((r) => zt(v(r)));
        const line = (r: number) =>
          `$n$을 $4$로 나눈 나머지가 $${r}$이면 $i^n=${it(r)}$이고 $i^{${m}n}=(i^n)^${m}=${it(r * m)}$이므로 식의 값은 $${chain(adds(ip(r), zmul(real(c), ip(r * m))), zt(v(r)))}$이다.`;
        const set = [...new Set(values)];
        return {
          branch: `가능한 값이 ${set.length}개`,
          slots: [sgn(c), m],
          answer: list(set),
          steps: [
            `$i^4=1$이므로 $i^n$의 값은 $n$을 $4$로 나눈 나머지로 정해진다. 또 $i^{${m}n}=(i^n)^${m}$이므로 뒤의 항의 값도 같은 나머지로 정해진다.`,
            [
              line(1),
              `이 경우의 두 거듭제곱 가운데 하나를 바르게 구했다.`,
              `$n=1$을 넣어 계산하고 지수가 $4$씩 커져도 값이 같음을 밝혀도 된다.`,
              `뒤의 항의 지수에서 $n$에 곱한 수를 빠뜨렸다.`,
            ],
            [
              line(2),
              `이 경우의 두 거듭제곱 가운데 하나를 바르게 구했다.`,
              `$n=2$를 넣어 계산하고 지수가 $4$씩 커져도 값이 같음을 밝혀도 된다.`,
              `$i^2$의 값을 $1$로 계산했다.`,
            ],
            [
              line(3),
              `이 경우의 두 거듭제곱 가운데 하나를 바르게 구했다.`,
              `$i^3=\\dfrac{1}{i}$임을 이용해도 된다.`,
              `$i^3$의 값을 $i$로 계산했다.`,
            ],
            [
              `$n$이 $4$의 배수이면 $i^n=1$이고 $i^{${m}n}=1$이므로 식의 값은 $${chain(`1${sgn(c)}`, zt(v(0)))}$이다.`,
              `$n$이 $4$의 배수일 때 두 거듭제곱이 모두 $1$임을 알았다.`,
              `$n=4$를 넣어 계산해도 된다.`,
              `$n$이 $4$의 배수인 경우를 빠뜨렸다.`,
            ],
            `따라서 식의 값으로 가능한 것은 ${list(set)}이다.`,
          ],
        };
      },
      check([c, m]) {
        const f = (n: number) => gadd(iv(n), times(int(c), iv(n * int(m))));
        // 스무 개의 자연수를 모두 넣어 되풀이되는 것도 함께 확인한다.
        need(range(1, 20).every((n) => gsame(f(n), f(n + 4))));
        return res(
          lists(range(1, 20).map(f)),
          ...[1, 2, 3].map((n) => [
            eq(`i^{${int(m)}n}`, gs(iv(n * int(m)))),
            gs(f(n)),
          ]),
          gs(f(4)),
        );
      },
    }),
    spec({
      key: "product-of-first-powers",
      format: "서술형",
      difficulty: "응용",
      title: "거듭제곱을 차례로 곱한 값",
      ability: "problem_solving",
      plan: "지수법칙으로 지수의 합을 구하고 그 합을 4로 나눈 나머지로 값을 정한 뒤 네 개씩 묶어 확인한다.",
      why: "곱을 지수의 합으로 바꾸고 연속한 자연수의 합을 구한 다음 나머지까지 이어서 따져야 한다.",
      concepts: [1, 2],
      pre: [EXP_ADD],
      prompt: `$i\\times i^2\\times i^3\\times \\cdots\\times i^{@}$의 값을 구하고, 그 과정을 서술하시오.`,
      args: [[10], [15], [17], [12], [21]] as [N: number][],
      make(N: number) {
        const S = (N * (N + 1)) / 2;
        const [q, r] = [Math.floor(N / 4), mod(N)];
        const head: Z = q % 2 ? [-1, 0] : [1, 0];
        const rest = range(N - r + 1, N);
        return {
          branch: S % 2 ? "지수의 합이 홀수" : "지수의 합이 짝수",
          slots: [N],
          answer: `$${it(S)}$`,
          steps: [
            `밑이 같은 거듭제곱의 곱은 지수를 더한 거듭제곱이므로 주어진 식은 $i^{1+2+3+\\cdots+${N}}$이다.`,
            [
              `$1$부터 $${N}$까지의 자연수를 차례로 쓴 것과 거꾸로 쓴 것을 짝지으면 두 수의 합이 모두 $${N + 1}$이다. 따라서 $1+2+3+\\cdots+${N}=\\dfrac{${N}\\times ${N + 1}}{2}=${S}$이다.`,
              `지수의 합을 구해야 함을 알고 식을 세웠다.`,
              `네 수씩 묶어 더해도 된다.`,
              `지수를 더하지 않고 곱했다.`,
            ],
            `$${S}=${mod(S) ? `4\\times ${Math.floor(S / 4)}+${mod(S)}` : `4\\times ${S / 4}`}$이다.`,
            [
              `그러므로 식의 값은 $${drop(S)}$이다.`,
              `지수의 합을 $4$로 나눈 나머지를 바르게 구했다.`,
              `$i^2=-1$만 써서 $-1$의 거듭제곱으로 고쳐도 된다.`,
              `나머지에 맞는 거듭제곱의 값을 잘못 골랐다.`,
            ],
            `다른 방법으로 확인하면, 연속한 네 인수의 값은 $i$, $-1$, $-i$, $1$이고 그 곱은 $-1$이다. ${r ? `네 인수씩 $${q}$묶음의 곱은 $${zt(head)}$이고 남은 인수는 ${rest.map((k) => `$i^{${k}}=${it(k)}$`).join(", ")}이므로` : `네 인수씩 $${q}$묶음이 되므로`} 전체의 곱은 $${it(S)}$로 같다.`,
          ],
        };
      },
      check([N]) {
        const m = int(N);
        const S = range(1, m).reduce((a, b) => a + b, 0);
        return res(
          gs(range(1, m).map(iv).reduce(gmul)),
          eq(`1+2+3+\\cdots+${m}`, S),
          eq(`i^{${S}}`, gs(iv(S))),
        );
      },
    }),
    /* ── 심화하 ── */
    spec({
      key: "count-exponents-of-quotient",
      format: "객관식",
      difficulty: "심화하",
      title: "분수의 거듭제곱이 주어진 값이 되는 지수의 개수",
      ability: "problem_solving",
      plan: "분수를 허수단위로 고쳐 조건을 지수의 나머지로 바꾸고 그런 자연수를 센다.",
      why: "분수를 간단히 하는 일과 나머지가 같은 자연수를 세는 일을 이어서 해야 한다.",
      concepts: [1, 4],
      pre: [DIVIDE, LAWS],
      prompt: `$\\left(\\dfrac{@}{@}\\right)^n=@$을 만족하는 $@$ 이하의 자연수 $n$의 개수는?`,
      args: [
        [[1, 1], [1, -1], 2, 50, 1],
        [[1, -1], [1, 1], 1, 61, 3],
        [[3, 1], [1, -3], 0, 75, 2],
        [[2, -1], [1, 2], 2, 83, 0],
        [[2, -3], [3, 2], 3, 98, 4],
      ] as [z: Z, w: Z, t: number, N: number, under: number][],
      make(z: Z, w: Z, t: number, N: number, under: number) {
        const neg = quotient(z, w).endsWith("=-i");
        const base = neg ? "-i" : "i";
        const r = [1, 2, 3, 0].find(
          (k) => zt(zpow(neg ? [0, -1] : [0, 1], k || 4)) === it(t),
        )!;
        const hit = withRest(N, r);
        const v = hit.length;
        const cycle = [1, 2, 3, 4].map((k) =>
          zt(zpow(neg ? [0, -1] : [0, 1], k)),
        );
        return {
          branch: neg ? "분수의 값이 -i" : "분수의 값이 i",
          slots: [zt(z), zt(w), it(t), N],
          answer: `$${v}$`,
          steps: [
            `분모를 실수로 고치면 $${quotient(z, w)}$이다.`,
            `$${base}$의 거듭제곱의 값은 지수가 $1$, $2$, $3$, $4$일 때 차례로 ${list(cycle)}이고, 그 뒤로 이 네 값이 되풀이된다.`,
            `따라서 값이 $${it(t)}$인 것은 ${r ? `$n$을 $4$로 나눈 나머지가 $${r}$일 때` : "$n$이 $4$의 배수일 때"}이다.`,
            `$${N}$ 이하의 자연수 가운데 이러한 수는 ${list(hit.slice(0, 3))}, …, $${hit.at(-1)}$이고, ${r ? `$${hit.at(-1)}=4\\times ${v - 1}+${r}$` : `$${hit.at(-1)}=4\\times ${v}$`}이므로 구하는 개수는 $${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [v - 1, "처음의 수 하나를 빠뜨리고 세었다."],
              [v + 1, "범위를 넘는 수까지 세었다."],
              [Math.floor(N / 2), "되풀이되는 간격을 $2$로 보았다."],
              [Math.floor(N / 8), "되풀이되는 간격을 $8$로 보았다."],
              [v + 2, "나머지가 같은 수의 개수를 잘못 세었다."],
            ],
            under,
          ),
        };
      },
      check([a, b, t, N]) {
        const z = quo(a, b);
        const hit = range(1, int(N)).filter((n) => gsame(gpow(z, n), gi(t)));
        return res(
          hit.length,
          eq(`\\dfrac{${a}}{${b}}`, gs(z)),
          hit[hit.length - 1],
          int(N),
        );
      },
    }),
    spec({
      key: "weighted-sum-of-powers",
      format: "객관식",
      difficulty: "심화하",
      title: "계수가 하나씩 커지는 거듭제곱의 합",
      ability: "problem_solving",
      plan: "네 항씩 묶은 합이 묶음마다 같은 복소수임을 밝히고 묶음의 수를 곱한다.",
      why: "네 항의 합이 $0$이 아니면서도 일정하다는 규칙을 찾아 남은 항까지 더해야 한다.",
      concepts: [3],
      pre: [ADD, PARTS],
      prompt: `$i+2i^2+3i^3+\\cdots+@i^{@}$의 값은?`,
      args: [[40], [29], [34], [51], [62]] as [N: number][],
      make(N: number) {
        const v = partial(N);
        const [q, r] = [Math.floor(N / 4), mod(N)];
        const G: Z = [2 * q, -2 * q];
        const rest = range(N - r + 1, N);
        const vs = rest.map((k) => zmul(real(k), ip(k)));
        return {
          branch: r ? "묶고 남는 항이 있음" : "네 항씩 모두 묶임",
          slots: [N, N],
          answer: `$${zt(v)}$`,
          steps: [
            `$4$로 나눈 나머지가 $1$인 자연수 $k$에서 시작하는 네 항의 합은 $ki^k+(k+1)i^{k+1}+(k+2)i^{k+2}+(k+3)i^{k+3}=ki-(k+1)-(k+2)i+(k+3)=2-2i$이다.`,
            `이 값은 $k$에 관계없이 같다. $${N}=4\\times ${q}${r ? `+${r}` : ""}$이므로 네 항씩 묶은 $${q}$묶음의 합은 $${q}(2-2i)=${zt(G)}$이다.`,
            r
              ? `남은 항은 ${rest.map((k) => `$${k}i^{${k}}=${zt(zmul(real(k), ip(k)))}$`).join(", ")}이다.`
              : `$${N}$은 $4$의 배수이므로 남는 항은 없다.`,
            `따라서 구하는 값은 $${chain(adds(G, ...vs), zt(v))}$이다.`,
          ],
          wrong: [
            ...(r
              ? ([
                  [zt(G), "묶고 남은 항을 더하지 않았다."],
                  [zt(total(vs)), "네 항씩 묶은 합을 모두 $0$으로 보았다."],
                ] as Wrong[])
              : ([
                  ["0", "계수가 달라도 네 항의 합이 $0$이라고 보았다."],
                ] as Wrong[])),
            [
              zt(zadd(flip(G), total(vs))),
              "네 항의 합의 허수부분의 부호를 틀렸다.",
            ],
            ...other(v, "두 부분을 더할 때 부호를 잘못 정했다."),
          ],
        };
      },
      check([a, b]) {
        const N = int(a);
        need(int(b) === N);
        const block = N - (N % 4);
        return res(gs(weighted(N)), gs(weighted(block)));
      },
    }),
    spec({
      key: "largest-exponent-with-partial-sum",
      format: "단답형",
      difficulty: "심화하",
      title: "합이 주어진 값이 되는 가장 큰 지수",
      ability: "reasoning",
      plan: "항의 수를 4로 나눈 나머지마다 합을 구하고 주어진 값에 맞는 나머지를 찾는다.",
      why: "합의 값에서 항의 수의 나머지를 거꾸로 정하고 범위 안의 가장 큰 수를 골라야 한다.",
      concepts: [3],
      pre: [EQUAL, ADD],
      prompt: `$i+i^2+i^3+\\cdots+i^n=@$을 만족하는 $@$ 이하의 자연수 $n$의 최댓값을 구하시오.`,
      args: [
        [1, 70],
        [2, 100],
        [3, 58],
        [0, 83],
        [2, 45],
      ] as [r: number, N: number][],
      make(r: number, N: number) {
        const t = zt(firstSum(r));
        const hit = withRest(N, r);
        const v = hit.at(-1)!;
        return {
          branch: firstSum(r)[1] ? "합이 허수" : "합이 실수",
          slots: [t, N],
          answer: `$${v}$`,
          steps: [
            `연속한 네 거듭제곱의 합은 $0$이므로, 합은 $n$을 $4$로 나눈 나머지로 정해진다.`,
            `나머지가 $1$이면 합은 $i$, 나머지가 $2$이면 $i-1=-1+i$, 나머지가 $3$이면 $i-1-i=-1$이고, $n$이 $4$의 배수이면 $0$이다.`,
            `네 값은 서로 다르므로 합이 $${t}$인 것은 ${r ? `$n$을 $4$로 나눈 나머지가 $${r}$일 때` : "$n$이 $4$의 배수일 때"}뿐이다.`,
            `$${N}=${mod(N) ? `4\\times ${Math.floor(N / 4)}+${mod(N)}` : `4\\times ${N / 4}`}$이므로 $${N}$ 이하에서 이 조건에 맞는 가장 큰 자연수는 $${chain(r ? `4\\times ${(v - r) / 4}+${r}` : `4\\times ${v / 4}`, `${v}`)}$이다.`,
          ],
        };
      },
      check([t, N]) {
        let s: G = [0, 0];
        let last = 0;
        for (const n of range(1, int(N))) {
          s = gadd(s, iv(n));
          if (gsame(s, gi(t))) last = n;
        }
        need(last > 0);
        const m = int(N);
        return res(last, eq(`${m}`, m), last);
      },
    }),
    spec({
      key: "root-in-denominator-powers",
      format: "단답형",
      difficulty: "심화하",
      title: "분모에 제곱근이 있는 복소수의 거듭제곱",
      ability: "calculation",
      plan: "제곱하면 분모의 근호가 없어짐을 이용하여 허수단위의 거듭제곱으로 고친다.",
      why: "두 수의 제곱이 $i$와 $-i$ 가운데 무엇인지 가리고 지수를 반으로 줄여야 한다.",
      concepts: [4, 2],
      pre: ["m3-01-01-c8", EXP_MUL],
      prompt: `$\\left(\\dfrac{@}{\\sqrt{@}}\\right)^{@}+\\left(\\dfrac{@}{\\sqrt{@}}\\right)^{@}$의 값을 구하시오.`,
      args: [
        [[1, 1], 20, [1, -1], 18],
        [[1, -1], 22, [-1, 1], 16],
        [[2, 2], 26, [1, -1], 12],
        [[3, -3], 10, [1, 1], 24],
        [[-1, -1], 28, [2, -2], 4],
      ] as [z: Z, a: number, w: Z, b: number][],
      make(z: Z, a: number, w: Z, b: number) {
        const one = (u: Z, k: number) => {
          const [d, s] = [size(u), sq(u)];
          const unit: Z = [0, Math.sign(s[1])];
          const h = k / 2;
          const base = `\\left(\\dfrac{${zt(u)}}{\\sqrt{${d}}}\\right)`;
          const value = zpow(unit, h);
          return {
            d,
            value,
            text: `$${base}^2=\\dfrac{${zt(s)}}{${d}}=${zt(unit)}$이므로 $${base}^{${k}}=${signed(s[1] < 0, h)}$이다.`,
          };
        };
        const [A, D] = [one(z, a), one(w, b)];
        const r = zadd(A.value, D.value);
        return {
          branch:
            sq(z)[1] * sq(w)[1] > 0
              ? "두 수의 제곱이 같음"
              : "두 수의 제곱이 다름",
          slots: [zt(z), A.d, a, zt(w), D.d, b],
          answer: `$${zt(r)}$`,
          steps: [
            `두 분수를 각각 제곱하면 분모의 근호가 없어진다.`,
            `앞의 수에서 $(${zt(z)})^2=${zt(sq(z))}$이다. 따라서 ${A.text}`,
            `뒤의 수에서 $(${zt(w)})^2=${zt(sq(w))}$이다. 따라서 ${D.text}`,
            `그러므로 구하는 값은 $${chain(adds(A.value, D.value), zt(r))}$이다.`,
          ],
        };
      },
      check([z, c, a, w, d, b]) {
        const one = (u: string, s: string, k: string) => {
          const q = gmul(gi(u), gi(u));
          need(int(k) % 2 === 0 && q[0] % int(s) === 0 && q[1] % int(s) === 0);
          return gpow([q[0] / int(s), q[1] / int(s)], int(k) / 2);
        };
        const [A, D] = [one(z, c, a), one(w, d, b)];
        const name = (u: string, s: string, k: string) =>
          `\\left(\\dfrac{${u}}{\\sqrt{${s}}}\\right)^{${k}}`;
        return res(
          gs(gadd(A, D)),
          eq(name(z, c, a), gs(A)),
          eq(name(w, d, b), gs(D)),
        );
      },
    }),
    spec({
      key: "conjugate-powers-sum-real",
      format: "서술형",
      difficulty: "심화하",
      title: "켤레복소수의 거듭제곱의 합이 실수임을 보이기",
      ability: "reasoning",
      plan: "거듭제곱의 켤레복소수가 켤레복소수의 거듭제곱임을 보여 한 거듭제곱의 실수부분만 구한다.",
      why: "두 거듭제곱을 모두 계산하지 않고 서로 켤레임을 증명하여 계산을 반으로 줄여야 한다.",
      concepts: [4],
      pre: [CONJ, CONJ_PAIR],
      prompt: `복소수 $z=@$에 대하여 $z^{@}+(\\overline{z})^{@}$이 실수임을 보이고, 그 값을 구하시오.`,
      args: [
        [[1, 1], 9],
        [[1, -1], 11],
        [[-1, 1], 7],
        [[2, 2], 5],
        [[-1, -1], 12],
      ] as [z: Z, k: number][],
      make(z: Z, k: number) {
        const e = k - (k % 2);
        const [E0, v] = [zpow(z, e), zpow(z, k)];
        return {
          branch: k % 2 ? "지수가 홀수" : "지수가 짝수",
          slots: [zt(z), k, k],
          answer: `$${2 * v[0]}$`,
          steps: [
            `곱의 켤레복소수는 각 인수의 켤레복소수의 곱과 같다. $z$를 $${k}$번 곱한 수에 이 성질을 거듭 쓰면 $\\overline{z^{${k}}}=(\\overline{z})^{${k}}$이다.`,
            `따라서 주어진 식은 $z^{${k}}$과 그 켤레복소수의 합이다. 서로 켤레인 두 복소수의 합은 실수부분의 두 배이므로 이 식의 값은 실수이다.`,
            [
              `$z$를 제곱하면 $${sqText(z, "z^2")}$이다.`,
              `제곱의 전개를 바르게 했다.`,
              `두 부분을 문자로 놓은 곱의 식에 넣어도 된다.`,
              `제곱에서 $i^2$을 $1$로 계산했다.`,
            ],
            [
              k % 2
                ? `$${even(z, e)}$이므로 $z^{${k}}=z^{${e}}\\times z=${zp(E0)}(${zt(z)})=${zt(v)}$이다.`
                : `$${even(z, k)}$이다.`,
              `지수를 제곱의 거듭제곱으로 바르게 나누었다.`,
              `네제곱이 실수임을 이용하여 네 개씩 묶어도 된다.`,
              `허수단위의 거듭제곱의 부호를 틀렸다.`,
            ],
            `그러므로 $z^{${k}}$의 실수부분은 $${v[0]}$이고, 구하는 값은 $2\\times ${wrap(v[0])}=${2 * v[0]}$이다.`,
          ],
        };
      },
      check([t, a, b]) {
        const z = gi(t);
        need(int(a) === int(b));
        const w: G = [z[0], -z[1]];
        const s = gadd(gpow(z, int(a)), gpow(w, int(b)));
        need(s[1] === 0);
        return res(
          s[0],
          eq("z^2", gs(gmul(z, z))),
          eq(`z^{${a}}`, gs(gpow(z, int(a)))),
        );
      },
    }),
    spec({
      key: "real-unknowns-with-powers",
      format: "서술형",
      difficulty: "심화하",
      title: "거듭제곱을 계수로 하는 등식의 두 실수",
      ability: "problem_solving",
      plan: "두 거듭제곱을 먼저 간단히 하고 실수부분과 허수부분을 견주어 연립방정식을 푼다.",
      why: "거듭제곱의 계산, 두 부분의 정리, 연립방정식의 풀이를 차례로 이어야 한다.",
      concepts: [2, 4],
      pre: [EQUAL, SYSTEM],
      prompt: `두 실수 $x$, $y$에 대하여 $xi^{@}+y(@)^{@}=@$이다. $x$, $y$의 값을 각각 구하고, 그 과정을 서술하시오.`,
      args: [
        [15, [1, 1], 5, 3, -1],
        [22, [1, -1], 7, 2, 1],
        [33, [1, 1], 3, 5, 2],
        [16, [-1, 1], 5, -3, 1],
        [51, [1, -1], 9, 4, -1],
      ] as [a: number, z: Z, k: number, x: number, y: number][],
      make(a: number, z: Z, k: number, x: number, y: number) {
        const [A, D] = [ip(a), zpow(z, k)];
        const R = zadd(zmul(real(x), A), zmul(real(y), D));
        const [X, Y] = [P.v("x"), P.v("y")];
        const [f, g] = [0, 1].map((j) => X.times(A[j]).plus(Y.times(D[j])));
        const e = k - 1;
        return {
          branch: A[1] ? "x의 계수가 허수" : "x의 계수가 실수",
          slots: [a, zt(z), k, zt(R)],
          answer: `$x=${x}$, $y=${y}$`,
          steps: [
            [
              `$i^4=1$이므로 $${drop(a)}$이다.`,
              `지수를 $4$로 나눈 나머지를 바르게 구했다.`,
              `$i^2=-1$만 써서 $-1$의 거듭제곱으로 고쳐도 된다.`,
              `나머지에 맞는 값을 잘못 골랐다.`,
            ],
            `또 $${sqText(z)}$이다.`,
            [
              `따라서 $${e === 2 ? `(${zt(z)})^{2}=${zt(sq(z))}` : even(z, e, `(${zt(z)})`)}$이고, $(${zt(z)})^{${k}}=${zp(zpow(z, e))}(${zt(z)})=${zt(D)}$이다.`,
              `짝수 제곱까지 바르게 구했다.`,
              `네제곱이 실수임을 이용하여 계산해도 된다.`,
              `마지막에 남은 인수를 곱하지 않았다.`,
            ],
            `이 값을 넣어 좌변을 정리하면 실수부분은 $${f.tex}$, 허수부분은 $${g.tex}$이다. $x$, $y$가 실수이므로 두 부분을 각각 견주면 $${f.tex}=${R[0]}$, $${g.tex}=${R[1]}$이다.`,
            [
              `${elim(f.minus(R[0]), g.minus(R[1]))}이다.`,
              `두 식 가운데 하나를 써서 한 문자의 값을 구했다.`,
              `한 문자를 다른 문자의 식으로 나타내어 대입해도 된다.`,
              `두 부분의 식을 서로 바꾸어 견주었다.`,
            ],
            `따라서 $x=${x}$, $y=${y}$이다.`,
          ],
        };
      },
      check([a, t, k, c]) {
        const [A, D] = [iv(int(a)), gpow(gi(t), int(k))];
        const goal = gi(c);
        const row = (j: 0 | 1) =>
          minus(plus(scale(E("x"), A[j]), scale(E("y"), D[j])), n(goal[j]));
        const [x, y] = solve([row(0), row(1)], ["x", "y"]).map((v) =>
          int(rat(v)),
        );
        return res(
          `$x=${x}$, $y=${y}$`,
          eq(`i^{${a}}`, gs(A)),
          eq(`(${t})^{${k}}`, gs(D)),
          [eq("x", x), eq("y", y)],
        );
      },
    }),
    /* ── 심화중 ── */
    spec({
      key: "count-signed-real-powers",
      format: "객관식",
      difficulty: "심화중",
      title: "거듭제곱이 정해진 부호의 실수가 되는 지수의 개수",
      ability: "reasoning",
      plan: "실수가 되는 지수를 먼저 정하고 네제곱이 음의 실수임을 이용하여 부호를 가린다.",
      why: "실수가 되는 조건과 부호의 조건을 나누어 따져 되풀이되는 간격이 $8$임을 알아내야 한다.",
      concepts: [4, 1],
      pre: [KINDS, MULTIPLY],
      prompt: `$(@)^n$이 @의 실수가 되는 $@$ 이하의 자연수 $n$의 개수는?`,
      args: [
        [[1, 1], "양", 100, 1],
        [[1, -1], "음", 70, 2],
        [[-1, 1], "음", 90, 0],
        [[2, 2], "양", 130, 3],
        [[-1, -1], "음", 59, 4],
      ] as [z: Z, s: string, N: number, under: number][],
      make(z: Z, s: string, N: number, under: number) {
        const four = zpow(z, 4)[0];
        const hit = withRest(N, s === "양" ? 0 : 4, 8);
        const v = hit.length;
        return {
          branch: `${s}의 실수`,
          slots: [zt(z), s, N],
          answer: `$${v}$`,
          steps: [
            `$${sqText(z)}$이고, 이를 다시 제곱하면 $(${zt(z)})^4=(${zt(sq(z))})^2=${four}$이다.`,
            `$n$을 $4$로 나눈 몫을 $q$라 하면 $(${zt(z)})^n$은 실수 $(${four})^q$에 나머지만큼 $${zt(z)}$를 더 곱한 수이다. 나머지가 $1$, $2$, $3$일 때 더 곱하는 수는 $${zt(z)}$, $${zt(sq(z))}$, $${zt(zpow(z, 3))}$으로 모두 허수이므로 $n$은 $4$의 배수이어야 한다.`,
            `$n=4q$이면 값은 $(${four})^q$이므로 ${s === "양" ? "$q$가 짝수일 때 양의 실수이다. 곧 $n$은 $8$의 배수이다." : "$q$가 홀수일 때 음의 실수이다. 곧 $n$을 $8$로 나눈 나머지는 $4$이다."}`,
            `$${N}$ 이하의 자연수 가운데 이러한 수는 ${list(hit.slice(0, 3))}, …, $${hit.at(-1)}$이다. $${hit.at(-1)}=8\\times ${Math.floor(hit.at(-1)! / 8)}${s === "양" ? "" : "+4"}$이므로 구하는 개수는 $${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [v - 1, "조건에 맞는 처음의 수 하나를 빠뜨렸다."],
              [v + 1, "범위를 넘는 수까지 세었다."],
              [
                Math.floor(N / 4),
                "부호를 따지지 않고 $4$의 배수를 모두 세었다.",
              ],
              [Math.floor(N / 2), "짝수 제곱이면 모두 실수라고 보았다."],
              [v - 2, "되풀이되는 간격을 잘못 정했다."],
            ],
            under,
          ),
        };
      },
      check([t, s, N]) {
        // 큰 거듭제곱의 자릿수를 피하려고 두 부분의 부호와 비만 남긴다.
        const z = gi(t);
        need(Math.abs(z[0]) === Math.abs(z[1]));
        const unit = (w: G): G => {
          const m = Math.max(Math.abs(w[0]), Math.abs(w[1]));
          return [w[0] / m, w[1] / m];
        };
        let w: G = [1, 0];
        const hit = range(1, int(N)).filter(() => {
          w = unit(gmul(w, z));
          return w[1] === 0 && (s === "양" ? w[0] > 0 : w[0] < 0);
        });
        need(s === "양" || s === "음");
        return res(
          hit.length,
          eq(`(${t})^4`, gs(gpow(z, 4))),
          hit[hit.length - 1],
          int(N),
        );
      },
    }),
    spec({
      key: "sum-of-exponents-with-power-equation",
      format: "객관식",
      difficulty: "심화중",
      title: "거듭제곱의 등식을 만족하는 지수의 합",
      ability: "problem_solving",
      plan: "양변에서 실수의 거듭제곱을 나누어 허수단위의 거듭제곱의 등식으로 줄이고 지수를 모두 더한다.",
      why: "양변의 공통인 거듭제곱을 약분하여 나머지의 조건을 얻고 간격이 일정한 수의 합까지 구해야 한다.",
      concepts: [4, 1],
      pre: [EXP_SPLIT, MULTIPLY],
      prompt: `$(@)^{2n}=@^n\\times @$을 만족하는 $@$ 이하의 모든 자연수 $n$의 값의 합은?`,
      args: [
        [[1, 1], 3, 30, 2],
        [[1, -1], 2, 26, 1],
        [[2, 2], 1, 35, 3],
        [[-1, 1], 3, 40, 4],
        [[2, -2], 1, 32, 0],
      ] as [z: Z, t: number, N: number, under: number][],
      make(z: Z, t: number, N: number, under: number) {
        const c = sq(z)[1];
        const [m, neg] = [Math.abs(c), c < 0];
        const base = neg ? "(-i)" : "i";
        const r = [1, 2, 3, 4].find(
          (k) => zt(zpow([0, Math.sign(c)], k)) === it(t),
        )!;
        const sums = [1, 2, 3, 4].map((k) =>
          withRest(N, k).reduce((a, b) => a + b, 0),
        );
        const hit = withRest(N, r);
        const v = sums[r - 1];
        return {
          branch: neg ? "제곱의 허수부분이 음수" : "제곱의 허수부분이 양수",
          slots: [zt(z), m, zp(ip(t)), N],
          answer: `$${v}$`,
          steps: [
            `$${sqText(z)}$이므로 좌변은 $(${zt(z)})^{2n}=(${zt(sq(z))})^n=${m}^n\\times ${base}^n$이다.`,
            `$${m}^n$은 $0$이 아닌 실수이므로 양변을 $${m}^n$으로 나누면 $${base}^n=${it(t)}$이다.`,
            `$${base}^n$의 값은 $n=1$, $2$, $3$, $4$일 때 차례로 ${list([1, 2, 3, 4].map((k) => zt(zpow([0, Math.sign(c)], k))))}이고 이 값이 되풀이된다. 따라서 $n$을 $4$로 나눈 나머지는 $${r}$이다.`,
            `$${N}$ 이하에서 이러한 자연수는 ${list(hit.slice(0, 3))}, …, $${hit.at(-1)}$의 $${hit.length}$개이다. 앞과 뒤에서 하나씩 짝지으면 두 수의 합이 모두 $${hit[0] + hit.at(-1)!}$이므로, 구하는 합은 $\\dfrac{${hit.length}\\times ${hit[0] + hit.at(-1)!}}{2}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              ...[1, 2, 3, 4]
                .filter((k) => k !== r)
                .map(
                  (k) =>
                    [
                      sums[k - 1],
                      `$n$을 $4$로 나눈 나머지를 $${k % 4}$${k === 4 || k === 2 || k === 1 ? "로" : "으로"} 잘못 정했다.`,
                    ] as const,
                ),
              [v - hit.at(-1)!, "조건에 맞는 가장 큰 수를 빠뜨렸다."],
              [v + hit.at(-1)! + 4, "범위를 넘는 수까지 더했다."],
              [v - hit[0], "조건에 맞는 처음의 수를 빠뜨렸다."],
              [v + hit[0], "처음의 수를 두 번 더했다."],
              [v + 4, "짝지은 수의 합을 잘못 계산했다."],
              [v - 4, "짝지은 수의 합을 잘못 계산했다."],
            ],
            under,
          ),
        };
      },
      check([t, m, u, N]) {
        const s = gmul(gi(t), gi(t));
        const c = int(m);
        need(s[0] % c === 0 && s[1] % c === 0, "나누어떨어지지 않습니다.");
        const unit: G = [s[0] / c, s[1] / c];
        const hit = range(1, int(N)).filter((n) => gsame(gpow(unit, n), gi(u)));
        return res(
          hit.reduce((a, b) => a + b, 0),
          eq(`(${t})^2`, gs(s)),
          hit.length,
          hit[hit.length - 1],
          int(N),
        );
      },
    }),
    spec({
      key: "length-from-weighted-sum",
      format: "단답형",
      difficulty: "심화중",
      title: "계수가 커지는 합의 값에서 항의 수 찾기",
      ability: "reasoning",
      plan: "항의 수를 4로 나눈 나머지마다 합을 문자의 식으로 나타내고 두 부분의 부호를 견준다.",
      why: "합을 한 번 계산하는 데 그치지 않고 네 경우의 일반적인 식을 만들어 맞는 경우를 가려야 한다.",
      concepts: [3],
      pre: [EQUAL, PARTS],
      prompt: `$i+2i^2+3i^3+\\cdots+ni^n=@$을 만족하는 자연수 $n$의 값을 구하시오.`,
      args: [[40], [33], [50], [27], [62]] as [N: number][],
      make(N: number) {
        const v = partial(N);
        const [k, r] = [Math.floor(N / 4), mod(N)];
        const form = [
          `$2k=${v[0]}$, $-2k=${v[1]}$`,
          `$2k=${v[0]}$, $2k+1=${v[1]}$`,
          `$-2k-2=${v[0]}$, $2k+1=${v[1]}$`,
          `$-2k-2=${v[0]}$, $-2k-2=${v[1]}$`,
        ][r];
        return {
          branch: `항의 수를 나눈 나머지가 ${r}`,
          slots: [zt(v)],
          answer: `$${N}$`,
          steps: [
            `$4$로 나눈 나머지가 $1$인 자연수 $m$에서 시작하는 네 항의 합은 $mi-(m+1)-(m+2)i+(m+3)=2-2i$로 일정하다. 따라서 $k$묶음의 합은 $2k-2ki$이다.`,
            `$n=4k$이면 합은 $2k-2ki$이다. $n=4k+1$이면 $(4k+1)i$를 더한 $2k+(2k+1)i$이다.`,
            `$n=4k+2$이면 $4k+2$를 더 뺀 $(-2k-2)+(2k+1)i$이고, $n=4k+3$이면 $(4k+3)i$를 더 뺀 $(-2k-2)+(-2k-2)i$이다.`,
            `$${zt(v)}$의 실수부분은 ${v[0] > 0 ? "양수" : "음수"}, 허수부분은 ${v[1] > 0 ? "양수" : "음수"}이다. 네 경우 가운데 두 부분의 부호가 이와 같은 것은 $n=4k${r ? `+${r}` : ""}$일 때이다.`,
            `두 부분을 견주면 ${form}에서 $k=${k}$이다. 따라서 $n=${r ? `4\\times ${k}+${r}` : `4\\times ${k}`}=${N}$이다.`,
          ],
        };
      },
      check([t]) {
        let s: G = [0, 0];
        const hit = range(1, 200).filter((n) => {
          s = gadd(s, times(n, iv(n)));
          return gsame(s, gi(t));
        });
        const v = only(hit);
        return res(v, eq("k", Math.floor(v / 4)));
      },
    }),
    spec({
      key: "every-other-exponent-weighted",
      format: "단답형",
      difficulty: "심화중",
      title: "이웃한 두 거듭제곱의 곱에 차례를 곱하여 더한 값",
      ability: "problem_solving",
      plan: "각 항을 허수단위의 실수배로 고쳐 부호가 번갈아 나타남을 찾고 두 항씩 묶는다.",
      why: "두 거듭제곱의 곱을 한 거듭제곱으로 합친 뒤 네 항이 아니라 두 항씩 묶는 규칙을 찾아야 한다.",
      concepts: [3, 1],
      pre: [EXP_ADD, COMMON],
      prompt: `$1\\times i\\times i^2+2\\times i^2\\times i^3+3\\times i^3\\times i^4+\\cdots+@\\times i^{@}\\times i^{@}$의 값을 구하시오.`,
      args: [[20], [31], [44], [57], [26]] as [N: number][],
      make(N: number) {
        const v: Z = [0, N % 2 ? -(N + 1) / 2 : N / 2];
        const h = Math.floor(N / 2);
        return {
          branch: N % 2 ? "항의 수가 홀수" : "항의 수가 짝수",
          slots: [N, N, N + 1],
          answer: `$${zt(v)}$`,
          steps: [
            `$k$번째 항은 $k\\times i^k\\times i^{k+1}=ki^{2k+1}$이고, $i^{2k+1}=(i^2)^k\\times i=(-1)^k\\times i$이다.`,
            `따라서 주어진 식은 $-i+2i-3i+4i-\\cdots${N % 2 ? "-" : "+"}${N}i$로 부호가 번갈아 나타난다.`,
            `앞에서부터 두 항씩 묶으면 $(-i+2i)$, $(-3i+4i)$와 같이 한 묶음의 합이 모두 $i$이다.`,
            N % 2
              ? `$${N}=2\\times ${h}+1$이므로 $${h}$묶음의 합 $${h}i$에 마지막 항 $-${N}i$가 남는다. 따라서 구하는 값은 $${h}i-${N}i=${zt(v)}$이다.`
              : `$${N}=2\\times ${h}$이므로 모두 $${h}$묶음이고 남는 항은 없다. 따라서 구하는 값은 $${h}\\times i=${zt(v)}$이다.`,
          ],
        };
      },
      check([a, b, c]) {
        const N = int(a);
        need(int(b) === N && int(c) === N + 1);
        const v = gadd(
          ...range(1, N).map((k) => times(k, gmul(iv(k), iv(k + 1)))),
        );
        return res(gs(v), Math.floor(N / 2), gs(v));
      },
    }),
    spec({
      key: "exponent-pairs-by-remainder",
      format: "서술형",
      difficulty: "심화중",
      title: "두 지수의 순서쌍의 개수",
      ability: "problem_solving",
      plan: "두 지수의 나머지의 짝을 모두 찾고 나머지마다의 개수를 곱하여 더한다.",
      why: "조건을 나머지의 짝으로 바꾸고 나머지마다 개수가 다름을 고려하여 경우를 나누어 세어야 한다.",
      concepts: [1, 2],
      pre: [EXP_ADD, "m2-09-01-c5"],
      prompt: [
        `$@$ 이하의 두 자연수 $m$, $n$에 대하여 $i^m+i^n=0$을 만족하는 순서쌍 $(m, n)$의 개수를 구하고, 그 과정을 서술하시오.`,
        `$@$ 이하의 두 자연수 $m$, $n$에 대하여 $i^m\\times i^n=@$을 만족하는 순서쌍 $(m, n)$의 개수를 구하고, 그 과정을 서술하시오.`,
      ],
      args: [
        [14, -1],
        [10, 0],
        [23, -1],
        [17, 2],
        [22, 1],
      ] as [N: number, e: number][],
      make(N: number, e: number) {
        const c = restCounts(N);
        const of = (r: number) => c[[1, 2, 3, 0].indexOf(mod(r))];
        const mate = (r: number) => (e < 0 ? mod(r + 2) : mod(e - r));
        const rows = [1, 2, 3, 0].map((r) => [r, mate(r)] as const);
        const v = rows.reduce((s, [r, t]) => s + of(r) * of(t), 0);
        return {
          branch: e < 0 ? "두 거듭제곱의 합이 0" : "두 거듭제곱의 곱이 정해짐",
          form: e < 0 ? 0 : 1,
          slots: e < 0 ? [N] : [N, it(e)],
          answer: `$${v}$`,
          steps: [
            `허수단위의 거듭제곱의 값은 지수를 $4$로 나눈 나머지로 정해지므로, 두 지수를 나눈 나머지의 짝으로 조건을 나타낸다.`,
            [
              `$1$부터 $${N}$까지의 자연수 가운데 $4$로 나눈 나머지가 $1$, $2$, $3$, $0$인 수는 차례로 $${c[0]}$개, $${c[1]}$개, $${c[2]}$개, $${c[3]}$개이다.`,
              `나머지마다의 개수 가운데 둘 이상을 바르게 구했다.`,
              `자연수를 네 개씩 끊어 표로 나타내어 세어도 된다.`,
              `나머지마다 개수가 모두 같다고 보았다.`,
            ],
            e < 0
              ? `$i^m=-i^n=i^2\\times i^n=i^{n+2}$이므로 $m$과 $n+2$를 $4$로 나눈 나머지가 같다.`
              : `$i^m\\times i^n=i^{m+n}$이고 ${e === 1 ? "$i^1=i$" : e ? `$i^${e}=${it(e)}$` : "$i^4=1$"}이므로 ${e ? `$m+n$을 $4$로 나눈 나머지가 $${e}$이다.` : "$m+n$이 $4$의 배수이다."}`,
            `따라서 $m$, $n$을 $4$로 나눈 나머지의 짝은 ${rows.map((p) => `$${pt(...p)}$`).join(", ")}이다.`,
            [
              `각 짝에 맞는 순서쌍의 개수는 차례로 ${rows.map(([r, t]) => `$${of(r)}\\times ${of(t)}=${of(r) * of(t)}$`).join(", ")}이다.`,
              `나머지의 짝 가운데 둘 이상의 개수를 바르게 구했다.`,
              `$m$을 하나씩 정하고 알맞은 $n$의 개수를 더해도 된다.`,
              `순서를 바꾼 짝을 세지 않았다.`,
            ],
            [
              `모두 더하면 구하는 개수는 $${rows.map(([r, t]) => of(r) * of(t)).join("+")}=${v}$이다.`,
              `네 경우를 더해야 함을 알았다.`,
              `같은 곱이 두 번 나오는 경우를 묶어 계산해도 된다.`,
              `네 경우 가운데 일부를 빠뜨리고 더했다.`,
            ],
          ],
        };
      },
      check(slots, form) {
        const N = int(slots[0]);
        const u = range(1, N).map(iv);
        const ok = (a: G, b: G) =>
          form === 0
            ? gsame(gadd(a, b), [0, 0])
            : gsame(gmul(a, b), gi(slots[1]));
        const byRest = [1, 2, 3, 4].map((r) =>
          range(1, N)
            .filter((m) => m % 4 === r % 4)
            .map((m) => u.filter((w) => ok(u[m - 1], w)).length)
            .reduce((a, b) => a + b, 0),
        );
        const v = byRest.reduce((a, b) => a + b, 0);
        return res(
          v,
          [1, 2, 3, 4].map(
            (r) => range(1, N).filter((m) => m % 4 === r % 4).length,
          ),
          byRest,
          v,
        );
      },
    }),
    spec({
      key: "fourth-power-then-bound",
      format: "서술형",
      difficulty: "심화중",
      title: "네제곱이 실수인 수의 거듭제곱과 크기의 조건",
      ability: "reasoning",
      plan: "네제곱을 실수로 고쳐 식을 증명하고 부호와 크기의 조건을 함께 만족하는 가장 작은 지수를 찾는다.",
      why: "음수의 거듭제곱은 부호가 번갈아 바뀌므로 크기와 부호를 나누어 살펴야 한다.",
      concepts: [4],
      pre: [EXP_MUL, "m1-02-04-c5"],
      prompt: [
        `모든 자연수 $n$에 대하여 $(@)^{4n}=(@)^n$임을 보이고, $(@)^{4n}$의 값이 $@$보다 큰 가장 작은 자연수 $n$을 구하시오.`,
        `모든 자연수 $n$에 대하여 $(@)^{4n}=(@)^n$임을 보이고, $(@)^{4n}$의 값이 $@$보다 작은 가장 작은 자연수 $n$을 구하시오.`,
      ],
      args: [
        [[1, 1], 0, 1000],
        [[1, -1], 1, -500],
        [[2, 2], 0, 5000],
        [[2, -2], 1, -100],
        [[-1, 1], 0, 5000],
      ] as [z: Z, form: number, bound: number][],
      make(z: Z, form: number, bound: number) {
        const four = zpow(z, 4)[0];
        const good = (n: number) =>
          form === 0 ? four ** n > bound : four ** n < bound;
        const n = range(1, 20).find(good)!;
        const parity = form === 0 ? "짝수" : "홀수";
        const before = n - 2;
        return {
          branch: form === 0 ? "양의 값의 조건" : "음의 값의 조건",
          form,
          slots: [zt(z), four, zt(z), bound],
          answer: `$${n}$`,
          steps: [
            `$${sqText(z)}$이다.`,
            [
              `이를 다시 제곱하면 $(${zt(z)})^4=(${zt(sq(z))})^2=${four}$이다. 따라서 지수법칙에서 $(${zt(z)})^{4n}=\\{(${zt(z)})^4\\}^n=(${four})^n$이다.`,
              `네제곱의 값을 바르게 구했다.`,
              `$(${zt(z)})^{4n}=(${zt(sq(z))})^{2n}$으로 보고 계수와 $i$를 나누어도 된다.`,
              `순허수의 제곱을 양수로 계산했다.`,
            ],
            form === 0
              ? `$n$이 홀수이면 $(${four})^n$은 음수이므로 $${bound}$보다 클 수 없다. 따라서 $n$은 짝수이다.`
              : `$n$이 짝수이면 $(${four})^n$은 양수이므로 $${bound}$보다 작을 수 없다. 따라서 $n$은 홀수이다.`,
            [
              `${parity}인 $n$에 대하여 값을 차례로 구하면 $(${four})^${before}=${four ** before}$, $(${four})^${n}=${four ** n}$이고, 경계인 $${bound}$은 이 두 값 사이에 있다.`,
              `$n$이 ${parity}임을 알고 한 값을 바르게 계산했다.`,
              `절댓값 $${-four}$의 거듭제곱의 크기를 먼저 견주어도 된다.`,
              `부호를 생각하지 않고 절댓값의 크기만 견주었다.`,
            ],
            `$n$이 $2$씩 커질 때 절댓값은 계속 커지므로, 조건에 처음으로 맞는 자연수는 $n=${n}$이다.`,
          ],
        };
      },
      check([a, r, b, c], form) {
        need(a === b);
        const z = gi(a);
        const four = gpow(z, 4);
        need(four[1] === 0 && four[0] === int(r), "네제곱이 다릅니다.");
        const value = (n: number) => gpow(z, 4 * n)[0];
        const n = range(1, 8).find((k) =>
          form === 0 ? value(k) > int(c) : value(k) < int(c),
        )!;
        // 경계가 조금 달라도 답이 같을 수 있으므로 해설이 견준 경계도 함께 읽는다.
        return res(n, eq(`(${a})^4`, four[0]), [
          value(n - 2),
          value(n),
          int(c),
        ]);
      },
    }),
    /* ── 심화상 ── */
    spec({
      key: "zero-sum-blocks",
      format: "객관식",
      difficulty: "심화상",
      title: "합이 0이 되는 연속한 거듭제곱의 구간의 개수",
      ability: "problem_solving",
      plan: "합이 0이 되는 것은 항의 수가 4의 배수일 때뿐임을 밝히고 항의 수마다 시작하는 지수를 센다.",
      why: "합이 $0$이 되는 경우가 더 없음을 밝히고 항의 수에 따라 가능한 구간의 수가 달라지는 것을 모두 더해야 한다.",
      concepts: [3, 1],
      pre: [COMMON, LAWS],
      prompt: `자연수 $m$, $n$이 $1\\le m<n\\le @$일 때, $i^m+i^{m+1}+\\cdots+i^n=0$인 순서쌍 $(m, n)$의 개수는?`,
      args: [
        [12, 1],
        [15, 3],
        [18, 2],
        [21, 0],
        [26, 4],
      ] as [N: number, under: number][],
      make(N: number, under: number) {
        const lens = range(1, Math.floor(N / 4)).map((j) => 4 * j);
        const rows = lens.map((l) => N - l + 1);
        const v = rows.reduce((a, b) => a + b, 0);
        return {
          branch: N % 4 ? "가장 긴 구간이 여럿" : "가장 긴 구간이 하나",
          slots: [N],
          answer: `$${v}$`,
          steps: [
            `좌변을 $i^m$으로 묶으면 괄호 안은 $1$부터 시작하는 거듭제곱의 합 $1+i+i^2+\\cdots+i^{n-m}$이다. $i^m$은 $0$이 아니므로 괄호 안의 값이 $0$이어야 한다.`,
            `괄호 안의 항의 수는 $n-m+1$이다. 연속한 네 항의 합은 $0$이므로 항의 수를 $4$로 나눈 나머지가 $1$, $2$, $3$이면 괄호 안의 값은 차례로 $1$, $1+i$, $1+i-1=i$이다. 이 값은 모두 $0$이 아니므로 항의 수는 $4$의 배수이다.`,
            `$m$, $n$은 $${N}$ 이하이므로 가능한 항의 수는 ${list(lens)}이다.`,
            `항의 수가 $l$이면 $n=m+l-1$이 $${N}$ 이하이어야 하므로 $m$은 $1$부터 $${N}-l+1$까지의 자연수이다. 따라서 순서쌍의 개수는 차례로 ${list(rows)}이다.`,
            `그러므로 구하는 개수는 $${rows.join("+")}=${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              [
                rows.reduce((a, b) => a + b - 1, 0),
                "항의 수마다 시작하는 지수의 개수를 하나씩 적게 세었다.",
              ],
              [
                rows.reduce((a, b) => a + b + 1, 0),
                "항의 수마다 시작하는 지수의 개수를 하나씩 많게 세었다.",
              ],
              [rows[0], "항의 수가 $4$인 경우만 세었다."],
              [v - rows.at(-1)!, "항의 수가 가장 많은 경우를 빠뜨렸다."],
              [v + rows.at(-1)!, "항의 수가 가장 많은 경우를 두 번 더했다."],
              [2 * v, "두 수의 차례를 바꾼 것도 세었다."],
              [v + 4, "순서쌍의 개수를 더할 때 계산을 잘못했다."],
              [v - 4, "순서쌍의 개수를 더할 때 계산을 잘못했다."],
            ],
            under,
          ),
        };
      },
      check([a]) {
        const N = int(a);
        const counts = new Map<number, number>();
        for (const m of range(1, N)) {
          let s: G = iv(m);
          for (const n of range(m + 1, N)) {
            s = gadd(s, iv(n));
            if (gsame(s, [0, 0]))
              counts.set(n - m + 1, (counts.get(n - m + 1) ?? 0) + 1);
          }
        }
        const rows = [...counts.values()];
        return res(
          rows.reduce((p, q) => p + q, 0),
          rows,
        );
      },
    }),
    spec({
      key: "size-of-weighted-sum",
      format: "객관식",
      difficulty: "심화상",
      title: "계수가 커지는 합과 켤레복소수의 곱으로 정하는 항의 수",
      ability: "reasoning",
      plan: "항의 수의 네 경우마다 켤레복소수와의 곱을 식으로 나타내고 짝수와 홀수로 경우를 줄인다.",
      why: "네 경우의 식을 세우고 값의 짝수와 홀수로 경우를 가린 뒤 서로 다른 두 경우의 답을 모두 찾아야 한다.",
      concepts: [3],
      pre: [CONJ_PAIR, "m3-03-01-c7"],
      prompt: `자연수 $n$에 대하여 $z=i+2i^2+3i^3+\\cdots+ni^n$일 때, $z\\overline{z}=@$을 만족하는 모든 $n$의 합은?`,
      args: [
        [200, 2],
        [85, 1],
        [181, 3],
        [288, 0],
        [145, 4],
      ] as [V: number, under: number][],
      make(V: number, under: number) {
        const hit = range(1, 100).filter((n) => size(partial(n)) === V);
        const v = hit.reduce((a, b) => a + b, 0);
        const evenV = V % 2 === 0;
        const a = evenV
          ? Math.round(Math.sqrt(V / 2))
          : range(1, 40).find((k) => k * k + (k + 1) ** 2 === V)!;
        const last = evenV
          ? `$8k^2=${V}$에서 $k^2=${V / 8}$이므로 $k=${a / 2}$이고 $n=4k=${2 * a}$이다. $8(k+1)^2=${V}$에서는 $k+1=${a / 2}$이므로 $k=${a / 2 - 1}$이고 $n=4k+3=${2 * a - 1}$이다.`
          : `$${V}=${a * a}+${(a + 1) ** 2}=${a}^2+${a + 1}^2$이고, 이웃한 두 자연수의 제곱의 합은 두 수가 커질수록 커지므로 이렇게 나타내는 방법은 하나뿐이다. 작은 수 $${a}$가 ${a % 2 ? `홀수이므로 $2k+1=${a}$인 셋째 경우이고, $k=${(a - 1) / 2}$, $n=4k+2=${2 * a}$이다.` : `짝수이므로 $2k=${a}$인 둘째 경우이고, $k=${a / 2}$, $n=4k+1=${2 * a + 1}$이다.`}`;
        return {
          branch: evenV ? "주어진 값이 짝수" : "주어진 값이 홀수",
          slots: [V],
          answer: `$${v}$`,
          steps: [
            `$4$로 나눈 나머지가 $1$인 자연수 $m$에서 시작하는 네 항의 합은 $mi-(m+1)-(m+2)i+(m+3)=2-2i$이다. 따라서 네 항씩 $k$묶음의 합은 $2k-2ki$이다.`,
            `남은 항을 더하면 $n=4k$일 때 $z=2k-2ki$, $n=4k+1$일 때 $z=2k+(2k+1)i$, $n=4k+2$일 때 $z=(-2k-2)+(2k+1)i$, $n=4k+3$일 때 $z=(-2k-2)+(-2k-2)i$이다.`,
            `$z\\overline{z}$는 두 부분의 제곱의 합이므로 차례로 $8k^2$, $(2k)^2+(2k+1)^2$, $(2k+1)^2+(2k+2)^2$, $8(k+1)^2$이다. 첫째와 넷째는 짝수이고, 둘째와 셋째는 이웃한 두 수의 제곱의 합이므로 홀수이다.`,
            `$${V}$은 ${evenV ? "짝수이므로 첫째와 넷째 경우만 살피면 된다" : "홀수이므로 둘째와 셋째 경우만 살피면 된다"}. ${last}`,
            hit.length > 1
              ? `따라서 구하는 합은 $${[...hit].reverse().join("+")}=${v}$이다.`
              : `따라서 조건에 맞는 $n$은 하나뿐이고 구하는 값은 $${v}$이다.`,
          ],
          wrong: split(
            v,
            [
              ...(evenV
                ? ([
                    [2 * a, "$n$이 $4$의 배수인 경우만 찾았다."],
                    [
                      2 * a - 1,
                      "$n$을 $4$로 나눈 나머지가 $3$인 경우만 찾았다.",
                    ],
                    [4 * a, "두 경우의 $n$이 같다고 보고 더했다."],
                    [4 * a + 1, "나머지가 $3$인 경우의 $n$을 잘못 구했다."],
                    [4 * a - 2, "두 경우의 $n$을 모두 하나 작게 구했다."],
                  ] as [number, string][])
                : ([
                    [
                      a % 2 ? 2 * a + 1 : 2 * a,
                      "두 부분의 크기의 차례를 바꾸어 다른 경우로 보았다.",
                    ],
                    [a, "제곱한 수를 항의 수로 보았다."],
                    [4 * a + 1, "두 경우가 모두 조건에 맞는다고 보고 더했다."],
                    [2 * a - 1, "$k$에서 $n$을 구할 때 나머지를 잘못 더했다."],
                    [2 * a + 3, "$k$에서 $n$을 구할 때 나머지를 잘못 더했다."],
                  ] as [number, string][])),
            ],
            under,
          ),
        };
      },
      check([V]) {
        let s: G = [0, 0];
        const hit = range(1, 200).filter((n) => {
          s = gadd(s, times(n, iv(n)));
          return s[0] ** 2 + s[1] ** 2 === int(V);
        });
        need(hit.length > 0);
        return res(
          hit.reduce((a, b) => a + b, 0),
          hit,
        );
      },
    }),
    spec({
      key: "decimal-digits-as-exponents",
      format: "단답형",
      difficulty: "심화상",
      title: "순환소수의 각 자리의 숫자를 지수로 하는 합",
      ability: "problem_solving",
      plan: "순환마디 하나에 대한 합을 구하고 마디의 수와 남은 자리의 수로 나누어 더한다.",
      why: "소수의 순환과 거듭제곱의 순환이 서로 다른 간격으로 되풀이되므로 순환마디를 단위로 다시 묶어야 한다.",
      concepts: [2, 3],
      pre: ["m2-01-02-c5", "m2-01-02-c2"],
      prompt: `$\\dfrac{@}{@}$을 소수로 나타낼 때, 소수점 아래 $k$번째 자리의 숫자를 $a_k$라 한다. $k$가 $1$부터 $@$까지의 자연수일 때, $i^{a_k}$의 값을 모두 더한 값을 구하시오.`,
      args: [
        [1, 7, 50],
        [5, 37, 40],
        [4, 27, 32],
        [3, 7, 45],
        [2, 11, 61],
      ] as [p: number, q: number, N: number][],
      make(p: number, q: number, N: number) {
        const cyc: number[] = [];
        for (let r = p; ;) {
          cyc.push(Math.floor((r * 10) / q));
          r = (r * 10) % q;
          if (r === p) break;
        }
        const L = cyc.length;
        if (cyc.includes(0)) throw Error("숫자 0은 지수로 쓰지 않는다.");
        const one = total(cyc.map(ip));
        const [m, r] = [Math.floor(N / L), N % L];
        const rest = cyc.slice(0, r);
        const [G, R] = [zmul(real(m), one), total(rest.map(ip))];
        const v = zadd(G, R);
        const dots =
          L === 2
            ? `\\dot{${cyc[0]}}\\dot{${cyc[1]}}`
            : `\\dot{${cyc[0]}}${cyc.slice(1, -1).join("")}\\dot{${cyc.at(-1)}}`;
        return {
          branch: `순환마디의 숫자가 ${L}개`,
          slots: [p, q, N],
          answer: `$${zt(v)}$`,
          steps: [
            `나눗셈을 하면 $\\dfrac{${p}}{${q}}=0.${dots}$이므로 순환마디는 $${cyc.join("")}$이고, 소수점 아래에서 숫자 $${L}$개가 되풀이된다.`,
            `순환마디의 숫자를 차례로 지수로 하면 ${cyc.map((d) => `$${chain(ix(d), it(d))}$`).join(", ")}이다. 따라서 순환마디 하나에 대한 합은 $${chain(adds(...cyc.map(ip)), zt(one))}$이다.`,
            `$${N}=${L}\\times ${m}${r ? `+${r}` : ""}$이므로 순환마디가 $${m}$번 되풀이되고 ${r ? `숫자 ${list(rest)}${r === 1 ? "이" : "가 차례로"} 더 나온다` : "남는 숫자는 없다"}.`,
            `되풀이된 부분의 합은 $${m}${one[0] && one[1] ? "" : "\\times "}${zp(one)}=${zt(G)}$${r ? `이고, 남은 숫자에 대한 합은 $${chain(adds(...rest.map(ip)), zt(R))}$이다.` : "이다."}`,
            `따라서 구하는 값은 $${chain(r ? adds(G, R) : zt(G), zt(v))}$이다.`,
          ],
        };
      },
      check([p, q, N]) {
        const [a, b] = [int(p), int(q)];
        need(a < b);
        let r = a;
        const digits = range(1, int(N)).map(() => {
          const d = Math.floor((r * 10) / b);
          r = (r * 10) % b;
          return d;
        });
        need(!digits.includes(0));
        const L = range(1, 12).find((l) =>
          digits.every((d, j) => j < l || d === digits[j - l]),
        )!;
        return res(
          gs(gadd(...digits.map(iv))),
          gs(gadd(...digits.slice(0, L).map(iv))),
          Math.floor(digits.length / L),
        );
      },
    }),
    spec({
      key: "triangular-exponents",
      format: "단답형",
      difficulty: "심화상",
      title: "지수가 연속한 자연수의 합인 거듭제곱의 합",
      ability: "reasoning",
      plan: "지수를 4로 나눈 나머지가 여덟 항마다 되풀이됨을 밝히고 여덟 항의 합이 0임을 이용한다.",
      why: "지수가 일정하게 커지지 않으므로 되풀이되는 간격이 $8$임을 스스로 찾아 증명해야 한다.",
      concepts: [1, 3],
      pre: [EXP_ADD, ADD],
      prompt: `$i+i^{1+2}+i^{1+2+3}+\\cdots+i^{1+2+3+\\cdots+@}$의 값을 구하시오.`,
      args: [[43], [52], [61], [25], [78]] as [N: number][],
      make(N: number) {
        const T = (k: number) => (k * (k + 1)) / 2;
        const [q, r] = [Math.floor(N / 8), N % 8];
        const eight = range(1, 8).map((k) => ip(T(k)));
        const rest = eight.slice(0, r);
        const v = total(rest);
        return {
          branch: v[1] ? "합이 허수" : "합이 실수",
          slots: [N],
          answer: `$${zt(v)}$`,
          steps: [
            `$k$번째 항의 지수는 $1$부터 $k$까지의 자연수의 합이다. 처음 여덟 항의 지수는 ${list(range(1, 8).map(T))}이고, 이를 $4$로 나눈 나머지에 따라 항의 값은 차례로 ${list(eight.map(zt))}이다.`,
            `$(k+8)$번째 항의 지수는 $k$번째 항의 지수에 $(k+1)+(k+2)+\\cdots+(k+8)=8k+36$을 더한 수이다. $8k+36=4(2k+9)$는 $4$의 배수이므로 두 항의 값은 같다. 따라서 여덟 항마다 같은 값이 되풀이된다.`,
            `처음 여덟 항의 합은 $${adds(...eight)}=0$이므로 연속한 여덟 항씩의 합은 모두 $0$이다.`,
            `$${N}=8\\times ${q}+${r}$이므로 앞에서부터 여덟 항씩 묶으면 $${r}$개의 항이 남고, 그 값은 처음 $${r}$개의 항의 값과 같다.`,
            `그러므로 구하는 값은 $${chain(adds(...rest), zt(v))}$이다.`,
          ],
        };
      },
      check([N]) {
        let e = 0;
        const v = gadd(...range(1, int(N)).map((k) => iv((e += k))));
        const m = int(N);
        return res(gs(v), eq(`${m}`, m), m % 8);
      },
    }),
    spec({
      key: "two-exponents-from-given-product",
      format: "서술형",
      difficulty: "심화상",
      title: "서로 켤레인 두 수의 거듭제곱의 곱으로 정하는 두 지수",
      ability: "problem_solving",
      plan: "켤레복소수를 곱하여 두 지수의 합을 구하고 두 지수의 차의 부호로 경우를 나누어 나머지를 따진다.",
      why: "크기에서 지수의 합을 얻고 남은 조건을 지수의 차에 대한 나머지로 바꾸어 모든 경우를 찾아야 한다.",
      concepts: [4, 1],
      pre: [CONJ_REAL, EXP_ADD],
      prompt: `두 자연수 $m$, $n$에 대하여 $(1+i)^m(1-i)^n=@$이다. 순서쌍 $(m, n)$을 모두 구하고, 그 과정을 서술하시오.`,
      args: [
        [6, 0],
        [5, 2],
        [5, 1],
        [7, 3],
        [7, 0],
      ] as [s: number, t: number][],
      make(s: number, t: number) {
        const V = zmul(real(2 ** s), ip(t));
        const ds = range(0, s - 1).filter((d) => mod(d) === t);
        const es = range(1, s - 1).filter((e) => mod(-e) === t);
        const pairs = [
          ...ds.map((d) => [s + d, s - d]),
          ...es.map((e) => [s - e, s + e]),
        ];
        const sq2 = size(V);
        return {
          branch: V[1] ? "주어진 곱이 순허수" : "주어진 곱이 실수",
          slots: [zt(V)],
          answer: pairs.map((p) => `$${pt(...p)}$`).join(", "),
          steps: [
            `좌변의 켤레복소수는 $(1-i)^m(1+i)^n$이다. $(1+i)(1-i)=2$이므로 좌변과 그 켤레복소수의 곱은 $2^m\\times 2^n=2^{m+n}$이다.`,
            [
              `우변 $${zt(V)}$와 그 켤레복소수의 곱은 $${zp(V)}\\times ${zp(flip(V))}=${sq2}=2^{${2 * s}}$이다. 따라서 $m+n=${2 * s}$이다.`,
              `양변에 켤레복소수를 곱해야 함을 알았다.`,
              `$(1+i)^2=2i$, $(1-i)^2=-2i$를 이용하여 계수의 크기를 견주어도 된다.`,
              `지수의 합을 $${s}$로 구했다.`,
            ],
            `두 지수의 합이 짝수이므로 그 차도 짝수이다. $m$이 $n$ 이상이면 $0$ 이상의 정수 $d$에 대하여 $m-n=2d$라 할 수 있고, 좌변은 $2^n(1+i)^{2d}=2^n(2i)^d=2^{n+d}\\times i^d=${2 ** s}i^d$이다.`,
            [
              `$${2 ** s}i^d=${zt(V)}$에서 $i^d=${it(t)}$이다. $m=${s}+d$, $n=${s}-d$이고 $n$은 자연수이므로 $d$는 $${s - 1}$ 이하이다. 따라서 ${ds.map((d) => `$d=${d}$`).join(" 또는 ")}이다.`,
              `$i^d$의 값을 바르게 정했다.`,
              `$d$에 $0$부터 차례로 수를 넣어 확인해도 된다.`,
              `$n$이 자연수이어야 하는 조건을 빠뜨렸다.`,
            ],
            [
              `$m$이 $n$보다 작으면 자연수 $e$에 대하여 $n-m=2e$이고, 같은 방법으로 좌변은 $${2 ** s}(-i)^e$이다. $(-i)^e=${it(t)}$이고 $e$는 $${s - 1}$ 이하이므로 ${es.map((e) => `$e=${e}$`).join(" 또는 ")}이다.`,
              `$m$이 $n$보다 작은 경우를 따로 살폈다.`,
              `좌변의 켤레복소수를 이용하여 앞의 경우로 바꾸어도 된다.`,
              `$m$이 $n$보다 작은 경우를 살피지 않았다.`,
            ],
            `그러므로 구하는 순서쌍은 ${pairs.map((p) => `$${pt(...p)}$`).join(", ")}이다.`,
          ],
        };
      },
      check([t]) {
        const V = gi(t);
        const hit = range(1, 24).flatMap((m) =>
          range(1, 24)
            .filter((n) => gsame(gmul(gpow([1, 1], m), gpow([1, -1], n)), V))
            .map((n) => [m, n] as const),
        );
        need(hit.length > 0);
        const up = hit.filter(([m, n]) => m >= n);
        const down = hit.filter(([m, n]) => m < n);
        return res(
          hit.map(([m, n]) => `$(${m}, ${n})$`).join(", "),
          eq("m+n", hit[0][0] + hit[0][1]),
          up.map(([m, n]) => eq("d", (m - n) / 2)),
          down.map(([m, n]) => eq("e", (n - m) / 2)),
        );
      },
    }),
    spec({
      key: "weighted-sum-of-power-sums",
      format: "서술형",
      difficulty: "심화상",
      title: "거듭제곱의 합을 다시 차례를 곱하여 더하기",
      ability: "reasoning",
      plan: "공비가 되는 거듭제곱을 한 문자로 놓아 합이 0인 경우를 증명하고 4의 배수인 항만 더한다.",
      why: "지수의 나머지에 따라 안쪽의 합이 대부분 $0$이 됨을 문자로 증명해야 바깥쪽의 합을 구할 수 있다.",
      concepts: [3, 1],
      pre: [EXP_MUL, COMMON],
      prompt: `자연수 $n$에 대하여 $f(n)=i^n+i^{2n}+i^{3n}+\\cdots+i^{@n}$이라 한다. $n$이 $4$의 배수일 때와 $4$의 배수가 아닐 때의 $f(n)$의 값을 각각 구하고, $f(1)+2f(2)+3f(3)+\\cdots+@f(@)$의 값을 구하시오.`,
      args: [
        [8, 50],
        [12, 35],
        [20, 43],
        [16, 61],
        [24, 30],
      ] as [M: number, N: number][],
      make(M: number, N: number) {
        const q = Math.floor(N / 4);
        const S = q * (q + 1) * 2;
        return {
          branch: q % 2 ? "4의 배수의 개수가 홀수" : "4의 배수의 개수가 짝수",
          slots: [M, N, N],
          answer: `$n$이 $4$의 배수일 때 $${M}$, $4$의 배수가 아닐 때 $0$, 구하는 합 $${M * S}$`,
          steps: [
            `$i^n=x$라 하면 $i^{2n}=x^2$, $i^{3n}=x^3$과 같이 쓸 수 있으므로 $f(n)=x+x^2+x^3+\\cdots+x^{${M}}$이다. 또 $x^4=(i^4)^n=1$이다.`,
            [
              `$n$이 $4$의 배수이면 $x=1$이므로 $${M}$개의 항이 모두 $1$이고 $f(n)=${M}$이다.`,
              `$n$이 $4$의 배수일 때 각 항이 $1$임을 알았다.`,
              `$n=4$를 넣어 구하고 지수가 $4$씩 커져도 값이 같음을 밝혀도 된다.`,
              `항의 수를 잘못 세었다.`,
            ],
            [
              `$n$이 $4$의 배수가 아니면 $x$는 $1$이 아니다. $(x-1)(x+x^2+x^3+x^4)=x^5-x=x(x^4-1)=0$이고 $x-1$은 $0$이 아니므로 $x+x^2+x^3+x^4=0$이다. 항의 수 $${M}$은 $4$의 배수이고 네 항씩 묶은 합이 모두 $0$이므로 $f(n)=0$이다.`,
              `네 항의 합이 $0$임을 이용해야 함을 알았다.`,
              `$x$가 $i$, $-1$, $-i$인 세 경우를 각각 계산해도 된다.`,
              `$x=-1$인 경우를 살피지 않았다.`,
            ],
            `따라서 구하는 합에서는 $n$이 $4$의 배수인 항만 남는다. $${N}$ 이하의 $4$의 배수는 $4$, $8$, …, $${4 * q}$의 $${q}$개이다.`,
            [
              `이 수들의 합은 $4+8+\\cdots+${4 * q}=4\\times \\dfrac{${q}\\times ${q + 1}}{2}=${S}$이다.`,
              `$4$의 배수만 더해야 함을 알았다.`,
              `앞과 뒤에서 하나씩 짝지어 더해도 된다.`,
              `$4$의 배수의 개수만 구하고 그 수를 곱하지 않았다.`,
            ],
            `그러므로 구하는 값은 $${M}\\times ${S}=${M * S}$이다.`,
          ],
        };
      },
      check([a, b, c]) {
        const [M, N] = [int(a), int(b)];
        need(int(c) === N && M % 4 === 0);
        const f = (n: number) => gadd(...range(1, M).map((j) => iv(j * n)));
        const four = range(1, N).filter((n) => n % 4 === 0);
        need(
          range(1, N).every((n) => gsame(f(n), n % 4 === 0 ? [M, 0] : [0, 0])),
        );
        const v = gadd(...range(1, N).map((n) => times(n, f(n))));
        need(v[1] === 0);
        return res(
          `$n$이 $4$의 배수일 때 $${f(4)[0]}$, $4$의 배수가 아닐 때 $${f(1)[0]}$, 구하는 합 $${v[0]}$`,
          eq("f(n)", f(4)[0]),
          eq("f(n)", f(1)[0]),
          four.reduce((p, q) => p + q, 0),
        );
      },
    }),
  ],
};
