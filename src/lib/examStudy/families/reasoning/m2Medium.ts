import type { ReasoningFamily } from "./types";
import { parallelSquares } from "./m2Medium/parallelSquares";
import { surfaceCord } from "./m2Medium/surfaceCord";
import { markedTriangle } from "./m2Medium/markedTriangle";
import { sharedAngle } from "./m2Medium/sharedAngle";
import { printCoupons } from "./m2Medium/printCoupons";
import { ridePlans } from "./m2Medium/ridePlans";
import { overlap } from "./m2Medium/overlap";
import { starDraw } from "./m2Medium/starDraw";

export const m2MediumFamilies: readonly ReasoningFamily[] = [
  printCoupons,
  ridePlans,
  overlap,
  starDraw,
  markedTriangle,
  sharedAngle,
  parallelSquares,
  surfaceCord,
];

export const m2MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [printCoupons.id]: ["m2-04-07-c3"],
  [ridePlans.id]: ["m2-04-07-c3"],
  [overlap.id]: ["m2-09-01-c7", "m2-09-01-c5"],
  [starDraw.id]: ["m2-09-03-c2"],
  [markedTriangle.id]: ["m2-06-01-c6", "m2-06-01-c5"],
  [sharedAngle.id]: ["m2-06-02-c3", "m2-06-02-c9"],
  [parallelSquares.id]: ["m2-08-02-c1"],
  [surfaceCord.id]: ["m2-08-02-c1", "m2-08-02-c9"],
};
