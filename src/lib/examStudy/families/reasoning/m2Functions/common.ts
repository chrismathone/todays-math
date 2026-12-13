export {
  advanced,
  coefficient,
  factor,
  gcd,
  mark,
  medium,
  ratio,
  read,
  signed,
  tuples,
} from "../m2Bridge/common";

export const valuesSection = "함수와 함숫값";
export const interceptSection = "일차함수의 그래프와 절편";
export const slopeSection = "일차함수의 그래프와 기울기";

export function sorted(values: readonly number[]) {
  return [...new Set(values)].sort((a, b) => a - b);
}

export function list(values: readonly (number | string)[]) {
  return values.map((x) => `$${x}$`).join(", ");
}

export function integerAnswers(values: number[]) {
  if (!values.length) throw Error("조건에 맞는 정수가 없습니다.");
  return list(values);
}

export const relation = (closed: boolean) => (closed ? "\\le " : "<");
