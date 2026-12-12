import type { ReasoningFamily } from "./types";
import { typeset } from "./g4Depth/shared";
import { coveredDigits } from "./g4Reach/coveredDigits";
import { closestCards } from "./g4Reach/closestCards";
import { angleNotes } from "./g4Reach/angleNotes";
import { lostCorners } from "./g4Reach/lostCorners";
import { blueAngles } from "./g4Reach/blueAngles";
import { angleRing } from "./g4Reach/angleRing";
import { footFamily } from "./g4Reach/foot";
import { gridLines } from "./g4Reach/gridLines";
import { diagonalRoute } from "./g4Reach/diagonalRoute";
import { cuts } from "./g4Reach/cuts";
import { rental } from "./g4Reach/rental";
import { birds } from "./g4Reach/birds";

const paired: readonly (readonly [
  ReasoningFamily,
  ReasoningFamily,
  readonly [string] | readonly [string, string],
])[] = [
  [coveredDigits, closestCards, ["e4-1-1-2-c1", "e4-1-1-2-c2"]],
  [angleNotes, lostCorners, ["e4-1-2-5-c1", "e4-1-2-5-c2"]],
  [blueAngles, angleRing, ["e4-2-2-4-c3"]],
  [footFamily, gridLines, ["e4-2-4-1-c2", "e4-2-4-1-c3"]],
  [rental, birds, ["e4-2-5-3-c1", "e4-2-5-3-c2"]],
  [diagonalRoute, cuts, ["e4-2-6-3-c1", "e4-2-6-3-c3"]],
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
