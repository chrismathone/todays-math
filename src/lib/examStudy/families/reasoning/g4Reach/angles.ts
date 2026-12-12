import { degrees } from "../g4Depth/shared";

export const measures = (values: readonly number[]) =>
  values.map(degrees).join(", ");
export const degreeSum = (...values: number[]) =>
  `$${values.map((v) => `${v}^\\circ`).join("+")}=${values.reduce((s, v) => s + v, 0)}^\\circ$`;
export const degreeDiff = (a: number, b: number) =>
  `$${a}^\\circ-${b}^\\circ=${a - b}^\\circ$`;
export const bySize = (a: number, b: number) => a - b;
export const angleGroup = (values: readonly number[]) =>
  `$(${values.map((v) => `${v}^\\circ`).join(", ")})$`;
