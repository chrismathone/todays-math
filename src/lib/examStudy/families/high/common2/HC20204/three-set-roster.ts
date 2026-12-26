/**
 * HC20204 H3 — 조건으로 주어진 세 집합으로 (A∪B)∩C 또는 A∩(B∪C) 를 원소나열법으로 고른다(심화하 객관식).
 *
 * A 는 n 의 양의 약수, B 는 m 보다 작은 소수(m 은 소수). C 는 꼴 0 에서 L 보다 작은 홀수인 자연수(L 은 홀수), 꼴 1 에서
 * L 보다 작은 d 의 양의 배수(L 은 d 의 배수)다. (꼴 0 의 C 를 배수로 두면 B∩C 가 d 하나뿐이라 d 가 A 에 없을 때만
 * B 가 답에 닿는데, 그러면 A∩C 가 비어 A 가 답에 닿지 않는다 — 세 집합이 모두 답에 닿도록 홀수로 둔다.)
 * 판단 둘: ① 세 집합을 조건대로 나열한다(«보다 작은»은 끝 수를 넣지 않는다). ② 괄호 안을 먼저 모으고 바깥의 연산을
 * 한다 — 괄호의 자리를 바꾸면 답이 달라진다.
 *
 * 오답은 실제 잘못의 집합만: 괄호를 다른 자리에 묶음 · 세 집합의 교집합으로 봄 · 괄호 안의 집합 하나를 빠뜨림 ·
 * 1 을 소수로 봄 · n 자신을 약수에서 빠뜨림 · «보다 작은»을 «이하»로 읽음. 오답마다 그 잘못대로 원소를 하나씩 따져
 * 다시 만든 집합이 보기와 같은지 `audit`이 본다.
 */
import { int, need, res } from "../../check";
import { spec, type HighCase, type Wrong } from "../../spec";
import { spread } from "../../common1/grid";
import { divisors, inter, loose, roster, sameSet, span, union } from "./sets";

const KEY = "three-set-roster";
/** [꼴, n, m, d, L] — 꼴 0 은 (A∪B)∩C(C 는 홀수 · d 는 쓰지 않아 2), 꼴 1 은 A∩(B∪C)(C 는 d 의 배수) */
type Args = [form: number, n: number, m: number, d: number, L: number];
const isPrime = (x: number) => x > 1 && span(2, x - 1).every((y) => x % y);
const XS = span(1, 60);
/** C 의 조건 — 꼴 0 은 홀수, 꼴 1 은 d 의 배수. `upTo` 면 «L 이하»로 읽은 잘못 */
const inCOf =
  (form: number, d: number, L: number, upTo = false) =>
  (x: number) =>
    (form === 0 ? x % 2 === 1 : x % d === 0) && (upTo ? x <= L : x < L);
type Sets = { A: number[]; B: number[]; C: number[] };
const setsOf = (
  form: number,
  n: number,
  m: number,
  d: number,
  L: number,
): Sets => ({
  A: divisors(n),
  B: span(2, m - 1).filter(isPrime),
  C: XS.filter(inCOf(form, d, L)),
});
const opOf = (form: number, S: Sets) =>
  form === 0 ? inter(union(S.A, S.B), S.C) : inter(S.A, union(S.B, S.C));
const st = (xs: readonly number[]) => `$${roster(xs)}$`;

/** 오답마다 [집합, 까닭, 원소마다 따져 다시 만든 집합] */
function slips(form: number, n: number, m: number, d: number, L: number) {
  const S = setsOf(form, n, m, d, L);
  const inA = (x: number) => n % x === 0;
  const inB = (x: number) => isPrime(x) && x < m;
  const inC = inCOf(form, d, L);
  const out: { v: number[]; why: string; again: number[] }[] = [];
  if (form === 0) {
    out.push({
      v: union(S.A, inter(S.B, S.C)),
      why: "괄호를 다른 자리에 묶어 $A\\cup(B\\cap C)$를 구했다.",
      again: XS.filter((x) => inA(x) || (inB(x) && inC(x))),
    });
    out.push({
      v: inter(inter(S.A, S.B), S.C),
      why: "$A\\cup B$를 $A\\cap B$로 읽어 세 집합에 모두 속하는 원소만 골랐다.",
      again: XS.filter((x) => inA(x) && inB(x) && inC(x)),
    });
    out.push({
      v: inter(S.A, S.C),
      why: "괄호 안의 $B$를 빠뜨리고 $A\\cap C$만 구했다.",
      again: XS.filter((x) => inA(x) && inC(x)),
    });
    out.push({
      v: inter(union(S.A, S.B), XS.filter(inCOf(form, d, L, true))),
      why: `$C$를 $${L}$ 이하인 홀수로 읽어 $${L}$을 넣었다.`,
      again: XS.filter((x) => (inA(x) || inB(x)) && x % 2 === 1 && x <= L),
    });
    out.push({
      v: inter(
        union(
          S.A.filter((x) => x !== n),
          S.B,
        ),
        S.C,
      ),
      why: `$${n}$ 자신을 $${n}$의 양의 약수에서 빠뜨렸다.`,
      again: XS.filter((x) => ((inA(x) && x !== n) || inB(x)) && inC(x)),
    });
  } else {
    out.push({
      v: union(inter(S.A, S.B), S.C),
      why: "괄호를 다른 자리에 묶어 $(A\\cap B)\\cup C$를 구했다.",
      again: XS.filter((x) => (inA(x) && inB(x)) || inC(x)),
    });
    out.push({
      v: inter(inter(S.A, S.B), S.C),
      why: "$B\\cup C$를 $B\\cap C$로 읽어 세 집합에 모두 속하는 원소만 골랐다.",
      again: XS.filter((x) => inA(x) && inB(x) && inC(x)),
    });
    out.push({
      v: inter(S.A, S.B),
      why: "괄호 안의 $C$를 빠뜨리고 $A\\cap B$만 구했다.",
      again: XS.filter((x) => inA(x) && inB(x)),
    });
    out.push({
      v: inter(
        S.A.filter((x) => x !== n),
        union(S.B, S.C),
      ),
      why: `$${n}$ 자신을 $${n}$의 양의 약수에서 빠뜨렸다.`,
      again: XS.filter((x) => inA(x) && x !== n && (inB(x) || inC(x))),
    });
    out.push({
      v: inter(S.A, union([1, ...S.B], S.C)),
      why: "$1$을 소수로 보아 $B$에 넣었다.",
      again: XS.filter((x) => inA(x) && (inB(x) || x === 1 || inC(x))),
    });
  }
  return out;
}
const distinct = (...a: Args) => {
  const right = opOf(a[0], setsOf(...a));
  const seen = [right];
  return slips(...a).filter((s) => {
    if (seen.some((x) => sameSet(x, s.v))) return false;
    seen.push(s.v);
    return true;
  });
};

function check(slots: readonly string[], form: number) {
  const v = slots.map(int);
  const [n, m, L] = [v[0]!, v[1]!, v[2]!];
  const d = form === 0 ? 2 : v[3]!;
  need(n > 1 && m > 2 && d > 1 && L > d);
  // 다른 길: 1 ~ 60 의 정수마다 세 조건을 따져 원소를 고른다.
  const prime = (x: number) =>
    x > 1 && Array.from({ length: x - 2 }, (_, i) => i + 2).every((y) => x % y);
  const xs = Array.from({ length: 60 }, (_, i) => i + 1);
  const inA = (x: number) => n % x === 0;
  const inB = (x: number) => prime(x) && x < m;
  const inC = (x: number) => (form === 0 ? x % 2 === 1 : x % d === 0) && x < L;
  const out = xs.filter((x) =>
    form === 0 ? (inA(x) || inB(x)) && inC(x) : inA(x) && (inB(x) || inC(x)),
  );
  need(out.length > 0);
  return res(st(out), [
    ...xs.filter(inA),
    ...xs.filter(inB),
    ...xs.filter(inC),
  ]);
}

export const threeSetRoster = spec<Args>({
  key: KEY,
  format: "객관식",
  difficulty: "응용",
  title: "세 집합의 합집합과 교집합을 원소나열법으로",
  ability: "calculation",
  plan: "세 집합을 조건대로 나열하고, 괄호 안의 연산을 먼저 한 뒤 바깥의 연산을 한다.",
  why: "세 조건을 각각 읽어 집합을 나열하고, 괄호의 자리대로 연산의 차례를 지켜야 한다.",
  concepts: [5],
  pre: [],
  prompt: [
    "세 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{보다 작은 소수}\\}$, $C=\\{x\\mid x\\text{는 }@\\text{보다 작은 홀수인 자연수}\\}$에 대하여 집합 $(A\\cup B)\\cap C$는?",
    "세 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{보다 작은 소수}\\}$, $C=\\{x\\mid x\\text{는 }@\\text{보다 작은 }@\\text{의 양의 배수}\\}$에 대하여 집합 $A\\cap(B\\cup C)$는?",
  ],
  args: [],
  more: {
    domain:
      "n 은 12 ~ 40 의 양의 약수가 다섯 이상인 수, m 은 7 ~ 19 의 소수, 꼴 0 의 L 은 9 ~ 25 의 홀수, 꼴 1 의 d 는 2 ~ 5 · L 은 d 의 배수로 10 ~ 30",
    when: "답의 원소가 둘 이상이다. 세 집합 가운데 어느 것을 지워도 답이 바뀐다(세 집합이 모두 답에 닿는다). 서로 다른 오답 넷이 있다.",
    branch: "(A∪B)∩C / A∩(B∪C)",
    load: "세 집합의 원소 모두 스물 개 이하",
    each: () => {
      const out: Args[] = [];
      for (const n of span(12, 40).filter((x) => divisors(x).length >= 5))
        for (const m of span(7, 19).filter(isPrime)) {
          for (const L of span(9, 25).filter((x) => x % 2 === 1))
            out.push([0, n, m, 2, L]);
          for (const d of [2, 3, 4, 5])
            for (const L of span(10, 30).filter((x) => x % d === 0))
              out.push([1, n, m, d, L]);
        }
      return spread(out, KEY);
    },
    test: (...a) => {
      const [form] = a;
      const S = setsOf(...a);
      if (S.A.length + S.B.length + S.C.length > 20) return "원소가 많다";
      const right = opOf(form, S);
      if (right.length < 2) return "답의 원소가 둘보다 적다";
      // 세 집합이 모두 답에 닿는다 — 한 집합을 지워도 답이 같으면 쓰이지 않는 조건이다.
      const without = (k: keyof Sets) => opOf(form, { ...S, [k]: [] });
      if ((["A", "B", "C"] as const).some((k) => sameSet(without(k), right)))
        return "답에 닿지 않는 집합이 있다";
      if (distinct(...a).length < 4) return "서로 다른 오답이 넷이 안 된다";
      return loose(build(...a), (s, f) => check(s, f));
    },
    count: 10,
    twin: (...a) => a.join("|"),
    same: (...a) => {
      const S = setsOf(...a);
      return [
        `three:${a[0]}|${S.A.join(",")}|${S.B.join(",")}|${S.C.join(",")}`,
      ];
    },
    audit: (...a) => {
      for (const s of slips(...a))
        if (!sameSet(s.v, s.again))
          return `오답 설명대로 다시 만든 집합이 보기와 다르다: ${s.why}`;
      return false;
    },
  },
  make: build,
  check: (slots, form) => check(slots, form),
});

function build(...a: Args): HighCase {
  const [form, n, m, d, L] = a;
  const S = setsOf(...a);
  const right = opOf(form, S);
  const wrong: Wrong[] = distinct(...a).map((s) => [st(s.v), s.why]);
  const list = (xs: readonly number[]) => `$${xs.join(", ")}$`;
  const inner = form === 0 ? union(S.A, S.B) : union(S.B, S.C);
  return {
    branch: form === 0 ? "(A∪B)∩C" : "A∩(B∪C)",
    form,
    slots: form === 0 ? [n, m, L] : [n, m, L, d],
    answer: st(right),
    steps: [
      `$A$의 원소는 ${list(S.A)}, $B$의 원소는 ${list(S.B)}, $C$의 원소는 ${list(S.C)}이다.`,
      form === 0
        ? `괄호 안을 먼저 모으면 $A\\cup B=${roster(inner)}$이다.`
        : `괄호 안을 먼저 모으면 $B\\cup C=${roster(inner)}$이다.`,
      form === 0
        ? `이 가운데 $C$에도 속하는 원소를 고르면 $(A\\cup B)\\cap C=${roster(right)}$이다.`
        : `$A$의 원소 가운데 이 집합에도 속하는 것을 고르면 $A\\cap(B\\cup C)=${roster(right)}$이다.`,
    ],
    wrong,
  };
}
