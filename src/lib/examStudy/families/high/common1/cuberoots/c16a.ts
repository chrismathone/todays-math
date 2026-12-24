/**
 * HC10216 삼차방정식의 근의 조건 — 기본.
 *
 * 인수정리로 «일차식 × 이차식»으로 고친 뒤, 근의 조건을 이차식의 판별식 · 이차식에 일차식의 근을 넣은 값 ·
 * 이차식의 두 근으로 바꾼다. 삼차식의 판별식, 미분, 삼차방정식의 근과 계수의 관계(HC10217)는 쓰지 않는다.
 */
import { need, res } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { row, rows } from "../counting/kit";
import { strictPlaced } from "../cubics/kit";
import {
  atK,
  discZeros,
  fixedRoot,
  fixedRoots,
  integerRoots,
  kindAt,
  multiplicity,
  n,
  rat,
  rationalRoots,
  scanK,
  sideOf,
} from "./check";
import {
  PRE,
  ints,
  kdeflate,
  kevalT,
  kexpand,
  kpoly,
  lin,
  sgn,
  sumT,
  wrap,
  type L,
} from "./kit";

/** 분수도 쓰는 수의 글(수식 안) */
export function fx(v: number): string {
  if (Number.isInteger(v)) return `${v}`;
  for (let d = 2; d <= 60; d++) {
    const u = Math.round(v * d);
    if (Math.abs(u - v * d) < 1e-9)
      return `${u < 0 ? "-" : ""}\\dfrac{${Math.abs(u)}}{${d}}`;
  }
  throw Error(`유리수가 아닙니다. ${v}`);
}
/**
 * 계수에 k가 든 삼차식에서 k의 값에 관계없이 성립하는 근 r을 인수정리로 찾고, 조립제법으로 나눈 몫을 쓴다.
 */
export function kFactor(cs: readonly L[], r: number, name = "P") {
  const q = kdeflate(cs, r);
  return {
    q,
    find: `$${name}(x)=${kpoly(cs)}$라 하면 $${kevalT(cs, r, name)}$이므로 $k$의 값에 관계없이 $x=${r}$는 이 방정식의 근이다.`,
    divide: `인수정리에 의하여 $${name}(x)$는 $${lin(r)}$를 인수로 가지고, 조립제법으로 $${name}(x)$를 $${lin(r)}$로 나누면 몫이 $${kpoly(q)}$이므로 $${name}(x)=${lin(r)}(${kpoly(q)})$이다.`,
  };
}
const ONE: L = [1, 0];
const K: L = [0, 1];

export const basics16: readonly HighSpec[] = [
  /* ── 기본 · 객관식 ── */
  spec({
    key: "sum-of-k-for-double-root-with-two-fixed-roots",
    format: "객관식",
    difficulty: "기본",
    title: "k에 관계없는 두 근을 가진 삼차방정식이 중근을 갖게 하는 상수의 합",
    ability: "understanding",
    plan: "k의 값에 관계없이 근이 되는 수를 인수정리로 찾아 세 일차식의 곱으로 고치고, 남은 근 k가 다른 두 근과 같아지는 경우를 찾는다.",
    why: "인수정리로 세 일차식의 곱으로 고치면, 중근은 남은 근 k가 다른 두 근 가운데 하나와 같을 때만 생긴다는 것을 보면 된다.",
    concepts: [1, 2],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.factor],
    prompt: `삼차방정식 $@=0$이 중근을 갖도록 하는 모든 실수 $k$의 값의 합은?`,
    args: [
      [-6, -2],
      [-5, 2],
      [2, 3],
      [-4, -1],
      [-4, 3],
    ] as [r: number, t: number][],
    make(r: number, t: number) {
      const s = r + t;
      const p = r * t;
      const cs: L[] = [ONE, [-s, -1], [p, s], [0, -p]];
      const { q, find, divide } = kFactor(cs, r);
      return {
        branch:
          r < 0 && t < 0
            ? "두 근이 모두 음수"
            : r < 0
              ? "두 근의 부호가 다름"
              : "두 근이 모두 양수",
        slots: [kpoly(cs)],
        answer: `$${s}$`,
        wrong: strictPlaced(
          s,
          [
            [r, `$k=${r}$인 경우만 찾고 $k=${t}$인 경우를 빠뜨렸다.`],
            [t, `$k=${t}$인 경우만 찾고 $k=${r}$인 경우를 빠뜨렸다.`],
            [p, `두 값의 합 대신 곱 $${r}\\times ${wrap(t)}$를 구했다.`],
            [-s, `$x-k$의 근을 $x=-k$로 보아 $k=${-r}$, $k=${-t}$로 구했다.`],
          ],
          r < 0 && t < 0 ? 0 : r < 0 ? 2 : 3,
        ),
        steps: [
          find,
          divide,
          `몫 $${kpoly(q)}$는 $${lin(t)}(x-k)$로 인수분해되므로 $P(x)=${lin(r)}${lin(t)}(x-k)$이고, 근은 $x=${r}$, $x=${t}$, $x=k$이다.`,
          `$x=${r}$와 $x=${t}$는 서로 다르므로, 중근은 $k$가 이 두 수 가운데 하나와 같을 때만 생긴다. 곧 $k=${r}$ 또는 $k=${t}$이다.`,
          `따라서 구하는 합은 $${r}${sgn(t)}=${s}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const ks = discZeros(f, 1);
      return res(
        ks.reduce((u, w) => u + w, 0),
        fixedRoots(f).map((r) => n(r)),
      );
    },
  }),
  spec({
    key: "constant-and-remaining-root-when-given-root-is-double",
    format: "객관식",
    difficulty: "기본",
    title: "일차식의 근이 중근이 되게 하는 상수와 나머지 한 근",
    ability: "calculation",
    plan: "일차식의 근이 중근이 되려면 이차식도 그 수를 근으로 가져야 한다는 것을 써서 상수를 구하고, 이차식을 인수분해한다.",
    why: "중근이 되려면 그 수가 이차식의 근이기도 해야 한다는 것 하나로 상수를 정하면 된다.",
    concepts: [2],
    pre: [PRE.zeroProduct, PRE.factor],
    prompt: `삼차방정식 $@=0$이 $x=@$를 중근으로 가질 때, 상수 $k$의 값과 나머지 한 근의 합은?`,
    args: [
      [2, 2, 0],
      [-1, 4, 3],
      [3, -2, 0],
      [-2, -6, 3],
      [1, -8, 2],
    ] as [a: number, p: number, place: number][],
    make(a: number, p: number, place: number) {
      const k = -a * a - p * a;
      const r = -p - a;
      const v = k + r;
      const Q: L[] = [ONE, [p, 0], K];
      const half = -p / 2;
      return {
        branch: a > 0 ? "중근이 양수" : "중근이 음수",
        slots: [`${lin(a)}(${kpoly(Q)})`, `${a}`],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          [
            [
              (p * p) / 4 + half,
              `중근을 가지려면 이차방정식의 판별식이 $0$이어야 한다고 보아 $k=${(p * p) / 4}$, 나머지 근을 $x=${half}$로 구했다.`,
            ],
            [
              a * a + p * a + r,
              `$x=${a}$를 넣은 식에서 $k$의 부호를 잘못 옮겨 $k=${a * a + p * a}$로 구하고, 나머지 근은 두 근의 합 $${-p}$에서 $${wrap(a)}$를 빼어 $x=${r}$로 구했다.`,
            ],
            [
              k - p,
              `나머지 한 근을 이차식의 일차항의 계수 $${p}$의 부호를 바꾼 $${-p}$로 보았다.`,
            ],
            [k + a, `나머지 한 근을 중근 $x=${a}$로 보았다.`],
            [k * r, `합 대신 곱 $${k}\\times ${wrap(r)}$를 구했다.`],
          ],
          place,
        ),
        steps: [
          `$x=${a}$가 중근이 되려면 일차식 $${lin(a)}$뿐 아니라 이차식 $${kpoly(Q)}$도 $x=${a}$를 근으로 가져야 한다.`,
          `$x=${a}$를 넣으면 $${a * a}${sgn(p * a)}+k=0$이므로 $k=${k}$이다.`,
          `이때 이차방정식은 $${kpoly([ONE, [p, 0], [k, 0]])}=0$, 곧 $${lin(a)}${lin(r)}=0$이므로 나머지 한 근은 $x=${r}$이다.`,
          `$x=${r}$는 $x=${a}$와 다르므로 $x=${a}$는 삼중근이 아닌 중근이다.`,
          `따라서 구하는 합은 $${k}${sgn(r)}=${v}$이다.`,
        ],
      };
    },
    check([s, at]) {
      const f = sideOf(s);
      const a = Number(at);
      const ks = discZeros(f, 1).filter(
        (k) => multiplicity(atK(f, k), a) === 2,
      );
      const [k] = ks;
      const others = rationalRoots(atK(f, k)).filter((r) => r !== a);
      return res(k + others[0], [n(k)], [n(others[0])]);
    },
  }),
  /* ── 기본 · 단답형 ── */
  spec({
    key: "least-natural-k-for-imaginary-roots-of-expanded-cubic",
    format: "단답형",
    difficulty: "기본",
    title: "인수정리로 고친 삼차방정식이 허근을 갖게 하는 가장 작은 자연수",
    ability: "calculation",
    plan: "k의 값에 관계없이 근이 되는 수를 인수정리로 찾아 일차식과 이차식의 곱으로 고치고, 이차식의 판별식이 음수가 되는 가장 작은 자연수를 찾는다.",
    why: "k에 관계없는 근을 찾아 인수분해하고, 이차식의 판별식이 음수인 조건을 쓰면 된다.",
    concepts: [1, 4],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.disc],
    prompt: `삼차방정식 $@=0$이 허근을 갖도록 하는 자연수 $k$의 최솟값을 구하시오.`,
    args: [
      [2, 3],
      [-1, 5],
      [3, 7],
      [1, 9],
      [-2, 11],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const cs = kexpand(a, [ONE, [b, 0], K]);
      const { q, find, divide } = kFactor(cs, a);
      const v = Math.floor((b * b) / 4) + 1;
      return {
        branch: a > 0 ? "k에 관계없는 근이 양수" : "k에 관계없는 근이 음수",
        slots: [kpoly(cs)],
        answer: `$${v}$`,
        steps: [
          find,
          divide,
          `$x=${a}$는 실근이므로 허근은 이차방정식 $${kpoly(q)}=0$에서 나온다.`,
          `이 이차방정식의 판별식을 $D$라 하면 허근을 가질 조건은 $D=${b}^2-4k<0$, 곧 $k>${fx((b * b) / 4)}$이다.`,
          `따라서 이를 만족시키는 가장 작은 자연수 $k$는 $${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const first = ints(1, 300).find((k) => kindAt(f, k).imaginary)!;
      need(
        ints(first, first + 100).every((k) => kindAt(f, k).imaginary),
        "허근을 갖는 k가 이어지지 않습니다.",
      );
      const edge = discZeros(f, 4)
        .filter((z) => z < first)
        .at(-1)!;
      return res(first, [rat(edge), n(fixedRoot(f))]);
    },
  }),
  spec({
    key: "sum-of-natural-k-for-all-integer-roots-by-square-under-root",
    format: "단답형",
    difficulty: "기본",
    title:
      "인수정리로 고친 삼차방정식의 근이 모두 정수가 되게 하는 자연수의 합",
    ability: "understanding",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 이차식의 두 근을 근의 공식으로 쓰고 근호 안이 0 이상의 제곱수가 되는 자연수를 모두 찾는다.",
    why: "일차식의 근은 이미 정수이므로 이차식의 두 근이 정수가 될 조건, 곧 근호 안이 제곱수일 조건만 보면 된다.",
    concepts: [1, 5],
    pre: [PRE.factorTheorem, PRE.formula],
    prompt: `삼차방정식 $@=0$의 근이 모두 정수가 되도록 하는 모든 자연수 $k$의 값의 합을 구하시오.`,
    args: [
      [3, 2],
      [-2, 3],
      [5, 4],
      [-4, 5],
      [1, 6],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      const cs = kexpand(a, [ONE, [2 * b, 0], K]);
      const { find, divide } = kFactor(cs, a);
      const squares = ints(0, b - 1).map((m) => m * m);
      const ks = squares.map((m) => b * b - m);
      const v = ks.reduce((u, w) => u + w, 0);
      return {
        branch:
          b % 2
            ? "이차식의 일차항의 계수의 반이 홀수"
            : "이차식의 일차항의 계수의 반이 짝수",
        slots: [kpoly(cs)],
        answer: `$${v}$`,
        steps: [
          find,
          divide,
          `$x=${a}$는 정수이므로, 근이 모두 정수가 되려면 이차방정식 $x^2+${2 * b}x+k=0$의 두 근 $x=-${b}\\pm\\sqrt{${b * b}-k}$가 정수이어야 한다.`,
          `$\\sqrt{${b * b}-k}$가 정수이려면 $${b * b}-k$가 $0$ 이상의 제곱수이어야 하고, $k$가 자연수이므로 $${b * b}-k<${b * b}$이다. 따라서 $${b * b}-k$는 ${squares.map((m) => `$${m}$`).join(", ")} 가운데 하나이다.`,
          `그러므로 $k$는 ${ks.map((k) => `$${k}$`).join(", ")}이고, 그 합은 $${sumT(ks)}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const ks = scanK((k) => integerRoots(atK(f, k)) !== null, 1);
      return res(
        ks.reduce((u, w) => u + w, 0),
        [n(fixedRoot(f)), n(Math.max(...ks))],
      );
    },
  }),
  /* ── 기본 · 서술형 ── */
  spec({
    key: "positive-k-and-double-root-when-linear-root-cannot-repeat",
    format: "서술형",
    difficulty: "기본",
    title: "일차식의 근이 중근이 될 수 없을 때 중근을 갖게 하는 양수와 그 중근",
    ability: "reasoning",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 일차식의 근이 이차식의 근이 될 수 없음을 확인하고 이차식의 판별식이 0인 경우를 푼다.",
    why: "중근이 생기는 두 길 가운데 일차식의 근이 이차식의 근이 되는 길은 k가 양수이면 막힌다는 것을 확인해야 한다.",
    concepts: [1, 2],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.disc],
    prompt: `삼차방정식 $@=0$이 중근을 갖도록 하는 양수 $k$의 값과 그 중근을 구하고, 그 과정을 서술하시오.`,
    args: [
      [2, 3],
      [1, 2],
      [3, 4],
      [1, 5],
      [2, 1],
    ] as [a: number, s: number][],
    make(a: number, s: number) {
      const c = s * s;
      const cs = kexpand(a, [ONE, K, [c, 0]]);
      const { find, divide } = kFactor(cs, a);
      const shared = -(a * a + c) / a;
      return {
        branch:
          a > s ? "일차식의 근이 중근보다 멀리" : "일차식의 근이 중근 가까이",
        slots: [kpoly(cs)],
        answer: `$k=${2 * s}$, $x=${-s}$`,
        steps: [
          ...rows(
            row(
              `${find} ${divide}`,
              `$k$에 관계없는 근을 찾았으나 몫의 이차식을 바르게 구하지 못했다.`,
              [
                `$k$에 대하여 정리하면 $P(x)=${kpoly(kexpand(a, [ONE, [0, 0], [c, 0]]))}+kx${lin(a)}$이고, 앞의 식이 $${lin(a)}(x^2+${c})$이므로 $P(x)=${lin(a)}(x^2+kx+${c})$이다.`,
                `x^2+kx+${c}`,
              ],
              [
                `몫의 일차항의 부호를 잘못 써서 $x^2-kx+${c}$로 구하고, 중근을 $x=${s}$로 구했다.`,
                `x^2-kx+${c}`,
              ],
              `x^2+kx+${c}`,
            ),
            row(
              `$x=${a}$가 이차방정식 $x^2+kx+${c}=0$의 근이면 $${a * a}+${a === 1 ? "" : a}k+${c}=0$에서 $k=${fx(shared)}$로 양수가 아니다. 따라서 $k$가 양수일 때 $x=${a}$는 중근이 될 수 없다.`,
              `$x=${a}$를 이차식에 넣어 보았으나 그 경우를 버리는 까닭을 밝히지 못했다.`,
              [
                `$k>0$이면 $x=${a}$를 넣은 값 $${a * a + c}+${a === 1 ? "" : a}k$는 항상 양수이므로 $x=${a}$는 이차방정식의 근이 아니고 중근이 될 수 없다.`,
                "버림",
              ],
              [
                `$k$가 양수라는 조건을 확인하지 않고 $k=${fx(shared)}$까지 답에 넣었다.`,
                "넣음",
              ],
              "버림",
            ),
            row(
              `그러므로 이차방정식 $x^2+kx+${c}=0$이 중근을 가져야 한다. 판별식을 $D$라 하면 $D=k^2-${4 * c}=0$이고 $k>0$이므로 $k=${2 * s}$이다. 이때 $x^2+${2 * s}x+${c}=(x+${s})^2$이므로 중근은 $x=${-s}$이다.`,
              `판별식이 $0$이어야 함을 썼으나 $k$의 값이나 중근을 바르게 구하지 못했다.`,
              [
                `$x^2+kx+${c}$가 완전제곱식이 되어야 하고 $k>0$이므로 $x^2+kx+${c}=(x+${s})^2$, 곧 $k=${2 * s}$이고 중근은 $x=${-s}$이다.`,
                2 * s,
              ],
              [`판별식을 $k^2-${c}=0$으로 계산하여 $k=${s}$로 구했다.`, s],
              2 * s,
            ),
          ),
          `이때 $P(x)=${lin(a)}(x+${s})^2$이고, $x=${-s}$는 $x=${a}$와 다르므로 $x=${-s}$는 삼중근이 아닌 중근이다.`,
          `따라서 $k=${2 * s}$이고, 그 중근은 $x=${-s}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const a = fixedRoot(f);
      const zeros = discZeros(f, 12, 60);
      const [k] = zeros.filter((z) => z > 0);
      const g = atK(f, k);
      const [twice] = rationalRoots(g).filter((r) => multiplicity(g, r) === 2);
      const shared = zeros.find((z) => multiplicity(atK(f, z), a) >= 2)!;
      return res(`$k=${k}$, $x=${twice}$`, [n(a)], [rat(shared)], [n(k)]);
    },
  }),
  spec({
    key: "sum-of-natural-k-for-all-integer-roots-by-divisor-pairs",
    format: "서술형",
    difficulty: "기본",
    title: "상수항의 약수의 짝으로 정하는 근이 모두 정수가 되게 하는 자연수",
    ability: "problem_solving",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 이차식의 두 정수인 근의 합과 곱을 이차방정식의 근과 계수의 관계로 쓰고 곱이 상수항이 되는 정수의 짝을 모두 찾는다.",
    why: "이차식의 두 근이 정수라는 조건을 «곱이 상수항인 정수의 짝»으로 바꾸고, k가 자연수라는 조건으로 짝을 고르면 된다.",
    concepts: [1, 5],
    pre: [PRE.factorTheorem, PRE.vieta, PRE.divisor],
    prompt: `삼차방정식 $@=0$의 근이 모두 정수가 되도록 하는 모든 자연수 $k$의 값의 합을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 12],
      [-2, 18],
      [3, 20],
      [-1, 16],
      [2, 30],
    ] as [a: number, c: number][],
    make(a: number, c: number) {
      const cs = kexpand(a, [ONE, [0, -1], [c, 0]]);
      const { find, divide } = kFactor(cs, a);
      const pairs = ints(1, c)
        .filter((d) => c % d === 0 && d * d <= c)
        .map((d) => [d, c / d] as const);
      const ks = pairs.map(([d, e]) => d + e);
      const v = ks.reduce((u, w) => u + w, 0);
      const root = Math.sqrt(c);
      const twice = 2 * v - (Number.isInteger(root) ? 2 * root : 0);
      return {
        branch: Number.isInteger(root)
          ? "상수항이 제곱수"
          : "상수항이 제곱수가 아님",
        slots: [kpoly(cs)],
        answer: `$${v}$`,
        steps: [
          ...rows(
            row(
              `${find} ${divide}`,
              `$k$에 관계없는 근을 찾았으나 몫의 이차식을 바르게 구하지 못했다.`,
              [
                `$k$에 대하여 정리하면 $P(x)=${kpoly(kexpand(a, [ONE, [0, 0], [c, 0]]))}-kx${lin(a)}$이고, 앞의 식이 $${lin(a)}(x^2+${c})$이므로 $P(x)=${lin(a)}(x^2-kx+${c})$이다.`,
                `x^2-kx+${c}`,
              ],
              [
                `몫의 상수항의 부호를 잘못 써서 $x^2-kx-${c}$로 구했다.`,
                `x^2-kx-${c}`,
              ],
              `x^2-kx+${c}`,
            ),
            row(
              `$x=${a}$는 정수이므로, 이차방정식 $x^2-kx+${c}=0$의 두 근 $p$, $q$가 정수이면 된다. 이차방정식의 근과 계수의 관계에서 $p+q=k$, $pq=${c}$이고, $pq>0$, $p+q>0$이므로 $p$, $q$는 모두 양의 정수이다.`,
              `두 근의 합과 곱을 썼으나 두 근이 양수라는 것을 밝히지 못했다.`,
              [
                `두 정수인 근을 $p$, $q$라 하면 $x^2-kx+${c}=(x-p)(x-q)$이므로 계수를 비교하여 $p+q=k$, $pq=${c}$이고, $pq>0$, $p+q>0$이므로 $p$, $q$는 모두 양의 정수이다.`,
                "양수",
              ],
              [
                `$pq=${c}$에서 음의 정수의 짝까지 넣어 음수인 $k$도 셌다.`,
                "음수 포함",
              ],
              "양수",
            ),
            row(
              `곱이 $${c}$인 양의 정수의 짝 $(p, q)$ $(p\\le q)$는 ${pairs.map(([d, e]) => `$(${d}, ${e})$`).join(", ")}이므로 $k=p+q$는 ${ks.map((k) => `$${k}$`).join(", ")}이다.`,
              `짝을 찾았으나 빠뜨리거나 $k$의 값을 잘못 구했다.`,
              [
                `$${c}$의 약수 $p$를 작은 것부터 넣어 $q=\\dfrac{${c}}{p}$를 구하면 $p\\le q$인 짝에서 $k=p+q$는 ${ks.map((k) => `$${k}$`).join(", ")}이다.`,
                v,
              ],
              [
                `$p$와 $q$를 바꾼 짝도 다른 $k$로 보아 같은 값을 두 번씩 더해 합을 $${twice}$로 구했다.`,
                twice,
              ],
              v,
            ),
          ),
          `이 $k$의 값마다 $x^2-kx+${c}=(x-p)(x-q)$이므로 세 근 $x=${a}$, $x=p$, $x=q$가 모두 정수이다.`,
          `따라서 구하는 합은 $${sumT(ks)}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const a = fixedRoot(f);
      const ks = scanK((k) => integerRoots(atK(f, k)) !== null, 1);
      const rest = [...integerRoots(atK(f, ks[0]))!];
      rest.splice(rest.indexOf(a), 1);
      return res(
        ks.reduce((u, w) => u + w, 0),
        [n(a)],
        [n(rest[0] * rest[1])],
        [n(Math.max(...ks))],
      );
    },
  }),
];
