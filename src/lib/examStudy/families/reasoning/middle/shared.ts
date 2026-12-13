/** Only positive, short, printed integers occur in these four word problems. */
export function readPrompt(
  text: string,
  figure: Record<string, unknown> | undefined,
  grammar: RegExp,
): string[] {
  const match = grammar.exec(text);
  if (
    figure != null ||
    !match ||
    match[0] !== text ||
    /\$0\d*|\d{4}/.test(text)
  )
    throw new Error("발문의 조건이나 형식이 올바르지 않습니다.");
  return match.slice(1);
}

export function gcd(a: number, b: number): number {
  while (b) [a, b] = [b, a % b];
  return a;
}

export function fraction(numerator: number, denominator: number): string {
  if (numerator % denominator === 0) return String(numerator / denominator);
  const divisor = gcd(Math.abs(numerator), denominator);
  return `\\frac{${numerator / divisor}}{${denominator / divisor}}`;
}

export function tuples(rows: readonly (readonly number[])[]): string {
  return rows.map((row) => `$(${row.join(",")})$`).join(", ");
}
