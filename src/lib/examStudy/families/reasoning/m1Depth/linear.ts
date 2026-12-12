export const linearSection = "일차식의 뜻Ⅱ";

export type Linear = readonly [x: number, constant: number];

export function expression([a, b]: Linear): string {
  if (!a) return String(b);
  const coefficient = a === 1 ? "" : a === -1 ? "-" : String(a);
  return coefficient + "x" + (b > 0 ? "+" + b : b < 0 ? String(b) : "");
}

/** The printed cards use x and -x, never 1x, leading zeroes or +0. */
export function readExpression(text: string): Linear {
  const match = /^(-?)([1-9]\d{0,2})?x([+-][1-9]\d{0,2})?$/.exec(text);
  if (!match || match[0] !== text || match[2] === "1")
    throw new Error("잘못된 일차식입니다.");
  return [(match[1] ? -1 : 1) * Number(match[2] ?? 1), Number(match[3] ?? 0)];
}

export function readCards(
  list: string,
  { allowConstants = false } = {},
): Linear[] {
  return list.split(", ").map((item): Linear => {
    if (!item.startsWith("$") || !item.endsWith("$"))
      throw new Error("식의 구분이 잘못되었습니다.");
    const value = item.slice(1, -1);
    if (allowConstants && /^(?:0|-?[1-9]\d{0,2})$/.test(value))
      return [0, Number(value)];
    return readExpression(value);
  });
}

export function writeCards(cards: readonly Linear[]): string {
  return cards.map((card) => `$${expression(card)}$`).join(", ");
}
