// Synchronous entrypoint for QA without a server.
import "server-only";
import { REASONING_STUDY_FAMILIES } from "./families/reasoning";
import { reasoningChecksFor } from "./adoptReasoningCore";
export type { PreparedReasoningItem } from "./adoptReasoningCore";
export const { isReasoningRecipe, prepareReasoningAdoption } =
  reasoningChecksFor(REASONING_STUDY_FAMILIES);
