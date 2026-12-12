import type { ReasoningFamily } from "./types";
import { equalDiagonals } from "./m3Cyclic/equalDiagonals";
import { bisectorSides } from "./m3Cyclic/bisectorSides";
import { returnAngle } from "./m3Cyclic/returnAngle";
import { diameterExtension } from "./m3Cyclic/diameterExtension";
import { incenterGap } from "./m3Cyclic/incenterGap";
import { oppositeMidpoint } from "./m3Cyclic/oppositeMidpoint";
import { equalRadii } from "./m3Cyclic/equalRadii";
import { equilateralArcs } from "./m3Cyclic/equilateralArcs";
import { sameSideObservers } from "./m3Cyclic/sameSideObservers";
import { joinedQuadrilaterals } from "./m3Cyclic/joinedQuadrilaterals";

export const m3CyclicFamilies: readonly ReasoningFamily[] = [
  equalDiagonals,
  bisectorSides,
  returnAngle,
  diameterExtension,
  incenterGap,
  oppositeMidpoint,
  equalRadii,
  equilateralArcs,
  sameSideObservers,
  joinedQuadrilaterals,
];

export const m3CyclicAnchors: Readonly<Record<string, readonly string[]>> = {
  [equalDiagonals.id]: ["m3-06-04-c1"],
  [bisectorSides.id]: ["m3-06-04-c2"],
  [returnAngle.id]: ["m3-06-04-c3"],
  [diameterExtension.id]: ["m3-06-04-c3"],
  [incenterGap.id]: ["m3-06-04-c2"],
  [oppositeMidpoint.id]: ["m3-06-04-c4"],
  [equalRadii.id]: ["m3-06-04-c1"],
  [equilateralArcs.id]: ["m3-06-04-c1", "m3-06-04-c2"],
  [sameSideObservers.id]: ["m3-06-04-c4"],
  [joinedQuadrilaterals.id]: ["m3-06-04-c3"],
};
