/**
 * 심화하 · 객관식 (통합 — HC20204 합집합) — 범위로 주어진 정수의 집합 X 에서 정의된 함수의 치역 R 와, 범위로 주어진
 * 정수의 집합 A 에 대하여 n(R ∪ A).
 * 결정적인 판단(둘): 함숫값이 같은 원소는 치역에 한 번만 넣고(치역 ≠ 함숫값의 나열), 합집합의 원소의 개수는 겹치는 원소를
 * 한 번만 센다(n(R ∪ A)=n(R)+n(A)−n(R ∩ A)).
 * 오답(모두 끝까지 다시 세어 audit 이 맞춘다): 같은 함숫값을 따로 셈 · 겹치는 원소를 빼지 않음 · ∪ 를 ∩ 로 · 치역 대신
 * 정의역 · 앞의 둘을 함께 · A 의 원소의 개수를 w−u 로 · 겹치는 원소를 두 번 뺌. 보기에는 앞에서 서로 다른 넷이 들고,
 * 정답보다 큰 오해와 작은 오해의 차례를 문항마다 바꾸어 정답의 번호를 고르게 한다(큰 오해만 있으면 정답이 늘 ② · ③).
 * 정의역을 원소의 나열로 주면 원소 하나를 1 바꾸어도 답이 같은 것이 많아(칸 바꾸기 검사) 범위로 준다 — 바뀌는 것은 두 끝뿐이다.
 * 앞 개념은 이 차시의 것만 단다(HC20204 의 개념 목록은 아직 비어 있다 — `subsetCount` 와 같다).
 */
import { n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import { absText, listText, polyText, steady, valueAt } from "./kit";

const FUNC = "m2-04-01-c2";
const VALUE = "m2-04-01-c3";

/** 정의역 s ~ t, 식의 꼴(0 이차 · 1 절댓값), 계수 k, 축 · 꺾이는 점 h, 상수 c, A 의 두 끝 u ≤ w */
type A = [
  s: number,
  t: number,
  kind: number,
  k: number,
  h: number,
  c: number,
  u: number,
  w: number,
];
const fText = (kind: number, k: number, h: number, c: number) =>
  kind ? absText(k, h, c) : polyText([k, -2 * k * h, k * h * h + c]);
const range = (lo: number, hi: number) =>
  [...Array(hi - lo + 1).keys()].map((i) => lo + i);
function readRange(text: string, letter: "x" | "y") {
  const m = new RegExp(`^(-?\\d+)\\\\le ${letter}\\\\le (-?\\d+)$`).exec(
    String(text).trim(),
  );
  if (!m) throw Error(`범위를 읽지 못했다: ${text}`);
  const [lo, hi] = [Number(m[1]), Number(m[2])];
  need(lo <= hi, "범위가 비었다");
  return [lo, hi] as const;
}
function sizes(xs: readonly number[], f: string, u: number, w: number) {
  const vals = xs.map((x) => valueAt(f, x));
  const R = [...new Set(vals)].sort((p, q) => p - q);
  const inA = (y: number) => u <= y && y <= w;
  const nA = w - u + 1;
  const cap = R.filter(inA).length;
  const ans = R.length + nA - cap;
  return {
    vals,
    R,
    nA,
    cap,
    ans,
    wrongs: [
      xs.length + nA - cap, // 같은 함숫값을 따로 셈
      R.length + nA, // 겹치는 원소를 빼지 않음
      cap, // ∪ 를 ∩ 로
      xs.length + nA - xs.filter(inA).length, // 치역 대신 정의역
      xs.length + nA, // 같은 값도 따로 · 겹침도 그대로
      R.length + (w - u) - cap, // A 의 원소의 개수를 w−u 로
      R.length + nA - 2 * cap, // 겹치는 원소를 두 번 뺌
    ],
  };
}
const solveSlots = ([xt, ft, at]: readonly string[]) => {
  const [s, t] = readRange(String(xt), "x");
  const [u, w] = readRange(String(at), "y");
  return String(sizes(range(s, t), String(ft), u, w).ans);
};
type Why = (
  v: number,
  nX: number,
  nR: number,
  nA: number,
  cap: number,
  u: number,
  w: number,
) => readonly [string, string];
/** `sizes().wrongs` 의 차례와 같다 */
const WHY: readonly Why[] = [
  (v, nX, _r, nA, cap) => [
    `$${v}$`,
    `같은 함숫값을 따로 세어 $n(R)$를 $X$의 원소의 개수 $${nX}$로 보고 $${nX}+${nA}-${cap}$으로 구한 값이다.`,
  ],
  (v, _x, nR, nA) => [
    `$${v}$`,
    `$n(R\\cup A)$를 $n(R)+n(A)=${nR}+${nA}$로 보아 겹치는 원소를 빼지 않은 값이다.`,
  ],
  (v) => [`$${v}$`, `$R\\cup A$ 대신 $R\\cap A$의 원소를 센 값이다.`],
  (v) => [
    `$${v}$`,
    `치역 $R$ 대신 정의역 $X$와 $A$의 합집합의 원소를 센 값이다.`,
  ],
  (v, nX, _r, nA) => [
    `$${v}$`,
    `같은 함숫값을 따로 세고 겹치는 원소도 빼지 않아 $${nX}+${nA}$로 구한 값이다.`,
  ],
  (v, _x, nR, _a, cap, u, w) => [
    `$${v}$`,
    `$A$의 원소의 개수를 $${w}-${u < 0 ? `(${u})` : u}=${w - u}$로 세어 $${nR}+${w - u}-${cap}$으로 구한 값이다.`,
  ],
  (v, _x, nR, nA, cap) => [
    `$${v}$`,
    `겹치는 원소를 두 번 빼어 $${nR}+${nA}-2\\times ${cap}$으로 구한 값이다.`,
  ],
];
/** 정답보다 큰 오해는 0 · 1 · 4(· 3), 작은 오해는 2 · 5 · 6(· 3) — 앞에서 넷이 골라지므로 정답의 번호가 ① ~ ⑤ 로 갈린다 */
const ORDERS = [
  [0, 1, 4, 3, 2, 5, 6],
  [2, 5, 6, 0, 1, 4, 3],
  [2, 0, 1, 4, 5, 6, 3],
  [2, 5, 6, 3, 0, 1, 4],
];
const PROMPT =
  "$@$를 만족시키는 정수 $x$ 전체의 집합을 $X$라 하고, $X$를 정의역으로 하는 함수 $f(x)=@$의 치역을 $R$라 하자. $@$를 만족시키는 정수 $y$ 전체의 집합을 $A$라 할 때, $n(R\\cup A)$의 값은?";

export const rangeUnion = spec<A>({
  key: "range-union-with-integer-set",
  format: "객관식",
  difficulty: "심화하",
  title: "치역과 집합의 합집합의 원소의 개수",
  ability: "reasoning",
  plan: "정의역의 원소마다 함숫값을 구해 같은 값은 한 번만 넣어 치역을 쓰고, A 와 겹치는 원소를 한 번만 세어 n(R)+n(A)−n(R∩A)를 구한다.",
  why: "함숫값이 같은 원소가 있으면 치역의 원소의 개수는 정의역의 원소의 개수보다 적고, 합집합에서는 R 와 A 에 함께 든 원소를 한 번만 센다.",
  concepts: [2, 3],
  pre: [FUNC, VALUE],
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "정의역은 정수 s ~ t(원소 넷 ~ 여섯, −3 ~ 4), 식은 k(x−h)²+c(k=±1) 또는 k|x−h|+c(k=±1 · 2), h 는 −1 ~ 2, c 는 −4 ~ 4, A 는 정수 u ~ w(원소 셋 ~ 여섯)",
    when: "치역에 같은 함숫값이 모인 것이 있고, R 와 A 가 겹치되 어느 쪽도 다른 쪽에 들지 않는다. 오답 다섯 가운데 서로 다르고 정답과 다른 것이 넷 이상이다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "이차함수 / 절댓값이 든 함수",
    load: "함숫값의 절댓값 12 이하",
    each: () =>
      spread(
        grid(
          span(-3, 1),
          [3, 4, 5],
          [0, 1],
          [1, -1, 2],
          span(-1, 2),
          span(-4, 4),
          span(-6, 8),
          [2, 3, 4, 5],
        )
          .filter(
            ([s, len, kind, k]) => s + len <= 4 && (kind === 1 || k !== 2),
          )
          .map(([s, len, kind, k, h, c, u, lenA]) => [
            s,
            s + len,
            kind,
            k,
            h,
            c,
            u,
            u + lenA,
          ]),
        "h2-0301-range-union",
      ) as A[],
    test: (s, t, kind, k, h, c, u, w) => {
      const f = fText(kind, k, h, c);
      const xs = range(s, t);
      const { vals, R, cap, nA, ans, wrongs } = sizes(xs, f, u, w);
      const slots = [`${s}\\le x\\le ${t}`, f, `${u}\\le y\\le ${w}`];
      const others = new Set(wrongs.filter((v) => v !== ans && v > 0));
      return (
        (vals.some((v) => Math.abs(v) > 12) && "함숫값이 큼") ||
        (R.length === xs.length && "같은 함숫값이 없음") ||
        (!cap && "R 와 A 가 겹치지 않음") ||
        ((cap === R.length || cap === nA) && "한쪽이 다른 쪽에 듦") ||
        (others.size < 4 && "보기가 넷이 안 됨") ||
        (echoes(`$${ans}$`, slots.join(" ")) && "답이 발문에 보임") ||
        (steady(slots, solveSlots) && "바꾸어도 답이 같은 칸")
      );
    },
    // 오답마다 A 를 원소로 늘어놓아 다시 세어(합의 공식을 쓰지 않고) 보기의 값과 맞춘다.
    audit: (s, t, kind, k, h, c, u, w) => {
      const f = fText(kind, k, h, c);
      const xs = range(s, t);
      const A = range(u, w);
      const vals = xs.map((x) => valueAt(f, x));
      const want = [
        vals.length + A.length - A.filter((y) => vals.includes(y)).length,
        new Set(vals).size + A.length,
        A.filter((y) => vals.includes(y)).length,
        new Set([...xs, ...A]).size,
        vals.length + A.length,
        new Set(vals).size +
          (A.length - 1) -
          A.filter((y) => vals.includes(y)).length,
        new Set(vals).size +
          A.length -
          2 * A.filter((y) => vals.includes(y)).length,
      ];
      const { ans, wrongs } = sizes(xs, f, u, w);
      const union = new Set([...vals, ...A]).size;
      if (union !== ans) return `정답을 다시 센 값이 다름 ${union} / ${ans}`;
      if (wrongs.some((v, i) => v !== want[i]))
        return `오답의 값이 오해와 다름 ${wrongs} / ${want}`;
      return false;
    },
    twin: (...args) => args.join("|"),
    // 함숫값의 모음(같은 값의 겹침까지)과 A 를 함께 옮기거나 부호를 바꾸어도 세는 것은 같다. 정의역의 원소의 개수도 넣는다
    // («치역 대신 정의역»의 오답이 그것으로 갈린다).
    same: (s, t, kind, k, h, c, u, w) => {
      const vals = range(s, t).map((x) => valueAt(fText(kind, k, h, c), x));
      const fwd = `${[...vals].sort((p, q) => p - q).map((v) => v - u)}|${w - u}`;
      const back = `${vals
        .map((v) => -v)
        .sort((p, q) => p - q)
        .map((v) => v + w)}|${w - u}`;
      return [`h2f1:rangeunion:${fwd < back ? fwd : back}`];
    },
    count: 10,
  },
  make(s, t, kind, k, h, c, u, w) {
    const f = fText(kind, k, h, c);
    const xs = range(s, t);
    const { vals, R, nA, cap, ans, wrongs } = sizes(xs, f, u, w);
    const inter = R.filter((y) => u <= y && y <= w);
    const dupes = R.filter((y) => vals.filter((v) => v === y).length > 1);
    return {
      branch: kind ? "절댓값이 든 함수" : "이차함수",
      slots: [`${s}\\le x\\le ${t}`, f, `${u}\\le y\\le ${w}`],
      answer: `$${ans}$`,
      steps: [
        `$X=\\{${listText(xs)}\\}$이고, 원소마다 함숫값을 구하면 ${xs.map((x, i) => `$f(${x})=${vals[i]}$`).join(", ")}이다.`,
        `${dupes.map((y) => `$${y}$`).join(", ")}${dupes.length > 1 ? "는 각각" : "는"} 두 번 이상 나오지만 치역에는 한 번만 넣으므로 $R=\\{${listText(R)}\\}$이고 $n(R)=${R.length}$이다.`,
        `$A=\\{${listText(range(u, w))}\\}$이므로 $n(A)=${nA}$이고, $R\\cap A=\\{${listText(inter)}\\}$이므로 $n(R\\cap A)=${cap}$이다.`,
        `따라서 $n(R\\cup A)=n(R)+n(A)-n(R\\cap A)=${R.length}+${nA}-${cap}=${ans}$이다.`,
      ],
      // 보기에 드는 것은 앞에서부터 서로 다른 넷이다. 정답보다 큰 오해(따로 셈 · 겹침을 빼지 않음)와 작은 오해(∩ · w−u)의
      // 차례를 문항마다 바꾸어 정답의 번호가 한쪽에 쏠리지 않게 한다.
      wrong: ORDERS[(((s + u + w + h) % 4) + 4) % 4].map((i) =>
        WHY[i](wrongs[i], xs.length, R.length, nA, cap, u, w),
      ),
    };
  },
  check([xt, ft, at], _form, choices) {
    // 인쇄된 정의역의 범위 · 식 · A 의 범위를 읽어 치역을 모으고 합집합의 원소를 센다.
    const [s, t] = readRange(String(xt), "x");
    const [u, w] = readRange(String(at), "y");
    const r = sizes(range(s, t), String(ft), u, w);
    const ans = `$${r.ans}$`;
    need(choices.map((c) => c.trim()).includes(ans), "정답이 보기에 없다");
    return res(ans, [num(r.R.length), num(r.nA), num(r.cap)]);
  },
});
