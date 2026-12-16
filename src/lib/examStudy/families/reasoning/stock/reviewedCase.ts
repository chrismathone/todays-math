import type { ReasoningCase, ReasoningFamily } from "../types";

type Spec = {
  code: string;
  grade: ReasoningFamily["grade"];
  difficulty?: ReasoningFamily["difficulty"];
  geometryPoints?: string;
  section: string;
  title: string;
  insight: string;
  content: string;
  steps: string[];
  methods: ReasoningCase["methods"];
  expected: string;
  calculate: (visible: string) => {
    answer: string;
    facts: readonly [readonly string[], readonly string[]];
  };
};

export function task(spec: Spec) {
  const author: ReasoningFamily = {
    id: "reasoning-stock-" + spec.code,
    grade: spec.grade,
    section: spec.section,
    geometryPoints: spec.geometryPoints,
    title: spec.title,
    difficulty: spec.difficulty ?? "심화하",
    insight: spec.insight,
    cases: [
      {
        // These drafts are reviewed one at a time. Their identity derives from the givens.
        parameters: { statement: spec.content },
        branch: spec.title,
        content: spec.content,
        answer: spec.expected,
        steps: spec.steps,
        methods: spec.methods,
      },
    ],
    solve: (visible) => spec.calculate(visible).answer,
    methodEvidence: (visible) => spec.calculate(visible).facts,
  };
  return author;
}

export function m3StockTask(spec: Omit<Spec, "grade">) {
  const author = task({ ...spec, grade: "중3" });
  return {
    ...author,
    id: author.id.replace(/^reasoning-stock-m3-/, "reasoning-m3-stock-"),
  };
}

export const mark = (
  full: string,
  partial: string,
  alternative: string,
  error: string,
) => ({ full, partial, alternative, error });
