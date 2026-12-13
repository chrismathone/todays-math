import type { CoreDifficulty } from "@/contracts/difficulty";
import { reasoningJosa } from "../reasoningJosa";
import type { MethodMark, ReasoningCase, ReasoningFamily } from "../types";

/** The two branches differ in the reasoning required, not just their nouns.
 * Canonical parameters come from each problem's givens, never this loop index. */
export function variants(
  make: (i: number, alternate: boolean) => ReasoningCase,
) {
  return Array.from({ length: 8 }, (_, i) => [
    make(i, false),
    make(i, true),
  ]).flat();
}

export function mark(
  full: string,
  partial: string,
  alternative: string,
  error: string,
): MethodMark {
  return {
    full: reasoningJosa(full),
    partial: reasoningJosa(partial),
    alternative: reasoningJosa(alternative),
    error: reasoningJosa(error),
  };
}

type PrintedProof = {
  answer: string;
  /** Exact printed evidence expected in BOTH the solution and that scoring row. */
  methods: readonly (readonly string[])[];
};

type WrittenTask = Omit<
  ReasoningFamily,
  "solve" | "methodEvidence" | "difficulty"
> & {
  difficulty: Exclude<CoreDifficulty, "연산">;
  inspect(content: string): PrintedProof;
};

export function written({ inspect, ...source }: WrittenTask): ReasoningFamily {
  return {
    ...source,
    cases: source.cases.map((item) => ({
      ...item,
      content: reasoningJosa(item.content),
      answer: reasoningJosa(item.answer),
      steps: item.steps.map(reasoningJosa),
    })),
    solve(content, figure) {
      if (figure !== undefined) throw Error("발문에 없는 그림입니다.");
      return reasoningJosa(inspect(content).answer);
    },
    methodEvidence: (content) => inspect(content).methods,
  };
}

/** Only the exact printed question is valid. No appended/omitted instructions. */
export function read(content: string, pattern: RegExp) {
  const match = pattern.exec(content);
  if (!match || match[0] !== content)
    throw Error("서술형 발문의 조건을 확인하세요.");
  return match.slice(1);
}

export function requireCondition(ok: boolean): asserts ok {
  if (!ok) throw Error("주어진 조건으로 풀이를 확인할 수 없습니다.");
}

export function only<T>(matches: T[]): T {
  requireCondition(matches.length === 1);
  return matches[0];
}
