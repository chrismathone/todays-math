import type { ReasoningFamily } from "./types";
import { bundleScores } from "./g4Depth/bundleScores";
import { carryClaims } from "./g4Depth/carryClaims";
import { offsets } from "./g4Depth/offsets";
import { scratchRows } from "./g4Depth/scratchRows";
import { splitAngles } from "./g4Depth/splitAngles";
import { protractor } from "./g4Depth/protractor";
import { shapeLabels } from "./g4Depth/shapeLabels";
import { restoreRectangle } from "./g4Depth/restoreRectangle";
import { repacking } from "./g4Depth/repacking";
import { missingBar } from "./g4Depth/missingBar";
import { typeset } from "./g4Depth/shared";

const partialProducts = ["e4-1-3-2-c1", "e4-1-3-2-c2"] as const;
const anchored: readonly (readonly [ReasoningFamily, readonly string[]])[] = [
  [offsets, partialProducts],
  [carryClaims, partialProducts],
  [scratchRows, partialProducts],
  [bundleScores, partialProducts],
  [splitAngles, ["e4-1-2-6-c1", "e4-1-2-6-c2"]],
  [protractor, ["e4-1-2-6-c1"]],
  [shapeLabels, ["e4-2-4-7-c4"]],
  [restoreRectangle, ["e4-2-4-7-c2", "e4-2-4-7-c3"]],
  [repacking, ["e4-1-3-6-c1", "e4-1-3-6-c2"]],
  [missingBar, ["e4-1-5-2-c1", "e4-1-5-2-c2"]],
];

export const g4DepthFamilies: readonly ReasoningFamily[] = anchored.map(
  ([family]) => ({
    ...family,
    cases: family.cases.map(typeset),
  }),
);

export const g4DepthAnchors: Readonly<Record<string, readonly string[]>> =
  Object.fromEntries(anchored.map(([family, ids]) => [family.id, ids]));
