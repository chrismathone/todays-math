import type { ReasoningFamily } from "./types";
import { tickets } from "./g5Medium/tickets";
import { ribbons } from "./g5Medium/ribbons";
import { average } from "./g5Medium/average";
import { cups } from "./g5Medium/cups";
import { cube } from "./g5Medium/cube";
import { reversal } from "./g5Medium/reversal";
import { cuts } from "./g5Medium/cuts";
import { axis } from "./g5Medium/axis";
export const g5MediumFamilies: readonly ReasoningFamily[] = [
  tickets,
  ribbons,
  average,
  cups,
  axis,
  reversal,
  cuts,
  cube,
];
export { g5MediumAnchors } from "./concepts";
