/**
 * HC20204 T3 — A={1, …, n} 의 두 부분집합 X, Y 가 X∪Y=A, X∩Y⊂C, m∈X 를 만족시키는 순서쌍 (X, Y) 의 개수
 * (심화상 단답형 · 묶음 X). 꼴 0 은 C=«d 의 양의 배수», 꼴 1 은 C=«N 의 양의 약수»(N≤n).
 *
 * 원소마다 네 갈래(X 에 속하고 Y 에 속하지 않음 · Y 에 속하고 X 에 속하지 않음 · 둘 다 · 어느 쪽도 아님)를 세 조건이
 * 거른다: X∪Y=A 가 «어느 쪽도 아님»을, X∩Y⊂C 가 C 밖의 원소에서 «둘 다»를, m∈X 가 m 에서 «Y 에 속하고 X 에
 * 속하지 않음»을 지운다. 그래서 m 의 갈래 수가 m 이 C 에 속하는지에 따라 2 또는 1 이다 — 이 얽힘이 갈래다.
 * m∈C 이면 3^(c−1)·2^(n−c+1), m∉C 이면 3^c·2^(n−c−1).
 * 설계표의 «X∩Y={1}»은 원소마다 갈래가 하나 또는 둘이라 세 갈래가 남지 않아, 교집합을 C 의 부분집합으로 두고
 * 심화상의 얽힘으로 m∈X 를 더했다.
 * 흔한 오류(m∈X 를 빠뜨림 · m 의 갈래를 C 와 상관없이 하나로 · 원소마다 두 갈래로 2ⁿ · 교집합의 조건을 빠뜨린 3ⁿ)가
 * 모두 정답과 다르다.
 *
 * 재검토 HC20204a(붙임 2 의 17): 지수 1 은 쓰지 않는다(3^{1} → 3).
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import { divisors, loose, roster, span } from "./sets";

/** 거듭제곱 — 지수가 1 이면 밑만 */
const pw = (b: number, e: number) => (e === 1 ? `${b}` : `${b}^{${e}}`);
const KEY = "pairs-union-intersection";
/** [꼴, n, k, m] — 꼴 0 의 k 는 d(배수), 꼴 1 의 k 는 N(약수). m∈X */
type Args = [form: number, n: number, k: number, m: number];

const cOf = (form: number, n: number, k: number) =>
  form === 0
    ? span(1, n).filter((x) => x % k === 0)
    : divisors(k).filter((x) => x <= n);
const countOf = (n: number, c: number, inC: boolean) =>
  inC ? 3 ** (c - 1) * 2 ** (n - c + 1) : 3 ** c * 2 ** (n - c - 1);
export function errorsT3(n: number, c: number, inC: boolean) {
  return {
    noM: 3 ** c * 2 ** (n - c),
    oneWay: inC ? 3 ** (c - 1) * 2 ** (n - c) : 3 ** c * 2 ** (n - c - 1) * 2,
    two: 2 ** n,
    noInter: 3 ** n,
  };
}

function check(slots: readonly string[], form: number) {
  const [n, k, m] = slots.map(int) as [number, number, number];
  need(n >= 2 && n <= 10 && k >= 1 && m >= 1 && m <= n);
  // 다른 길: A 의 부분집합을 비트로 두고 순서쌍 (X, Y) 를 모두 세어 본다.
  let C = 0;
  for (let x = 1; x <= n; x++)
    if (form === 0 ? x % k === 0 : k % x === 0) C |= 1 << (x - 1);
  const full = (1 << n) - 1;
  const M = 1 << (m - 1);
  let count = 0;
  for (let X = 0; X <= full; X++)
    if (X & M)
      for (let Y = 0; Y <= full; Y++)
        if ((X | Y) === full && (X & Y & ~C) === 0) count++;
  let c = 0;
  for (let b = C; b; b &= b - 1) c++;
  return res(count, c, n - c);
}

export const pairsUnionIntersection = spec<Args>({
  key: KEY,
  format: "단답형",
  difficulty: "심화상",
  title: "합집합과 교집합의 조건을 만족시키는 순서쌍의 개수",
  ability: "reasoning",
  plan: "원소마다 «X 에 속하고 Y 에 속하지 않음», «Y 에 속하고 X 에 속하지 않음», «둘 다», «어느 쪽에도 속하지 않음»을 두고, 세 조건이 지우는 갈래를 빼고 곱의 법칙으로 센다.",
  why: "합집합의 조건은 «어느 쪽에도 속하지 않음»을, 교집합의 조건은 C 밖의 원소에서 «둘 다»를, m∈X 는 m 에서 X 에 속하지 않는 갈래를 지워 m 의 갈래 수가 m 이 C 에 속하는지에 따라 달라진다.",
  concepts: [1, 2, 6],
  pre: ["h1-03-01-c2"],
  bundle: "X",
  prompt: [
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$, $C=\\{x\\mid x\\text{는 }@\\text{의 양의 배수}\\}$에 대하여 $X\\cup Y=A$, $X\\cap Y\\subset C$, $@\\in X$를 만족시키는 $A$의 두 부분집합 $X$, $Y$의 순서쌍 $(X, Y)$의 개수를 구하시오.",
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$, $C=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 $X\\cup Y=A$, $X\\cap Y\\subset C$, $@\\in X$를 만족시키는 $A$의 두 부분집합 $X$, $Y$의 순서쌍 $(X, Y)$의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "n 은 4 ~ 8, m 은 1 ~ n. 꼴 0 의 d 는 2 ~ 4, 꼴 1 의 N 은 4 ~ n. C 와 A 가 겹치는 원소는 둘 이상, C 밖의 A 의 원소도 둘 이상",
    when: "흔한 오류 다섯의 개수가 모두 정답과 다르다. 답은 1000 이하.",
    branch: "m 이 C 에 속한다 / 속하지 않는다",
    load: "원소 여덟 개 이하",
    each: () => {
      const out: Args[] = [];
      for (const n of span(4, 8))
        for (const m of span(1, n)) {
          for (const d of [2, 3, 4]) out.push([0, n, d, m]);
          for (const N of span(4, n)) out.push([1, n, N, m]);
        }
      return spread(out, KEY);
    },
    test: (form, n, k, m) => {
      const C = cOf(form, n, k);
      const c = C.length;
      if (c < 2 || n - c < 2) return "C 의 원소나 C 밖의 원소가 둘보다 적다";
      const right = countOf(n, c, C.includes(m));
      if (right > 1000) return "답이 크다";
      if (Object.values(errorsT3(n, c, C.includes(m))).includes(right))
        return "오류대로 세어도 같은 개수";
      return loose(build(form, n, k, m), (s, f) => check(s, f));
    },
    count: 10,
    // n, C 의 원소 수, m 이 C 에 속하는지가 같으면 C 와 m 이 달라도 같은 셈이다.
    twin: (form, n, k, m) => key(form, n, k, m),
    same: (form, n, k, m) => [`Xpair:${key(form, n, k, m)}`],
    // 묶음 X 에 더하는 판단 «교집합의 조건이 C 밖에서 '둘 다'를 지운다» — 빼면 m 만 거른 3ⁿ 꼴
    drop: (_form, n) => `$${2 * 3 ** (n - 1)}$`,
    audit: (form, n, k, m) => {
      const C = cOf(form, n, k);
      const b = build(form, n, k, m);
      if (
        check(b.slots!.map(String), form).answer !==
        countOf(n, C.length, C.includes(m))
      )
        return "순서쌍을 모두 센 개수가 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function key(form: number, n: number, k: number, m: number): string {
  const C = cOf(form, n, k);
  return `${n}|${C.length}|${C.includes(m) ? 1 : 0}`;
}

function build(form: number, n: number, k: number, m: number): HighCase {
  const C = cOf(form, n, k);
  const c = C.length;
  const inC = C.includes(m);
  const rest = span(1, n).filter((x) => !C.includes(x));
  const answer = countOf(n, c, inC);
  const list = (xs: number[]) => xs.map((x) => `$${x}$`).join(", ");
  const [c3, c2] = inC ? [c - 1, n - c] : [c, n - c - 1];
  const prod = inC
    ? `$${pw(3, c3)}\\times ${pw(2, c2)}\\times 2=${3 ** c3}\\times ${2 ** c2}\\times 2=${answer}$`
    : `$${pw(3, c3)}\\times ${pw(2, c2)}=${3 ** c3}\\times ${2 ** c2}=${answer}$`;
  return {
    branch: inC ? "m 이 C 에 속한다" : "m 이 C 에 속하지 않는다",
    form,
    slots: [n, k, m],
    answer: `$${answer}$`,
    steps: [
      `$A=${roster(span(1, n))}$이고, $A$의 원소 가운데 $C$에 속하는 것은 ${list(C)}의 $${c}$개, $C$에 속하지 않는 것은 ${list(rest)}의 $${n - c}$개이다.`,
      "$A$의 원소마다 «$X$에 속하고 $Y$에 속하지 않는다», «$Y$에 속하고 $X$에 속하지 않는다», «$X$, $Y$에 모두 속한다», «어느 쪽에도 속하지 않는다»의 네 가지가 있다.",
      "$X\\cup Y=A$이므로 «어느 쪽에도 속하지 않는다»는 없고, $X\\cap Y\\subset C$이므로 «$X$, $Y$에 모두 속한다»는 $C$의 원소만 가능하다. 따라서 $C$에 속하는 원소는 각각 $3$가지, $C$에 속하지 않는 원소는 각각 $2$가지이다.",
      inC
        ? `$${m}\\in X$이므로 $${m}$은 «$Y$에 속하고 $X$에 속하지 않는다»가 될 수 없고, $${m}$은 $C$에 속하므로 $2$가지이다. 나머지 $C$의 원소 $${c3}$개는 $3$가지, $C$에 속하지 않는 원소 $${c2}$개는 $2$가지이다.`
        : `$${m}\\in X$이고 $${m}$은 $C$에 속하지 않으므로 $${m}$은 «$X$에 속하고 $Y$에 속하지 않는다»의 $1$가지뿐이다. $C$의 원소 $${c3}$개는 $3$가지, 나머지 $C$에 속하지 않는 원소 $${c2}$개는 $2$가지이다.`,
      `곱의 법칙에 의하여 순서쌍 $(X, Y)$의 개수는 ${prod}이다.`,
    ],
  };
}
