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

export { m3CyclicAnchors } from "./concepts";
