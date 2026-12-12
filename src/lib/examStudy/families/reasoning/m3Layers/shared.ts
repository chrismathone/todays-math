import { questions } from "../m3Cyclic/shared";

export {
  algebra as layer,
  coefficient,
  list,
  mark,
  operand,
  pairs,
  ratio,
  read,
  sequence,
  signed,
} from "../m3Reach/shared";
export {
  angle,
  deg,
  line,
  point,
  questions,
  roman,
  segment,
} from "../m3Cyclic/shared";
export { gcd } from "../middle/shared";

export const applications = "이차방정식의 활용";
export const graphs = "이차함수 y=ax^2+bx+c의 그래프";
export const triangles = "삼각비의 활용";
export const samples = "대푯값과 산포도";

// A single wording uses the same bounded, whole-prompt grammar as a question
// with several different observations. Only positive # slots are variable.
export function prompt(pattern: string) {
  const grammar = questions([""], [""], [""], () => pattern);
  return {
    print: grammar.at(0).print,
    read: (text: string, figure?: Record<string, unknown>) =>
      grammar.read(text, figure).values,
  };
}
