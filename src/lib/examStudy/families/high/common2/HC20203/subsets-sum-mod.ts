/**
 * HC20203 T2 — {1, …, n} 의 부분집합 가운데 원소가 셋이고 원소의 합이 m 의 배수(m 은 3 · 4)인 것의 개수(심화상 단답형 ·
 * 묶음 S2 «조합»). 원소를 m 으로 나눈 나머지로 무리를 나누고, 세 나머지의 합이 m 의 배수인 조합마다 무리에서 고르는
 * 수를 곱해 더한다 — 같은 나머지를 여럿 고르는 경우와 서로 다른 나머지를 고르는 경우가 얽힌다.
 *
 * 같은 문항: n · m 이 같은 것.
 * 묶음 S2 의 바탕(원소 셋을 고른다)만 쓴 수 ₙC₃ 와, 같은 나머지만 · 서로 다른 나머지만 센 수는 정답과 다르다(`test`).
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { COMBINATION, PRODUCT_RULE, SUM_RULE } from "./pre";
import { choose, listMath, span, sum } from "./sets";

/** [n, m] */
type A = [number, number];
export function partsT2(n: number, m: number) {
  const groups = span(0, m - 1).map((r) => span(1, n).filter((x) => x % m === r));
  const combos: { res: number[]; count: number }[] = [];
  for (let a = 0; a < m; a += 1)
    for (let b = a; b < m; b += 1)
      for (let c = b; c < m; c += 1) {
        if ((a + b + c) % m) continue;
        const res = [a, b, c];
        const count = [...new Set(res)].reduce((p, r) => p * choose(groups[r].length, res.filter((x) => x === r).length), 1);
        if (count) combos.push({ res, count });
      }
  return { groups, combos, total: sum(combos.map((x) => x.count)) };
}
const c = (m: number, j: number) => (j === 1 ? `${m}` : `{}_{${m}}\\mathrm{C}_{${j}}`);

export const subsetsSumMod = spec<A>({
  key: "subsets-sum-mod",
  format: "단답형",
  difficulty: "심화상",
  title: "원소의 합이 m 의 배수인 세 원소 부분집합의 개수",
  ability: "reasoning",
  plan: "원소를 m 으로 나눈 나머지로 무리를 나누고, 세 나머지의 합이 m 의 배수인 조합을 모두 찾아 조합마다 무리에서 고르는 수를 곱해 더한다.",
  why: "합의 조건을 나머지의 조합으로 바꾸고, 같은 무리에서 여럿 고르는 경우와 다른 무리에서 하나씩 고르는 경우를 빠짐없이 나누어 곱하고 더해야 한다.",
  concepts: [1, 6],
  pre: [COMBINATION, PRODUCT_RULE, SUM_RULE],
  bundle: "S2",
  prompt:
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 부분집합 가운데 원소의 개수가 $3$이고 원소의 합이 $@$의 배수인 집합의 개수를 구하시오.",
  args: [],
  more: {
    domain: "n 은 6 ~ 12, m 은 3 · 4",
    when: "나머지의 조합이 셋 이상이고, 같은 나머지만 · 서로 다른 나머지만 센 수와 ₙC₃ 이 정답과 다르다. n 이나 m 을 하나 바꾸면 개수가 달라진다.",
    branch: "3 의 배수 / 4 의 배수",
    load: "나머지 조합 다섯 이하",
    each: () => {
      const out: A[] = [];
      for (const m of [3, 4]) for (let n = 6; n <= 12; n += 1) out.push([n, m]);
      return out;
    },
    test: (n, m) => {
      const p = partsT2(n, m);
      if (p.combos.length < 3) return "조합이 적음";
      const same = sum(p.combos.filter((x) => new Set(x.res).size === 1).map((x) => x.count));
      const diff = sum(p.combos.filter((x) => new Set(x.res).size === 3).map((x) => x.count));
      if ([same, diff, choose(n, 3)].includes(p.total)) return "한쪽만 세어도 같음";
      if ([partsT2(n + 1, m).total, partsT2(n, m + 1).total].includes(p.total)) return "수 하나를 바꾸어도 같음";
      return false;
    },
    count: 10,
    twin: (n, m) => `${n}:${m}`,
    same: (n, m) => [`S2:mod:${n}:${m}`],
    // 묶음 S2 의 바탕(원소 셋을 고른다)만 — 합의 조건을 보지 않은 수
    drop: (n) => choose(n, 3),
  },
  make(n, m) {
    const p = partsT2(n, m);
    const groupText = p.groups.map((g, r) => `나머지가 $${r}$인 것은 ${listMath(g)}의 $${g.length}$개`).join(", ");
    const comboText = p.combos
      .map(({ res, count }) => {
        const parts = [...new Set(res)].map((r) => c(p.groups[r].length, res.filter((x) => x === r).length));
        return `나머지가 $${res.join(", ")}$인 것은 $${parts.join("\\times ")}=${count}$개`;
      })
      .join(", ");
    return {
      branch: m === 3 ? "3 의 배수" : "4 의 배수",
      slots: [n, m],
      answer: `$${p.total}$`,
      steps: [
        `$A$의 원소를 $${m}$으로 나눈 나머지로 나누면 ${groupText}이다.`,
        `세 원소의 합이 $${m}$의 배수이려면 세 나머지의 합이 $${m}$의 배수여야 하므로, 나머지의 조합은 ${p.combos.map(({ res }) => `$(${res.join(", ")})$`).join(", ")}이다.`,
        `${comboText}이다.`,
        `따라서 구하는 개수는 $${p.combos.map((x) => x.count).join("+")}=${p.total}$이다.`,
      ],
    };
  },
  check(slots) {
    const [n, m] = slots.map(int);
    need(n >= 3 && n <= 15 && m >= 2);
    // 원소 셋을 모두 골라 본다
    let total = 0;
    for (const a of range(1, n))
      for (const b of range(a + 1, n))
        for (const d of range(b + 1, n)) if ((a + b + d) % m === 0) total += 1;
    const sizes = range(0, m - 1).map((r) => range(1, n).filter((x) => x % m === r).length);
    return res(total, sizes);
  },
});
