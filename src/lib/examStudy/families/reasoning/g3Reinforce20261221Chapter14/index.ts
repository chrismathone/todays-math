import { bothCarryFamilies } from "./bothCarry";
import { noCarryFamilies } from "./noCarry";
import { onesCarryFamilies } from "./onesCarry";
import { tensCarryFamilies } from "./tensCarry";
import { wholeTensFamilies } from "./wholeTens";

export const g3Reinforce20261221Chapter14Families = [
  ...wholeTensFamilies,
  ...noCarryFamilies,
  ...tensCarryFamilies,
  ...onesCarryFamilies,
  ...bothCarryFamilies,
];
