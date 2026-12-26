/**
 * HC20203 A7 — 홀수(짝수 · 소수 · 3 의 배수)를 적어도 하나 원소로 갖는 부분집합의 개수를 서술한다(응용 서술형 ·
 * 묶음 S3 «경우 나누기»). 그 성질을 갖는 원소 쪽은 공집합을 뺀 2^m−1, 나머지 원소 쪽은 2^e, 곱하면 된다.
 * 맞는 다른 풀이(전체 2ⁿ 에서 그 성질의 원소가 하나도 없는 2^e 를 뺌)는 기준마다 점수를 받는다.
 *
 * 같은 문항: 성질이나 집합의 꼴만 바꾼 것 — 열쇠는 «m · e».
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { DIVISORS, PRODUCT_RULE } from "./pre";
import { divisors, isPrime, listMath, rosterTex, span } from "./sets";

/** [집합의 꼴(0 n 이하의 자연수 · 1 N 의 양의 약수), N, 성질(0 홀수 · 1 짝수 · 2 소수 · 3 3의 배수)] */
type A = [number, number, number];
const PROP = ["홀수", "짝수", "소수", "$3$의 배수"];
const has = (prop: number) => (x: number) =>
  prop === 0 ? x % 2 === 1 : prop === 1 ? x % 2 === 0 : prop === 2 ? isPrime(x) : x % 3 === 0;
const setA = (kind: number, n: number) => (kind === 0 ? span(1, n) : divisors(n));
const split = (xs: readonly number[], prop: number) => ({
  yes: xs.filter(has(prop)),
  no: xs.filter((x) => !has(prop)(x)),
});
const count = (m: number, e: number) => (2 ** m - 1) * 2 ** e;
export function errorsA7(kind: number, n: number, prop: number) {
  const xs = setA(kind, n);
  const { yes, no } = split(xs, prop);
  const short = split(xs.slice(0, -1), prop);
  return {
    roster: count(short.yes.length, short.no.length),
    empty: 2 ** yes.length * 2 ** no.length,
    rest: 2 ** yes.length - 1,
    add: 2 ** yes.length - 1 + 2 ** no.length,
  };
}

export const atLeastOneExplain = spec<A>({
  key: "at-least-one-explain",
  format: "서술형",
  difficulty: "응용",
  title: "어떤 원소를 적어도 하나 갖는 부분집합의 개수",
  ability: "reasoning",
  plan: "원소를 성질을 갖는 것과 갖지 않는 것으로 나누고, 앞쪽은 하나 이상 고르고 뒤쪽은 자유롭게 넣거나 빼어 곱한다.",
  why: "원소를 두 무리로 나누고, «적어도 하나»를 공집합을 빼는 일로 바꾸어 두 무리의 경우를 곱한다.",
  concepts: [1, 6, 7],
  pre: [DIVISORS, PRODUCT_RULE],
  bundle: "S3",
  prompt: [0, 1].flatMap((kind) =>
    PROP.map(
      (p) =>
        `집합 $A=\\{x\\mid x\\text{는 }@\\text{${kind ? "의 양의 약수" : " 이하의 자연수"}}\\}$의 부분집합 가운데 ${p}를 적어도 하나 원소로 갖는 집합의 개수를 구하는 과정을 서술하시오.`,
    ),
  ),
  args: [],
  more: {
    domain: "원소 다섯 ~ 여덟 · 성질 넷(홀수 · 짝수 · 소수 · 3의 배수)",
    when: "성질을 갖는 원소가 둘 이상, 갖지 않는 원소가 하나 이상. 기준마다의 흔한 오류를 끝까지 이은 수가 정답과 다르다.",
    branch: "성질 홀수 / 짝수 / 소수 / 3의 배수",
    load: "2⁸ = 256 이하",
    each: () => {
      const out: A[] = [];
      for (const [kind, n] of [
        [0, 6], [1, 12], [0, 7], [1, 18], [0, 8], [1, 20], [0, 5], [1, 24], [1, 30], [1, 36], [1, 16],
      ])
        for (let r = 0; r < 4; r += 1) out.push([kind, n, (n + r) % 4]);
      return out;
    },
    test: (kind, n, prop) => {
      const { yes, no } = split(setA(kind, n), prop);
      if (yes.length < 2 || no.length < 1) return "무리의 크기";
      const right = count(yes.length, no.length);
      return (
        Object.entries(errorsA7(kind, n, prop)).find(([, v]) => v === right)?.[0] ?? false
      );
    },
    count: 10,
    twin: (kind, n, prop) => {
      const { yes, no } = split(setA(kind, n), prop);
      return `${yes.length}:${no.length}`;
    },
    same: (kind, n, prop) => {
      const { yes, no } = split(setA(kind, n), prop);
      return [`atleast:${yes.length}:${no.length}`];
    },
    // 바탕 판단(원소마다 두 가지)만 — «적어도 하나»를 보지 않은 수
    drop: (kind, n) => 2 ** setA(kind, n).length,
    audit: (kind, n, prop) => {
      const { yes, no } = split(setA(kind, n), prop);
      const right = count(yes.length, no.length);
      for (const [name, v] of Object.entries(errorsA7(kind, n, prop)))
        if (v === right) return `오류 «${name}»의 수가 정답과 같다`;
      return false;
    },
  },
  make(kind, n, prop) {
    const xs = setA(kind, n);
    const { yes, no } = split(xs, prop);
    const [m, e] = [yes.length, no.length];
    const one = 2 ** m - 1;
    const free = 2 ** e;
    const v = one * free;
    const er = errorsA7(kind, n, prop);
    const big = xs.at(-1)!;
    return {
      branch: `성질 ${["홀수", "짝수", "소수", "3의 배수"][prop]}`,
      form: kind * 4 + prop,
      slots: [n],
      answer: `$${v}$`,
      steps: [
        [
          `$A=${rosterTex(xs)}$이고, ${PROP[prop]}인 원소는 ${listMath(yes)}의 $${m}$개, 그렇지 않은 원소는 ${listMath(no)}의 $${e}$개이다.`,
          "원소를 두 무리로 나누었으나 한 무리의 원소를 잘못 셌다.",
          "원소를 나열하지 않고 두 무리의 원소의 개수만 바르게 구해도 된다.",
          `$A$의 원소 가운데 $${big}$를 빠뜨렸다(답 $${er.roster}$).`,
          undefined,
          { points: 2, evidence: `${PROP[prop]}인 원소 $${m}$개, 나머지 $${e}$개` },
        ],
        [
          `${PROP[prop]}인 원소 $${m}$개 쪽에서 적어도 하나를 넣는 방법은 넣거나 넣지 않는 $2^{${m}}$가지에서 하나도 넣지 않는 한 가지를 뺀 $2^{${m}}-1=${one}$가지이다.`,
          "하나도 넣지 않는 경우를 빼야 함을 알았으나 그 수를 잘못 구했다.",
          `${PROP[prop]}를 하나도 갖지 않는 부분집합이 나머지 원소만으로 된 $2^{${e}}=${free}$개임을 보여도 된다.`,
          `하나도 넣지 않는 경우를 빼지 않아 $2^{${m}}$가지로 보았다(답 $${er.empty}$).`,
          undefined,
          { points: 2, evidence: `$2^{${m}}-1=${one}$` },
        ],
        [
          `나머지 원소 $${e}$개는 각각 넣거나 넣지 않을 수 있으므로 $2^{${e}}=${free}$가지이다.`,
          "나머지 원소도 넣거나 뺄 수 있음을 알았으나 그 수를 잘못 구했다.",
          `부분집합 전체가 $2^{${m + e}}=${2 ** (m + e)}$개임을 보여도 된다.`,
          `나머지 원소는 넣지 않는 것으로 보아 한 가지로 셌다(답 $${er.rest}$).`,
          undefined,
          { points: 2, evidence: `$2^{${e}}=${free}$` },
        ],
        [
          `두 무리를 정하는 일은 함께 일어나므로 구하는 개수는 $${one}\\times ${free}=${v}$이다.`,
          "",
          `전체 부분집합의 개수에서 ${PROP[prop]}를 하나도 갖지 않는 것을 빼어 $${2 ** (m + e)}-${free}=${v}$로 구해도 된다.`,
          `두 무리의 수를 더했다(답 $${er.add}$).`,
          undefined,
          { points: 1, evidence: `$${one}\\times ${free}=${v}$` },
        ],
        `따라서 구하는 집합의 개수는 $${v}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [kind, prop] = [Math.floor(form / 4), form % 4];
    const n = int(slots[0]);
    const xs = kind === 0 ? range(1, n) : range(1, n).filter((d) => n % d === 0);
    const test = (x: number) =>
      prop === 0
        ? x % 2 === 1
        : prop === 1
          ? x % 2 === 0
          : prop === 2
            ? x > 1 && range(2, x - 1).every((d) => x % d !== 0)
            : x % 3 === 0;
    need(xs.length <= 10);
    // 부분집합을 모두 세어 본다
    let total = 0;
    for (let mask = 1; mask < 1 << xs.length; mask += 1)
      if (xs.some((x, i) => mask & (1 << i) && test(x))) total += 1;
    const m = xs.filter(test).length;
    const e = xs.length - m;
    return res(total, [m, e], [2 ** m - 1], [2 ** e], [total]);
  },
});
