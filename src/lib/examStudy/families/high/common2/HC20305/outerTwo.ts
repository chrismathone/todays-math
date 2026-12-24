/**
 * 응용 · 객관식 — g(x)=ax+b, h(x)=cx+d 와 (h∘(g∘f))(x)=(이차식)에서 이차함수 f(x)의 최솟값(최댓값).
 * 결정적인 판단: 결합법칙으로 h∘(g∘f)=(h∘g)∘f 이고, 바깥의 h∘g 를 먼저 하나의 일차함수 Kx+L 로 만든 뒤 K·f(x)+L=(주어진
 * 식)을 f(x)에 대하여 푼다.
 * 묶음 «안쪽 · 바깥쪽 함수 구하기»에 더하는 판단: 바깥 함수가 둘이라 그 합성을 먼저 만든다(유형 2 는 바깥이 하나).
 * 오답(모두 실제 오해로 끝까지 푼 값): 합성의 차례를 바꾸어 g∘h 로 놓음 · g 를 빼고 h 만 되돌림 · h 를 빼고 g 만 되돌림 ·
 * 되돌리지 않고 h∘g 를 한 번 더 씌움 · 주어진 식의 꼭짓점의 y 좌표를 그대로 씀 · h∘g 의 상수항을 빼지 않고 더함.
 */
import {
  coef,
  E,
  eq,
  int,
  n as num,
  need,
  plus,
  put,
  res,
  show,
  type Sum,
  times,
  val,
} from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, spread } from "../../common1/grid";
import {
  C,
  cf,
  linText,
  pickFour,
  picksByMark,
  realValues,
  sgn,
  shift,
  steady,
} from "./kit";

const VERTEX = "m3-04-01-c15";
const KIND = ["최솟값", "최댓값"] as const;

/** g 의 a, b · h 의 c, d · f(x)=α(x−m)²+k 의 α, m, k · 보일 오답의 차례 o */
type A = [
  a: number,
  b: number,
  c: number,
  d: number,
  alpha: number,
  m: number,
  k: number,
  o: number,
];
type Base = [
  a: number,
  b: number,
  c: number,
  d: number,
  alpha: number,
  m: number,
  k: number,
];

const fOf = (alpha: number, m: number, k: number) =>
  C([alpha, -2 * alpha * m, alpha * m * m + k]);
function build(...[a, b, c, d, alpha, m, k]: Base) {
  const K = a * c;
  const L = c * b + d;
  const f = fOf(alpha, m, k);
  const F = f.times(K).plus(L);
  return { K, L, f, F, slots: [linText(a, b), linText(c, d), F.tex] };
}
/** 오해마다 끝까지 푼 값(주어진 식의 꼭짓점의 y 좌표 E 에서). 정수가 아닌 것도 그대로 둔다. */
function misreads(...[a, b, c, d, alpha, m, k]: Base): [number, string][] {
  const { K, L } = build(a, b, c, d, alpha, m, k);
  const kind = KIND[alpha > 0 ? 0 : 1];
  const Ev = K * k + L;
  const gh = a * d + b;
  return [
    [
      (Ev - gh) / K,
      `합성의 차례를 바꾸어 $(g\\circ h)(x)=${linText(K, gh)}$로 놓고 $f(x)$를 구해 그 꼭짓점의 $y$좌표를 ${kind}으로 본 값이다.`,
    ],
    [
      (Ev - d) / c,
      `$g$를 빼고 $h(f(x))$가 주어진 식과 같다고 보아 $f(x)$를 구해 그 꼭짓점의 $y$좌표를 ${kind}으로 본 값이다.`,
    ],
    [
      (Ev - b) / a,
      `$h$를 빼고 $g(f(x))$가 주어진 식과 같다고 보아 $f(x)$를 구해 그 꼭짓점의 $y$좌표를 ${kind}으로 본 값이다.`,
    ],
    [
      K * Ev + L,
      `$h\\circ g$를 되돌리지 않고 주어진 식에 한 번 더 씌워 $f(x)$로 보고 그 꼭짓점의 $y$좌표를 ${kind}으로 본 값이다.`,
    ],
    [
      Ev,
      `주어진 식의 꼭짓점의 $y$좌표 $${Ev}$를 그대로 $f(x)$의 ${kind}으로 본 값이다.`,
    ],
    [
      (Ev + L) / K,
      `$(h\\circ g)(x)=${linText(K, L)}$의 상수항 $${L}$을 빼지 않고 더해 $f(x)$를 구한 값이다.`,
    ],
  ];
}
/** 보기로 쓸 오답 — 정수이고 서로 다르며 정답과 다르고 절댓값 60 이하 */
const valuesOf = (...base: Base) =>
  realValues(
    base[6],
    misreads(...base).filter(([v]) => Math.abs(v) <= 60),
  );

const value = (s: Sum) => {
  const v = val(s);
  return Number(v.n) / Number(v.d);
};
/** 이차식의 꼭짓점의 y 좌표 */
const topOf = (s: Sum) => {
  const [c2, c1, c0] = [2, 1, 0].map((e) => value(coef(s, "x", e)));
  return c0 - (c1 * c1) / (4 * c2);
};
/** 일차식 u 를 «되돌려» (s−상수)/기울기 로 */
const undo = (s: Sum, u: Sum) => {
  const [k, l] = [1, 0].map((e) => value(coef(u, "x", e)));
  return times(plus(s, num(-l)), num(1, k));
};
/**
 * 오해의 값을 인쇄된 g, h, 주어진 식에서 따로 다시 구한다 — 식을 되돌려 f 를 만들고 그 꼭짓점을 읽는다. 대안(h 를 먼저,
 * 다음에 g 를 하나씩 되돌림)은 정답과 같아야 한다.
 */
function auditOf(...base: Base): string | false {
  const { slots } = build(...base);
  const [g, h, F] = slots.map((t) => E(t));
  const hg = put(h, "x", g);
  const gh = put(g, "x", h);
  const forward = plus(times(F, coef(hg, "x", 1)), coef(hg, "x", 0));
  const found = [
    topOf(undo(F, gh)),
    topOf(undo(F, h)),
    topOf(undo(F, g)),
    topOf(forward),
    topOf(F),
    topOf(times(plus(F, coef(hg, "x", 0)), num(1, int(coef(hg, "x", 1))))),
  ];
  const k = base[6];
  if (topOf(undo(undo(F, h), g)) !== k)
    return "h, g 를 하나씩 되돌린 값이 정답과 다름";
  if (found.includes(k)) return "오해가 정답을 냄";
  // 보기의 값을 만든 계산(misreads)이 설명대로 다시 구한 값과 같다 — 차례도 같다.
  const said = misreads(...base);
  if (said.some(([v], i) => Math.abs(v - found[i]) > 1e-9))
    return "오답 설명과 값이 다름";
  return false;
}

/** 인쇄된 g, h, 주어진 식으로 h∘g 와 f 를 다시 구하고 꼭짓점의 y 좌표를 찾는다. */
function solveSlots(slots: readonly string[], form: number) {
  const hg = put(E(slots[1]), "x", E(slots[0]));
  const K = int(coef(hg, "x", 1));
  const L = int(coef(hg, "x", 0));
  need(K !== 0, "h∘g 가 상수함수");
  const f = times(plus(E(slots[2]), num(-L)), num(1, K));
  const [f2, f1] = [2, 1].map((e) => int(coef(f, "x", e)));
  need(
    form === 0 ? f2 > 0 : f2 < 0,
    "묻는 것과 그래프의 볼록한 쪽이 맞지 않는다",
  );
  need(f1 % (2 * f2) === 0, "꼭짓점이 정수가 아니다");
  const p = -f1 / (2 * f2);
  return { hg, f, ans: int(put(f, "x", p)) };
}

export const outerTwo = spec<A>({
  key: "quadratic-from-two-outer-linear",
  format: "객관식",
  difficulty: "응용",
  title: "바깥 함수가 둘인 합성에서 구하는 이차함수의 최대 · 최소",
  ability: "problem_solving",
  plan: "결합법칙으로 h∘(g∘f)=(h∘g)∘f 로 보고 h∘g 를 먼저 일차함수로 만든 뒤, 주어진 식에서 f(x)를 풀어 꼭짓점을 읽는다.",
  why: "바깥 함수가 둘이므로 둘의 합성을 차례대로 만들어 한 번에 되돌려야 한다 — 차례를 바꾸거나 하나만 되돌리면 다른 f 가 나온다.",
  concepts: [2],
  pre: [VERTEX],
  bundle: "안쪽 · 바깥쪽 함수 구하기",
  prompt: KIND.map(
    (kind) =>
      `세 함수 $f(x)$, $g(x)=@$, $h(x)=@$가 모든 실수 $x$에 대하여 $(h\\circ (g\\circ f))(x)=@$를 만족시킬 때, 함수 $f(x)$의 ${kind}은?`,
  ),
  args: [],
  more: {
    domain:
      "a 는 2 · −2 · 3, b 는 −3 · −1 · 1 · 2, c 는 2 · −1 · 3, d 는 −2 · 1 · 3 · 4, f(x)=α(x−m)²+k 의 α 는 1 · −1, m 은 −2 · −1 · 1 · 2, k 는 −4 ~ 5 의 여섯 수",
    when: "h∘g 의 기울기의 절댓값이 2 이상. 오해로 끝까지 푼 값 가운데 정수이고 서로 다르며 정답과 다른 것이 넷 이상. g 를 빼고 h 만 되돌린 값이 정답과 다르다. 발문의 수를 하나 바꾸면 답이 바뀌거나 꼭짓점이 정수가 아니다.",
    branch: "h∘g 의 기울기가 양수 / 음수",
    load: "주어진 식의 계수의 절댓값 50 이하 · 보기의 절댓값 60 이하",
    each: function* () {
      const bases = spread(
        grid(
          [2, -2, 3],
          [-3, -1, 1, 2],
          [2, -1, 3],
          [-2, 1, 3, 4],
          [1, -1],
          [-2, -1, 1, 2],
          [-4, -3, -1, 2, 3, 5],
        ),
        "h2-0305-outer-two",
      ) as Base[];
      for (const base of bases) {
        if (Math.abs(base[0] * base[2]) < 2) continue;
        const vs = valuesOf(...base);
        if (vs.length < 4) continue;
        for (const o of picksByMark(
          vs.map(([v]) => v),
          base[6],
        ))
          yield [...base, o] as A;
      }
    },
    test: (a, b, c, d, alpha, m, k, o) => {
      const base: Base = [a, b, c, d, alpha, m, k];
      const { K, F, slots } = build(...base);
      const shown = pickFour(valuesOf(...base), o);
      const Fs = [0, 1, 2].map((e) => F.at("x", e).n);
      return (
        (Math.abs(K) < 2 && "h∘g 의 기울기가 작음") ||
        (shown.length < 4 && "오답이 모자람") ||
        (Fs.some((v) => Math.abs(v) > 50) && "계수가 큼") ||
        ((a - 1) * k + b === 0 && "g 를 빼도 같은 답") ||
        (echoes(`$${k}$`, slots.join(" ")) && "답이 발문에 보임") ||
        // 일차항의 부호만 바꾸면 그래프가 대칭으로 옮겨 최솟값은 같다 — f 까지 견준다(해설의 f(x)가 검산에 묶여 있다).
        (steady(slots, (t) => {
          const r = solveSlots(t, alpha > 0 ? 0 : 1);
          return `${r.ans}|${show(r.f)}`;
        }) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    audit: (a, b, c, d, alpha, m, k) => auditOf(a, b, c, d, alpha, m, k),
    twin: (a, b, c, d, alpha, m, k) => `${a}|${b}|${c}|${d}|${alpha}|${m}|${k}`,
    // 구할 f 와 h∘g 가 같으면 g, h 를 나누는 방법만 바꾼 같은 문항이다.
    same: (a, b, c, d, alpha, m, k) => [
      `h2f5:outer:${alpha}|${m}|${k}`,
      `h2f5:outer2:${a * c}|${c * b + d}`,
    ],
    count: 8,
    // 묶음에 더하는 판단: 바깥의 두 함수를 합성해 한 번에 되돌린다. 빼면 바깥의 h 만 되돌린다(g 를 뺌).
    drop: (a, b, c, d, alpha, m, k) => {
      const { K, L } = build(a, b, c, d, alpha, m, k);
      return `$${(K * k + L - d) / c}$`;
    },
  },
  make(a, b, c, d, alpha, m, k, o) {
    const base: Base = [a, b, c, d, alpha, m, k];
    const { K, L, f, F, slots } = build(...base);
    const kind = KIND[alpha > 0 ? 0 : 1];
    const hg = linText(K, L);
    return {
      branch: K > 0 ? "h∘g 의 기울기가 양수" : "h∘g 의 기울기가 음수",
      form: alpha > 0 ? 0 : 1,
      slots,
      answer: `$${k}$`,
      steps: [
        `결합법칙에서 $(h\\circ (g\\circ f))(x)=((h\\circ g)\\circ f)(x)$이다. $(h\\circ g)(x)=h(g(x))=${cf(c)}(${slots[0]})${sgn(d)}=${hg}$이므로 $((h\\circ g)\\circ f)(x)=${cf(K)}f(x)${sgn(L)}$이다.`,
        `따라서 $${cf(K)}f(x)${sgn(L)}=${F.tex}$이고, 이것을 $f(x)$에 대하여 풀면 $f(x)=${f.tex}=${cf(alpha)}(${shift(m)})^2${sgn(k)}$이다.`,
        `그러므로 $f(x)$는 $x=${m}$일 때 ${kind} $${k}$를 가진다.`,
      ],
      wrong: pickFour(valuesOf(...base), o).map(
        ([v, why]) => [`$${v}$`, why] as const,
      ),
    };
  },
  check(slots, form) {
    // 인쇄된 g, h 로 h∘g 를 다시 만들고, 주어진 식에서 f 를 풀어 꼭짓점의 y 좌표를 구한다.
    const s = solveSlots(slots.map(String), form);
    return res(num(s.ans), [eq("(h\\circ g)(x)", s.hg), eq("f(x)", s.f)]);
  },
});
