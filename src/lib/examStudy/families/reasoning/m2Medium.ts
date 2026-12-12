import type { ReasoningFamily } from "./types";
import { printCoupons } from "./m2Medium/printCoupons";
import { ridePlans } from "./m2Medium/ridePlans";
import { overlap } from "./m2Medium/overlap";
import { starDraw } from "./m2Medium/starDraw";

export const m2MediumFamilies: readonly ReasoningFamily[] = [
  printCoupons,
  ridePlans,
  overlap,
  starDraw,
];

export const m2MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [printCoupons.id]: ["m2-04-07-c3"],
  [ridePlans.id]: ["m2-04-07-c3"],
  [overlap.id]: ["m2-09-01-c7", "m2-09-01-c5"],
  [starDraw.id]: ["m2-09-03-c2"],
};
