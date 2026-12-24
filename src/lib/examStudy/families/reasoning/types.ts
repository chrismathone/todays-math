import type { CanonicalParams } from "@/contracts/examStudy.contract";
import type { ReasoningDifficulty } from "@/contracts/difficulty";

/** One whole response with a distinct mark for its final conclusion. */
export const REASONING_REQUIREMENT_ID = "reasoning-explain";

/** Each finite case is defined only by the mathematical givens, never the seed. */
export type ReasoningGrade =
  | "초3"
  | "초4"
  | "초5"
  | "초6"
  | "중1"
  | "중2"
  | "중3"
  | "공통수학1"
  | "공통수학2";

export interface MethodMark {
  /** Observable evidence for two points, with a meaningful one-point intermediate. */
  full: string;
  partial: string;
  alternative: string;
  error: string;
  /** Earlier method criteria (0-based) this one carries forward from. Omitted: every earlier one. */
  after?: readonly number[];
  /**
   * 이 기준의 배점. 없으면 2. 1점이면 부분 점수를 두지 않는다(`partial` 은 쓰지 않는다 — 1점이 만점과 같아진다).
   * 2 · 3 점은 부분 점수 1점 하나.
   */
  points?: 1 | 2 | 3;
  /** 채점 기준표의 «근거» 글. 없으면 «풀이 근거 n». */
  evidence?: string;
}

export interface ReasoningCase {
  parameters: CanonicalParams;
  /** Structural variation within a strategy, e.g. an endpoint included or excluded. */
  branch: string;
  content: string;
  answer: string;
  /** Complete, grade-appropriate explanation in order, including why no case is missed. */
  steps: readonly string[];
  /** Two marks per method criterion, one point for the answer added by the adapter. */
  methods: readonly [MethodMark, MethodMark, ...MethodMark[]];
  /** 답 기준의 흔한 오류. 없으면 공통 글(«답의 일부가 빠지거나 …»). 답 기준의 배점 1점은 그대로. */
  answerError?: string;
  figureSpec?: Record<string, unknown>;
}

export interface ReasoningFamily {
  id: string;
  grade: ReasoningGrade;
  section: string;
  /** Exclude this family from versioning recipes that cannot select it. */
  directSelectionOnly?: true;
  /** Concepts from earlier lessons used in the solution. Lesson anchors stay separate. */
  prerequisites?: readonly string[];
  /** Only points in the diagram and possible auxiliary construction. */
  geometryPoints?: string;
  title: string;
  difficulty: ReasoningDifficulty;
  /** Why the shortest grade-appropriate solution needs this inference. */
  insight: string;
  cases: readonly ReasoningCase[];
  /** Optional verified cycle, expressed as indices into the authored cases. */
  practiceOrder?: readonly number[];
  /** Re-solve using only visible givens. Reject malformed prompts by throwing.
   * Do not consult cases, generator answers, seeds, or the author's solving helper. */
  solve(content: string, figureSpec?: Record<string, unknown>): string;
  /** Ordered mathematical evidence for each method, derived from the printed givens. */
  methodEvidence?(
    content: string,
    figureSpec?: Record<string, unknown>,
  ): readonly (readonly string[])[];
}
