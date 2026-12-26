import { fig, type XY } from "../../../../middle/gap2/midV";
import { fit } from "../../../../middle/gap2/midW";
import { need, numbers, checkDrawing } from "../gap4d/shared";
export { fig, fit, type XY, need, numbers, checkDrawing };
export {
  m,
  r,
  ang,
  frac,
  seg,
  tri,
  mark,
  secondMark,
  square,
  type Case,
  type ReasoningFamily,
} from "../gap4d/shared";
export { line } from "../gap4/shared";

export function proofBranch(
  content: string,
  direct: string,
  other: string,
  drawing: unknown,
  expected: unknown,
) {
  const second = content !== direct;
  need(!second || content === other);
  checkDrawing(drawing, expected);
  return second;
}

export function diagonals(a: number, b: number) {
  const pic = fit(
    fig({
      pts: { A: [-a, 0], B: [0, b], C: [a, 0], D: [0, -b], O: [0, 0] },
      segs: ["AB", "BC", "CD", "DA", "AC", "BD"],
      names: "ABCDO",
      sides: { O: 225 },
      size: 216,
    }),
  );
  return {
    ...pic,
    labels: { ...(pic.labels as object), O: { text: "O", dx: -12, dy: 14 } },
  };
}
