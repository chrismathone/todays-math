/**
 * HC10207 절댓값 기호를 포함한 방정식 — 확장 판의 새 구조. 판별식 · 근과 계수의 관계 · 이차부등식은 뒤 차시이므로
 * 쓰지 않는다.
 */
import { E, coef, eq, int, n, need, range, res } from "../../check";
import { sgn } from "../../mp";
import { spec, type HighSpec } from "../../spec";
import { grid, nonzero, span, spread } from "../grid";
import { ABS, x as orX } from "./c07kit";
import { absKey } from "./x07";
import { orX as orRoots, rootsOf, sumOf } from "./absolute";

/* ── 응용 ──────────────────────────────────────────────────────────────── */
// nested-absolute-product는 처음에 심화하였다. 바깥을 벗기고 음수인 값을 버리는 두 걸음이어서 응용으로 옮겼다(HC10207
// 검토 31~34).

/** ||x-p|-q|=k의 실근. q+k는 늘 양수, q-k는 양수이면 두 근을 더 내고 음수이면 버린다. */
function nestedCase(p: number, q: number, k: number) {
  const outer = [p - q - k, p + q + k];
  const inner = q > k ? [p - (q - k), p + (q - k)] : [];
  const all = [...outer, ...inner].sort((a, b) => a - b);
  return { outer, inner, all, product: all.reduce((a, b) => a * b, 1) };
}
const wrapNeg = (v: number) => (v < 0 ? `(${v})` : `${v}`);

const nested: HighSpec = spec({
  key: "nested-absolute-product",
  format: "단답형",
  difficulty: "응용",
  title: "절댓값 기호가 겹친 방정식의 모든 실근의 곱",
  ability: "reasoning",
  plan: "바깥 절댓값을 먼저 벗겨 안쪽 절댓값이 가질 두 값을 구하고, 음수인 값은 버린 뒤 남은 식을 다시 푼다.",
  why: "절댓값을 두 번 벗기며 경우가 둘로 나뉘고, 안쪽 절댓값이 음수가 되는 경우를 버려야 한다.",
  concepts: [1, 2],
  pre: [ABS.absolute, ABS.opposite, ABS.sign],
  prompt: "방정식 $\\left||x@|-@\\right|=@$의 모든 실근의 곱을 구하시오.",
  args: [],
  more: {
    domain: "||x-p|-q|=k에서 p는 ±1~6, q, k는 1~9(q≠k)",
    when: "q=k이면 안쪽 절댓값이 0이 되어 근이 셋이므로 뺀다. 실근에 0이 없다(곱이 0이면 다른 근을 쓰지 않아도 답이 나온다).",
    branch: "안쪽 절댓값의 두 값이 모두 양수 / 하나를 버림",
    load: "곱의 절댓값 2000 이하",
    each: () => spread(grid(nonzero(6), span(1, 9), span(1, 9)), "x07-nested"),
    test: (p: number, q: number, k: number) => {
      if (q === k) return "안쪽 값이 0";
      const { all, product } = nestedCase(p, q, k);
      return (
        (new Set(all).size < all.length && "근이 겹침") ||
        (!product && "실근에 0") ||
        (Math.abs(product) > 2000 && "곱이 큼")
      );
    },
    // x를 x+h로 옮기거나 -x로 바꾸어도 q, k는 그대로다(p만 바뀐다).
    twin: (_p: number, q: number, k: number) => `${q}|${k}`,
    same: (p: number, q: number, k: number) => {
      const { all } = nestedCase(p, q, k);
      return [absKey(all, q > k ? [] : [q - k])];
    },
    count: 4,
  },
  make(p: number, q: number, k: number) {
    const { outer, inner, all, product } = nestedCase(p, q, k);
    const b = `|x${sgn(-p)}|`;
    return {
      branch:
        q > k
          ? "안쪽 절댓값의 두 값이 모두 양수"
          : "안쪽 절댓값의 두 값 가운데 하나를 버림",
      slots: [sgn(-p), q, k],
      answer: `$${product}$`,
      steps: [
        `절댓값이 $${k}$인 수는 $${k}$와 $${-k}$이므로 $${b}-${q}=${k}$ 또는 $${b}-${q}=${-k}$, 즉 $${b}=${q + k}$ 또는 $${b}=${q - k}$이다.`,
        `$${b}=${q + k}$에서 $x${sgn(-p)}=${-(q + k)}$ 또는 $x${sgn(-p)}=${q + k}$이므로 ${orX(outer)}이다.`,
        q > k
          ? `$${b}=${q - k}$에서 $x${sgn(-p)}=${-(q - k)}$ 또는 $x${sgn(-p)}=${q - k}$이므로 ${orX(inner)}이다.`
          : `$${b}=${q - k}$에서 우변이 음수이고 절댓값은 음수가 될 수 없으므로 이 식을 만족하는 실수 $x$는 없다.`,
        `따라서 모든 실근의 곱은 $${all.map((v, i) => (i ? wrapNeg(v) : `${v}`)).join("\\times ")}=${product}$이다.`,
      ],
    };
  },
  check([s, qt, kt]) {
    // 발문의 글에서 p, q, k를 읽고, 정수를 하나씩 넣어 등식이 성립하는 것을 모은다(풀이 함수의 경우 나누기를 쓰지 않는다).
    const p = -int(coef(E(`x${s}`), "x", 0));
    const [q, k] = [Number(qt), Number(kt)];
    const roots = range(-80, 80).filter(
      (v) => Math.abs(Math.abs(v - p) - q) === k,
    );
    need(roots.length >= 2);
    return res(
      n(roots.reduce((a, b) => a * b, 1)),
      roots.map((v) => eq("x", n(v))),
    );
  },
});

/**
 * |x-p|-|x-q|=k(p<q, 0<|k|<q-p). 두 바깥 범위에서는 좌변이 상수(p-q 또는 q-p)여서 등식이 성립하지 않고, 가운데
 * 범위에서만 해가 하나 나온다 — 두 절댓값의 «합»(공개 sum-of-two-absolutes)은 바깥 범위에서 해가 나오고 가운데에서
 * 없는 것과 반대다.
 */
const difference: HighSpec = spec({
  key: "difference-of-two-absolutes",
  format: "단답형",
  difficulty: "응용",
  title: "두 절댓값의 차가 주어진 방정식",
  ability: "reasoning",
  plan: "두 경계로 수를 세 범위로 나누고 각 범위에서 절댓값 기호를 없앤다.",
  why: "바깥 두 범위에서는 좌변이 상수가 되어 등식이 성립하지 않음을 보이고, 가운데 범위의 해가 범위에 드는지 확인해야 한다.",
  concepts: [1, 2],
  pre: [ABS.absolute, ABS.sign, ABS.linear],
  prompt: "방정식 $|x@|-|x@|=@$의 해를 구하시오.",
  args: [],
  more: {
    domain: "|x-p|-|x-q|=k에서 p<q는 ±8 이하(0 제외), k는 ±1~15",
    when: "|k|<q-p(가운데 범위에 해가 있다)이고 p+q+k가 짝수(해가 정수). 해가 0이 아니다.",
    branch: "해가 두 경계의 가운데보다 큼 / 작음",
    load: "k의 절댓값 15 이하",
    each: () =>
      spread(
        grid(span(-8, 8), span(-8, 8), nonzero(15)).filter(
          ([p, q, k]) => p < q && p && q && Math.abs(k) < q - p,
        ),
        "x07-difference-two",
      ),
    test: (p: number, q: number, k: number) =>
      ((p + q + k) % 2 !== 0 && "해가 정수가 아님") ||
      (p + q + k === 0 && "해가 0"),
    // x를 x+h로 옮기면 p, q만 바뀌고, x를 -x로 바꾸면 두 경계가 맞바뀌어 k의 부호가 바뀐다.
    twin: (p: number, q: number, k: number) => `${q - p}|${Math.abs(k)}`,
    same: (p: number, q: number, k: number) => [
      absKey([(p + q + k) / 2], [p, q]),
    ],
    // 갈래가 둘이라 한 갈래가 둘까지만 들어간다(넷).
    count: 4,
  },
  make(p: number, q: number, k: number) {
    const r = (p + q + k) / 2;
    const L = (a: number, b: number) =>
      `${a < 0 ? "-" : ""}x${b ? sgn(b) : ""}`;
    return {
      branch:
        k > 0
          ? "해가 두 경계의 가운데보다 큼"
          : "해가 두 경계의 가운데보다 작음",
      slots: [sgn(-p), sgn(-q), k],
      answer: `$x=${r}$`,
      steps: [
        `$x<${p}$일 때 절댓값 기호 안의 두 식은 모두 음수이므로 좌변은 $(${L(-1, p)})-(${L(-1, q)})=${p - q}$이다. 좌변이 늘 $${p - q}$이어서 등식이 성립하지 않는다.`,
        `$${p}\\leq x<${q}$일 때 좌변은 $(${L(1, -p)})-(${L(-1, q)})=2x${p + q ? sgn(-p - q) : ""}$이므로 $2x${p + q ? sgn(-p - q) : ""}=${k}$에서 $x=${r}$이다.`,
        `이 값은 $${p}\\leq x<${q}$를 만족한다.`,
        `$x\\geq ${q}$일 때 절댓값 기호 안의 두 식은 모두 $0$ 이상이므로 좌변은 $(${L(1, -p)})-(${L(1, -q)})=${q - p}$이다. 좌변이 늘 $${q - p}$이어서 등식이 성립하지 않는다.`,
        `따라서 해는 $x=${r}$이다.`,
      ],
    };
  },
  check([s, t, k]) {
    const r = rootsOf(`|x${s}|-|x${t}|=${k}`);
    need(r.kept.length === 1 && !r.many);
    return res(
      orRoots(r.kept),
      r.kept.map((z) => eq("x", z)),
    );
  },
});

/* ── 기본 ──────────────────────────────────────────────────────────────── */

/**
 * |ax+b|=|ax+d|(b≠d). 두 식이 같은 경우는 b=d가 되어 성립하지 않으므로 해가 하나뿐이다 — 공개 two-linear-absolutes-equal
 * (x의 계수가 다름)은 두 경우에서 해가 하나씩 나온다.
 */
const sameSlope: HighSpec = spec({
  key: "absolutes-with-equal-coefficients",
  format: "단답형",
  difficulty: "기본",
  title: "x의 계수가 같은 두 일차식의 절댓값이 같은 방정식",
  ability: "reasoning",
  plan: "두 수의 절댓값이 같으면 서로 같거나 부호만 다르다는 것으로 두 경우로 나눈다.",
  why: "두 식이 같은 경우는 x가 지워져 성립하지 않음을 보고 버려야 한다.",
  concepts: [1],
  pre: [ABS.absolute, ABS.opposite, ABS.linear],
  prompt: "방정식 $|@|=|@|$의 해를 구하시오.",
  args: [],
  more: {
    domain: "|ax+b|=|ax+d|에서 a는 1~4, b<d는 ±1~15",
    when: "해 -(b+d)/(2a)가 0이 아닌 정수이다. 세 수의 최대공약수는 1.",
    branch: "해가 양수 / 음수",
    load: "해의 절댓값 15 이하",
    each: () =>
      spread(
        grid(span(1, 4), nonzero(15), nonzero(15)).filter(([, b, d]) => b < d),
        "x07-equal-coefficients",
      ),
    test: (a: number, b: number, d: number) => {
      const r = -(b + d) / (2 * a);
      const g = (x: number, y: number): number =>
        y ? g(y, x % y) : Math.abs(x);
      return (
        (!Number.isInteger(r) && "해가 정수가 아님") ||
        (!r && "해가 0") ||
        (g(g(a, b), d) !== 1 && "공약수") ||
        (Math.abs(r) > 15 && "해가 큼")
      );
    },
    // x를 x+h로 옮기면 b, d가 함께 ah만큼 바뀌고, x를 -x로 바꾸면 b, d의 부호가 바뀌어 차례가 맞바뀐다.
    twin: (a: number, b: number, d: number) => `${a}|${d - b}`,
    same: (a: number, b: number, d: number) => [
      absKey([-(b + d) / (2 * a)], [-b / a, -d / a]),
    ],
    // 갈래가 둘이라 한 갈래가 둘까지만 들어간다(넷).
    count: 4,
  },
  make(a: number, b: number, d: number) {
    const r = -(b + d) / (2 * a);
    const lin = (u: number, v: number) =>
      `${u === 1 ? "" : u === -1 ? "-" : u}x${sgn(v)}`;
    const [f, g] = [lin(a, b), lin(a, d)];
    const ax = a === 1 ? "x" : `${a}x`;
    return {
      branch: r > 0 ? "해가 양수" : "해가 음수",
      slots: [f, g],
      answer: `$x=${r}$`,
      steps: [
        `두 수의 절댓값이 같으면 두 수는 서로 같거나 부호만 다르다. 따라서 $${f}=${g}$ 또는 $${f}=-(${g})$이다.`,
        `$${f}=${g}$의 양변에서 $${ax}$를 빼면 좌변은 $${b}$, 우변은 $${d}$이므로 이 식은 성립하지 않는다.`,
        `$${f}=-(${g})$에서 괄호를 풀면 $${f}=${lin(-a, -d)}$이다.`,
        `이를 정리하면 $${2 * a}x=${-b - d}$이므로 $x=${r}$이다.`,
        `따라서 해는 $x=${r}$이다.`,
      ],
    };
  },
  check([f, g]) {
    const r = rootsOf(`|${f}|=|${g}|`);
    need(r.kept.length === 1 && !r.many);
    return res(
      orRoots(r.kept),
      r.kept.map((z) => eq("x", z)),
    );
  },
});

/* ── 심화하 ────────────────────────────────────────────────────────────── */

/** |x-p|+|x-q|=εx+b(p<q, ε=±1)의 세 범위의 후보와 범위에 드는지 */
function sumLineCase(e: number, p: number, q: number, b: number) {
  const cand = [(p + q - b) / (2 + e), e * (q - p - b), (p + q + b) / (2 - e)];
  const ok = [cand[0] < p, cand[1] >= p && cand[1] < q, cand[2] >= q];
  const kept = cand.filter((_, i) => ok[i]);
  return { cand, ok, kept, sum: kept.reduce((a, v) => a + v, 0) };
}

/**
 * |x-p|+|x-q|=±x+b. 좌변이 세 범위에서 -2x+(p+q), q-p, 2x-(p+q)로 바뀌어 범위마다 일차방정식을 풀고, 그 해가 범위에
 * 드는지 하나씩 가려야 한다 — 공개 sum-of-two-absolutes(우변이 상수)는 가운데 범위가 늘 «해 없음» 또는 «무수히
 * 많음»이고, 공개 square-equals-sum-of-two-absolutes는 좌변이 이차식이다. 우변이 일차식이면 가운데 범위에서도 해가
 * 나올 수 있고, 세 후보 가운데 버릴 것이 범위마다 다르다(좌변은 아래로 볼록하여 일차식과 많아야 두 번 만난다).
 */
const sumEqualsLine: HighSpec = spec({
  key: "sum-of-two-absolutes-equals-linear",
  format: "단답형",
  difficulty: "심화하",
  title: "두 절댓값의 합이 일차식과 같은 방정식의 모든 실근의 합",
  ability: "reasoning",
  plan: "두 경계로 수를 세 범위로 나누어 범위마다 절댓값 기호를 없애고, 구한 값이 그 범위에 드는지 확인한다.",
  why: "세 범위에서 얻은 후보 가운데 범위에 들지 않는 것을 버려야 하고, 버릴 후보가 범위마다 다르다.",
  concepts: [1, 2],
  pre: [ABS.absolute, ABS.sign, ABS.linear],
  prompt: "방정식 $|x@|+|x@|=@$의 모든 실근의 합을 구하시오.",
  args: [],
  more: {
    domain: "|x-p|+|x-q|=εx+b에서 ε은 ±1, p<q는 ±6 이하(0 제외), b는 ±12 이하",
    when: "세 범위의 후보가 모두 정수이고 경계 p, q와 같지 않다. 실근이 하나 이상이고, 버린 후보의 합이 0이 아니다(범위를 보지 않고 셋을 모두 더하면 답이 달라진다).",
    // 기울기가 ±1이어서 실근은 늘 둘이다(접하는 경우는 후보가 경계와 같아 뺐다). 버리는 후보가 어느 범위인지로 나눈다.
    branch: "가운데 범위의 후보를 버림 / 바깥 범위의 후보를 버림",
    load: "b의 절댓값 12 이하",
    each: () =>
      spread(
        grid([1, -1], span(-6, 6), span(-6, 6), span(-12, 12)).filter(
          ([, p, q]) => p < q && p && q,
        ),
        "x07-sum-equals-linear",
      ),
    test: (e: number, p: number, q: number, b: number) => {
      const { cand, kept, sum } = sumLineCase(e, p, q, b);
      return (
        (cand.some((v) => !Number.isInteger(v)) && "후보가 정수가 아님") ||
        (cand.some((v) => v === p || v === q) && "후보가 경계") ||
        (!kept.length && "실근 없음") ||
        (cand.reduce((a, v) => a + v, 0) === sum && "버린 후보의 합이 0")
      );
    },
    // x를 x+h로 옮기면 p, q가 h만큼 줄고 b가 εh만큼 늘어 q-p와 b+εp가 그대로다. x를 -x로 바꾸면 ε의 부호가 바뀌고
    // 두 경계가 -q, -p로 맞바뀌어 b+εq가 그 자리에 온다.
    twin: (e: number, p: number, q: number, b: number) => [
      `${e}|${q - p}|${b + e * p}`,
      `${-e}|${q - p}|${b + e * q}`,
    ],
    same: (e: number, p: number, q: number, b: number) => [
      absKey(sumLineCase(e, p, q, b).kept, [p, q]),
    ],
    // 갈래가 둘이라 한 갈래가 둘까지만 들어간다(넷).
    count: 4,
  },
  make(e: number, p: number, q: number, b: number) {
    const { cand, ok, kept, sum } = sumLineCase(e, p, q, b);
    const rhs = `${e < 0 ? "-" : ""}x${b ? sgn(b) : ""}`;
    const say = (i: number, range: string) =>
      ok[i]
        ? `이 값은 $${range}$를 만족한다.`
        : `이 값은 $${range}$를 만족하지 않으므로 버린다.`;
    return {
      branch: ok[1] ? "바깥 범위의 후보를 버림" : "가운데 범위의 후보를 버림",
      slots: [sgn(-p), sgn(-q), rhs],
      answer: `$${sum}$`,
      steps: [
        `$x<${p}$일 때 좌변은 $-(x${sgn(-p)})-(x${sgn(-q)})=-2x${p + q ? sgn(p + q) : ""}$이므로 $-2x${p + q ? sgn(p + q) : ""}=${rhs}$에서 $x=${cand[0]}$이다. ${say(0, `x<${p}`)}`,
        `$${p}\\leq x<${q}$일 때 좌변은 $(x${sgn(-p)})-(x${sgn(-q)})=${q - p}$이므로 $${q - p}=${rhs}$에서 $x=${cand[1]}$이다. ${say(1, `${p}\\leq x<${q}`)}`,
        `$x\\geq ${q}$일 때 좌변은 $(x${sgn(-p)})+(x${sgn(-q)})=2x${p + q ? sgn(-p - q) : ""}$이므로 $2x${p + q ? sgn(-p - q) : ""}=${rhs}$에서 $x=${cand[2]}$이다. ${say(2, `x\\geq ${q}`)}`,
        kept.length === 1
          ? `따라서 실근은 $x=${kept[0]}$ 하나뿐이고, 모든 실근의 합은 $${sum}$이다.`
          : `따라서 실근은 ${orX(kept)}이고, 모든 실근의 합은 $${kept[0]}${sgn(kept[1])}=${sum}$이다.`,
      ],
    };
  },
  check([s, t, rhs]) {
    // 발문의 방정식을 범위마다 풀어 범위에 드는 근만 모은다(`absolute.ts`의 풀이 — 저작 쪽 계산을 쓰지 않는다).
    const r = rootsOf(`|x${s}|+|x${t}|=${rhs}`);
    need(r.kept.length >= 1 && !r.many);
    return res(
      sumOf(r.kept),
      r.kept.map((z) => eq("x", z)),
    );
  },
});

export const x07Extra: readonly HighSpec[] = [
  sameSlope,
  nested,
  difference,
  sumEqualsLine,
];
