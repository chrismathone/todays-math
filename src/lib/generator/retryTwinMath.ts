import { rat, type Rat } from "@/lib/stepwise/rational";

export type VerifiedTwinTask = {
  method: string;
  topology: string;
  identity: string;
  answer: string;
  readAnswer: (text: string) => string | null;
};

export function compactTwinMath(text: string): string {
  return text.replace(/[−–]/g, "-").replace(/\s/g, "");
}

export function singleTwinAnswer(text: string): string | null {
  if (/\d\s+\d/.test(text)) return null;
  const answer = compactTwinMath(text);
  return (
    /^\$([^$]+)\$$/.exec(answer)?.[1] ?? (answer.includes("$") ? null : answer)
  );
}

export function readTwinScalar(value: string): Rat | null {
  if (/^[+-]?\d{1,9}$/.test(value)) return rat(Number(value));
  const fraction = /^([+-]?)\\[dt]?frac\{([+-]?\d{1,9})\}\{(\d{1,9})\}$/.exec(
    value,
  );
  if (!fraction || !Number(fraction[3])) return null;
  return rat(
    (fraction[1] === "-" ? -1 : 1) * Number(fraction[2]),
    Number(fraction[3]),
  );
}

export function ratKey(value: Rat): string {
  return `${value.n}/${value.d}`;
}

export function gcd(a: number, b: number): number {
  while (b !== 0) [a, b] = [b, a % b];
  return Math.abs(a);
}
