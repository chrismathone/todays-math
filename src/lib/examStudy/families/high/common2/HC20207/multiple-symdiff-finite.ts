/**
 * HC20207 M2 — U={1, …, N} 에서 n(Aₘ△Aₙ)=k 가 되는 자연수 N 의 최댓값 · 최솟값(심화중 단답형 · 묶음 F).
 * Aₘ∩Aₙ=A_L(L 은 최소공배수)이므로 Aₘ△Aₙ 은 m 또는 n 의 배수 가운데 L 의 배수가 아닌 수의 집합이다.
 * 그 원소를 작은 것부터 e₁, e₂, … 라 하면 n(Aₘ△Aₙ)=k 인 N 은 e_k 이상 e_{k+1} 미만 — 최솟값 e_k, 최댓값 e_{k+1}−1.
 * L 의 배수는 m 의 배수이자 n 의 배수라 원소의 개수를 늘리지 않는다 — 최댓값의 끝을 따질 때 그것을 «다음 원소»로 보면 틀린다.
 *
 * 짝 (m, n) 은 서로소가 아니고 어느 하나가 다른 하나의 배수가 아니다(최소공배수를 실제로 구한다).
 * 같은 문항: m, n 을 같은 수로 나눈 짝과 꼴이 같은 것(같은 비의 짝은 k 만 바꾸어도 같은 판단이다).
 * 흔한 잘못(교집합을 한 번만 뺌 · 최소공배수 대신 곱 · 최댓값에서 L 의 배수를 다음 원소로 봄)은 정답과 다른 값이다(`test`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { LCM, LCM_MULTIPLES } from "./pre";
import { gcd, lcm } from "./sets";

/** [m, n, k, 꼴] — 꼴 0 최댓값 · 1 최솟값 */
type A = [number, number, number, number];
const ASK = ["최댓값", "최솟값"];
/** n(Aₘ△Aₙ) 을 N 까지 정의대로 센다 — over 는 교집합을 몇 번 빼는가(정답 2), L 은 교집합의 배수 */
const countTo = (N: number, m: number, n: number, L: number, over = 2) =>
  Math.floor(N / m) + Math.floor(N / n) - over * Math.floor(N / L);
/** 개수가 k 인 N 의 최솟값 · 최댓값(없으면 undefined) */
function rangeOf(m: number, n: number, k: number, L: number, over = 2) {
  let lo: number | undefined;
  let hi: number | undefined;
  for (let N = 1; N <= 3000; N += 1) {
    const c = countTo(N, m, n, L, over);
    if (c === k) {
      lo ??= N;
      hi = N;
    }
    if (c > k) break;
  }
  return lo === undefined ? undefined : ([lo, hi!] as const);
}
/** 작은 것부터 Aₘ△Aₙ 의 원소 */
function elemsM2(m: number, n: number, upto: number) {
  const L = lcm(m, n);
  const out: number[] = [];
  for (let x = 1; out.length < upto; x += 1)
    if ((x % m === 0 || x % n === 0) && x % L !== 0) out.push(x);
  return out;
}
export function partsM2(m: number, n: number, k: number, form: number) {
  const L = lcm(m, n);
  const e = elemsM2(m, n, k + 1);
  const value = form === 0 ? e[k]! - 1 : e[k - 1]!;
  // L 의 배수까지 «다음 원소»로 본 최댓값: e_k 다음의 m 또는 n 의 배수 − 1
  let next = e[k - 1]! + 1;
  while (next % m !== 0 && next % n !== 0) next += 1;
  const pick = (r: readonly [number, number] | undefined) =>
    r ? r[1 - form]! : -1;
  return {
    L,
    e,
    value,
    lcmsBetween: Array.from(
      { length: e[k]! - e[k - 1]! - 1 },
      (_, i) => e[k - 1]! + 1 + i,
    ).filter((x) => x % L === 0),
    errors: {
      once: pick(rangeOf(m, n, k, L, 1)),
      product: pick(rangeOf(m, n, k, m * n)),
      endpoint: form === 0 ? next - 1 : -1,
    },
  };
}
const real = (a: number, b: number) =>
  gcd(a, b) > 1 && a % b !== 0 && b % a !== 0;
const keyM2 = (m: number, n: number, k: number, form: number) => {
  const g = gcd(m, n);
  return `${m / g}:${n / g}:${form}`;
};

export const multipleSymdiffFinite = spec<A>({
  key: "multiple-symdiff-finite",
  format: "단답형",
  difficulty: "심화중",
  title: "대칭차집합의 원소의 개수가 주어질 때 전체집합의 끝",
  ability: "reasoning",
  plan: "Aₘ∩Aₙ 을 최소공배수의 배수의 집합으로 바꾸어 Aₘ△Aₙ 의 원소를 작은 것부터 쓰고, 원소의 개수가 k 인 N 의 범위를 그 원소로 정한다.",
  why: "N 이 커질 때 개수는 Aₘ△Aₙ 의 원소를 지날 때만 는다 — 최소공배수의 배수는 두 집합에 모두 들어 개수를 바꾸지 않는다.",
  concepts: [6, 7],
  pre: [LCM, LCM_MULTIPLES],
  bundle: "F",
  prompt: ASK.map(
    (a) =>
      `두 집합 $X$, $Y$에 대하여 $X\\triangle Y=(X-Y)\\cup(Y-X)$라 하자. 자연수 $N$에 대하여 전체집합 $U=\\{x\\mid x\\text{는 }N\\text{ 이하의 자연수}\\}$의 원소 가운데 자연수 $k$의 배수 전체의 집합을 $A_{k}$라 하자. $n(A_{@}\\triangle A_{@})=@$일 때, $N$의 ${a}을 구하시오.`,
  ),
  args: [],
  more: {
    domain: "m < n 은 4 ~ 18 에서 최소공배수를 실제로 구하는 짝, k 는 4 ~ 12",
    when: "흔한 잘못의 값이 정답과 다르다 · 최댓값은 e_k 와 e_{k+1} 사이에 최소공배수의 배수가 있다 · m, n, k 를 1 키우면 값이 달라진다.",
    branch: "최댓값 / 최솟값",
    load: "원소 열셋 이하",
    each: () => {
      const out: A[] = [];
      for (let m = 4; m <= 18; m += 1)
        for (let n = m + 1; n <= 18; n += 1)
          if (real(m, n))
            for (let k = 4; k <= 12; k += 1)
              for (const f of [0, 1]) out.push([m, n, k, f]);
      const h = ([m, n, k, f]: A) => (m * 7 + n * 11 + k * 13 + f * 5) % 29;
      return out.sort((x, y) => h(x) - h(y));
    },
    test: (m, n, k, form) => {
      const t = partsM2(m, n, k, form);
      if (form === 0 && !t.lcmsBetween.length)
        return "끝에 최소공배수의 배수가 없음";
      if (form === 1 && t.e[k - 1]! < t.L) return "최소공배수를 지나지 않음";
      if (Object.values(t.errors).includes(t.value)) return "잘못해도 같음";
      const near: [number, number, number][] = [
        [m + 1, n, k],
        [m, n + 1, k],
        [m, n, k + 1],
      ];
      if (near.some(([a, b, c]) => partsM2(a, b, c, form).value === t.value))
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: keyM2,
    same: (m, n, k, form) => [`M2:${keyM2(m, n, k, form)}`],
    // 묶음 F 의 바탕(유한한 U 에서 세기)만 하고 교집합을 한 번만 뺀 값
    drop: (m, n, k, form) => `$${partsM2(m, n, k, form).errors.once}$`,
  },
  make(m, n, k, form) {
    const t = partsM2(m, n, k, form);
    const shown = t.e.slice(0, k + 1);
    return {
      branch: ASK[form]!,
      form,
      slots: [m, n, k],
      answer: `$${t.value}$`,
      steps: [
        `$${m}$과 $${n}$의 최소공배수는 $${t.L}$이므로 $A_{${m}}\\cap A_{${n}}=A_{${t.L}}$이다.`,
        `$A_{${m}}\\triangle A_{${n}}$은 $${m}$의 배수 또는 $${n}$의 배수 가운데 $${t.L}$의 배수가 아닌 수의 집합이다. $${t.L}$의 배수는 두 집합에 모두 들어 원소의 개수를 늘리지 않는다.`,
        `그 원소를 작은 것부터 쓰면 $${shown.join(", ")}, \\cdots$이다.`,
        `원소의 개수가 $${k}$이려면 $N$은 $${t.e[k - 1]}$ 이상이고 $${t.e[k]}$보다 작아야 한다.`,
        `따라서 $N$의 ${ASK[form]}은 $${t.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [m, n, k] = slots.map(int);
    need(m > 1 && n > 1 && k > 0);
    // 원소마다 두 집합에 드는지를 따로 판정해 N 을 하나씩 키우며 센다
    const found: number[] = [];
    let c = 0;
    for (let N = 1; N <= 3000 && c <= k; N += 1) {
      if ((N % m === 0) !== (N % n === 0)) c += 1;
      if (c === k) found.push(N);
    }
    need(found.length > 0);
    return res(form === 0 ? found[found.length - 1]! : found[0]!);
  },
});
