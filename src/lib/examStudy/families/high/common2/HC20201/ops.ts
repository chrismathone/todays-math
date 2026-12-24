/**
 * HC20201 A2 · A6 이 함께 쓰는 «연산으로 만든 집합» {x○y ∣ x∈A, y∈B}. 유형이 아니다(아무 spec 도 없다).
 */
import { nums, opSet, setOf, sum } from "../sets/core";

/** [발문의 식, 해설의 식(값을 넣은 꼴), 계산] */
export const OPS: readonly (readonly [
  string,
  (x: number, y: number) => string,
  (x: number, y: number) => number,
])[] = [
  ["x+y", (x, y) => `${x}+${y < 0 ? `(${y})` : y}`, (x, y) => x + y],
  [
    "xy",
    (x, y) => `${x < 0 ? `(${x})` : x}\\times ${y < 0 ? `(${y})` : y}`,
    (x, y) => x * y,
  ],
  ["x-y", (x, y) => `${x}-${y < 0 ? `(${y})` : y}`, (x, y) => x - y],
];
export const OP_NAME = ["합", "곱", "차"];
export const SMALL: readonly (readonly number[])[] = [
  [0, 1, 2],
  [1, 2, 3],
  [-1, 0, 1],
  [1, 3, 5],
  [0, 2, 4],
  [1, 2, 4],
  [-1, 1, 2],
  [0, 1, 3],
  [-2, 0, 2],
  [1, 3],
  [2, 4],
  [0, 1],
  [-1, 1],
  [1, 2],
  [-1, 2],
  [2, 3, 5],
];
/** 모든 짝의 값(겹침 포함)과 집합 */
export const made = (op: number, i: number, j: number) =>
  opSet(SMALL[i], SMALL[j], OPS[op][2]);
export const total = (op: number, i: number, j: number) =>
  sum(nums(made(op, i, j).set));
/** 같은 값이 둘 이상 겹치고, 원소가 넷 이상이며, 겹친 값을 다시 더하면 합이 달라지는 것만 */
export function opCandidates(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (const op of [0, 1, 2])
    for (let i = 0; i < SMALL.length; i += 1)
      for (let j = 0; j < SMALL.length; j += 1) {
        const { values, set } = made(op, i, j);
        if (
          values.length - set.set.length >= 2 &&
          set.set.length >= 4 &&
          sum(values) !== sum(nums(set))
        )
          out.push([op, i, j]);
      }
  return out;
}
/** 합 · 차는 평행이동, 곱은 부호로 같아지는 짝을 하나로 */
export function opTwin(op: number, i: number, j: number): string {
  const [a, b] = [SMALL[i], SMALL[j]];
  const norm = (xs: readonly number[]) =>
    xs.map((x) => x - Math.min(...xs)).join(" ");
  if (op === 1) {
    const sgn = (xs: readonly number[]) =>
      [...xs]
        .map(Math.abs)
        .sort((x, y) => x - y)
        .join(" ") + `|${xs.filter((x) => x < 0).length}`;
    return `×:${[sgn(a), sgn(b)].sort().join("/")}`;
  }
  const pair = [norm(a), norm(b)];
  return `${op === 0 ? "+" : "-"}:${op === 0 ? pair.sort().join("/") : pair.join("/")}`;
}
/** 흔한 잘못마다 그 잘못대로 다시 계산한 원소의 합 */
export function opSlips(op: number, i: number, j: number): [number, string][] {
  const [a, b, f] = [SMALL[i], SMALL[j], OPS[op][2]];
  const s = (xs: readonly number[]) => sum(nums(setOf(xs)));
  const { values } = made(op, i, j);
  const out: [number, string][] = [
    [
      sum(values),
      `같은 값을 나올 때마다 다시 더해 $${values.length}$개의 값을 모두 더했다.`,
    ],
    [
      s(a.flatMap((x) => a.map((y) => f(x, y)))),
      `$B$ 대신 $A$의 원소끼리 계산했다.`,
    ],
    [
      s(b.flatMap((x) => b.map((y) => f(x, y)))),
      `$A$ 대신 $B$의 원소끼리 계산했다.`,
    ],
    [
      s(a.flatMap((x) => b.filter((y) => y !== x).map((y) => f(x, y)))),
      `$x$와 $y$가 같은 짝을 뺐다.`,
    ],
  ];
  if (op === 2)
    out.push(
      [
        s(b.flatMap((y) => a.map((x) => f(y, x)))),
        `$x-y$ 대신 $y-x$를 계산했다.`,
      ],
      [
        s(a.flatMap((x) => b.map((y) => Math.abs(x - y)))),
        `뺀 값의 절댓값만 적었다.`,
      ],
    );
  return out;
}
/** 정답과도 서로도 다른 잘못만 */
export function distinctSlips(
  op: number,
  i: number,
  j: number,
): [number, string][] {
  const seen = new Set([total(op, i, j)]);
  return opSlips(op, i, j).filter(([v]) => !seen.has(v) && !!seen.add(v));
}
/** 해설의 표: 모든 짝의 값 */
export function pairsTex(op: number, i: number, j: number): string {
  const [a, b] = [SMALL[i], SMALL[j]];
  return a
    .map((x) =>
      b.map((y) => `${OPS[op][1](x, y)}=${OPS[op][2](x, y)}`).join(", "),
    )
    .join(", ");
}
