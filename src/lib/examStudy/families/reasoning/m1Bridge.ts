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

export const m1BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [panels.id]: ["m1-04-05-c3", "m1-04-05-c7"],
  [offset.id]: ["m1-04-05-c3", "m1-04-05-c7"],
  [signRows.id]: ["m1-02-04-c1", "m1-02-04-c4"],
  [quotientGap.id]: ["m1-02-05-c1", "m1-02-05-c4"],
  [brackets.id]: ["m1-03-03-c5", "m1-03-03-c6"],
  [turns.id]: ["m1-06-02-c1", "m1-06-02-c3"],
  [digitSwap.id]: ["m1-03-08-c2", "m1-03-08-c5"],
  [construction.id]: ["m1-05-06-c6", "m1-05-06-c7"],
  [correspondence.id]: ["m1-05-07-c3", "m1-05-07-c6"],
  [lostDiagonals.id]: ["m1-06-01-c4", "m1-06-01-c8"],
  [joinedPrisms.id]: ["m1-07-04-c2", "m1-07-04-c3"],
  [scorePairs.id]: ["m1-08-03-c6", "m1-08-03-c7"],
};
