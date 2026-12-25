/**
 * HC20202 B9 — 좌표평면의 정수 순서쌍의 집합 {(x, y) ∣ |x| + |y| ≤ k, x, y 는 정수} 의 원소의 개수(응용 단답형).
 * 꼴 셋: |x|+|y| ≤ k · 거기에 xy ≠ 0 · |x|+2|y| ≤ k. 한 변수의 값마다 다른 변수의 개수를 세어 더한다 —
 * 양수와 음수의 짝(대칭)을 두 번 세고 0 은 한 번 센다 · xy ≠ 0 은 두 축 위의 점을 뺀다 · 2|y| 는 y 의 범위를 k 의 반으로 줄인다.
 * 원소를 하나씩 나열하지 않고 «줄마다의 개수»를 더하는 판단이 HC20202 의 다른 셈(수직선 위의 정수)과 다르다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";

/** [꼴, k] */
type A = [number, number];
/** 꼴마다 «한 변수의 값 t(0, 1, …)일 때 다른 변수의 개수» — t 와 −t 는 같은 개수 */
export function rowsB9(form: number, k: number): number[] {
  if (form === 0)
    return Array.from({ length: k + 1 }, (_, t) => 2 * (k - t) + 1);
  if (form === 1)
    return Array.from({ length: k }, (_, t) => (t === 0 ? 0 : 2 * (k - t)));
  return Array.from(
    { length: Math.floor(k / 2) + 1 },
    (_, s) => 2 * (k - 2 * s) + 1,
  );
}
export const countB9 = (form: number, k: number) => {
  const r = rowsB9(form, k);
  return r[0]! + 2 * r.slice(1).reduce((u, v) => u + v, 0);
};

export const latticeDiamondCount = spec<A>({
  key: "lattice-diamond-count",
  format: "단답형",
  difficulty: "응용",
  title: "절댓값의 합으로 정한 정수 순서쌍의 집합의 원소의 개수",
  ability: "calculation",
  plan: "한 변수의 값마다 다른 변수가 될 수 있는 정수의 개수를 구하고, 양수와 음수의 짝은 두 번 · 0 은 한 번 더한다.",
  why: "원소가 많아 나열하기 어려우므로 한 변수를 고정해 줄마다 세어 더해야 하고, 대칭인 줄을 두 번 세는 판단이 든다.",
  concepts: [3],
  pre: [],
  prompt: [
    "집합 $A=\\{(x, y)\\mid |x|+|y|\\le @,\\ x, y\\text{는 정수}\\}$에 대하여 $n(A)$의 값을 구하시오.",
    "집합 $A=\\{(x, y)\\mid xy\\ne 0,\\ |x|+|y|\\le @,\\ x, y\\text{는 정수}\\}$에 대하여 $n(A)$의 값을 구하시오.",
    "집합 $A=\\{(x, y)\\mid |x|+2|y|\\le @,\\ x, y\\text{는 정수}\\}$에 대하여 $n(A)$의 값을 구하시오.",
  ],
  args: [],
  more: {
    domain:
      "|x|+|y| ≤ k 는 k 2 ~ 6 · xy ≠ 0 은 k 3 ~ 6 · |x|+2|y| ≤ k 는 k 3 ~ 8",
    when: "원소가 열 개 이상 백 개 이하.",
    branch: "|x|+|y| ≤ k / xy ≠ 0 / |x|+2|y| ≤ k",
    load: "줄 일곱 개 이하",
    each: () => [
      ...[2, 3, 4, 5, 6].map((k) => [0, k] as A),
      ...[3, 4, 5, 6].map((k) => [1, k] as A),
      ...[3, 4, 5, 6, 7, 8].map((k) => [2, k] as A),
    ],
    test: (form, k) => {
      const n = countB9(form, k);
      return (n < 10 && "원소가 적음") || (n > 100 && "원소가 많음");
    },
    count: 10,
    twin: (form, k) => `${form},${k}`,
  },
  make(form, k) {
    const rows = rowsB9(form, k);
    const n = countB9(form, k);
    // 하나뿐이면 괄호 없이
    const sum = (xs: readonly number[]) =>
      xs.length > 1 ? `(${xs.join("+")})` : `${xs[0]}`;
    const rest = rows.slice(1);
    const restSum = rest.reduce((u, v) => u + v, 0);
    // ±1, ±2, … 의 줄 이름 — 셋 이하이면 다 적는다
    const pm = (v: string, L: number) =>
      L <= 3
        ? Array.from({ length: L }, (_, i) => `$${v}=\\pm ${i + 1}$`).join(", ")
        : `$${v}=\\pm 1$, $\\pm 2$, $\\cdots$, $\\pm ${L}$`;
    const read =
      form === 0
        ? `$x=t$이면 $|y|\\le ${k}-|t|$이므로 $y$는 $2(${k}-|t|)+1$개이다. $x=0$일 때 $${rows[0]}$개이고, ${pm("x", k)}일 때는 각각 $${rest.join("$, $")}$개씩이다.`
        : form === 1
          ? `$xy\\ne 0$이므로 $x\\ne 0$, $y\\ne 0$이다. $x=t\\,(t\\ne 0)$이면 $1\\le |y|\\le ${k}-|t|$이므로 $y$는 $2(${k}-|t|)$개이다. ${pm("x", k - 1)}일 때 각각 $${rest.join("$, $")}$개씩이고, $x=\\pm ${k}$이면 $y=0$뿐이라 빠진다.`
          : `$2|y|\\le ${k}$이므로 $y$는 $${-Math.floor(k / 2)}$부터 $${Math.floor(k / 2)}$까지의 정수이다. $y=s$이면 $|x|\\le ${k}-2|s|$이므로 $x$는 $2(${k}-2|s|)+1$개이다. $y=0$일 때 $${rows[0]}$개이고, ${pm("y", rest.length)}일 때는 각각 $${rest.join("$, $")}$개씩이다.`;
    const total =
      form === 1
        ? `따라서 $n(A)=2\\times${sum(rest)}=${n}$이다. $x$가 양수일 때와 음수일 때의 개수가 같으므로 $2$배 한 것이다.`
        : `따라서 $n(A)=${rows[0]}+2\\times ${sum(rest)}=${rows[0]}+${2 * restSum}=${n}$이다. 양수와 음수의 짝은 두 번, 가운데 줄은 한 번 센다.`;
    return {
      branch: ["|x|+|y| ≤ k", "xy ≠ 0", "|x|+2|y| ≤ k"][form]!,
      form,
      slots: [k],
      answer: `$${n}$`,
      steps: [read, total],
    };
  },
  check(slots, form) {
    const k = int(slots[0]!);
    need(k >= 2);
    const inA = (x: number, y: number) =>
      form === 2
        ? Math.abs(x) + 2 * Math.abs(y) <= k
        : Math.abs(x) + Math.abs(y) <= k && (form === 0 || x * y !== 0);
    // 이 검사는 정수 순서쌍을 하나씩 대어 센다(줄마다의 공식을 쓰지 않는다)
    let n = 0;
    for (let x = -k; x <= k; x += 1)
      for (let y = -k; y <= k; y += 1) if (inA(x, y)) n += 1;
    need(n >= 10);
    // 첫 줄(x=0 · xy≠0 이면 x=1 · 2|y| 이면 y=0)의 개수가 해설에 있어야 한다
    let first = 0;
    for (let v = -k; v <= k; v += 1)
      if (form === 2 ? inA(v, 0) : inA(form === 1 ? 1 : 0, v)) first += 1;
    return res(n, first);
  },
});
