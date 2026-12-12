import { mathJosa } from "@/lib/elementary/format";
import type { MethodMark, ReasoningCase, ReasoningFamily } from "./types";
import { springLoads } from "./m2Depth/springLoads";
import { thermometer } from "./m2Depth/thermometer";
import { matchingTails } from "./m2Depth/matchingTails";
import { rulerReadings } from "./m2Depth/rulerReadings";
import { misplacedDot } from "./m2Depth/misplacedDot";
import { rotatedSum } from "./m2Depth/rotatedSum";
import { sameSolution } from "./m2Depth/sameSolution";
import { naturalSystems } from "./m2Depth/naturalSystems";
import { copiedSystems } from "./m2Depth/copiedSystems";

function typeset(mark: MethodMark): MethodMark {
  return {
    full: mathJosa(mark.full),
    partial: mathJosa(mark.partial),
    alternative: mathJosa(mark.alternative),
    error: mathJosa(mark.error),
  };
}

// Leave the exact printed grammar and independently checkable answer untouched.
function typesetWork(row: ReasoningCase): ReasoningCase {
  const [first, second, ...others] = row.methods;
  return {
    ...row,
    steps: row.steps.map(mathJosa),
    methods: [typeset(first), typeset(second), ...others.map(typeset)],
  };
}

export const m2DepthFamilies: readonly ReasoningFamily[] = [
  springLoads,
  thermometer,
  rulerReadings,
  matchingTails,
  misplacedDot,
  rotatedSum,
  copiedSystems,
  sameSolution,
  naturalSystems,
].map((family) => ({ ...family, cases: family.cases.map(typesetWork) }));

export { m2DepthAnchors } from "./concepts";
