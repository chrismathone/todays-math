/**
 * HC20203 M1 — {1, 2, …, n} 의 공집합이 아닌 부분집합 가운데 «가장 작은 원소와 가장 큰 원소의 합이 k»(또는 «차가 d»)인
 * 것의 개수(심화중 단답형 · 묶음 S3). 가장 작은 원소 m 과 가장 큰 원소 M 의 짝마다 그 사이의 원소만 넣거나 빼므로
 * 2^(M−m−1) 개, m=M(원소 하나)이면 한 개. 짝을 빠짐없이 나누어 더한다.
 *
 * 같은 문항: x 를 n+1−x 로 바꾼 것 · 쓰이는 원소를 옮긴 것 — 열쇠는 짝마다의 «가장 큰 원소 − 가장 작은 원소» 목록.
 */
import { int, need, range, res } from "../../check";
import { spec } from "../../spec";
import { SUM_RULE } from "./pre";
import { span } from "./sets";

/** [n, 꼴(0 합 · 1 차), k 또는 d] */
type A = [number, number, number];
function pairsM1(n: number, form: number, k: number): [number, number][] {
  const out: [number, number][] = [];
  for (const m of span(1, n))
    for (const M of span(m, n)) if (form === 0 ? m + M === k : M - m === k) out.push([m, M]);
  return out;
}
const gapsM1 = (n: number, form: number, k: number) =>
  pairsM1(n, form, k)
    .map(([m, M]) => M - m)
    .sort((x, y) => x - y)
    .join(",");
const ways = (m: number, M: number) => (m === M ? 1 : 2 ** (M - m - 1));
export const countM1 = (n: number, form: number, k: number) =>
  pairsM1(n, form, k).reduce((s, [m, M]) => s + ways(m, M), 0);
export function slipsM1(n: number, form: number, k: number) {
  const ps = pairsM1(n, form, k);
  const single = ps.some(([m, M]) => m === M);
  return {
    ...(single && {
      "원소 하나인 경우를 빠뜨림": ps.filter(([m, M]) => m < M).reduce((s, [m, M]) => s + ways(m, M), 0),
    }),
    "사이의 원소를 2^(M−m) 으로 셈": ps.reduce((s, [m, M]) => s + (m === M ? 1 : 2 ** (M - m)), 0),
    "짝마다 하나로 셈": ps.length,
  };
}
const PLAN: readonly A[] = [
  [6, 0, 8],
  [7, 1, 3],
  [8, 0, 10],
  [6, 1, 2],
  [7, 0, 10],
  [8, 1, 4],
  [9, 0, 11],
  [9, 1, 3],
  [10, 0, 10],
  [7, 1, 4],
  [8, 0, 8],
  [10, 1, 5],
];

export const minMaxSubsets = spec<A>({
  key: "min-max-subsets",
  format: "단답형",
  difficulty: "심화중",
  title: "가장 작은 원소와 가장 큰 원소가 정해진 부분집합의 개수",
  ability: "reasoning",
  plan: "가장 작은 원소 m 과 가장 큰 원소 M 의 짝으로 경우를 나누고, 짝마다 그 사이의 원소만 넣거나 빼어 센 뒤 더한다.",
  why: "조건을 가장 작은 원소와 가장 큰 원소의 짝으로 바꾸어 경우를 빠짐없이 나누고, 짝마다 사이의 원소로 부분집합을 세어야 한다.",
  concepts: [6, 7],
  pre: [SUM_RULE],
  bundle: "S3",
  prompt: [
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 공집합이 아닌 부분집합 가운데, 가장 작은 원소와 가장 큰 원소의 합이 $@$인 집합의 개수를 구하시오.",
    "집합 $A=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 공집합이 아닌 부분집합 가운데, 가장 큰 원소에서 가장 작은 원소를 뺀 값이 $@$인 집합의 개수를 구하시오.",
  ],
  args: [],
  more: {
    domain: "n 은 6 ~ 10, 합 k 는 n+2 ~ 2n, 차 d 는 2 ~ 5",
    when: "짝이 둘 이상. 흔한 잘못(원소 하나인 경우를 빠뜨림 · 사이의 원소를 하나 더 셈 · 짝마다 하나)이 모두 다른 수가 된다.",
    branch: "합이 정해짐 / 차가 정해짐",
    load: "짝 다섯 개 이하, 2⁸ 이하",
    each: () => PLAN,
    test: (n, form, k) => {
      const ps = pairsM1(n, form, k);
      if (ps.length < 2 || ps.length > 8) return "짝의 수";
      const v = countM1(n, form, k);
      if (countM1(n + 1, form, k) === v) return "n 이 답에 닿지 않음";
      return Object.entries(slipsM1(n, form, k)).find(([, x]) => x === v)?.[0] ?? false;
    },
    count: 10,
    // 쓰이는 원소를 옮기거나 뒤집어도 짝마다 «가장 큰 원소 − 가장 작은 원소»는 그대로다 — 열쇠는 그 목록(재검토 3)
    twin: (n, form, k) => gapsM1(n, form, k),
    same: (n, form, k) => [`S3:minmax:${gapsM1(n, form, k)}`],
    // 묶음 S3 의 바탕(나머지 원소는 자유롭게)만 — 짝으로 나누지 않고 짝마다 하나로 센 수
    drop: (n, form, k) => pairsM1(n, form, k).length,
  },
  make(n, form, k) {
    const ps = pairsM1(n, form, k);
    const v = countM1(n, form, k);
    const line = ps
      .map(([m, M]) =>
        m === M
          ? `가장 작은 원소와 가장 큰 원소가 모두 $${m}$이면 $\\{${m}\\}$ 하나`
          : `가장 작은 원소가 $${m}$, 가장 큰 원소가 $${M}$이면 그 사이의 $${M - m - 1}$개를 넣거나 넣지 않아 $2^{${M - m - 1}}=${ways(m, M)}$개`,
      )
      .join(", ");
    return {
      branch: form ? "차가 정해짐" : "합이 정해짐",
      form,
      slots: [n, k],
      answer: `$${v}$`,
      steps: [
        form === 0
          ? `가장 작은 원소를 $m$, 가장 큰 원소를 $M$이라 하면 $m+M=${k}$, $m\\le M\\le ${n}$이므로 $(m, M)$은 ${ps.map(([m, M]) => `$(${m}, ${M})$`).join(", ")}이다.`
          : `가장 작은 원소를 $m$, 가장 큰 원소를 $M$이라 하면 $M-m=${k}$, $M\\le ${n}$이므로 $(m, M)$은 ${ps.map(([m, M]) => `$(${m}, ${M})$`).join(", ")}이다.`,
        `짝마다 $m$과 $M$은 넣고, $m$보다 크고 $M$보다 작은 원소만 넣거나 넣지 않는다. ${line}이다.`,
        `따라서 구하는 개수는 $${ps.map(([m, M]) => ways(m, M)).join("+")}=${v}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [n, k] = slots.map(int);
    need(n >= 2 && n <= 12);
    let total = 0;
    for (let mask = 1; mask < 1 << n; mask += 1) {
      const s = range(1, n).filter((x) => mask & (1 << (x - 1)));
      const [m, M] = [s[0], s[s.length - 1]];
      if (form === 0 ? m + M === k : M - m === k) total += 1;
    }
    return res(total, [total]);
  },
});
