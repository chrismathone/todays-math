/**
 * HC20203 M2 — A⊂X⊂B, n(X)=k 이고 X 의 모든 원소의 합이 짝수인 X 의 개수(심화중 객관식 · 묶음 S3).
 * A 의 원소는 반드시 넣으므로 B 에만 있는 원소에서 k−n(A) 개를 고르고, A 의 원소의 합의 홀짝에 따라 고른 원소 가운데
 * 홀수의 개수가 짝수(또는 홀수)여야 한다 — 홀수의 개수로 경우를 나누어 조합으로 센다.
 *
 * 같은 문항: 원소의 값을 바꾸어도 홀짝의 개수가 같은 것 — 열쇠는 «남은 홀수 · 남은 짝수 · 고를 수 · A 의 합의 홀짝».
 */
import { int, need, range, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { COMBINATION, COMBINATION_IF } from "./pre";
import { choose, listMath, rosterTex, span, sum } from "./sets";

/** [n(B={1, …, n}), A 의 원소(«2,5» 꼴), k] */
type A = [number, string, number];
const els = (s: string) => s.split(",").map(Number);
function partsM2(n: number, sa: string, k: number) {
  const a = els(sa);
  const rest = span(1, n).filter((x) => !a.includes(x));
  const odd = rest.filter((x) => x % 2).length;
  const even = rest.length - odd;
  const pick = k - a.length;
  const aOdd = sum(a) % 2;
  // 고른 홀수의 개수 j 의 홀짝이 aOdd 와 같아야 전체 합이 짝수
  const js = span(0, pick).filter((j) => j % 2 === aOdd && j <= odd && pick - j <= even);
  const terms = js.map((j) => choose(odd, j) * choose(even, pick - j));
  return { a, rest, odd, even, pick, aOdd, js, terms, total: sum(terms) };
}
function wrongM2(n: number, sa: string, k: number): Wrong[] {
  const p = partsM2(n, sa, k);
  const other = span(0, p.pick).filter((j) => j % 2 !== p.aOdd).map((j) => choose(p.odd, j) * choose(p.even, p.pick - j));
  const list: Wrong[] = [
    [choose(p.rest.length, p.pick), "원소의 합이 짝수라는 조건을 보지 않고 남은 원소에서 고르기만 했다."],
    [sum(other), p.aOdd ? `$A$의 원소의 합이 홀수임을 보지 않고, 고른 원소의 합이 짝수가 되게 셌다.` : `$A$의 원소의 합이 짝수인데 고른 원소의 합이 홀수가 되게 셌다.`],
    ...(p.terms.length > 1
      ? [[p.terms[0], `고른 원소 가운데 홀수가 $${p.js[0]}$개인 경우만 셌다.`] as Wrong, [p.terms.at(-1)!, `고른 원소 가운데 홀수가 $${p.js.at(-1)}$개인 경우만 셌다.`] as Wrong]
      : []),
    [choose(n, k), "$A\\subset X$를 보지 않고 $B$에서 원소 $" + k + "$개를 고르기만 했다."],
  ];
  const out: Wrong[] = [];
  for (const w of list) if (w[0] !== p.total && Number(w[0]) > 0 && !out.some((o) => o[0] === w[0])) out.push(w);
  return out.slice(0, 4);
}
const PLAN: readonly A[] = [
  [7, "1,4", 4],
  [8, "2,6", 5],
  [8, "3", 4],
  [8, "1,2,5", 5],
  [9, "2", 4],
  [9, "1,6", 5],
  [8, "3,5", 4],
  [9, "4,7", 5],
  [7, "2,4", 5],
  [10, "1,3,8", 6],
  [9, "5", 5],
  [9, "2,9", 5],
  [8, "4", 5],
  [10, "6", 4],
];

export const sandwichWithSize = spec<A>({
  key: "sandwich-with-size",
  format: "객관식",
  difficulty: "심화중",
  title: "원소의 개수와 합의 홀짝이 정해진 끼인 집합의 개수",
  ability: "reasoning",
  plan: "A 의 원소는 넣고 남은 원소에서 골라야 할 개수를 정한 뒤, A 의 합의 홀짝에 맞게 고른 원소 가운데 홀수의 개수로 경우를 나누어 조합으로 센다.",
  why: "포함관계로 고를 원소와 고를 수를 정하고, 합의 홀짝을 홀수의 개수로 바꾸어 경우를 나누어야 한다.",
  concepts: [1, 6, 7],
  pre: [COMBINATION, COMBINATION_IF],
  bundle: "S3",
  prompt:
    "두 집합 $A=\\{@\\}$, $B=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$에 대하여 $A\\subset X\\subset B$, $n(X)=@$이고 $X$의 모든 원소의 합이 짝수인 집합 $X$의 개수는?",
  args: [],
  more: {
    domain: "B 는 7 ~ 10 이하의 자연수, A 는 원소 하나 ~ 셋, 고를 수 둘 ~ 넷",
    when: "홀수의 개수의 경우가 둘 이상. 오답 넷이 서로 다르다.",
    branch: "A 의 원소의 합이 짝수 / 홀수",
    load: "조합의 곱 셋 이하",
    each: () => PLAN,
    test: (n, sa, k) => {
      const p = partsM2(n, sa, k);
      if (p.pick < 2 || p.pick > 4) return "고를 수";
      if (p.terms.length < 2) return "경우가 하나";
      // 홀짝을 거꾸로 본 풀이(반대쪽 경우를 센 수)가 정답과 같으면 홀짝의 판단이 답에 드러나지 않는다
      const other = span(0, p.pick).filter((j) => j % 2 !== p.aOdd).map((j) => choose(p.odd, j) * choose(p.even, p.pick - j));
      if (sum(other) === p.total) return "홀짝을 거꾸로 보아도 같음";
      // 수 하나를 바꾸면 개수가 달라져야 한다(답에 닿지 않는 수가 없다)
      const near = [
        partsM2(n, sa, k + 1),
        partsM2(n + 1, sa, k),
        ...p.a.map((x, i) => p.a.map((y, j) => (i === j ? y + 1 : y))).filter((b) => new Set(b).size === b.length && b.every((y) => y <= n)).map((b) => partsM2(n, b.join(", "), k)),
      ];
      if (near.some((q) => q.total === p.total)) return "수 하나를 바꾸어도 같은 개수";
      return wrongM2(n, sa, k).length < 4 && "오답이 모자람";
    },
    count: 10,
    twin: (n, sa, k) => {
      const p = partsM2(n, sa, k);
      return `${p.odd}:${p.even}:${p.pick}:${p.aOdd}`;
    },
    same: (n, sa, k) => {
      const p = partsM2(n, sa, k);
      return [`S3:size:${p.odd}:${p.even}:${p.pick}:${p.aOdd}`];
    },
    // 묶음 S3 의 바탕(고정 원소를 덜고 고른다)만 — 홀짝으로 나누지 않은 수
    drop: (n, sa, k) => {
      const p = partsM2(n, sa, k);
      return choose(p.rest.length, p.pick);
    },
    audit: (n, sa, k) => wrongM2(n, sa, k).some(([v]) => v === partsM2(n, sa, k).total) && "오답이 정답과 같다",
  },
  make(n, sa, k) {
    const p = partsM2(n, sa, k);
    const c = (m: number, j: number) => (j === 0 ? "1" : `{}_{${m}}\\mathrm{C}_{${j}}`);
    const odds = p.rest.filter((x) => x % 2);
    const evens = p.rest.filter((x) => x % 2 === 0);
    return {
      branch: p.aOdd ? "A 의 원소의 합이 홀수" : "A 의 원소의 합이 짝수",
      slots: [p.a.join(", "), n, k],
      answer: `$${p.total}$`,
      wrong: wrongM2(n, sa, k),
      steps: [
        `$B=${rosterTex(span(1, n))}$이고 $X$는 ${listMath(p.a)}를 반드시 가지므로, $B$에만 있는 원소 가운데 $${k}-${p.a.length}=${p.pick}$개를 더 고른다. 남은 원소에서 홀수는 ${listMath(odds)}의 $${p.odd}$개, 짝수는 ${listMath(evens)}의 $${p.even}$개이다.`,
        `$A$의 원소의 합은 $${sum(p.a)}$로 ${p.aOdd ? "홀수" : "짝수"}이므로, 고른 원소의 합이 ${p.aOdd ? "홀수" : "짝수"}여야 하고 고른 원소 가운데 홀수의 개수는 ${p.aOdd ? "홀수" : "짝수"}이다.`,
        p.js
          .map((j, i) => `홀수 $${j}$개, 짝수 $${p.pick - j}$개를 고르는 경우는 $${c(p.odd, j)}\\times ${c(p.even, p.pick - j)}=${p.terms[i]}$가지`)
          .join(", ") + "이다.",
        `따라서 구하는 개수는 $${p.terms.join("+")}=${p.total}$이다.`,
      ],
    };
  },
  check(slots) {
    const a = slots[0].split(",").map((t) => int(t.trim()));
    const [n, k] = [int(slots[1]), int(slots[2])];
    need(a.every((x) => x >= 1 && x <= n) && n <= 12);
    let total = 0;
    for (let mask = 0; mask < 1 << n; mask += 1) {
      const x = range(1, n).filter((v) => mask & (1 << (v - 1)));
      if (x.length === k && a.every((v) => x.includes(v)) && x.reduce((s, v) => s + v, 0) % 2 === 0) total += 1;
    }
    return res(total, [k - a.length, a.reduce((s, v) => s + v, 0)]);
  },
});
