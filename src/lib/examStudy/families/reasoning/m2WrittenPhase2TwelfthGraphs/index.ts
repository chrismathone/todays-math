import { coordinateLevels, coordinateMap } from "./equations";
import { axisDistance, verticalWindow } from "./properties";
import { areaAnchoredLine, repeatedFunctionRule } from "./recover";
import type { ReasoningFamily } from "../types";

export const m2WrittenPhase2TwelfthGraphsFamilies: readonly ReasoningFamily[] =
  [
    verticalWindow,
    axisDistance,
    areaAnchoredLine,
    repeatedFunctionRule,
    coordinateLevels,
    coordinateMap,
  ];
