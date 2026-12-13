import { gcd } from "@/lib/elementary/math";

// Keep improper fractions in the same form on both sides of a proportion.
// This is for the printed verification only. Solvers read the original terms.
export function ratioWork(first: number, second: number): string {
  const by = gcd(first, second);
  const division = `${first}\\div${second}=\\frac{${first}}{${second}}`;
  const cancel =
    by === 1
      ? ""
      : `=\\frac{${first}\\div${by}}{${second}\\div${by}}=\\frac{${first / by}}{${second / by}}`;
  return `$${division}${cancel}${by === second ? `=${first / by}` : ""}$`;
}
