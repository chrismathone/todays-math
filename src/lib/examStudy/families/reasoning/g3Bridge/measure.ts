import { n, unitNum } from "@/lib/elementary/format";

export const capacity = "2-5-3 들이의 합과 차";
export const mass = "2-5-6 무게의 합과 차";
// A printed quantity is one math span. Validate its units and both
// components before any solver uses it as a search bound.
export const measurePattern = String.raw`(\$[^$\n]{1,55}\$)`;

function units(major: "L" | "kg", minor: "mL" | "g") {
  const large = (x: number | string) => unitNum(x, major);
  const small = (x: number | string) => unitNum(x, minor);
  const format = (x: number) => {
    if (x < 1000) return small(x);
    const whole = Math.floor(x / 1000);
    return x % 1000 === 0
      ? large(whole)
      : n(`${whole}\\,\\mathrm{${major}}\\ ${x % 1000}\\,\\mathrm{${minor}}`);
  };
  function parse(text: string) {
    const match =
      /^\$(?:([1-9])\\,\\mathrm\{(L|kg)\}(?:\\ )?)?(?:([1-9]\d{0,2})\\,\\mathrm\{(mL|g)\})?\$$/.exec(
        text,
      );
    if (
      !match ||
      (match[2] && match[2] !== major) ||
      (match[4] && match[4] !== minor)
    )
      throw new Error("측정 단위가 맞지 않습니다.");
    const value = Number(match[1] ?? 0) * 1000 + Number(match[3] ?? 0);
    if (value === 0 || format(value) !== text)
      throw new Error("측정값 표기가 맞지 않습니다.");
    return value;
  }
  function subtract(a: number, b: number) {
    const before = Math.floor(a / 1000),
      after = Math.floor(b / 1000);
    const x = a % 1000,
      y = b % 1000;
    const borrow = x < y;
    const convert = borrow
      ? `${small(x)}에서 ${small(y)}을 뺄 수 없어 ${large(1)}을 ${small(1000)}으로 바꾼다. 그러면 ${large(`${before}-1=${before - 1}`)}와 ${small(`1000+${x}=${1000 + x}`)}가 된다. `
      : "";
    const available = borrow ? x + 1000 : x,
      whole = before - Number(borrow);
    return `${convert}같은 단위끼리 빼면 ${small(`${available}-${y}=${available - y}`)}, ${large(`${whole}-${after}=${whole - after}`)}이므로 차는 ${format(a - b)}이다.`;
  }
  function add(a: number, b: number) {
    const x = a % 1000,
      y = b % 1000;
    const first = Math.floor(a / 1000),
      second = Math.floor(b / 1000);
    const carry = x + y >= 1000;
    const larger = large(
      `${first}+${second}${carry ? "+1" : ""}=${first + second + Number(carry)}`,
    );
    const extra = carry
      ? ` ${small(1000)}을 ${large(1)}로 바꾸면 ${small(`${x + y}-1000=${x + y - 1000}`)}이 남는다.`
      : "";
    return `작은 단위끼리 더하면 ${small(`${x}+${y}=${x + y}`)}이다.${extra} 큰 단위는 ${larger}이므로 합하면 ${format(a + b)}이다.`;
  }
  const unit = n(`\\mathrm{${minor}}`);
  function convert(values: number[]) {
    const conversions = [...new Set(values)]
      .filter((x) => x >= 1000)
      .map((value) => {
        const whole = Math.floor(value / 1000),
          rest = value % 1000;
        return `${format(value)}는 $1000\\times${whole}${rest ? `+${rest}` : ""}=${value}$`;
      });
    return `${large(1)}는 ${small(1000)}이므로 이제부터 ${unit} 단위로 계산한다. ${conversions.join(", ")}이다.`;
  }
  return { small, large, format, parse, subtract, add, unit, convert };
}
export const litres = units("L", "mL");
export const grams = units("kg", "g");
