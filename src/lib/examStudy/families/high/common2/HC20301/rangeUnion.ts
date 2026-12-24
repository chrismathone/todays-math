/**
 * 응용 · 객관식 (통합 — HC20204 합집합) — 범위로 주어진 정수의 집합 X 에서 정의된 함수의 치역 R 와, 범위로 주어진
 * 정수의 집합 A 에 대하여 n(R ∪ A).
 * (첫 독립 검토 msg_3a4c64a7e00f — 경우 나누기가 없어 심화하에서 응용으로 옮겼다. 보기는 n(A) · n(R) 이상만, 정의역은
 * 음수를 품고 치역 대신 정의역 · 치역을 이어진 정수로 · 음수를 빠뜨림이 모두 다른 답을 내게 잡는다. 아래의 오답 목록은
 * 그때 ∩ 를 «치역을 이어진 정수로»로, 음수를 빠뜨림을 끝에 더한 것이다.)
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
  o: number,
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
  const unionWith = (ys: readonly number[]) =>
    new Set([...ys, ...range(u, w)]).size;
  return {
    vals,
    R,
    nA,
    cap,
    ans,
    wrongs: [
      xs.length + nA - cap, // 같은 함숫값을 따로 셈
      R.length + nA, // 겹치는 원소를 빼지 않음
      unionWith(range(R[0], R[R.length - 1])), // 치역을 가장 작은 값 ~ 가장 큰 값의 정수 전체로
      xs.length + nA - xs.filter(inA).length, // 치역 대신 정의역
      xs.length + nA, // 같은 값도 따로 · 겹침도 그대로
      R.length + (w - u) - cap, // A 의 원소의 개수를 w−u 로
      R.length + nA - 2 * cap, // 겹치는 원소를 두 번 뺌
      unionWith(xs.filter((x) => x >= 0).map((x) => valueAt(f, x))), // 음수인 x 를 빠뜨림
      unionWith(xs.slice(1, -1).map((x) => valueAt(f, x))), // ≤ 를 < 로 읽어 정의역의 두 끝을 빠뜨림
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
  lo: number,
  hi: number,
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
  (v, _x, _r, _a, _c, _u, _w, lo, hi) => [
    `$${v}$`,
    `치역 $R$를 가장 작은 함숫값 $${lo}$부터 가장 큰 함숫값 $${hi}$까지의 정수 전체로 보고 $A$와의 합집합의 원소를 센 값이다.`,
  ],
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
  (v) => [
    `$${v}$`,
    `정의역에서 음수인 $x$를 빠뜨리고 $0$ 이상인 $x$의 함숫값만으로 치역을 써서 센 값이다.`,
  ],
  (v) => [
    `$${v}$`,
    `정의역의 부등호 $\\le$를 $<$로 읽어 두 끝의 $x$를 빠뜨리고 치역을 써서 센 값이다.`,
  ],
];
/**
 * 정답보다 큰 오해는 0 · 1 · 2 · 4(· 3), 작은 오해는 5 · 6 · 7(· 3) — 앞에서 넷이 골라지므로 정답의 번호가 갈린다.
 * 보기에는 n(A) · n(R) 이상인 값만 든다(합집합은 두 집합의 어느 쪽보다도 작지 않아 그보다 작은 보기는 풀지 않고 지워진다 —
 * 첫 독립 검토 붙임 4).
 */
const ORDERS = [
  [0, 1, 2, 4, 3, 5, 6, 7, 8],
  [5, 7, 8, 6, 0, 1, 2, 4, 3],
  [5, 0, 1, 2, 4, 7, 8, 6, 3],
  [5, 8, 7, 3, 6, 0, 1, 2, 4],
];
/** 문항에 드는 오답의 자리(ORDERS 의 차례대로, n(A) · n(R) 이상이고 서로 다르며 정답이 아닌 것의 앞 넷) */
function shown(
  order: readonly number[],
  wrongs: readonly number[],
  ans: number,
  floor: number,
) {
  const out: number[] = [];
  for (const i of order) {
    const v = wrongs[i];
    if (v === ans || v < floor || out.some((j) => wrongs[j] === v)) continue;
    out.push(i);
    if (out.length === 4) break;
  }
  return out;
}
/**
 * 같은 문항의 열쇠(재검토 — 80 · 82 는 함수와 정의역이 같고 A 의 한 끝만 다르며, 84 는 함숫값에 2 를 더한 것, 81 은 79 를
 * 옮긴 것): 정의역의 x 차례대로 «함숫값 − 가장 작은 함숫값»과 «그 값이 A 에 드는가»를 적고, 좌우로 뒤집거나(x 의 차례를
 * 거꾸로) 위아래로 뒤집은(가장 큰 함숫값 − 함숫값) 넷 가운데 가장 작은 글을 쓴다. 옮기거나 뒤집어 함수와 정의역이 같고
 * R∩A 의 모양도 같으면 같은 문항이다.
 */
function unionKey(vals: readonly number[], u: number, w: number) {
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const inA = (y: number) => (u <= y && y <= w ? "+" : "-");
  // A 의 두 끝도 같은 자로 잰다 — 함수가 같아도 A 의 크기나 자리가 다르면 다른 문항이다(재검토가 둔 85 · 87).
  const forms = [
    { s: vals.map((v) => `${v - lo}${inA(v)}`), a: `${u - lo}~${w - lo}` },
    { s: vals.map((v) => `${hi - v}${inA(v)}`), a: `${hi - w}~${hi - u}` },
  ].flatMap(({ s, a }) => [
    `${s.join(",")}|${a}`,
    `${[...s].reverse().join(",")}|${a}`,
  ]);
  return forms.sort()[0];
}
/** 보기 차례 o(0 ~ 3)는 조건의 칸이다 — 같은 조건이 차례 넷으로 나란히 서서, 고르는 쪽이 덜 쓰인 정답 번호를 고른다. */
const orderOf = (o: number) => ORDERS[o];
const PROMPT =
  "$@$를 만족시키는 정수 $x$ 전체의 집합을 $X$라 하고, $X$를 정의역으로 하는 함수 $f(x)=@$의 치역을 $R$라 하자. $@$를 만족시키는 정수 $y$ 전체의 집합을 $A$라 할 때, $n(R\\cup A)$의 값은?";

export const rangeUnion = spec<A>({
  key: "range-union-with-integer-set",
  format: "객관식",
  difficulty: "응용",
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
      "정의역은 정수 s ~ t(원소 넷 ~ 일곱, −6 ~ 6), 식은 k(x−h)²+c(k=±1 · ±2) 또는 k|x−h|+c(k=±1 · ±2 · ±3), h 는 −3 ~ 3, c 는 −4 ~ 4, A 는 정수 u ~ w(원소 셋 ~ 여섯)",
    when: "정의역에 음수가 있고, 치역에 같은 함숫값이 모인 것이 있으며, R 와 A 가 겹치되 어느 쪽도 다른 쪽에 들지 않는다. 치역 대신 정의역으로 · 치역을 가장 작은 값 ~ 가장 큰 값의 정수 전체로 · 음수인 x 를 빠뜨리고 센 답이 정답과 다르다. 오답 가운데 n(A) · n(R) 이상이고 서로 다르며 정답과 다른 것이 넷 이상이다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "이차함수 / 절댓값이 든 함수",
    load: "함숫값의 절댓값 12 이하",
    // 고른 열은 고정표(fixed.ts)에 있다 — 재검토를 지난 일곱과 81 · 82 · 84 자리의 새 셋.
    each: () => [
      // 재검토: 원소의 간격이 다른 치역(이차항의 계수 ±2 · 절댓값의 계수 ±3)도 둔다.
      // 함수만으로 갈리는 거름(함숫값이 큼 · 같은 함숫값이 없음 — test 와 같은 것)을 A 를 곱하기 전에 건다. 후보가
      // 수백만이라 공용 시험(20초)이 넘쳤다.
      ...(spread(
        grid(
          span(-6, -1),
          [3, 4, 5, 6],
          [0, 1],
          [1, -1, 2, -2, 3, -3],
          span(-3, 3),
          span(-4, 4),
        )
          .filter(([s, len, kind, k, h, c]) => {
            if (s + len > 6 || (!kind && Math.abs(k) > 2)) return false;
            const vals = range(s, s + len).map((x) =>
              kind ? k * Math.abs(x - h) + c : k * (x - h) ** 2 + c,
            );
            return (
              vals.every((v) => Math.abs(v) <= 12) &&
              new Set(vals).size < vals.length
            );
          })
          .flatMap(([s, len, kind, k, h, c]) =>
            grid(span(-6, 8), [2, 3, 4, 5]).map(([u, lenA]) => [
              s,
              s + len,
              kind,
              k,
              h,
              c,
              u,
              u + lenA,
            ]),
          ),
        "h2-0301-range-union",
      ).flatMap((a) => [0, 1, 2, 3].map((o) => [...a, o])) as A[]),
    ],
    test: (s, t, kind, k, h, c, u, w, o) => {
      const f = fText(kind, k, h, c);
      const xs = range(s, t);
      const { vals, R, cap, nA, ans, wrongs } = sizes(xs, f, u, w);
      const slots = [`${s}\\le x\\le ${t}`, f, `${u}\\le y\\le ${w}`];
      return (
        (vals.some((v) => Math.abs(v) > 12) && "함숫값이 큼") ||
        (s >= 0 && "정의역에 음수가 없음") ||
        (R.length === xs.length && "같은 함숫값이 없음") ||
        (!cap && "R 와 A 가 겹치지 않음") ||
        ((cap === R.length || cap === nA) && "한쪽이 다른 쪽에 듦") ||
        // 틀리게 풀어도 정답이 되면 안 된다(첫 독립 검토 붙임 3): 치역 대신 정의역으로 · 치역을 이어진 정수 전체로 ·
        // 음수인 x 를 빠뜨리고 세어도 정답과 달라야 한다. 정의역이 꼭짓점 · 꺾이는 점에 대칭이면 마지막이 같아진다.
        ([2, 3, 7].some((i) => wrongs[i] === ans) && "틀리게 풀어도 같은 답") ||
        (shown(orderOf(o), wrongs, ans, Math.max(nA, R.length)).length < 4 &&
          "보기가 넷이 안 됨") ||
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
      const lo = Math.min(...vals);
      const hi = Math.max(...vals);
      const want = [
        vals.length + A.length - A.filter((y) => vals.includes(y)).length,
        new Set(vals).size + A.length,
        new Set([...range(lo, hi), ...A]).size,
        new Set([...xs, ...A]).size,
        vals.length + A.length,
        new Set(vals).size +
          (A.length - 1) -
          A.filter((y) => vals.includes(y)).length,
        new Set(vals).size +
          A.length -
          2 * A.filter((y) => vals.includes(y)).length,
        new Set([...xs.filter((x) => x >= 0).map((x) => valueAt(f, x)), ...A])
          .size,
        new Set([
          ...xs.filter((x) => s < x && x < t).map((x) => valueAt(f, x)),
          ...A,
        ]).size,
      ];
      const { ans, wrongs } = sizes(xs, f, u, w);
      const union = new Set([...vals, ...A]).size;
      if (union !== ans) return `정답을 다시 센 값이 다름 ${union} / ${ans}`;
      if (wrongs.some((v, i) => v !== want[i]))
        return `오답의 값이 오해와 다름 ${wrongs} / ${want}`;
      return false;
    },
    twin: (...args) => args.join("|"),
    // 열쇠 둘: (1) 치역 R 와 A 를 함께 위아래로 옮기거나 뒤집어도(y → c − y) 같은 문항이다(검토 132 = 134 — 정의역이
    // 달라도). (2) 함수와 정의역이 옮기거나 뒤집어 같고 R∩A 의 모양도 같으면 같은 문항이다(재검토 80 · 82 · 84, 79 · 81).
    same: (s, t, kind, k, h, c, u, w) => {
      const vals = range(s, t).map((x) => valueAt(fText(kind, k, h, c), x));
      const R = [...new Set(vals)];
      const fwd = `${R.map((v) => v - u).sort((p, q) => p - q)}|${w - u}`;
      const back = `${R.map((v) => w - v).sort((p, q) => p - q)}|${w - u}`;
      return [
        `h2f1:rangeunion:${fwd < back ? fwd : back}`,
        `h2f1:rangeunionfn:${unionKey(vals, u, w)}`,
      ];
    },
    count: 10,
  },
  make(s, t, kind, k, h, c, u, w, o) {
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
        `${dupes.map((y) => `$${y}$`).join(", ")}는 ${!dupes.every((y) => vals.filter((v) => v === y).length === 2) ? (dupes.length > 1 ? "각각 두 번 이상" : "두 번 이상") : dupes.length > 1 ? "두 번씩" : "두 번"} 나오지만 치역에는 한 번만 넣으므로 $R=\\{${listText(R)}\\}$이고 $n(R)=${R.length}$이다.`,
        `$A=\\{${listText(range(u, w))}\\}$이므로 $n(A)=${nA}$이고, $R\\cap A=\\{${listText(inter)}\\}$이므로 $n(R\\cap A)=${cap}$이다.`,
        `따라서 $n(R\\cup A)=n(R)+n(A)-n(R\\cap A)=${R.length}+${nA}-${cap}=${ans}$이다.`,
      ],
      // 보기에 드는 것은 n(A) · n(R) 이상인 것 가운데 앞에서부터 서로 다른 넷이다. 정답보다 큰 오해와 작은 오해의 차례를
      // 문항마다 바꾸어 정답의 번호가 한쪽에 쏠리지 않게 한다.
      wrong: shown(orderOf(o), wrongs, ans, Math.max(nA, R.length)).map((i) =>
        WHY[i](
          wrongs[i],
          xs.length,
          R.length,
          nA,
          cap,
          u,
          w,
          R[0],
          R[R.length - 1],
        ),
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
