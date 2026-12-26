import { fig, type XY } from "../../../../middle/gap2/midV";
import { fit } from "../../../../middle/gap2/midW";
import { mark, need, numbers, checkDrawing } from "../gap4d/shared";
export { fig, fit, type XY, need, numbers, checkDrawing, mark };
export {
  m,
  r,
  ang,
  frac,
  seg,
  tri,
  secondMark,
  square,
  type Case,
  type ReasoningFamily,
} from "../gap4d/shared";
export { line } from "../gap4/shared";

export function proofMark(
  full: string,
  partial: string,
  alternative: string,
  error: string,
) {
  return mark(
    `${full} 같은 오류는 처음 나온 곳에서 한 번만 감점한다. 뒤의 추론은 앞에서 쓴 내용을 전제로 하여 따로 평가한다. 결론에는 문제에서 요구한 판단을 모두 명시했을 때 $1$점을 준다. 근거 없이 결론을 옮겨 적으면 추론 점수를 주지 않는다.`,
    partial,
    alternative,
    error,
  );
}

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
