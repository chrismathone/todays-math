import { ADDITIONAL_CONSTRUCTIONS } from "./additionalConstructions";
import { STOCK_CONSTRUCTIONS } from "./constructions";
import { FOLLOW_UP_CONSTRUCTIONS } from "./followUpConstructions";
import { REGISTRATION_CONSTRUCTIONS } from "./registrationConstructions";

export const constructionsForStock = [
  ...STOCK_CONSTRUCTIONS,
  ...FOLLOW_UP_CONSTRUCTIONS,
  ...ADDITIONAL_CONSTRUCTIONS,
  ...REGISTRATION_CONSTRUCTIONS,
];
