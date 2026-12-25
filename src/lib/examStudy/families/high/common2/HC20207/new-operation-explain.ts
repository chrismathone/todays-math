/**
 * HC20207 A7 — 새로 정의한 연산 X⊙Y 를 뜻대로 두 번 써서 집합 (A⊙B)⊙B 의 원소의 합을 구하는 과정(응용 서술형 · 묶음 N).
 * U={1, …, n}, A 는 a 의 배수, B 는 b 의 약수의 집합(U 안). 연산은 X⊙Y=Xᶜ∪(X∩Y) 하나다.
 *
 * 연산과 묻는 꼴은 벤다이어그램 네 칸으로 모두 견주어 골랐다 — 흔한 오류(여집합을 빠뜨림 · 정의의 X, Y 를 바꿔 읽음 ·
 * 둘째 연산의 순서를 바꿈)가 모두 다른 집합이 되는 것은 Xᶜ∩(X∪Y) · Xᶜ∪(X∩Y) 와 (A⊙B)⊙B(같은 결과의 (B⊙A)⊙A)뿐이었다.
 * Xᶜ∩Y · Xᶜ∪Y 는 여집합을 빠뜨려도, (A⊙B)⊙(B⊙A) 는 B⊙A 하나만 구해도 정답이 된다. Xᶜ∩(X∪Y) 의 답 A∩B 는 n 과
 * 상관이 없어 U 의 조건이 쓸모없으므로 두지 않는다.
 * 기준마다의 흔한 오류: 기준 1 여집합을 빠뜨림 · 기준 2 순서를 바꿈 · 기준 3 합 대신 개수 — 끝까지 이어 정답과 다른 수다
 * (`test` 는 정의를 바꿔 읽은 값 · 첫 연산만 한 값도 거른다). 같은 문항: 연산 · a · b 가 같은 것(n 만 다른 것).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { SUBSET } from "./pre";
import {
  cap,
  cup,
  divisors,
  minus,
  multiplesUpTo,
  rosterTex,
  span,
  sum,
  sumTex,
} from "./sets";

/** [n, a, b, 연산(늘 1 — 0 은 위의 까닭으로 두지 않는다)] */
type A = [number, number, number, number];
type Op = (x: readonly number[], y: readonly number[]) => number[];
/** 연산 0 Xᶜ∩(X∪Y) · 1 Xᶜ∪(X∩Y). 여집합을 빠뜨리면 X∩(X∪Y) · X∪(X∩Y) */
const opOf = (U: readonly number[], op: number, noComp = false): Op => {
  const left = (x: readonly number[]) => (noComp ? [...x] : minus(U, x));
  return (x, y) => (op ? cup(left(x), cap(x, y)) : cap(left(x), cup(x, y)));
};
const DEF = ["X^{C}\\cap(X\\cup Y)", "X^{C}\\cup(X\\cap Y)"];
const DEF_NO = ["X\\cap(X\\cup Y)", "X\\cup(X\\cap Y)"];
export function partsA7(n: number, a: number, b: number, op: number) {
  const U = span(1, n);
  const A = multiplesUpTo(a, n);
  const B = divisors(b).filter((x) => x <= n);
  const run = (f: Op) => {
    const first = f(A, B);
    return { first, out: f(first, B) };
  };
  const f = opOf(U, op);
  const t = run(f);
  const flip: Op = (x, y) => f(y, x);
  return {
    U,
    A,
    B,
    ...t,
    value: sum(t.out),
    errors: {
      // 기준 1: 정의의 여집합을 빠뜨림
      noComp: sum(run(opOf(U, op, true)).out),
      // 기준 1: 정의의 X, Y 를 바꿔 읽음
      flip: sum(run(flip).out),
      // 기준 2: 둘째 연산의 순서를 바꿈(B⊙(A⊙B))
      order: sum(f(B, t.first)),
      // 기준 3: 합 대신 원소의 개수
      size: t.out.length,
      // 첫 연산만 함 · 첫 연산을 거꾸로(B⊙A)
      skip: sum(t.first),
      other: sum(f(B, A)),
    },
  };
}
const PROMPT = DEF.map(
  (d) =>
    `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A=\\{x\\mid x\\text{는 }@\\text{의 배수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 약수}\\}$에 대하여 두 집합 $X$, $Y$의 연산 $\\odot$를 $X\\odot Y=${d}$라 하자. 집합 $(A\\odot B)\\odot B$의 모든 원소의 합을 구하는 과정을 서술하시오.`,
);

export const newOperationExplain = spec<A>({
  key: "new-operation-explain",
  format: "서술형",
  difficulty: "응용",
  title: "새로 정의한 집합의 연산",
  ability: "reasoning",
  plan: "정의에 두 집합을 차례대로 넣어 먼저 괄호 안의 연산을 원소나열법으로 구하고, 그 결과를 다시 정의의 X 자리에 넣어 둘째 연산을 한다.",
  why: "새 연산은 두 집합의 순서가 바뀌면 결과가 달라진다 — 정의의 X, Y 자리에 넣을 집합을 차례대로 지켜야 한다.",
  concepts: [5],
  pre: [SUBSET],
  bundle: "N",
  prompt: PROMPT,
  args: [],
  more: {
    domain: "n 은 8 ~ 14, a 는 2 ~ 5, b 는 6 ~ n 이고 약수가 넷 이상",
    when: "결과 · 첫 연산의 원소가 둘 이상이고 U 가 아니다 · 기준마다의 오류 · 정의를 바꿔 읽은 값 · 첫 연산만 한 값이 정답과 다르다 · 수 하나를 1 키우면 값이 달라진다.",
    branch: "A∩B 가 빔 / 비지 않음",
    load: "U 의 원소 열넷 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 8; n <= 14; n += 1)
        for (let a = 2; a <= 5; a += 1)
          for (let b = 6; b <= n; b += 1) out.push([n, a, b, 1]);
      const h = ([n, a, b, op]: A) => (n * 7 + a * 11 + b * 5 + op * 3) % 17;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (n, a, b, op) => {
      if (divisors(b).length < 4) return "약수가 적음";
      const p = partsA7(n, a, b, op);
      if (p.out.length < 2 || p.out.length === n) return "결과의 원소 수";
      if (p.first.length < 2) return "첫 연산의 원소 수";
      for (const [name, v] of Object.entries(p.errors))
        if (v === p.value) return name;
      if ([sum(p.A), sum(p.B), sum(p.U)].includes(p.value)) return "지름길";
      const near = [
        partsA7(n + 1, a, b, op).value,
        partsA7(n, a + 1, b, op).value,
        partsA7(n, a, b + 1, op).value,
      ];
      if (near.includes(p.value)) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (_n, a, b, op) => `${op}:${a}:${b}`,
    same: (_n, a, b, op) => [`A7:${op}:${a}:${b}`],
    // 묶음 N 의 바탕(정의대로 넣기)에서 순서를 지키지 않은 답
    drop: (n, a, b, op) => `$${partsA7(n, a, b, op).errors.order}$`,
    audit: (n, a, b, op) => {
      const p = partsA7(n, a, b, op);
      for (const [name, v] of Object.entries(p.errors))
        if (v === p.value) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(n, a, b, op) {
    const p = partsA7(n, a, b, op);
    const e = p.errors;
    const put = (x: string, y: string) =>
      DEF[op].replace(/X/g, x).replace(/Y/g, y);
    const P = "(A\\odot B)";
    return {
      branch: cap(p.A, p.B).length ? "A∩B 가 비지 않음" : "A∩B 가 빔",
      form: op,
      slots: [n, a, b],
      answer: `$${p.value}$`,
      steps: [
        `$U=${rosterTex(p.U)}$, $A=${rosterTex(p.A)}$, $B=${rosterTex(p.B)}$이다.`,
        [
          `$A\\odot B=${put("A", "B")}=${rosterTex(p.first)}$이다(원소는 $${p.first.length}$개).`,
          "정의대로 넣었으나 원소를 하나 이상 잘못 구했다.",
          "벤다이어그램의 칸으로 정리한 뒤 원소를 읽어도 된다.",
          `정의의 여집합을 빠뜨려 $X\\odot Y=${DEF_NO[op]}$로 계산했다(답 $${e.noComp}$).`,
          undefined,
          { points: 2, evidence: "$A\\odot B$의 원소" },
        ],
        [
          `$${P}\\odot B=${put(P, "B")}=${rosterTex(p.out)}$이다(원소는 $${p.out.length}$개).`,
          "둘째 연산을 정의대로 했으나 원소를 하나 이상 잘못 구했다.",
          "벤다이어그램의 칸으로 정리한 뒤 원소를 읽어도 된다.",
          `둘째 연산에서 두 집합의 순서를 바꾸어 $B\\odot${P}$를 구했다(답 $${e.order}$).`,
          undefined,
          { points: 2, evidence: "둘째 연산의 결과의 원소" },
        ],
        [
          `따라서 모든 원소의 합은 $${sumTex(p.out)}=${p.value}$이다.`,
          "",
          "구한 집합의 원소를 더하면 된다.",
          `합 대신 원소의 개수를 구했다(답 $${e.size}$).`,
          undefined,
          {
            points: 1,
            evidence:
              "구한 집합의 원소를 모두 더한 식 — 셈의 과정이 맞으면 만점이고, 값의 실수는 답의 기준에서만 깎는다",
          },
        ],
        `구하는 값은 $${p.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [n, a, b] = slots.map(int);
    need(n >= 1 && n <= 50 && a >= 1 && b >= 1);
    const op = form ?? 0;
    // 원소마다 정의를 그대로 따진다: 0 x∉X 이고 (x∈X 또는 x∈Y) · 1 x∉X 이거나 (x∈X 이고 x∈Y)
    const inA = (x: number) => x % a === 0;
    const inB = (x: number) => b % x === 0;
    const odot = (x: boolean, y: boolean) =>
      op ? !x || (x && y) : !x && (x || y);
    let first = 0;
    const out: number[] = [];
    for (let x = 1; x <= n; x += 1) {
      const f1 = odot(inA(x), inB(x));
      if (f1) first += 1;
      if (odot(f1, inB(x))) out.push(x);
    }
    const total = out.reduce((s, x) => s + x, 0);
    return res(total, [first], [out.length], [total]);
  },
});
