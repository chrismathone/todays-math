import { requireCondition } from "../foundations/shared";

export const tex = String.raw;
export const n = (value: number | string) => `$${value}$`;
export const raw = (top: number | string, d: number) =>
  tex`\frac{${top}}{${d}}`;
export const f = (top: number | string, d: number) => n(raw(top, d));
export const whole = (pieces: number, d: number) => Math.floor(pieces / d);
export const mixed = (pieces: number, d: number) => {
  const units = whole(pieces, d);
  const rest = pieces % d;
  return n(rest ? `${units || ""}${raw(rest, d)}` : units);
};
export const list = (values: readonly number[]) => values.map(n).join(", ");
export const slots = (d: number) => f("@", d);
export const mixedSlots = (d: number) => n(`@${raw("@", d)}`);

export const add = (a: number, b: number, d: number) =>
  n(`${raw(a, d)}+${raw(b, d)}=${raw(a + b, d)}`);
export const sub = (a: number, b: number, d: number) =>
  n(`${raw(a, d)}-${raw(b, d)}=${raw(a - b, d)}`);
export const pieces = (units: number, part: number, d: number) =>
  n(tex`${units}\times${d}+${part}=${units * d + part}`);

export function regroup(a: number, b: number, d: number) {
  const sum = (a % d) + (b % d);
  const units = whole(a, d) + whole(b, d);
  const fractional = `온전한 단위가 ${n(`${whole(a, d)}+${whole(b, d)}=${units}`)}개, 작은 조각이 ${n(`${a % d}+${b % d}=${sum}`)}개이다.`;
  const carry =
    sum >= d
      ? `작은 조각 ${n(d)}개를 온전한 단위 하나로 바꾸면 온전한 단위가 ${n(`${units}+1=${units + 1}`)}개, 작은 조각이 ${n(`${sum}-${d}=${sum - d}`)}개이다.`
      : `작은 조각이 ${n(d)}개보다 적어 온전한 단위가 더 생기지 않는다.`;
  return `${fractional} ${carry} 합은 ${mixed(a + b, d)}이다.`;
}

export function subtractMixed(a: number, b: number, d: number) {
  requireCondition(a >= b);
  const borrow = a % d < b % d;
  const upper = whole(a, d) - Number(borrow);
  const lower = (a % d) + d * Number(borrow);
  return `${mixed(a, d)}에서 ${mixed(b, d)}을 뺀다. ${
    borrow
      ? `작은 조각 ${n(a % d)}개로는 ${n(b % d)}개를 뺄 수 없으므로 온전한 단위 하나를 작은 조각 ${n(d)}개로 바꾸어 ${n(upper)}단위와 ${n(`${a % d}+${d}=${lower}`)}조각으로 센다.`
      : "작은 조각에서 바로 뺄 수 있다."
  } 온전한 단위 ${n(`${upper}-${whole(b, d)}=${upper - whole(b, d)}`)}개와 작은 조각 ${n(`${lower}-${b % d}=${lower - (b % d)}`)}개가 남아 차는 ${mixed(a - b, d)}이다.`;
}
