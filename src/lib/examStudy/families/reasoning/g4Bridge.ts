import type { ReasoningFamily } from "./types";
import { typeset } from "./g4Depth/shared";
import { movePointFamily } from "./g4Bridge/movePoint";
import { twoDaysFamily } from "./g4Bridge/twoDays";
import { gridSquaresFamily } from "./g4Bridge/gridSquares";
import { patternsFamily } from "./g4Bridge/patterns";
import { anglePairsFamily } from "./g4Bridge/anglePairs";
import { printsFamily } from "./g4Bridge/prints";
import { marketFamily } from "./g4Bridge/market";
import { fansFamily } from "./g4Bridge/fans";
import { flourFamily } from "./g4Bridge/flour";
import { decimalsFamily } from "./g4Bridge/decimals";
import { shapeGameFamily } from "./g4Bridge/shapeGame";
import { clayFamily } from "./g4Bridge/clay";

const anchored: readonly (readonly [
  ReasoningFamily,
  readonly [string] | readonly [string, string],
])[] = [
  [movePointFamily, ["e4-2-5-2-c2"]],
  [twoDaysFamily, ["e4-2-5-2-c2"]],
  [gridSquaresFamily, ["e4-2-4-7-c2", "e4-2-4-7-c3"]],
  [patternsFamily, ["e4-1-6-2-c1"]],
  [anglePairsFamily, ["e4-1-2-6-c1", "e4-1-2-6-c2"]],
  [printsFamily, ["e4-1-3-6-c1", "e4-1-3-6-c2"]],
  [marketFamily, ["e4-1-5-3-c1", "e4-1-5-3-c2"]],
  [fansFamily, ["e4-2-2-2-c2", "e4-2-2-2-c3"]],
  [flourFamily, ["e4-2-1-4-c1", "e4-2-1-4-c2"]],
  [decimalsFamily, ["e4-2-3-2-c1", "e4-2-3-2-c2"]],
  [shapeGameFamily, ["e4-2-4-7-c4"]],
  [clayFamily, ["e4-2-1-4-c1", "e4-2-1-4-c2"]],
];

export const g4BridgeFamilies: readonly ReasoningFamily[] = anchored.map(
  ([family]) => ({ ...family, cases: family.cases.map(typeset) }),
);

export const g4BridgeAnchors: Readonly<Record<string, readonly string[]>> =
  Object.fromEntries(anchored.map(([family, ids]) => [family.id, ids]));
