/**
 * HC20201 A6 — {x○y ∣ x∈A, y∈B}의 원소의 개수와 합을 표로 구하고 서술한다(응용 서술형 · 묶음 D).
 * A2 와 같은 판단(같은 값은 한 원소)에 «원소의 개수»를 더 묻는다. 채점 줄 다섯: 모든 짝 → 겹치는 값 → 원소나열 →
 * 개수 → 합. 흔한 오류는 줄마다 그 잘못대로 끝까지 계산하면 (개수, 합)이 정답과 다르다(`audit`가 센다).
 */
import { eq, int, need, res } from "../../check";
import { spec } from "../../spec";
import { nums, setOf, sum } from "../sets/core";
import { rosterTex, sumTex } from "../sets/fmt";
import { pairFacts } from "./operation-set-pick";
import {
  made,
  OP_NAME,
  OPS,
  opCandidates,
  opTwin,
  pairsTex,
  SMALL,
} from "./ops";

/** [연산, A 의 차례, B 의 차례] */
type A = [number, number, number];
const list = (xs: readonly number[]) => xs.join(", ");
const pair = (xs: readonly number[]) =>
  [setOf(xs).set.length, sum(nums(setOf(xs)))] as const;

/** 줄마다의 흔한 오류를 끝까지 이어 간 (개수, 합) */
export function errorsA6(op: number, i: number, j: number) {
  const [a, b, f] = [SMALL[i], SMALL[j], OPS[op][2]];
  const { values, set } = made(op, i, j);
  const xs = nums(set);
  const neg = xs.some((v) => v < 0);
  return {
    pairs: pair(a.flatMap((x) => a.map((y) => f(x, y)))),
    dupes: [values.length, sum(values)] as const,
    roster: pair(
      a.flatMap((x) => b.filter((y) => y !== x).map((y) => f(x, y))),
    ),
    count: [a.length + b.length, sum(xs)] as const,
    total: [
      xs.length,
      neg ? sum(xs.map(Math.abs)) : xs[0] + xs.at(-1)!,
    ] as const,
  };
}
const dupesOf = (values: readonly number[]) =>
  [...new Set(values.filter((v, k) => values.indexOf(v) !== k))].sort(
    (s, t) => s - t,
  );

export const operationSetExplain = spec<A>({
  key: "operation-set-explain",
  format: "서술형",
  difficulty: "응용",
  title: "연산으로 만든 집합의 원소의 개수와 합",
  ability: "reasoning",
  plan: "모든 짝의 값을 표로 구하고, 같은 값은 한 원소로 보아 집합을 나열한 뒤 원소의 개수와 합을 구한다.",
  why: "짝의 수와 원소의 수가 다르다는 것을 밝히고, 같은 값을 한 번만 세어야 한다.",
  concepts: [6, 3],
  pre: [],
  bundle: "D",
  prompt: [
    "두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 집합 $C=\\{x+y\\mid x\\in A,\\ y\\in B\\}$의 모든 원소의 합을 $S$라 할 때, $n(C)$와 $S$의 값을 구하고, 그 과정을 서술하시오.",
    "두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 집합 $C=\\{xy\\mid x\\in A,\\ y\\in B\\}$의 모든 원소의 합을 $S$라 할 때, $n(C)$와 $S$의 값을 구하고, 그 과정을 서술하시오.",
    "두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 집합 $C=\\{x-y\\mid x\\in A,\\ y\\in B\\}$의 모든 원소의 합을 $S$라 할 때, $n(C)$와 $S$의 값을 구하고, 그 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "A, B 는 원소가 둘 · 셋인 작은 정수 집합 열여섯 가운데 둘, 연산은 합 · 곱 · 차",
    when: "같은 값이 둘 이상 겹치고 C 의 원소가 넷 이상이다. 줄마다의 흔한 오류를 끝까지 이어 간 (개수, 합)이 정답과 다르다.",
    branch: "연산 합 / 곱 / 차",
    load: "짝 아홉 개 이하",
    // 해설에 모든 짝의 식을 적으므로 «0을 더함» 같은 군더더기 식이 생기지 않게 0 이 든 집합은 뺀다.
    each: () =>
      opCandidates().filter(
        ([, i, j]) => !SMALL[i].includes(0) && !SMALL[j].includes(0),
      ),
    count: 10,
    twin: (op, i, j) => opTwin(op, i, j),
    // A2 와 같은 열쇠 — 같은 두 집합 · 연산은 차시 안에서 한 번만
    same: (op, i, j) => [`op:${op}|${list(SMALL[i])}|${list(SMALL[j])}`],
    drop: (op, i, j) => {
      const { values } = made(op, i, j);
      return `$n(C)=${values.length}$, $S=${sum(values)}$`;
    },
    audit: (op, i, j) => {
      const xs = nums(made(op, i, j).set);
      const right = `${xs.length},${sum(xs)}`;
      for (const [name, v] of Object.entries(errorsA6(op, i, j)))
        if (v.join(",") === right) return `오류 «${name}»의 답이 정답과 같다`;
      return false;
    },
  },
  make(op, i, j) {
    const { values, set } = made(op, i, j);
    const xs = nums(set);
    const total = sum(xs);
    const ds = dupesOf(values);
    const neg = xs.some((v) => v < 0);
    const [a, b] = [SMALL[i], SMALL[j]];
    return {
      branch: `연산 ${OP_NAME[op]}`,
      form: op,
      slots: [list(a), list(b)],
      answer: `$n(C)=${xs.length}$, $S=${total}$`,
      steps: [
        [
          `$x\\in A$, $y\\in B$인 짝은 $${a.length}\\times ${b.length}=${values.length}$개이고, 각 짝의 $${OPS[op][0]}$의 값은 $${pairsTex(op, i, j)}$이다.`,
          "모든 짝의 값을 구했다.",
          "가로에 $A$의 원소, 세로에 $B$의 원소를 놓은 표로 구해도 된다.",
          "$B$ 대신 $A$의 원소끼리 계산했다.",
        ],
        [
          `이 가운데 ${ds.map((v) => `$${v}$`).join(", ")}${ds.length > 1 ? "는 각각" : "는"} 두 번 이상 나온다.`,
          "겹치는 값을 찾았다.",
          "값을 작은 것부터 늘어놓아 같은 값을 찾아도 된다.",
          "같은 값을 다른 원소로 보아 짝의 수만큼 원소가 있다고 보았다.",
        ],
        [
          `집합에서 같은 원소는 한 번만 쓰므로 $C=${rosterTex(xs)}$이다.`,
          "원소나열법으로 나타냈다.",
          "수직선 위에 값을 찍어 빠짐없이 나열해도 된다.",
          "$x$와 $y$가 같은 짝을 뺐다.",
        ],
        [
          `따라서 $n(C)=${xs.length}$이다.`,
          "원소의 개수를 구했다.",
          `짝의 수 $${values.length}$에서 겹쳐 나온 횟수를 빼어 구해도 된다.`,
          `$n(C)$를 $n(A)+n(B)=${a.length + b.length}$로 보았다.`,
        ],
        [
          `$S=${sumTex(xs)}=${total}$이다.`,
          "모든 원소를 더했다.",
          "짝의 값을 모두 더한 뒤 겹쳐 나온 값을 겹친 횟수만큼 빼도 된다.",
          neg
            ? "음수인 원소의 부호를 빼고 더했다."
            : "가장 작은 원소와 가장 큰 원소만 더했다.",
        ],
      ],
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
    const xs = [...new Set(values)].sort((p, q) => p - q);
    need(xs.length < values.length);
    const total = xs.reduce((p, q) => p + q, 0);
    return res(
      `$n(C)=${xs.length}$, $S=${total}$`,
      [values.length, ...pairs],
      dupesOf(values),
      // 원소나열의 양 끝은 «\{»·«\}»에 붙어 수식 조각으로 읽히지 않는다 — 가운데 원소만 본다.
      xs.slice(1, -1),
      [eq("n(C)", xs.length)],
      [eq("S", total)],
    );
  },
});
