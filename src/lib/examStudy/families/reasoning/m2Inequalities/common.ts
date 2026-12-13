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

export const solving = "일차부등식의 풀이";
export const applications = "일차부등식의 응용";
export const situations = "일차부등식의 활용(속력, 도형, 기타)";

export type Sign = "<" | ">" | "\\le " | "\\ge ";
export const flip = (op: Sign): Sign =>
  ({ "<": ">", ">": "<", "\\le ": "\\ge ", "\\ge ": "\\le " })[op] as Sign;
export const less = (closed: boolean) => (closed ? "\\le " : "<");
export const list = (items: readonly number[]) =>
  items.map((n) => `$${n}$`).join(", ");

export function integers(from: number, through: number) {
  return Array.from({ length: through - from + 1 }, (_, i) => from + i);
}
