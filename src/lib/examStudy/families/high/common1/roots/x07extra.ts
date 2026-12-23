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

/* ── 심화하 ─────────────────────────────────────────────────────────────── */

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
  difficulty: "심화하",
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

export const x07Extra: readonly HighSpec[] = [nested];
