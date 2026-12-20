import { mark, only, requireCondition, written } from "../foundations/shared";
import {
  figured,
  prompt,
  sameFigure,
} from "../m1ClaudeSubscriptionReinforce20261218/shared";
import type { ReasoningFamily } from "../types";

export { only, requireCondition };
export const prefix = "reasoning-g5-r20261221-ch25-";
const sections = [
  "직사각형 6개로 둘러싸인 도형",
  "정사각형 6개로 둘러싸인 도형",
  "직육면체의 성질",
  "직육면체의 겨냥도",
  "정육면체의 전개도",
  "직육면체의 전개도",
] as const;
const tiers = { lower: "심화하", middle: "심화중", high: "심화상" } as const;

export const m = (n: string | number) => "$" + n + "$";
export const cm = (n: number) => m(n) + " cm";
export const nums = (ns: readonly number[]) => ns.map(m).join(", ");
export const eq = (expr: string, result: number) => m(expr + "=" + result);
export const mul = (a: number, b: number) => eq(a + "\\times" + b, a * b);
export const div = (a: number, b: number) => eq(a + "\\div" + b, a / b);
export const name = (id: string) => m("\\mathrm{" + id + "}");
export const line = (id: string) => m("\\overline{\\mathrm{" + id + "}}");
export const sum = (ns: readonly number[]) => ns.reduce((a, b) => a + b, 0);
export const range = (first: number, last: number) =>
  Array.from({ length: Math.max(0, last - first + 1) }, (_, k) => first + k);

export const earlier = {
  segment: "e3-1-2-1-c1",
  right: "e3-1-2-2-c4",
  square: "e4-2-4-7-c3",
  rectangle: "e4-2-4-7-c2",
  perpendicular: "e4-2-4-1-c2",
  parallel: "e4-2-4-2-c1",
  pattern: "e4-1-6-1-c1",
  inverse: "e3-1-3-2-c1",
  exact: "e3-2-2-3-c2",
  factors: "e5-1-2-2-c2",
  multiples: "e5-1-2-1-c2",
  limits: "e5-2-1-1-c3",
  perimeter: "e5-1-6-1-c3",
  rectangleArea: "e5-1-6-2-c2",
  squareArea: "e5-1-6-2-c3",
  congruent: "e5-2-3-1-c2",
} as const;
export const solidConcept = (lesson: number, concept: number) =>
  `e5-2-5-${lesson}-c${concept}`;

type Triple<T> = readonly [T, T, T];
export type Figure = Record<string, unknown>;
type Task<V extends readonly number[]> = {
  key: string;
  title: string;
  tier: keyof typeof tiers;
  insight: string;
  prerequisites: readonly string[];
  prompt: string;
  editions: readonly [V, V, V, V];
  rubric: Triple<
    readonly [partial: string, alternative: string, error: string]
  >;
  explain(values: V): readonly [answer: string, ...steps: Triple<string>];
  check(
    values: V,
    figure?: Figure,
  ): readonly [answer: string, ...evidence: Triple<string>];
  figure?(values: V): Figure;
};

export function lesson(section: 1 | 2 | 3 | 4 | 5 | 6) {
  return function family<const V extends readonly number[]>(
    task: Task<V>,
  ): ReasoningFamily {
    const question = prompt(task.prompt);
    const source = {
      id: prefix + task.key,
      section: `2-5-${section} ${sections[section - 1]}`,
      grade: "초5" as const,
      difficulty: tiers[task.tier],
      title: task.title,
      insight: task.insight,
      prerequisites: task.prerequisites,
      directSelectionOnly: true as const,
      cases: task.editions.map((values) => {
        const [answer, ...steps] = task.explain(values);
        const [first, second, third] = task.rubric;
        return {
          parameters: { values: [...values] },
          branch: task.key,
          content: question.print(values),
          answer,
          steps: steps.flatMap((paragraph) => paragraph.split(/(?<=\.) /u)),
          methods: [
            mark(steps[0], ...first),
            mark(steps[1], ...second),
            mark(steps[2], ...third),
          ] as const,
          ...(task.figure && { figureSpec: task.figure(values) }),
        };
      }),
    };
    const inspect = (content: string, figure?: Figure) => {
      const values = question.parse(content) as unknown as V;
      if (task.figure && figure) sameFigure(figure, task.figure(values));
      const [answer, ...evidence] = task.check(values, figure);
      return { answer, methods: evidence.map((text) => [text]) };
    };
    return task.figure
      ? figured({ ...source, inspect })
      : written({ ...source, inspect });
  };
}
