import type { ReasoningFamily } from "./types";
import { bundleScores } from "./g4Depth/bundleScores";
import { carryClaims } from "./g4Depth/carryClaims";
import { offsets } from "./g4Depth/offsets";
import { scratchRows } from "./g4Depth/scratchRows";
import { typeset } from "./g4Depth/shared";

const partialProducts = ["e4-1-3-2-c1", "e4-1-3-2-c2"] as const;
const anchored: readonly (readonly [ReasoningFamily, readonly string[]])[] = [
  [offsets, partialProducts],
  [carryClaims, partialProducts],
  [scratchRows, partialProducts],
  [bundleScores, partialProducts],
];

export const g4DepthFamilies: readonly ReasoningFamily[] = anchored.map(
  ([family]) => ({
    ...family,
    cases: family.cases.map(typeset),
  }),
);

export const g4DepthAnchors: Readonly<Record<string, readonly string[]>> =
  Object.fromEntries(anchored.map(([family, ids]) => [family.id, ids]));
