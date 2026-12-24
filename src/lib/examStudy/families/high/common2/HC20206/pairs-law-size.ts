/**
 * HC20206 T1 — 조건식을 정리해 얻은 포함관계, 한 집합의 원소의 개수, 원소 하나의 조건을 함께 만족시키는 순서쌍 (A, B) 세기
 * (심화상 단답형 · 묶음 P).
 *
 * 세 판단이 얽힌다: ① 조건식을 법칙으로 정리해 포함의 방향(작은 집합 ⊂ 큰 집합)을 얻는다. ② 원소의 개수가 주어진 집합이
 * 큰 쪽인지 작은 쪽인지에 따라 세는 차례가 바뀐다 — 큰 집합을 먼저 고르고 그 부분집합을 세거나, 작은 집합을 먼저 고르고
 * 남은 원소를 큰 집합에 넣고 뺀다. ③ 원소 p 의 조건(작은 집합에 듦 · 큰 집합에 들지 않음)이 고르는 수와 남는 수를 하나씩
 * 줄인다. 포함의 방향을 거꾸로 읽으면 ②의 갈래가 바뀌어 다른 답이 되고, p 의 조건을 빠뜨린 풀이(`drop`)도 다른 답이다.
 *
 * 같은 문항: 조건식의 꼴 · n · k · 세는 갈래가 같은 것(p 의 수만 다른 것).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { chainEnd, chainSteps, holds, parse, shapeKey, tex } from "./alg";
import { ROWS, onlyRel } from "./hidden-relation-pick";
import { COMBINATION, PRODUCT_RULE } from "./pre";

/** [조건식의 차례, n, k, 갈래] — 갈래: 0 큰 집합의 원소 k · p∈작은 집합, 1 큰 집합 k · p∉큰 집합, 2 작은 집합 k · p∈작은, 3 작은 k · p∉큰 */
type Args = [row: number, n: number, k: number, mode: number];
const comb = (n: number, r: number): number => {
  if (r < 0 || r > n) return 0;
  let v = 1;
  for (let i = 1; i <= r; i += 1) v = (v * (n - r + i)) / i;
  return Math.round(v);
};
const relOf = (row: number) => {
  const [c, rhs] = ROWS[row]!;
  return onlyRel(c[0], parse(rhs));
};
/** 작은 집합 · 큰 집합의 이름 */
const sides = (row: number): [string, string] =>
  relOf(row) === "AB" ? ["A", "B"] : ["B", "A"];
const valueOf = (n: number, k: number, mode: number) =>
  mode === 0
    ? comb(n - 1, k - 1) * 2 ** (k - 1)
    : mode === 1
      ? comb(n - 1, k) * 2 ** k
      : mode === 2
        ? comb(n - 1, k - 1) * 2 ** (n - k)
        : comb(n - 1, k) * 2 ** (n - 1 - k);
/** 포함의 방향을 거꾸로 읽으면 크기가 주어진 집합의 큰 · 작은이 바뀌고, p 의 조건도 다른 쪽의 조건이 된다 */
function flippedValue(n: number, k: number, mode: number) {
  // 거꾸로 읽은 풀이에서: 크기의 집합이 큰 쪽 ↔ 작은 쪽, «p∈작은» ↔ «p∈큰»(다른 집합), «p∉큰» ↔ «p∉작은»
  const big = mode < 2;
  const pIn = mode % 2 === 0;
  // 거꾸로 읽은 풀이가 실제로 세는 경우의 수를 같은 꼴의 식으로 낸다
  if (big)
    return pIn
      ? comb(n - 1, k - 1) * 2 ** (n - k)
      : comb(n - 1, k) * 2 ** (n - 1 - k);
  return pIn ? comb(n - 1, k - 1) * 2 ** (k - 1) : comb(n - 1, k) * 2 ** k;
}
const dropValue = (n: number, k: number, mode: number) =>
  mode < 2 ? comb(n, k) * 2 ** k : comb(n, k) * 2 ** (n - k);

export const pairsLawSize = spec<Args>({
  key: "pairs-law-size",
  format: "단답형",
  difficulty: "심화상",
  title:
    "조건식을 정리한 포함관계 · 원소의 개수 · 원소 조건을 만족시키는 순서쌍 (A, B) 의 개수",
  ability: "problem_solving",
  plan: "조건식을 법칙으로 정리해 포함의 방향을 얻는다. 원소의 개수가 주어진 집합이 큰 쪽이면 큰 집합을 먼저 고르고 그 부분집합을, 작은 쪽이면 작은 집합을 먼저 고르고 남은 원소를 큰 집합에 넣고 빼는 것을 센다. 원소 p 의 조건으로 고르는 수 · 남는 수를 하나씩 줄인다.",
  why: "세 조건이 얽힌다 — 정리한 포함의 방향이 원소의 개수가 주어진 집합을 큰 쪽 · 작은 쪽으로 정하고, 그에 따라 세는 차례와 p 의 조건이 줄이는 자리가 달라진다.",
  concepts: [2, 3, 6, 8],
  pre: [PRODUCT_RULE, COMBINATION],
  bundle: "P",
  idle: {
    slots: [4],
    why: "원소 p 는 U 의 원소이기만 하면 되어, 다른 원소로 바꾸어도 답이 같다.",
  },
  // 틀 = [크기가 주어진 집합 A · B] × [p 의 조건 ∈A · ∈B · ∉A · ∉B]
  prompt: ["A", "B"].flatMap((s) =>
    ["\\in A", "\\in B", "\\notin A", "\\notin B"].map(
      (c) =>
        `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A$, $B$에 대하여 $@=@$이다. 집합 $${s}$의 원소의 개수가 $@$이고 $@${c}$일 때, 순서쌍 $(A, B)$의 개수를 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "정리하면 포함관계가 되는 조건식 × n 은 5 ~ 7, k 는 2 ~ n − 2 × 세는 갈래 넷",
    when: "포함의 방향을 거꾸로 읽은 풀이 · p 의 조건을 빠뜨린 풀이의 답이 정답과 다르다. 답은 400 이하.",
    branch: "원소의 개수가 큰 집합에 주어짐 / 작은 집합에 주어짐",
    load: "순서쌍은 4⁷ 개를 넘지 않는다",
    each: () => {
      const out: Args[] = [];
      for (let s = 0; s < 200; s += 1) {
        const n = 5 + (s % 3);
        out.push([s % ROWS.length, n, 2 + ((s >> 2) % (n - 3)), (s >> 1) % 4]);
      }
      return out;
    },
    test: (row, n, k, mode) => {
      const rel = relOf(row);
      if (rel !== "AB" && rel !== "BA") return "포함관계가 아니다";
      if (k < 2 || k > n - 2) return "k 가 범위 밖";
      const v = valueOf(n, k, mode);
      if (v > 400) return "답이 크다";
      if (valueOf(n, k + 1, mode) === v || valueOf(n + 1, k, mode) === v)
        return "k 나 n 을 1 늘려도 같은 답";
      if (flippedValue(n, k, mode) === v) return "거꾸로 읽어도 같은 답";
      return dropValue(n, k, mode) === v && "p 의 조건을 빠뜨려도 같은 답";
    },
    count: 10,
    twin: (row, n, k, mode) =>
      `pls:${shapeKey(ROWS[row]![0][0])}=${ROWS[row]![1]}:${n}:${k}:${mode}`,
    same: (row, n, k, mode) => [
      `pls:${shapeKey(ROWS[row]![0][0])}=${ROWS[row]![1]}:${n}:${k}:${mode}`,
    ],
    // 묶음 P 의 바탕(포함관계로 세기)만 하고 p 의 조건을 빠뜨린 풀이
    drop: (_row, n, k, mode) => dropValue(n, k, mode),
  },
  make(row, n, k, mode) {
    const [c, rhs, mean] = ROWS[row]!;
    const [small, big] = sides(row);
    const sized = mode < 2 ? big : small;
    const pIn = mode % 2 === 0;
    const p = 1 + (row % n);
    const cond = pIn ? `${p}\\in ${small}` : `${p}\\notin ${big}`;
    const v = valueOf(n, k, mode);
    const how =
      mode === 0
        ? [
            `$${p}\\in ${small}$이고 $${small}\\subset ${big}$이므로 $${p}\\in ${big}$이다. $${big}$는 $${p}$를 갖고 나머지 원소 $${n - 1}$개에서 $${k - 1}$개를 더 고르므로 ${"$"}{}_{${n - 1}}\\mathrm{C}_{${k - 1}}=${comb(n - 1, k - 1)}$가지이다.`,
            `$${small}$는 $${big}$의 부분집합 가운데 $${p}$를 갖는 것이므로 $${big}$의 나머지 원소 $${k - 1}$개를 넣거나 빼는 $2^{${k - 1}}$가지이다.`,
          ]
        : mode === 1
          ? [
              `$${p}\\notin ${big}$이므로 $${big}$는 $${p}$를 뺀 원소 $${n - 1}$개에서 $${k}$개를 고르는 ${"$"}{}_{${n - 1}}\\mathrm{C}_{${k}}=${comb(n - 1, k)}$가지이다.`,
              `$${small}$는 $${big}$의 부분집합이므로 $2^{${k}}$가지이다.`,
            ]
          : mode === 2
            ? [
                `$${small}$는 $${p}$를 갖고 나머지 원소 $${n - 1}$개에서 $${k - 1}$개를 더 고르므로 ${"$"}{}_{${n - 1}}\\mathrm{C}_{${k - 1}}=${comb(n - 1, k - 1)}$가지이다.`,
                `$${big}$는 $${small}$를 품고, $${small}$에 들지 않는 원소 $${n - k}$개를 넣거나 빼므로 $2^{${n - k}}$가지이다.`,
              ]
            : [
                `$${p}\\notin ${big}$이고 $${small}\\subset ${big}$이므로 $${p}\\notin ${small}$이다. $${small}$는 $${p}$를 뺀 원소 $${n - 1}$개에서 $${k}$개를 고르는 ${"$"}{}_{${n - 1}}\\mathrm{C}_{${k}}=${comb(n - 1, k)}$가지이다.`,
                `$${big}$는 $${small}$를 품고 $${p}$는 갖지 않으므로, 나머지 원소 $${n - 1 - k}$개를 넣거나 빼는 $2^{${n - 1 - k}}$가지이다.`,
              ];
    const [x, y] =
      mode === 0
        ? [comb(n - 1, k - 1), 2 ** (k - 1)]
        : mode === 1
          ? [comb(n - 1, k), 2 ** k]
          : mode === 2
            ? [comb(n - 1, k - 1), 2 ** (n - k)]
            : [comb(n - 1, k), 2 ** (n - 1 - k)];
    const form =
      (sized === "A" ? 0 : 1) * 4 +
      ["\\in A", "\\in B", "\\notin A", "\\notin B"].indexOf(
        cond.replace(/^\d+/, ""),
      );
    return {
      branch:
        mode < 2
          ? "원소의 개수가 큰 집합에 주어짐"
          : "원소의 개수가 작은 집합에 주어짐",
      form,
      slots: [n, tex(c[0]), rhs, k, p],
      answer: `$${v}$`,
      steps: [
        ...chainSteps(c),
        `그러므로 조건은 $${tex(chainEnd(c))}=${rhs}$이다. ${mean}. 곧 $${small}\\subset ${big}$이다.`,
        ...how,
        `따라서 구하는 순서쌍의 개수는 $${x}\\times ${y}=${v}$이다.`,
      ],
    };
  },
  check([n, l, r, k, p], form) {
    const [N, K, P] = [int(n!), int(k!), int(p!)];
    need(
      N >= 2 && N <= 7 && P >= 1 && P <= N && K >= 0 && K <= N,
      "수가 범위 밖입니다.",
    );
    need(form >= 0 && form < 8);
    const sizedA = form < 4;
    const c = form % 4;
    const [L, R] = [parse(String(l)), parse(String(r))];
    // 다른 길: U 의 부분집합 쌍 (A, B) 를 모두 만들어, 원소마다 조건식의 양변을 견주고 크기와 p 의 조건을 본다.
    let count = 0;
    for (let s = 0; s < 1 << (2 * N); s += 1) {
      const st = (v: number) => (s >> (2 * (v - 1))) & 3;
      let ok = true;
      let size = 0;
      for (let v = 1; v <= N && ok; v += 1) {
        if (holds(L, st(v)) !== holds(R, st(v))) ok = false;
        if (st(v) & (sizedA ? 1 : 2)) size += 1;
      }
      if (!ok || size !== K) continue;
      const sp = st(P);
      const pOk =
        c === 0
          ? (sp & 1) === 1
          : c === 1
            ? (sp & 2) === 2
            : c === 2
              ? (sp & 1) === 0
              : (sp & 2) === 0;
      if (pOk) count += 1;
    }
    need(count > 0);
    return res(count, [count]);
  },
});
