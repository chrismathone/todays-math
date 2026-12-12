import { createReasoningFamily } from "./adapter";
import { g6ReachFamilies } from "./g6Reach";
import { m2GraphsFamilies } from "./m2Graphs";
import { g5BridgeFamilies } from "./g5Bridge";
import { g4BridgeFamilies } from "./g4Bridge";
import { m1BridgeFamilies } from "./m1Bridge";
import { g3BridgeFamilies } from "./g3Bridge";
import { m2BridgeFamilies } from "./m2Bridge";
import { g6BridgeFamilies } from "./g6Bridge";
import { m3IntervalsFamilies } from "./m3Intervals";
import { m3RealsFamilies } from "./m3Reals";
import { m3RadicalsFamilies } from "./m3Radicals";
import { m3RootsFamilies } from "./m3Roots";
import { m1MediumFamilies } from "./m1Medium";
import { g4MediumFamilies } from "./g4Medium";
import { g6MediumFamilies } from "./g6Medium";
import { m2MediumFamilies } from "./m2Medium";
import { g3MediumFamilies } from "./g3Medium";
import { m3MediumFamilies } from "./m3Medium";
import { g6DepthFamilies } from "./g6Depth";
import { g5MediumFamilies } from "./g5Medium";
import { g4DepthFamilies } from "./g4Depth";
import { m1DepthFamilies } from "./m1Depth";
import { g3DepthFamilies } from "./g3Depth";
import { m3DepthFamilies } from "./m3Depth";
import { m2DepthFamilies } from "./m2Depth";
import { g5DepthFamilies } from "./g5Depth";
import { exploreFamilies } from "./explore";
import { spaceFamilies } from "./space";
import { challengeFamilies } from "./challenge";
import { middleFamilies } from "./middle";
import { upperFamilies } from "./upper";
import { circleFamilies } from "./circle";
import { lowerFamilies } from "./lower";
import { parabolaFamily } from "./parabola";
import { secantsFamily } from "./secants";
import { spreadFamily } from "./spread";
import type { ReasoningFamily } from "./types";

export const reasoningAuthors: readonly ReasoningFamily[] = [
  ...g6ReachFamilies,
  ...m2GraphsFamilies,
  ...g5BridgeFamilies,
  ...g4BridgeFamilies,
  ...m1BridgeFamilies,
  ...g3BridgeFamilies,
  ...m2BridgeFamilies,
  ...g6BridgeFamilies,
  ...m3IntervalsFamilies,
  ...m3RealsFamilies,
  ...m3RadicalsFamilies,
  ...m3RootsFamilies,
  ...m1MediumFamilies,
  ...g4MediumFamilies,
  ...g6MediumFamilies,
  ...m2MediumFamilies,
  ...g3MediumFamilies,
  ...m3MediumFamilies,
  ...g6DepthFamilies,
  ...g5MediumFamilies,
  ...g4DepthFamilies,
  ...m1DepthFamilies,
  ...g3DepthFamilies,
  ...m3DepthFamilies,
  ...m2DepthFamilies,
  ...g5DepthFamilies,
  ...exploreFamilies,
  ...spaceFamilies,
  ...challengeFamilies,
  ...middleFamilies,
  ...upperFamilies,
  ...circleFamilies,
  ...lowerFamilies,
  parabolaFamily,
  spreadFamily,
  secantsFamily,
];

export const REASONING_STUDY_FAMILIES = reasoningAuthors.map(
  createReasoningFamily,
);
