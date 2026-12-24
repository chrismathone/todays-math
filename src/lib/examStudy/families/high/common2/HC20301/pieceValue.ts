/**
 * 기본 · 단답형 — 구간을 나누어 정의한 함수에서 경계의 함숫값.
 * 결정적인 판단: 경계의 수가 어느 식의 범위에 드는가(부등호에 등호가 붙은 쪽). 두 식이 경계에서 다른 값을 가지므로
 * 쪽을 잘못 고르면 답이 달라진다.
 */
import { eq, n, need, res } from "../../check";
import { spec } from "../../spec";
import { grid, nonzero, span, spread } from "../../common1/grid";
import { polyText, valueAt, wrap } from "./kit";

const VALUE = "m2-04-01-c3";
const SYMBOL = "m2-04-01-c5";

/** 아래 식 a1x+b1, 위 식 x²+b2x+c2, 경계 p, 경계가 위 식에 드는가(1) 아래 식에 드는가(0), 경계 아래의 수 q */
type A = [
  a1: number,
  b1: number,
  b2: number,
  c2: number,
  p: number,
  up: number,
  q: number,
];
const low = (a1: number, b1: number) => polyText([a1, b1]);
const high = (b2: number, c2: number) => polyText([1, b2, c2]);
/** 범위의 글: 경계가 위 식에 들면 아래는 x<p · 위는 x≥p */
const conds = (p: number, up: number) =>
  up ? [`x<${p}`, `x\\geq ${p}`] : [`x\\leq ${p}`, `x>${p}`];

/** 경계의 두 값, 경계에서 쓰는 값, 경계 아래 q · 위 p+1 의 함숫값, 답 */
function vals(
  a1: number,
  b1: number,
  b2: number,
  c2: number,
  p: number,
  up: number,
  q: number,
) {
  const [lo, hi] = [a1 * p + b1, p * p + b2 * p + c2];
  const r = p + 1;
  const at = up ? hi : lo;
  const fq = a1 * q + b1;
  const fr = r * r + b2 * r + c2;
  return { lo, hi, at, fq, fr, sum: fq + at + fr };
}

/** «x<2» · «x\geq 2» 따위를 읽어 x=v 가 그 범위에 드는지 */
function within(cond: string, v: number): boolean {
  const m = /^x\s*(<|>|\\leq|\\geq)\s*(-?\d+)$/.exec(cond.trim());
  if (!m) throw Error(`범위를 읽지 못했다: ${cond}`);
  const t = Number(m[2]);
  return m[1] === "<"
    ? v < t
    : m[1] === ">"
      ? v > t
      : m[1] === "\\leq"
        ? v <= t
        : v >= t;
}

export const pieceValue = spec<A>({
  key: "piecewise-value-at-boundary",
  format: "단답형",
  difficulty: "기본",
  title: "구간을 나누어 정의한 함수의 경계에서의 함숫값",
  ability: "understanding",
  plan: "넣는 수가 어느 범위에 드는지 부등호의 등호까지 보고, 그 범위의 식에 넣는다.",
  why: "경계의 수는 등호가 붙은 쪽의 식으로만 계산하고, 두 식은 경계에서 값이 다르다.",
  concepts: [3],
  pre: [VALUE, SYMBOL],
  prompt:
    "함수 $f(x)=\\begin{cases} @ & (@) \\\\ @ & (@) \\end{cases}$에 대하여 $f(@)+f(@)+f(@)$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "아래 식 a1x+b1(a1은 ±1~±3, b1은 −5~5), 위 식 x²+b2x+c2(b2 · c2는 −4~4), 경계 p는 −2~3, 경계 아래의 수 q=p−1, 경계 위의 수 p+1",
    when: "두 식이 경계에서, 또 경계 위의 수에서 값이 다르다(어느 범위를 바꾸어도 답이 바뀐다). 함숫값의 절댓값 30 이하, 답이 0 이 아니다.",
    branch: "경계가 위 식에 듦 / 아래 식에 듦",
    load: "함숫값의 절댓값 30 이하",
    each: () =>
      spread(
        // q=p−1: 경계를 한 칸 옮기는 변조가 q 나 p 를 두 범위에 함께 넣거나 어느 범위에도 넣지 않게 된다.
        grid(
          nonzero(3),
          span(-5, 5),
          span(-4, 4),
          span(-4, 4),
          span(-2, 3),
          [0, 1],
        ).map(([a1, b1, b2, c2, p, up]) => [a1, b1, b2, c2, p, up, p - 1] as A),
        "h2-0301-piece-value",
      ),
    test: (a1, b1, b2, c2, p, up, q) => {
      const v = vals(a1, b1, b2, c2, p, up, q);
      const r = p + 1;
      return (
        (v.lo === v.hi && "경계에서 값이 같음") ||
        // 경계 위의 수 r 도 두 식이 다른 값을 내야 위 식의 범위가 답을 가른다.
        (a1 * r + b1 === v.fr && "경계 위의 수에서 두 식이 같음") ||
        // 위 식이 p 와 p+1 에서 같은 값이면(축에 대칭) 넣는 수를 바꾸어도 답이 그대로다.
        (v.hi === v.fr && "위 식이 p 와 p+1 에서 같음") ||
        ([v.lo, v.hi, v.fq, v.fr].some((t) => Math.abs(t) > 30) &&
          "함숫값이 큼") ||
        (!v.sum && "답이 0") ||
        (!b1 && !c2 && "상수항이 없음")
      );
    },
    // 답에 쓰이는 값: 경계에서 쓰는 값과 쓰지 않는 값, 경계 아래 · 위의 함숫값.
    twin: (a1, b1, b2, c2, p, up, q) => {
      const v = vals(a1, b1, b2, c2, p, up, q);
      return `${v.at}|${up ? v.lo : v.hi}|${v.fq}|${v.fr}`;
    },
    // 아래 식과 경계가 같은 두 문항은 첫 식을 바꾼다(HC20301 첫 검토 21·27).
    same: (a1, b1, _b2, _c2, p) => [`h2f1:piece:${a1}|${b1}|${p}`],
    count: 10,
  },
  make(a1, b1, b2, c2, p, up, q) {
    const v = vals(a1, b1, b2, c2, p, up, q);
    const r = p + 1;
    const [c1, c2t] = conds(p, up);
    const e1 = low(a1, b1);
    const e2 = high(b2, c2);
    const put = (e: string, t: number) => e.replace(/x/g, wrap(t));
    return {
      branch: up ? "경계가 위 식에 듦" : "경계가 아래 식에 듦",
      slots: [e1, c1, e2, c2t, q, p, r],
      answer: `$${v.sum}$`,
      steps: [
        `$${q}<${p}$이므로 $x=${q}$는 $${c1}$에 든다. 따라서 $f(${q})=${put(e1, q)}=${v.fq}$이다.`,
        `$x=${p}$는 등호가 붙은 $${up ? c2t : c1}$에 들므로 $f(${p})=${put(up ? e2 : e1, p)}=${v.at}$이다.`,
        `$${r}>${p}$이므로 $x=${r}$는 $${c2t}$에 들고 $f(${r})=${put(e2, r)}=${v.fr}$이다.`,
        `따라서 $f(${q})+f(${p})+f(${r})=${wrap(v.fq)}+${wrap(v.at)}+${wrap(v.fr)}=${v.sum}$이다.`,
      ],
    };
  },
  check([e1, c1, e2, c2, qt, pt, rt]) {
    // 인쇄된 두 범위로 넣는 수가 어느 식인지 정하고 그 식에 넣는다.
    const pick = (t: number) => {
      const [i1, i2] = [within(String(c1), t), within(String(c2), t)];
      need(i1 !== i2, "범위가 겹치거나 빈다");
      return valueAt(String(i1 ? e1 : e2), t);
    };
    const xs = [qt, pt, rt].map(Number);
    const fs = xs.map(pick);
    return res(
      n(fs.reduce((s, t) => s + t, 0)),
      xs.map((x, i) => eq(`f(${x})`, n(fs[i]))),
    );
  },
});
