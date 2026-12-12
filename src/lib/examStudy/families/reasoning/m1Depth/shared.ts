/** All of these problems are entirely on the printed page. No figure, hidden seed or extra clauses. */
export function read(
  content: string,
  figure: Record<string, unknown> | undefined,
  grammar: RegExp,
): string[] {
  const match = grammar.exec(content);
  if (
    figure != null ||
    !match ||
    match[0] !== content ||
    /\d{4}|(?:^|\D)0\d|-0(?!\.)/.test(content)
  )
    throw new Error("발문의 조건이나 표기가 올바르지 않습니다.");
  return match.slice(1);
}

export const divisorSection = "최대공약수와 최소공배수의 활용";
export const signSection = "유리수의 곱셈";

export function divisors(n: number): number[] {
  const result: number[] = [];
  for (let i = 1; i <= n; i++) if (n % i === 0) result.push(i);
  return result;
}

/** Parentheses around a negative operand avoid ambiguous strings such as 2--3. */
export function operand(n: number): string {
  return n < 0 ? `(${n})` : String(n);
}

export function total(ns: readonly number[]): number {
  return ns.reduce((a, b) => a + b, 0);
}

export const proportionSection = "반비례 관계 y=a/x의 그래프";

/** Repeated factors are printed individually so pupils can see which
 * copies must be kept in a gcd or supplied for a common multiple. */
export function primeFactors(n: number): number[] {
  const factors: number[] = [];
  for (let prime = 2; prime <= n; prime++) {
    while (n % prime === 0) {
      factors.push(prime);
      n /= prime;
    }
  }
  return factors;
}
