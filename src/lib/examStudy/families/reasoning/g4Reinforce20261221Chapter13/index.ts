import { divisionEstimates } from "./divisionEstimates";
import { exactDivision } from "./exactDivision";
import { productEstimates } from "./productEstimates";
import { products } from "./products";
import { remainderDivision } from "./remainderDivision";
import { tensDivision } from "./tensDivision";

export const g4Reinforce20261221Chapter13Families = [
  ...products,
  ...productEstimates,
  ...tensDivision,
  ...exactDivision,
  ...remainderDivision,
  ...divisionEstimates,
];
