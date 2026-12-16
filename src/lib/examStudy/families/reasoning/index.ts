// Synchronous authoring / QA entrypoint. Production uses loadReasoningCollections.
import { reasoningCollections } from "./collections";
import * as elementary34 from "./elementary34";
import * as elementary56 from "./elementary56";
import * as middle1 from "./middle1";
import * as middle12 from "./middle12";
import * as middle3 from "./middle3";
import * as middleAdvanced from "./middleAdvanced";

export const { reasoningAuthors, REASONING_STUDY_FAMILIES } =
  reasoningCollections({
    ...elementary34,
    ...elementary56,
    ...middle1,
    ...middle12,
    ...middleAdvanced,
    ...middle3,
  });
