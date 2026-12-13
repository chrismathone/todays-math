import { expr } from "@/lib/elementary/format";

export type Row = readonly [big: number, small: number];
export const bigMark = expr("\\blacksquare"),
  smallMark = expr("\\bullet");

// Keep each line of the pictograph together as one inline math span.
// A legend and the row labels are always printed alongside the symbols.
export function line([big, small]: Row): string {
  return expr(
    [
      ...Array.from({ length: big }, () => "\\blacksquare"),
      ...Array.from({ length: small }, () => "\\bullet"),
    ].join("\\,"),
  );
}
