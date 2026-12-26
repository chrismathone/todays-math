import { need } from "../../check";
import { poly, minusText } from "../HC20119/kit";
import { fracText } from "../HC20120/kit";

export { poly, minusText, plusText, par, gcd2 } from "../HC20119/kit";
export { fracText, readPoint } from "../HC20120/kit";

export const linear = (a: number, b: number, v = "x") =>
  poly([
    [a, v],
    [b, ""],
  ]);
export const ratio = (top: string, bottom: string) =>
  `\\dfrac{${top}}{${bottom}}`;
export const general = (a: number, b: number, c: number, d: number) =>
  ratio(linear(a, b), linear(c, d));
export const normal = (p: number, q: number, k: number) =>
  `${k < 0 ? "-" : ""}${ratio(String(Math.abs(k)), minusText("x", p))}${q > 0 ? "+" : ""}${q || ""}`;

export function readLinear(t: string): [number, number] {
  const m = /^(-?\d*)x([+-]\d+)?$/.exec(t.trim());
  need(!!m, "일차식의 계수를 읽을 수 없습니다.");
  return [Number(m![1] === "-" ? -1 : m![1] || 1), Number(m![2] || 0)];
}
export function readGeneral(t: string) {
  const m = /^\\dfrac\{([^{}]+)\}\{([^{}]+)\}$/.exec(t.trim());
  need(!!m, "일차식의 비를 읽을 수 없습니다.");
  const [a, b] = readLinear(m![1]!),
    [c, d] = readLinear(m![2]!);
  need(c !== 0 && b * c !== a * d, "상수함수이거나 분모가 일차식이 아닙니다.");
  return { a, b, c, d };
}
// 중심을 옮기거나 두 축을 맞바꾸어도 남는 곱의 절댓값을 기약분수로 기록한다.
export const shape = (k: number, c = 1) =>
  `h2f10:curve:${fracText(Math.abs(k), Math.abs(c))}`;
