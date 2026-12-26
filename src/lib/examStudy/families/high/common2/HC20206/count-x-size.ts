/**
 * HC20206 M3 — 집합 X 의 조건식 둘을 법칙으로 정리하고, 원소의 개수까지 주어진 X 의 개수 세기(심화중 단답형 · 묶음 X).
 *
 * 판단 셋이 얽힌다: ① 첫 조건(`FIRSTS` 가운데 «S ⊂ X» 로 정리되는 것)을 법칙으로 정리해 반드시 넣는 원소를 정한다.
 * ② 둘째 조건 «X−S=X» 를 서로소로 읽어 넣지 못하는 원소를 정한다. ③ 원소의 개수가 m 이므로 남은 원소에서
 * m − (반드시 넣는 원소의 개수) 개만 고른다 — ①이 ③의 고르는 수를 정한다.
 * 흔한 잘못 읽기(`x-cond.ts` 의 `misreads` — 넣는 원소와 넣지 못하는 원소를 바꿈 · 조건 하나를 빠뜨림 포함)와 크기를 잊은 풀이 ·
 * 반드시 넣는 원소를 덜지 않은 풀이(`errorsM3`)의 답이 정답과 같은 문항은 만들지 않는다.
 *
 * 집합 배치는 H4(`count-x-two-conditions`)와 겹치지 않는다. 같은 문항: X 를 Xᶜ 로 바꾼 것까지 같게 친 «원소마다의 뜻»이
 * 같은 것 — 원소의 개수 m 만 다른 것도 같은 문항으로 친다.
 */
import { int, need, res } from "../../check";
import { spec, lastSound } from "../../spec";
import { holds, parse, readRoster, rosterTex, span, tex } from "./alg";
import { COMBINATION } from "./pre";
import {
  condText,
  answer,
  chainEq,
  clsKey,
  clsOf,
  comb,
  els,
  endTex,
  FIRSTS,
  meet,
  misreads,
  relTex,
  sameWrong,
  SECONDS,
  secondForm,
  sEls,
  toX,
  type World,
} from "./x-cond";

/** «…이라는 / …라는»: 수식의 끝 읽기를 따른다(재검토 HC20206c-2) */
const ira = (tex: string) => (lastSound(tex) ? "이라는" : "라는");

/** [첫 조건, 둘째 조건, 집합 배치, X 의 원소의 개수] */
type Args = [first: number, second: number, at: number, m: number];
const W = SECONDS.length;
/** [n, A, B] */
const SETS: readonly (readonly [
  number,
  readonly number[],
  readonly number[],
])[] = [
  [9, [1, 2, 4, 7], [2, 3, 7]],
  [10, [2, 3, 5, 8], [3, 6, 8, 9]],
  [8, [1, 3, 5], [3, 4, 5, 7]],
  [10, [1, 4, 6, 9, 10], [4, 5, 10]],
  [9, [2, 5, 6], [1, 5, 6, 8]],
  [11, [3, 4, 7, 10], [2, 4, 10]],
  [8, [2, 3, 6, 8], [3, 8]],
  [10, [1, 3, 6, 7], [3, 4, 7, 10]],
  [9, [1, 2, 5, 8], [2, 5, 6]],
  [11, [2, 4, 6, 9, 11], [1, 4, 9]],
  [8, [1, 2, 4, 6], [2, 5, 6]],
  [10, [3, 5, 8, 9], [1, 3, 8, 10]],
  [9, [2, 4, 6, 7, 9], [4, 7, 8]],
  [11, [1, 3, 5, 8], [3, 6, 8, 10, 11]],
];
/** «S ⊂ X» 로 정리되는 첫 조건만 — 반드시 넣는 원소가 고를 수를 정한다 */
const SUBS = FIRSTS.flatMap((f, i) => (f.rel === "sub" ? [i] : []));
const world = (at: number): World => {
  const [n, a, b] = SETS[at]!;
  return { n, a, b };
};
const formsOf = (first: number, second: number) => [
  FIRSTS[first]!,
  secondForm(second),
];
const clsFor = (first: number, second: number, at: number) => {
  const w = world(at);
  return meet(formsOf(first, second).map((f) => clsOf(w, f)));
};
/** 흔한 오류 가운데 원소마다의 뜻으로 나타나지 않는 둘의 답 */
export function errorsM3(first: number, second: number, at: number, m: number) {
  const c = clsFor(first, second, at);
  const free = els(c, 0).length;
  return {
    // 크기를 잊고 남은 원소를 모두 넣고 빼는 두 가지로 셈
    noSize: 2 ** free,
    // 반드시 넣는 원소를 덜지 않고 남은 원소에서 m 개를 고름
    noMust: comb(free, m),
  };
}

export const countXSize = spec<Args>({
  key: "count-x-size",
  format: "단답형",
  difficulty: "심화중",
  title: "조건식 둘을 정리하고 원소의 개수가 정해진 집합 X 의 개수 구하기",
  ability: "reasoning",
  plan: "첫 조건을 법칙으로 정리해 반드시 넣는 원소를, 둘째 조건을 서로소로 읽어 넣지 못하는 원소를 정한다. 원소의 개수에서 반드시 넣는 원소의 개수를 덜고, 그만큼을 남은 원소에서 고르는 조합으로 센다.",
  why: "조건 해석이 셋이고 얽힌다 — 첫 조건을 정리해 얻은 반드시 넣는 원소의 개수가 원소의 개수 조건에서 고를 수를 정하고, 둘째 조건이 고를 원소의 범위를 줄인다.",
  concepts: [2, 4, 6, 8],
  pre: [COMBINATION],
  bundle: "X",
  idle: {
    slots: [1, 2],
    why: "답은 두 조건이 정하는 원소의 개수에만 닿아, 그 개수를 바꾸지 않게 A 나 B 의 원소 하나를 다른 수로 바꾸어도 답이 같다.",
  },
  prompt: FIRSTS.flatMap((f, first) =>
    SECONDS.map(
      (s) =>
        `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=@$, $B=@$에 대하여 $U$의 부분집합 $X$가 $${toX(tex(FIRSTS[first]!.chain[0]))}=${toX(f.rhs)}$, $${toX(s.lhs)}=X$를 모두 만족시킨다. 집합 $X$의 원소의 개수가 $@$일 때, 집합 $X$의 개수를 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "«S ⊂ X» 로 정리되는 첫 조건 다섯 × 둘째 조건 셋 × 집합 배치 열넷, 원소의 개수는 반드시 넣는 원소보다 하나 ~ 넷 많다",
    when: "남은 원소에서 고르는 수가 1 이상 남은 수 − 1 이하. 흔한 잘못 읽기와 오류 둘의 답이 정답과 다르다. m 을 1 바꾸면 답이 바뀐다.",
    branch:
      "반드시 넣는 원소가 A∩B 의 원소 / 반드시 넣는 원소가 A∩B 가 아닌 집합의 원소",
    load: "조합은 ₇C₃ = 35 이하",
    each: () => {
      // 처음은 첫 검토에서 그대로 두기로 한 문항(10 이하 · {2, 3, 5, 8} · {3, 6, 8, 9} · 원소 5개)
      const out: Args[] = [[0, 1, 1, 5]];
      const all = SUBS.length * W * SETS.length;
      for (let i = 0; i < all; i += 1) {
        const first = SUBS[i % SUBS.length]!;
        const second = Math.floor(i / SUBS.length) % W;
        const at = (i + Math.floor(i / (SUBS.length * W))) % SETS.length;
        const k = els(clsFor(first, second, at), 1).length;
        for (const d of [1, 2, 3, 4]) out.push([first, second, at, k + d]);
      }
      return out;
    },
    test: (first, second, at, m) => {
      const c = clsFor(first, second, at);
      if (!c.every((x) => x !== null)) return "두 조건이 어긋난다";
      const k = els(c, 1).length;
      const free = els(c, 0).length;
      if (free < 3 || free > 7) return "남은 원소의 수가 범위 밖";
      if (!k || !els(c, -1).length) return "정해지는 원소가 없다";
      const r = m - k;
      if (r < 1 || r > free - 1) return "고르는 수가 범위 밖";
      const v = comb(free, r);
      if (comb(free, r + 1) === v) return "m 을 1 늘려도 답이 같다";
      return sameWrong(
        world(at),
        formsOf(first, second),
        { kind: "size", m },
        Object.entries(errorsM3(first, second, at, m)),
      );
    },
    count: 10,
    twin: (first, second, at) =>
      `cxs:${clsKey(clsFor(first, second, at), true)}`,
    same: (first, second, at) => [
      `cxs:${clsKey(clsFor(first, second, at), true)}`,
    ],
    // 묶음 X 의 바탕(첫 조건을 포함관계로)과 크기만 쓰고 둘째 조건을 빠뜨린 풀이
    drop: (first, second, at, m) => {
      const wrong = misreads(world(at), formsOf(first, second), true).find(
        ([name]) => name === "2째 조건을 빠뜨림",
      );
      return (wrong && answer(wrong[1], { kind: "size", m })) ?? -1;
    },
    audit: (first, second, at, m) => {
      const v = answer(clsFor(first, second, at), { kind: "size", m });
      for (const [name, x] of Object.entries(errorsM3(first, second, at, m)))
        if (x === v) return `오류 «${name}»의 답이 정답과 같다`;
      return false;
    },
  },
  make(first, second, at, m) {
    const w = world(at);
    const f = FIRSTS[first]!;
    const h = secondForm(second);
    const c = clsFor(first, second, at);
    const must = els(c, 1);
    const k = must.length;
    const free = els(c, 0).length;
    const r = m - k;
    const v = comb(free, r);
    const ban = sEls(w, h);
    return {
      branch:
        f.s === "A\\cap B"
          ? "반드시 넣는 원소가 A∩B 의 원소"
          : "반드시 넣는 원소가 A∩B 가 아닌 집합의 원소",
      form: first * W + second,
      slots: [w.n, rosterTex(w.a), rosterTex(w.b), m],
      answer: `$${v}$`,
      steps: [
        `${chainEq(f.chain)}이므로 첫 조건은 ${condText(f)}. 그러므로 $${f.s}=${rosterTex(sEls(w, f))}$의 원소 $${k}$개는 $X$에 반드시 넣는다.`,
        `$${toX(SECONDS[second]!.lhs)}=X$는 $${relTex(h)}$${ira(relTex(h))} 뜻이므로 $${h.s}=${rosterTex(ban)}$의 원소는 $X$에 넣지 못한다.`,
        `나머지 원소는 $${w.n}-${k}-${w.n - k - free}=${free}$개이다.`,
        `$X$의 원소는 $${m}$개이고 그 가운데 $${k}$개는 정해져 있으므로, 나머지 원소 $${free}$개에서 $${r}$개를 더 고른다.`,
        `따라서 구하는 $X$의 개수는 ${"$"}{}_{${free}}\\mathrm{C}_{${r}}=${v}$이다.`,
      ],
    };
  },
  check([n, a, b, m], form) {
    const N = int(n!);
    const M = int(m!);
    const [A, B] = [readRoster(String(a)), readRoster(String(b))];
    need(
      N >= 1 && N <= 11 && [...A, ...B].every((v) => v >= 1 && v <= N),
      "원소가 U 밖에 있습니다.",
    );
    need(form >= 0 && form < FIRSTS.length * W);
    const f = FIRSTS[Math.floor(form / W)]!;
    // 다른 길: 원소가 M 개인 U 의 부분집합 X 를 모두 만들어, 원소마다 두 조건식의 양변에 드는가를 견준다.
    const conds = [
      [f.chain[0], parse(f.rhs)],
      [parse(SECONDS[form % W]!.lhs), parse("C")],
    ] as const;
    let count = 0;
    for (let s = 0; s < 1 << N; s += 1) {
      let size = 0;
      for (let t = s; t; t &= t - 1) size += 1;
      if (size !== M) continue;
      const ok = span(1, N).every((v) => {
        const c =
          (A.includes(v) ? 1 : 0) |
          (B.includes(v) ? 2 : 0) |
          ((s >> (v - 1)) & 1 ? 4 : 0);
        return conds.every(([l, r]) => holds(l, c) === holds(r, c));
      });
      if (ok) count += 1;
    }
    need(count > 0);
    return res(count, [count]);
  },
});
