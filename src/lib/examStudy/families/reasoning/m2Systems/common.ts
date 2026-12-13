import { coefficient } from "../m2Bridge/common";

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
export { list } from "../m2Functions/common";

export const meaning = "미지수가 2개인 연립일차방정식";
export const solving = "연립방정식의 풀이";
export const numbers = "연립방정식의 활용(수, 평균, 나이)";
export const prices = "연립방정식의 활용(가격, 개수, 증감, 도형)";
export const rates = "연립방정식의 활용(일, 속력)";

export function linear(a: number, b: number) {
  return `${coefficient(a)}x${b > 0 ? "+" : ""}${coefficient(b)}y`;
}

export function row(a: number, b: number, n: number) {
  return `${linear(a, b)}=${n}`;
}

export function integerSpan(lo: number, hi: number) {
  return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
}

export function requireData(condition: unknown): asserts condition {
  if (!condition) throw Error("발문에 맞는 조건과 해를 확인하세요.");
}
