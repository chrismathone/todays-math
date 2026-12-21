import { capacityArithmeticFamilies } from "./capacityArithmetic";
import { capacityUnitFamilies } from "./capacityUnits";
import { capacityComparisonFamilies } from "./compareCapacity";
import { weightComparisonFamilies } from "./compareWeight";
import { weightArithmeticFamilies } from "./weightArithmetic";
import { weightUnitFamilies } from "./weightUnits";

export const g3Reinforce20261221Chapter25Families = [
  ...capacityComparisonFamilies,
  ...capacityUnitFamilies,
  ...capacityArithmeticFamilies,
  ...weightComparisonFamilies,
  ...weightUnitFamilies,
  ...weightArithmeticFamilies,
];
