/**
 * HC20203 H5 — {x ∣ x²−ax+c=0} ⊂ B (원소 셋) 인 정수 a 의 개수(심화하 단답형 · 묶음 Q «판별식과 원소»). 해의 집합은
 * 공집합(판별식이 음수) · 원소 하나(중근) · 원소 둘이 될 수 있고, 공집합도 부분집합이다. 경우마다 a 를 따로 센다.
 *
 * B 는 «중근이 될 수 있는 수 d(d²=c)»와 «곱이 c 인 두 수 m, n» — 이 셋은 모두 답에 닿는다(하나를 바꾸면 개수가
 * 달라진다 · `test`). 넷째 원소 e 는 c 의 약수이지만 짝 c/e 가 B 에 없다 — «한 근만 B 에 들면 된다»고 잘못 보면
 * a=e+c/e 를 하나 더 세어 답이 달라진다(검토 지적: 원소마다 짝이 B 에 있으면 그 잘못도 정답이 나왔다).
 * 같은 문항: x 를 −x 로 바꾼 것(a 와 원소의 부호가 함께 바뀜) — 열쇠는 부호를 맞춘 B.
 * 흔한 잘못(공집합을 빠뜨림 · 판별식이 0 인 것까지 공집합으로 셈 · 중근을 빠뜨림)은 모두 다른 개수가 된다(`test`).
 */
import { E, int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { DISCRIMINANT } from "./pre";

/** [k(c=k²), d 의 부호, m, n(0<m<n, mn=k²), e(n<e, e 는 c 의 약수 · 짝 c/e 는 B 에 없음)] */
type A = [number, number, number, number, number];
const roots = (a: number, c: number) => {
  const d = a * a - 4 * c;
  if (d < 0) return [];
  const r = Math.sqrt(d);
  return [...new Set([(a - r) / 2, (a + r) / 2])];
};
/** B 는 수의 차례 — e 가 가장 크므로 늘 마지막(넷째 원소) */
const setB = (k: number, sg: number, m: number, n: number, e: number) => [...[sg * k, m, n].sort((x, y) => x - y), e];
export function partsH5(b: readonly number[], c: number) {
  const lim = Math.ceil(2 * Math.sqrt(Math.abs(c))) + 2 * b.reduce((s, v) => s + Math.abs(v), 0) + 2;
  const all = range(-lim, lim);
  const ok = all.filter((a) => roots(a, c).every((x) => b.includes(x)));
  const empty = ok.filter((a) => a * a < 4 * c);
  const double = ok.filter((a) => a * a === 4 * c);
  const pair = ok.filter((a) => a * a > 4 * c);
  const dZero = all.filter((a) => a * a === 4 * c);
  return { ok, empty, double, pair, dZero };
}
export function slipsH5(b: readonly number[], c: number) {
  const p = partsH5(b, c);
  return {
    "공집합을 빠뜨림": p.ok.length - p.empty.length,
    "판별식이 0 인 것까지 공집합으로 셈": p.empty.length + p.dZero.length + p.pair.length,
    "중근을 빠뜨림": p.ok.length - p.double.length,
    "근이 둘인 것만 셈": p.pair.length,
    // 두 근 가운데 하나만 B 에 들면 된다고 봄 — 짝이 B 에 없는 원소 e 가 a=e+c/e 를 하나 더한다
    "한 근만 들면 된다고 봄": range(-200, 200).filter((a) => {
      const xs = roots(a, c);
      return !xs.length || xs.some((x) => b.includes(x));
    }).length,
  };
}
const keyB = (b: readonly number[]) => {
  const neg = b.map((v) => -v).sort((x, y) => x - y);
  const [s, t] = [b.join(","), neg.join(",")];
  return s < t ? s : t;
};

export const rootsSubsetOfPair = spec<A>({
  key: "roots-subset-of-pair",
  format: "단답형",
  difficulty: "심화하",
  title: "해의 집합이 주어진 집합의 부분집합이 될 조건",
  ability: "reasoning",
  plan: "해의 집합이 공집합 · 원소 하나 · 원소 둘인 경우로 나누고, 공집합도 부분집합임을 써서 경우마다 a 를 센다.",
  why: "해의 집합의 꼴을 판별식으로 나누고, 공집합인 경우와 중근 · 두 근이 주어진 집합의 원소인 경우를 각각 따져야 한다.",
  concepts: [1, 5, 8],
  pre: [DISCRIMINANT],
  bundle: "Q",
  signed: true,
  prompt:
    "두 집합 $A=\\{x\\mid x^2-ax+@=0,\\ x\\text{는 실수}\\}$, $B=\\{@, @, @, @\\}$에 대하여 $A\\subset B$가 되도록 하는 정수 $a$의 개수를 구하시오.",
  args: [],
  idle: {
    slots: [4],
    why: "B 의 넷째 원소는 «한 근만 B 에 들면 된다»는 잘못을 가르는 원소다 — 짝 c/e 가 B 에 없으면 어느 약수든 정답은 같고, 그 잘못의 답만 하나 커진다.",
  },
  more: {
    domain: "k 는 3 ~ 8(c=k²), 중근 ±k, 곱이 k² 인 두 양의 정수(32 이하), 그보다 큰 c 의 약수 e(짝은 B 에 없음)",
    when: "A=∅ 인 정수 a 가 있고, 중근 · 두 근인 경우가 하나씩. B 의 앞 세 원소를 하나 바꾸면 개수가 달라진다. «한 근만 들면 된다»를 비롯한 흔한 잘못마다 개수가 정답과 다르다.",
    branch: "중근이 양수 / 중근이 음수",
    load: "판별식 하나와 정수 a 스물다섯 개 이하",
    each: () => {
      const out: A[] = [];
      for (let k = 3; k <= 8; k += 1)
        for (let m = 1; m < k; m += 1) {
          if ((k * k) % m) continue;
          const n = (k * k) / m;
          if (n > 32) continue;
          for (let e = n + 1; e <= k * k; e += 1) {
            if ((k * k) % e) continue;
            const mate = (k * k) / e;
            for (const sg of [1, -1]) if (![sg * k, m, n].includes(mate)) out.push([k, sg, m, n, e]);
          }
        }
      return out;
    },
    test: (k, sg, m, n, e) => {
      const c = k * k;
      const b = setB(k, sg, m, n, e);
      const p = partsH5(b, c);
      if (!p.empty.length) return "공집합인 경우가 없음";
      if (!p.double.length || !p.pair.length) return "중근 · 두 근 가운데 빠진 경우";
      if (p.ok.length > 25) return "개수가 많음";
      if (e > 40) return "수가 큼";
      // B 의 앞 세 원소를 하나 바꾸면 개수가 달라져야 한다(쓸모없는 조건이 없다)
      for (let i = 0; i < 3; i += 1) {
        // 변조는 절댓값을 1 늘린다(음수는 1 줄인다)
        for (const step of [1, -1]) {
          const b2 = b.map((v, j) => (i === j ? v + step : v));
          if (new Set(b2).size === 4 && partsH5(b2, c).ok.length === p.ok.length) return "답에 닿지 않는 원소";
        }
      }
      return Object.entries(slipsH5(b, c)).find(([, v]) => v === p.ok.length)?.[0] ?? false;
    },
    count: 10,
    // 넷째 원소만 다른 것은 같은 문항 — 앞 세 원소로 가른다
    twin: (k, sg, m, n) => keyB([sg * k, m, n].sort((x, y) => x - y)),
    same: (k, sg, m, n) => [`Q:triple:${keyB([sg * k, m, n].sort((x, y) => x - y))}`],
    // 묶음 Q 의 바탕(근이 원소)만 — 공집합을 빠뜨린 개수
    drop: (k, sg, m, n, e) => slipsH5(setB(k, sg, m, n, e), k * k)["공집합을 빠뜨림"],
  },
  make(k, sg, m, n, e) {
    const c = k * k;
    const b = setB(k, sg, m, n, e);
    const p = partsH5(b, c);
    const d = sg * k;
    return {
      branch: sg > 0 ? "중근이 양수" : "중근이 음수",
      slots: [c, ...b],
      answer: `$${p.ok.length}$`,
      steps: [
        `$A\\subset B$이려면 $A$는 공집합이거나 원소가 모두 $B$에 드는 집합이다.`,
        `$A=\\varnothing$인 것은 판별식 $a^2-${4 * c}<0$일 때이므로 $${-2 * k + 1}\\le a\\le ${2 * k - 1}$인 정수 $${p.empty.length}$개이다.`,
        `판별식이 $0$이면 $a=${-2 * k}$ 또는 $a=${2 * k}$이고, 중근은 $\\dfrac{a}{2}$이다. 중근 $${d}$는 $B$의 원소이고 $${-d}$는 아니므로 $a=${2 * d}$의 $1$개이다.`,
        `서로 다른 두 근이 모두 $B$의 원소이면 두 근의 곱이 $${c}$이므로 두 근은 $${m}$, $${n}$이다. $${e}$는 곱이 $${c}$가 되는 짝 $${c / e}$가 $B$에 없으므로 근이 될 수 없다. 이때 $a$는 두 근의 합 $${m + n}$의 $1$개이다.`,
        `따라서 구하는 정수 $a$의 개수는 $${p.empty.length}+1+1=${p.ok.length}$이다.`,
      ],
    };
  },
  check(slots) {
    const [c, ...b] = slots.map(int);
    need(new Set(b).size === 4 && c > 0);
    // 정수 a 마다 해를 직접 구해 본다(근의 공식으로 실근을 모두)
    const ok = range(-80, 80).filter((a) => {
      const disc = a * a - 4 * c;
      if (disc < 0) return true;
      const xs = [(a - Math.sqrt(disc)) / 2, (a + Math.sqrt(disc)) / 2];
      return xs.every((x) => b.some((v) => Math.abs(x - v) < 1e-9));
    });
    const empty = range(-80, 80).filter((a) => a * a < 4 * c).length;
    // 판별식의 식 그대로 — 상수항을 바꾼 발문을 잡는다
    return res(ok.length, [E(`a^2-${4 * c}`), empty, ok.length]);
  },
});
