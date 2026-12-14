import { requireCondition } from "../foundations/shared";
import { reviewReasoningText } from "../proofread";
import type { ReasoningFamily } from "../types";

/** Keep the reviewed givens and solution as the first case of its branch. */
export function withReviewedCase(
  original: ReasoningFamily,
  rotation: ReasoningFamily,
): ReasoningFamily {
  const [reviewed] = original.cases;
  const [first, second] = rotation.cases;
  requireCondition(
    original.cases.length === 1 &&
      rotation.grade === original.grade &&
      rotation.section === original.section &&
      rotation.difficulty === original.difficulty &&
      first.branch !== second.branch &&
      !!original.methodEvidence &&
      !!rotation.methodEvidence,
  );
  const printed = reviewReasoningText(rotation, reviewed.content).text;
  const isReviewed = (content: string) =>
    content === reviewed.content || content === printed;
  return {
    ...rotation,
    cases: [
      { ...reviewed, branch: first.branch },
      ...rotation.cases
        .filter((task) => task.branch === first.branch)
        .slice(0, 5),
      ...rotation.cases
        .filter((task) => task.branch === second.branch)
        .slice(0, 6),
    ],
    solve(content, figure) {
      return isReviewed(content)
        ? original.solve(content, figure)
        : rotation.solve(content, figure);
    },
    methodEvidence(content) {
      return isReviewed(content)
        ? original.methodEvidence!(content)
        : rotation.methodEvidence!(content);
    },
  };
}
