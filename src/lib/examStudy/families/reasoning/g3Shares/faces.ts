import { fraction, mixed, requireGivens } from "./common";

// Fractions as printed. A mixed number has an extra whole part. Neither
// the rank nor the converted numerator is part of a question's givens.
export type Face =
  readonly [numerator: number] | readonly [whole: number, numerator: number];

export const face = (c: Face, d: number) =>
  c.length === 1 ? fraction(c[0], d) : mixed(c[0], c[1], d);

export function readFaces(text: string, size: number) {
  const fields = text.split(", ");
  requireGivens(fields.length === size);
  const cards = fields.map((field) => {
    const m = /^\$([1-9])?\\frac\{([1-9]\d?)\}\{([2-9])\}\$$/.exec(field);
    requireGivens(!!m && m[0] === field);
    const whole = Number(m[1] ?? 0);
    const numerator = Number(m[2]);
    const denominator = Number(m[3]);
    requireGivens(
      whole > 0 ? numerator < denominator : numerator >= denominator,
    );
    return { whole, numerator, denominator };
  });
  requireGivens(cards.every((c) => c.denominator === cards[0].denominator));
  return cards;
}
