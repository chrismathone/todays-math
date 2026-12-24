/**
 * HC20203 묶음 E(∈ 와 ⊂ 의 구별)가 함께 쓰는 문장 후보(유형이 아니다). 집합을 원소로 갖는 집합 A 에 대해
 * «X∈A», «X⊂A» 꼴의 문장을 만들고, 참 · 거짓은 자료구조로 계산한다. 문장마다 «그 참 · 거짓을 거꾸로 믿게 하는
 * 잘못된 생각»을 적는다(오답 설명).
 */
import { EMPTY, elTex, has, keyOf, setOf, setTex, within, type El, type SetV } from "./sets";

export type Statement = {
  tex: string;
  truth: boolean;
  /** 문장의 꼴(고를 때 꼴이 고르게) */
  kind: number;
  /** 이 문장의 참 · 거짓을 거꾸로 믿게 하는 생각 */
  why: string;
};
const S = (...xs: El[]): SetV => setOf(xs);
const inA = (x: El) => `$${elTex(x)}\\in A$`;
const subA = (x: SetV) => `$${setTex(x)}\\subset A$`;

export function statementsOf(a: SetV): Statement[] {
  const out: Statement[] = [];
  const numbers = a.set.filter((e): e is number => typeof e === "number");
  const sets = a.set.filter((e): e is SetV => typeof e === "object");
  const inner = [
    ...new Set(
      sets.flatMap((e) => e.set.filter((x): x is number => typeof x === "number")),
    ),
  ];
  const add = (tex: string, truth: boolean, kind: number, why: string) => {
    if (!out.some((s) => s.tex === tex)) out.push({ tex, truth, kind, why });
  };
  // 1 · 2: 수 v ∈ A
  for (const v of inner)
    if (!has(a, v)) {
      const host = sets.find((e) => has(e, v))!;
      add(inA(v), false, 1, `원소인 집합 $${setTex(host)}$ 안의 $${v}$를 $A$의 원소로 보았다.`);
    }
  for (const v of numbers) {
    const host = sets.find((e) => has(e, v));
    if (host)
      add(inA(v), true, 2, `$${v}$가 원소인 집합 $${setTex(host)}$ 안에도 들어 있으므로 $A$의 원소는 아니라고 보았다.`);
  }
  // 3 · 7: {v} 와 수 v
  for (const v of numbers) {
    if (!has(a, S(v)))
      add(subA(S(v)), true, 3, `집합 $\\{${v}\\}$ 자체가 $A$의 원소로 적혀 있지 않아 $\\{${v}\\}\\subset A$가 아니라고 보았다.`);
    if (!has(a, S(v)))
      add(inA(S(v)), false, 7, `$${v}\\in A$이므로 $\\{${v}\\}\\in A$라고 보았다.`);
  }
  // 4 · 5 · 6 · 11 · 13: 원소인 집합 e
  for (const e of sets) {
    if (e.set.length) {
      add(inA(e), true, 4, `$${setTex(e)}$ 자체가 집합이므로 다른 집합의 원소가 될 수 없다고 보았다.`);
      if (within(e, a))
        add(subA(e), true, 6, `$${setTex(e)}$ 자체가 $A$의 원소이므로 $A$의 부분집합은 될 수 없다고 보았다.`);
      else
        add(subA(e), false, 5, `$${setTex(e)}$ 자체가 $A$의 원소이므로 $${setTex(e)}\\subset A$라고 보아 원소와 부분집합을 혼동했다.`);
    }
    add(subA(S(e)), true, 11, `$${elTex(e)}\\in A$이면 $${elTex(e)}\\subset A$이어야 하고 $\\{${elTex(e)}\\}\\subset A$는 아니라고 보았다.`);
    if (!has(a, S(e)))
      add(inA(S(e)), false, 13, `$${elTex(e)}\\in A$이므로 $\\{${elTex(e)}\\}\\in A$라고 보았다.`);
  }
  // 8 · 9 · 10: 공집합
  if (has(a, EMPTY))
    add(inA(EMPTY), true, 10, "공집합은 원소가 없으므로 다른 집합의 원소가 될 수 없다고 보았다.");
  else
    add(inA(EMPTY), false, 8, "공집합은 모든 집합의 부분집합이므로 원소이기도 하다고 보았다.");
  add(subA(EMPTY), true, 9, "공집합 $\\varnothing$ 자체가 $A$의 원소로 적혀 있지 않아 $\\varnothing\\subset A$가 아니라고 보았다.");
  return out;
}
/** 꼴이 고르게 n 개(같은 꼴은 뒤로) */
export function spread(list: readonly Statement[], n: number): Statement[] {
  const seen = new Map<number, number>();
  return [...list]
    .map((s, i) => {
      const r = seen.get(s.kind) ?? 0;
      seen.set(s.kind, r + 1);
      return { s, r, i };
    })
    .sort((x, y) => x.r - y.r || x.i - y.i)
    .slice(0, n)
    .map(({ s }) => s);
}
/** 수 1 ~ 4 의 이름을 바꾼 것끼리 같은 열쇠 */
export function shapeKey(a: SetV): string {
  const perms = (xs: number[]): number[][] =>
    xs.length <= 1
      ? [xs]
      : xs.flatMap((x, i) =>
          perms(xs.filter((_, j) => j !== i)).map((p) => [x, ...p]),
        );
  const rename = (e: El, m: number[]): El =>
    typeof e === "number" ? m[e - 1] : setOf(e.set.map((x) => rename(x, m)));
  return perms([1, 2, 3, 4])
    .map((m) => keyOf(rename(a, m)))
    .sort()[0];
}
/** 묶음 E 의 집합들(원소 1 ~ 4) */
export const SHAPES: readonly SetV[] = [
  S(1, S(2), S(1, 2)),
  S(1, 2, S(1), S(3)),
  S(EMPTY, 1, S(1)),
  S(1, S(1), S(1, 2)),
  S(S(1), 2, S(2, 3)),
  S(1, 2, S(1, 2)),
  S(EMPTY, S(1), 2, 3),
  S(S(1), S(1, 2), 3),
  S(1, S(2), 3, S(1, 3)),
  S(EMPTY, 1, S(2), S(1, 2)),
  S(S(EMPTY), 1, 2),
  S(2, S(1), S(EMPTY)),
  S(1, S(1), S(2), 2),
  S(S(1, 2), S(3), 3, 4),
  S(EMPTY, S(EMPTY), 1),
  S(1, S(2, 3), 2, S(1)),
  S(S(1), S(2), S(1, 2)),
  S(1, 2, 3, S(1, 2, 3)),
];
