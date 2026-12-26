/**
 * HC20202 H5 — k 이하의 자연수 가운데 a 의 배수이거나 b 로 나눈 나머지가 r 인 수의 집합 A 의 n(A) = m 이 되도록 하는
 * 자연수 k 의 최댓값(심화하 단답형).
 *
 * 두 조건을 함께 만족시키는 수는 최소공배수 L 마다 꼭 하나다(gcd(a, b) 가 r 을 나눔). 그래서 원소는 L 마다 같은 꼴로
 * 되풀이되고, 한 묶음(1 ~ L)에 L/a + L/b − 1 개다. m 번째 · m+1 번째 원소를 찾아 x_m ≤ k < x_{m+1} 로 범위를 정한다.
 * 흔한 오류: 겹치는 수를 두 번 셈(한 묶음에 L/a + L/b 개) · 최댓값을 x_{m+1} 로 · x_m 을 답으로 — 모두 다른 값이다.
 * 한 조건의 수가 다른 조건에 다 드는 경우(쓰지 않는 조건)는 고르지 않는다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { gcd } from "../sets/core";
import { DIVISORS } from "./pre";

/** [a, b, r, m] */
type A = [number, number, number, number];
const inA = (a: number, b: number, r: number) => (x: number) =>
  x % a === 0 || x % b === r;
export function partsH5(a: number, b: number, r: number, m: number) {
  const L = (a * b) / gcd(a, b);
  const inside = inA(a, b, r);
  const block: number[] = [];
  for (let x = 1; x <= L; x += 1) if (inside(x)) block.push(x);
  const c = block.length;
  const nth = (n: number) => {
    const t = Math.floor((n - 1) / c);
    return t * L + block[(n - 1) % c]!;
  };
  const both = block.filter((x) => x % a === 0 && x % b === r);
  // 겹치는 수를 두 번 센 사람: 한 묶음에 c+1 개로 보고 같은 자리를 찾는다
  const twice = [...block, ...both].sort((x, y) => x - y);
  const nthTwice = (n: number) =>
    Math.floor((n - 1) / (c + 1)) * L + twice[(n - 1) % (c + 1)]!;
  return {
    L,
    block,
    c,
    both,
    xm: nth(m),
    xm1: nth(m + 1),
    answer: nth(m + 1) - 1,
    errors: { twice: nthTwice(m + 1) - 1, next: nth(m + 1), self: nth(m) },
  };
}

export const countToRange = spec<A>({
  key: "count-to-range",
  format: "단답형",
  difficulty: "심화하",
  title: "원소의 개수가 정해지도록 하는 범위의 끝",
  ability: "problem_solving",
  plan: "두 조건의 수가 최소공배수마다 되풀이됨을 보고, 한 묶음의 원소의 개수(겹치는 수는 한 번)로 m 번째 · m+1 번째 원소를 찾는다.",
  why: "겹치는 수를 한 번만 세어 한 묶음의 원소의 개수를 정하고, m 번째 원소와 m+1 번째 원소 사이에서 k 의 범위의 끝을 판단해야 한다.",
  concepts: [3],
  pre: [DIVISORS],
  prompt:
    "$k$ 이하의 자연수 가운데 $@$의 배수이거나 $@$로 나눈 나머지가 $@$인 수의 집합을 $A$라 하자. $n(A)=@$가 되도록 하는 자연수 $k$의 최댓값을 구하시오.",
  args: [],
  more: {
    domain:
      "a 는 2 ~ 6, b 는 3 ~ 9, r 은 1 ~ b−1(gcd(a, b) 가 r 을 나눔), m 은 8 ~ 22",
    when: "한 조건의 수가 다른 조건에 다 들지 않고, 흔한 오류 셋이 다른 값이다.",
    branch: "두 수의 최대공약수가 1 / 1 이 아님",
    load: "한 묶음의 원소 여섯 이하",
    each: () => {
      const out: A[] = [];
      const ms = [11, 14, 9, 17, 20, 12, 15, 19, 10, 22, 8, 13];
      // m 은 (a, b, r) 마다 하나 — 둘째 후보는 첫째가 거름에 걸릴 때
      for (let a = 2; a <= 6; a += 1)
        for (let b = 3; b <= 9; b += 1)
          for (let r = 1; r < b; r += 1)
            for (const j of [0, 5])
              out.push([a, b, r, ms[(a * 7 + b * 3 + r + j) % ms.length]!]);
      return out;
    },
    test: (a, b, r, m) => {
      if (a === b || r % gcd(a, b) !== 0) return "겹치는 수가 없음";
      const t = partsH5(a, b, r, m);
      const errs = Object.values(t.errors);
      return (
        // a | b 이고 a | r 이면 «b 로 나눈 나머지가 r» 인 수는 다 a 의 배수 — 그 조건을 쓰지 않는다
        (b % a === 0 && r % a === 0 && "한 조건이 다른 조건에 다 든다") ||
        (t.c > 6 && "묶음이 큼") ||
        (t.answer > 99 && "답이 큼") ||
        (errs.includes(t.answer) && "오류의 답이 같음") ||
        ([a, b, r, m].includes(t.answer) && "답이 발문에 있음")
      );
    },
    count: 10,
    // 원소의 꼴은 (a, b, r) 로 정해진다 — m 만 바꾼 것은 같은 문항
    twin: (a, b, r) => `${a},${b},${r}`,
  },
  make(a, b, r, m) {
    const t = partsH5(a, b, r, m);
    const g = gcd(a, b);
    const at = (n: number) => {
      const q = Math.floor((n - 1) / t.c);
      const s = ((n - 1) % t.c) + 1;
      return { q, s };
    };
    const mult = t.block.filter((x) => x % a === 0);
    const resid = t.block.filter((x) => x % b === r);
    const pm = at(m);
    const pm1 = at(m + 1);
    const place = (n: number, x: number, p: { q: number; s: number }) =>
      p.q === 0
        ? `$${n}$번째 원소는 첫 묶음의 $${p.s}$번째 수 $${x}$`
        : `$${n}$번째 원소는 $${t.L}\\times ${p.q}$에 첫 묶음의 $${p.s}$번째 수 $${t.block[p.s - 1]}$을 더한 $${x}$`;
    return {
      branch:
        g === 1 ? "두 수의 최대공약수가 1" : "두 수의 최대공약수가 1 이 아님",
      slots: [a, b, r, m],
      answer: `$${t.answer}$`,
      steps: [
        `$${a}$의 배수와 $${b}$로 나눈 나머지가 $${r}$인 수는 $${a}$와 $${b}$의 최소공배수 $${t.L}$마다 같은 꼴로 되풀이된다.`,
        `$1$부터 $${t.L}$까지에서 $${a}$의 배수는 $${mult.join(", ")}$의 $${mult.length}$개, $${b}$로 나눈 나머지가 $${r}$인 수는 $${resid.join(", ")}$의 $${resid.length}$개이고, 두 조건을 함께 만족시키는 수는 $${t.both[0]}$ 하나이다. 겹치는 수는 한 번만 세므로 이 묶음의 원소는 $${t.block.join(", ")}$의 $${t.c}$개이다.`,
        `${place(m, t.xm, pm)}이고, ${place(m + 1, t.xm1, pm1)}이다.`,
        `$n(A)=${m}$이려면 $${t.xm}\\le k<${t.xm1}$이어야 하므로 $k$의 최댓값은 $${t.xm1}-1=${t.answer}$이다.`,
      ],
    };
  },
  check(slots) {
    need(slots.length === 4);
    const [a, b, r, m] = slots.map(int) as [number, number, number, number];
    need(a > 1 && b > 1 && r >= 0 && r < b && m > 0 && a !== b);
    // 해설이 서는 조건: 겹치는 수가 묶음마다 하나 · 한 조건의 수가 다른 조건에 다 들지 않음
    need(r % gcd(a, b) === 0 && !(b % a === 0 && r % a === 0));
    const inside = inA(a, b, r);
    const L = (a * b) / gcd(a, b);
    const mult: number[] = [];
    const resid: number[] = [];
    for (let x = 1; x <= L; x += 1) {
      if (x % a === 0) mult.push(x);
      if (x % b === r) resid.push(x);
    }
    // 이 검사는 자연수를 하나씩 세어 n(A) 가 m 인 마지막 k 를 찾는다
    let n = 0;
    let last = 0;
    let first = 0;
    for (let k = 1; k <= 1000; k += 1) {
      if (inside(k)) n += 1;
      if (n === m && !first) first = k;
      if (n === m) last = k;
      if (n > m) break;
    }
    need(first > 0);
    return res(last, [first], [last + 1], mult, resid);
  },
});
