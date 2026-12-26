/**
 * HC20204 B5 — 두 집합의 교집합과 합집합을 구해 각각의 원소의 합을 서술한다(기본 서술형).
 *
 * 채점 줄 넷: 두 집합의 나열 → 교집합과 그 합 → 합집합(겹친 원소는 한 번) → 합집합의 원소의 합. 줄마다 흔한
 * 오류 하나를 적고, 그 오류대로 끝까지 풀면 나오는 두 합을 함께 적는다 — 둘 가운데 하나는 정답과 다르다(`audit`).
 * «교집합의 합 + 합집합의 합»은 두 집합의 합의 합과 늘 같아 겹친 원소를 두 번 센 오류를 못 가르므로 묻지 않는다.
 *
 * 재검토 HC20204a(결정 6 · 붙임 1 의 13 · 14): «1 을 홀수로 보지 않음 · 1 을 소수로 봄»은 원소를 늘어놓는 기준 1 의 실수라
 * 기준 1 로 옮기고, 기준 2 에는 «교집합 대신 합집합의 원소를 더함»을 둔다. 두 집합의 합을 더하고 교집합의 합을 한 번 빼는
 * 풀이는 기준 3 · 4 에서 모두 점수를 받는다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase } from "../../spec";
import { spread } from "../../common1/grid";
import {
  divisors,
  inter,
  loose,
  pairKey,
  span,
  sum,
  sumTex,
  union,
} from "./sets";

const KEY = "union-intersection-explain";
/** [틀, n, m] — A 는 n 의 양의 약수. 틀 0 은 B 가 m 이하의 홀수인 자연수, 틀 1 은 B 가 m 보다 작은 소수 */
type Args = [form: number, n: number, m: number];
const isPrime = (x: number) => x > 1 && span(2, x - 1).every((d) => x % d);
const setsOf = (form: number, n: number, m: number) => ({
  A: divisors(n),
  B:
    form === 0
      ? span(1, m).filter((x) => x % 2 === 1)
      : span(2, m - 1).filter(isPrime),
});
const pair = (A: readonly number[], B: readonly number[]) =>
  [sum(inter(A, B)), sum(union(A, B))] as const;
/** 줄마다의 흔한 오류를 끝까지 이어 간 [교집합의 합, 합집합의 합] */
export function errorsB5(form: number, n: number, m: number) {
  const { A, B } = setsOf(form, n, m);
  return {
    // 기준 1: n 자신을 약수에서 빠뜨림
    list: pair(
      A.filter((x) => x !== n),
      B,
    ),
    // 기준 1: 틀 0 은 1 을 홀수로 보지 않음(B 에서 1 을 뺌), 틀 1 은 1 을 소수로 봄(B 에 1 을 넣음)
    one:
      form === 0
        ? pair(
            A,
            B.filter((x) => x !== 1),
          )
        : pair(A, [1, ...B]),
    // 기준 2: 교집합 대신 합집합의 원소를 더함
    cap: [sum(union(A, B)), sum(union(A, B))] as const,
    // 기준 3: 겹친 원소를 두 번 셈
    cup: [sum(inter(A, B)), sum(A) + sum(B)] as const,
    // 기준 4: 합집합의 원소를 더할 때 1 을 빠뜨림(1 은 늘 A 의 원소 — 기준 1 의 «n 을 빠뜨림»과 다른 값)
    add: [sum(inter(A, B)), sum(union(A, B)) - 1] as const,
  };
}
const said = (v: readonly [number, number]) =>
  `교집합의 합 $${v[0]}$, 합집합의 합 $${v[1]}$`;
const answerOf = (p: number, q: number) =>
  `$A\\cap B$의 모든 원소의 합 $${p}$, $A\\cup B$의 모든 원소의 합 $${q}$`;

function check(slots: readonly string[], form: number) {
  const [n, m] = slots.map(int);
  need(n! > 1 && m! > 2);
  const A = Array.from({ length: n! }, (_, i) => i + 1).filter(
    (d) => n! % d === 0,
  );
  const B =
    form === 0
      ? Array.from({ length: m! }, (_, i) => i + 1).filter((d) => d % 2 === 1)
      : Array.from({ length: m! - 2 }, (_, i) => i + 2).filter((d) =>
          Array.from({ length: d - 2 }, (_, j) => j + 2).every((k) => d % k),
        );
  const I = A.filter((x) => B.includes(x));
  const U = [...new Set([...A, ...B])].sort((s, t) => s - t);
  need(I.length >= 2);
  const [p, q] = [I.reduce((s, v) => s + v, 0), U.reduce((s, v) => s + v, 0)];
  return res(answerOf(p, q), [...A, ...B], [...I, p], U, [q]);
}

export const unionIntersectionExplain = spec<Args>({
  key: KEY,
  format: "서술형",
  difficulty: "기본",
  title: "두 집합의 교집합과 합집합의 원소의 합 서술하기",
  ability: "reasoning",
  plan: "두 집합을 나열하고, 두 집합에 모두 속하는 원소로 교집합을, 적어도 한 집합에 속하는 원소로 합집합을 만들어 각각 더한다.",
  why: "두 집합을 나열한 뒤 교집합과 합집합을 뜻대로 만들고, 합집합에서 겹친 원소를 한 번만 세어야 한다.",
  concepts: [1, 2],
  pre: [],
  prompt: [
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{ 이하의 홀수인 자연수}\\}$에 대하여 집합 $A\\cap B$의 모든 원소의 합과 집합 $A\\cup B$의 모든 원소의 합을 각각 구하는 과정을 서술하시오.",
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{보다 작은 소수}\\}$에 대하여 집합 $A\\cap B$의 모든 원소의 합과 집합 $A\\cup B$의 모든 원소의 합을 각각 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain: "n 은 약수가 다섯 개 이상인 12 ~ 45 의 수, m 은 5 ~ 16",
    when: "교집합의 원소가 둘 이상이고 합집합의 원소는 열하나 이하이다. n 은 B 에 들지 않는다. 줄마다의 흔한 오류를 끝까지 이어 간 두 합 가운데 하나가 정답과 다르다. 소수의 틀은 m 이 소수이다(m 을 1 키우면 B 가 바뀐다).",
    branch: "B 가 홀수의 집합 / 소수의 집합",
    load: "합집합의 원소 열하나 이하",
    each: () => {
      const out: Args[] = [];
      for (const n of span(12, 45).filter((x) => divisors(x).length >= 5))
        for (const m of span(5, 16)) {
          out.push([0, n, m]);
          if (isPrime(m)) out.push([1, n, m]);
        }
      return spread(out, KEY);
    },
    test: (form, n, m) => {
      const { A, B } = setsOf(form, n, m);
      const I = inter(A, B);
      const U = union(A, B);
      if (I.length < 2) return "교집합의 원소가 둘보다 적다";
      if (U.length > 11) return "합집합이 크다";
      if (B.includes(n)) return "n 이 B 에 든다";
      if (!B.some((x) => !A.includes(x))) return "B 가 A 에 들어 있다";
      return loose(build(form, n, m), (s, f) => check(s, f));
    },
    count: 10,
    same: (form, n, m) => {
      const { A, B } = setsOf(form, n, m);
      return [pairKey("both", A, B)];
    },
    audit: (form, n, m) => {
      const { A, B } = setsOf(form, n, m);
      const right = pair(A, B);
      for (const [name, v] of Object.entries(errorsB5(form, n, m)))
        if (v[0] === right[0] && v[1] === right[1])
          return `오류 «${name}»의 답이 정답과 같다`;
      // 대안(기준 2): A 의 원소 가운데 B 의 조건을 만족시키는 것을 골라도 교집합이 같다.
      const alt = A.filter((x) =>
        form === 0 ? x % 2 === 1 && x <= m : isPrime(x) && x < m,
      );
      if (sum(alt) !== right[0]) return "대안의 교집합이 다르다";
      // 대안(기준 3): A 에 B 의 원소 가운데 A 에 없는 것을 더해도 합집합이 같다.
      if (sum([...A, ...B.filter((x) => !A.includes(x))]) !== right[1])
        return "대안의 합집합이 다르다";
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function build(form: number, n: number, m: number): HighCase {
  const { A, B } = setsOf(form, n, m);
  const I = inter(A, B);
  const U = union(A, B);
  const [p, q] = pair(A, B);
  const e = errorsB5(form, n, m);
  return {
    branch: form === 0 ? "B 가 홀수의 집합" : "B 가 소수의 집합",
    form,
    slots: [n, m],
    answer: answerOf(p, q),
    steps: [
      [
        `$A$의 원소는 $${A.join(", ")}$이고, $B$의 원소는 $${B.join(", ")}$이다.`,
        "두 집합 가운데 한 집합의 원소만 바르게 나열했다.",
        "원소나열법 대신 수직선 위에 두 집합의 원소를 표시해 나타내어도 이 기준의 점수를 준다.",
        `$${n}$ 자신을 양의 약수에서 빠뜨렸거나(이어 풀면 ${said(e.list)}), ${
          form === 0
            ? `$1$을 홀수로 보지 않아 $B$에서 $1$을 뺐다(이어 풀면 ${said(e.one)})`
            : `$1$을 소수로 보아 $B$에 $1$을 넣었다(이어 풀면 ${said(e.one)})`
        }.`,
        undefined,
        {
          evidence: `$A$의 원소 $${A.join(", ")}$와 $B$의 원소 $${B.join(", ")}$를 빠짐없이 나열한 문장`,
        },
      ],
      [
        `두 집합에 모두 속하는 원소는 $${I.join(", ")}$이므로 $A\\cap B$의 모든 원소의 합은 $${sumTex(I)}=${p}$이다.`,
        "두 집합에 모두 속하는 원소를 찾았으나 하나를 빠뜨렸다.",
        form === 0
          ? `$A$의 원소 가운데 $${m}$ 이하의 홀수를 골라 교집합을 구해도 된다.`
          : `$A$의 원소 가운데 $${m}$보다 작은 소수를 골라 교집합을 구해도 된다.`,
        `교집합 대신 합집합의 원소를 더했다(이어 풀면 ${said(e.cap)}).`,
        undefined,
        { evidence: `교집합의 원소 $${I.join(", ")}$와 그 합 $${p}$` },
      ],
      [
        `적어도 한 집합에 속하는 원소를 모으면 $${U.join(", ")}$이고, 두 집합에 모두 속하는 원소는 한 번씩만 쓴다.`,
        "합집합의 원소를 모았으나 하나를 빠뜨렸다.",
        `$A$의 원소에 $B$의 원소 가운데 $A$에 없는 것을 더해 모아도 된다. 합집합의 원소를 늘어놓지 않고 두 집합의 원소의 합을 더한 뒤 겹친 원소의 합을 한 번 빼고, 그 까닭을 쓰면 이 기준과 다음 기준의 점수를 준다.`,
        `두 집합에 모두 속하는 원소를 두 번 셌다(이어 풀면 ${said(e.cup)}).`,
        undefined,
        { evidence: `합집합의 원소 $${U.join(", ")}$를 겹치지 않게 모은 것` },
      ],
      [
        `$A\\cup B$의 모든 원소의 합은 $${sumTex(U)}=${q}$이다.`,
        "합집합의 원소를 모두 더하는 식을 세웠으나 계산이 틀렸다.",
        `더하는 차례를 바꾸어 더하거나, $${sum(A)}+${sum(B)}-${p}=${q}$처럼 두 집합의 원소의 합에서 겹친 원소의 합을 한 번 빼어 구해도 된다.`,
        `합집합의 원소를 더할 때 $1$을 빠뜨렸다(이어 풀면 ${said(e.add)}).`,
        undefined,
        { points: 1, evidence: `합집합의 원소를 모두 더한 식과 그 값 $${q}$` },
      ],
      `따라서 $A\\cap B$의 모든 원소의 합은 $${p}$, $A\\cup B$의 모든 원소의 합은 $${q}$이다.`,
    ],
    answerError: "두 합 가운데 하나만 쓰거나 두 합을 바꾸어 썼다.",
  };
}
