/**
 * 응용 · 객관식 (통합 — HC10303 조합 · HC10301 곱의 법칙) — x₁<x₂ 이면 f(x₁)<f(x₂)(또는 >)이고 f(a)=b 인 함수의 개수.
 * 결정적인 판단(둘): 조건 (가)는 함숫값이 차례대로 커지는(작아지는) 것이라 값을 고르기만 하면 놓이는 자리가 정해지고,
 * f(a)=b 가 정의역을 a 의 앞과 뒤로, 공역을 b 의 아래와 위로 갈라 놓으므로 양쪽에서 따로 고른 수를 곱한다.
 * 오답(여덟까지 가운데 넷 — 끝까지 다시 세어 audit 이 맞춘다): 방향을 거꾸로 읽음 · f(a)=b 뒤 나머지를 양쪽 구분 없이 고름 ·
 * f(a)=b 를 보지 않음 · 양쪽의 수를 더함 · 순열로 셈 · 고를 때 b 까지 넣음 · (양쪽에 원소가 있으면) 한쪽만 셈 둘.
 * 보일 넷은 `o`(kit 의 `fours` 차례)로 고른다 — 정답 번호를 퍼뜨린다(HC20303 검토 앞-5).
 * 거름(HC20303 검토 앞-2 · 3): 방향을 거꾸로 읽은 답이 정답과 같으면(정한 원소가 가운데) 고르지 않는다. 양쪽에 원소가
 * 있으면 두 쪽의 방법의 수가 모두 2 이상이다 — 한쪽만 센 답이 정답이 되지 않게.
 */
import { n as num, need, res } from "../../check";
import { echoes } from "../../more";
import { spec, type Wrong } from "../../spec";
import { grid, span, spread } from "../../common1/grid";
import {
  C,
  P,
  cEq,
  cT,
  countFunctions,
  falling,
  mathList,
  natural,
  pT,
  pickFour,
  picksByMark,
  rising,
  shownValue,
  steady,
  upTo,
} from "./kit";

const COMB = "h1-03-03-c2";
const PRODUCT = "h1-03-01-c2";

const DIR = ["<", ">"] as const;
/** X 의 원소 수 n, Y 의 원소 수 m, f(a)=b, 방향(0 증가 · 1 감소), 보기에 보일 오답 넷의 차례 o(kit 의 `fours`) */
type A = [n: number, m: number, a: number, b: number, dir: number, o: number];
const PROMPT = DIR.map(
  (d) =>
    `$@$ 이하의 자연수 전체의 집합을 $X$, $@$ 이하의 자연수 전체의 집합을 $Y$라 할 때, $X$에서 $Y$로의 함수 $f$ 가운데 $X$의 임의의 두 원소 $x_1$, $x_2$에 대하여 $x_1<x_2$이면 $f(x_1)${d}f(x_2)$이고 $f(@)=@$인 것의 개수는?`,
);
/** 앞쪽(a 보다 작은 원소) · 뒤쪽(a 보다 큰 원소)의 원소 수와 쓸 수 있는 값의 수 */
function sides(n: number, m: number, a: number, b: number, dir: number) {
  const below = b - 1,
    above = m - b;
  return dir === 0
    ? { front: [a - 1, below], back: [n - a, above] }
    : { front: [a - 1, above], back: [n - a, below] };
}
const ways = ([k, v]: readonly number[]) => (k > v ? 0 : C(v, k));
/** 해설의 «서로 다른 k개» — 하나를 고르면 «서로 다른»을 붙이지 않는다(HC20303 검토 앞-9) */
const pick = (k: number) => (k === 1 ? `$1$개` : `서로 다른 $${k}$개`);
function answerOf(n: number, m: number, a: number, b: number, dir: number) {
  const { front, back } = sides(n, m, a, b, dir);
  return { L: ways(front), R: ways(back), front, back };
}
/** 오답의 값과 까닭(문항의 수로). 값이 0 이거나 셀 수 없는 것은 빼고, 정답 · 앞의 오답과 같은 것도 뺀다. */
function wrongs(
  n: number,
  m: number,
  a: number,
  b: number,
  dir: number,
): Wrong[] {
  const { L, R, front, back } = answerOf(n, m, a, b, dir);
  const ans = L * R;
  const flip = answerOf(n, m, a, b, 1 - dir);
  const two = front[0] > 0 && back[0] > 0;
  const out: Wrong[] = [];
  const add = (v: number, why: string) => {
    if (!Number.isInteger(v) || v <= 0 || v === ans) return;
    if (out.some(([w]) => w === `$${v}$`)) return;
    out.push([`$${v}$`, why]);
  };
  const big = dir === 0 ? "큰" : "작은";
  const small = dir === 0 ? "작은" : "큰";
  const prod = (xs: readonly string[], v: number) =>
    `${xs.join("\\times ")}=${v}`;
  const flipped = [flip.front, flip.back].filter(([k]) => k > 0);
  // 원소가 없는 쪽은 말하지 않는다(HC20303 검토 앞-4).
  const gave = [
    ...(front[0] ? [`$${a}$보다 작은 원소에 $${b}$보다 ${big} 값을`] : []),
    ...(back[0] ? [`$${a}$보다 큰 원소에 $${b}$보다 ${small} 값을`] : []),
  ].join(", ");
  add(
    flip.L * flip.R,
    `방향을 거꾸로 읽어 ${gave} 주어 $${prod(
      flipped.map(([k, v]) => cT(v, k)),
      flip.L * flip.R,
    )}$로 센 값이다.`,
  );
  add(
    C(m - 1, n - 1),
    `$f(${a})=${b}$로 정한 뒤 나머지 $${n - 1}$개 원소의 값을 $${b}$를 뺀 $${m - 1}$개의 수에서 고르기만 하여 $${cT(m - 1, n - 1)}=${C(m - 1, n - 1)}$로 센 값이다. 고른 값이 $${b}$의 어느 쪽에 있어야 하는지를 보지 않았다.`,
  );
  add(
    C(m, n),
    `$f(${a})=${b}$를 보지 않고 $Y$의 원소 $${m}$개 가운데 $${n}$개를 고르는 조합의 수 $${cT(m, n)}=${C(m, n)}$만 센 값이다.`,
  );
  if (two)
    add(
      L + R,
      `양쪽의 방법의 수 $${L}$, $${R}$를 곱하지 않고 더해 $${L}+${R}=${L + R}$로 센 값이다.`,
    );
  const used = [front, back].filter(([k]) => k > 0);
  const perm = used.reduce((s, [k, v]) => s * P(v, k), 1);
  add(
    perm,
    `고른 값을 늘어놓는 순열로 세어 $${prod(
      used.map(([k, v]) => pT(v, k)),
      perm,
    )}$로 센 값이다. 대소가 정해져 있으므로 고른 값을 놓는 방법은 한 가지뿐이다.`,
  );
  const le = used.reduce((s, [k, v]) => s * (k > v + 1 ? 0 : C(v + 1, k)), 1);
  const where = two
    ? "양쪽의 값을"
    : `$${a}$보다 ${front[0] ? "작은" : "큰"} 원소의 값을`;
  add(
    le,
    `${where} 고를 때 $${b}$까지 넣어 $${prod(
      used.map(([k, v]) => cT(v + 1, k)),
      le,
    )}$로 센 값이다. $f(${a})=${b}$이므로 다른 원소의 함숫값은 $${b}$가 될 수 없다.`,
  );
  if (two) {
    add(
      L,
      `$${a}$보다 작은 원소의 함숫값을 고르는 $${cEq(front[1], front[0])}$가지만 세고, $${a}$보다 큰 원소의 함숫값을 고르는 방법을 곱하지 않은 값이다.`,
    );
    add(
      R,
      `$${a}$보다 큰 원소의 함숫값을 고르는 $${cEq(back[1], back[0])}$가지만 세고, $${a}$보다 작은 원소의 함숫값을 고르는 방법을 곱하지 않은 값이다.`,
    );
  }
  return out;
}
const shown = pickFour<Wrong>;
function readSlots(form: number, [nt, mt, at, bt]: readonly string[]) {
  const [n, m, a, b] = [natural(nt), natural(mt), natural(at), natural(bt)];
  need(a <= n && b <= m, "f(a)=b 가 정의역 · 공역 밖이다");
  return { n, m, a, b, dir: form };
}
/** 함수를 모두 늘어놓아 센다. 앞쪽 · 뒤쪽은 f(a)=b 인 것 가운데 그쪽 원소만 대소 조건을 지키는 수를 따로 센다. */
function brute(n: number, m: number, a: number, b: number, dir: number) {
  const mono = dir === 0 ? rising : falling;
  const all = countFunctions(
    upTo(n),
    upTo(m),
    (f) => f[a - 1] === b && mono(f),
  );
  return all;
}

export const orderFixed = spec<A>({
  key: "count-monotone-functions-with-fixed-value",
  format: "객관식",
  difficulty: "응용",
  title: "함숫값 하나가 정해진 증가 · 감소 함수의 개수",
  ability: "reasoning",
  plan: "f(a)=b 로 정의역을 a 의 앞과 뒤로, 공역을 b 의 아래와 위로 나누고, 양쪽에서 함숫값을 조합으로 고른 수를 곱한다.",
  why: "x₁<x₂ 이면 f(x₁)<f(x₂) 인 함수는 고른 값의 자리가 정해지므로 조합으로 세고, f(a)=b 때문에 a 앞의 원소와 뒤의 원소가 쓸 수 있는 값이 b 의 아래와 위로 갈린다.",
  concepts: [1],
  pre: [COMB, PRODUCT],
  bundle: "대소 조합",
  prompt: PROMPT,
  args: [],
  more: {
    domain:
      "X 는 3 ~ 5 이하의 자연수, Y 는 X 보다 크고 8 이하, f(a)=b 는 앞쪽과 뒤쪽 가운데 한쪽 이상에 원소가 있게, 방향은 증가 · 감소",
    when: "앞쪽 · 뒤쪽마다 고를 값이 원소보다 적지 않다. 한쪽에만 원소가 있으면 Y 의 크기가 답에 닿도록 그 쪽이 b 의 위다. 방향을 거꾸로 읽은 답이 정답과 다르고, 양쪽에 원소가 있으면 두 쪽의 방법의 수가 모두 2 이상이다. 여덟까지의 오해로 끝까지 센 값 가운데 서로 다르고 0 이 아니며 정답과 다른 것이 넷 이상이고, 보일 넷은 그 가운데에서 고른다. 발문의 수를 하나 바꾸면 답이 바뀐다.",
    branch: "정해진 원소의 양쪽에 원소가 있음 / 한쪽에만 있음",
    load: "답 60 이하",
    // 보일 넷의 차례는 정답 번호마다 하나만 낸다(kit 의 `picksByMark`).
    each: () =>
      spread(
        grid(span(3, 5), span(4, 8), span(1, 5), span(1, 8), [0, 1]).filter(
          ([n, m, a, b]) => m > n && a <= n && b <= m,
        ),
        "h2-0303-order-fixed",
      ).flatMap(([n, m, a, b, dir]) => {
        const { L, R } = answerOf(n, m, a, b, dir);
        // 그런 함수가 없으면 오답도 셀 수 없다(test 가 거절한다).
        if (!L || !R) return [];
        const all = wrongs(n, m, a, b, dir).map(([w]) => shownValue(w));
        return picksByMark(all, L * R).map((o) => [n, m, a, b, dir, o] as A);
      }),
    test: (n, m, a, b, dir, o) => {
      const { L, R, front, back } = answerOf(n, m, a, b, dir);
      const ans = L * R;
      if (!ans) return "그런 함수가 없음";
      const all = wrongs(n, m, a, b, dir);
      const slots = [n, m, a, b].map(String);
      const flip = answerOf(n, m, a, b, 1 - dir);
      return (
        (ans > 60 && "답이 큼") ||
        (ans < 3 && "답이 작음") ||
        // 한쪽에만 원소가 있으면 그쪽이 b 의 위여야 Y 의 크기가 답에 닿는다(증가이면 a=1, 감소이면 a=n).
        (!front[0] && !back[0] && "원소가 하나") ||
        ((!front[0] || !back[0]) &&
          (dir === 0 ? a !== 1 : a !== n) &&
          "한쪽에만 원소가 있고 b 의 아래") ||
        // 증가와 감소를 거꾸로 읽어도 같은 답이면 이 유형의 판단을 거르지 못한다(정한 원소가 가운데일 때).
        (flip.L * flip.R === ans && "방향을 거꾸로 읽어도 답이 같음") ||
        // 양쪽에 원소가 있으면 두 쪽의 방법의 수가 모두 2 이상 — 한쪽만 센 답이 정답이 되지 않게.
        (front[0] > 0 &&
          back[0] > 0 &&
          (L < 2 || R < 2) &&
          "한쪽의 방법이 하나뿐") ||
        (shown(all, o).length < 4 && "오답이 모자라거나 고를 차례가 없음") ||
        (echoes(`$${ans}$`, `${slots.join(" ")} 1 2`) && "답이 발문에 보임") ||
        (steady(slots, (s) => {
          const r = readSlots(dir, s);
          return String(
            answerOf(r.n, r.m, r.a, r.b, dir).L *
              answerOf(r.n, r.m, r.a, r.b, dir).R,
          );
        }) &&
          "바꾸어도 답이 같은 칸")
      );
    },
    // 오답마다 함수를 모두 늘어놓아 그 오해대로 다시 세어 보기의 값과 맞춘다.
    audit: (n, m, a, b, dir, o) => {
      const ans = brute(n, m, a, b, dir);
      const { L, R } = answerOf(n, m, a, b, dir);
      if (ans !== L * R) return `정답을 다시 센 값이 다름 ${ans} / ${L * R}`;
      const xs = upTo(n),
        ys = upTo(m);
      const mono = dir === 0 ? rising : falling;
      const front = xs.slice(0, a - 1),
        back = xs.slice(a);
      const side = (
        els: number[],
        ok: (v: number) => boolean,
        f: (g: readonly number[]) => boolean,
      ) =>
        els.length ? countFunctions(els, ys, (g) => g.every(ok) && f(g)) : 1;
      const lo = (v: number) => v < b,
        hi = (v: number) => v > b;
      const [fOk, bOk] = dir === 0 ? [lo, hi] : [hi, lo];
      const want = new Map<string, number>([
        ["flip", brute(n, m, a, b, 1 - dir)],
        [
          "rest",
          countFunctions(
            xs.filter((x) => x !== a),
            ys.filter((y) => y !== b),
            mono,
          ),
        ],
        ["ignore", countFunctions(xs, ys, mono)],
        ["sum", side(front, fOk, mono) + side(back, bOk, mono)],
        [
          "perm",
          side(front, fOk, (g) => new Set(g).size === g.length) *
            side(back, bOk, (g) => new Set(g).size === g.length),
        ],
        [
          "le",
          side(front, (v) => fOk(v) || v === b, mono) *
            side(back, (v) => bOk(v) || v === b, mono),
        ],
        // 한쪽만 셈 — 양쪽에 원소가 있을 때만 오답에 든다.
        ...(front.length && back.length
          ? ([
              ["front", side(front, fOk, mono)],
              ["back", side(back, bOk, mono)],
            ] as [string, number][])
          : []),
      ]);
      const values = new Set([...want.values()].map((v) => `$${v}$`));
      for (const [w] of shown(wrongs(n, m, a, b, dir), o)) {
        if (!values.has(String(w)))
          return `오답 ${w} 가 어느 오해의 값과도 다름`;
        if (w === `$${ans}$`) return "오답이 정답과 같음";
      }
      return false;
    },
    twin: (n, m, a, b, dir) => `${n}|${m}|${a}|${b}|${dir}`,
    // 앞쪽 · 뒤쪽의 (원소 수, 쓸 수 있는 값의 수) 두 쌍이 같으면 같은 문항이다(방향을 바꾸거나 X, Y 를 함께 뒤집은 것).
    // 원소가 없는 쪽의 값의 수는 답에 닿지 않는다.
    same: (n, m, a, b, dir) => {
      const { front, back } = sides(n, m, a, b, dir);
      const pairs = [front, back]
        .map(([k, v]) => (k ? `${k},${v}` : "0,0"))
        .sort();
      return [`h2f3:fixed:${pairs.join("|")}`];
    },
    count: 10,
    // 묶음 «대소 조합»에 더하는 판단: f(a)=b 가 양쪽을 가른다. 빼면 증가 · 감소 함수 전체의 수 mCn 이 남는다.
    drop: (n, m) => `$${C(m, n)}$`,
  },
  make(n, m, a, b, dir, o) {
    const { L, R, front, back } = answerOf(n, m, a, b, dir);
    const ans = L * R;
    const xs = upTo(n);
    const lowVals = upTo(b - 1),
      highVals = upTo(m).slice(b);
    const [fVals, bVals] =
      dir === 0 ? [lowVals, highVals] : [highVals, lowVals];
    const fWord = dir === 0 ? "작은" : "큰",
      bWord = dir === 0 ? "큰" : "작은";
    const fEls = xs.slice(0, a - 1),
      bEls = xs.slice(a);
    const lines: string[] = [];
    const parts: number[] = [];
    if (front[0]) {
      lines.push(
        `$${a}$보다 작은 원소 ${mathList(fEls)}의 함숫값은 $${b}$보다 ${fWord} 수 ${mathList(fVals)} 가운데에서 ${pick(front[0])}를 고르면 정해지므로 $${cEq(front[1], front[0])}$가지이다.`,
      );
      parts.push(L);
    }
    if (back[0]) {
      lines.push(
        `$${a}$보다 큰 원소 ${mathList(bEls)}의 함숫값은 $${b}$보다 ${bWord} 수 ${mathList(bVals)} 가운데에서 ${pick(back[0])}를 고르면 정해지므로 $${cEq(back[1], back[0])}$가지이다.`,
      );
      parts.push(R);
    }
    return {
      branch:
        front[0] && back[0]
          ? "정해진 원소의 양쪽에 원소가 있음"
          : "정해진 원소의 한쪽에만 원소가 있음",
      form: dir,
      slots: [n, m, a, b].map(String),
      answer: `$${ans}$`,
      steps: [
        dir === 0
          ? `$x_1<x_2$이면 $f(x_1)<f(x_2)$이므로 $x$의 값이 커지면 함숫값도 커진다. 따라서 함숫값으로 쓸 서로 다른 수를 고르면 작은 수부터 차례로 작은 원소에 놓이는 한 가지로 정해진다.`
          : `$x_1<x_2$이면 $f(x_1)>f(x_2)$이므로 $x$의 값이 커지면 함숫값은 작아진다. 따라서 함숫값으로 쓸 서로 다른 수를 고르면 큰 수부터 차례로 작은 원소에 놓이는 한 가지로 정해진다.`,
        front[0] && back[0]
          ? `$f(${a})=${b}$이므로 $${a}$보다 작은 원소의 함숫값은 $${b}$보다 ${fWord} 수이고, $${a}$보다 큰 원소의 함숫값은 $${b}$보다 ${bWord} 수이다.`
          : front[0]
            ? `$f(${a})=${b}$이므로 $${a}$보다 작은 원소의 함숫값은 $${b}$보다 ${fWord} 수이다. $${a}$보다 큰 원소는 없다.`
            : `$f(${a})=${b}$이므로 $${a}$보다 큰 원소의 함숫값은 $${b}$보다 ${bWord} 수이다. $${a}$보다 작은 원소는 없다.`,
        ...lines,
        parts.length > 1
          ? `곱의 법칙에 따라 구하는 함수의 개수는 $${L}\\times ${R}=${ans}$이다.`
          : `따라서 구하는 함수의 개수는 $${ans}$이다.`,
      ],
      wrong: shown(wrongs(n, m, a, b, dir), o),
    };
  },
  check(slots, form, choices) {
    // 인쇄된 X, Y 의 크기와 f(a)=b 로 함수를 모두 늘어놓아 대소 조건을 만족하는 것을 센다.
    const { n, m, a, b, dir } = readSlots(form, slots.map(String));
    const ans = `$${brute(n, m, a, b, dir)}$`;
    need(choices.map((c) => c.trim()).includes(ans), "정답이 보기에 없다");
    // 해설의 중간값: a 앞의 원소 · 뒤의 원소마다 쓸 수 있는 값으로 대소를 지키는 방법의 수를 따로 센다.
    const mono = dir === 0 ? rising : falling;
    const fOk = (v: number) => (dir === 0 ? v < b : v > b);
    const bOk = (v: number) => (dir === 0 ? v > b : v < b);
    const side = (els: number[], ok: (v: number) => boolean) =>
      countFunctions(els, upTo(m), (g) => g.every(ok) && mono(g));
    const facts = [
      ...(a > 1 ? [num(side(upTo(a - 1), fOk))] : []),
      ...(a < n ? [num(side(upTo(n).slice(a), bOk))] : []),
    ];
    return res(ans, facts);
  },
});
