import { inclusiveFamilies } from "./inclusive";
import { strictFamilies } from "./strict";
import { rangeFamilies } from "./ranges";
import { ceilingFamilies } from "./ceilings";
import { floorFamilies } from "./floors";
import { roundingFamilies } from "./rounding";

export const g5Reinforce20261221Chapter21Families = [
  ...inclusiveFamilies,
  ...strictFamilies,
  ...rangeFamilies,
  ...ceilingFamilies,
  ...floorFamilies,
  ...roundingFamilies,
];
