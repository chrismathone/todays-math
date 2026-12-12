import { n } from "@/lib/elementary/format";
import { geometryLabel } from "@/lib/math/geometryNotation";

export const lines = "1-2-1 선분, 반직선, 직선";
export const circles = "2-3-1 원의 중심, 지름, 반지름";
export const point = (name: string) => n(geometryLabel(name, "point"));
export const segment = (name: string) => n(geometryLabel(name, "segment"));
export const line = (name: string) => n(geometryLabel(name, "line"));
export const ray = (name: string) => n(geometryLabel(name, "ray"));
export const points = (names: string) => [...names].map(point).join(", ");
export const pointGroup = (names: string) =>
  n(`(${[...names].map((name) => geometryLabel(name, "point")).join(", ")})`);
export const alphabet = "ABCDEFGHIJK";

// Geometry has to survive both the authoring and print notation checks.
// Read the labels from the page. A bare/italic point is never a segment.
export const sequencePattern = String.raw`(\$\\mathrm\{[A-K]\}\$(?:, \$\\mathrm\{[A-K]\}\$){3,10})`;
export const pointPattern = String.raw`\$\\mathrm\{([A-K])\}\$`;
export const linePattern = String.raw`\$\\overleftrightarrow\{\\mathrm\{([A-K]{2})\}\}\$`;
export function readOrder(sequence: string, specifiedLine?: string) {
  const names = Array.from(
    sequence.matchAll(/\\mathrm\{([A-K])\}/g),
    (m) => m[1],
  ).join("");
  if (
    new Set(names).size !== names.length ||
    (specifiedLine !== undefined && specifiedLine !== names[0] + names.at(-1))
  )
    throw new Error("표시한 점과 직선의 이름을 확인하세요.");
  return names;
}
