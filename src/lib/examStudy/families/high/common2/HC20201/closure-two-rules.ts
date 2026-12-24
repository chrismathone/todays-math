/**
 * HC20201 M3 — 두 규칙(x → k−x · x → 2x)을 번갈아 써서 닫힐 때까지 모은다(심화하 서술형 · 묶음 C «규칙을 되풀이»).
 * N 이하의 자연수를 원소로 하는 집합 A 가 (가) s∈A (나) x∈A 이면 (N+1)−x∈A (다) x∈A 이고 2x≤N 이면 2x∈A 를 만족시킬
 * 때, 원소의 개수가 가장 적은 A 는 s 에서 두 규칙을 되풀이해 새 원소가 없을 때까지 모은 집합이다.
 * (부분집합 · 전체집합은 뒤 차시의 말이라 쓰지 않는다.)
 * 줄마다의 흔한 오류(첫 규칙만 · 한 번씩만 · 두 번만 되풀이 · 짝의 식을 N−x 로 · N 이하 전부)를 끝까지 이어 간 합이
 * 서로 다르고 정답과 다르다(`audit`).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { sum } from "../sets/core";
import { sumTex } from "../sets/fmt";

/** [N, s] */
type A = [number, number];
const sorted = (xs: Iterable<number>) => [...new Set(xs)].sort((a, b) => a - b);
/** 차례마다 새로 얻은 원소: rounds[0]=[s], rounds[i] 는 i 번째로 두 규칙을 썼을 때 새로 생긴 원소 */
export function roundsM3(n: number, s: number): number[][] {
  const k = n + 1;
  const have = new Set([s]);
  const out = [[s]];
  for (let last = [s]; last.length;) {
    const fresh = sorted(
      last.flatMap((x) => [k - x, ...(2 * x <= n ? [2 * x] : [])]),
    ).filter((x) => !have.has(x));
    fresh.forEach((x) => have.add(x));
    if (fresh.length) out.push(fresh);
    last = fresh;
  }
  return out;
}
export function valuesM3(n: number, s: number) {
  const r = roundsM3(n, s);
  const all = sorted(r.flat());
  return {
    rounds: r,
    all,
    total: sum(all),
    errors: {
      firstOnly: sum(sorted([s, n + 1 - s])),
      once: sum(sorted([...r[0]!, ...(r[1] ?? [])])),
      twice: sum(sorted([...r[0]!, ...(r[1] ?? []), ...(r[2] ?? [])])),
      /** (나)의 식을 N−x 로 잘못 옮김 */
      misK: sum(closeM3(n, s, n)),
      universe: (n * (n + 1)) / 2,
    },
  };
}
/** 짝의 합을 k 로 두고 두 규칙으로 닫힌 집합(1 ~ N 밖의 값은 버린다) */
function closeM3(n: number, s: number, k: number): number[] {
  const set = new Set([s]);
  for (let last = [s]; last.length;) {
    const fresh = last
      .flatMap((x) => [k - x, ...(2 * x <= n ? [2 * x] : [])])
      .filter((y) => y >= 1 && y <= n && !set.has(y));
    fresh.forEach((y) => set.add(y));
    last = [...new Set(fresh)];
  }
  return sorted(set);
}
const list = (xs: readonly number[]) => `$${xs.join("$, $")}$`;
/**
 * 기준 5 의 허용 풀이: (나)의 짝끼리 묶어 더한 식과 그 값(마감 검토 8 — 스스로 짝인 원소는 한 번만 더한다).
 * 짝은 원소 x 와 N+1−x 이고 닫힌 집합에서 늘 함께 든다.
 */
export function pairedM3(n: number, s: number) {
  const { all } = valuesM3(n, s);
  const k = n + 1;
  const self = all.includes(k / 2);
  const pairs = all.filter((x) => 2 * x < k).length;
  const value = k * pairs + (self ? k / 2 : 0);
  const text = self
    ? `(나)의 짝끼리 묶으면 짝마다 합이 $${k}$이고 $${k / 2}$는 스스로 짝이므로 한 번만 더해 $${k}\\times ${pairs}+${k / 2}=${value}$로 구해도 된다.`
    : `(나)의 짝끼리 묶으면 짝마다 합이 $${k}$이므로 $${k}\\times ${pairs}=${value}$로 구해도 된다.`;
  return { value, text };
}

export const closureTwoRules = spec<A>({
  key: "closure-two-rules",
  format: "서술형",
  difficulty: "심화하",
  title: "두 규칙을 번갈아 써서 닫힌 집합",
  ability: "reasoning",
  plan: "주어진 원소에 두 규칙을 모두 쓰고, 새로 얻은 원소마다 다시 두 규칙을 써서 새 원소가 없을 때까지 모은다.",
  why: "두 규칙을 새로 얻은 원소마다 되풀이해 써야 하고, 새 원소가 더 생기지 않는 것을 확인해야 원소의 개수가 가장 적은 집합이 정해진다.",
  concepts: [1, 3],
  pre: [],
  bundle: "C",
  prompt:
    "$@$ 이하의 자연수를 원소로 하는 집합 $A$가 다음 조건을 만족시킨다.\n\n(가) $@\\in A$\n(나) $x\\in A$이면 $@-x\\in A$이다.\n(다) $x\\in A$이고 $2x\\le @$이면 $2x\\in A$이다.\n\n원소의 개수가 가장 적은 집합 $A$의 모든 원소의 합을 구하고, 그 과정을 서술하시오.",
  args: [],
  more: {
    domain: "N 은 9 ~ 20, s 는 1 ~ N",
    when: "두 규칙을 세 번 이상 되풀이해야 닫히고, 닫힌 집합이 U 전체가 아니다. 줄마다의 오류 다섯이 서로 다르고 정답과 다르다.",
    branch: "스스로 짝인 원소가 있음 / 없음",
    load: "원소 열둘 이하",
    each: () => {
      const out: A[] = [];
      for (const n of [10, 12, 9, 14, 11, 16, 13, 15, 18, 17, 20, 19])
        for (let s = 1; s <= n; s += 1) out.push([n, s]);
      return out;
    },
    test: (n, s) => {
      const v = valuesM3(n, s);
      return (
        (v.rounds.length < 4 && "되풀이가 세 번보다 적음") ||
        (v.all.length === n && "U 전체") ||
        (v.all.length > 12 && "원소가 많음") ||
        // 처음 수를 하나 바꾸어도 같은 집합이면 발문의 수가 답을 가르지 않는다(변조 시험)
        ([s - 1, s + 1].some(
          (t) => t >= 1 && t <= n && valuesM3(n, t).total === v.total,
        ) &&
          "처음 수를 바꾸어도 같은 합")
      );
    },
    audit: (n, s) => {
      const { total, errors } = valuesM3(n, s);
      const vs = Object.values(errors);
      return (
        (vs.some((x) => x === total) && "오류의 값이 정답과 같음") ||
        (new Set(vs).size !== vs.length && "오류의 값이 서로 같음") ||
        // 마감 검토 8: 짝끼리 묶는 허용 풀이의 식이 정답과 같다
        (pairedM3(n, s).value !== total && "짝으로 묶은 합이 정답과 다름")
      );
    },
    count: 10,
    // 닫힌 집합이 같으면(시작 원소만 다른 것) 같은 문항이다
    twin: (n, s) => `${n}|${valuesM3(n, s).all.join(",")}`,
    same: (n, s) => [`closure2:${n}|${valuesM3(n, s).all.join(",")}`],
    // 묶음 C 에 더하는 판단은 «새로 얻은 원소에 규칙을 되풀이» — 빼면 한 번씩만 쓴 원소를 더한다
    drop: (n, s) => `$${valuesM3(n, s).errors.once}$`,
  },
  make(n, s) {
    const { rounds: r, all, total, errors: e } = valuesM3(n, s);
    const k = n + 1;
    const later = sorted(r.slice(3).flat());
    const self = k % 2 === 0 && all.includes(k / 2);
    return {
      branch: self ? "스스로 짝인 원소가 있음" : "스스로 짝인 원소가 없음",
      slots: [n, s, k, n],
      answer: `$${total}$`,
      steps: [
        [
          `$${s}\\in A$이므로 (나)에서 $${k}-${s}=${k - s}$${2 * s <= n ? `, (다)에서 $2\\times ${s}=${2 * s}$` : ""}도 $A$의 원소이다.`,
          `$${s}$에 두 규칙을 썼으나 그 가운데 하나를 틀렸다.`,
          `조건 (나), (다)를 $${s}$에 차례로 써도 된다.`,
          `(나)만 써서 $${s}$, $${k - s}$만 원소로 보았다(답 $${e.firstOnly}$).`,
        ],
        [
          `새로 얻은 원소에 다시 (나), (다)를 쓰면 ${list(r[2]!)}를 더 얻는다.`,
          `새로 얻은 원소에 규칙을 다시 썼으나 그 가운데 빠뜨린 원소가 있다.`,
          `원소마다 (나)로 짝을, (다)로 두 배를 적어 표로 정리해도 되고, 원소를 하나씩 따라가며 한 줄로 모아도 앞의 세 기준의 점수를 모두 받는다.`,
          `두 규칙을 한 번씩만 쓰고 끝냈다(답 $${e.once}$).`,
        ],
        [
          `같은 방법으로 되풀이하면 ${list(later)}를 더 얻는다.`,
          `되풀이했으나 끝까지 가지 않았거나 빠뜨린 원소가 있다.`,
          `원소를 하나씩 지워 가며 아직 규칙을 쓰지 않은 원소가 없을 때까지 확인해도 되고, 한 줄로 따라가며 모아도 된다.`,
          `두 번만 되풀이하고 끝냈다(답 $${e.twice}$).`,
        ],
        [
          `이렇게 얻은 원소 어느 것에 (나), (다)를 써도 새 원소가 생기지 않으므로 $A$의 원소는 ${list(all)}뿐이다.`,
          `새 원소가 더 생기지 않는다는 확인이 없다. 바로 앞 기준에서 되풀이를 멈춘 것으로 깎였으면, 여기서는 자기가 모은 원소로 이 확인을 했는지만 본다.`,
          `각 원소의 짝과 두 배가 모두 모은 원소 안에 있음을 보여도 된다.`,
          `(나)의 식을 $${n}-x$로 잘못 옮겨 짝을 구했다(답 $${e.misK}$).`,
        ],
        [
          `따라서 구하는 합은 $${sumTex(all)}=${total}$이다.`,
          `원소를 모두 더하는 식은 맞으나 계산이 틀렸다.`,
          pairedM3(n, s).text,
          `$${n}$ 이하의 자연수를 모두 원소로 보아 $1$부터 $${n}$까지 더했다(답 $${e.universe}$).`,
        ],
      ],
    };
  },
  check(slots) {
    const [n, s, k, m] = slots.map(int);
    need(n === m && s >= 1 && s <= n && k > 1);
    // 시작 원소에서 두 규칙을 닫힐 때까지 쓴다(U 밖으로 나가는 값은 조건이 없다)
    const set = new Set([s]);
    const byRound: number[][] = [];
    for (let last = [s]; last.length;) {
      const fresh: number[] = [];
      for (const x of last)
        for (const y of [k - x, ...(2 * x <= m ? [2 * x] : [])])
          if (y >= 1 && y <= n && !set.has(y)) {
            set.add(y);
            fresh.push(y);
          }
      if (fresh.length) byRound.push(fresh.sort((a, b) => a - b));
      last = fresh;
    }
    need(set.size < n && byRound.length >= 3);
    const xs = [...set].sort((a, b) => a - b);
    const total = xs.reduce((a, b) => a + b, 0);
    const later = byRound
      .slice(2)
      .flat()
      .sort((a, b) => a - b);
    return res(total, byRound[0]!, byRound[1]!, later, xs, [total]);
  },
});
