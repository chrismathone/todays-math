import { expr, unitNum } from "@/lib/elementary/format";
import { plus } from "./shared";
export const ml = (n: number) => unitNum(n, "mL");
export const unit = expr("\\mathrm{mL}");
export const cap = (n: number) =>
  n < 1000
    ? ml(n)
    : n === 1000
      ? unitNum(1, "L")
      : expr(`1\\,\\mathrm{L}\\ ${n - 1000}\\,\\mathrm{mL}`);

export function toMillilitres(values: readonly number[]) {
  const converted = [...new Set(values)].filter((x) => x > 1000);
  return `여러 들이를 더하거나 빼려면 단위를 먼저 맞춘다. ${unitNum(1, "L")}는 ${ml(1000)}이므로 ${converted.map((v) => `${cap(v)}는 ${plus(1000, v - 1000)}`).join(", ")}이다. 아래의 수는 모두 ${unit} 단위이다.`;
}
