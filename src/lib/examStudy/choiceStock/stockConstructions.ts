import { ADDITIONAL_CONSTRUCTIONS } from "./additionalConstructions";
import { STOCK_CONSTRUCTIONS } from "./constructions";
import { FOLLOW_UP_CONSTRUCTIONS } from "./followUpConstructions";
import { LESSON_BATCH_A } from "./lessonBatchA";
import { LESSON_BATCH_B } from "./lessonBatchB";
import { LESSON_BATCH_C } from "./lessonBatchC";
import { REGISTRATION_CONSTRUCTIONS } from "./registrationConstructions";

export const constructionsForStock = [
  ...STOCK_CONSTRUCTIONS,
  ...FOLLOW_UP_CONSTRUCTIONS,
  ...ADDITIONAL_CONSTRUCTIONS,
  ...REGISTRATION_CONSTRUCTIONS,
  ...LESSON_BATCH_A,
  ...LESSON_BATCH_B,
  ...LESSON_BATCH_C,
];
