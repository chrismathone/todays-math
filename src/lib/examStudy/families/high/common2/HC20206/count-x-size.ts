/**
 * HC20206 M3 — 집합 X 의 조건식 둘을 법칙으로 정리하고, 원소의 개수까지 주어진 X 의 개수 세기(심화중 단답형 · 묶음 X).
 *
 * 판단 셋이 얽힌다: ① 첫 조건을 분배법칙(또는 드모르간의 법칙)으로 정리해 반드시 넣는 원소를 정한다. ② 둘째 조건
 * «X−(A−B)=X» 를 서로소로 읽어 넣지 못하는 원소를 정한다. ③ 원소의 개수가 m 이므로 남은 원소에서 m − (반드시 넣는 원소의
 * 개수) 개만 고른다 — ①이 ③의 고르는 수를 정한다. 크기를 잊고 2^(남은 수)로 센 풀이, 둘째 조건을 빠뜨린 풀이(`drop`),
 * 반드시 넣는 원소를 덜지 않고 m 개를 고른 풀이는 모두 다른 답이 된다(`audit`).
 *
 * 같은 문항: H4 의 열쇠에 m 을 더한 것.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { holds, parse, readRoster, rosterTex, span } from "./alg";
import { FORMS, HIGHS, LOWS, SETS, fixed } from "./count-x-two-conditions";
import { COMBINATION } from "./pre";

/** [꼴, 집합 배치, X 의 원소의 개수] */
type Args = [form: number, at: number, m: number];
const comb = (n: number, r: number): number => {
  if (r < 0 || r > n) return 0;
  let v = 1;
  for (let i = 1; i <= r; i += 1) v = (v * (n - r + i)) / i;
  return Math.round(v);
};
const sizes = (form: number, at: number) => {
  const { n, must, ban } = fixed(form, at);
  return {
    n,
    k: must.length,
    b: ban.length,
    free: n - must.length - ban.length,
  };
};
/** 흔한 오류를 끝까지 이어 간 답 */
export function errorsM3(form: number, at: number, m: number) {
  const { n, k, free } = sizes(form, at);
  return {
    // 둘째 조건을 빠뜨림
    noBan: comb(n - k, m - k),
    // 크기를 잊고 남은 원소를 모두 넣고 빼는 두 가지로 셈
    noSize: 2 ** free,
    // 반드시 넣는 원소를 덜지 않고 남은 원소에서 m 개를 고름
    noMust: comb(free, m),
  };
}
const answerOf = (form: number, at: number, m: number) => {
  const { k, free } = sizes(form, at);
  return comb(free, m - k);
};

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
  prompt: FORMS.map(
    ([lo, hi]) =>
      `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=@$, $B=@$에 대하여 $U$의 부분집합 $X$가 $${LOWS[lo]!.lhs}=${LOWS[lo]!.rhs}$, $${HIGHS[hi]!.lhs}=X$를 모두 만족시킨다. 집합 $X$의 원소의 개수가 $@$일 때, 집합 $X$의 개수를 구하시오.`,
  ),
  args: [],
  more: {
    domain:
      "H4 의 다섯 꼴 × 집합 배치 일곱, 원소의 개수는 반드시 넣는 원소보다 하나 ~ 넷 많다",
    when: "남은 원소에서 고르는 수가 1 이상 남은 수 − 1 이하. 흔한 오류 셋의 답이 정답과 다르다. m 을 1 바꾸면 답이 바뀐다.",
    branch: "반드시 넣는 원소가 A∩B 의 원소 / A 의 원소",
    load: "조합은 ₇C₃ = 35 이하",
    each: () => {
      const out: Args[] = [];
      for (let i = 0; i < 35; i += 1) {
        const form = i % 5;
        const at = (i + Math.floor(i / 5)) % 7;
        const { k } = sizes(form, at);
        for (const d of [1, 2, 3]) out.push([form, at, k + d]);
      }
      return out;
    },
    test: (form, at, m) => {
      const { k, b, free } = sizes(form, at);
      if (free < 3 || free > 7) return "남은 원소의 수가 범위 밖";
      if (!k || !b) return "정해지는 원소가 없다";
      const r = m - k;
      if (r < 1 || r > free - 1) return "고르는 수가 범위 밖";
      const v = answerOf(form, at, m);
      if (comb(free, r + 1) === v) return "m 을 1 늘려도 답이 같다";
      for (const [name, w] of Object.entries(errorsM3(form, at, m)))
        if (w === v) return `오류 «${name}»의 답이 같다`;
      return false;
    },
    count: 10,
    twin: (form, at, m) => {
      const { n, k, b } = sizes(form, at);
      return `cxs:${FORMS[form]![0] === 2 ? "A" : "meet"}:${n}:${k}:${b}:${m}`;
    },
    same: (form, at, m) => {
      const { n, k, b } = sizes(form, at);
      return [
        `cxs:${FORMS[form]![0] === 2 ? "A" : "meet"}:${n}:${k}:${b}:${m}`,
      ];
    },
    // 묶음 X 의 바탕(첫 조건을 포함관계로)과 크기만 쓰고 둘째 조건을 빠뜨린 풀이
    drop: (form, at, m) => errorsM3(form, at, m).noBan,
    audit: (form, at, m) => {
      const v = answerOf(form, at, m);
      for (const [name, w] of Object.entries(errorsM3(form, at, m)))
        if (w === v) return `오류 «${name}»의 답이 정답과 같다`;
      return false;
    },
  },
  make(form, at, m) {
    const [n, a, b] = SETS[at]!;
    const [lo, hi] = FORMS[form]!;
    const L = LOWS[lo]!;
    const H = HIGHS[hi]!;
    const { must, ban } = fixed(form, at);
    const { k, free } = sizes(form, at);
    const r = m - k;
    const v = answerOf(form, at, m);
    const mustName = L.set === "meet" ? "A\\cap B" : "A";
    return {
      branch:
        L.set === "meet"
          ? "반드시 넣는 원소가 A∩B 의 원소"
          : "반드시 넣는 원소가 A 의 원소",
      form,
      slots: [n, rosterTex(a), rosterTex(b), m],
      answer: `$${v}$`,
      steps: [
        `${L.law}에 의하여 $${L.lhs}=${L.mid}$이므로 첫 조건은 $${L.mid}=${L.rhs}$이고, 이것은 $${L.rel}$와 같다. 그러므로 $${mustName}=${rosterTex(must)}$의 원소 $${k}$개는 $X$에 반드시 넣는다.`,
        `$${H.lhs}=X$는 $X\\cap (${H.diff})=\\varnothing$이라는 뜻이므로 $${H.diff}=${rosterTex(ban)}$의 원소는 $X$에 넣지 못한다.`,
        `나머지 원소는 $${n}-${k}-${ban.length}=${free}$개이다.`,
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
    need(form >= 0 && form < FORMS.length);
    const [lo, hi] = FORMS[form]!;
    // 다른 길: 원소가 M 개인 U 의 부분집합 X 를 모두 만들어, 원소마다 두 조건식의 양변에 드는가를 견준다.
    const conds = [
      [LOWS[lo]!.lhs, LOWS[lo]!.rhs],
      [HIGHS[hi]!.lhs, "X"],
    ].map(
      ([l, r]) =>
        [parse(l!.replace(/X/g, "C")), parse(r!.replace(/X/g, "C"))] as const,
    );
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
