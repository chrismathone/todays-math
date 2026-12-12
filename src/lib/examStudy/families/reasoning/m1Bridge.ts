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
];

export const m1BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [panels.id]: ["m1-04-05-c3", "m1-04-05-c7"],
  [offset.id]: ["m1-04-05-c3", "m1-04-05-c7"],
  [signRows.id]: ["m1-02-04-c1", "m1-02-04-c4"],
  [quotientGap.id]: ["m1-02-05-c1", "m1-02-05-c4"],
};
