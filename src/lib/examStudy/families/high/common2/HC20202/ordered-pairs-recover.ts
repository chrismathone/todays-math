/**
 * HC20202 T4 — A_k = {(x, y) ∣ px + qy ≤ k, x, y 는 자연수} 의 원소가 m 개가 되도록 하는 자연수 k 의 최댓값
 * (심화상 단답형 · 묶음 O).
 *
 * px + qy 의 값을 순서쌍마다 작은 것부터 늘어놓으면(같은 값도 순서쌍마다 따로) n(A_k) = m ⇔ v_m ≤ k < v_{m+1}.
 * 묶음 O 의 결정적인 판단: 합이 같아도 순서쌍이 다르면 다른 원소다 — 같은 합을 한 번만 세면 다른 답(`drop`).
 * 고른 조건마다 앞의 m + 1 개 안에 같은 합이 있다. x 와 y 를 바꾸면 같은 문항이라 p ≤ q 만 둔다.
 * A6(주어진 k 에서 세기) · M4(매개변수의 순서쌍)와 달리 개수에서 k 를 되찾는다.
 *
 * 재검토 HC20202a(붙임 2 의 25): 265(2x + 5y, 10개 → 17)와 273(2x + 3y, 12개 → 14)은 A6 의 115 · 110 과 같은 식과 수를 거꾸로
 * 물어 서로 답을 알려 주었다 — 3x + 4y(11개) · 3x + 5y(13개)로 바꾼다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { LINEAR_INEQ } from "./pre";

/** [p, q, m] */
type A = [number, number, number];
export function partsT4(p: number, q: number, m: number) {
  const list: { x: number; y: number; v: number }[] = [];
  for (let x = 1; x <= 40; x += 1)
    for (let y = 1; y <= 40; y += 1) list.push({ x, y, v: p * x + q * y });
  list.sort((a, b) => a.v - b.v || a.x - b.x);
  const vm = list[m - 1]!.v;
  const vn = list[m]!.v;
  // 같은 합을 한 번만 센 경우: 서로 다른 합의 m 번째와 m + 1 번째
  const distinct = [...new Set(list.map((e) => e.v))];
  const dropAnswer = distinct[m]! - 1;
  return {
    list: list.slice(0, m + 1),
    vm,
    vn,
    answer: vn - 1,
    dropAnswer,
    tie: distinct.indexOf(vn) < m,
  };
}

export const orderedPairsRecover = spec<A>({
  key: "ordered-pairs-recover",
  format: "단답형",
  difficulty: "심화상",
  title: "순서쌍의 집합의 원소의 개수가 주어질 때 범위의 최댓값",
  ability: "problem_solving",
  plan: "px+qy 의 값을 순서쌍마다 작은 것부터 늘어놓고, m 번째와 m+1 번째 값 사이에 k 가 있어야 함을 쓴다.",
  why: "같은 합을 갖는 순서쌍을 따로 세어 차례를 정하고, n(A_k)=m 이 되는 k 의 범위의 끝을 판단해야 한다.",
  concepts: [3],
  pre: [LINEAR_INEQ],
  bundle: "O",
  prompt:
    "자연수 $k$에 대하여 집합 $A_k=\\{(x, y)\\mid @x+@y\\le k,\\ x, y\\text{는 자연수}\\}$의 원소가 $@$개가 되도록 하는 $k$의 최댓값을 구하시오.",
  args: [],
  more: {
    domain: "2 ≤ p ≤ q ≤ 6, m 4 ~ 13",
    when: "m 번째와 m + 1 번째 값이 다르고, 앞의 m + 1 개 안에 같은 합이 있다.",
    branch: "q 가 p 의 배수 / 아님",
    load: "순서쌍 열셋 이하",
    // 열 문항을 적어 둔다 — 265 · 273 은 A6 과 겹치지 않는 식으로 바꾼 것
    each: () => [
      [3, 4, 11],
      [2, 2, 6],
      [2, 3, 7],
      [2, 2, 10],
      [2, 3, 8],
      [2, 4, 4],
      [2, 3, 10],
      [2, 4, 6],
      [3, 5, 13],
      [2, 4, 9],
    ],
    test: (p, q, m) => {
      const t = partsT4(p, q, m);
      return (
        (t.vm === t.vn && "원소가 m 개인 k 가 없음") ||
        (!t.tie && "같은 합이 없음") ||
        (t.dropAnswer === t.answer && "같은 합을 한 번만 세도 같음") ||
        ([p, q, m].includes(t.answer) && "답이 발문에 있음")
      );
    },
    count: 10,
    twin: (p, q, m) => `${p},${q},${m}`,
    drop: (p, q, m) => `$${partsT4(p, q, m).dropAnswer}$`,
  },
  make(p, q, m) {
    const t = partsT4(p, q, m);
    const shown = t.list
      .map((e) => `(${e.x}, ${e.y})\\colon ${e.v}`)
      .join(",\\ ");
    return {
      branch: q % p === 0 ? "q 가 p 의 배수" : "q 가 p 의 배수가 아님",
      slots: [p, q, m],
      answer: `$${t.answer}$`,
      steps: [
        `순서쌍 $(x, y)$마다 $${p}x+${q}y$의 값을 작은 것부터 적으면 $${shown}$이다. 합이 같아도 순서쌍이 다르면 다른 원소이므로 따로 센다.`,
        `$${m}$번째 값은 $${t.vm}$, $${m + 1}$번째 값은 $${t.vn}$이므로 $n(A_k)=${m}$이려면 $${t.vm}\\le k<${t.vn}$이어야 한다.`,
        `따라서 $k$의 최댓값은 $${t.vn}-1=${t.answer}$이다.`,
      ],
    };
  },
  check(slots) {
    const [p, q, m] = slots.map(int) as [number, number, number];
    need(p > 0 && q > 0 && m > 0);
    // 이 검사는 k 를 하나씩 늘리며 순서쌍을 직접 센다
    let best = -1;
    let first = -1;
    for (let k = 1; k <= 300; k += 1) {
      let n = 0;
      for (let x = 1; p * x < k; x += 1)
        for (let y = 1; p * x + q * y <= k; y += 1) n += 1;
      if (n === m) {
        best = k;
        if (first < 0) first = k;
      }
    }
    need(best > 0);
    return res(best, [first], [best + 1]);
  },
});
