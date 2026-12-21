import { n, unitNum } from "@/lib/elementary/format";
import { mark, only, requireCondition, written } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { mark, n, only, range, requireCondition };
export const prefix = "reasoning-g3-r20261221-ch15-";
export const add = (...terms: number[]) =>
  n(terms.join("+") + "=" + terms.reduce((total, term) => total + term, 0));
export const sub = (a: number, b: number) => n(`${a}-${b}=${a - b}`);
export const mul = (a: number, b: number) =>
  n(String.raw`${a}\times${b}=${a * b}`);
export const div = (a: number, b: number) =>
  n(String.raw`${a}\div${b}=${a / b}`);
export const mm = (value: number) => unitNum(value, "mm");
export const cm = (value: number) => unitNum(value, "cm");
export const meters = (value: number) => unitNum(value, "m");
export const seconds = (value: number) => `${n(value)}초`;
export const duration = (value: number) =>
  `${n(Math.floor(value / 60))}분 ${seconds(value % 60)}`;
export const hours = (value: number) =>
  `${n(Math.floor(value / 3600))}시간 ${duration(value % 3600)}`;
export function halvingWork(value: number) {
  const groups = [Math.floor(value / 200), Math.floor((value % 200) / 20)];
  const remainder = value % 20;
  const chunks = [groups[0] * 200, groups[1] * 20, remainder].filter(Boolean);
  const halves = chunks.map((chunk) => chunk / 2);
  return `${value >= 200 ? "이백씩, 이십씩 묶고 나머지를 따로 두면" : "이십씩 묶고 나머지를 따로 두면"} ${chunks.map(n).join(", ")}으로 나눌 수 있다. 각 부분의 반은 ${halves.map(n).join(", ")}이고, 얻은 양은 모두 ${halves.length > 1 ? add(...halves) : n(halves[0])}이다.`;
}
export const names = ["가", "나", "다", "라"] as const;
export const chooseTwo = (length: number) =>
  range(0, length - 1).flatMap((i) =>
    range(i + 1, length - 1).map((j) => [i, j] as const),
  );

export const prerequisite = {
  add: "e3-1-1-1-c2",
  carry: "e3-1-1-2-c2",
  subtract: "e3-1-1-3-c2",
  borrow: "e3-1-1-3-c3",
  borrowZero: "e3-1-1-4-c2",
  groups: "e3-1-3-2-c1",
  split: "e3-1-3-2-c2",
  tens: "e3-1-4-1-c2",
  millimeters: "e3-1-5-1-c2",
  ruler: "e3-1-5-1-c3",
  kilometers: "e3-1-5-2-c2",
  seconds: "e3-1-5-4-c1",
  convert: "e3-1-5-4-c3",
  addTime: "e3-1-5-5-c1",
  carryTime: "e3-1-5-5-c2",
} as const;

const sections = [
  "1-5-1 1cm보다 작은 단위",
  "1-5-2 1m보다 큰 단위",
  "1-5-3 길이와 거리를 어림하고 재어 보기",
  "1-5-4 1분보다 작은 단위",
  "1-5-5 시간의 덧셈",
  "1-5-6 시간의 뺄셈",
] as const;

type Facts = readonly string[];
type Evidence = readonly [Facts, Facts, Facts];
type Model = [readonly number[], MethodMark, MethodMark, MethodMark];

export function family<const Given extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5 | 6;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly Given[];
  answer(values: readonly number[]): string;
  explain(values: Given): Model;
  solve(values: Given): [readonly number[], Evidence];
}) {
  const { key, lesson, prompt, editions, answer, explain, solve, ...metadata } =
    config;
  const neutral = (text: string) =>
    text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)(?![가-힣])/g, "$~");
  const pattern = new RegExp(
    "^" +
      neutral(prompt)
        .split("@")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,3})") +
      "$",
  );
  const print = (values: readonly number[]) => {
    let index = 0;
    const question = prompt.replace(/@/g, () => String(values[index++]));
    requireCondition(index === values.length);
    return reasoningJosa(question);
  };
  return written({
    ...metadata,
    id: prefix + key,
    grade: "초3",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((values) => {
      const [result, ...methods] = explain(values);
      const solution = response(answer(result), ...methods);
      return {
        parameters: { values: [...values] },
        branch: key,
        content: print(values),
        ...solution,
        steps: solution.steps.flatMap((paragraph) =>
          paragraph.split(/(?<=\.) /),
        ),
      };
    }),
    inspect(content) {
      const match = pattern.exec(neutral(content));
      requireCondition(match !== null);
      const values = match.slice(1).map(Number);
      requireCondition(print(values) === content);
      const [result, evidence] = solve(values as unknown as Given);
      return proof(answer(result), ...evidence);
    },
  });
}
