/**
 * HC20201 A6 — {x○y ∣ x∈A, y∈B}를 원소나열법으로 나타내고 모든 원소의 합을 서술한다(응용 서술형 · 묶음 D).
 * A2 와 같은 판단(같은 값은 한 원소)을 원소나열과 함께 서술로 묻는다. 채점 줄 넷: 모든 짝 → 같은 값 → 원소나열 →
 * 합. 흔한 오류는 줄마다 그 잘못대로 끝까지 계산하면 합이 정답과 다르다(`audit`가 센다). n(C) 는 쓰지 않는다
 * (HC20202 의 기호 — 검토 4).
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { nums, sum } from "../sets/core";
import { rosterTex, sumTex } from "../sets/fmt";
import { pairFacts } from "./operation-set-pick";
import {
  made,
  OP_NAME,
  OPS,
  opCandidates,
  opTwin,
  pairsTex,
  sameDropped,
  SMALL,
} from "./ops";

/** [연산, A 의 차례, B 의 차례] */
type A = [number, number, number];
const list = (xs: readonly number[]) => xs.join(", ");

/**
 * 줄마다의 흔한 오류를 끝까지 이어 간 합. 한 실수는 그 실수가 나는 기준 하나에만 적는다(재검토 4 — «같은 짝을 뺐다»는
 * 짝을 만드는 기준 1 의 실수다).
 */
export function errorsA6(op: number, i: number, j: number) {
  const { values, set } = made(op, i, j);
  const xs = nums(set);
  const neg = xs.some((v) => v < 0);
  return {
    // 기준 1(짝을 만듦): x 와 y 가 같은 짝을 뺐다
    pairs: sameDropped(op, i, j),
    // 기준 2(같은 값): 같은 값을 다른 원소로 보았다
    dupes: sum(values),
    // 기준 3(나열): 두 번 이상 나온 값을 아예 뺐다
    roster: sum(xs.filter((v) => values.filter((w) => w === v).length === 1)),
    total: neg ? sum(xs.map(Math.abs)) : xs[0] + xs.at(-1)!,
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
  title: "연산으로 만든 집합을 나열하고 원소의 합 구하기",
  ability: "reasoning",
  plan: "모든 짝의 값을 표로 구하고, 같은 값은 한 원소로 보아 집합을 나열한 뒤 더한다.",
  why: "짝의 값 가운데 같은 것이 있음을 밝히고, 같은 값을 한 번만 세어 집합을 나열해야 한다.",
  concepts: [6, 3],
  pre: [],
  bundle: "D",
  // 원소의 개수 n(C) 는 HC20202 의 기호라 묻지 않는다(검토 4).
  prompt: [
    "두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 집합 $C=\\{x+y\\mid x\\in A,\\ y\\in B\\}$일 때, $C$를 원소나열법으로 나타내고 $C$의 모든 원소의 합을 구하는 과정을 서술하시오.",
    "두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 집합 $C=\\{xy\\mid x\\in A,\\ y\\in B\\}$일 때, $C$를 원소나열법으로 나타내고 $C$의 모든 원소의 합을 구하는 과정을 서술하시오.",
    "두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 집합 $C=\\{x-y\\mid x\\in A,\\ y\\in B\\}$일 때, $C$를 원소나열법으로 나타내고 $C$의 모든 원소의 합을 구하는 과정을 서술하시오.",
  ],
  args: [],
  more: {
    domain:
      "A, B 는 원소가 둘 · 셋인 작은 정수 집합 열여섯 가운데 둘, 연산은 합 · 곱 · 차",
    when: "같은 값이 둘 이상 겹치고 C 의 원소가 넷 이상이며 0 이 원소가 아니다. 줄마다의 흔한 오류(같은 짝을 뺌 포함)를 끝까지 이어 간 합이 정답과 다르다.",
    branch: "연산 합 / 곱 / 차",
    load: "짝 아홉 개 이하",
    // 해설에 모든 짝의 식을 적으므로 «0을 더함» 같은 군더더기 식이 생기지 않게 0 이 든 집합은 뺀다.
    each: () =>
      opCandidates().filter(
        ([, i, j]) => !SMALL[i].includes(0) && !SMALL[j].includes(0),
      ),
    count: 10,
    twin: (op, i, j) => opTwin(op, i, j),
    // A2 와 같은 열쇠 — 맞바꿈 · 평행이동 · 배수 · 부호로 같아지는 갈래는 차시 안에서 한 번만(검토 1)
    same: (op, i, j) => [`op:${opTwin(op, i, j)}`],
    drop: (op, i, j) => `$${sum(made(op, i, j).values)}$`,
    audit: (op, i, j) => {
      const right = sum(nums(made(op, i, j).set));
      for (const [name, v] of Object.entries(errorsA6(op, i, j)))
        if (v === right) return `오류 «${name}»의 합이 정답과 같다`;
      return false;
    },
  },
  make(op, i, j) {
    const { values, set } = made(op, i, j);
    const xs = nums(set);
    const total = sum(xs);
    const ds = dupesOf(values);
    const neg = xs.some((v) => v < 0);
    const e = errorsA6(op, i, j);
    const [a, b] = [SMALL[i], SMALL[j]];
    return {
      branch: `연산 ${OP_NAME[op]}`,
      form: op,
      slots: [list(a), list(b)],
      answer: `$${total}$`,
      steps: [
        [
          `$x\\in A$, $y\\in B$인 짝은 $${a.length}\\times ${b.length}=${values.length}$개이고, 각 짝의 $${OPS[op][0]}$의 값은 $${pairsTex(op, i, j)}$이다.`,
          "짝의 값을 구했으나 빠뜨린 짝이 있다.",
          "가로에 $A$의 원소, 세로에 $B$의 원소를 놓은 표로 구해도 된다.",
          `$x$와 $y$가 같은 짝을 뺐다(원소의 합 $${e.pairs}$).`,
        ],
        [
          `이 가운데 ${ds.map((v) => `$${v}$`).join(", ")}${ds.length > 1 ? "는 각각" : "는"} 두 번 이상 나온다.`,
          "같은 값이 있음을 밝혔으나 그런 값을 다 찾지 못했다.",
          "같은 값을 따로 적지 않았어도, 같은 값을 한 번만 써서 $C$를 바르게 나타냈으면 이 기준의 점수를 준다.",
          `같은 값을 다른 원소로 보아 짝의 값을 모두 원소로 썼다(원소의 합 $${e.dupes}$).`,
        ],
        [
          `집합에서 같은 원소는 한 번만 쓰므로 $C=${rosterTex(xs)}$이다.`,
          "같은 값을 한 번만 썼으나 원소를 하나 빠뜨리거나 더 넣었다.",
          "수직선 위에 값을 찍어 빠짐없이 나열해도 된다.",
          `두 번 이상 나온 값을 아예 빼고 나열했다(원소의 합 $${e.roster}$).`,
        ],
        [
          `$C$의 모든 원소의 합은 $${sumTex(xs)}=${total}$이다.`,
          "원소를 모두 더하는 식은 맞으나 계산이 틀렸다.",
          "짝의 값을 모두 더한 뒤, 같은 값마다 한 번만 남기고 나머지를 모두 빼도 된다.",
          neg
            ? `음수인 원소의 부호를 빼고 더해 $${e.total}$로 보았다.`
            : `가장 작은 원소와 가장 큰 원소만 더해 $${e.total}$로 보았다.`,
        ],
        `따라서 $C=${rosterTex(xs)}$이고, 구하는 합은 $${total}$이다.`,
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
      total,
      [values.length, ...pairs],
      dupesOf(values),
      // 원소나열의 양 끝은 «\{»·«\}»에 붙어 수식 조각으로 읽히지 않는다 — 가운데 원소만 본다.
      xs.slice(1, -1),
      [total],
    );
  },
});
