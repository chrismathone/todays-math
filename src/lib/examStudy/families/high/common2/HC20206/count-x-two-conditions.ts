/**
 * HC20206 H4 — 집합 X 의 조건식 둘을 각각 정리해 반드시 넣는 원소와 넣지 못하는 원소를 정한 뒤, 묻는 것을 구하기(단답형 · 묶음 X).
 *
 * 판단 둘: ① 첫 조건(`FIRSTS`)을 법칙으로 정리해 «S ⊂ X», «X ⊂ S», «X 와 S 가 서로소»로 읽는다. ② 둘째 조건 «X−S=X» 를
 * «X 와 S 가 서로소»로 읽는다(넣지 못하는 원소). 두 조건이 정한 원소를 함께 덜고 남은 원소로 묻는 것을 구한다.
 *
 * 유형 둘로 나눈다(총괄 결정 4 · 6): X 의 개수만 묻는 것은 «넣는 원소»와 «넣지 못하는 원소»를 바꿔 읽어도 답이 같아 그 잘못을
 * 가르지 못한다 — 응용(`countXTwoCount`)에 둔다. 원소 k 를 갖는 X 의 개수, X 의 원소의 합의 최댓값 · 최솟값을 묻는 것은
 * 두 조건이 정한 방향이 모두 답을 가른다(`countXTwoConditions`) — 재검토 HC20206b 에서 응용으로 내렸다.
 * 흔한 잘못 읽기(`x-cond.ts` 의 `misreads` — 조건 하나를 빠뜨림 포함)의 답이 정답과 같은 문항은 만들지 않는다.
 * 같은 문항: X 를 Xᶜ 로 바꾼 것까지 같게 친 «원소마다의 뜻»과 묻는 것이 같은 것.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import {
  holds,
  parse,
  readRoster,
  rosterTex,
  span,
  sum,
  sumTex,
  tex,
} from "./alg";
import { PRODUCT_RULE } from "./pre";
import {
  condText,
  answer,
  chainEq,
  clsKey,
  clsOf,
  els,
  endTex,
  fixLine,
  FIRSTS,
  meet,
  misreads,
  relTex,
  sameWrong,
  SECONDS,
  secondForm,
  toX,
  type Ask,
  type World,
} from "./x-cond";

/** [첫 조건, 둘째 조건, 묻는 것, 집합 배치, 원소 k(묻는 것이 1 일 때)] */
type Args = [first: number, second: number, ask: number, at: number, k: number];
const ASKS = ["count", "with", "max", "min"] as const;
/** [n, A, B] — M3(`count-x-size`)와 겹치지 않는 배치 */
const SETS: readonly (readonly [
  number,
  readonly number[],
  readonly number[],
])[] = [
  [9, [1, 3, 4, 8], [3, 5, 8, 9]],
  [10, [1, 2, 6, 7, 9], [2, 5, 7, 10]],
  [8, [2, 4, 5, 7], [1, 4, 7]],
  [11, [1, 5, 6, 8, 10], [5, 8, 9, 11]],
  [9, [2, 3, 7, 9], [3, 4, 6, 9]],
  [10, [3, 4, 6, 8], [1, 4, 8, 9, 10]],
  [8, [1, 2, 5, 6], [2, 6, 8]],
  [10, [2, 4, 5, 9], [1, 4, 6, 9]],
  [9, [1, 4, 5, 6], [4, 6, 7]],
  [11, [2, 3, 7, 8, 11], [3, 6, 8, 10]],
  [8, [3, 4, 6, 7], [1, 3, 7]],
  [10, [1, 5, 7, 8], [2, 5, 8, 9, 10]],
  [9, [3, 5, 6, 8], [2, 5, 9]],
  [11, [1, 2, 4, 9], [4, 7, 9, 10, 11]],
];
const world = (at: number): World => {
  const [n, a, b] = SETS[at]!;
  return { n, a, b };
};
const askOf = (ask: number, k: number): Ask => {
  const kind = ASKS[ask]!;
  return kind === "with" ? { kind, k } : { kind };
};
const formsOf = (first: number, second: number) => [
  FIRSTS[first]!,
  secondForm(second),
];
const TAILS = [
  "때, 집합 $X$의 개수를 구하시오.",
  "때, $@\\in X$인 집합 $X$의 개수를 구하시오.",
  "때, 집합 $X$의 모든 원소의 합의 최댓값을 구하시오.",
  "때, 집합 $X$의 모든 원소의 합의 최솟값을 구하시오.",
];
const W = SECONDS.length;
const promptOf = (first: number, second: number, ask: number) => {
  const f = FIRSTS[first]!;
  return `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=@$, $B=@$에 대하여 $U$의 부분집합 $X$가 $${toX(tex(f.chain[0]))}=${toX(f.rhs)}$, $${toX(SECONDS[second]!.lhs)}=X$를 모두 만족시킬 ${TAILS[ask]}`;
};
const exponentOk = (e: number) => [3, 5, 6, 7].includes(e);

function test(
  first: number,
  second: number,
  ask: number,
  at: number,
  k: number,
): string | false {
  const w = world(at);
  const fs = formsOf(first, second);
  const c = meet(fs.map((f) => clsOf(w, f)));
  const q = askOf(ask, k);
  const v = answer(c, q);
  if (v === null) return "두 조건이 어긋난다";
  if (v === 0) return "답이 0";
  const free = els(c, 0).length;
  if (ask === 0 && !exponentOk(free)) return "지수가 3 · 5 · 6 · 7 이 아니다";
  // 원소 k 는 반드시 넣는 원소 — 정해지지 않은 원소이면 넣는 원소와 넣지 못하는 원소를 바꿔 읽어도 답이 같다
  if (ask === 1 && (c[k - 1] !== 1 || !exponentOk(free)))
    return "원소 k 가 반드시 넣는 원소가 아니거나 지수가 3 · 5 · 6 · 7 이 아니다";
  if (ask === 3 && !els(c, 1).length) return "반드시 넣는 원소가 없다";
  if (ask >= 2 && (free < 2 || free > 7))
    return "정해지지 않은 원소의 수가 범위 밖";
  return sameWrong(w, fs, q);
}
function keyOf(
  first: number,
  second: number,
  ask: number,
  at: number,
  k: number,
) {
  const w = world(at);
  const c = meet(formsOf(first, second).map((f) => clsOf(w, f)));
  return ask === 0
    ? `cx2:count:${clsKey(c, true)}`
    : `cx2:${ask === 1 ? `with${k}` : "sum"}:${clsKey(c, false)}`;
}
function make(
  first: number,
  second: number,
  ask: number,
  at: number,
  k: number,
) {
  const w = world(at);
  const f = FIRSTS[first]!;
  const h = secondForm(second);
  const c = meet([clsOf(w, f), clsOf(w, h)]);
  const must = els(c, 1);
  const free = els(c, 0);
  const v = answer(c, askOf(ask, k))!;
  const e = free.length;
  const all = [...must, ...free].sort((x, y) => x - y);
  const last =
    ask === 0
      ? `나머지 원소 $${e}$개는 각각 넣거나 넣지 않는 두 가지이므로 구하는 $X$의 개수는 $2^{${e}}=${v}$이다.`
      : ask === 1
        ? `$${k}$는 반드시 넣는 원소이므로 두 조건을 만족시키는 $X$는 모두 $${k}$를 원소로 갖는다. 나머지 원소 $${e}$개는 각각 넣거나 넣지 않는 두 가지이므로 구하는 개수는 $2^{${e}}=${v}$이다.`
        : ask === 2
          ? `합이 가장 크려면 넣지 못하는 원소만 빼고 모두 넣어 $X=${rosterTex(all)}$이다. 따라서 최댓값은 $${sumTex(all)}=${v}$이다.`
          : `합이 가장 작으려면 반드시 넣는 원소만 넣어 $X=${rosterTex(must)}$이다. 따라서 최솟값은 $${sumTex(must)}=${v}$이다.`;
  return {
    branch:
      ask === 0
        ? f.rel === "sub"
          ? "첫 조건이 반드시 넣는 원소를 정한다"
          : "두 조건 모두 넣지 못하는 원소를 정한다"
        : f.rel === "dis"
          ? "첫 조건이 X 와 S 가 서로소로 정리된다"
          : "첫 조건이 X ⊂ S 로 정리된다",
    form: (first * W + second) * 4 + ask,
    slots:
      ask === 1
        ? [w.n, rosterTex(w.a), rosterTex(w.b), k]
        : [w.n, rosterTex(w.a), rosterTex(w.b)],
    answer: `$${v}$`,
    steps: [
      `${chainEq(f.chain)}이므로 첫 조건은 ${condText(f)}. 그러므로 ${fixLine(w, f, rosterTex)}.`,
      `$${toX(SECONDS[second]!.lhs)}=X$는 $X$에서 $${h.s}$의 원소를 빼도 $X$ 그대로라는 뜻이므로 $${relTex(h)}$이다. 그러므로 ${fixLine(w, h, rosterTex)}.`,
      last,
    ],
  };
}
function check(
  [n, a, b, k]: readonly (string | number | undefined)[],
  p: number,
) {
  const N = int(String(n));
  const [A, B] = [readRoster(String(a)), readRoster(String(b))];
  need(
    N >= 1 && N <= 11 && [...A, ...B].every((v) => v >= 1 && v <= N),
    "원소가 U 밖에 있습니다.",
  );
  need(p >= 0 && p < FIRSTS.length * W * 4);
  const ask = p % 4;
  const second = Math.floor(p / 4) % W;
  const first = Math.floor(p / 4 / W);
  // 다른 길: U 의 부분집합 X 를 모두 만들어, 원소마다 두 조건식의 양변에 드는가를 견준다(X 는 셋째 집합 C 로 읽는다).
  const conds = [
    [FIRSTS[first]!.chain[0], parse(FIRSTS[first]!.rhs)],
    [parse(SECONDS[second]!.lhs), parse("C")],
  ] as const;
  const K = ask === 1 ? int(String(k)) : 0;
  const sums: number[] = [];
  for (let s = 0; s < 1 << N; s += 1) {
    const ok = span(1, N).every((v) => {
      const c =
        (A.includes(v) ? 1 : 0) |
        (B.includes(v) ? 2 : 0) |
        ((s >> (v - 1)) & 1 ? 4 : 0);
      return conds.every(([l, r]) => holds(l, c) === holds(r, c));
    });
    if (!ok || (ask === 1 && !((s >> (K - 1)) & 1))) continue;
    sums.push(sum(span(1, N).filter((v) => (s >> (v - 1)) & 1)));
  }
  need(sums.length > 0);
  const v =
    ask <= 1 ? sums.length : ask === 2 ? Math.max(...sums) : Math.min(...sums);
  return res(v, [v]);
}
const prompts = FIRSTS.flatMap((_, first) =>
  SECONDS.flatMap((__, second) =>
    [0, 1, 2, 3].map((ask) => promptOf(first, second, ask)),
  ),
);
const domain =
  "첫 조건 열 꼴 × 둘째 조건 셋 × 집합 배치 열넷(U 의 원소 8 ~ 11)";
const each = (asks: readonly number[]) => () => {
  const out: Args[] = [];
  const n = FIRSTS.length * W * SETS.length;
  for (let i = 0; i < n; i += 1) {
    // 꼴과 배치가 고루 섞이게 늘어놓는다
    const first = i % FIRSTS.length;
    const second = Math.floor(i / FIRSTS.length) % W;
    const at = (i + Math.floor(i / (FIRSTS.length * W))) % SETS.length;
    for (const ask of asks) {
      if (ask === 1)
        for (let k = 1; k <= SETS[at]![0]; k += 1)
          out.push([first, second, ask, at, k]);
      else out.push([first, second, ask, at, 0]);
    }
  }
  return out;
};
// 묶음 X 의 바탕(첫 조건을 포함관계로)만 하고 둘째 조건을 빠뜨린 풀이
const drop = (
  first: number,
  second: number,
  ask: number,
  at: number,
  k: number,
) => {
  const w = world(at);
  const wrong = misreads(w, formsOf(first, second), true).find(
    ([name]) => name === "2째 조건을 빠뜨림",
  );
  return (wrong && answer(wrong[1], askOf(ask, k))) ?? -1;
};

export const countXTwoConditions = spec<Args>({
  key: "count-x-two-conditions",
  format: "단답형",
  // 재검토 HC20206b-24: 69~73(응용)과 판단이 같고 경우가 더 생기지 않아 응용으로 내렸다(조건을 더해 끌어올리지 않는다)
  difficulty: "응용",
  title: "조건식 둘을 법칙으로 정리해 집합 X 의 원소의 합의 최댓값 구하기",
  ability: "reasoning",
  plan: "첫 조건을 법칙으로 정리해 반드시 넣는 원소나 넣지 못하는 원소를 정하고, 둘째 조건을 «X 와 서로소»로 읽어 넣지 못하는 원소를 정한다. 합이 가장 크려면 넣지 못하는 원소만 빼고 모두 넣는다.",
  why: "조건식 둘을 각각 정리해 넣는 원소와 넣지 못하는 원소를 가르는 것까지가 판단이고, 그 뒤는 넣지 못하는 원소만 빼고 더하면 된다. 어느 조건이든 넣는 원소와 넣지 못하는 원소를 바꿔 읽거나 빠뜨리면 최댓값이 달라진다.",
  concepts: [2, 4, 6, 8],
  pre: [PRODUCT_RULE],
  bundle: "X",
  idle: {
    slots: [1, 2],
    why: "최댓값은 넣지 못하는 원소에만 닿아, 넣지 못하는 원소를 바꾸지 않게 A 나 B 의 원소 하나를 다른 수로 바꾸어도 답이 같을 수 있다.",
  },
  prompt: prompts,
  args: [],
  more: {
    // 원소 k 를 갖는 X 의 개수 · 합의 최솟값은 짓지 않는다 — 둘째 조건(넣지 못하는 원소만 정한다)을 바꿔 읽거나 빠뜨려도 답이 같다
    domain: `${domain}, 묻는 것은 X 의 모든 원소의 합의 최댓값`,
    when: "정해지지 않은 원소가 2 ~ 7 개. 흔한 잘못 읽기(조건 하나를 빠뜨림 · 넣는 원소와 넣지 못하는 원소를 바꿈 포함)의 답이 정답과 다르다.",
    // «S ⊂ X» 로 정리되는 첫 조건은 최댓값에 닿지 않아(반드시 넣는 원소는 어차피 넣는다) 거름에서 빠진다
    branch:
      "첫 조건이 X 와 S 가 서로소로 정리된다 / 첫 조건이 X ⊂ S 로 정리된다",
    load: "부분집합은 2¹¹ 개를 넘지 않는다",
    each: each([2]),
    test,
    count: 10,
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    drop,
  },
  make,
  check,
});

export const countXTwoCount = spec<Args>({
  key: "count-x-two-count",
  format: "단답형",
  difficulty: "응용",
  title: "조건식 둘을 법칙으로 정리해 집합 X 의 개수 구하기",
  ability: "reasoning",
  plan: "첫 조건을 법칙으로 정리해 반드시 넣는 원소나 넣지 못하는 원소를 정하고, 둘째 조건을 «X 와 서로소»로 읽어 넣지 못하는 원소를 정한다. 두 조건이 정한 원소를 덜고 남은 원소마다 넣고 빼는 두 가지를 센다.",
  why: "조건식 둘을 각각 정리해야 정해지는 원소가 모두 드러나고, 둘째 조건은 차집합이 그대로인 뜻을 «넣지 못하는 원소»로 읽어야 한다.",
  concepts: [2, 4, 6, 8],
  pre: [PRODUCT_RULE],
  bundle: "X",
  idle: {
    slots: [1, 2],
    why: "답은 두 조건이 정하는 원소의 개수에만 닿아, 그 개수를 바꾸지 않게 A 나 B 의 원소 하나를 다른 수로 바꾸어도 답이 같다.",
  },
  prompt: prompts,
  args: [],
  more: {
    domain: `${domain}, 묻는 것은 X 의 개수`,
    when: "지수는 3 · 5 · 6 · 7. 흔한 잘못 읽기(조건 하나를 빠뜨림 포함)의 답이 정답과 다르다.",
    branch:
      "첫 조건이 반드시 넣는 원소를 정한다 / 두 조건 모두 넣지 못하는 원소를 정한다",
    load: "부분집합은 2¹¹ 개를 넘지 않는다",
    // 재검토 HC20206b-5: 70 · 72 는 109 · 112 와 U · A · B · 두 조건이 글자까지 같아 뺐다(남은 셋은 앞 판 그대로)
    each: () => [
      [0, 0, 0, 0, 0],
      [0, 1, 0, 10, 0],
      [0, 0, 0, 3, 0],
    ],
    test,
    count: 6,
    twin: keyOf,
    same: (...a) => [keyOf(...a)],
    drop,
  },
  make,
  check,
});
