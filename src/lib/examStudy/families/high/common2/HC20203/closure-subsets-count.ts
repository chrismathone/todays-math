/**
 * HC20203 M5 — U={1, …, n} 의 공집합이 아닌 부분집합 X 가운데 «x∈X 이면 k−x∈X» 인 것의 개수(심화중 객관식 · 묶음 C).
 * x 와 k−x 는 함께 들어가거나 함께 빠지므로 짝 하나가 덩어리 하나이고, k/2 는 스스로 짝이다. k−x 가 U 에 없는 x 는
 * 넣을 수 없다. 덩어리 b 개를 넣거나 넣지 않아 2^b, 공집합을 빼 2^b−1.
 *
 * 같은 문항: 덩어리 수 · 스스로 짝 · 넣을 수 없는 원소의 수가 같은 것 — 열쇠는 그 셋.
 * 오답은 저마다 한 가지 잘못을 끝까지 따라간 값이다(`wrongM5`).
 */
import { int, need, range, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { pickFour } from "./sets";

/** [n, k] */
type A = [number, number];
export function partsM5(n: number, k: number) {
  const pairs: [number, number][] = [];
  let self = 0;
  const banned: number[] = [];
  for (let x = 1; x <= n; x += 1) {
    const y = k - x;
    if (y < 1 || y > n) banned.push(x);
    else if (y === x) self = x;
    else if (x < y) pairs.push([x, y]);
  }
  const b = pairs.length + (self ? 1 : 0);
  return { pairs, self, banned, b, value: 2 ** b - 1 };
}
function wrongM5(n: number, k: number): Wrong[] {
  const p = partsM5(n, k);
  const list: Wrong[] = [
    [2 ** p.b, "조건을 만족시키는 집합을 바르게 셌으나 공집합을 빼지 않았다."],
    [3 ** p.pairs.length * 2 ** (p.self ? 1 : 0) - 1, "작은 쪽이 들어 있으면 큰 쪽도 넣어야 한다고만 보아, 큰 쪽만 넣는 경우도 셌다."],
    [2 ** (2 * p.pairs.length + (p.self ? 1 : 0)) - 1, "짝으로 묶지 않고 짝이 있는 원소를 하나씩 넣거나 넣지 않았다."],
    ...(p.banned.length ? [[2 ** (p.b + p.banned.length) - 1, `$${k}-x$가 $U$에 없는 원소도 마음대로 넣거나 넣지 않았다.`] as Wrong] : []),
    ...(p.self ? [[2 ** (p.b - 1) - 1, `$${p.self}$는 짝이 없다고 보아 넣지 않았다.`] as Wrong] : []),
    [p.b, "덩어리 하나로만 된 집합만 세었다."],
    [2 ** p.b - 2, "공집합과 함께 덩어리를 모두 넣은 집합도 뺐다."],
  ];
  const out: Wrong[] = [];
  for (const w of list) if (w[0] !== p.value && Number(w[0]) > 0 && !out.some((o) => o[0] === w[0])) out.push(w);
  return out;
}

export const closureSubsetsCount = spec<A>({
  key: "closure-subsets-count",
  format: "객관식",
  difficulty: "심화중",
  title: "«x 가 있으면 k−x 도 있는» 부분집합의 개수",
  ability: "reasoning",
  plan: "x 와 k−x 를 짝지어 덩어리로 묶고, 스스로 짝인 원소와 짝이 U 밖에 있어 넣을 수 없는 원소를 가린 뒤, 덩어리마다 넣거나 넣지 않는다.",
  why: "조건을 «짝이 함께 움직인다»로 바꾸고, 짝이 U 밖에 있는 원소 · 스스로 짝인 원소 · 공집합을 함께 따져야 한다.",
  concepts: [1, 6, 7],
  pre: [],
  bundle: "C",
  prompt:
    "집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 공집합이 아닌 부분집합 $X$ 가운데, $x\\in X$이면 $@-x\\in X$를 만족시키는 집합 $X$의 개수는?",
  args: [],
  more: {
    domain: "n 은 5 ~ 12, k 는 4 ~ 2n",
    when: "덩어리가 둘 ~ 다섯이고 넣을 수 없는 원소나 스스로 짝인 원소가 있다. 오답 넷이 서로 다르다. n 이나 k 를 하나 바꾸면 덩어리 · 넣을 수 없는 원소의 수가 달라진다.",
    branch: "넣을 수 없는 원소가 있음 / 없음",
    load: "덩어리 다섯 이하",
    each: () => {
      const out: A[] = [];
      for (let n = 5; n <= 12; n += 1) for (let k = 4; k <= 2 * n; k += 1) out.push([n, k]);
      return out;
    },
    test: (n, k) => {
      const p = partsM5(n, k);
      if (p.b < 2 || p.b > 5) return "덩어리 수";
      if (!p.banned.length && !p.self) return "넣을 수 없는 원소 · 스스로 짝이 없음";
      if (wrongM5(n, k).length < 4) return "오답이 모자람";
      if ([partsM5(n + 1, k), partsM5(n, k + 1)].some((q) => q.value === p.value)) return "수 하나를 바꾸어도 개수가 같음";
      return false;
    },
    count: 10,
    twin: (n, k) => {
      const p = partsM5(n, k);
      // 넣을 수 없는 원소를 빼면 남은 집합은 평행이동으로 같다 — 그 수만 다른 것은 같은 문항
      return `${p.pairs.length}:${p.self ? 1 : 0}`;
    },
    same: (n, k) => {
      const p = partsM5(n, k);
      return [`C:half:${p.pairs.length}:${p.self ? 1 : 0}`];
    },
    // 묶음 C 의 바탕(짝이 함께 움직인다)만 — 넣을 수 없는 원소도 덩어리로 본 수
    drop: (n, k) => {
      const p = partsM5(n, k);
      return 2 ** (p.b + p.banned.length) - 1;
    },
    audit: (n, k) => wrongM5(n, k).some(([v]) => v === partsM5(n, k).value) && "오답이 정답과 같다",
  },
  make(n, k) {
    const p = partsM5(n, k);
    const pairsTex = p.pairs.map(([x, y]) => `\\{${x}, ${y}\\}`).join(", ");
    return {
      branch: p.banned.length ? "넣을 수 없는 원소가 있음" : "넣을 수 없는 원소가 없음",
      slots: [n, k],
      answer: `$${p.value}$`,
      // 정답이 오답보다 작은 편이라 «작은 넷»을 자주 써 정답 번호를 고르게 한다
      wrong: pickFour(wrongM5(n, k) as [number, string][], (n + k) % 4 === 0 ? 0 : 1),
      steps: [
        `$x\\in X$이면 $${k}-x\\in X$이고, $${k}-x$에 대해서도 $${k}-(${k}-x)=x$이므로 $x$와 $${k}-x$는 함께 들어가거나 함께 빠진다.`,
        `$U$의 원소를 이렇게 짝지으면 덩어리는 $${pairsTex}${p.self ? `, \\{${p.self}\\}` : ""}$의 $${p.b}$개이다${p.self ? `($${p.self}$는 스스로 짝이다)` : ""}.${p.banned.length ? ` ${p.banned.map((x) => `$${x}$`).join(", ")}는 $${k}-x$가 $U$에 없으므로 $X$에 넣을 수 없고, 이런 원소는 $${p.banned.length}$개이다.` : ""}`,
        `덩어리마다 넣거나 넣지 않으므로 $2^{${p.b}}$가지이고, 공집합을 빼면 구하는 개수는 $2^{${p.b}}-1=${p.value}$이다.`,
      ],
    };
  },
  check(slots) {
    const [n, k] = slots.map(int);
    need(n >= 2 && n <= 12);
    // 부분집합을 모두 넣어 본다
    let count = 0;
    for (let mask = 1; mask < 1 << n; mask += 1) {
      const x = range(1, n).filter((v) => mask & (1 << (v - 1)));
      if (x.every((v) => x.includes(k - v))) count += 1;
    }
    // 넣을 수 없는 원소는 낱낱이 — n 을 바꾸면 그 목록이 달라진다
    const banned = range(1, n).filter((v) => k - v < 1 || k - v > n);
    const blocks = Math.round(Math.log2(count + 1));
    return res(count, banned.length ? [...banned, banned.length, blocks] : [blocks]);
  },
});
