/**
 * HC20205 B1 — 전체집합 U={x ∣ x 는 n 이하의 자연수} 의 부분집합 A 가 조건으로 주어질 때 Aᶜ 를 원소나열로 고른다
 * (기본 객관식). U 의 원소 가운데 A 에 들지 않는 것을 모은다.
 *
 * A 의 조건 셋(m 의 약수 · m 으로 나눈 나머지가 1 · x² < mx)마다 그 조건에서 흔히 틀리는 자리가 다르다(1 이 약수임 ·
 * 1 도 나머지가 1 · x=m 은 등호가 없어 빠짐). 같은 문항: 꼴 · n · m 이 같은 것.
 * 오답은 저마다 한 가지 잘못을 끝까지 따라간 집합이다(`wrongB1`).
 */
import { int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { DIVISORS } from "./pre";
import {
  divisors,
  listMath,
  minus,
  norm,
  parseRoster,
  rosterTex,
  sameSet,
  span,
} from "./sets";

/** [n, m, 꼴(0 약수 · 1 나머지 1 · 2 x²<mx)] */
type A = [number, number, number];
export function setA(n: number, m: number, form: number): number[] {
  if (form === 0) return divisors(m).filter((x) => x <= n);
  if (form === 1) return span(1, n).filter((x) => x % m === 1);
  return span(1, n).filter((x) => x * x < m * x);
}
function wrongB1(n: number, m: number, form: number): Wrong[] {
  const U = span(1, n);
  const A = setA(n, m, form);
  const right = minus(U, A);
  const slips: [number[], string][] = [
    [A, "여집합 대신 $A$를 그대로 골랐다."],
    [
      minus(span(1, n - 1), A),
      `전체집합을 $${n}$보다 작은 자연수로 보아 $${n}$을 빠뜨렸다.`,
    ],
    form === 0
      ? [norm([...right, 1]), "$1$을 약수로 보지 않아 $A^{C}$에 넣었다."]
      : form === 1
        ? [
            norm([...right, 1]),
            `$1$을 $${m}$으로 나눈 나머지가 $1$인 수로 보지 않아 $A^{C}$에 넣었다.`,
          ]
        : [
            minus(right, [m]),
            `$x=${m}$도 $x^2<${m}x$를 만족시킨다고 보아 $A$에 넣었다.`,
          ],
    form === 0
      ? [
          minus(
            right,
            [m].filter((v) => v <= n),
          ),
          `$${m}$ 자신을 약수에서 빠뜨려 $A^{C}$에 넣지 않았다.`,
        ]
      : form === 1
        ? [
            U.filter((x) => x % m !== 0),
            `나머지가 $1$인 수 대신 $${m}$의 배수를 뺐다.`,
          ]
        : [minus(U, span(1, m)), `$x^2<${m}x$를 $x\\le ${m}$으로 풀었다.`],
    [norm([0, ...right]), "$0$을 자연수로 보아 넣었다."],
  ];
  const out: Wrong[] = [];
  for (const [s, why] of slips)
    if (
      !sameSet(s, right) &&
      s.length &&
      !out.some((o) => o[0] === `$${rosterTex(s)}$`)
    )
      out.push([`$${rosterTex(s)}$`, why]);
  return out;
}
const COND = [
  "x\\text{는 }@\\text{의 약수}",
  "x\\text{는 }@\\text{으로 나눈 나머지가 }1\\text{인 수}",
  "x^2<@x",
];

export const complementRoster = spec<A>({
  key: "complement-roster",
  format: "객관식",
  difficulty: "기본",
  title: "조건으로 주어진 집합의 여집합",
  ability: "understanding",
  plan: "U 와 A 를 원소나열법으로 나타낸 뒤, U 의 원소 가운데 A 에 들지 않는 것을 모은다.",
  why: "여집합은 전체집합을 기준으로 정해진다 — U 의 범위와 A 의 조건을 함께 읽어야 한다.",
  concepts: [1, 2],
  pre: [DIVISORS],
  prompt: COND.map(
    (c) =>
      `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 부분집합 $A=\\{x\\mid ${c}\\}$에 대하여 집합 $A^{C}$의 원소를 모두 나열한 것은?`,
  ),
  args: [],
  more: {
    domain: "n 은 8 ~ 12, m 은 꼴마다 3 ~ 12",
    when: "A 가 U 의 부분집합이고 원소가 둘 이상, Aᶜ 의 원소가 셋 이상. 오답 넷이 서로 다르다.",
    branch: "약수 / 나머지가 1 / x²<mx",
    load: "원소 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 8; n <= 12; n += 1)
        for (let m = 3; m <= 12; m += 1)
          for (const f of [0, 1, 2]) out.push([n, m, f]);
      return out;
    },
    test: (n, m, form) => {
      const A = setA(n, m, form);
      if (form === 0 && m > n) return "A 가 U 밖";
      if (form === 2 && m > n) return "A 가 U 전체";
      if (A.length < 2 || n - A.length < 3) return "원소 수";
      if (wrongB1(n, m, form).length < 4) return "오답이 모자람";
      const right = minus(span(1, n), A).join();
      if (
        minus(span(1, n + 1), setA(n + 1, m, form)).join() === right ||
        minus(span(1, n), setA(n, m + 1, form)).join() === right
      )
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, m, form) => `${n}:${m}:${form}`,
    same: (n, m, form) => [`B1:${n}:${m}:${form}`],
    audit: (n, m, form) =>
      wrongB1(n, m, form).some(
        ([w]) =>
          parseRoster(String(w))!.join() ===
          minus(span(1, n), setA(n, m, form)).join(),
      ) && "오답이 정답과 같다",
  },
  make(n, m, form) {
    const U = span(1, n);
    const A = setA(n, m, form);
    const C = minus(U, A);
    const why = [
      `$${m}$의 약수는 ${listMath(divisors(m))}`,
      `$${m}$으로 나눈 나머지가 $1$인 $${n}$ 이하의 자연수는 ${listMath(A)}`,
      "",
    ][form];
    return {
      branch: ["약수", "나머지가 1", "x²<mx"][form],
      form,
      slots: [n, m],
      answer: `$${rosterTex(C)}$`,
      wrong: wrongB1(n, m, form).slice(0, 4),
      steps: [
        `$U=${rosterTex(U)}$이다.`,
        // fix205a 21: x²<mx 의 해설에 «이므로»가 겹치지 않게 나누어 적는다.
        form === 2
          ? `$x$는 자연수이므로 $x>0$이고, $x^2<${m}x$의 양변을 $x$로 나누면 $x<${m}$이다. 따라서 $A=${rosterTex(A)}$이다.`
          : `${why}이므로 $A=${rosterTex(A)}$이다.`,
        `$A^{C}$의 원소는 $U$의 원소 가운데 $A$에 속하지 않는 것이므로 $A^{C}=${rosterTex(C)}$이다.`,
      ],
    };
  },
  check(slots, form, choices) {
    const [n, m] = slots.map(int);
    need(n >= 2 && m >= 2);
    // U 의 원소를 하나씩 조건에 넣어 본다
    const inA = (x: number) =>
      form === 0 ? m % x === 0 : form === 1 ? x % m === 1 : x * x < m * x;
    const comp: number[] = [];
    for (let x = 1; x <= n; x += 1) if (!inA(x)) comp.push(x);
    const ok = choices.filter(
      (c) =>
        (parseRoster(c) ?? []).join() === comp.join() &&
        parseRoster(c) !== undefined,
    );
    need(ok.length === 1);
    return res(ok[0]);
  },
});
