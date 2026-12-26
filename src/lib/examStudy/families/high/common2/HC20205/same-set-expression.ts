/**
 * HC20205 B6 — 전체집합 U 의 두 부분집합 A(m 의 약수), B(U 의 소수 · 홀수)가 조건으로 주어질 때 Aᶜ∩B · Aᶜ∩Bᶜ ·
 * A∪Bᶜ 를 원소나열로 고른다(기본 객관식 · 묶음 E). 여집합을 먼저 U 를 기준으로 나열하고, 그다음 ∩ · ∪ 를 한다.
 * Aᶜ∩B 는 B−A 와 같은 집합이다(뜻 — B 의 원소 가운데 A 에 들지 않는 것).
 *
 * A∩Bᶜ 는 두지 않는다 — A 가 U 안의 약수라 U 의 범위 n 이 답에 닿지 않는다(쓰이지 않는 조건).
 * 같은 문항: 묻는 식 · B 의 조건 · n · m 이 같은 것.
 * 오답은 식의 한 자리를 바꾼 집합이다 — 정답과 같은 집합이 되는 것은 버린다.
 */
import { int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { DIVISORS } from "./pre";
import { cap, cup, divisors, isPrime, listMath, minus, parseRoster, rosterTex, sameSet, span } from "./sets";

/** [n, m, 꼴(묻는 식 3 × B 의 조건 2)] */
type A = [number, number, number];
const EXPR = ["A^{C}\\cap B", "A^{C}\\cap B^{C}", "A\\cup B^{C}"];
function parts(n: number, m: number, form: number) {
  const U = span(1, n);
  const a = divisors(m).filter((x) => x <= n);
  const b = U.filter((x) => (form % 2 ? x % 2 === 1 : isPrime(x)));
  const ac = minus(U, a);
  const bc = minus(U, b);
  const ask = Math.floor(form / 2);
  const right = [cap(ac, b), cap(ac, bc), cup(a, bc)][ask];
  return { U, a, b, ac, bc, ask, right };
}
function wrongB6(n: number, m: number, form: number): Wrong[] {
  const { a, b, ac, bc, ask, right } = parts(n, m, form);
  const slips: [number[], string][][] = [
    [
      [cap(a, bc), "$A$와 $B$를 바꾸어 $A\\cap B^{C}$를 구했다."],
      [cap(a, b), "$A^{C}$ 대신 $A$와의 교집합을 구했다."],
      [ac, "$B$와의 교집합을 구하지 않고 $A^{C}$만 썼다."],
      [cap(ac, bc), "$B$ 대신 $B^{C}$를 썼다."],
      [cup(ac, b), "교집합 대신 합집합을 구했다."],
    ],
    [
      [cap(ac, b), "$B^{C}$ 대신 $B$를 썼다."],
      [cap(a, bc), "$A^{C}$ 대신 $A$를 썼다."],
      [cup(ac, bc), "교집합 대신 합집합을 구했다."],
      [ac, "$B^{C}$와의 교집합을 구하지 않고 $A^{C}$만 썼다."],
      [cap(a, b), "여집합을 구하지 않고 $A\\cap B$를 구했다."],
    ],
    [
      [cap(a, bc), "합집합 대신 교집합을 구했다."],
      [cup(ac, b), "$A$와 $B$를 바꾸어 $A^{C}\\cup B$를 구했다."],
      [cup(a, b), "$B^{C}$ 대신 $B$를 썼다."],
      [bc, "$A$의 원소를 더하지 않고 $B^{C}$만 썼다."],
      [cup(ac, bc), "$A$ 대신 $A^{C}$를 썼다."],
    ],
  ];
  const out: Wrong[] = [];
  for (const [s, why] of slips[ask])
    if (s.length && !sameSet(s, right) && !out.some((o) => o[0] === `$${rosterTex(s)}$`)) out.push([`$${rosterTex(s)}$`, why]);
  return out.slice(0, 4);
}

export const sameSetExpression = spec<A>({
  key: "same-set-expression",
  format: "객관식",
  difficulty: "기본",
  title: "여집합을 써서 나타낸 집합",
  ability: "understanding",
  plan: "U 를 기준으로 Aᶜ · Bᶜ 를 먼저 나열하고, 그다음 교집합이나 합집합을 구한다.",
  why: "여집합은 전체집합에서 정해지고, 여집합과의 연산은 여집합을 나열한 뒤에 해야 한다.",
  concepts: [2, 4],
  pre: [DIVISORS],
  bundle: "E",
  prompt: [0, 1, 2, 3, 4, 5].map(
    (f) =>
      `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=\\{x\\mid x\\text{는 }@\\text{의 약수}\\}$, $B=\\{x\\mid x\\text{는 ${f % 2 ? "홀수" : "소수"}}\\}$에 대하여 집합 $${EXPR[Math.floor(f / 2)]}$의 원소를 모두 나열한 것은?`,
  ),
  args: [],
  more: {
    domain: "n 은 8 ~ 12, m 은 n 이하",
    when: "정답이 공집합 · U 가 아니고 원소가 둘 ~ 여섯, 오답 넷이 서로 다르다.",
    branch: "Aᶜ∩B / Aᶜ∩Bᶜ / A∪Bᶜ",
    load: "원소 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 8; n <= 12; n += 1) for (let m = 4; m <= n; m += 1) for (const f of [0, 1, 2, 3, 4, 5]) out.push([n, m, f]);
      return out;
    },
    test: (n, m, form) => {
      const p = parts(n, m, form);
      if (p.right.length < 2 || p.right.length > 7 || p.right.length === n) return "원소 수";
      if (divisors(m).length < 3) return "A 가 작음";
      if (wrongB6(n, m, form).length < 4) return "오답이 모자람";
      if ([parts(n + 1, m, form).right, parts(n, m + 1, form).right].some((r) => sameSet(r, p.right))) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, m, form) => `${n}:${m}:${form}`,
    same: (n, m, form) => [`E:expr:${n}:${m}:${form}`],
    // 묶음 E 의 바탕(같은 집합을 찾는다)만 — 여집합을 U 가 아니라 A ∪ B 를 기준으로 구한 풀이의 답
    drop: (n, m, form) => {
      const { a, b, ask } = parts(n, m, form);
      const W = cup(a, b);
      const [ac, bc] = [minus(W, a), minus(W, b)];
      return rosterTex([cap(ac, b), cap(ac, bc), cup(a, bc)][ask]);
    },
    audit: (n, m, form) => wrongB6(n, m, form).some(([w]) => sameSet(parseRoster(String(w))!, parts(n, m, form).right)) && "오답이 정답과 같다",
  },
  make(n, m, form) {
    const { U, a, b, ac, bc, ask, right } = parts(n, m, form);
    const last = [
      `$A^{C}\\cap B$의 원소는 $A^{C}$와 $B$에 모두 속하는 것이므로 $A^{C}\\cap B=${rosterTex(right)}$이다. 이것은 $B-A$와 같다.`,
      `$A^{C}\\cap B^{C}$의 원소는 $A^{C}$와 $B^{C}$에 모두 속하는 것이므로 $A^{C}\\cap B^{C}=${rosterTex(right)}$이다.`,
      `$A\\cup B^{C}$의 원소는 $A$ 또는 $B^{C}$에 속하는 것이므로 $A\\cup B^{C}=${rosterTex(right)}$이다.`,
    ][ask];
    return {
      branch: ["Aᶜ∩B", "Aᶜ∩Bᶜ", "A∪Bᶜ"][ask],
      form,
      slots: [n, m],
      answer: `$${rosterTex(right)}$`,
      wrong: wrongB6(n, m, form),
      steps: [
        `$U=${rosterTex(U)}$이고, $${m}$의 약수는 ${listMath(a)}이므로 $A=${rosterTex(a)}$, $U$의 원소 가운데 ${form % 2 ? "홀수" : "소수"}는 ${listMath(b)}이므로 $B=${rosterTex(b)}$이다.`,
        `$A^{C}=${rosterTex(ac)}$, $B^{C}=${rosterTex(bc)}$이다.`,
        last,
      ],
    };
  },
  check(slots, form, choices) {
    const [n, m] = slots.map(int);
    need(n >= 2 && m >= 1);
    // U 의 원소마다 A · B 에 드는지를 보고 식의 참 · 거짓을 계산한다
    const ask = Math.floor(form / 2);
    const want: number[] = [];
    for (let x = 1; x <= n; x += 1) {
      const inA = m % x === 0;
      const prime = x > 1 && [...Array(x - 2)].every((_, i) => x % (i + 2) !== 0);
      const inB = form % 2 ? x % 2 === 1 : prime;
      const v = ask === 0 ? !inA && inB : ask === 1 ? !inA && !inB : inA || !inB;
      if (v) want.push(x);
    }
    const ok = choices.filter((c) => parseRoster(c)?.join() === want.join());
    need(ok.length === 1);
    return res(ok[0]);
  },
});
