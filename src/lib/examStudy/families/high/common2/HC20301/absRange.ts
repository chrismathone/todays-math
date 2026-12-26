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

/** 첫 독립 검토(msg_3a4c64a7e00f)를 지난 다섯 — 맨 앞에 두어 다시 뽑히지 않게 한다. 나머지 자리만 새로 고른다. */
const KEEP: readonly A[] = [
  [1, -3, 2, 3, -2, 4],
  [-1, -2, -2, -1, -3, 0],
  [1, 0, 2, 1, -2, 3],
  [-1, -3, -2, -1, -4, 1],
  [-1, -1, -2, 1, -2, 2],
];
const isKept = (args: readonly number[]) =>
  KEEP.some((k) => k.every((v, i) => v === args[i]));
const gcd = (x: number, y: number): number => (y ? gcd(y, x % y) : Math.abs(x));
/** 계수의 비(부호 · 배수를 걷음)와 꺾이는 점 사이의 거리 — 좌우를 뒤집으면 계수의 차례가 바뀐다 */
const ratio = (x: number, y: number) => {
  const g = gcd(x, y) * Math.sign(x);
  return `${x / g},${y / g}`;
};
function shapeOf(a: number, p: number, b: number, q: number) {
  const fwd = `${ratio(a, b)}|${q - p}`;
  const back = `${ratio(b, a)}|${q - p}`;
  return fwd < back ? fwd : back;
}
const KEPT_SHAPES = new Set(KEEP.map(([a, p, b, q]) => shapeOf(a, p, b, q)));

/**
 * 잘못된 풀이(검토 붙임 5 — «틀리게 풀어도 정답»): 두 끝만 · 꺾이는 점만 보거나, 정의역 밖의 꺾이는 점까지 넣는다. 어느 것으로
 * 풀어도 정답과 다른 값이 나와야 한다. 최댓값 · 최솟값을 주는 점을 빠뜨리는 잘못은 그 값이 한 점에서만 나오게 하여 막는다(test).
 */
function wrongs(f: string, s: number, t: number, p: number, q: number) {
  const inside = [p, q].filter((k) => s < k && k < t);
  const mM = (xs: number[]) => {
    const vs = xs.map((x) => valueAt(f, x));
    return Math.min(...vs) + Math.max(...vs);
  };
  const out: [string, number][] = [
    ["두 끝만", mM([s, t])],
    ["꺾이는 점만", mM(inside)],
  ];
  if (inside.length < 2) out.push(["밖의 꺾이는 점도", mM([s, t, p, q])]);
  return out;
}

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
      "계수 a는 1 · 2 · 3 · −1, b는 ±1 · ±2 · ±3(a+b ≠ 0), 꺾이는 점 p < q 는 −4 ~ 4(사이 6 이하), 정의역의 끝은 −5 ~ 5",
    when: "꺾이는 점이 하나 이상 정의역 안에 있다. 두 끝만 본 답 · 정의역 밖의 꺾이는 점까지 넣은 답(꺾이는 점이 밖에 있을 때) · 꺾이는 점만 본 답이 정답과 다르다. 최댓값 · 최솟값은 각각 한 점에서만 나온다(같은 값이 두 점이면 하나를 빠뜨려도 같은 답). 새로 고르는 문항은 남긴 다섯과 식의 꼴이 다르다. 답이 0 이 아니고 발문에 보이지 않는다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: KINDS.join(" / "),
    load: "함숫값의 절댓값 20 이하",
    each: () =>
      [
        ...KEEP,
        ...(spread(
          grid(
            [1, 2, 3, -1],
            span(-4, 4),
            [1, 2, 3, -1, -2, -3],
            span(-4, 4),
            span(-5, 5),
            span(-5, 5),
          ).filter(
            ([a, p, b, q, s, t]) =>
              p < q && a + b !== 0 && s < t && t - s <= 7 && q - p <= 6,
          ),
          "h2-0301-abs-range",
        ) as A[]),
      ] as A[],
    test: (a, p, b, q, s, t) => {
      const f = fText(a, p, b, q);
      const inside = [p, q].filter((k) => s < k && k < t);
      const r = rangeOf(f, s, t, [p, q]);
      const vs = r.pts.map((x) => valueAt(f, x));
      const ans = r.m + r.M;
      const slots = [domText(s, t), f];
      const kept = isKept([a, p, b, q, s, t]);
      return (
        (!inside.length && "꺾이는 점이 밖") ||
        ([s, t].some((x) => x === p || x === q) && "끝이 꺾이는 점") ||
        (r.pts.some((x) => Math.abs(valueAt(f, x)) > 20) && "함숫값이 큼") ||
        (!ans && "답이 0") ||
        (wrongs(f, s, t, p, q).some(([, w]) => w === ans) &&
          "틀리게 풀어도 같은 답") ||
        // 최댓값 · 최솟값이 한 점에서만 나와야 한다 — 같은 값이 둘이면 하나를 빠뜨려도 같은 답이다(검토 168 · 169 · 170 · 172).
        ((vs.filter((v) => v === r.M).length > 1 ||
          vs.filter((v) => v === r.m).length > 1) &&
          "최댓값 · 최솟값이 두 점에서") ||
        // 새로 고르는 문항은 남긴 다섯과 식의 꼴(계수의 비 · 꺾이는 점 사이)이 달라야 한다(검토 166 · 174).
        (!kept &&
          KEPT_SHAPES.has(shapeOf(a, p, b, q)) &&
          "남긴 문항과 식의 꼴이 같음") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    twin: (...args) => args.join("|"),
    // 정의역과 식을 함께 옮기거나(x → x+h), 좌우를 뒤집거나(x → −x, 꺾이는 점의 차례가 바뀜), 부호를 바꾸거나(f → −f),
    // 가로 · 세로로 늘여도(거리 · 계수의 배수) 같은 문항이다. 새로 고르는 문항은 식의 꼴도 서로 달라야 한다.
    same: (a, p, b, q, s, t) => {
      const h = gcd(gcd(q - p, p - s), t - s);
      const fwd = `${ratio(a, b)}|${(q - p) / h}|${(p - s) / h},${(t - s) / h}`;
      const back = `${ratio(b, a)}|${(q - p) / h}|${(t - q) / h},${(t - s) / h}`;
      const keys = [`h2f1:absrange:${fwd < back ? fwd : back}`];
      if (!isKept([a, p, b, q, s, t]))
        keys.push(`h2f1:absrangeshape:${shapeOf(a, p, b, q)}`);
      return keys;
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
