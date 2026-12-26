/**
 * HC20206 A6 — 집합 X 가 든 조건식을 법칙으로 정리해 포함관계로 바꾼 뒤, X 의 개수나 X 의 원소의 합을 구하기(응용 단답형 · 묶음 X).
 *
 * 판단 하나: (A∪X)∩(B∪X)=X 를 분배법칙으로 (A∩B)∪X=X 로 묶으면 A∩B⊂X 이다 — 이처럼 조건식 열 꼴(`FIRSTS`)을 정리해
 * «S ⊂ X», «X ⊂ S», «X 와 S 가 서로소»로 바꾸고, 반드시 넣는 원소와 넣지 못하는 원소를 정한다.
 *
 * 묻는 것은 넷 — X 의 개수, 원소 k 를 갖는 X 의 개수, X 의 모든 원소의 합의 최댓값 · 최솟값. X 의 개수만 물으면 «반드시
 * 넣는다»와 «넣지 못한다»를 바꿔 읽어도 같은 답이라, 뽑는 것의 절반은 나머지 셋(둘을 가르는 것)이다(갈래).
 * 흔한 잘못 읽기(`x-cond.ts` 의 `misreads`)의 답이 정답과 같은 문항은 만들지 않는다. 거듭제곱의 지수는 3 · 5 · 6 · 7
 * (2² = 2·2, 2⁴ = 4² 를 피한다). 같은 문항: X 를 Xᶜ 로 바꾼 것까지 같게 친 «원소마다의 뜻»과 묻는 것이 같은 것.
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
  fromX,
  misreads,
  objJosa,
  relTex,
  sameWrong,
  toX,
  type Ask,
  type World,
} from "./x-cond";

/** [조건의 꼴, 묻는 것, 집합 배치, 원소 k(묻는 것이 1 일 때)] */
type Args = [form: number, ask: number, at: number, k: number];
const ASKS = ["count", "with", "max", "min"] as const;
/** [n, A, B] */
const SETS: readonly (readonly [
  number,
  readonly number[],
  readonly number[],
])[] = [
  [8, [1, 2, 3, 5], [2, 3, 4, 6]],
  [9, [2, 4, 5, 7], [1, 4, 7]],
  [10, [1, 3, 5, 7, 9], [3, 6, 9]],
  [8, [1, 4, 6], [2, 4, 6, 8]],
  [9, [1, 2, 3], [2, 3, 5, 8]],
  [10, [2, 3, 5, 7], [1, 2, 3, 4, 6]],
  [7, [1, 2, 4], [2, 3, 4]],
  // 재검토 HC20206b-4: 60 · 68 을 바꾼 집합
  [9, [1, 3, 6, 8], [2, 3, 5, 8]],
  [10, [1, 4, 5, 9], [4, 6, 7, 9]],
];
const world = (at: number): World => {
  const [n, a, b] = SETS[at]!;
  return { n, a, b };
};
const askOf = (ask: number, k: number): Ask => {
  const kind = ASKS[ask]!;
  return kind === "with" ? { kind, k } : { kind };
};
const head = (form: number) => {
  const f = FIRSTS[form]!;
  return `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=@$, $B=@$에 대하여 $${toX(tex(f.chain[0]))}=${toX(f.rhs)}$${objJosa(f.rhs)} 만족시키는 $U$의 부분집합 $X$`;
};
const TAILS = [
  "의 개수를 구하시오.",
  " 가운데 $@\\in X$인 것의 개수를 구하시오.",
  "에 대하여 집합 $X$의 모든 원소의 합의 최댓값을 구하시오.",
  "에 대하여 집합 $X$의 모든 원소의 합의 최솟값을 구하시오.",
];
const exponentOk = (e: number) => [3, 5, 6, 7].includes(e);

export const countXAbsorb = spec<Args>({
  key: "count-x-absorb",
  format: "단답형",
  difficulty: "응용",
  title: "조건식을 법칙으로 정리해 집합 X 의 개수나 원소의 합 구하기",
  ability: "reasoning",
  plan: "차집합은 여집합과의 교집합으로 바꾸고 분배법칙 · 드모르간의 법칙 따위로 X 를 한쪽에 모아, 조건을 «S ⊂ X» 같은 포함관계로 바꾼다. 반드시 넣는 원소와 넣지 못하는 원소를 정한 뒤 묻는 것을 구한다.",
  why: "조건식을 법칙으로 정리해야 포함관계가 드러나고, 그 포함의 방향에 따라 반드시 넣는 원소와 넣지 못하는 원소가 갈린다 — 원소의 합이나 원소 k 를 물으면 그 방향이 답을 가른다.",
  concepts: [2, 6, 8],
  pre: [PRODUCT_RULE],
  bundle: "X",
  idle: {
    slots: [0, 1, 2, 3],
    why: "합의 최솟값은 반드시 넣는 원소의 합이라 U 의 원소의 개수에 닿지 않는다. X 의 개수는 정해지는 원소의 개수에만 닿아, 그 개수를 바꾸지 않게 A 나 B 의 원소 하나를 다른 수로 바꾸어도 답이 같다. 원소 k 를 같은 몫(반드시 넣는 원소 · 정해지지 않은 원소)의 다른 원소로 바꾸어도 답이 같다.",
  },
  prompt: FIRSTS.flatMap((_, form) => TAILS.map((t) => head(form) + t)),
  args: [],
  more: {
    domain:
      "조건식 열 꼴 × 묻는 것 넷 × 집합 배치 일곱(U 의 원소 7 ~ 10), 원소 k 는 U 의 원소",
    when: "거듭제곱의 지수는 3 · 5 · 6 · 7. 답은 0 이 아니다. 흔한 잘못 읽기의 답이 정답과 다르다.",
    branch: "X 의 개수를 묻는다 / 원소의 합이나 정해진 원소를 묻는다",
    load: "부분집합은 2¹⁰ 개 이하",
    // 재검토 HC20206b-4: 60(3∈X) · 68(2∈X) 은 그 원소가 A∩B 에 들어 빼도 답이 같았다. 67 은 두고 둘을 «합의 최솟값»으로
    // 바꾸었다 — 60 은 U 9 이하 · A={1, 3, 6, 8} · B={2, 3, 5, 8}(같은 조건식), 68 은 U 10 이하 · A={1, 4, 5, 9} · B={4, 6, 7, 9}
    // 와 (A−X)∩(B−X)=∅. 나머지 여덟은 앞 판 그대로다.
    each: () => [
      [4, 0, 4, 0],
      [0, 3, 7, 0],
      [9, 0, 2, 0],
      [1, 2, 1, 0],
      [2, 0, 6, 0],
      [3, 3, 3, 0],
      [6, 0, 3, 0],
      [5, 3, 5, 0],
      [0, 0, 0, 0],
      [4, 3, 8, 0],
    ],
    test: (form, ask, at, k) => {
      const w = world(at);
      const f = FIRSTS[form]!;
      const c = clsOf(w, f);
      const free = els(c, 0).length;
      const q = askOf(ask, k);
      const v = answer(c, q);
      if (v === null || v === 0) return "답이 0";
      if (!els(c, 1).length && !els(c, -1).length)
        return "정해지는 원소가 없다";
      if (ask === 0 && !exponentOk(free))
        return "지수가 3 · 5 · 6 · 7 이 아니다";
      // 원소 k 는 반드시 넣는 원소 — 정해지지 않은 원소이면 넣는 원소와 넣지 못하는 원소를 바꿔 읽어도 답이 같다
      if (ask === 1 && (c[k - 1] !== 1 || !exponentOk(free)))
        return "원소 k 가 반드시 넣는 원소가 아니거나 지수가 3 · 5 · 6 · 7 이 아니다";
      if (ask === 3 && !els(c, 1).length) return "반드시 넣는 원소가 없다";
      if (ask === 2 && !els(c, -1).length)
        return "넣지 못하는 원소가 없다(최댓값이 U 의 모든 원소의 합)";
      // 최솟값은 정해지지 않은 원소에 닿지 않아 여덟까지 둔다(68)
      if (ask >= 2 && (free < 2 || free > (ask === 3 ? 8 : 7)))
        return "정해지지 않은 원소의 수가 범위 밖";
      return sameWrong(w, [f], q);
    },
    count: 10,
    twin: (form, ask, at, k) => keyOf(form, ask, at, k),
    same: (form, ask, at, k) => [keyOf(form, ask, at, k)],
    // 묶음 X 의 바탕(조건식을 포함관계로)에서 포함의 방향을 거꾸로 읽은 풀이
    drop: (form, ask, at, k) => {
      const w = world(at);
      const q = askOf(ask, k);
      const wrong = misreads(w, [FIRSTS[form]!], true).find(([name]) =>
        name.includes("거꾸로"),
      );
      return (wrong && answer(wrong[1], q)) ?? -1;
    },
  },
  make(form, ask, at, k) {
    const w = world(at);
    const f = FIRSTS[form]!;
    const c = clsOf(w, f);
    const must = els(c, 1);
    const free = els(c, 0);
    const q = askOf(ask, k);
    const v = answer(c, q)!;
    const e = free.length;
    const last =
      ask === 0
        ? `나머지 원소 $${e}$개는 각각 넣거나 넣지 않는 두 가지이므로 구하는 $X$의 개수는 $2^{${e}}=${v}$이다.`
        : ask === 1
          ? `$${k}$는 반드시 넣는 원소이므로 조건을 만족시키는 $X$는 모두 $${k}$를 원소로 갖는다. 나머지 원소 $${e}$개는 각각 넣거나 넣지 않는 두 가지이므로 구하는 개수는 $2^{${e}}=${v}$이다.`
          : ask === 2
            ? `합이 가장 크려면 넣지 못하는 원소만 빼고 모두 넣어 $X=${rosterTex([...must, ...free])}$이다. 따라서 최댓값은 $${sumTex([...must, ...free].sort((x, y) => x - y))}=${v}$이다.`
            : `합이 가장 작으려면 반드시 넣는 원소만 넣어 $X=${rosterTex(must)}$이다. 따라서 최솟값은 $${sumTex(must)}=${v}$이다.`;
    return {
      branch:
        ask === 0 ? "X 의 개수를 묻는다" : "원소의 합이나 정해진 원소를 묻는다",
      form: form * 4 + ask,
      slots:
        ask === 1
          ? [w.n, rosterTex(w.a), rosterTex(w.b), k]
          : [w.n, rosterTex(w.a), rosterTex(w.b)],
      answer: `$${v}$`,
      steps: [
        `${chainEq(f.chain)}이다.`,
        `그러므로 조건은 ${condText(f)}.`,
        `${fixLine(w, f, rosterTex)}.`,
        last,
      ],
    };
  },
  check([n, a, b, k], p) {
    const N = int(n!);
    const [A, B] = [readRoster(String(a)), readRoster(String(b))];
    need(
      N >= 1 && N <= 10 && [...A, ...B].every((v) => v >= 1 && v <= N),
      "원소가 U 밖에 있습니다.",
    );
    need(p >= 0 && p < FIRSTS.length * 4);
    const f = FIRSTS[Math.floor(p / 4)]!;
    const ask = p % 4;
    // 다른 길: U 의 부분집합 X 를 모두 만들어, 원소마다 조건식의 양변에 드는가를 견준다(X 는 셋째 집합 C 로 읽는다).
    const [l, r] = [
      parse(fromX(toX(tex(f.chain[0])))),
      parse(fromX(toX(f.rhs))),
    ];
    const K = ask === 1 ? int(k!) : 0;
    const sums: number[] = [];
    let count = 0;
    for (let s = 0; s < 1 << N; s += 1) {
      const ok = span(1, N).every((v) => {
        const c =
          (A.includes(v) ? 1 : 0) |
          (B.includes(v) ? 2 : 0) |
          ((s >> (v - 1)) & 1 ? 4 : 0);
        return holds(l, c) === holds(r, c);
      });
      if (!ok) continue;
      if (ask === 1 && !((s >> (K - 1)) & 1)) continue;
      count += 1;
      sums.push(sum(span(1, N).filter((v) => (s >> (v - 1)) & 1)));
    }
    need(count > 0);
    const v =
      ask <= 1 ? count : ask === 2 ? Math.max(...sums) : Math.min(...sums);
    return res(v, [v]);
  },
});

function keyOf(form: number, ask: number, at: number, k: number) {
  const c = clsOf(world(at), FIRSTS[form]!);
  return ask === 0
    ? `cxa:count:${clsKey(c, true)}`
    : `cxa:${ask === 1 ? `with${k}` : "sum"}:${clsKey(c, false)}`;
}
