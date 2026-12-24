/**
 * HC20202 B5 — 약수의 집합과 배수의 집합을 각각 나열하여 n(A) − n(B) 를 구한다(기본 서술형).
 * 꼴 둘: A 가 약수 · B 가 배수 / A 가 배수 · B 가 약수(뺄셈의 차례가 바뀐다).
 *
 * 채점 줄 셋: 약수의 집합의 원소의 개수 → 배수의 집합의 원소의 개수 → 차. 줄마다의 흔한 오류(약수에서 N 자신을
 * 빠뜨림 · 배수에서 끝 값 M 을 빠뜨림 · 차례를 바꾸어 뺌)는 끝까지 이어 가면 정답과 다른 답이 된다(`audit`).
 * 배수의 끝 M 은 m 의 배수로 골라 «M 이하»의 등호가 개수를 가른다.
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { divisors } from "../sets/core";
import { rosterTex } from "../sets/fmt";
import { DIVISORS } from "./pre";

/** [꼴, N, m, 배수의 개수 k] — M = m·k */
type A = [number, number, number, number];
/** 소인수분해 — [소수, 지수] */
const factor = (n: number): [number, number][] => {
  const out: [number, number][] = [];
  for (let p = 2, v = n; v > 1; p += 1) {
    let e = 0;
    while (v % p === 0) {
      v /= p;
      e += 1;
    }
    if (e) out.push([p, e]);
  }
  return out;
};
const factorTex = (n: number) =>
  factor(n)
    .map(([p, e]) => (e === 1 ? `${p}` : `${p}^${e}`))
    .join("\\times ");
export function countsB5(form: number, N: number, m: number, k: number) {
  const nD = divisors(N).length;
  const sign = form === 0 ? 1 : -1;
  const answer = sign * (nD - k);
  return {
    nD,
    answer,
    // 줄마다의 오류를 끝까지 이어 간 답
    errors: {
      dropN: sign * (nD - 1 - k),
      dropM: sign * (nD - (k - 1)),
      swap: -answer,
    },
    alt: factor(N).reduce((s, [, e]) => s * (e + 1), 1),
  };
}

export const countDifferenceExplain = spec<A>({
  key: "count-difference-explain",
  format: "서술형",
  difficulty: "기본",
  title: "약수의 집합과 배수의 집합의 원소의 개수의 차",
  ability: "reasoning",
  plan: "두 집합의 원소를 각각 빠짐없이 나열하여 개수를 세고, 묻는 차례대로 뺀다.",
  why: "두 집합의 원소를 각각 나열해 센다. 약수에는 1 과 그 수 자신이 들고, «이하»의 끝 값이 배수이면 원소이다.",
  concepts: [3],
  pre: [DIVISORS],
  prompt: [
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 배수인 }@\\text{ 이하의 자연수}\\}$에 대하여 $n(A)-n(B)$의 값을 구하고, 그 과정을 서술하시오.",
    "두 집합 $A=\\{x\\mid x\\text{는 }@\\text{의 배수인 }@\\text{ 이하의 자연수}\\}$, $B=\\{x\\mid x\\text{는 }@\\text{의 양의 약수}\\}$에 대하여 $n(A)-n(B)$의 값을 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "N 은 약수가 다섯 ~ 열둘인 100 이하의 수 · m 은 3 ~ 9 · 배수의 개수 k 는 3 ~ 12(끝 M=mk 는 100 이하)",
    when: "두 개수가 다르다(차가 0 이 아니다). 끝 값 M 은 m 의 배수다.",
    branch:
      "약수의 집합에서 배수의 집합을 뺀다 / 배수의 집합에서 약수의 집합을 뺀다",
    load: "원소 열두 개 이하",
    each: () => {
      const out: A[] = [];
      const Ns = [36, 20, 48, 30, 72, 16, 45, 40, 28, 80, 18, 50];
      const ms = [7, 4, 6, 9, 3, 8, 5];
      Ns.forEach((N, i) => {
        for (const j of [0, 1, 2]) {
          const m = ms[(i + 2 * j) % ms.length]!;
          const k = 3 + ((i * 5 + j * 3) % 10);
          out.push([(i + j) % 2, N, m, k]);
        }
      });
      return out;
    },
    test: (form, N, m, k) => {
      const nD = divisors(N).length;
      return (nD === k && "두 개수가 같음") || (m * k > 100 && "끝이 큼");
    },
    count: 10,
    // 약수의 개수 · 배수의 개수 · 꼴이 같으면 같은 문항(수만 바꾼 것)
    twin: (form, N, _m, k) => `${form},${divisors(N).length},${k}`,
    audit: (form, N, m, k) => {
      const c = countsB5(form, N, m, k);
      for (const [name, v] of Object.entries(c.errors))
        if (v === c.answer) return `오류 «${name}»의 답이 정답과 같다`;
      // 대안 둘: 소인수분해로 센 약수의 개수 · M÷m 의 몫으로 센 배수의 개수
      if (c.alt !== c.nD) return "소인수분해로 센 약수의 개수가 다르다";
      return Math.floor((m * k) / m) !== k && "몫으로 센 배수의 개수가 다르다";
    },
  },
  make(form, N, m, k) {
    const ds = divisors(N);
    const M = m * k;
    const c = countsB5(form, N, m, k);
    const [dName, mName] = form === 0 ? ["A", "B"] : ["B", "A"];
    const tex = factor(N)
      .map(([, e]) => `(${e}+1)`)
      .join("\\times ");
    const multiples = range(1, k).map((t) => m * t);
    const shown =
      k <= 6 ? rosterTex(multiples) : `\\{${m}, ${2 * m}, \\cdots, ${M}\\}`;
    return {
      branch:
        form === 0
          ? "약수의 집합에서 배수의 집합을 뺀다"
          : "배수의 집합에서 약수의 집합을 뺀다",
      form,
      slots: form === 0 ? [N, m, M] : [m, M, N],
      answer: `$${c.answer}$`,
      steps: [
        "두 집합의 원소를 각각 나열하여 개수를 센 뒤 뺀다.",
        [
          `$${N}$의 양의 약수는 $${ds.join(", ")}$이므로 $${dName}=${rosterTex(ds)}$, $n(${dName})=${c.nD}$이다.`,
          "약수를 나열했으나 하나를 빠뜨리거나 더 넣었다.",
          `$${N}=${factorTex(N)}$으로 소인수분해하여 약수의 개수를 $${tex}=${c.alt}$로 구해도 된다.`,
          `$${N}$ 자신을 약수에서 빠뜨려 $n(${dName})=${c.nD - 1}$로 보았다(답 $${c.errors.dropN}$).`,
        ],
        [
          `$${M}$ 이하의 $${m}$의 배수는 $${m}\\times 1$부터 $${m}\\times ${k}=${M}$까지이므로 $${mName}=${shown}$, $n(${mName})=${k}$이다.`,
          "배수를 나열했으나 개수를 잘못 세었다.",
          `$${M}\\div ${m}=${k}$이므로 $${M}$ 이하의 $${m}$의 배수는 $${k}$개라고 세어도 된다.`,
          `끝 값 $${M}$을 빠뜨려 $n(${mName})=${k - 1}$로 보았다(답 $${c.errors.dropM}$).`,
        ],
        [
          `$n(A)-n(B)=${form === 0 ? c.nD : k}-${form === 0 ? k : c.nD}=${c.answer}$이다.`,
          "두 개수는 맞으나 뺄셈이 틀렸다.",
          `$n(B)-n(A)$를 먼저 구한 뒤 부호를 바꾸어도 된다.`,
          `차례를 바꾸어 $n(B)-n(A)=${c.errors.swap}$로 보았다.`,
        ],
        `따라서 $n(A)-n(B)=${c.answer}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const v = slots.map(int);
    const [N, m, M] =
      form === 0 ? [v[0]!, v[1]!, v[2]!] : [v[2]!, v[0]!, v[1]!];
    need(N > 1 && m > 1 && M >= m);
    const nD = range(1, N).filter((d) => N % d === 0).length;
    const nM = range(1, M).filter((x) => x % m === 0).length;
    const answer = form === 0 ? nD - nM : nM - nD;
    need(answer !== 0);
    // 채점 줄마다: 약수의 개수 · 배수의 개수와 끝 값 M · 차
    const rows = [[nD], [nM, M], [answer]];
    return res(answer, ...(form === 0 ? rows : [rows[0]!, rows[1]!, rows[2]!]));
  },
});
