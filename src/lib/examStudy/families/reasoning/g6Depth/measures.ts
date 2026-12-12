import { fracLatex } from "@/lib/elementary/format";

export function reduced(numerator: number, denominator: number): string {
  if (
    !Number.isSafeInteger(numerator) ||
    !Number.isSafeInteger(denominator) ||
    denominator <= 0
  )
    throw new Error("분수의 단위를 확인하세요.");
  let a = Math.abs(numerator),
    b = denominator;
  while (b) [a, b] = [b, a % b];
  return fracLatex(numerator / a, denominator / a);
}

export const cm = (n: number | string) => `$${n}\\,\\mathrm{cm}$`;
export const square = (n: number | string) => `$${n}\\,\\mathrm{cm}^2$`;
export const cubic = (n: number | string) => `$${n}\\,\\mathrm{cm}^3$`;
