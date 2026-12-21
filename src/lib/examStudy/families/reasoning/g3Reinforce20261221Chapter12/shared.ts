import { stableStringify } from "../../../identity";
import { mark, only, requireCondition } from "../foundations/shared";
import { proof, range, response } from "../lessons/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningFamily } from "../types";

export { line, point, points, ray, segment } from "../g3Reach/notation";
export { mark, only, range, requireCondition };
export const prefix = "reasoning-g3-r20261221-ch12-";
export const low = "심화하";
export const middle = "심화중";
export const high = "심화상";
export const m = (value: string | number) => "$" + value + "$";
export const cm = (value: number) => m(value + "\\,\\mathrm{cm}");
const directions = ["북쪽", "동쪽", "남쪽", "서쪽"];
export const direction = (index: number) => directions[((index % 4) + 4) % 4];
export const prior = {
  sum: "e3-1-1-1-c2",
  difference: "e3-1-1-3-c2",
  segment: "e3-1-2-1-c1",
  straight: "e3-1-2-1-c2",
  ray: "e3-1-2-1-c4",
  right: "e3-1-2-2-c4",
  rectangle: "e3-1-2-4-c1",
  opposite: "e3-1-2-4-c2",
} as const;

const sections = [
  "1-2-1 선분, 반직선, 직선",
  "1-2-2 각, 직각 알아보기",
  "1-2-3 직각삼각형 알아보기",
  "1-2-4 직사각형 알아보기",
  "1-2-5 정사각형 알아보기",
] as const;

type Evidence = string | number | readonly (string | number)[];
type Result = ReturnType<typeof response>;

export function explain(
  answer: string,
  opening: string,
  first: MethodMark,
  second: MethodMark,
  third: MethodMark,
  closing: string,
): Result {
  return response(answer, opening, first, second, third, closing);
}

export function family<const V extends readonly number[]>(config: {
  key: string;
  lesson: 1 | 2 | 3 | 4 | 5;
  difficulty: ReasoningFamily["difficulty"];
  title: string;
  insight: string;
  prerequisites: readonly string[];
  geometryPoints?: string;
  prompt: string;
  editions: readonly [V, V, V, V];
  figure?(input: V): Record<string, unknown>;
  explain(input: V): Result;
  check(input: V): readonly [string, Evidence, Evidence, Evidence];
}): ReasoningFamily {
  const { key, lesson, prompt, editions, figure, explain, check, ...metadata } =
    config;
  const neutral = (value: string) =>
    value.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
  const pattern = new RegExp(
    "^" +
      neutral(prompt)
        .split("@")
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(0|[1-9][0-9]{0,2})") +
      "$",
  );
  function print(input: readonly number[]) {
    let index = 0;
    const result = prompt.replace(/@/g, () => String(input[index++]));
    requireCondition(index === input.length);
    return reasoningJosa(result);
  }
  function inspect(content: string, spec: Record<string, unknown> | undefined) {
    const hit = pattern.exec(neutral(content));
    requireCondition(hit !== null);
    const input = hit.slice(1).map(Number) as unknown as V;
    requireCondition(print(input) === content);
    requireCondition(
      stableStringify(figure?.(input) ?? null) ===
        stableStringify(spec ?? null),
    );
    const [answer, ...evidence] = check(input);
    return proof(reasoningJosa(answer), ...evidence);
  }

  return {
    ...metadata,
    id: prefix + key,
    grade: "초3",
    section: sections[lesson - 1],
    directSelectionOnly: true,
    cases: editions.map((input) => ({
      branch: key,
      parameters: { givens: [...input] },
      content: print(input),
      ...explain(input),
      figureSpec: figure?.(input),
    })),
    solve(content, spec) {
      return inspect(content, spec).answer;
    },
    methodEvidence(content, spec) {
      return inspect(content, spec).methods;
    },
  };
}
