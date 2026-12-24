/**
 * HC20204 B2 — 조건으로 주어진 네 집합 가운데 서로소인 두 집합을 고른다(기본 객관식).
 *
 * 판단 하나: 두 집합에 모두 속하는 원소가 없으면 서로소이다. 네 집합을 원소나열법으로 바꾼 뒤 짝마다 공통인
 * 원소를 찾는다. 서로소인 짝은 여섯 짝 가운데 하나뿐이다.
 *
 * 오답 보기는 공통인 원소가 꼭 하나인 짝이고, 그 원소는 놓치기 쉬운 것이다(1 은 모든 수의 약수 · 2 는 소수 ·
 * 이차방정식의 근 · 범위의 끝 가까이의 정수). 오답 설명은 그 원소를 놓친 실수를 적는다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase, type Wrong } from "../../spec";
import { spread } from "../../common1/grid";
import {
  divisors,
  inter,
  loose,
  roster,
  span,
  uniq,
} from "./sets";

const KEY = "disjoint-pick";
/** [n, p, q, m, u, v] — A 는 n 의 양의 약수, B 는 x²−(p+q)x+pq=0 의 해, C 는 m 보다 작은 소수, D 는 u<x<v 인 정수 */
type Args = [n: number, p: number, q: number, m: number, u: number, v: number];
const NAMES = ["A", "B", "C", "D"] as const;
const PAIRS = [
  [0, 1],
  [0, 2],
  [0, 3],
  [1, 2],
  [1, 3],
  [2, 3],
] as const;
const isPrime = (x: number) => x > 1 && span(2, x - 1).every((d) => x % d);
const label = (i: number, j: number) => `$${NAMES[i]}$와 $${NAMES[j]}$`;
// 후보가 14만 개 남짓이라 약수 · 소수의 목록은 한 번만 만든다(값은 그대로 — 만들기 시간만 줄인다).
const DIVS = new Map<number, number[]>();
const PRIMES = new Map<number, number[]>();
const divsOf = (n: number) => DIVS.get(n) ?? DIVS.set(n, divisors(n)).get(n)!;
const primesBelow = (m: number) =>
  PRIMES.get(m) ?? PRIMES.set(m, span(2, m - 1).filter(isPrime)).get(m)!;
const setsOf = (n: number, p: number, q: number, m: number, u: number, v: number) => [
  [...divsOf(n)],
  uniq([p, q]),
  [...primesBelow(m)],
  span(u + 1, v - 1),
];
/** 짝마다 공통인 원소 */
const commons = (S: number[][]) =>
  PAIRS.map(([i, j]) => ({ i, j, c: inter(S[i]!, S[j]!) }));

/** 오답 짝의 설명 — 공통인 원소 k 를 놓친 까닭 */
function because(i: number, j: number, k: number, args: Args): string {
  const [n, , , m] = args;
  const has = (x: number) => i === x || j === x;
  if (k === 1 && has(0))
    return `$1$이 $${n}$의 양의 약수임을 빠뜨려 두 집합을 서로소로 보았다.`;
  if (k === 2 && has(2))
    return `$2$가 $${m}$보다 작은 소수임을 빠뜨려 두 집합을 서로소로 보았다.`;
  if (has(1))
    return `이차방정식의 근 $${k}$를 빠뜨려 두 집합에 모두 속하는 $${k}$를 보지 못했다.`;
  if (has(3))
    return `부등식을 만족시키는 정수 $${k}$를 빠뜨려 두 집합에 모두 속하는 $${k}$를 보지 못했다.`;
  return `두 집합에 모두 속하는 $${k}$를 보지 못하고 서로소로 보았다.`;
}

function check(slots: readonly string[]) {
  const [n, s, t, m, u, v] = slots.map(int);
  need(n! > 1 && m! > 2 && v! - u! >= 2);
  const A = span(1, n!).filter((x) => n! % x === 0);
  // x²−sx+t=0 의 정수인 근. 정수가 아닌 근은 다른 세 집합(정수의 집합)과 겹치지 않는다.
  const disc = s! * s! - 4 * t!;
  need(disc >= 0, "근이 없습니다.");
  const r = Math.round(Math.sqrt(disc));
  const B =
    r * r === disc && (s! + r) % 2 === 0
      ? uniq([(s! - r) / 2, (s! + r) / 2])
      : [];
  const C = span(2, m! - 1).filter((x) => span(2, x - 1).every((d) => x % d));
  const D = span(u! + 1, v! - 1);
  const S = [A, B, C, D];
  const found = PAIRS.map(([i, j]) => S[i]!.filter((x) => S[j]!.includes(x)));
  const free = found.flatMap((c, k) => (c.length ? [] : [k]));
  need(free.length === 1, "서로소인 짝이 하나가 아닙니다.");
  const [i, j] = PAIRS[free[0]!]!;
  return res(`$${NAMES[i]}$와 $${NAMES[j]}$`, found.flat());
}

export const disjointPick = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "기본",
  title: "조건으로 주어진 집합 가운데 서로소인 두 집합",
  ability: "reasoning",
  plan: "네 집합을 원소나열법으로 나타내고, 짝마다 두 집합에 모두 속하는 원소가 있는지 본다.",
  why: "네 집합의 원소를 나열한 뒤 서로소의 뜻(두 집합에 모두 속하는 원소가 없음)으로 짝을 하나씩 판정한다.",
  concepts: [3, 2],
  pre: [],
  prompt:
    "네 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x^2-@x+@=0\\}$, $C=\\{x\\mid x\\text{는 }@\\text{보다 작은 소수}\\}$, $D=\\{x\\mid @<x<@,\\ x\\text{는 정수}\\}$ 가운데 서로소인 두 집합은?",
  args: [],
  more: {
    domain:
      "n 은 6 ~ 30 의 약수가 여덟 개 이하인 수, B 의 두 근은 1 ~ 12 의 서로 다른 자연수, m 은 5 ~ 13 의 소수, D 는 0 이상의 연속한 정수 둘 ~ 넷",
    when: "여섯 짝 가운데 서로소인 짝이 꼭 하나이고, 보기에 넣는 오답 짝 넷은 공통인 원소가 꼭 하나이다. 발문의 수 하나를 바꾸면 서로소인 짝이나 짝마다의 공통인 원소가 바뀐다.",
    branch: "서로소인 짝(여섯 가운데 하나)",
    load: "원소 여덟 개 이하인 집합 넷",
    each: () => {
      const out: Args[] = [];
      for (const n of span(6, 30).filter((x) => divisors(x).length <= 8 && divisors(x).length >= 3))
        for (const p of span(1, 11))
          for (const q of span(p + 1, 12))
            for (const m of [5, 7, 11, 13])
              for (const u of span(0, 9))
                for (const w of [3, 4, 5]) out.push([n, p, q, m, u, u + w]);
      return spread(out, KEY);
    },
    test: (...args) => {
      const S = setsOf(...args);
      const cs = commons(S);
      const free = cs.filter((c) => !c.c.length);
      if (free.length !== 1) return "서로소인 짝이 하나가 아니다";
      if (cs.filter((c) => c.c.length === 1).length < 4)
        return "공통인 원소가 하나인 짝이 넷보다 적다";
      if (new Set(S.map((x) => x.join())).size !== 4) return "같은 집합이 있다";
      // 오답 넷의 설명은 서로 달라야 한다(같은 실수를 되풀이한 보기는 풀지 않고 지워진다).
      const why = (build(...args).wrong ?? []).map((w) => w[1]);
      if (new Set(why).size !== why.length) return "오답의 설명이 겹친다";
      // m 은 소수라 «m 보다 작은»을 m+1 로 바꾸면 C 에 m 하나만 더해진다. m 이 다른 세 집합에 없으면 답과 중간값이
      // 그대로라 `loose` 가 어차피 버린다 — 그 시험을 돌리기 전에 먼저 거른다(고르는 문항은 그대로, 시간만 준다).
      const [, , , m] = args;
      if (![S[0]!, S[1]!, S[3]!].some((x) => x.includes(m)))
        return "발문의 4번째 자리를 바꾸어도 답과 중간값이 같다";
      return loose(build(...args), (slots) => check(slots));
    },
    count: 10,
    twin: (...args) => setsOf(...args).map((s) => s.join(",")).join("|"),
    same: (...args) => [`disjoint:${setsOf(...args).map((s) => s.join(",")).join("|")}`],
    audit(...args) {
      const S = setsOf(...args);
      for (const w of build(...args).wrong ?? []) {
        // 오답 짝은 공통인 원소가 꼭 하나이고, 그 원소를 빼면 서로소가 된다.
        const at = PAIRS.findIndex(([i, j]) => label(i, j) === w[0]);
        const [i, j] = PAIRS[at]!;
        const c = inter(S[i]!, S[j]!);
        if (c.length !== 1 || !w[1].includes(`$${c[0]}$`))
          return `오답 짝의 공통인 원소가 설명과 다르다: ${w[0]}`;
      }
      return false;
    },
  },
  make: build,
  check: (slots) => check(slots),
});

function build(...args: Args): HighCase {
  const [n, p, q, m, u, v] = args;
  const S = setsOf(...args);
  const cs = commons(S);
  const free = cs.find((c) => !c.c.length)!;
  const ones = cs.filter((c) => c.c.length === 1).slice(0, 4);
  const wrong: Wrong[] = ones.map(({ i, j, c }) => [
    label(i, j),
    because(i, j, c[0]!, args),
  ]);
  const tell = cs
    .filter((c) => c.c.length)
    .map(({ i, j, c }) => `${label(i, j)}에는 $${c.join(", ")}$`)
    .join(", ");
  return {
    branch: `${NAMES[free.i]}와 ${NAMES[free.j]}`,
    slots: [n, p + q, p * q, m, u, v],
    answer: label(free.i, free.j),
    steps: [
      `$A=${roster(S[0]!)}$, $B=${roster(S[1]!)}$, $C=${roster(S[2]!)}$, $D=${roster(S[3]!)}$이다.`,
      `짝마다 두 집합에 모두 속하는 원소를 찾으면 ${tell}이 모두 속하고, ${label(free.i, free.j)}에 모두 속하는 원소는 없다.`,
      `따라서 서로소인 두 집합은 ${label(free.i, free.j)}이다.`,
    ],
    wrong,
  };
}
