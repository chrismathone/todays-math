import { fraction } from "../middle/shared";

/** The families print no diagram and only short, positive integer givens. */
export function readNumbers(
  content: string,
  figure: Record<string, unknown> | undefined,
  grammar: RegExp,
): number[] {
  const match = grammar.exec(content);
  if (
    figure != null ||
    !match ||
    match[0] !== content ||
    match.slice(1).some((value) => !/^[1-9]\d{0,2}$/.test(value))
  )
    throw new Error("발문의 조건 또는 수의 표기가 올바르지 않습니다.");
  return match.slice(1).map(Number);
}

export function ratio(n: number, d: number): string {
  if (!Number.isSafeInteger(n) || !Number.isSafeInteger(d) || d === 0)
    throw new Error("분수의 분자와 분모를 확인하세요.");
  return (n * d < 0 ? "-" : "") + fraction(Math.abs(n), Math.abs(d));
}

/** A leading coefficient, with a unit magnitude left implicit. */
export function coefficient(n: number): string {
  return n === 1 ? "" : n === -1 ? "-" : String(n);
}

export function signed(n: number): string {
  if (n === 0) return "";
  return n > 0 ? `+${n}` : String(n);
}

export function factor(n: number): string {
  return n < 0 ? `(${n})` : String(n);
}
