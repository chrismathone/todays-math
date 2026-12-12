import { createReasoningFamily } from "./adapter";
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
