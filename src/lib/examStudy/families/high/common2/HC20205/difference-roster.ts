/**
 * HC20205 B2 — 두 집합이 조건으로 주어질 때 A−B 또는 B−A 를 원소나열로 고른다(기본 객관식).
 * A−B 는 A 의 원소 가운데 B 에 들지 않는 것 — 묻는 쪽을 바꾼 것 · 교집합 · 합집합 · A 그대로가 오답이다.
 *
 * 같은 문항: 꼴 · m · n 이 같은 것.
 */
import { int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { DIVISORS } from "./pre";
import {
  cap,
  cup,
  divisors,
  isPrime,
  listMath,
  minus,
  parseRoster,
  rosterTex,
  sameSet,
  span,
} from "./sets";

/** [m, n, 꼴(0 · 1 은 소수와 A−B · B−A, 2 · 3 은 홀수와 A−B · B−A)] */
type A = [number, number, number];
const setB = (n: number, form: number) =>
  span(1, n).filter((x) => (form < 2 ? isPrime(x) : x % 2 === 1));
function parts(m: number, n: number, form: number) {
  const a = divisors(m);
  const b = setB(n, form);
  const ask = form % 2;
  const right = ask ? minus(b, a) : minus(a, b);
  return { a, b, ask, right };
}
function wrongB2(m: number, n: number, form: number): Wrong[] {
  const { a, b, ask, right } = parts(m, n, form);
  const [X, Y] = ask ? ["B", "A"] : ["A", "B"];
  const slips: [number[], string][] = [
    [ask ? minus(a, b) : minus(b, a), `$${X}-${Y}$ 대신 $${Y}-${X}$를 구했다.`],
    [cap(a, b), `두 집합에 모두 속하는 원소를 모았다.`],
    [cup(a, b), `두 집합의 원소를 모두 모았다.`],
    [ask ? b : a, `$${X}$의 원소에서 $${Y}$의 원소를 빼지 않았다.`],
  ];
  const out: Wrong[] = [];
  for (const [s, why] of slips)
    if (
      s.length &&
      !sameSet(s, right) &&
      !out.some((o) => o[0] === `$${rosterTex(s)}$`)
    )
      out.push([`$${rosterTex(s)}$`, why]);
  return out;
}
const COND_B = [
  "x\\text{는 }@\\text{ 이하의 소수}",
  "x\\text{는 }@\\text{ 이하의 홀수}",
];

export const differenceRoster = spec<A>({
  key: "difference-roster",
  format: "객관식",
  difficulty: "기본",
  title: "조건으로 주어진 두 집합의 차집합",
  ability: "understanding",
  plan: "두 집합을 원소나열법으로 나타낸 뒤, 앞의 집합의 원소 가운데 뒤의 집합에 들지 않는 것을 모은다.",
  why: "차집합은 앞의 집합에서 뒤의 집합의 원소를 뺀 것이라 순서가 바뀌면 다른 집합이 된다.",
  concepts: [3],
  pre: [DIVISORS],
  prompt: [0, 1, 2, 3].map(
    (f) =>
      `두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid ${COND_B[f < 2 ? 0 : 1]}\\}$에 대하여 집합 $${f % 2 ? "B-A" : "A-B"}$는?`,
  ),
  args: [],
  more: {
    domain: "m 은 6 ~ 30, n 은 5 ~ 12",
    when: "묻는 차집합 · 다른 쪽 차집합 · 교집합이 모두 공집합이 아니고, 오답 넷이 서로 다르다.",
    branch: "소수와 A−B / 소수와 B−A / 홀수와 A−B / 홀수와 B−A",
    load: "원소 열둘 이하",
    // 재검토(HC20205b) 6: 12(m 6 · 8 이하의 홀수 · B−A={5, 7})는 25(같은 두 집합의 Aᶜ∩B)와 답이 같다 — 끝수를 12 로
    // (10 이면 16 과 같은 {5, 7, 9}). 검토를 지난 아홉은 그대로 둔다.
    // 옛 차례(고르는 차례가 정답 번호를 정한다)를 그대로 두고 [6, 8, 3] 자리에 [6, 12, 3] 을 넣는다.
    each: () => {
      const out: A[] = [];
      for (const m of [6, 8, 10, 12, 14, 15, 18, 20, 21, 24, 28, 30])
        for (let n = 5; n <= 12; n += 1)
          for (const f of [0, 1, 2, 3]) {
            if (m === 6 && n === 12 && f === 3) continue;
            out.push(m === 6 && n === 8 && f === 3 ? [6, 12, 3] : [m, n, f]);
          }
      return out;
    },
    test: (m, n, form) => {
      const p = parts(m, n, form);
      if (
        !p.right.length ||
        !minus(p.b, p.a).length ||
        !minus(p.a, p.b).length ||
        !cap(p.a, p.b).length
      )
        return "빈 칸";
      if (p.right.length > 6) return "원소가 많음";
      if (wrongB2(m, n, form).length < 4) return "오답이 모자람";
      if (
        [parts(m + 1, n, form).right, parts(m, n + 1, form).right].some((r) =>
          sameSet(r, p.right),
        )
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (m, n, form) => `${m}:${n}:${form}`,
    same: (m, n, form) => [`B2:${m}:${n}:${form}`],
    audit: (m, n, form) =>
      wrongB2(m, n, form).some(([w]) =>
        sameSet(parseRoster(String(w))!, parts(m, n, form).right),
      ) && "오답이 정답과 같다",
  },
  make(m, n, form) {
    const { a, b, ask, right } = parts(m, n, form);
    const [X, Y] = ask ? ["B", "A"] : ["A", "B"];
    return {
      branch: ["소수와 A−B", "소수와 B−A", "홀수와 A−B", "홀수와 B−A"][form],
      form,
      slots: [m, n],
      answer: `$${rosterTex(right)}$`,
      wrong: wrongB2(m, n, form),
      steps: [
        `$${m}$의 양의 약수는 ${listMath(a)}이므로 $A=${rosterTex(a)}$이다.`,
        `$${n}$ 이하의 ${form < 2 ? "소수" : "홀수"}는 ${listMath(b)}이므로 $B=${rosterTex(b)}$이다.`,
        `$${X}-${Y}$는 $${X}$의 원소 가운데 $${Y}$에 속하지 않는 것의 집합이므로 $${X}-${Y}=${rosterTex(right)}$이다.`,
      ],
    };
  },
  check(slots, form, choices) {
    const [m, n] = slots.map(int);
    need(m >= 2 && n >= 2);
    // 두 집합을 조건으로 다시 만들고 원소를 하나씩 견준다
    const a: number[] = [];
    for (let x = 1; x <= m; x += 1) if (m % x === 0) a.push(x);
    const b: number[] = [];
    for (let x = 1; x <= n; x += 1) {
      const prime =
        x > 1 && [...Array(x - 2)].every((_, i) => x % (i + 2) !== 0);
      if (form < 2 ? prime : x % 2 === 1) b.push(x);
    }
    const [p, q] = form % 2 ? [b, a] : [a, b];
    const want = p.filter((x) => !q.includes(x)).join();
    const ok = choices.filter((c) => parseRoster(c)?.join() === want);
    need(ok.length === 1);
    return res(ok[0]);
  },
});
