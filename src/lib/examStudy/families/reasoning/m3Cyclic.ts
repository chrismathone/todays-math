import type { ReasoningFamily } from "./types";
import { equalDiagonals } from "./m3Cyclic/equalDiagonals";
import { bisectorSides } from "./m3Cyclic/bisectorSides";
import { returnAngle } from "./m3Cyclic/returnAngle";
import { diameterExtension } from "./m3Cyclic/diameterExtension";

export const m3CyclicFamilies: readonly ReasoningFamily[] = [
  equalDiagonals,
  bisectorSides,
  returnAngle,
  diameterExtension,
];

export const m3CyclicAnchors: Readonly<Record<string, readonly string[]>> = {
  [equalDiagonals.id]: ["m3-06-04-c1"],
  [bisectorSides.id]: ["m3-06-04-c2"],
  [returnAngle.id]: ["m3-06-04-c3"],
  [diameterExtension.id]: ["m3-06-04-c3"],
};
