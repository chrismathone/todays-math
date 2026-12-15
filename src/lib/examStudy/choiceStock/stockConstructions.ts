import { ADDITIONAL_CONSTRUCTIONS } from "./additionalConstructions";
import { STOCK_CONSTRUCTIONS } from "./constructions";
import { FOLLOW_UP_CONSTRUCTIONS } from "./followUpConstructions";
import { LESSON_BATCH_A } from "./lessonBatchA";
import { LESSON_BATCH_B } from "./lessonBatchB";
import { LESSON_BATCH_C } from "./lessonBatchC";
import { EXTENSION_LOWER } from "./extensionLower";
import { EXTENSION_MIDDLE } from "./extensionMiddle";
import { EXTENSION_UPPER } from "./extensionUpper";
import { REGISTRATION_CONSTRUCTIONS } from "./registrationConstructions";
import { DECEMBER_15_NUMBER_CONSTRUCTIONS } from "./december15Numbers";
import { DECEMBER_15_EXPONENT_CONSTRUCTIONS } from "./december15Exponents";
import { DECEMBER_15_QUADRATIC_CONSTRUCTIONS } from "./december15Quadratics";

export const december15Constructions = [
  ...DECEMBER_15_NUMBER_CONSTRUCTIONS,
  ...DECEMBER_15_EXPONENT_CONSTRUCTIONS,
  ...DECEMBER_15_QUADRATIC_CONSTRUCTIONS,
];

export const constructionsForStock = [
  ...STOCK_CONSTRUCTIONS,
  ...FOLLOW_UP_CONSTRUCTIONS,
  ...ADDITIONAL_CONSTRUCTIONS,
  ...REGISTRATION_CONSTRUCTIONS,
  ...LESSON_BATCH_A,
  ...LESSON_BATCH_B,
  ...LESSON_BATCH_C,
  ...EXTENSION_LOWER,
  ...EXTENSION_MIDDLE,
  ...EXTENSION_UPPER,
  ...december15Constructions,
];
