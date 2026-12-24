/**
 * HC20201 A2 — {x○y ∣ x∈A, y∈B}의 모든 원소의 합(응용 객관식 · 묶음 D «같은 값은 한 원소»의 첫 유형).
 * 오답은 저마다 흔한 잘못(같은 값을 다시 더함 · 한 집합끼리 계산 · 같은 짝을 뺌 · 빼는 차례)대로 다시 계산한 값이다.
 */
import { eq, int, need, res } from "../../check";
import { spec, type Wrong } from "../../spec";
import { nums, sum } from "../sets/core";
import { sumTex } from "../sets/fmt";
import {
  distinctSlips,
  made,
  OP_NAME,
  OPS,
  opCandidates,
  opTwin,
  pairsTex,
  SMALL,
  total,
} from "./ops";

/**
 * 검산 쪽: 발문의 두 집합에서 짝마다의 값과 «식=값»의 중간값. 해설은 짝마다 `x+y=값` 꼴로 적으므로 식을 이름으로
 * 찾는다(원소 하나를 바꾸어도 값의 모임이 같을 수 있어 값만으로는 못 가른다). 저작 쪽(`ops.ts`)을 가져오지 않는다.
 */
export function pairFacts(
  a: readonly number[],
  b: readonly number[],
  form: number,
) {
  const p = (v: number) => (v < 0 ? `(${v})` : `${v}`);
  const show = [
    (x: number, y: number) => `${x}+${p(y)}`,
    (x: number, y: number) => `${p(x)}\\times ${p(y)}`,
    (x: number, y: number) => `${x}-${p(y)}`,
  ][form];
  const f = [
    (x: number, y: number) => x + y,
    (x: number, y: number) => x * y,
    (x: number, y: number) => x - y,
  ][form];
  const values = a.flatMap((x) => b.map((y) => f(x, y)));
  const pairs = a.flatMap((x) => b.map((y) => eq(show(x, y), f(x, y))));
  return { values, pairs };
}

/** [연산, A 의 차례, B 의 차례] */
type A = [number, number, number];
const list = (xs: readonly number[]) => xs.join(", ");

export const operationSetPick = spec<A>({
  key: "operation-set-pick",
  format: "객관식",
  difficulty: "응용",
  title: "연산으로 만든 집합의 원소의 합",
  ability: "understanding",
  plan: "모든 짝의 값을 구하고, 같은 값은 한 원소로 보아 집합을 나열한 뒤 더한다.",
  why: "모든 짝을 빠짐없이 계산하고 같은 값을 한 번만 세어야 한다.",
  concepts: [6, 3],
  pre: [],
  bundle: "D",
  prompt: [
    "두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 집합 $C=\\{x+y\\mid x\\in A,\\ y\\in B\\}$의 모든 원소의 합은?",
    "두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 집합 $C=\\{xy\\mid x\\in A,\\ y\\in B\\}$의 모든 원소의 합은?",
    "두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 집합 $C=\\{x-y\\mid x\\in A,\\ y\\in B\\}$의 모든 원소의 합은?",
  ],
  args: [],
  more: {
    domain:
      "A, B 는 원소가 둘 · 셋인 작은 정수 집합 열여섯 가운데 둘, 연산은 합 · 곱 · 차",
    when: "같은 값이 둘 이상 겹치고 C 의 원소가 넷 이상이며, 겹친 값을 다시 더하면 합이 달라진다. 0 이 C 의 원소가 아니고, 같은 짝을 뺀 합도 정답과 다르다. 잘못 넷이 서로 다른 값을 낸다.",
    branch: "연산 합 / 곱 / 차",
    load: "짝 아홉 개 이하",
    // 해설에 모든 짝의 식을 적으므로 «0을 더함» 같은 군더더기 식이 생기지 않게 0 이 든 집합은 뺀다.
    each: () =>
      opCandidates().filter(
        ([op, i, j]) =>
          !SMALL[i].includes(0) &&
          !SMALL[j].includes(0) &&
          distinctSlips(op, i, j).length >= 4,
      ),
    count: 10,
    twin: (op, i, j) => opTwin(op, i, j),
    // A6 과 같은 열쇠 — 차시 안에서 두 유형이 같은 갈래를 두 번 쓰지 않는다(검토 1).
    same: (op, i, j) => [`op:${opTwin(op, i, j)}`],
    // 묶음의 판단(같은 값은 한 원소)을 빼면 모든 짝의 값을 더한 수가 된다.
    drop: (op, i, j) => `$${sum(made(op, i, j).values)}$`,
    audit: (op, i, j) => {
      const right = total(op, i, j);
      const slips = distinctSlips(op, i, j).slice(0, 4);
      if (slips.length < 4) return "잘못이 넷보다 적다";
      return slips.some(([v]) => v === right) && "잘못의 값이 정답과 같다";
    },
  },
  make(op, i, j) {
    const { set } = made(op, i, j);
    const xs = nums(set);
    const right = total(op, i, j);
    return {
      branch: `연산 ${OP_NAME[op]}`,
      form: op,
      slots: [list(SMALL[i]), list(SMALL[j])],
      answer: `$${right}$`,
      steps: [
        `$x\\in A$, $y\\in B$인 모든 짝에 대하여 $${OPS[op][0]}$의 값을 구하면 $${pairsTex(op, i, j)}$이다.`,
        `같은 값은 한 번만 원소로 쓰므로 $C=\\{${list(xs)}\\}$이다.`,
        `따라서 $C$의 모든 원소의 합은 $${sumTex(xs)}=${right}$이다.`,
      ],
      wrong: distinctSlips(op, i, j)
        .slice(0, 4)
        .map(([v, why]): Wrong => [v, why]),
    };
  },
  check(slots, form) {
    const [a, b] = slots.map((s) => s.split(",").map((t) => int(t.trim())));
    need(
      a.length >= 2 &&
        b.length >= 2 &&
        new Set(a).size === a.length &&
        new Set(b).size === b.length,
    );
    const { values, pairs } = pairFacts(a, b, form);
    const c = [...new Set(values)].sort((p, q) => p - q);
    // 같은 값이 겹치지 않으면 이 유형의 판단이 없다.
    need(c.length < values.length);
    const s = c.reduce((p, q) => p + q, 0);
    return res(s, [...pairs, s]);
  },
});
