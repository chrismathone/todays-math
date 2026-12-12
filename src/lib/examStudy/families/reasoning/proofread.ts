import {
  reviewGeometryText,
  type GeometryEdit,
} from "@/lib/math/geometryNotation";
import { typesetCircleMath } from "./circle/typeset";
import type { MethodMark, ReasoningCase, ReasoningFamily } from "./types";

export interface ReasoningEdit extends GeometryEdit {
  field: string;
}

/** Reject unreviewed teaching prompts and step numbers in model answers.
 * Preserve the internally ordered evidence for checks and partial marks. */
export function checkSolutionProse(lines: readonly string[]) {
  for (const line of lines) {
    if (
      /[?？]|(?:^|\n)\s*(?:\d{1,2}[.)](?!\d)|\(\d+\)|[①-⑳]|(?:제\s*)?\d+\s*단계|STEP\b)/iu.test(
        line,
      )
    )
      throw new Error(
        "해설은 물음과 단계 번호를 빼고 문단으로 작성합니다. " +
          line.slice(0, 75),
      );
  }
}

export function reviewReasoningText(author: ReasoningFamily, value: string) {
  const r = reviewGeometryText(value, author.geometryPoints);
  if (
    author.id === "reasoning-m3-circle-perpendicular-feet" ||
    author.id === "reasoning-m3-circle-parallel-chord"
  ) {
    const next = typesetCircleMath(r.text);
    if (next !== r.text)
      r.edits.push({ role: "angle", before: r.text, after: next });
    r.text = next;
  }
  return r;
}

/** Run on the author input and again after correction. Only presentation
 * can be repaired. Ambiguous labels require author review. */
export function proofreadReasoningCase(
  author: ReasoningFamily,
  task: ReasoningCase,
) {
  const changes: ReasoningEdit[] = [];
  const print = (field: string, value: string) => {
    const first = reviewReasoningText(author, value);
    const second = reviewReasoningText(author, first.text);
    if (
      first.issues.length ||
      second.issues.length ||
      second.text !== first.text
    ) {
      throw new Error(
        [
          author.id,
          field,
          ...first.issues,
          ...second.issues,
          value,
          first.text,
          second.text,
        ].join("\n"),
      );
    }
    changes.push(...first.edits.map((c) => ({ ...c, field })));
    return first.text;
  };
  checkSolutionProse(task.steps);
  const methods = task.methods.map((m, i): MethodMark => ({
    full: print(`채점 ${i + 1}`, m.full),
    partial: print(`부분점수 ${i + 1}`, m.partial),
    alternative: print(`다른 풀이 ${i + 1}`, m.alternative),
    error: print(`오류 ${i + 1}`, m.error),
  }));
  const corrected: ReasoningCase = {
    ...task,
    content: print("발문", task.content),
    answer: print("정답", task.answer),
    steps: task.steps.map((s, i) => print(`풀이 ${i + 1}`, s)),
    methods: [methods[0], methods[1], ...methods.slice(2)],
  };
  return { corrected, changes, insight: print("난도 근거", author.insight) };
}
