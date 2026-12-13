import { n, unitNum } from "@/lib/elementary/format";
import { grams, litres } from "../g3Bridge/measure";

export {
  bridge as measure,
  mark,
  plus,
  minus,
  times,
  only,
  range,
  list,
  cm,
} from "../g3Bridge/common";
export { read, tuple } from "../g3Reach/common";
export { measurePattern as qty } from "../g3Bridge/measure";
export { n } from "@/lib/elementary/format";

export const ruler = "1-5-1 1cm보다 작은 단위";
export const roads = "1-5-2 1m보다 큰 단위";
export const mm = (value: string | number) => unitNum(value, "mm");
export const m = (value: string | number) => unitNum(value, "m");

// Ruler readings and route signs are printed in mixed units. A single
// reading is always one math span, including both parts of the measure.
function lengths(large: "cm" | "km", small: "mm" | "m", size: number) {
  function print(value: number) {
    const whole = Math.floor(value / size),
      rest = value % size;
    if (!whole) return unitNum(rest, small);
    if (!rest) return unitNum(whole, large);
    return n(`${whole}\\,\\mathrm{${large}}\\ ${rest}\\,\\mathrm{${small}}`);
  }
  const pattern = new RegExp(
    String.raw`^\$(?:([1-9]\d?)\\,\\mathrm\{${large}\}(?:\\ )?)?(?:([1-9]\d{0,2})\\,\\mathrm\{${small}\})?\$$`,
  );
  function parse(text: string) {
    const match = pattern.exec(text);
    if (!match) throw Error("단위를 확인하세요.");
    const value = Number(match[1] ?? 0) * size + Number(match[2] ?? 0);
    if (!value || value > (size === 10 ? 300 : 9999) || print(value) !== text)
      throw Error("눈금이나 거리의 표기를 확인하세요.");
    return value;
  }
  return {
    print,
    parse,
    work: (values: readonly number[]) =>
      conversions(values, size, large, small, print),
  };
}

// Make the unit change and the remaining addition visible separately.
function conversions(
  values: readonly number[],
  size: number,
  large: string,
  small: string,
  print: (x: number) => string,
) {
  const conversions = [...new Set(values)]
    .filter((x) => x > size)
    .map((x) => {
      const whole = Math.floor(x / size),
        rest = x % size;
      const base = whole * size;
      const expression = `${size}\\times${whole}=${base}`;
      const sum = rest ? `${base}+${rest}=${x}` : "";
      const steps = whole === 1 ? sum : expression;
      return `${print(x)}는 ${unitNum(steps, small)}${whole > 1 && rest ? `에 ${unitNum(rest, small)}를 더한 ${unitNum(sum, small)}` : ""}`;
    });
  const intro = `${unitNum(1, large)}는 ${unitNum(size, small)}이므로 $\\mathrm{${small}}$ 단위로 맞춘다.`;
  return conversions.length ? `${intro} ${conversions.join(", ")}이다.` : intro;
}
export const ticks = lengths("cm", "mm", 10);
export const path = lengths("km", "m", 1000);

export const estimate = "1-5-3 길이와 거리를 어림하고 재어 보기";
export const seconds = "1-5-4 1분보다 작은 단위";

export const addition = "1-5-5 시간의 덧셈";
export const duration = (s: number) =>
  `${n(Math.floor(s / 60))}분 ${n(s % 60)}초`;

export const capacity = "2-5-2 들이의 단위";
export const ml = litres.small;
export const bottle = litres.format;
export const litresWork = (values: readonly number[]) =>
  conversions(values, 1000, "L", "mL", bottle);
export function volume(text: string) {
  // Unlike a mixed-unit reading, an all-mL label may have four digits.
  const large = /^\$([1-9]\d{3})\\,\\mathrm\{mL\}\$$/.exec(text);
  return large ? Number(large[1]) : litres.parse(text);
}

export const weighing = "2-5-4 무게 비교하기";
export const mass = "2-5-5 무게의 단위";
export const g = grams.small;
export const kg = grams.large;
export const weight = grams.format;
export const kiloWork = (values: readonly number[]) =>
  conversions(values, 1000, "kg", "g", weight);
export function gramsOnPage(text: string) {
  const raw = /^\$([1-9]\d{3})\\,\\mathrm\{g\}\$$/.exec(text);
  return raw ? Number(raw[1]) : grams.parse(text);
}
