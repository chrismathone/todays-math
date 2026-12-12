/** Parsing and typesetting only. The mathematical checks live in each solver. */
export function read(
  content: string,
  figure: Record<string, unknown> | undefined,
  syntax: RegExp,
): string[] {
  const match = syntax.exec(content);
  if (figure != null || !match || match[0] !== content)
    throw new Error("지면의 조건이 누락되었거나 바뀌었습니다.");
  return match.slice(1);
}

export function runs(ns: readonly number[]): string {
  if (!ns.length) throw new Error("조건을 만족하는 자연수가 없습니다.");
  const result: string[] = [];
  for (let i = 0; i < ns.length; i++) {
    const from = ns[i];
    while (ns[i + 1] === ns[i] + 1) i++;
    result.push(
      from === ns[i] ? `$n=${from}$` : `$${from}\\le n\\le ${ns[i]}$`,
    );
  }
  return result.join(" 또는 ");
}

export const root = (n: string | number) => `\\sqrt{${n}}`;

export const times = (n: number, term: string) =>
  n === 0
    ? "0"
    : `${n < 0 ? "-" : ""}${Math.abs(n) === 1 ? "" : Math.abs(n)}${term}`;
