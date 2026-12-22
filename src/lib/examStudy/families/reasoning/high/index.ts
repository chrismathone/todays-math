/**
 * 고등 서술형의 별도 등록부. 초3~중3의 `reasoningAuthors`와 운영 로더에는 들어가지 않는다.
 * 그래서 기존 등록 순서, 매니페스트, 재생 지문과 출제 목록이 그대로 남는다.
 */
import { createReasoningFamily } from "../adapter";
import type { ReasoningFamily } from "../types";
import { anchoredGroups } from "./common1/anchoredGroups";
import { commutingQuadratic } from "./common1/commutingQuadratic";
import { gapParity } from "./common1/gapParity";
import { liftedRemainder } from "./common1/liftedRemainder";
import { quarticRootCensus } from "./common1/quarticRootCensus";
import { shiftIdentity } from "./common1/shiftIdentity";
import { squareExpansion } from "./common1/squareExpansion";
import { twoSidedIntegers } from "./common1/twoSidedIntegers";

export const highReasoningAuthors: readonly ReasoningFamily[] = [
  liftedRemainder,
  shiftIdentity,
  twoSidedIntegers,
  quarticRootCensus,
  anchoredGroups,
  gapParity,
  squareExpansion,
  commutingQuadratic,
];
export const HIGH_REASONING_STUDY_FAMILIES = highReasoningAuthors.map(
  createReasoningFamily,
);
