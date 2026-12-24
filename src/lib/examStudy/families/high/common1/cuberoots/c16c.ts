/**
 * HC10216 삼차방정식의 근의 조건 — 심화하. 조건의 해석이나 경우 나누기가 둘 이상이다.
 */
import { coef, E, res, val } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { row, rows } from "../counting/kit";
import { strictPlaced } from "../cubics/kit";
import { fx, kFactor } from "./c16a";
import {
  atK,
  fixedRoot,
  quotientBy,
  integerRoots,
  kindAt,
  kindAtAny,
  n,
  rat,
  scanK,
  sideOf,
} from "./check";
import { PRE, ints, kexpand, kpoly, lin, sgn, wrap, type L } from "./kit";

const ONE: L = [1, 0];
const K: L = [0, 1];

export const lower16: readonly HighSpec[] = [
  /* ── 심화하 · 객관식 ── */
  spec({
    key: "sum-of-k-for-exactly-two-distinct-real-roots-with-k-in-linear-term",
    format: "객관식",
    difficulty: "심화하",
    title:
      "일차항의 계수에 문자가 든 삼차방정식이 서로 다른 두 실근만 갖게 하는 상수의 곱",
    ability: "reasoning",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 서로 다른 실근이 둘뿐인 경우를 이차식이 중근을 갖는 경우와 일차식의 근을 근으로 갖는 경우로 나누고, 판별식이 k의 제곱으로 나오는 것까지 따져 k의 값을 모두 모은다.",
    why: "서로 다른 실근이 둘뿐인 경우를 둘로 나누어야 하고, 판별식이 0인 경우에서 k가 두 값으로 나오는 것과 각 경우의 중근이 일차식의 근과 다른지를 확인해야 한다.",
    concepts: [1, 2],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.disc],
    prompt: `삼차방정식 $@=0$이 서로 다른 두 실근만을 갖도록 하는 모든 실수 $k$의 값의 곱은?`,
    args: [
      [1, 6, 4],
      [2, 4, 3],
      [-1, 3, 0],
      [4, 6, 4],
      [-4, 2, 1],
    ] as [a: number, s: number, place: number][],
    make(a: number, s: number, place: number) {
      const c = s * s;
      const shared = -(a * a + c) / a;
      const other = c / a;
      const cs = kexpand(a, [ONE, K, [c, 0]]);
      const { find, divide } = kFactor(cs, a);
      const v = -4 * c * shared;
      return {
        branch: a > 0 ? "일차식의 근이 양수" : "일차식의 근이 음수",
        slots: [kpoly(cs)],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          [
            [
              -4 * c,
              `이차방정식이 중근을 갖는 경우만 보아 $k=${2 * s}$, $k=${-2 * s}$만 곱했다.`,
            ],
            [
              -2 * s * shared,
              `판별식이 $0$인 경우에서 $k=${2 * s}$를 빠뜨리고 $${-2 * s}$와 $${shared}$만 곱했다.`,
            ],
            [
              2 * s * shared,
              `판별식이 $0$인 경우에서 $k=${-2 * s}$를 빠뜨리고 $${2 * s}$와 $${shared}$만 곱했다.`,
            ],
            [
              -v,
              `$x=${a}$를 넣은 식에서 $k$의 부호를 잘못 옮겨 $k=${-shared}$로 구했다.`,
            ],
            [shared, `$k$의 값의 곱 대신 합을 구했다.`],
            [
              4 * v,
              `판별식을 $\\left(\\dfrac{k}{2}\\right)^2-${4 * c}=0$으로 써서 $k=${4 * s}$, $k=${-4 * s}$로 구하고 $${shared}$와 곱했다.`,
            ],
            [
              v / 4,
              `$\\dfrac{D}{4}=\\left(\\dfrac{k}{2}\\right)^2-${c}$를 $k^2-${c}$로 써서 $k=${s}$, $k=${-s}$로 구하고 $${shared}$와 곱했다.`,
            ],
          ],
          place,
        ),
        steps: [
          find,
          divide,
          `$x=${a}$는 실근이므로, 서로 다른 실근이 둘뿐인 것은 이차방정식 $x^2+kx+${c}=0$이 $x=${a}$가 아닌 중근을 갖거나, $x=${a}$와 그와 다른 근을 가질 때이다.`,
          `이차방정식의 판별식을 $D$라 하면 $D=k^2-${4 * c}=0$에서 $k=${2 * s}$ 또는 $k=${-2 * s}$이고, 이때 중근은 각각 $x=${-s}$, $x=${s}$로 모두 $${a}$와 다르다.`,
          `$x=${a}$가 이차방정식의 근이면 $${a * a}${sgn(a)}k+${c}=0$에서 $k=${shared}$이고, 이때 $x^2${sgn(shared)}x+${c}=${lin(a)}${lin(other)}$이므로 다른 근 $x=${other}$는 $${a}$와 다르다.`,
          `따라서 $k$의 값은 $${2 * s}$, $${-2 * s}$, $${shared}$이고, 그 곱은 $${2 * s}\\times(${-2 * s})\\times${wrap(shared)}=${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const ks = ints(-200, 200).filter((k) => kindAt(f, k).distinct === 2);
      return res(
        ks.reduce((u, w) => u * w, 1),
        [n(fixedRoot(f)), n(Math.max(...ks))],
      );
    },
  }),
  spec({
    key: "sum-of-integer-k-for-three-distinct-integer-roots-by-signed-divisor-pairs",
    format: "객관식",
    difficulty: "심화하",
    title: "서로 다른 세 정수근을 갖게 하는 정수의 제곱의 합",
    ability: "problem_solving",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 이차식의 두 정수인 근의 곱이 상수항인 것을 써서 음수까지 포함한 짝을 모두 늘어놓고, 같은 수의 짝과 일차식의 근이 든 짝을 뺀 뒤 k의 제곱을 더한다.",
    why: "k가 정수이므로 음의 정수의 짝까지 세어야 하고, «서로 다른 세 근»에서 같은 두 수의 짝과 일차식의 근이 든 짝을 함께 빼야 한다.",
    concepts: [1, 5],
    pre: [PRE.factorTheorem, PRE.vieta, PRE.divisor],
    prompt: `삼차방정식 $@=0$이 서로 다른 세 정수인 근을 갖도록 하는 모든 정수 $k$에 대하여 $k^2$의 값의 합은?`,
    args: [
      [2, 12, 4],
      [-3, 12, 1],
      [4, 24, 2],
      [-2, 20, 4],
      [3, 18, 3],
    ] as [a: number, c: number, place: number][],
    make(a: number, c: number, place: number) {
      const cs = kexpand(a, [ONE, [0, -1], [c, 0]]);
      const { find, divide } = kFactor(cs, a);
      const pos = ints(1, c)
        .filter((d) => c % d === 0 && d * d < c)
        .map((d) => [d, c / d] as const);
      const all = [...pos, ...pos.map(([d, e]) => [-e, -d] as const)];
      const out = all.find(([d, e]) => d === a || e === a)!;
      const valid = all.filter((p) => p !== out);
      const t = a + c / a;
      const S2 = pos.reduce((u, [d, e]) => u + (d + e) ** 2, 0);
      const v = 2 * S2 - t * t;
      const square = Number.isInteger(Math.sqrt(c));
      const list = (ps: readonly (readonly [number, number])[]) =>
        ps.map(([d, e]) => `$(${d}, ${e})$`).join(", ");
      return {
        branch: a > 0 ? "일차식의 근이 양수" : "일차식의 근이 음수",
        slots: [kpoly(cs)],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          [
            [
              2 * S2,
              `$x=${a}$가 든 짝 $(${out[0]}, ${out[1]})$을 빼지 않았다.`,
            ],
            [
              2 * S2 + t * t,
              `서로 다른 두 정수의 짝을 모두 쓴 제곱의 합 $${2 * S2}$에서 $x=${a}$가 든 짝의 $k^2=${t * t}$을 빼는 대신 더했다.`,
            ],
            [
              a > 0 ? S2 - t * t : S2,
              `$k$가 양수인 경우만 보아 음의 정수의 짝을 빠뜨렸다.`,
            ],
            [
              a < 0 ? S2 - t * t : S2,
              `$k$가 음수인 경우만 보아 양의 정수의 짝을 빠뜨렸다.`,
            ],
            [t * t, `$k$의 값의 합 $${-t}$을 구하여 제곱했다.`],
            [
              2 * v,
              `짝 $(p, q)$와 순서를 바꾼 $(q, p)$를 따로 세어 같은 $k$를 두 번씩 더했다.`,
            ],
            [
              2 * S2 - 2 * t * t,
              `$x=${a}$가 든 짝 $(${out[0]}, ${out[1]})$을 빼면서 부호만 다른 짝 $(${-out[1]}, ${-out[0]})$까지 함께 뺐다.`,
            ],
          ],
          place,
        ),
        steps: [
          find,
          divide,
          `$x=${a}$는 정수이므로, 이차방정식 $x^2-kx+${c}=0$의 두 근 $p$, $q$가 정수이면 된다. 이차방정식의 근과 계수의 관계에서 $p+q=k$, $pq=${c}$이다.`,
          `곱이 $${c}$인 서로 다른 두 정수의 짝 $(p, q)$ $(p<q)$는 ${list(all)}이다.${square ? ` 같은 두 수의 짝은 중근이 되므로 넣지 않았다.` : ""} 세 근이 서로 다르려면 $${a}$가 든 짝 $(${out[0]}, ${out[1]})$도 빼야 한다.`,
          `따라서 $k=p+q$는 ${valid.map(([d, e]) => `$${d + e}$`).join(", ")}이다. 음의 정수의 짝에서 나온 $k$는 양의 정수의 짝에서 나온 $k$와 부호만 다르므로 $k^2$은 같다.`,
          `그러므로 $k^2$의 값의 합은 $2\\times ${S2}-${t * t}=${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const ks = ints(-200, 200).filter((k) => {
        const r = integerRoots(atK(f, k));
        return r !== null && new Set(r).size === 3;
      });
      return res(
        ks.reduce((u, w) => u + w * w, 0),
        [n(fixedRoot(f)), n(Math.max(...ks))],
      );
    },
  }),
  /* ── 심화하 · 단답형 ── */
  spec({
    key: "sum-of-distinct-real-root-counts-over-natural-k",
    format: "단답형",
    difficulty: "심화하",
    title: "자연수마다 센 서로 다른 실근의 개수의 합",
    ability: "understanding",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 이차식의 판별식의 부호로 k의 범위를 셋으로 나누고, 판별식이 양수인 범위에서 일차식의 근이 이차식의 근이 되는 k를 따로 센다.",
    why: "판별식의 부호로 나눈 세 범위마다 서로 다른 실근의 개수가 다르고, 판별식이 양수인 범위 안에서도 일차식의 근과 겹치는 k 하나는 개수가 줄어든다.",
    concepts: [1, 2, 3],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.disc],
    prompt: `자연수 $k$에 대하여 삼차방정식 $@=0$의 서로 다른 실근의 개수를 $N(k)$라 할 때, $N(1)+N(2)+N(3)+\\cdots+N(@)$의 값을 구하시오.`,
    args: [
      [1, 2, 10],
      [1, 4, 20],
      [2, 5, 30],
      [4, 6, 40],
      [5, 4, 25],
    ] as [a: number, b: number, M: number][],
    make(a: number, b: number, M: number) {
      const v2 = b * b;
      const shared = 2 * a * b - a * a;
      const cs = kexpand(a, [ONE, [-2 * b, 0], K]);
      const { find, divide } = kFactor(cs, a);
      const v = 3 * (v2 - 1) - 1 + 2 + (M - v2);
      return {
        branch:
          a < b
            ? "일차식의 근이 꼭짓점의 왼쪽"
            : "일차식의 근이 꼭짓점의 오른쪽",
        slots: [kpoly(cs), `${M}`],
        answer: `$${v}$`,
        steps: [
          find,
          divide,
          `이차방정식 $x^2-${2 * b}x+k=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=${v2}-k$이다. $k<${v2}$이면 서로 다른 두 실근을 갖는다. $x=${a}$가 그 근이 되는 것은 $${a * a}${sgn(-2 * a * b)}+k=0$, 곧 $k=${shared}$일 때이고, 이때 근은 $x=${a}$, $x=${2 * b - a}$의 둘뿐이므로 $N(${shared})=2$이다. 나머지 $${v2 - 2}$개의 $k$에서는 $N(k)=3$이다.`,
          `$k=${v2}$이면 이차방정식은 중근 $x=${b}$를 갖고, $${b}$는 $${a}$와 다르므로 $N(${v2})=2$이다. $k>${v2}$이면 이차방정식은 허근을 가지므로 $N(k)=1$이고, $k=${v2 + 1}$부터 $k=${M}$까지 $${M - v2}$개이다.`,
          `따라서 구하는 값은 $3\\times ${v2 - 2}+2+2+1\\times ${M - v2}=${v}$이다.`,
        ],
      };
    },
    check([s, M]) {
      const f = sideOf(s);
      const total = ints(1, Number(M)).reduce(
        (u, k) => u + kindAt(f, k).distinct,
        0,
      );
      return res(total, [n(fixedRoot(f))]);
    },
  }),
  spec({
    key: "integer-k-for-only-one-distinct-real-root-including-triple-root",
    format: "단답형",
    difficulty: "심화하",
    title: "서로 다른 실근이 하나뿐이도록 하는 정수의 개수",
    ability: "calculation",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 이차식이 허근을 갖는 정수 k를 세고, 판별식이 0이 되는 k가 정수인지, 그때의 중근이 일차식의 근과 같아 삼중근이 되는지를 따져 더하거나 뺀다.",
    why: "판별식이 음수인 범위에 더해, 판별식이 0인 값이 정수인지와 그때 서로 다른 실근이 하나인지 둘인지를 각각 넣어 보아 가려야 한다.",
    concepts: [2, 4],
    pre: [PRE.factorTheorem, PRE.disc, PRE.cubeFormula],
    prompt: `삼차방정식 $@=0$의 서로 다른 실근이 한 개뿐이도록 하는 정수 $k$의 개수를 구하시오.`,
    args: [
      [-2, 4],
      [5, 25],
      [1, 9],
      [3, 4],
      [-4, 10],
    ] as [a: number, c: number][],
    make(a: number, c: number) {
      const cs = kexpand(a, [ONE, K, [c, 0]]);
      const { find, divide } = kFactor(cs, a);
      const s = Math.sqrt(c);
      const square = Number.isInteger(s);
      const triple = c === a * a;
      const m = Math.floor(Math.sqrt(4 * c - 1));
      const inner = 2 * m + 1;
      const v = inner + (triple ? 1 : 0);
      const edge = square
        ? triple
          ? `$D=0$이면 $k=${-2 * a}$ 또는 $k=${2 * a}$이다. $k=${-2 * a}$이면 $x^2${sgn(-2 * a)}x+${c}=(x${sgn(-a)})^2$이므로 $x=${a}$는 삼중근이고 서로 다른 실근은 하나뿐이다. $k=${2 * a}$이면 $x^2${sgn(2 * a)}x+${c}=(x${sgn(a)})^2$이므로 서로 다른 실근은 $x=${a}$, $x=${-a}$의 둘이다.`
          : `$D=0$이면 $k=${-2 * s}$ 또는 $k=${2 * s}$이다. 이때 이차방정식의 중근은 각각 $x=${s}$, $x=${-s}$이고 둘 다 $${a}$와 다르므로, 서로 다른 실근은 중근과 $x=${a}$의 둘이다. 그러므로 이 두 값은 빼야 한다.`
        : `$D=0$이면 $k^2=${4 * c}$인데 $${4 * c}$은 제곱수가 아니므로 이를 만족시키는 정수 $k$는 없다.`;
      return {
        branch: triple
          ? "판별식이 0인 값 하나가 삼중근"
          : square
            ? "판별식이 0인 값의 중근이 일차식의 근과 다름"
            : "판별식이 0인 정수가 없음",
        slots: [kpoly(cs)],
        answer: `$${v}$`,
        steps: [
          find,
          divide,
          `이차방정식 $x^2+kx+${c}=0$의 판별식을 $D$라 하면 $D=k^2-${4 * c}$이다. $D<0$, 곧 $k^2<${4 * c}$이면 허근을 가지므로 서로 다른 실근은 $x=${a}$ 하나뿐이고, $${m}^2=${m * m}<${4 * c}\\le ${(m + 1) ** 2}=${m + 1}^2$이므로 이를 만족시키는 정수는 $-${m}\\le k\\le ${m}$의 $${inner}$개이다.`,
          edge,
          `$D>0$이면 이차방정식이 서로 다른 두 실근을 가지므로 서로 다른 실근은 둘 이상이다. 따라서 구하는 정수 $k$는 ${triple ? `$${inner}+1=${v}$` : `$${v}$`}개이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const ks = scanK((k) => kindAt(f, k).distinct === 1);
      return res(ks.length, [
        n(fixedRoot(f)),
        n(Math.max(...ks.filter((k) => !kindAt(f, k).triple))),
      ]);
    },
  }),
  /* ── 심화하 · 서술형 ── */
  spec({
    key: "all-k-for-double-root-when-linear-root-is-the-constant",
    format: "서술형",
    difficulty: "심화하",
    title: "일차식의 근이 문자인 삼차방정식이 중근을 갖게 하는 상수의 값",
    ability: "reasoning",
    plan: "일차식의 근이 k 자신이므로, 중근이 생기는 경우를 이차식이 중근을 갖는 경우와 x=k가 이차식의 근이 되는 경우로 나누고, 뒤의 경우는 k에 대한 이차방정식으로 푼다.",
    why: "일차식의 근이 문자라서 «x=k가 이차식의 근»이 k에 대한 이차방정식이 되고, 두 경우에서 나온 세 값이 서로 다르며 삼중근이 아닌지 확인해야 한다.",
    concepts: [2],
    pre: [PRE.disc, PRE.factor, PRE.zeroProduct],
    prompt: `삼차방정식 $@=0$이 중근을 갖도록 하는 실수 $k$의 값을 모두 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 1],
      [2, 1],
      [2, 4],
      [3, 1],
      [1, 3],
    ] as [p: number, m: number][],
    make(p: number, m: number) {
      const k1 = -(p * p) / m;
      const k2 = 2 * p + m;
      const mk = m === 1 ? "k" : `${m}k`;
      const Q = `x^2-${2 * p}x-${mk}`;
      return {
        branch:
          Number.isInteger(k1) && m === 1
            ? "이차식의 상수항이 -k"
            : "이차식의 상수항이 k의 배수",
        slots: [`(x-k)(${Q})`],
        answer: `$k=${fx(k1)}$, $k=0$, $k=${k2}$`,
        steps: [
          ...rows(
            row(
              `$Q(x)=${Q}$라 하면 주어진 방정식의 근은 $x=k$와 $Q(x)=0$의 두 근이다. 중근이 생기는 것은 $Q(x)=0$이 $x=k$가 아닌 중근을 가질 때이거나, $x=k$가 $Q(x)=0$의 근이기도 할 때뿐이다.`,
              `중근이 생기는 경우를 나누었으나 두 경우 가운데 하나만 밝혔다.`,
              [
                `$Q(x)=0$이 허근을 가지거나 $x=k$가 아닌 서로 다른 두 실근을 가지면 세 근이 모두 다르므로, 중근은 $Q(x)=0$의 중근이 생기거나 $Q(k)=0$일 때만 생긴다.`,
                "두 경우",
              ],
              [`$Q(x)=0$이 중근을 갖는 경우만 보았다.`, "한 경우"],
              "두 경우",
            ),
            row(
              `$Q(x)=0$의 판별식을 $D$라 하면 $\\dfrac{D}{4}=${p * p}+${mk}=0$에서 $k=${fx(k1)}$이다. 이때 중근은 $x=${p}$이고 $k=${fx(k1)}$와 다르므로 $x=${p}$는 중근이다.`,
              `판별식이 $0$이어야 함을 썼으나 $k$의 값이나 중근이 $k$와 다른지를 바르게 밝히지 못했다.`,
              [
                `$Q(x)=(x-${p})^2-${p * p}-${mk}$이므로 $${p * p}+${mk}=0$, 곧 $k=${fx(k1)}$일 때 $Q(x)=(x-${p})^2$이 되어 $x=${p}$가 중근이고, $${p}$는 $${fx(k1)}$와 다르다.`,
                k1,
              ],
              [
                `$\\dfrac{D}{4}=${p * p}-${mk}$로 계산하여 $k=${fx(-k1)}$로 구했다.`,
                -k1,
              ],
              k1,
            ),
            row(
              `$Q(k)=0$이면 $k^2-${2 * p}k-${mk}=k(k-${k2})=0$에서 $k=0$ 또는 $k=${k2}$이다. $k=0$이면 $Q(x)=x(x-${2 * p})$이므로 $x=0$이 중근이고, $k=${k2}$이면 $Q(x)=(x-${k2})(x+${m})$이므로 $x=${k2}$가 중근이다. 두 경우 모두 다른 근은 중근과 다르다.`,
              `$Q(k)=0$을 세웠으나 $k$의 값을 모두 구하지 못했다.`,
              [
                `$Q(x)=0$의 두 근 $x=${p}\\pm\\sqrt{${p * p}+${mk}}$ 가운데 하나가 $k$와 같다고 두면 $(k-${p})^2=${p * p}+${mk}$이고, 정리하면 $k^2-${k2}k=0$이므로 $k=0$ 또는 $k=${k2}$이다.`,
                `0,${k2}`,
              ],
              [
                `$k^2-${k2}k=0$의 양변을 $k$로 나누어 $k=0$을 빠뜨렸다.`,
                `${k2}`,
              ],
              `0,${k2}`,
            ),
          ),
          `세 값 $${fx(k1)}$, $0$, $${k2}$는 서로 다르고, 어느 경우에도 세 근이 모두 같아지지는 않는다.`,
          `따라서 구하는 $k$의 값은 $${fx(k1)}$, $0$, $${k2}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const ks = ints(-30 * 12, 30 * 12)
        .filter((j) => kindAtAny(f, j, 12).distinct === 2)
        .map((j) => j / 12);
      const sorted = [...ks].sort((u, w) => u - w);
      return res(
        sorted.map((k) => `$k=${fx(k)}$`).join(", "),
        [quotientBy(f, E("k"))],
        [rat(sorted[0])],
        [n(sorted.at(-1)!)],
      );
    },
  }),
  spec({
    key: "constant-when-gap-between-largest-and-smallest-root-is-given",
    format: "서술형",
    difficulty: "심화하",
    title: "가장 큰 근과 가장 작은 근의 차가 주어진 삼차방정식의 상수",
    ability: "problem_solving",
    plan: "이차식의 두 근을 근의 공식으로 쓰고, 일차식의 근이 두 근 사이에 있는 경우와 바깥에 있는 경우로 나누어 가장 큰 근과 가장 작은 근의 차를 세운 뒤, 각 경우의 전제가 성립하는지 확인한다.",
    why: "일차식의 근의 자리에 따라 가장 큰 근과 가장 작은 근이 달라지므로 두 경우를 세우고, 구한 값이 그 경우의 전제에 맞는지 따져 하나를 버려야 한다.",
    concepts: [3],
    pre: [PRE.formula, PRE.zeroProduct],
    prompt: `삼차방정식 $@=0$의 세 근이 모두 실수이고 가장 큰 근과 가장 작은 근의 차가 $@$일 때, 상수 $k$의 값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [1, 5, 6],
      [2, 4, 6],
      [-1, 3, 5],
      [3, 6, 8],
      [5, 2, 4],
    ] as [a: number, b: number, d: number][],
    make(a: number, b: number, d: number) {
      const e = Math.abs(a - b);
      const inner = d >= 2 * e;
      const t = inner ? d / 2 : d - e;
      const v = b * b - t * t;
      const left = a < b;
      const tIn = d / 2;
      const tOut = d - e;
      const far = left ? `${b}+t` : `${b}-t`;
      return {
        branch: inner ? "일차식의 근이 두 근 사이" : "일차식의 근이 두 근 바깥",
        slots: [`${lin(a)}(x^2-${2 * b}x+k)`, `${d}`],
        answer: `$${v}$`,
        steps: [
          ...rows(
            row(
              `이차방정식 $x^2-${2 * b}x+k=0$의 두 근은 실수이므로 $t=\\sqrt{${b * b}-k}$ $(t\\ge 0)$라 하면 $x=${b}-t$, $x=${b}+t$이다. 나머지 한 근 $x=${a}$가 두 근 사이에 있으면 차는 $2t$이고, 바깥에 있으면 $|${a}-${b}|=${e}$이므로 차는 $${far}$와 $${a}$의 차, 곧 $${e}+t$이다.`,
              `두 근을 $t$로 나타냈으나 일차식의 근의 자리에 따른 경우를 나누지 못했다.`,
              [
                `세 근을 $${a}$, $${b}-t$, $${b}+t$로 두고, $${a}$가 가운데 근인 경우와 가장 큰 근이나 가장 작은 근인 경우로 나누어 차를 각각 $2t$, $|${a}-${b}|+t=${e}+t$로 쓴다.`,
                "두 경우",
              ],
              inner
                ? [
                    `$x=${a}$가 늘 두 근의 바깥에 있다고 보아 차를 $${e}+t$로만 세웠다.`,
                    "한 경우",
                  ]
                : [
                    `$x=${a}$가 늘 두 근 사이에 있다고 보아 차를 $2t$로만 세웠다.`,
                    "한 경우",
                  ],
              "두 경우",
            ),
            row(
              inner
                ? `$${a}$가 두 근 사이에 있을 때 $2t=${d}$에서 $t=${fx(tIn)}$이다. 이때 $|${a}-${b}|=${e}\\le ${fx(tIn)}$이므로 $${a}$는 실제로 두 근 $${fx(b - tIn)}$, $${fx(b + tIn)}$ 사이에 있다.`
                : `$${a}$가 두 근 사이에 있다고 하면 $2t=${d}$에서 $t=${fx(tIn)}$인데, 이때 두 근은 $${fx(b - tIn)}$, $${fx(b + tIn)}$이고 $${a}$는 그 사이에 있지 않으므로 이 경우는 버린다.`,
              `두 근 사이에 있는 경우의 $t$를 구했으나 그 전제가 성립하는지 확인하지 못했다.`,
              [
                inner
                  ? `$t=${fx(tIn)}$이면 $${b}-t\\le ${a}\\le ${b}+t$가 성립하므로 이 경우가 맞다.`
                  : `$t=${fx(tIn)}$이면 $|${a}-${b}|=${e}>${fx(tIn)}$이므로 $${a}$는 두 근 사이에 있지 않고, 이 경우는 버린다.`,
                inner ? "맞음" : "버림",
              ],
              [
                inner
                  ? `$t=${fx(tIn)}$을 얻은 뒤 바깥에 있는 경우의 값도 함께 답으로 썼다.`
                  : `확인하지 않고 $t=${fx(tIn)}$에서 $k=${fx(b * b - tIn * tIn)}$도 답으로 썼다.`,
                inner ? "둘 다" : "맞음",
              ],
              inner ? "맞음" : "버림",
            ),
            row(
              inner
                ? `$${a}$가 바깥에 있다고 하면 $${e}+t=${d}$에서 $t=${tOut}$인데, 이때 $t\\ge ${e}$이어서 $${a}$는 두 근 $${b - tOut}$, $${b + tOut}$ 사이에 있으므로 이 경우는 버린다.`
                : `$${a}$가 바깥에 있을 때 $${e}+t=${d}$에서 $t=${tOut}$이다. 이때 $t<${e}$이므로 $${a}$는 두 근 $${b - tOut}$, $${b + tOut}$의 바깥에 있어 이 경우가 맞다.`,
              `바깥에 있는 경우의 $t$를 구했으나 그 전제가 성립하는지 확인하지 못했다.`,
              [
                inner
                  ? `$t=${tOut}$이면 가장 작은 근과 가장 큰 근이 $${b - tOut}$, $${b + tOut}$이 되어 차가 $${2 * tOut}$로 $${d}$와 다르므로 이 경우는 버린다.`
                  : `$t=${tOut}$이면 세 근은 $${a}$, $${b - tOut}$, $${b + tOut}$이고 가장 큰 근과 가장 작은 근의 차가 $${d}$이므로 이 경우가 맞다.`,
                inner ? "버림" : "맞음",
              ],
              [
                inner
                  ? `확인하지 않고 $t=${tOut}$에서 $k=${b * b - tOut * tOut}$도 답으로 썼다.`
                  : `$t=${tOut}$을 얻은 뒤 사이에 있는 경우의 값도 함께 답으로 썼다.`,
                inner ? "맞음" : "둘 다",
              ],
              inner ? "버림" : "맞음",
            ),
          ),
          `그러므로 $t=${t}$이고 $\\sqrt{${b * b}-k}=${t}$에서 $k=${b * b}-${t * t}=${v}$이다.`,
          `따라서 구하는 $k$의 값은 $${v}$이다.`,
        ],
      };
    },
    check([s, d]) {
      const f = sideOf(s);
      const gap = Number(d);
      const r = fixedRoot(f);
      const ks = ints(-400, 400).filter((j) => {
        if (kindAt(f, j, 4).imaginary) return false;
        const [lo, hi] = spread(atK(f, j / 4), r);
        return Math.abs(hi - lo - gap) < 1e-9;
      });
      const [k] = ks.map((j) => j / 4);
      const [, , mid] = spread(atK(f, k), r);
      return res(
        k,
        [n(Math.round(Math.abs(r - mid)))],
        [rat(gap / 2)],
        [n(gap - Math.round(Math.abs(r - mid)))],
      );
    },
  }),
];

/** k에 관계없는 근 r로 나눈 몫의 두 근(수)과 r 가운데 가장 큰 것과 가장 작은 것 */
function spread(
  g: ReturnType<typeof sideOf>,
  r: number,
): [number, number, number] {
  const cs = [3, 2, 1, 0].map((e) => {
    const v = val(coef(g, "x", e));
    return Number(v.n) / Number(v.d);
  });
  const q = [cs[0], cs[1] + r * cs[0]];
  q.push(cs[2] + r * q[1]);
  const D = q[1] * q[1] - 4 * q[0] * q[2];
  const u = (-q[1] - Math.sqrt(D)) / (2 * q[0]);
  const w = (-q[1] + Math.sqrt(D)) / (2 * q[0]);
  const all = [r, u, w];
  return [Math.min(...all), Math.max(...all), (u + w) / 2];
}
