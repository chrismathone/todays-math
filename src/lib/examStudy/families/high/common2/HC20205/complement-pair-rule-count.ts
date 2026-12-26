/**
 * HC20205 T3 — U={1, …, n} 의 부분집합 X 가 «x∈X 이면 k−x∈Xᶜ» 를 만족시킬 때 X 의 개수(심화상 객관식 · 묶음 X2).
 *
 * 판단 셋이 얽힘(심화상): ① Xᶜ⊂U 이므로 k−x 가 U 밖이면 k−x∈Xᶜ 가 될 수 없어 x 는 X 에 들 수 없다 ② k 가 짝수이면 가운데
 * 원소 k/2 는 x∈X 이면 자기 자신이 Xᶜ 에 들어야 해 X 에 들 수 없다 ③ 두 원소가 모두 U 안인 짝 (x, k−x) 는 둘 다 X 에
 * 드는 것만 안 되어 짝마다 세 가지(넣지 않음 · 한쪽) — ①②가 고를 수 있는 원소를 줄이고 ③의 짝의 수를 정한다.
 * 설계 고침: «자유» 로 센 값은 오답으로만 둔다. 같은 문항: 짝의 수 · U 밖 짝의 수 · 가운데의 유무가 같은 것(x→n+1−x 로
 * 옮긴 k 와 2n+2−k 는 같은 문항).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { SUBSET_COUNT } from "./pre";
import { pickAt, span } from "./sets";

/** [n, k] */
type A = [number, number];
export function partsT3(n: number, k: number) {
  const U = span(1, n);
  const pairs = U.filter((x) => x < k - x && k - x <= n).length;
  const outside = U.filter((x) => k - x < 1 || k - x > n).length;
  const mid = k % 2 === 0 && k / 2 >= 1 && k / 2 <= n ? 1 : 0;
  return { pairs, outside, mid, value: 3 ** pairs };
}
/** 발문의 두 수로 U 의 부분집합을 모두 보아 «x∈X 이면 k−x∈Xᶜ» 인 것을 센다 */
export function solveT3(n: number, k: number) {
  need(n >= 1 && n <= 14);
  const U = span(1, n);
  let c = 0;
  for (let mask = 0; mask < 1 << n; mask += 1) {
    const X = U.filter((_, i) => mask & (1 << i));
    const inC = (y: number) => y >= 1 && y <= n && !X.includes(y);
    if (X.every((x) => inC(k - x))) c += 1;
  }
  return c;
}
export function wrongsT3(n: number, k: number): [number, string][] {
  const t = partsT3(n, k);
  const [p, o, m] = [t.pairs, t.outside, t.mid];
  return [
    [3 ** p * 2 ** o, "짝이 $U$ 밖인 원소를 넣어도 되는 것으로 보았다."],
    [3 ** p * 2 ** (o + m), "짝이 $U$ 밖인 원소와 가운데 원소를 넣어도 되는 것으로 보았다."],
    [2 ** p, "짝마다 꼭 하나를 넣어야 하는 것으로 보았다."],
    [4 ** p, "두 원소를 함께 넣어도 되는 것으로 보았다."],
    [3 ** p * 2 ** m, "가운데 원소를 넣어도 되는 것으로 보았다."],
    [3 ** (p + o), "짝이 $U$ 밖인 원소도 세 가지로 셌다."],
    [3 ** p - 1, "공집합을 뺐다."],
    [3 ** (p - 1), "두 원소가 모두 $U$에 속하는 짝을 하나 적게 셌다."],
    [2 ** (p + o), "짝마다 꼭 하나를 넣고, 짝이 $U$ 밖인 원소는 넣어도 되는 것으로 보았다."],
  ];
}

export const complementPairRuleCount = spec<A>({
  key: "complement-pair-rule-count",
  format: "객관식",
  difficulty: "심화상",
  title: "원소와 그 짝의 여집합 조건을 만족시키는 집합의 개수",
  ability: "reasoning",
  plan: "Xᶜ⊂U 로 짝이 U 밖인 원소와 가운데 원소는 X 에 들 수 없음을 보고, 두 원소가 U 안인 짝마다 둘 다 넣지만 않는 세 가지를 곱한다.",
  why: "«x∈X 이면 k−x∈Xᶜ» 는 짝이 U 안에 있고 X 밖이어야 한다는 뜻이다 — U 밖의 짝과 자기 자신이 짝인 원소는 넣을 수 없다.",
  concepts: [2, 6, 8],
  pre: [SUBSET_COUNT],
  bundle: "X2",
  prompt:
    "전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 부분집합 $X$가 «$x\\in X$이면 $@-x\\in X^{C}$이다.»를 만족시킬 때, 집합 $X$의 개수는?",
  args: [],
  more: {
    domain: "n 6 ~ 12, k 는 n+2 ~ 2n−2 (x→n+1−x 로 옮긴 2n+2−k 는 같은 문항이라 한쪽만)",
    when: "짝 · U 밖 짝이 하나 이상 · 오답 «자유» 가 정답과 다르다 · 수 하나를 1 키우면 개수가 달라진다.",
    branch: "가운데 원소가 없음 / 있음",
    load: "짝 여섯 이하",
    each: () => {
      const out: A[] = [];
      // k ≤ n+1 이면 n 을 바꾸어도 짝의 수가 그대로라 n 이 답을 정하지 않는다 — 그 거울인 n+2 ~ 2n−2 만 쓴다
      for (let n = 6; n <= 12; n += 1) for (let k = n + 2; k <= 2 * n - 2; k += 1) out.push([n, k]);
      const key = ([n, k]: A) => (n * 7 + k * 5) % 11;
      return out.sort((x, y) => key(x) - key(y));
    },
    test: (n, k) => {
      const t = partsT3(n, k);
      if (t.pairs < 2 || t.outside < 1) return "짝의 꼴";
      if (solveT3(n, k) !== t.value) return "셈이 어긋남";
      if (wrongsT3(n, k)[0][0] === t.value) return "잘못해도 같음";
      if (solveT3(n + 1, k) === t.value || solveT3(n, k + 1) === t.value) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, k) => {
      const t = partsT3(n, k);
      return `${t.pairs}:${t.outside}:${t.mid}`;
    },
    same: (n, k) => {
      const t = partsT3(n, k);
      return [`T3:${t.pairs}:${t.outside}:${t.mid}`];
    },
    // 묶음 X2 의 바탕(짝마다 고르기)만 하고 U 밖 짝을 자유로 본 답
    drop: (n, k) => wrongsT3(n, k)[0][0],
    audit: (n, k) => wrongsT3(n, k)[0][0] === partsT3(n, k).value && "U 밖 짝을 자유로 본 오답이 정답과 같다",
  },
  make(n, k) {
    const t = partsT3(n, k);
    const U = span(1, n);
    const pairs = U.filter((x) => x < k - x && k - x <= n).map((x) => `$(${x}, ${k - x})$`);
    const outside = U.filter((x) => k - x < 1 || k - x > n);
    return {
      branch: t.mid ? "가운데 원소가 있음" : "가운데 원소가 없음",
      slots: [n, k],
      answer: `$${t.value}$`,
      wrong: pickAt(wrongsT3(n, k), t.value, n + k * 2),
      steps: [
        `$X^{C}\\subset U$이므로 $x\\in X$이면 $${k}-x$는 $U$의 원소이면서 $X$에 속하지 않아야 한다.`,
        `$${k}-x$가 $U$에 속하지 않는 ${outside.map((x) => `$${x}$`).join(", ")}는 $X$에 속할 수 없다.${t.mid ? ` 또 $x=${k / 2}$이면 $${k}-x=${k / 2}$가 $X^{C}$에 속해야 하므로 $${k / 2}$도 $X$에 속할 수 없다.` : ""}`,
        `두 원소가 모두 $U$에 속하는 짝 ${pairs.join(", ")}에서는 두 원소를 함께 넣을 수만 없으므로 짝마다 넣지 않거나 한쪽만 넣는 $3$가지이다.`,
        `따라서 $X$의 개수는 $3^{${t.pairs}}=${t.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [n, k] = slots.map(int);
    return res(solveT3(n, k));
  },
});
