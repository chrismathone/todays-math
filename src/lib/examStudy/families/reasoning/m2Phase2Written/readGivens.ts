import { requireCondition } from "../foundations/shared";
import { reasoningJosa } from "../reasoningJosa";

/** Read standalone integer givens and check the entire printed question. */
export function readGivens<T extends number[]>(
  content: string,
  print: (...givens: T) => string,
): T {
  const givens = [...content.matchAll(/\$(-?\d{1,4})(?:\^\\circ)?\$/g)].map(
    ([, value]) => Number(value),
  ) as T;
  requireCondition(
    givens.length === print.length &&
      reasoningJosa(print(...givens)) === content,
  );
  return givens;
}
