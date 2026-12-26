/**
 * HC20205 B3 — 전체집합이 n 의 약수의 집합일 때 Aᶜ 의 원소의 합(기본 단답형). 전체집합이 «n 이하의 자연수»가 아니라
 * n 의 약수라 Aᶜ 도 그 안에서만 찾는다.
 *
 * A 는 m 의 약수(m 은 n 의 약수) 또는 U 의 짝수. 같은 문항: 꼴 · n · m 이 같은 것.
 */
import { E, int, need, res } from "../../check";
import { spec } from "../../spec";
import { DIVISORS } from "./pre";
import { divisors, listMath, minus, rosterTex, sum, sumTex } from "./sets";

/** [n, m, 꼴(0 m 의 약수 · 1 짝수)] — 꼴 1 은 m 을 쓰지 않고 0 으로 둔다 */
type A = [number, number, number];
const setA = (n: number, m: number, form: number) =>
  form ? divisors(n).filter((x) => x % 2 === 0) : divisors(m);

export const complementSum = spec<A>({
  key: "complement-sum",
  format: "단답형",
  difficulty: "기본",
  title: "약수의 집합을 전체집합으로 한 여집합의 원소의 합",
  ability: "calculation",
  plan: "U 를 n 의 약수로 나열하고, A 의 원소를 뺀 나머지를 더한다.",
  why: "여집합은 주어진 전체집합 안에서만 구한다 — U 가 약수의 집합이면 Aᶜ 도 약수 가운데에서 찾는다.",
  concepts: [1, 2],
  pre: [DIVISORS],
  prompt: [
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$의 부분집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 집합 $A^{C}$의 모든 원소의 합을 구하시오.",
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$의 부분집합 $A=\\{x\\mid x\\in U,\\ x\\text{는 짝수}\\}$에 대하여 집합 $A^{C}$의 모든 원소의 합을 구하시오.",
  ],
  args: [],
  more: {
    domain: "n 은 약수가 여섯 이상인 24 ~ 90, m 은 n 의 약수",
    when: "Aᶜ 의 원소가 셋 이상, A 의 원소가 둘 이상",
    branch: "m 의 약수 / 짝수",
    load: "약수 열둘 이하",
    // 재검토(HC20205b) 6: 37([18, 9] — Aᶜ={2, 6, 18})은 36(U 가 같고 A={2, 6, 18})을 여집합으로 뒤집은 짝이다.
    // 37 의 U 를 36 의 약수로 바꾼다 — 옛 차례에서 그 자리에 넣어 다른 아홉은 그대로 둔다.
    each: () => {
      const out: A[] = [];
      for (const n of [
        12, 18, 20, 24, 28, 30, 36, 40, 42, 44, 45, 48, 50, 52, 54, 56, 60, 63,
        70, 72, 75, 80, 84, 90,
      ]) {
        out.push([n, 0, 1]);
        for (const m of divisors(n))
          if (m > 3 && m < n && !(n === 36 && m === 9))
            out.push(n === 18 && m === 9 ? [36, 9, 0] : [n, m, 0]);
      }
      return out;
    },
    test: (n, m, form) => {
      const a = setA(n, m, form);
      const c = minus(divisors(n), a);
      if (a.length < 2 || c.length < 3 || divisors(n).length > 12)
        return "원소 수";
      return false;
    },
    count: 10,
    twin: (n, m, form) => `${n}:${m}:${form}`,
    same: (n, m, form) => [`B3:${n}:${m}:${form}`],
  },
  make(n, m, form) {
    const U = divisors(n);
    const a = setA(n, m, form);
    const c = minus(U, a);
    return {
      branch: form ? "짝수" : "m 의 약수",
      form,
      slots: form ? [n] : [n, m],
      answer: `$${sum(c)}$`,
      steps: [
        `$${n}$의 양의 약수는 ${listMath(U)}이므로 $U=${rosterTex(U)}$이다.`,
        form
          ? `$U$의 원소 가운데 짝수는 ${listMath(a)}이므로 $A=${rosterTex(a)}$이다.`
          : `$${m}$의 양의 약수는 ${listMath(a)}이므로 $A=${rosterTex(a)}$이다.`,
        `$A^{C}$의 원소는 $U$의 원소 가운데 $A$에 속하지 않는 것이므로 $A^{C}=${rosterTex(c)}$이다.`,
        `따라서 모든 원소의 합은 $${sumTex(c)}=${sum(c)}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [n, m] = slots.map(int);
    need(n >= 2);
    // U 의 원소를 하나씩 보아 A 에 들지 않는 것을 더한다
    const comp: number[] = [];
    for (let x = 1; x <= n; x += 1) {
      if (n % x) continue;
      const inA = form ? x % 2 === 0 : m % x === 0;
      if (!inA) comp.push(x);
    }
    const s = comp.reduce((p, q) => p + q, 0);
    return res(s, [E(comp.join("+"))]);
  },
});
