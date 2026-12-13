import type { CoreDifficulty } from "@/contracts/difficulty";
import { requireCondition, variants, written } from "../foundations/shared";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningCase } from "../types";
import { lessonTargets } from "./targets";

export { mark, only, requireCondition } from "../foundations/shared";

type Solution = Pick<ReasoningCase, "answer" | "steps" | "methods">;

// A scored line is also part of the model solution. A pupil can earn a
// method mark independently of later work and of the final answer.
export function response(
  answer: string,
  ...lines: (string | MethodMark)[]
): Solution {
  const scored = lines.filter(
    (line): line is MethodMark => typeof line !== "string",
  );
  requireCondition(scored.length >= 2 && scored.length <= 5);
  return {
    answer,
    steps: lines.map((line) => (typeof line === "string" ? line : line.full)),
    methods: [scored[0], scored[1], ...scored.slice(2)],
  };
}

type Fact = string | number;
export function proof(answer: string, ...evidence: (Fact | readonly Fact[])[]) {
  return {
    answer,
    methods: evidence.map((row) =>
      (typeof row === "object" ? row : [row]).map((f) =>
        typeof f === "number" ? `$${f}$` : f,
      ),
    ),
  };
}

export function range(first: number, last: number) {
  requireCondition(
    Number.isSafeInteger(first) &&
      Number.isSafeInteger(last) &&
      last - first <= 5000,
  );
  return Array.from(
    { length: Math.max(0, last - first + 1) },
    (_, i) => first + i,
  );
}

type Task = {
  title: string;
  difficulty: Exclude<CoreDifficulty, "연산">;
  insight: string;
  branches: readonly [string, string];
  /** Each @ is one visible number, in reading order, including inside TeX. */
  prompt: string | readonly [string, string];
  givens(index: number, alternate: boolean): number[];
  explain(values: readonly number[], secondForm: boolean): Solution;
  check(
    values: readonly number[],
    secondForm: boolean,
  ): ReturnType<typeof proof>;
};

// Neutralize only for locating number slots. The exact printed sentence,
// including postpositions, must match again after reading the conditions.
function neutral(text: string) {
  return text.replace(/\$(?:으로|로|을|를|이|가|은|는|과|와)/g, "$~");
}
function form(template: string) {
  const parts = neutral(template).split("@");
  const pattern = new RegExp(
    "^" +
      parts
        .map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("(-?\\d{1,13}(?:\\.\\d{1,6})?)") +
      "$",
  );
  const print = (values: readonly number[]) => {
    requireCondition(
      parts.length === values.length + 1 && values.every(Number.isFinite),
    );
    let at = 0;
    return reasoningJosa(template.replace(/@/g, () => String(values[at++])));
  };
  return {
    print,
    parse(content: string) {
      const hit = pattern.exec(neutral(content));
      if (!hit) return;
      const values = hit.slice(1).map(Number);
      if (print(values) === content) return values;
    },
  };
}

export function lesson(key: keyof typeof lessonTargets, task: Task) {
  const { grade, section } = lessonTargets[key];
  const {
    title,
    difficulty,
    insight,
    prompt,
    branches,
    givens,
    explain,
    check,
  } = task;
  const forms = (typeof prompt === "string" ? [prompt] : prompt).map(form);
  return written({
    id: `reasoning-${key}`,
    grade,
    section,
    title,
    difficulty,
    insight,
    cases: variants((i, alternate) => {
      const values = givens(i, alternate);
      const index = alternate && forms.length === 2 ? 1 : 0;
      return {
        parameters: { values, form: index },
        branch: branches[Number(alternate)],
        content: forms[index].print(values),
        ...explain(values, index === 1),
      };
    }),
    inspect(content) {
      for (const [i, f] of forms.entries()) {
        const values = f.parse(content);
        if (values) return check(values, i === 1);
      }
      throw Error("차시 과제의 조건을 읽을 수 없습니다.");
    },
  });
}
