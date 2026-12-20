import { mark, requireCondition, written } from "../foundations/shared";
import { proof, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { ReasoningFamily } from "../types";

export { range } from "../lessons/shared";
export const tex = String.raw;
export const m = (body: string | number) => `$${body}$`;
export const cm = (n: number) => `${m(n)} cm`;
export const deg = (n: number) => m(tex`${n}^\circ`);
export const list = (values: readonly number[]) => values.map(m).join(", ");
export const pair = (x: number, y: number) => m(`(${x}, ${y})`);
export const names = (letters: string) => m(tex`\mathrm{${letters}}`);
export const side = (letters: string) => m(tex`\overline{\mathrm{${letters}}}`);
export const angle = (letters: string) => m(tex`\angle\mathrm{${letters}}`);
export const add = (...values: number[]) =>
  m(`${values.join("+")}=${values.reduce((a, b) => a + b, 0)}`);
export const sub = (a: number, b: number) => m(`${a}-${b}=${a - b}`);
export const mul = (a: number, b: number) => m(tex`${a}\times${b}=${a * b}`);
export const div = (a: number, b: number) => m(tex`${a}\div${b}=${a / b}`);
export const criterion = mark;

function sentences(paragraph: string) {
  return paragraph.split(/(?<=\.) (?=[가-힣$])/u);
}

export function result(...parts: Parameters<typeof response>) {
  const solution = response(...parts);
  return { ...solution, steps: solution.steps.flatMap(sentences) };
}

export const prefix = "reasoning-g5-r20261221-ch23-";
const sections = [
  "2-3-1 도형의 합동 알아보기",
  "2-3-2 합동인 도형의 성질 알아보기",
  "2-3-3 선대칭도형과 그 성질 알아보기",
  "2-3-4 점대칭도형과 그 성질 알아보기",
] as const;

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly V[];
  explain(values: V): ReturnType<typeof result>;
  solve(values: V): string;
}) {
  const { key, lesson, prompt, editions, explain, solve, ...metadata } = config;
  const neutral = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)(?![가-힣])/g, "$~");
  const parts = neutral(prompt).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9]\\d{0,2})") +
      "$",
  );
  function print(values: readonly number[]) {
    requireCondition(parts.length === values.length + 1);
    let index = 0;
    return reasoningJosa(prompt.replace(/@/g, () => String(values[index++])));
  }
  return written({
    ...metadata,
    grade: "초5",
    section: sections[lesson - 1],
    id: prefix + key,
    directSelectionOnly: true,
    cases: editions.map((values) => ({
      ...explain(values),
      content: print(values),
      branch: key,
      parameters: { values: [...values] },
    })),
    inspect(content) {
      const hit = pattern.exec(neutral(content));
      requireCondition(hit !== null);
      // The slots match the typed tuple. Read each given from the printed task.
      const values = hit.slice(1).map(Number) as unknown as V;
      requireCondition(print(values) === content);
      const answer = solve(values);
      const explanation = explain(values);
      requireCondition(answer === explanation.answer);
      return proof(
        answer,
        ...explanation.methods.map((method) => sentences(method.full)),
      );
    },
  });
}
