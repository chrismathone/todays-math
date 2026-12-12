import { bigMark, line, smallMark, type Row } from "../g3Depth/pictograph";
import { plus, times } from "./common";

export { bigMark, line, smallMark };
export const graph = "2-6-1 그림그래프 알아보기";
export type Rows = readonly [Row, Row, Row];
export function rowSum([b, s]: Row, large: number, small: number) {
  return `큰 그림은 ${times(large, b)}, 작은 그림은 ${times(small, s)}이므로 합하면 ${plus(large * b, small * s)}`;
}

// Read real glyphs, preserving their multiplicity and the printed order.
// One span per row prevents a row from wrapping in the middle of an icon list.
export const rowPattern = String.raw`(\$\\blacksquare(?:\\,\\blacksquare){0,6}(?:\\,\\bullet){1,7}\$)`;
export function pictureValues(text: string, large: number, small: number) {
  const values = Array.from(
    text.matchAll(/\\blacksquare|\\bullet/g),
    ([glyph]) => (glyph === "\\bullet" ? small : large),
  );
  if (values.length > 8 || large <= small)
    throw new Error("그림 수와 그림 한 개의 값을 확인하세요.");
  return values;
}
