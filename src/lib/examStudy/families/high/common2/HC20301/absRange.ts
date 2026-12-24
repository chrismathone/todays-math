/**
 * 심화하 · 단답형 (통합 — HC10207 절댓값) — 닫힌 구간에서 정의된 a|x−p|+b|x−q| 의 치역 {y | m ≤ y ≤ M} 의 m+M.
 * 결정적인 판단(둘): 꺾이는 점 p, q 가 정의역의 안인지 밖인지를 가려 안에 든 꺾이는 점만 후보로 삼고, 구간마다 일차함수이므로
 * 최댓값 · 최솟값은 정의역의 두 끝과 안에 든 꺾이는 점에서의 함숫값 가운데에서 나온다.
 * 흔한 오해 «두 끝만 본다» · «정의역 밖의 꺾이는 점도 넣는다»는 모든 문항에서 다른 답을 낸다(test).
 */
import { eq, n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { steady, valueAt } from "./kit";

const VALUE = "m2-04-01-c3";
const ABS = "h1-02-07-c1";

/** 계수 a, 꺾이는 점 p, 계수 b, 꺾이는 점 q(p<q), 정의역 [s, t] */
type A = [a: number, p: number, b: number, q: number, s: number, t: number];
const inner = (p: number) => (p ? `x${p > 0 ? "-" : "+"}${Math.abs(p)}` : "x");
const head = (k: number) => (k === 1 ? "" : k === -1 ? "-" : `${k}`);
const fText = (a: number, p: number, b: number, q: number) =>
  `${head(a)}|${inner(p)}|${b < 0 ? "-" : "+"}${Math.abs(b) === 1 ? "" : Math.abs(b)}|${inner(q)}|`;
const domText = (s: number, t: number) => `${s}\\le x\\le ${t}`;
function readDom(text: string) {
  const m = /^(-?\d+)\\le x\\le (-?\d+)$/.exec(String(text).trim());
  if (!m) throw Error(`정의역을 읽지 못했다: ${text}`);
  const [s, t] = [Number(m[1]), Number(m[2])];
  need(s < t, "정의역이 비었다");
  return [s, t] as const;
}
/** 식의 글에서 꺾이는 점(절댓값 안이 0이 되는 x)을 읽는다 */
function kinksOf(f: string) {
  return [...f.matchAll(/\|x(?:([+-])(\d+))?\|/g)].map((m) =>
    m[1] ? (m[1] === "-" ? +m[2] : -m[2]) : 0,
  );
}
function rangeOf(f: string, s: number, t: number, ks: readonly number[]) {
  const pts = [s, t, ...ks.filter((k) => s < k && k < t)];
  const vs = pts.map((x) => valueAt(f, x));
  return { pts, m: Math.min(...vs), M: Math.max(...vs) };
}
const solveSlots = ([dt, ft]: readonly string[]) => {
  const [s, t] = readDom(String(dt));
  const r = rangeOf(String(ft), s, t, kinksOf(String(ft)));
  return `${r.m + r.M}|${r.m}|${r.M}`;
};
const KINDS = ["꺾이는 점이 둘 다 안", "꺾이는 점 하나만 안"];

export const absRange = spec<A>({
  key: "range-of-two-absolute-values-on-interval",
  format: "단답형",
  difficulty: "심화하",
  title: "닫힌 구간에서 절댓값이 둘 든 함수의 치역",
  ability: "reasoning",
  plan: "꺾이는 점이 정의역 안에 있는지 가려, 정의역의 두 끝과 안에 든 꺾이는 점에서의 함숫값을 견주어 최댓값과 최솟값을 구한다.",
  why: "꺾이는 점 사이마다 그래프가 직선이므로 최댓값과 최솟값은 두 끝과 정의역 안의 꺾이는 점에서만 나오고, 정의역 밖의 꺾이는 점은 쓰지 않는다.",
  concepts: [2, 3],
  pre: [VALUE, ABS],
  prompt:
    "정의역이 $\\{x\\mid @\\}$인 함수 $f(x)=@$의 치역이 $\\{y\\mid m\\le y\\le M\\}$일 때, $m+M$의 값을 구하시오.",
  args: [],
  more: {
    domain:
      "계수 a는 1 · 2 · −1, b는 ±1 · ±2(a+b ≠ 0), 꺾이는 점 p < q 는 −3 ~ 3, 정의역의 끝은 −5 ~ 5",
    when: "꺾이는 점이 하나 이상 정의역 안에 있다. 두 끝만 본 답 · 정의역 밖의 꺾이는 점까지 넣은 답(꺾이는 점이 밖에 있을 때) · 꺾이는 점만 본 답이 정답과 다르다. 답이 0 이 아니고 발문에 보이지 않는다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: KINDS.join(" / "),
    load: "함숫값의 절댓값 20 이하",
    each: () =>
      spread(
        grid(
          [1, 2, -1],
          span(-3, 3),
          [1, 2, -1, -2],
          span(-3, 3),
          span(-5, 5),
          span(-5, 5),
        ).filter(
          ([a, p, b, q, s, t]) => p < q && a + b !== 0 && s < t && t - s <= 7,
        ),
        "h2-0301-abs-range",
      ) as A[],
    test: (a, p, b, q, s, t) => {
      const f = fText(a, p, b, q);
      const inside = [p, q].filter((k) => s < k && k < t);
      const r = rangeOf(f, s, t, [p, q]);
      const ends = [s, t].map((x) => valueAt(f, x));
      const all = [s, t, p, q].map((x) => valueAt(f, x));
      const kinkOnly = inside.map((x) => valueAt(f, x));
      const ans = r.m + r.M;
      const slots = [domText(s, t), f];
      return (
        (!inside.length && "꺾이는 점이 밖") ||
        ([s, t].some((x) => x === p || x === q) && "끝이 꺾이는 점") ||
        (r.pts.some((x) => Math.abs(valueAt(f, x)) > 20) && "함숫값이 큼") ||
        (!ans && "답이 0") ||
        (Math.min(...ends) + Math.max(...ends) === ans &&
          "두 끝만 보아도 같은 답") ||
        (inside.length < 2 &&
          Math.min(...all) + Math.max(...all) === ans &&
          "밖의 꺾이는 점을 넣어도 같은 답") ||
        (Math.min(...kinkOnly) + Math.max(...kinkOnly) === ans &&
          "꺾이는 점만 보아도 같은 답") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    twin: (...args) => args.join("|"),
    // 정의역과 식을 함께 옮기거나(x → x+h) 좌우를 뒤집어도(x → −x, 꺾이는 점의 차례가 바뀜) 같은 문항이다.
    same: (a, p, b, q, s, t) => {
      const fwd = `${a},${b}|${q - p}|${p - s},${t - s}`;
      const back = `${b},${a}|${q - p}|${t - q},${t - s}`;
      return [`h2f1:absrange:${fwd < back ? fwd : back}`];
    },
    count: 10,
  },
  make(a, p, b, q, s, t) {
    const f = fText(a, p, b, q);
    const r = rangeOf(f, s, t, [p, q]);
    const inside = [p, q].filter((k) => s < k && k < t);
    const outside = [p, q].filter((k) => !inside.includes(k));
    const vals = r.pts
      .slice()
      .sort((u, v) => u - v)
      .map((x) => `$f(${x})=${valueAt(f, x)}$`)
      .join(", ");
    return {
      branch: KINDS[inside.length === 2 ? 0 : 1],
      slots: [domText(s, t), f],
      answer: `$${r.m + r.M}$`,
      steps: [
        `$f(x)$는 절댓값 안이 $0$이 되는 $x=${p}$, $x=${q}$에서 꺾이고, 꺾이는 점 사이에서는 그래프가 직선이다.`,
        outside.length
          ? `정의역 $${domText(s, t)}$ 안에 있는 꺾이는 점은 $x=${inside[0]}$뿐이고, $x=${outside[0]}$은 정의역 밖이므로 쓰지 않는다.`
          : `두 꺾이는 점 $x=${p}$, $x=${q}$는 모두 정의역 $${domText(s, t)}$ 안에 있다.`,
        `따라서 최댓값과 최솟값은 정의역의 두 끝과 안에 든 꺾이는 점에서의 함숫값 가운데에서 나오고, ${vals}이다.`,
        `그러므로 $M=${r.M}$, $m=${r.m}$이고 $m+M=${r.m}${r.M < 0 ? "" : "+"}${r.M}=${r.m + r.M}$이다.`,
      ],
    };
  },
  check([dt, ft]) {
    // 인쇄된 정의역과 식을 읽어 꺾이는 점을 다시 찾고, 두 끝과 안에 든 꺾이는 점에서의 함숫값을 견준다.
    const [s, t] = readDom(String(dt));
    const f = String(ft);
    const r = rangeOf(f, s, t, kinksOf(f));
    return res(num(r.m + r.M), [eq("M", num(r.M)), eq("m", num(r.m))]);
  },
});
