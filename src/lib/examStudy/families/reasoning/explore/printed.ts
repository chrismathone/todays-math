/** Each grammar covers the entire printed question, including units and the task.
 * Some questions use a literal zero, so restrict the numbers at each position. */
export function readText(
  text: string,
  figure: Record<string, unknown> | undefined,
  grammar: RegExp,
): string[] {
  const match = grammar.exec(text);
  if (figure != null || !match || match[0] !== text)
    throw new Error("발문의 조건이나 형식이 올바르지 않습니다.");
  return match.slice(1);
}
