import type { ReasoningFamily } from "./types";
import { typeset } from "./g4Depth/shared";
import { coveredDigits } from "./g4Reach/coveredDigits";
import { closestCards } from "./g4Reach/closestCards";
import { angleNotes } from "./g4Reach/angleNotes";
import { lostCorners } from "./g4Reach/lostCorners";

const paired: readonly (readonly [
  ReasoningFamily,
  ReasoningFamily,
  readonly [string] | readonly [string, string],
])[] = [
  [coveredDigits, closestCards, ["e4-1-1-2-c1", "e4-1-1-2-c2"]],
  [angleNotes, lostCorners, ["e4-1-2-5-c1", "e4-1-2-5-c2"]],
];

export const g4ReachFamilies: readonly ReasoningFamily[] = paired.flatMap(
  ([medium, high]) =>
    [medium, high].map((f) => ({ ...f, cases: f.cases.map(typeset) })),
);
export const g4ReachAnchors: Readonly<Record<string, readonly string[]>> =
  Object.fromEntries(
    paired.flatMap(([medium, high, ids]) => [
      [medium.id, ids],
      [high.id, ids],
    ]),
  );
