import { fracLatex } from "@/lib/elementary/format";
import { check } from "./common";

// All measures, including givens in parameters, count pieces of length 1/d.
// Keep the original denominator. The grade 4 task does not require reduction.
export function pieces(n: number, d: number) {
  return `\\frac{${n}}{${d}}`;
}

export function readLengths(...lengths: string[]) {
  let denominator = 0;
  const counts = lengths.map((value) => {
    const parsed = /^([1-9]\d?)\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}$/.exec(value);
    check(parsed);
    const [, whole, n, d] = parsed.map(Number);
    check(n < d && d <= 12 && (!denominator || denominator === d));
    denominator = d;
    return whole * d + n;
  });
  return { denominator, counts };
}

/** Expand the exchange of a whole before subtracting, even when none
 * of the whole-number part will be left after subtraction. */
export function borrowing(a: number, b: number, d: number) {
  const top = Math.floor(a / d),
    bottom = Math.floor(b / d);
  const x = a % d,
    y = b % d;
  check(a > b && x < y);
  return [
    `분수 부분은 $${pieces(x, d)}<${pieces(y, d)}$이므로 바로 뺄 수 없다. $1=${pieces(d, d)}$이므로 자연수 부분에서 $1$을 가져오면 $${top}-1=${top - 1}$이 남고 분수 부분은 $${pieces(x, d)}+${pieces(d, d)}=${pieces(x + d, d)}$이 된다.`,
    `자연수 부분은 $${top - 1}-${bottom}=${top - 1 - bottom}$이다. 한 조각의 크기는 그대로이므로 분수 부분은 분자끼리 빼서 $${pieces(x + d, d)}-${pieces(y, d)}=${pieces(x + d - y, d)}$이다.`,
  ];
}

export function addition(a: number, b: number, d: number) {
  const sum = `$${fracLatex(a, d)}+${fracLatex(b, d)}=${fracLatex(a + b, d)}$`;
  const x = a % d,
    y = b % d;
  if (x + y < d) return sum;
  const whole = Math.floor(a / d) + Math.floor(b / d);
  return `분수 부분의 합은 $${pieces(x, d)}+${pieces(y, d)}=${pieces(x + y, d)}=${fracLatex(x + y, d)}$이다. 자연수 부분의 합 $${whole}$에 $1$을 보태면 $${whole}+1=${whole + 1}$이므로 ${sum}`;
}
