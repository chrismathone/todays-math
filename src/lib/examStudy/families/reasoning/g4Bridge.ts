import type { ReasoningFamily } from "./types";
import { typeset } from "./g4Depth/shared";
import { movePointFamily } from "./g4Bridge/movePoint";
import { twoDaysFamily } from "./g4Bridge/twoDays";
import { gridSquaresFamily } from "./g4Bridge/gridSquares";
import { patternsFamily } from "./g4Bridge/patterns";

const anchored: readonly (readonly [
  ReasoningFamily,
  readonly [string] | readonly [string, string],
])[] = [
  [movePointFamily, ["e4-2-5-2-c2"]],
  [twoDaysFamily, ["e4-2-5-2-c2"]],
  [gridSquaresFamily, ["e4-2-4-7-c2", "e4-2-4-7-c3"]],
  [patternsFamily, ["e4-1-6-2-c1"]],
];

export const g4BridgeFamilies: readonly ReasoningFamily[] = anchored.map(
  ([family]) => ({ ...family, cases: family.cases.map(typeset) }),
);

export const g4BridgeAnchors: Readonly<Record<string, readonly string[]>> =
  Object.fromEntries(anchored.map(([family, ids]) => [family.id, ids]));
