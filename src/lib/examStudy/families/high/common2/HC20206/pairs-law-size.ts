/**
 * HC20206 T1 — 조건식을 정리해 얻은 포함관계와, 두 집합에 함께 걸린 원소의 개수 조건(한쪽은 «= j», 다른 쪽은 «k 이하 · 이상»)을
 * 만족시키는 순서쌍 (A, B) 세기(심화상 단답형 · 묶음 P).
 *
 * 세 판단이 얽힌다: ① 조건식을 법칙으로 정리해 포함의 방향(작은 집합 ⊂ 큰 집합)을 얻는다. ② 원소의 개수가 정해진 집합이 큰
 * 쪽인지 작은 쪽인지에 따라 세는 차례가 바뀐다 — 큰 집합을 먼저 고르고 그 부분집합을 세거나, 큰 집합의 크기마다 나누어 센다.
 * ③ 다른 집합의 «k 이하 · 이상»이 경우를 둘 이상으로 가르고, 포함관계가 그 범위를 한 번 더 줄인다(작은 집합 ≤ 큰 집합).
 * 첫 검토에서 «조합 하나와 거듭제곱 하나로 끝나는» 앞 판은 심화중이라 130 ~ 149 와 판단이 겹쳐 모두 바꾸었다.
 *
 * 흔한 잘못 읽기의 답이 정답과 같은 문항은 만들지 않는다(`wrongs`): 포함의 방향을 거꾸로 · «이하»를 «미만»으로 · «이하»를
 * «=» 로 · 범위 조건을 빠뜨림 · 포함관계를 빠뜨림. 같은 문항: 크기 조건을 작은 · 큰 집합으로 옮긴 꼴과 n · j · k 가 같은 것
 * (A, B 를 맞바꾸고 포함을 거꾸로 한 조건식은 같은 문항이다 — 첫 검토 151 · 152, 154 · 159).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { chainEnd, chainSteps, holds, parse, tex } from "./alg";
import { ROWS, onlyRel } from "./hidden-relation-pick";
import { COMBINATION, PRODUCT_RULE } from "./pre";
import { comb } from "./x-cond";

/**
 * [조건식의 차례, n, j, k, 꼴] — 꼴: 0 작은 집합 = j · 큰 집합 ≤ k, 1 작은 = j · 큰 ≥ k, 2 큰 = j · 작은 ≤ k, 3 큰 = j · 작은 ≥ k
 */
type Args = [row: number, n: number, j: number, k: number, mode: number];
const relOf = (row: number) => {
  const [c, rhs] = ROWS[row]!;
  return onlyRel(c[0], parse(rhs));
};
/** 작은 집합 · 큰 집합의 이름 */
const sides = (row: number): [string, string] =>
  relOf(row) === "AB" ? ["A", "B"] : ["B", "A"];
/** 포함관계(작은 a ≤ 큰 b)에서 크기 조건을 만족시키는 쌍의 수 — Σ ₙC_b · _bC_a */
function countBy(
  n: number,
  ok: (a: number, b: number) => boolean,
  nested = true,
) {
  let v = 0;
  for (let b = 0; b <= n; b += 1)
    for (let a = 0; a <= n; a += 1) {
      if (!ok(a, b)) continue;
      // 포함관계를 빠뜨리면 두 집합을 따로 고른다
      v += nested
        ? a <= b
          ? comb(n, b) * comb(b, a)
          : 0
        : comb(n, b) * comb(n, a);
    }
  return v;
}
/** 꼴의 크기 조건 — dir: 0 이하 · 1 이상 · 2 미만 · 3 초과 · 4 같음 · 5 없음 */
const sizeOk =
  (mode: number, j: number, k: number, dir: number, swap = false) =>
  (a: number, b: number) => {
    // swap: 포함의 방향을 거꾸로 읽어 «작은 · 큰»이 바뀐 풀이
    const [small, big] = swap ? [b, a] : [a, b];
    const exact = mode < 2 ? small : big;
    const other = mode < 2 ? big : small;
    const cmp = [
      other <= k,
      other >= k,
      other < k,
      other > k,
      other === k,
      true,
    ][dir]!;
    return exact === j && cmp;
  };
const dirOf = (mode: number) => mode % 2;
const valueOf = (n: number, j: number, k: number, mode: number) =>
  countBy(n, sizeOk(mode, j, k, dirOf(mode)));
/** 흔한 잘못 읽기의 답 */
function wrongs(
  n: number,
  j: number,
  k: number,
  mode: number,
): [string, number][] {
  const d = dirOf(mode);
  return [
    ["포함의 방향을 거꾸로", countBy(n, sizeOk(mode, j, k, d, true))],
    [
      d === 0 ? "«이하»를 «미만»으로" : "«이상»을 «초과»로",
      countBy(n, sizeOk(mode, j, k, d + 2)),
    ],
    [
      d === 0 ? "«이하»를 «=» 로" : "«이상»을 «=» 로",
      countBy(n, sizeOk(mode, j, k, 4)),
    ],
    ["범위 조건을 빠뜨림", countBy(n, sizeOk(mode, j, k, 5))],
    ["포함관계를 빠뜨림", countBy(n, sizeOk(mode, j, k, d), false)],
  ];
}
/** 나누어 세는 경우(다른 집합의 크기)들 */
function cases(n: number, j: number, k: number, mode: number): number[] {
  const out: number[] = [];
  for (let x = 0; x <= n; x += 1) {
    const [a, b] = mode < 2 ? [j, x] : [x, j];
    if (a <= b && sizeOk(mode, j, k, dirOf(mode))(a, b)) out.push(x);
  }
  return out;
}

export const pairsLawSize = spec<Args>({
  key: "pairs-law-size",
  format: "단답형",
  difficulty: "심화상",
  title:
    "조건식을 정리한 포함관계와 «이하 · 이상»의 원소의 개수 조건을 만족시키는 순서쌍 (A, B) 의 개수",
  ability: "problem_solving",
  plan: "조건식을 법칙으로 정리해 포함의 방향을 얻는다. 다른 집합의 원소의 개수가 될 수 있는 값을 포함관계와 «이하 · 이상»으로 모두 적고, 그 값마다 큰 집합을 고른 뒤 그 부분집합을 고르는 수를 곱해 더한다.",
  why: "세 조건이 얽힌다 — 정리한 포함의 방향이 크기가 정해진 집합을 큰 쪽 · 작은 쪽으로 정하고, 다른 집합의 «이하 · 이상»이 경우를 둘 이상으로 가르며, 포함관계가 그 경우의 범위를 한 번 더 줄인다.",
  concepts: [2, 3, 6, 8],
  pre: [PRODUCT_RULE, COMBINATION],
  bundle: "P",
  // 틀 = [크기가 정해진 집합 A · B] × [다른 집합의 «이하» · «이상»]
  prompt: [
    ["A", "B"],
    ["B", "A"],
  ].flatMap(([e, o]) =>
    ["이하", "이상"].map(
      (w) =>
        `전체집합 $U=\\{x\\mid x\\text{는 }@\\text{ 이하의 자연수}\\}$의 두 부분집합 $A$, $B$에 대하여 $@=@$이다. 집합 $${e}$의 원소의 개수가 $@$이고 집합 $${o}$의 원소의 개수가 $@$ ${w}일 때, 순서쌍 $(A, B)$의 개수를 구하시오.`,
    ),
  ),
  args: [],
  more: {
    domain:
      "정리하면 포함관계가 되는 조건식 × n 은 4 ~ 6, j 는 1 ~ n − 1, k 는 1 ~ n − 1 × 크기 조건의 꼴 넷",
    when: "나누어 세는 경우가 둘 이상. 흔한 잘못 읽기 다섯의 답이 정답과 다르다. 답은 400 이하. j 나 k 를 1 바꾸면 답이 바뀐다.",
    branch: "원소의 개수가 작은 집합에 정해짐 / 큰 집합에 정해짐",
    load: "순서쌍은 4⁶ 개를 넘지 않는다",
    each: () => {
      const out: Args[] = [];
      for (let row = 0; row < ROWS.length; row += 1)
        for (let n = 4; n <= 6; n += 1)
          for (let j = 1; j < n; j += 1)
            for (let k = 1; k < n; k += 1)
              for (let mode = 0; mode < 4; mode += 1)
                out.push([row, n, j, k, mode]);
      // 차례가 한쪽으로 쏠리지 않게 섞는다(결정적)
      // 재검토 HC20206b-14: 161(n=6, B 의 원소 3, A 의 원소 1 이상)은 «드모르간을 한쪽에만» 읽어도 답이 같았다(U 의 절반이
      // B). 같은 자리에서 U 만 7 이하의 자연수로 바꾼다(정답 245, 그 실수의 답 525).
      return out
        .map((a, i) => [a, (i * 7919) % out.length] as const)
        .sort((x, y) => x[1] - y[1])
        .map((x) => x[0])
        .map((a): Args => (a.join() === "3,6,3,1,3" ? [3, 7, 3, 1, 3] : a));
    },
    test: (row, n, j, k, mode) => {
      const rel = relOf(row);
      if (rel !== "AB" && rel !== "BA") return "포함관계가 아니다";
      if (cases(n, j, k, mode).length < 2)
        return "나누어 세는 경우가 하나 이하";
      const v = valueOf(n, j, k, mode);
      if (v > 400) return "답이 크다";
      for (const [dj, dk] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const)
        if (valueOf(n, j + dj, k + dk, mode) === v)
          return "j 나 k 를 1 바꾸어도 같은 답";
      for (const [name, w] of wrongs(n, j, k, mode))
        if (w === v) return `${name} 읽어도 같은 답`;
      return false;
    },
    count: 10,
    twin: (_row, n, j, k, mode) => `pls:${n}:${j}:${k}:${mode}`,
    same: (_row, n, j, k, mode) => [`pls:${n}:${j}:${k}:${mode}`],
    // 묶음 P 의 바탕(포함관계로 세기)만 하고 범위 조건을 빠뜨린 풀이
    drop: (_row, n, j, k, mode) => countBy(n, sizeOk(mode, j, k, 5)),
  },
  make(row, n, j, k, mode) {
    const [c, rhs, mean] = ROWS[row]!;
    const [small, big] = sides(row);
    const exactSet = mode < 2 ? small : big;
    const otherSet = mode < 2 ? big : small;
    const word = mode % 2 === 0 ? "이하" : "이상";
    const xs = cases(n, j, k, mode);
    const v = valueOf(n, j, k, mode);
    const C = (a: number | string, b: number | string) =>
      `{}_{${a}}\\mathrm{C}_{${b}}`;
    // 큰 집합의 크기 b, 작은 집합의 크기 a 인 경우의 수 ₙC_b × _bC_a
    const terms = xs.map(
      (x) => (mode < 2 ? [x, j] : [j, x]) as [number, number],
    );
    const range =
      mode < 2
        ? `$${small}\\subset ${big}$이므로 $${big}$의 원소의 개수는 $${j}$ 이상이다. 그러므로 $${big}$의 원소의 개수는 $${xs.join(", ")}$ 가운데 하나이다.`
        : `$${small}\\subset ${big}$이므로 $${small}$의 원소의 개수는 $${j}$ 이하이다. 그러므로 $${small}$의 원소의 개수는 $${xs.join(", ")}$ 가운데 하나이다.`;
    const how =
      mode < 2
        ? `$${big}$의 원소가 $k$개이면 $${big}$를 고르는 $${C(n, "k")}$가지마다 $${small}$는 $${big}$의 원소 $k$개에서 $${j}$개를 고르는 $${C("k", j)}$가지이다.`
        : `$${big}$를 고르는 $${C(n, j)}=${comb(n, j)}$가지마다 $${small}$는 $${big}$의 원소 $${j}$개에서 고르므로, 원소가 $k$개인 $${small}$는 $${C(j, "k")}$가지이다.`;
    const sumTex = terms
      .map(([b, a]) => `${C(n, b)}\\times ${C(b, a)}`)
      .join("+");
    const sumVal = terms.map(([b, a]) => comb(n, b) * comb(b, a)).join("+");
    return {
      branch:
        mode < 2
          ? "원소의 개수가 작은 집합에 정해짐"
          : "원소의 개수가 큰 집합에 정해짐",
      form: (exactSet === "A" ? 0 : 1) * 2 + (mode % 2),
      slots: [n, tex(c[0]), rhs, j, k],
      answer: `$${v}$`,
      steps: [
        ...chainSteps(c),
        `그러므로 조건은 $${tex(chainEnd(c))}=${rhs}$이다. ${mean}. 곧 $${small}\\subset ${big}$이다.`,
        `$${exactSet}$의 원소는 $${j}$개이고 $${otherSet}$의 원소의 개수는 $${k}$ ${word}이다. ${range}`,
        how,
        `따라서 구하는 순서쌍의 개수는 $${sumTex}=${sumVal}=${v}$이다.`,
      ],
    };
  },
  check([n, l, r, j, k], form) {
    const [N, J, K] = [int(n!), int(j!), int(k!)];
    need(
      N >= 2 && N <= 7 && J >= 0 && J <= N && K >= 0 && K <= N,
      "수가 범위 밖입니다.",
    );
    need(form >= 0 && form < 4);
    const exactA = form < 2;
    const atMost = form % 2 === 0;
    const [L, R] = [parse(String(l)), parse(String(r))];
    // 다른 길: U 의 부분집합 쌍 (A, B) 를 모두 만들어, 원소마다 조건식의 양변을 견주고 두 크기 조건을 본다.
    let count = 0;
    for (let s = 0; s < 1 << (2 * N); s += 1) {
      const st = (v: number) => (s >> (2 * (v - 1))) & 3;
      let ok = true;
      let [na, nb] = [0, 0];
      for (let v = 1; v <= N && ok; v += 1) {
        if (holds(L, st(v)) !== holds(R, st(v))) ok = false;
        if (st(v) & 1) na += 1;
        if (st(v) & 2) nb += 1;
      }
      if (!ok) continue;
      const [e, o] = exactA ? [na, nb] : [nb, na];
      if (e === J && (atMost ? o <= K : o >= K)) count += 1;
    }
    need(count > 0);
    return res(count, [count]);
  },
});
