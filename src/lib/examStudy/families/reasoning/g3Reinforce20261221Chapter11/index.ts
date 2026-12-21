import { chainedCarryFamilies } from "./chainedCarry";
import { doubleBorrowFamilies } from "./doubleBorrow";
import { singleBorrowFamilies } from "./singleBorrow";
import { singleCarryFamilies } from "./singleCarry";

export const g3Reinforce20261221Chapter11Families = [
  ...singleCarryFamilies,
  ...chainedCarryFamilies,
  ...singleBorrowFamilies,
  ...doubleBorrowFamilies,
];
