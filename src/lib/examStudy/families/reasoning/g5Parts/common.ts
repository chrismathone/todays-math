import { fmtFrac, gcd } from "@/lib/elementary/math";
import { fraction } from "../g5Bridge/common";

export type Part = readonly [top: number, bottom: number];
export type Mixed = readonly [whole: number, top: number, bottom: number];

export const mixed = ([w, n, d]: Mixed) => `${w}${fraction(n, d)}`;
export const measure = (q: Mixed, unit: string) =>
  `$${mixed(q)}\\,\\mathrm{${unit}}$`;
export const measurePattern = (unit: string) =>
  String.raw`\$([1-9]\d?)\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\\,\\mathrm\{${unit}\}\$`;

export function readMixed(digits: number[], at: number): Mixed {
  const [w, n, d] = digits.slice(at, at + 3);
  if (!(w > 0 && w <= 99)) throw Error("대분수의 자연수 부분을 확인하세요.");
  return [w, ...proper(n, d)];
}

/** Show the regrouping itself before the two component differences. */
export function takeAway([w, n, d]: Mixed, [v, m, e]: Mixed, base: number) {
  const a = n * (base / d),
    b = m * (base / e),
    borrow = a < b;
  const left = borrow ? a + base : a;
  const whole = borrow ? w - 1 : w;
  if (whole < v) throw Error("빼는 수가 더 큽니다.");
  const result = fmtFrac((whole - v) * base + left - b, base);
  const regroup = borrow
    ? `$${a}<${b}$이므로 $${w}=${w - 1}+1$에서 $1=${fraction(base, base)}$을 받아내린다. $${fraction(a, base)}+${fraction(base, base)}=\\frac{${a}+${base}}{${base}}=${fraction(left, base)}$이다.`
    : `$${a}${a === b ? "=" : ">"}${b}$이므로 바로 뺄 수 있다.`;
  const difference = left === b ? "0" : reduce(left - b, base);
  return `분수 부분은 각각 $${expand([n, d], base)}$, $${expand([m, e], base)}$이다. ${regroup} 자연수 부분은 $${whole}-${v}=${whole - v}$이고 분수 부분의 차는 $${fraction(left, base)}-${fraction(b, base)}=\\frac{${left}-${b}}{${base}}=${difference}$이다. 두 부분을 합하면 $${result}$이다.`;
}

/** Data read from the printed question. Never silently turn a damaged proper
 * fraction into a whole number or another kind of given. */
export function proper(top: number, bottom: number): Part {
  if (!(0 < top && top < bottom && bottom <= 99))
    throw Error("진분수의 분모와 분자를 확인하세요.");
  return [top, bottom];
}

// Keep denominators intact until the child has seen the common unit.
export function expand([n, d]: Part, base: number) {
  const k = base / d;
  if (!Number.isInteger(k) || k < 1) throw Error("공통분모 오류");
  if (k === 1) return fraction(n, d);
  return `${fraction(n, d)}=\\frac{${n}\\times${k}}{${d}\\times${k}}=${fraction(n * k, base)}`;
}

export function reduce(n: number, d: number) {
  const by = gcd(n, d);
  if (by === 1) return fraction(n, d);
  return `${fraction(n, d)}=\\frac{${n}\\div${by}}{${d}\\div${by}}=${fraction(n / by, d / by)}`;
}

/** Convert an integer number of equal units to a reduced mixed number. */
export function regroup(n: number, d: number) {
  if (n < d) return `$${reduce(n, d)}$`;
  const w = Math.floor(n / d),
    r = n % d;
  if (!r) return `$${n}=${d}\\times${w}$이므로 $${fraction(n, d)}=${w}$`;
  const simple = `$${reduce(r, d)}$`;
  const shorten =
    gcd(r, d) === 1
      ? "이므로 "
      : `이고 나머지에 해당하는 분수는 ${simple}이므로 `;
  return `$${n}=${d}\\times${w}+${r}$${shorten}$${fraction(n, d)}=${w}+${fraction(r, d)}=${fmtFrac(n, d)}$`;
}

export const partPattern = String.raw`\$\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$`;
export const mixedPattern = String.raw`\$([1-9]\d?)\\frac\{([1-9]\d?)\}\{([1-9]\d?)\}\$`;
export function improper(q: Mixed) {
  const [w, n, d] = q;
  return `${mixed(q)}=\\frac{${d}\\times${w}+${n}}{${d}}=\\frac{${d * w}+${n}}{${d}}=${fraction(w * d + n, d)}`;
}

export function timesCount(n: number, d: number, times: number) {
  return `${fraction(n, d)}\\times${times}=\\frac{${n}\\times${times}}{${d}}=${fraction(n * times, d)}`;
}

export function countPart(count: number, [n, d]: Part) {
  const each = count / d;
  if (!Number.isInteger(each)) throw Error("똑같이 나눈 수를 확인하세요.");
  return `${count}\\times${fraction(n, d)}=(${count}\\div${d})\\times${n}=${each}\\times${n}=${each * n}`;
}

/** Keep the full product for the next addition or comparison. */
export function product([n, d]: Part, [m, e]: Part) {
  return `${fraction(n, d)}\\times${fraction(m, e)}=\\frac{${n}\\times${m}}{${d}\\times${e}}=${fraction(n * m, d * e)}`;
}

export function triple([a, d]: Part, [b, e]: Part, [c, g]: Part) {
  return `${fraction(a, d)}\\times${fraction(b, e)}\\times${fraction(c, g)}=\\frac{${a}\\times${b}\\times${c}}{${d}\\times${e}\\times${g}}=\\frac{${a * b}\\times${c}}{${d * e}\\times${g}}=${reduce(a * b * c, d * e * g)}`;
}
