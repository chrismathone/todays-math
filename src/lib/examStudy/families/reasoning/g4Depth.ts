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

export const g4DepthFamilies: readonly ReasoningFamily[] = [
  offsets,
  carryClaims,
  scratchRows,
  bundleScores,
  splitAngles,
  protractor,
  shapeLabels,
  restoreRectangle,
  repacking,
  missingBar,
].map((family) => ({ ...family, cases: family.cases.map(typeset) }));

export { g4DepthAnchors } from "./concepts";
