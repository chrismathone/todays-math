import type { RetryTwinMode } from "@/contracts/retry.contract";
import { questionIdOf } from "@/lib/problem/questionIdentity";

import type {
  PlanRetryArgs,
  PlanRetryResult,
  RetryCandidate,
} from "./planRetry";
import {
  matchesRetryTwin,
  retryEngineFamily,
  retryTwinEvidence,
} from "./retryTwinEvidence";
import { createSeededRandom } from "./seededRandom";
import {
  retryCandidateIneligibleCode,
  TEXTBOOK_RETRY_SLOTS,
  textbookSlotFit,
} from "./textbookSlots";

export function planTwinRetry(
  args: PlanRetryArgs,
  mode: RetryTwinMode,
): PlanRetryResult {
  const wrong = [...new Map(args.wrong.map((p) => [p.id, p])).values()];
  const blockedIds = new Set([
    ...wrong.map((p) => p.id),
    ...(args.excludeIds ?? []),
  ]);
  const blockedGroups = new Set([
    ...wrong.map(questionIdOf),
    ...(args.excludeQuestionGroupKeys ?? []),
  ]);
  const wrongWithEvidence = wrong.map((row) => ({
    row,
    evidence: retryTwinEvidence(row),
    family: retryEngineFamily(row),
  }));
  const blockedTasks = new Set(
    wrongWithEvidence.flatMap(({ evidence }) =>
      evidence ? [evidence.identity] : [],
    ),
  );
  const pool = [...new Map(args.pool.map((p) => [p.id, p])).values()]
    .filter(
      (p) =>
        !blockedIds.has(p.id) &&
        !blockedGroups.has(questionIdOf(p)) &&
        p.reviewStatus === "approved" &&
        p.pool === "shared" &&
        retryCandidateIneligibleCode(p) === null,
    )
    .flatMap((row) => {
      const evidence = retryTwinEvidence(row);
      if (!evidence || blockedTasks.has(evidence.identity)) return [];
      const rank = createSeededRandom(JSON.stringify([args.seed, row.id]))();
      return [{ row, evidence, family: retryEngineFamily(row), rank }];
    })
    .sort((a, b) => a.rank - b.rank);

  // Keep both stored same-task identities and exact mathematical identities.
  // A row with both kinds of evidence can connect copies across groups.
  const equivalentGroups = new Map<string, string>();
  const groupByTask = new Map<string, string>();
  function groupRoot(group: string): string {
    let parent = equivalentGroups.get(group);
    while (parent !== undefined) {
      const grandparent = equivalentGroups.get(parent);
      if (grandparent !== undefined) equivalentGroups.set(group, grandparent);
      group = parent;
      parent = grandparent;
    }
    return group;
  }
  for (const { row, evidence } of pool) {
    const group = questionIdOf(row);
    const previous = groupByTask.get(evidence.identity);
    if (previous === undefined) groupByTask.set(evidence.identity, group);
    else {
      const from = groupRoot(group);
      const to = groupRoot(previous);
      if (from !== to) equivalentGroups.set(from, to);
    }
  }

  const candidates = wrongWithEvidence.map(({ row: w, evidence, family }) => {
    if (!evidence) return [];
    return pool.filter(({ row, evidence: proof, family: candidateFamily }) => {
      if (w.questionType !== row.questionType) return false;
      const linked =
        w.source === "school_textbook"
          ? w.originProblemId === null &&
            TEXTBOOK_RETRY_SLOTS.some(
              (slot) => textbookSlotFit(w, slot, row).status === "ready",
            )
          : family !== null &&
            family === candidateFamily &&
            w.unitId === row.unitId &&
            w.problemType === row.problemType;
      return linked && matchesRetryTwin(mode, evidence, proof);
    });
  });

  const chosen = new Map<number, RetryCandidate>();
  const usedGroups = new Map<string, number>();
  // A shared candidate can move to another seat if its current seat has an
  // alternative. This keeps a seeded preference from creating a false shortage.
  function assign(index: number, visited: Set<string>): boolean {
    for (const { row } of candidates[index]!) {
      const group = groupRoot(questionIdOf(row));
      if (visited.has(group)) continue;
      visited.add(group);
      const current = usedGroups.get(group);
      if (current !== undefined && !assign(current, visited)) continue;
      chosen.set(index, row);
      usedGroups.set(group, index);
      return true;
    }
    return false;
  }
  wrong.forEach((_, index) => assign(index, new Set()));

  const picked: PlanRetryResult["picked"] = [];
  const textbookShortfalls: PlanRetryResult["textbookShortfalls"] = [];
  for (const [index, w] of wrong.entries()) {
    const problem = chosen.get(index);
    if (problem) picked.push({ problem, wrongProblemId: w.id, origin: "형제" });
    else if (w.source === "school_textbook")
      textbookShortfalls.push({
        wrongProblemId: w.id,
        required: 1,
        available: 0,
      });
  }
  return {
    picked,
    requestedCount: wrong.length,
    shortfall: wrong.length - picked.length,
    foldedWrong: 0,
    textbookShortfalls,
  };
}
