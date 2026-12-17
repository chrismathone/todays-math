import type { ReasoningFamily } from "../types";
import { areaDifference } from "./areaDifference";
import { cyclePairs } from "./cyclePairs";
import { eraseBeforeDividing } from "./eraseBeforeDividing";
import { operationCounts } from "./operationCounts";
import { quotientDirections } from "./quotientDirections";

export const m2WrittenPhase2FourteenthFoundationsFamilies: readonly ReasoningFamily[] =
  [
    cyclePairs,
    quotientDirections,
    operationCounts,
    eraseBeforeDividing,
    areaDifference,
  ];
