import { belowOne } from "./belowOne";
import { emptyTenths } from "./emptyTenths";
import { estimateQuotient } from "./estimateQuotient";
import { placeValue } from "./placeValue";
import { trailingZero } from "./trailingZero";

export const g6Reinforce20261221Chapter13Families = [
  ...placeValue,
  ...belowOne,
  ...trailingZero,
  ...emptyTenths,
  ...estimateQuotient,
];
