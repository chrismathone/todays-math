/**
 * HC20205 H3 — 실수 전체가 전체집합일 때 A={x | |x−p| < w}(또는 ≤ w), B={x | a−s ≤ x ≤ 2a+t}(또는 <) 에서 Bᶜ∩A=∅ 가
 * 되는 정수 a 의 개수(심화하 단답형 · 묶음 ID).
 *
 * 판단 둘 이상(심화하): ① Bᶜ∩A 는 A−B 이므로 Bᶜ∩A=∅ 는 A−B=∅, 곧 A⊂B(두 번 바꿈) ② 끝의 포함 — A 의 끝이 A 에
 * 속하지 않으면 B 의 끝과 같아도 된다(열린 A 는 B 가 열려 있어도 등호가 든다) ③ 두 끝의 기울기가 달라 한쪽 끝이 분수.
 * 갈래: 열린 A · 닫힌 B / 닫힌 A · 열린 B / 열린 A · 열린 B. 같은 문항: 갈래 · w · s · t 가 같은 것.
 * 흔한 잘못: B⊂A 로 거꾸로 · 등호를 거꾸로 · 분수 끝을 내림 — 모두 유한하고 정답과 다르다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { ABS_INEQ } from "./pre";

/** [갈래, p, w, s, t] */
type A = [number, number, number, number, number];
/** 등호가 드는가(갈래 0 · 2) */
const eqOk = (form: number) => form !== 1;
/** 발문의 네 수에서 정의대로 센 정수 a 의 개수 */
export function countH3(form: number, p: number, w: number, s: number, t: number) {
  if (w <= 0) return 0;
  const [lo, hi] = [p - w, p + w];
  let n = 0;
  for (let a = -200; a <= 200; a += 1) {
    const [bl, bh] = [a - s, 2 * a + t];
    const ok = eqOk(form) ? bl <= lo && bh >= hi : bl < lo && bh > hi;
    if (ok) n += 1;
  }
  return n;
}
export function partsH3(form: number, p: number, w: number, s: number, t: number) {
  const value = countH3(form, p, w, s, t);
  const [lo, hi] = [p - w, p + w];
  let sub = 0;
  for (let a = -200; a <= 200; a += 1) {
    const [bl, bh] = [a - s, 2 * a + t];
    // B⊂A 로 거꾸로(등호는 같은 갈래대로)
    if (bl <= bh && (eqOk(form) ? bl >= lo && bh <= hi : bl > lo && bh < hi)) sub += 1;
  }
  // 등호를 거꾸로 쓴 개수
  const edge = countH3(form === 1 ? 0 : 1, p, w, s, t);
  // 2a+t ≥ hi 에서 a 의 아래 끝 (hi−t)/2(분수)를 올림 대신 내림 — 정수 하나가 더 든다
  const floorSlip = value + 1;
  return { value, sub, edge, floorSlip, lo, hi };
}
/** n/2 를 TeX 로 */
const half = (n: number) => (n % 2 === 0 ? `${n / 2}` : n < 0 ? `-\\frac{${-n}}{2}` : `\\frac{${n}}{2}`);
const REL_A = ["<", "\\le", "<"];
const REL_B = ["\\le", "<", "<"];

export const complementCapEmptyInterval = spec<A>({
  key: "complement-cap-empty-interval",
  format: "단답형",
  difficulty: "심화하",
  title: "여집합과의 교집합이 공집합일 조건과 구간의 끝",
  ability: "reasoning",
  plan: "Bᶜ∩A 를 A−B 로 보아 Bᶜ∩A=∅ 를 A⊂B 로 바꾸고, 두 구간의 끝을 열림 · 닫힘에 따라 견주어 a 의 범위를 구한다.",
  why: "A∩Bᶜ 는 A−B 이므로 그것이 공집합이면 A⊂B 이다 — 끝이 같아도 되는지는 A 의 끝이 A 에 드는지로 정한다.",
  concepts: [4, 6, 9],
  pre: [ABS_INEQ],
  bundle: "ID",
  prompt: [0, 1, 2].map(
    (f) =>
      `실수 전체의 집합을 전체집합으로 하는 두 부분집합 $A=\\{x\\mid |x-@|${REL_A[f]} @\\}$, $B=\\{x\\mid a-@${REL_B[f]} x${REL_B[f]} 2a+@\\}$에 대하여 $B^{C}\\cap A=\\varnothing$일 때, 정수 $a$의 개수를 구하시오.`,
  ),
  args: [],
  more: {
    domain: "p 1 ~ 6, w 1 ~ 4, s 2 ~ 9, t 1 ~ 6",
    when: "a 가 둘 ~ 열둘 · 흔한 잘못이 모두 정답과 다르다 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "열린 A · 닫힌 B / 닫힌 A · 열린 B / 열린 A · 열린 B",
    load: "a 의 개수 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (const f of [0, 1, 2])
        for (let p = 1; p <= 6; p += 1)
          for (let w = 1; w <= 4; w += 1)
            for (let s = 2; s <= 9; s += 1) for (let t = 1; t <= 6; t += 1) out.push([f, p, w, s, t]);
      const key = ([f, p, w, s, t]: A) => (f * 5 + p * 7 + w * 3 + s * 11 + t * 13) % 23;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (form, p, w, s, t) => {
      const r = partsH3(form, p, w, s, t);
      if (r.value < 2 || r.value > 12) return "개수";
      if ((r.hi - t) % 2 === 0) return "분수 끝이 아님";
      if ([r.sub, r.edge, r.floorSlip].includes(r.value)) return "잘못해도 같음";
      const four = [p, w, s, t];
      if (four.some((_, i) => countH3(form, ...(four.map((x, j) => (i === j ? x + 1 : x)) as [number, number, number, number])) === r.value))
        return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (form, _p, w, s, t) => `${form}:${w}:${s}:${t}`,
    same: (form, _p, w, s, t) => [`H3:${form}:${w}:${s}:${t}`],
    // 묶음 ID 의 바탕(구간 견주기)만 하고 A⊂B 를 B⊂A 로 거꾸로 바꾼 답
    drop: (form, p, w, s, t) => partsH3(form, p, w, s, t).sub,
  },
  make(form, p, w, s, t) {
    const r = partsH3(form, p, w, s, t);
    const ra = REL_A[form];
    const eq = eqOk(form);
    const [ge, le] = eq ? ["\\ge", "\\le"] : [">", "<"];
    const lowTex = half(r.hi - t);
    const upper = r.lo + s;
    const first = Math.ceil((r.hi - t) / 2 + (eq ? 0 : 1e-9));
    const last = eq ? upper : upper - 1;
    const why =
      form === 0
        ? "$A$의 끝은 $A$에 속하지 않고 $B$의 끝은 $B$에 속하므로 끝이 같아도 된다."
        : form === 1
          ? "$A$의 끝은 $A$에 속하고 $B$의 끝은 $B$에 속하지 않으므로 끝이 같으면 안 된다."
          : "$A$의 끝은 $A$에 속하지 않으므로 $B$의 끝과 같아도 $A$의 원소는 모두 $B$에 속한다.";
    return {
      branch: ["열린 A · 닫힌 B", "닫힌 A · 열린 B", "열린 A · 열린 B"][form],
      form,
      slots: [p, w, s, t],
      answer: `$${r.value}$`,
      steps: [
        `$|x-${p}|${ra} ${w}$에서 $${r.lo}${ra} x${ra} ${r.hi}$이다.`,
        "$B^{C}\\cap A$는 $A$의 원소 가운데 $B$에 속하지 않는 것, 곧 $A-B$이다. $B^{C}\\cap A=\\varnothing$이면 $A-B=\\varnothing$이므로 $A\\subset B$이다.",
        `${why} 곧 $a-${s}${le} ${r.lo}$이고 $2a+${t}${ge} ${r.hi}$이다.`,
        `$a-${s}${le} ${r.lo}$에서 $a${le} ${upper}$이고, $2a+${t}${ge} ${r.hi}$에서 $a${ge} ${lowTex}$이다. 곧 정수 $a$는 $${first}$부터 $${last}$까지이다.`,
        `따라서 정수 $a$의 개수는 $${r.value}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [p, w, s, t] = slots.map(int);
    need(w >= 1 && w <= 50 && Math.abs(p) <= 50 && Math.abs(s) <= 50 && Math.abs(t) <= 50);
    return res(countH3(form, p, w, s, t));
  },
});
