import type { ReasoningFamily } from "../types";
import { classOrigins } from "./classOrigins";
import { equalAdditions } from "./equalAdditions";
import { histogramBudget } from "./histogramBudget";
import { polygonBalance } from "./polygonBalance";

export const m1WrittenPhase2TwelfthStatisticsFamilies: readonly ReasoningFamily[] =
  [classOrigins, histogramBudget, polygonBalance, equalAdditions];
