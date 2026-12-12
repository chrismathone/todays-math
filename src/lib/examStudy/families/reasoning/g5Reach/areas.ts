import { fracLatex, unitNum } from "@/lib/elementary/format";
import { fraction } from "../../../reinforcementMath";
import { geometryLabel } from "@/lib/math/geometryNotation";

export function scaled(value: number, scale: number) {
  const part = fraction(value, scale);
  return fracLatex(part.n, part.d);
}

export const section = "1-6-5 마름모와 사다리꼴의 넓이";
export const area = (value: string | number) => `$${value}\\,\\mathrm{cm}^2$`;
export const length = (value: string | number) => unitNum(value, "cm");
export const segment = (name: string) => `$${geometryLabel(name, "segment")}$`;
export const diamond = (x: number, y: number) =>
  area(`${x}\\times${y}\\div2=${x * y}\\div2=${(x * y) / 2}`);
