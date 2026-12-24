/**
 * HC10216 삼차방정식의 근의 조건 — 응용.
 *
 * 기본에서 한 걸음 더: 이차식의 판별식에 «일차식의 근이 이차식의 근인가»를 더하거나, 근의 공식으로 쓴 두 근과
 * 일차식의 근을 견주거나, 판별식이 0인 경계에서 삼중근을 가린다.
 */
import { coef, need, res, val } from "../../check";
import { spec, type HighSpec } from "../../spec";
import { row, rows } from "../counting/kit";
import { strictPlaced } from "../cubics/kit";
import { fx, kFactor } from "./c16a";
import { fsg } from "./kit17";
import {
  atK,
  discZeros,
  fixedRoot,
  integerRoots,
  kindAt,
  n,
  rat,
  scanK,
  sideOf,
} from "./check";
import {
  PRE,
  ints,
  kexpand,
  kpoly,
  lin,
  sgn,
  squareGap,
  wrap,
  type L,
} from "./kit";

const ONE: L = [1, 0];
const K: L = [0, 1];
const num = (s: Parameters<typeof val>[0]) => {
  const v = val(s);
  return Number(v.n) / Number(v.d);
};

export const applied16: readonly HighSpec[] = [
  /* ── 응용 · 객관식 ── */
  spec({
    key: "natural-k-for-three-distinct-real-roots-excluding-shared-root",
    format: "객관식",
    difficulty: "응용",
    title: "서로 다른 세 실근을 갖게 하는 자연수의 개수",
    ability: "understanding",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 이차식이 서로 다른 두 실근을 가질 조건과 그 근이 일차식의 근과 다를 조건을 함께 세운다.",
    why: "이차식의 판별식이 양수인 것만으로는 모자라고, 일차식의 근이 이차식의 근이 되는 값을 따로 빼야 한다.",
    concepts: [1, 3],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.disc],
    prompt: `삼차방정식 $@=0$이 서로 다른 세 실근을 갖도록 하는 자연수 $k$의 개수는?`,
    args: [
      [1, 3, 1],
      [3, 5, 4],
      [3, 6, 2],
      [6, 4, 4],
      [2, 7, 3],
    ] as [a: number, b: number, place: number][],
    make(a: number, b: number, place: number) {
      const v2 = b * b;
      const shared = 2 * a * b - a * a;
      const inside = shared >= 1 && shared < v2;
      const v = v2 - 1 - (inside ? 1 : 0);
      const cs = kexpand(a, [ONE, [-2 * b, 0], K]);
      const { find, divide } = kFactor(cs, a);
      const quarter =
        Math.ceil(v2 / 4) - 1 - (inside && shared < v2 / 4 ? 1 : 0);
      const twice = 2 * b - 1 - (inside && shared < 2 * b ? 1 : 0);
      const wrong: [number, string][] = inside
        ? [
            [
              v2 - 1,
              `$x=${a}$가 이차방정식의 근이 되는 $k=${shared}$를 빼지 않았다.`,
            ],
            [
              quarter,
              `판별식을 $(-${2 * b})^2-4k$ 대신 $(-${b})^2-4k$로 계산하여 $k<${fx(v2 / 4)}$인 자연수${shared < v2 / 4 ? `에서 $k=${shared}$를 뺀 것을` : "를"} 셌다.`,
            ],
            [
              twice,
              `$\\dfrac{D}{4}=(-${b})^2-k$에서 $(-${b})^2$을 $${2 * b}$로 계산하여 $k<${2 * b}$인 자연수${shared < 2 * b ? `에서 $k=${shared}$를 뺀 것을` : "를"} 셌다.`,
            ],
            [
              shared - 1,
              `$x=${a}$가 이차방정식의 두 근 사이에 와야 한다고 보아 $k<${shared}$인 자연수를 셌다.`,
            ],
            [
              4 * v2 - 2,
              `판별식을 $(-${2 * b})^2-k$로 계산하여 $k<${4 * v2}$인 자연수에서 $k=${shared}$를 뺐다.`,
            ],
            [
              v2,
              `판별식이 $0$인 $k=${v2}$까지 넣고, $x=${a}$가 이차방정식의 근이 되는 $k=${shared}$도 빼지 않아 $${v2}$ 이하의 자연수를 모두 셌다.`,
            ],
            [
              v - 1,
              `$k<${v2}$인 자연수 $${v2 - 1}$개에서 $k=${shared}$를 뺀 뒤, 판별식이 $0$인 $k=${v2}$는 이미 들지 않는데도 한 개를 더 뺐다.`,
            ],
          ]
        : [
            [v2, `판별식이 $0$인 $k=${v2}$까지 넣었다.`],
            [
              v2 + 1,
              `판별식이 $0$인 $k=${v2}$와 $k=0$까지 넣어 $0\\le k\\le ${v2}$인 정수를 셌다.`,
            ],
            [
              v2 - 2,
              `$x=${a}$가 이차방정식의 근이 되는 $k=${shared}$는 자연수가 아닌데도 한 개를 더 뺐다.`,
            ],
            [
              quarter,
              `판별식을 $(-${2 * b})^2-4k$ 대신 $(-${b})^2-4k$로 계산하여 $k<${fx(v2 / 4)}$인 자연수를 셌다.`,
            ],
            [
              twice,
              `$\\dfrac{D}{4}=(-${b})^2-k$에서 $(-${b})^2$을 $${2 * b}$로 계산하여 $k<${2 * b}$인 자연수를 셌다.`,
            ],
            [
              4 * v2 - 1,
              `판별식을 $(-${2 * b})^2-k$로 계산하여 $k<${4 * v2}$인 자연수를 셌다.`,
            ],
          ];
      return {
        branch: !inside
          ? "일차식의 근이 이차식의 근이 되는 k가 자연수가 아님"
          : a < b
            ? "일차식의 근이 이차식의 두 근의 평균보다 작음"
            : "일차식의 근이 이차식의 두 근의 평균보다 큼",
        slots: [kpoly(cs)],
        answer: `$${v}$`,
        wrong: strictPlaced(v, wrong, place),
        steps: [
          find,
          divide,
          `서로 다른 세 실근을 가지려면 이차방정식 $x^2-${2 * b}x+k=0$이 서로 다른 두 실근을 가져야 하므로, 판별식을 $D$라 할 때 $\\dfrac{D}{4}=(-${b})^2-k>0$, 곧 $k<${v2}$이다.`,
          `또 이 두 근이 $x=${a}$와 달라야 한다. $x=${a}$를 넣으면 $${a * a}${sgn(-2 * a * b)}+k=0$에서 $k=${shared}$이므로 $k\\ne ${shared}$이어야 한다.`,
          inside
            ? `따라서 $k$는 $${v2}$보다 작은 자연수 $${v2 - 1}$개 가운데 $${shared}$를 뺀 $${v}$개이다.`
            : `$k=${shared}$는 자연수가 아니므로, 구하는 $k$는 $${v2}$보다 작은 자연수 $${v}$개이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const ks = scanK((k) => kindAt(f, k).distinct === 3, 1);
      return res(ks.length, [n(fixedRoot(f))]);
    },
  }),
  spec({
    key: "natural-k-making-linear-root-the-middle-root",
    format: "객관식",
    difficulty: "응용",
    title: "일차식의 근이 세 실근 가운데 가운데 근이 되게 하는 자연수의 개수",
    ability: "problem_solving",
    plan: "이차식의 두 근을 근의 공식으로 쓰고, 일차식의 근이 두 근 사이에 올 조건을 근호를 남긴 부등식으로 세운 뒤 양변을 제곱하여 푼다.",
    why: "일차식의 근이 이차식의 두 근의 사이에 있다는 것을 근호가 든 부등식으로 옮기고, 양변이 양수인지 보고 제곱해야 한다.",
    concepts: [3],
    pre: [PRE.formula, PRE.zeroProduct],
    prompt: `삼차방정식 $@=0$이 서로 다른 세 실근을 갖고, 세 근을 작은 것부터 차례로 늘어놓을 때 $x=@$가 두 번째가 되도록 하는 자연수 $k$의 개수는?`,
    args: [
      [1, 5, 0],
      [2, 5, 1],
      [3, 7, 2],
      [5, 8, 2],
      [1, 6, 0],
    ] as [a: number, b: number, place: number][],
    make(a: number, b: number, place: number) {
      const v2 = b * b;
      const shared = 2 * a * b - a * a;
      const v = shared - 1;
      const d = b - a;
      need(
        d >= 2 && shared >= 2,
        "일차식의 근이 이차식의 꼭짓점보다 충분히 왼쪽이어야 합니다.",
      );
      return {
        branch:
          a * 4 < b ? "일차식의 근이 멀리 왼쪽" : "일차식의 근이 가까이 왼쪽",
        slots: [`${lin(a)}(x^2-${2 * b}x+k)`, `${a}`],
        answer: `$${v}$`,
        wrong: strictPlaced(
          v,
          [
            [
              shared,
              `$\\sqrt{${v2}-k}>${d}$를 $\\sqrt{${v2}-k}\\ge ${d}$로 보아 $k=${shared}$까지 넣었다.`,
            ],
            [
              v2 - 1,
              `서로 다른 두 실근을 가질 조건 $k<${v2}$만 쓰고 $x=${a}$가 두 번째에 오는 조건을 빠뜨렸다.`,
            ],
            [
              v2 - shared - 1,
              `부등호의 방향을 바꾸어 $${shared}<k<${v2}$인 자연수, 곧 $x=${a}$가 가장 작은 근이 되는 경우를 셌다.`,
            ],
            [
              v2 - d - 1,
              `$\\sqrt{${v2}-k}>${d}$의 양변을 제곱하지 않고 $${v2}-k>${d}$로 풀었다.`,
            ],
            [
              a * a - 1,
              `$(${b}-${a})^2$을 $${b}^2-${a}^2$으로 전개하여 $k<${a * a}$인 자연수를 셌다.`,
            ],
          ],
          place,
        ),
        steps: [
          `$x=${a}$는 실근이므로, 서로 다른 세 실근을 가지려면 이차방정식 $x^2-${2 * b}x+k=0$이 서로 다른 두 실근 $x=${b}\\pm\\sqrt{${v2}-k}$를 가져야 하고, $k<${v2}$이다.`,
          `세 근을 작은 것부터 늘어놓을 때 $x=${a}$가 두 번째가 되려면 $${b}-\\sqrt{${v2}-k}<${a}<${b}+\\sqrt{${v2}-k}$이어야 한다. $${a}<${b}$이므로 오른쪽 부등식은 늘 성립하고, 왼쪽 부등식에서 $\\sqrt{${v2}-k}>${d}$이다.`,
          `양변이 모두 양수이므로 제곱하면 $${v2}-k>${d * d}$, 곧 $k<${shared}$이다. 이때 $k<${v2}$도 성립한다.`,
          `$k<${shared}$이면 $x=${a}$는 이차방정식의 근이 아니므로 세 근은 서로 다르다.`,
          `따라서 자연수 $k$는 $1$, $2$, $\\cdots$, $${v}$로 $${v}$개이다.`,
        ],
      };
    },
    check([s, at]) {
      const f = sideOf(s);
      const a = Number(at);
      const ks = scanK((k) => {
        if (kindAt(f, k).distinct !== 3) return false;
        return middle(f, k, a);
      }, 1);
      return res(ks.length, [n(Math.max(...ks) + 1)]);
    },
  }),
  /* ── 응용 · 단답형 ── */
  spec({
    key: "integer-k-for-one-real-and-two-imaginary-roots-with-k-in-linear-term",
    format: "단답형",
    difficulty: "응용",
    title:
      "일차항의 계수에 문자가 든 이차식으로 한 실근과 두 허근을 갖게 하는 정수의 개수",
    ability: "calculation",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 이차식의 판별식이 음수인 조건을 k의 제곱이 어떤 수보다 작은 조건으로 바꾸고, 근의 공식으로 쓴 두 허근의 실수부분과 주어진 수의 크기로 k의 범위를 좁혀 센다.",
    why: "판별식의 조건은 k의 제곱에 대한 것이라 양수와 음수의 k가 함께 나오는데, 허근의 실수부분에 대한 조건이 그 가운데 한쪽을 잘라 남긴다.",
    concepts: [1, 4],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.disc, PRE.formula],
    prompt: `삼차방정식 $@=0$이 한 개의 실근과 서로 다른 두 허근을 갖고, 두 허근의 실수부분이 $@$보다 @도록 하는 정수 $k$의 개수를 구하시오.`,
    args: [
      [2, 5, 1, 1],
      [-1, 7, -1, 1],
      [3, 10, 1, -1],
      [-2, 15, -1, -2],
      [1, 20, -1, 2],
    ] as [a: number, c: number, sign: number, t: number][],
    make(a: number, c: number, sign: number, t: number) {
      const cs = kexpand(a, [ONE, K, [c, 0]]);
      const { find, divide } = kFactor(cs, a);
      const m = Math.floor(Math.sqrt(4 * c - 1));
      need(t !== 0 && Math.abs(2 * t) < m, "경계가 범위 안에 있지 않습니다.");
      // 실수부분 -k/2 가 t 보다 크면 k<-2t, 작으면 k>-2t
      const v = sign > 0 ? m - 2 * t : m + 2 * t;
      const word = sign > 0 ? "크" : "작";
      const range =
        sign > 0
          ? `$-${m}\\le k\\le ${-2 * t - 1}$`
          : `$${-2 * t + 1}\\le k\\le ${m}$`;
      return {
        branch:
          sign > 0
            ? "실수부분이 주어진 수보다 큼"
            : "실수부분이 주어진 수보다 작음",
        slots: [kpoly(cs), `${t}`, word],
        answer: `$${v}$`,
        steps: [
          find,
          divide,
          `$x=${a}$는 실근이고 허근은 이차방정식 $x^2+kx+${c}=0$에서만 나오므로, 이 이차방정식이 서로 다른 두 허근을 가지면 된다. 이 두 허근은 실수인 $x=${a}$와 겹치지 않는다.`,
          `판별식을 $D$라 하면 $D=k^2-${4 * c}<0$, 곧 $k^2<${4 * c}$이다. ${squareGap(m, 4 * c)}이므로 이를 만족시키는 정수는 $-${m}\\le k\\le ${m}$이다.`,
          `이때 두 허근은 근의 공식으로 $x=\\dfrac{-k\\pm\\sqrt{${4 * c}-k^2}\\,i}{2}$이고 실수부분은 $-\\dfrac{k}{2}$이다. $-\\dfrac{k}{2}${sign > 0 ? ">" : "<"}${t}$이면 $k${sign > 0 ? "<" : ">"}${-2 * t}$이므로 정수 $k$는 ${range}의 $${v}$개이다.`,
        ],
      };
    },
    check([s, tT, word]) {
      const f = sideOf(s);
      const a = fixedRoot(f);
      const ks = scanK((k) => {
        if (!kindAt(f, k).imaginary) return false;
        // 두 허근의 합은 세 근의 합에서 실근을 뺀 것: 실수부분은 그 절반
        const g = atK(f, k);
        const sum = -num(coef(g, "x", 2)) / num(coef(g, "x", 3));
        const re = (sum - a) / 2;
        const t = Number(tT);
        return word === "크" ? re > t : re < t;
      });
      return res(ks.length, [n(a), n(Math.max(...ks.map(Math.abs)))]);
    },
  }),
  spec({
    key: "natural-k-up-to-bound-for-three-distinct-integer-roots-by-grouping",
    format: "단답형",
    difficulty: "응용",
    title:
      "두 항씩 묶어 푼 삼차방정식이 서로 다른 세 정수근을 갖게 하는 자연수의 개수",
    ability: "understanding",
    plan: "두 항씩 묶어 일차식과 x²-k의 곱으로 고친 뒤, x²=k의 두 근이 정수일 조건과 그 근이 일차식의 근과 다를 조건을 함께 따진다.",
    why: "x²=k의 근이 정수가 되는 것은 k가 제곱수일 때뿐이고, 그 가운데 일차식의 근과 겹치는 값을 빼야 한다.",
    concepts: [3, 5],
    pre: [PRE.commonPart, PRE.factor],
    prompt: `삼차방정식 $@=0$이 서로 다른 세 정수인 근을 갖도록 하는 $@$ 이하의 자연수 $k$의 개수를 구하시오.`,
    args: [
      [2, 48],
      [-3, 80],
      [4, 120],
      [-6, 63],
      [13, 224],
    ] as [a: number, N: number][],
    make(a: number, N: number) {
      const top = Math.floor(Math.sqrt(N));
      const clash = a * a <= N;
      const v = top - (clash ? 1 : 0);
      const cs: L[] = [ONE, [-a, 0], [0, -1], [0, a]];
      return {
        branch: a > 0 ? "일차식의 근이 양수" : "일차식의 근이 음수",
        slots: [kpoly(cs), `${N}`],
        answer: `$${v}$`,
        steps: [
          `좌변을 두 항씩 묶으면 $x^2${lin(a)}-k${lin(a)}=${lin(a)}(x^2-k)$이므로 주어진 방정식의 근은 $x=${a}$와 $x^2=k$의 두 근이다.`,
          `$k$가 자연수이므로 $x^2=k$의 근은 $x=\\pm\\sqrt{k}$이고, 이것이 정수이려면 $k$가 제곱수이어야 한다. $${N}$ 이하의 제곱수는 $1$, $4$, $\\cdots$, $${top * top}$의 $${top}$개이다.`,
          clash
            ? `세 근이 서로 다르려면 $\\pm\\sqrt{k}$가 $${a}$와 달라야 하므로 $k\\ne ${a * a}$이다.`
            : `$${wrap(a)}^2=${a * a}$은 $${N}$보다 크므로, $${N}$ 이하의 제곱수 $k$에서 $\\pm\\sqrt{k}$는 $${a}$와 다르다.`,
          `또 $\\sqrt{k}$와 $-\\sqrt{k}$는 $k>0$이므로 서로 다르다.`,
          `따라서 구하는 $k$는 $${v}$개이다.`,
        ],
      };
    },
    check([s, N]) {
      const f = sideOf(s);
      const ks = ints(1, Number(N)).filter((k) => {
        const r = integerRoots(atK(f, k));
        return r !== null && new Set(r).size === 3;
      });
      return res(ks.length, [n(Math.max(...ks))]);
    },
  }),
  /* ── 응용 · 서술형 ── */
  spec({
    key: "least-k-for-only-one-distinct-real-root-with-triple-root-boundary",
    format: "서술형",
    difficulty: "응용",
    title: "서로 다른 실근이 하나뿐이도록 하는 정수의 최솟값",
    ability: "reasoning",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 이차식이 허근을 갖는 경우와 판별식이 0인 경계를 나누고, 경계에서 중근이 일차식의 근과 같은지, 경계가 정수인지를 따진다.",
    why: "판별식이 음수인 범위만 쓰면 경계를 넣을지 정할 수 없다. 경계에서 중근이 일차식의 근과 같으면 삼중근이라 넣고, 다르면 서로 다른 실근이 둘이라 빼며, 경계가 정수가 아니면 그 위의 가장 작은 정수를 찾아야 한다.",
    concepts: [1, 2, 4],
    pre: [PRE.factorTheorem, PRE.synthetic, PRE.disc],
    prompt: `삼차방정식 $@=0$의 서로 다른 실근이 한 개뿐이도록 하는 정수 $k$의 최솟값을 구하고, 그 과정을 서술하시오.`,
    args: [
      [-3, 6],
      [5, -4],
      [-4, 6],
      [-2, 7],
      [4, -9],
    ] as [a: number, p: number][],
    make(a: number, p: number) {
      const cs = kexpand(a, [ONE, [p, 0], K]);
      const { find, divide } = kFactor(cs, a);
      const edge = (p * p) / 4;
      const triple = p === -2 * a;
      const even = p % 2 === 0;
      const b = -p / 2;
      const m = Math.floor(edge);
      const v = triple ? edge : m + 1;
      const Q = `x^2${sgn(p)}x+k`;
      const E = fx(edge);
      const third = triple
        ? row(
            `$k=${E}$이면 $${Q}=(x${sgn(-a)})^2$이므로 $P(x)=(x${sgn(-a)})^3$이 되어 $x=${a}$는 삼중근이고, 서로 다른 실근은 $x=${a}$ 하나뿐이다. 그러므로 $k=${E}$도 넣는다.`,
            `$k=${E}$인 경우를 따졌으나 삼중근이 됨을 밝히지 못했다.`,
            [
              `$k=${E}$이면 이차방정식의 중근이 $x=${a}$로 일차식의 근과 같아 세 근이 모두 $${a}$가 되므로 $k=${E}$도 넣는다.`,
              v,
            ],
            [
              `판별식이 $0$이면 중근과 $x=${a}$의 서로 다른 두 실근이 생긴다고 보아 $k=${E}$를 빼고 $${v + 1}$을 답했다.`,
              v + 1,
            ],
            v,
          )
        : even
          ? row(
              `$k=${E}$이면 $${Q}=(x${sgn(-b)})^2$의 중근 $x=${b}$가 $x=${a}$와 다르므로 서로 다른 실근이 $${a}$, $${b}$의 둘이다. 그러므로 $k=${E}$는 빼고, $k>${E}$인 가장 작은 정수는 $${v}$이다.`,
              `$k=${E}$인 경우를 따졌으나 중근이 일차식의 근과 다름을 밝히지 못했다.`,
              [
                `$k=${E}$일 때 $P(x)=${lin(a)}(x${sgn(-b)})^2$의 서로 다른 근은 $${a}$, $${b}$의 둘이므로 $k=${E}$는 빼고, 가장 작은 정수는 $${v}$이다.`,
                v,
              ],
              [
                `판별식이 $0$이면 서로 다른 실근이 하나뿐이라고 보아 $k=${E}$까지 넣었다.`,
                edge,
              ],
              v,
            )
          : row(
              `$${E}$는 정수가 아니므로 판별식이 $0$이 되는 정수 $k$는 없다. $k=${m}$이면 $D=${p * p - 4 * m}>0$이고 $k=${v}$이면 $D=${p * p - 4 * v}<0$이므로, $k>${E}$인 가장 작은 정수는 $${v}$이다.`,
              `경계가 정수가 아님을 썼으나 가장 작은 정수를 바르게 고르지 못했다.`,
              [
                `$4k>${p * p}$인 정수 $k$는 $k\\ge ${v}$이므로 가장 작은 정수는 $${v}$이다.`,
                v,
              ],
              [`$${E}$의 정수 부분 $${m}$을 그대로 최솟값으로 답했다.`, m],
              v,
            );
      return {
        branch: triple
          ? "경계에서 삼중근"
          : even
            ? "경계의 중근이 일차식의 근과 다름"
            : "경계가 정수가 아님",
        slots: [kpoly(cs)],
        answer: `$${v}$`,
        steps: [
          ...rows(
            row(
              `${find} ${divide}`,
              `$k$에 관계없는 근을 찾았으나 몫의 이차식을 바르게 구하지 못했다.`,
              [
                `$k$에 대하여 정리하면 $P(x)=${kpoly(kexpand(a, [ONE, [p, 0], [0, 0]]))}+k${lin(a)}$이고, 앞의 식이 $x${lin(a)}(x${sgn(p)})$이므로 $P(x)=${lin(a)}(${Q})$이다.`,
                Q,
              ],
              [
                `몫의 일차항의 계수를 $P(x)$의 이차항의 계수 $${p - a}$로 그대로 내려 써서 $x^2${sgn(p - a)}x+k$로 구했다.`,
                `x^2${sgn(p - a)}x+k`,
              ],
              Q,
            ),
            row(
              `이차방정식 $${Q}=0$의 판별식을 $D$라 하면 $D=${p * p}-4k$이다. $k>${E}$이면 $D<0$이므로 이 이차방정식은 허근을 갖고, 실근은 $x=${a}$ 하나뿐이다. $k<${E}$이면 이 이차방정식이 서로 다른 두 실근을 가져, 그 가운데 하나가 $x=${a}$와 같더라도 다른 하나가 남으므로 서로 다른 실근이 둘 이상이다.`,
              `판별식의 부호로 나누었으나 $k<${E}$일 때 실근이 둘 이상임을 밝히지 못했다.`,
              [
                `$${Q}=\\left(x${fsg(p / 2)}\\right)^2+k-${E}$이므로 $k>${E}$이면 이 식은 늘 양수라 실근은 $x=${a}$ 하나뿐이고, $k<${E}$이면 이차방정식의 서로 다른 두 실근 가운데 적어도 하나는 $${a}$와 달라 서로 다른 실근이 둘 이상이다.`,
                edge,
              ],
              [
                `판별식을 $D=${wrap(p)}^2-k$로 계산하여 $k>${p * p}$로 구했다.`,
                p * p,
              ],
              edge,
            ),
            third,
          ),
          `그러므로 서로 다른 실근이 한 개뿐인 것은 ${triple ? `$k\\ge ${E}$` : `$k>${E}$`}일 때이다.`,
          `따라서 정수 $k$의 최솟값은 $${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      // 정수 k를 넓게 넣어 서로 다른 실근이 하나뿐인 가장 작은 값을 찾고, 그 위로는 모두 하나뿐인지 본다.
      const ks = ints(-400, 400).filter((k) => kindAt(f, k).distinct === 1);
      const low = ks[0];
      need(
        ks.length === 400 - low + 1,
        "서로 다른 실근이 하나뿐인 k가 이어지지 않습니다.",
      );
      const edge = discZeros(f, 4);
      return res(low, [n(fixedRoot(f))], [rat(edge.at(-1)!)], [n(low)]);
    },
  }),
  spec({
    key: "natural-k-for-all-real-roots-with-only-one-integer-root",
    format: "서술형",
    difficulty: "응용",
    title: "모든 근이 실수이고 정수인 근이 하나뿐이도록 하는 자연수의 개수",
    ability: "problem_solving",
    plan: "인수정리로 일차식과 이차식의 곱으로 고친 뒤, 모든 근이 실수일 조건을 판별식으로 세우고, 이차식의 두 근이 정수가 아닐 조건을 근호 안이 제곱수가 아닌 것으로 바꾸어 센다.",
    why: "근이 모두 실수라는 조건과 이차식의 근이 정수가 아니라는 조건을 함께 세우고, 이차식의 두 근은 함께 정수이거나 함께 정수가 아님을 써야 한다.",
    concepts: [1, 5],
    pre: [PRE.factorTheorem, PRE.disc, PRE.formula],
    prompt: `삼차방정식 $@=0$의 근이 모두 실수이고, 그 가운데 정수인 근이 한 개뿐이도록 하는 자연수 $k$의 개수를 구하고, 그 과정을 서술하시오.`,
    args: [
      [-2, 3],
      [3, 4],
      [-1, 5],
      [2, 6],
      [5, 7],
    ] as [a: number, b: number][],
    make(a: number, b: number) {
      need(a !== b, "삼중근이 생깁니다.");
      const v2 = b * b;
      const cs = kexpand(a, [ONE, [-2 * b, 0], K]);
      const { find, divide } = kFactor(cs, a);
      const squares = ints(0, b - 1).map((m) => m * m);
      const bad = squares.map((m) => v2 - m);
      const v = v2 - b;
      return {
        branch:
          b % 2
            ? "이차식의 일차항의 계수의 반이 홀수"
            : "이차식의 일차항의 계수의 반이 짝수",
        slots: [kpoly(cs)],
        answer: `$${v}$`,
        steps: [
          ...rows(
            row(
              `${find} ${divide}`,
              `$k$에 관계없는 근을 찾았으나 몫의 이차식을 바르게 구하지 못했다.`,
              [
                `$k$에 대하여 정리하면 $P(x)=${kpoly(kexpand(a, [ONE, [-2 * b, 0], [0, 0]]))}+k${lin(a)}$이고, 앞의 식이 $x${lin(a)}(x-${2 * b})$이므로 $P(x)=${lin(a)}(x^2-${2 * b}x+k)$이다.`,
                `x^2-${2 * b}x+k`,
              ],
              [
                `몫의 일차항의 계수를 $P(x)$의 이차항의 계수 $${-2 * b - a}$로 그대로 내려 써서 $x^2${sgn(-2 * b - a)}x+k$로 구했다.`,
                `x^2${sgn(-2 * b - a)}x+k`,
              ],
              `x^2-${2 * b}x+k`,
            ),
            row(
              `$x=${a}$는 정수인 실근이다. 모든 근이 실수이려면 이차방정식 $x^2-${2 * b}x+k=0$의 판별식을 $D$라 할 때 $\\dfrac{D}{4}=${v2}-k\\ge 0$, 곧 $k\\le ${v2}$이다.`,
              `판별식의 조건을 세웠으나 범위를 바르게 구하지 못했다.`,
              [
                `이차방정식의 두 근 $x=${b}\\pm\\sqrt{${v2}-k}$가 실수이려면 근호 안이 $0$ 이상이어야 하므로 $k\\le ${v2}$이다.`,
                v2,
              ],
              [
                `판별식을 $D=(-${2 * b})^2-k$로 계산하여 $k\\le ${4 * v2}$로 구했다.`,
                4 * v2,
              ],
              v2,
            ),
            row(
              `두 근 $x=${b}\\pm\\sqrt{${v2}-k}$는 $\\sqrt{${v2}-k}$가 정수이면 둘 다 정수이고, 아니면 둘 다 정수가 아니다. 정수인 근이 $x=${a}$ 하나뿐이려면 $${v2}-k$가 제곱수가 아니어야 한다. $1\\le k\\le ${v2}$에서 $${v2}-k$는 $0$ 이상 $${v2 - 1}$ 이하이고, 이 가운데 제곱수는 ${squares.map((m) => `$${m}$`).join(", ")}의 $${b}$개이다.`,
              `근호 안이 제곱수가 아니어야 함을 썼으나 빼야 할 $k$의 개수를 바르게 세지 못했다.`,
              [
                `이차방정식의 두 근이 정수가 되는 것은 $k$가 ${bad.map((k) => `$${k}$`).join(", ")}일 때이고, 이때 정수인 근이 둘 이상이 되므로 이 $${b}$개를 뺀다.`,
                b,
              ],
              [
                `$0$을 제곱수에서 빼고 $${v2}-k$가 ${squares
                  .slice(1)
                  .map((m) => `$${m}$`)
                  .join(", ")}일 때만 빼서 $${b - 1}$개를 뺐다.`,
                b - 1,
              ],
              b,
            ),
          ),
          `이 $${b}$개 밖의 $k$에서는 이차방정식의 두 근이 정수가 아니므로 $${a}$와 같지 않다.`,
          `따라서 구하는 자연수 $k$의 개수는 $${v2}-${b}=${v}$이다.`,
        ],
      };
    },
    check([s]) {
      const f = sideOf(s);
      const a = fixedRoot(f);
      const real = scanK((k) => !kindAt(f, k).imaginary, 1);
      const ks = real.filter((k) => {
        const r = integerRoots(atK(f, k));
        return r === null;
      });
      const top = Math.max(...real);
      return res(ks.length, [n(a)], [n(top)], [n(real.length - ks.length)]);
    },
  }),
];

/** k에서 a의 양쪽에 근이 하나씩 있는가 — 세 실근일 때 P(a±ε)의 부호가 아니라, 근을 a로 나눈 몫의 이차식 값으로 본다 */
function middle(f: ReturnType<typeof sideOf>, k: number, a: number): boolean {
  // 세 실근 r1<r2<r3 에서 a=r2 이면, 최고차항이 양수인 삼차식의 x=a 에서의 기울기 부호는 음수다.
  // 미분을 쓰지 않으려면 P(a-h) > 0 > P(a+h) 를 작은 h 로 본다(세 근이 서로 다르고 a 가 근이므로).
  const g = atK(f, k);
  const h = 1 / 1024;
  const cs = [3, 2, 1, 0].map((e) => valueOf(g, e));
  const at = (x: number) => cs.reduce((s, c) => s * x + c, 0);
  return at(a - h) > 0 && at(a + h) < 0;
}
const valueOf = (g: ReturnType<typeof sideOf>, e: number) => {
  const v = val(coef(g, "x", e));
  return Number(v.n) / Number(v.d);
};
