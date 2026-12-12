import { brackets } from "./m1Bridge/brackets";
import { turns } from "./m1Bridge/turns";
import { digitSwap } from "./m1Bridge/digitSwap";
import { construction } from "./m1Bridge/construction";
import { correspondence } from "./m1Bridge/correspondence";
import { lostDiagonals } from "./m1Bridge/lostDiagonals";
import { joinedPrisms } from "./m1Bridge/joinedPrisms";
import { scorePairs } from "./m1Bridge/scorePairs";
import { offset } from "./m1Bridge/offset";
import { panels } from "./m1Bridge/panels";
import { quotientGap } from "./m1Bridge/quotientGap";
import { signRows } from "./m1Bridge/signRows";
import type { ReasoningFamily } from "./types";

export const m1BridgeFamilies: readonly ReasoningFamily[] = [
  panels,
  offset,
  signRows,
  quotientGap,
  brackets,
  turns,
  digitSwap,
  construction,
  correspondence,
  lostDiagonals,
  joinedPrisms,
  scorePairs,
];

export { m1BridgeAnchors } from "./concepts";
