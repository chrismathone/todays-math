import type { ReasoningFamily } from "./types";
import { areaBands } from "./m2Medium/areaBands";
import { equalAreaTimes } from "./m2Medium/equalAreaTimes";
import { markedTriangle } from "./m2Medium/markedTriangle";
import { missingCard } from "./m2Medium/missingCard";
import { overlap } from "./m2Medium/overlap";
import { parallelSquares } from "./m2Medium/parallelSquares";
import { printCoupons } from "./m2Medium/printCoupons";
import { ridePlans } from "./m2Medium/ridePlans";
import { sharedAngle } from "./m2Medium/sharedAngle";
import { starDraw } from "./m2Medium/starDraw";
import { surfaceCord } from "./m2Medium/surfaceCord";

export const m2MediumFamilies: readonly ReasoningFamily[] = [
  printCoupons,
  ridePlans,
  equalAreaTimes,
  markedTriangle,
  sharedAngle,
  areaBands,
  parallelSquares,
  surfaceCord,
  overlap,
  starDraw,
  missingCard,
];

export const m2MediumAnchors: Readonly<Record<string, readonly string[]>> = {
  [printCoupons.id]: ["m2-04-07-c3"],
  [ridePlans.id]: ["m2-04-07-c3"],
  [equalAreaTimes.id]: ["m2-04-07-c5"],
  [markedTriangle.id]: ["m2-06-01-c6", "m2-06-01-c5"],
  [sharedAngle.id]: ["m2-06-02-c3", "m2-06-02-c9"],
  [areaBands.id]: ["m2-07-06-c1", "m2-07-06-c4"],
  [parallelSquares.id]: ["m2-08-02-c1"],
  [surfaceCord.id]: ["m2-08-02-c1", "m2-08-02-c9"],
  [overlap.id]: ["m2-09-01-c7", "m2-09-01-c5"],
  [starDraw.id]: ["m2-09-03-c2"],
  [missingCard.id]: ["m2-09-03-c2"],
};
