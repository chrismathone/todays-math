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

export { m2MediumAnchors } from "./concepts";
