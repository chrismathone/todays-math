import { decLatex } from "@/lib/elementary/format";
import { fraction } from "../g5Bridge/common";

export const section = "1-4-5 분수와 소수의 크기 비교";
export const decimal = (parts: number) =>
  decLatex(parts / 1000, 3).replace(/0{1,2}$/, "");
export const thousandths = (printed: string) =>
  Number(printed.slice(2).padEnd(3, "0"));

export function conversion([n, d]: readonly number[]) {
  const denominator = [10, 100, 1000].find((x) => x % d === 0);
  if (!denominator)
    throw Error("소수 셋째 자리 안에서 나타낼 분수를 고릅니다.");
  const by = denominator / d;
  const value = decimal((n * 1000) / d);
  const expanded =
    by === 1
      ? ""
      : `=\\frac{${n}\\times${by}}{${d}\\times${by}}=${fraction(n * by, denominator)}`;
  return { value, proof: `$${fraction(n, d)}${expanded}=${value}$` };
}
