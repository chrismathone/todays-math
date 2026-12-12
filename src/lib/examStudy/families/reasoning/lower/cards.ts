/** Put each pair of distinct physical cards in one common order. */
export function pairs(cards: readonly number[]) {
  return cards.flatMap((a, i) =>
    cards.slice(i + 1).map((b) => [a, b] as const),
  );
}

export function multiplication(x: number, y: number) {
  return `$${x}\\times${y}=${x * y}$`;
}
