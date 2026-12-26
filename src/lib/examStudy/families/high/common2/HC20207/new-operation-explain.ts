/**
 * HC20207 A7 — 새로 정의한 연산 X⊙Y=Xᶜ∪(X∩Y) 를 뜻대로 두 번 써서 집합 (A⊙B)⊙B 또는 (A⊙B)⊙Aᶜ 의 원소의 합을 구하는
 * 과정(응용 서술형 · 묶음 N). U={1, …, n}, A 는 a 의 배수, B 는 b 의 양의 약수의 집합(U 안).
 *
 * 연산과 묻는 꼴은 벤다이어그램 네 칸으로 모두 견주어 골랐다 — 흔한 오류(여집합을 빠뜨림 · 정의의 X, Y 를 바꿔 읽음 ·
 * 둘째 연산의 순서를 바꿈)가 모두 다른 집합이 되는 것은 Xᶜ∪(X∩Y) 와 (A⊙B)⊙B 였다. (A⊙B)⊙B 는 결과가 늘 A∪B 라
 * ⊙ 를 합집합으로 읽어도 정답이 된다(검토 HC20207a 가-9) — 그래서 절반은 (A⊙B)⊙Aᶜ(결과 (A∩B)ᶜ)를 묻고, 이 꼴은
 * A∩B 가 공집합이 아닌 것만 두어 «합집합으로 읽음»도 다른 답이 되게 한다. 꼴이 갈래라 꼴마다 다섯이다.
 * 기준마다의 흔한 오류: 기준 1 여집합을 빠뜨림 · 기준 2 순서를 바꿈 · 기준 3 합 대신 개수 — 끝까지 이어 정답과 다른 수다
 * (`test` 는 정의를 바꿔 읽은 값 · 첫 연산만 한 값도 거른다). 같은 문항: 꼴 · a · b 가 같은 것(n 만 다른 것).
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

/** [n, a, b, 묻는 꼴(0 (A⊙B)⊙B · 1 (A⊙B)⊙Aᶜ)] */
type A = [number, number, number, number];
type Op = (x: readonly number[], y: readonly number[]) => number[];
/** X⊙Y=Xᶜ∪(X∩Y). 여집합을 빠뜨리면 X∪(X∩Y) */
const opOf = (U: readonly number[], noComp = false): Op => {
  const left = (x: readonly number[]) => (noComp ? [...x] : minus(U, x));
  return (x, y) => cup(left(x), cap(x, y));
};
const DEF = "X^{C}\\cup(X\\cap Y)";
const DEF_NO = "X\\cup(X\\cap Y)";
const LAST = ["B", "A^{C}"];
export function partsA7(n: number, a: number, b: number, form: number) {
  const U = span(1, n);
  const A = multiplesUpTo(a, n);
  const B = divisors(b).filter((x) => x <= n);
  const Ac = minus(U, A);
  const last = form ? Ac : B;
  const run = (f: Op) => {
    const first = f(A, B);
    return { first, out: f(first, last) };
  };
  const f = opOf(U);
  const t = run(f);
  const flip: Op = (x, y) => f(y, x);
  return {
    U,
    A,
    B,
    Ac,
    last,
    ...t,
    value: sum(t.out),
    errors: {
      // 기준 1: 정의의 여집합을 빠뜨림
      noComp: sum(run(opOf(U, true)).out),
      // 기준 1: 정의의 X, Y 를 바꿔 읽음
      flip: sum(run(flip).out),
      // 기준 2: 둘째 연산의 순서를 바꿈(□⊙(A⊙B))
      order: sum(f(last, t.first)),
      // 기준 3: 합 대신 원소의 개수
      size: t.out.length,
      // 첫 연산만 함 · 첫 연산을 거꾸로(B⊙A)
      skip: sum(t.first),
      other: sum(f(last, f(B, A))),
      // ⊙ 를 합집합으로 읽음 — (A⊙B)⊙B 는 늘 정답과 같아(A∪B) 꼴 0 에서는 세지 않는다
      union: form ? sum(cup(cup(A, B), last)) : NaN,
    },
  };
}
const PROMPT = LAST.map(
  (l) =>
    `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $X$, $Y$에 대하여 $X\\odot Y=${DEF}$라 하자. $U$의 두 부분집합 $A=\\{x\\mid x\\in U,\\ x\\text{는 }@\\text{의 배수}\\}$, $B=\\{x\\mid x\\in U,\\ x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 집합 $(A\\odot B)\\odot ${l}$의 모든 원소의 합을 구하는 과정을 서술하시오.`,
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
    domain:
      "n 은 8 ~ 14, a 는 2 ~ 5, b 는 6 ~ n 이고 양의 약수가 넷 이상, 묻는 꼴 둘",
    when: "결과 · 첫 연산의 원소가 둘 이상이고 U 가 아니다 · 기준마다의 오류 · 정의를 바꿔 읽은 값 · 첫 연산만 한 값(꼴 1 은 합집합으로 읽은 값도)이 정답과 다르다 · 꼴 1 은 A∩B 가 공집합이 아니다 · 수 하나를 1 키우면 값이 달라진다.",
    branch: "(A⊙B)⊙B / (A⊙B)⊙Aᶜ",
    load: "U 의 원소 열넷 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 8; n <= 14; n += 1)
        for (let a = 2; a <= 5; a += 1)
          for (let b = 6; b <= n; b += 1)
            for (const form of [0, 1]) out.push([n, a, b, form]);
      const h = ([n, a, b, form]: A) =>
        (n * 7 + a * 11 + b * 5 + form * 3) % 17;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (n, a, b, form) => {
      if (divisors(b).length < 4) return "약수가 적음";
      const p = partsA7(n, a, b, form);
      if (form === 1 && !cap(p.A, p.B).length) return "A∩B 가 빔";
      if (p.out.length < 3 || p.out.length === n) return "결과의 원소 수";
      if (p.first.length < 3) return "첫 연산의 원소 수";
      for (const [name, v] of Object.entries(p.errors))
        if (v === p.value) return name;
      if ([sum(p.A), sum(p.B), sum(p.U)].includes(p.value)) return "지름길";
      const near = [
        partsA7(n + 1, a, b, form).value,
        partsA7(n, a + 1, b, form).value,
        partsA7(n, a, b + 1, form).value,
      ];
      if (near.includes(p.value)) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (_n, a, b, form) => `${form}:${a}:${b}`,
    // 결과와 그 원소를 정하는 U · A 가 같으면 같은 문항이다(검토 HC20207a 가-1 · 105 와 113, 108 과 112)
    same: (n, a, b, form) => {
      const p = partsA7(n, a, b, form);
      return [
        `A7:${form}:${a}:${b}`,
        `A7s:${n}:${a}:${p.out.join(",")}`,
        `A7c:${n}:${a}:${p.B.length}`,
      ];
    },
    // 묶음 N 의 바탕(정의대로 넣기)에서 순서를 지키지 않은 답
    drop: (n, a, b, form) => `$${partsA7(n, a, b, form).errors.order}$`,
    audit: (n, a, b, form) => {
      const p = partsA7(n, a, b, form);
      for (const [name, v] of Object.entries(p.errors))
        if (v === p.value) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(n, a, b, form) {
    const p = partsA7(n, a, b, form);
    const e = p.errors;
    const L = LAST[form]!;
    const P = "(A\\odot B)";
    const Pc = minus(p.U, p.first);
    const PL = cap(p.first, p.last);
    return {
      branch: form ? "(A⊙B)⊙Aᶜ" : "(A⊙B)⊙B",
      form,
      slots: [n, a, b],
      answer: `$${p.value}$`,
      steps: [
        `$U=${rosterTex(p.U)}$, $A=${rosterTex(p.A)}$, $B=${rosterTex(p.B)}$이다.`,
        [
          `$A^{C}=${rosterTex(p.Ac)}$, $A\\cap B=${rosterTex(cap(p.A, p.B))}$이므로 $A\\odot B=A^{C}\\cup(A\\cap B)=${rosterTex(p.first)}$이다.`,
          "정의대로 넣었으나 원소를 하나 이상 잘못 구했다.",
          "벤다이어그램의 칸으로 정리한 뒤 원소를 읽거나, 연산 법칙으로 $A\\odot B=A^{C}\\cup B$로 정리해도 된다.",
          `정의의 여집합을 빠뜨려 $X\\odot Y=${DEF_NO}$로 계산했다(답 $${e.noComp}$).`,
          undefined,
          { points: 2, evidence: "$A^{C}$, $A\\cap B$와 $A\\odot B$의 원소" },
        ],
        [
          `$${P}^{C}=${rosterTex(Pc)}$, $${P}\\cap ${L}=${rosterTex(PL)}$이므로 $${P}\\odot ${L}=${P}^{C}\\cup(${P}\\cap ${L})=${rosterTex(p.out)}$이다.`,
          "둘째 연산을 정의대로 했으나 원소를 하나 이상 잘못 구했다.",
          form
            ? "벤다이어그램의 칸으로 정리한 뒤 원소를 읽거나, 연산 법칙으로 $(A\\odot B)\\odot A^{C}=(A\\cap B)^{C}$로 정리해도 된다."
            : "벤다이어그램의 칸으로 정리한 뒤 원소를 읽거나, 연산 법칙으로 $(A\\odot B)\\odot B=A\\cup B$로 정리해도 된다.",
          `둘째 연산에서 두 집합의 순서를 바꾸어 $${L}\\odot${P}$를 구했다(답 $${e.order}$).`,
          undefined,
          {
            points: 2,
            evidence: `$${P}^{C}$, $${P}\\cap ${L}$와 둘째 연산의 결과의 원소`,
          },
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
    const f = form ?? 0;
    // 원소마다 정의를 그대로 따진다: x⊙y 는 «x∉X 이거나 (x∈X 이고 x∈Y)»
    const inA = (x: number) => x % a === 0;
    const inB = (x: number) => b % x === 0;
    const odot = (x: boolean, y: boolean) => !x || (x && y);
    const first: number[] = [];
    const out: number[] = [];
    for (let x = 1; x <= n; x += 1) {
      const f1 = odot(inA(x), inB(x));
      if (f1) first.push(x);
      if (odot(f1, f ? !inA(x) : inB(x))) out.push(x);
    }
    need(first.length >= 3 && out.length >= 3);
    const total = out.reduce((s, x) => s + x, 0);
    // 원소나열의 가운데 원소(둘째)는 해설의 그 집합에만 따로 선 수다 — 기준 1 은 A⊙B, 기준 2 는 결과의 원소
    return res(total, [first[1]!], [out[1]!], [total]);
  },
});
