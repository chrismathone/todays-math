import type { ReasoningFamily } from "../types";
import { commonMultipleWindow } from "./commonMultipleWindow";
import { equalReadoutRecipes } from "./equalReadoutRecipes";
import { faultySolutionLog } from "./faultySolutionLog";
import { joinedEdges } from "./joinedEdges";
import { pooledMeans } from "./pooledMeans";
import { sharedListDivisor } from "./sharedListDivisor";

export const m1WrittenPhase2TenthFoundationFamilies: readonly ReasoningFamily[] =
  [
    commonMultipleWindow,
    sharedListDivisor,
    joinedEdges,
    pooledMeans,
    faultySolutionLog,
    equalReadoutRecipes,
  ];
