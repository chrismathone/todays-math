/**
 * HC20202 A3 — 두 집합의 원소로 만든 집합 {x○y ∣ x∈A, y∈B} 의 원소의 개수(응용 단답형 · 묶음 D).
 * 같은 값은 한 원소로 세므로 n(C) 는 짝의 수 n(A)·n(B) 보다 작다.
 *
 * HC20201 의 연산으로 만든 집합(A2 · A6, 원소의 합을 묻는다)과 같은 (A, B, 연산)은 쓰지 않는다 — 그 차시의 고정표에
 * 든 조건의 열쇠(`opTwin`)를 빼고 고른다. 같은 값이 둘 이상 겹쳐 «짝의 수»가 늘 다른 답이 된다.
 */
import { int, need, res } from "../../check";
import { spec } from "../../spec";
import { FIXED } from "../HC20201/fixed";
import { made, opTwin, OPS, SMALL } from "../HC20201/ops";
import { nums } from "../sets/core";

/** [연산(0 합 · 1 곱 · 2 차), A 의 차례, B 의 차례] — 차례는 `SMALL` 의 것 */
type A = [number, number, number];
/** HC20201 이 이미 쓴 (A, B, 연산)의 열쇠 */
const USED = new Set(
  ["operation-set-pick", "operation-set-explain"].flatMap((k) =>
    (FIXED[k] ?? []).map((a) => opTwin(...(a as [number, number, number]))),
  ),
);
const OP_TEX = ["x+y", "xy", "x-y"];

export const countOperationSet = spec<A>({
  key: "count-operation-set",
  format: "단답형",
  difficulty: "응용",
  title: "두 집합의 원소로 만든 집합의 원소의 개수",
  ability: "calculation",
  plan: "x 와 y 의 짝마다 값을 구해 모으고, 같은 값은 한 번만 세어 원소의 개수를 구한다.",
  why: "짝마다의 값을 빠짐없이 구한 뒤, 같은 값이 여러 번 나오면 한 원소로 세야 한다.",
  concepts: [3],
  pre: [],
  bundle: "D",
  prompt: OP_TEX.map(
    (t) =>
      `두 집합 $A=\\{@\\}$, $B=\\{@\\}$에 대하여 집합 $C=\\{${t}\\mid x\\in A,\\ y\\in B\\}$일 때, $n(C)$의 값을 구하시오.`,
  ),
  args: [],
  more: {
    domain: "원소 둘 ~ 셋인 작은 정수의 집합 스물하나 가운데 둘 · 연산 셋",
    when: "같은 값이 둘 이상 겹치고 원소가 넷 이상이다. HC20201 의 연산으로 만든 집합과 같은 조건이 아니다.",
    branch: "합 / 곱 / 차",
    load: "짝 아홉 개 이하",
    each: () => {
      const out: A[] = [];
      for (const op of [0, 1, 2])
        for (let i = 0; i < SMALL.length; i += 1)
          for (let j = 0; j < SMALL.length; j += 1) out.push([op, i, j]);
      return out;
    },
    test: (op, i, j) => {
      const { values, set } = made(op, i, j);
      return (
        (USED.has(opTwin(op, i, j)) && "HC20201 이 쓴 조건") ||
        (values.length - set.set.length < 2 && "겹치는 값이 적음") ||
        (set.set.length < 4 && "원소가 적음") ||
        (i === j && "두 집합이 같음") ||
        // 합 · 차에서 0 은 «0 을 더함 · 0 에서 뺌» 찌꺼기를 낸다
        (op !== 1 &&
          (SMALL[i]!.includes(0) || SMALL[j]!.includes(0)) &&
          "합 · 차에 0")
      );
    },
    count: 10,
    // 맞바꿈 · 평행이동 · 배수 · 부호 · x−y 를 y 의 부호를 바꾼 x+y 로(HC20201 과 같은 열쇠)
    twin: (op, i, j) => opTwin(op, i, j),
    same: (op, i, j) => [`op:${opTwin(op, i, j)}`],
    // 묶음의 판단(같은 값은 한 원소)을 빼면 짝의 수가 된다
    drop: (op, i, j) => `$${made(op, i, j).values.length}$`,
  },
  make(op, i, j) {
    const [a, b] = [SMALL[i]!, SMALL[j]!];
    const [show, f] = [OPS[op]![1], OPS[op]![2]];
    const { set } = made(op, i, j);
    const xs = nums(set);
    const rows = a.map(
      (x) =>
        `$x=${x}$일 때 ${b.map((y) => `$${show(x, y)}=${f(x, y)}$`).join(", ")}`,
    );
    return {
      branch: ["합", "곱", "차"][op]!,
      form: op,
      slots: [a.join(", "), b.join(", ")],
      answer: `$${xs.length}$`,
      steps: [
        `$x$와 $y$의 짝마다 $${OP_TEX[op]}$의 값을 구하면 다음과 같다.`,
        ...rows.map((r, k) => `${r}${k < rows.length - 1 ? "" : "이다."}`),
        `짝의 수보다 값의 종류가 적다. 같은 값은 한 원소이므로 $C=\\{${xs.join(", ")}\\}$이다.`,
        `따라서 $n(C)=${xs.length}$이다.`,
      ],
    };
  },
  check(slots, form) {
    const [a, b] = slots.map((s) =>
      String(s)
        .split(",")
        .map((t) => int(t.trim())),
    );
    need(a!.length >= 2 && b!.length >= 2);
    // 원소나열법의 원소는 서로 다르게 적는다
    need(
      new Set(a).size === a!.length && new Set(b).size === b!.length,
      "같은 원소를 두 번 적었다",
    );
    const f = [
      (x: number, y: number) => x + y,
      (x: number, y: number) => x * y,
      (x: number, y: number) => x - y,
    ][form]!;
    const values = a!.flatMap((x) => b!.map((y) => f(x, y)));
    const xs = [...new Set(values)].sort((s, t) => s - t);
    need(values.length - xs.length >= 2);
    return res(xs.length, xs, [xs.length]);
  },
});
