export type Five = [number, number, number, number, number];

export const list = (values: readonly number[]) => `$${values.join(", ")}$`;

export function isFive(value: unknown): value is Five {
  return (
    Array.isArray(value) &&
    value.length === 5 &&
    value.every(
      (n, i) => Number.isInteger(n) && n >= 0 && (i === 0 || n > value[i - 1]),
    ) &&
    value[4] - value[0] <= 24
  );
}

export function boxFigure(a: Five, b: Five) {
  const axisMin = Math.min(a[0], b[0]);
  const span = Math.max(a[4], b[4]) - axisMin;
  return {
    version: 2,
    kind: "boxPlot",
    label: "가",
    values: a,
    series2: { label: "나", values: b },
    axisMin,
    axisMax: axisMin + 2 * Math.ceil(span / 2),
    axisStep: 2,
    maxWidth: 460,
    xLabel: "(점)",
    xLabelPosition: "below",
  };
}
