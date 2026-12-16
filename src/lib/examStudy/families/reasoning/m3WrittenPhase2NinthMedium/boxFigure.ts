import { stableStringify } from "../../../identity";
import { requireCondition } from "../foundations/shared";

export type Five = [number, number, number, number, number];

export function boxFigure(values: Five, other?: Five) {
  return {
    version: 2,
    kind: "boxPlot",
    label: other ? "가" : "환산 전",
    values,
    ...(other ? { series2: { label: "나", values: other } } : {}),
    axisMin: Math.min(values[0], other?.[0] ?? values[0]),
    axisMax: Math.max(values[4], other?.[4] ?? values[4]),
    axisStep: 1,
    maxWidth: 460,
    xLabel: "(점)",
    xLabelPosition: "below",
  };
}

function readFive(value: unknown): Five {
  requireCondition(
    Array.isArray(value) &&
      value.length === 5 &&
      value.every(
        (n, i) => Number.isInteger(n) && (i === 0 || n > value[i - 1]),
      ) &&
      value[0] >= 0 &&
      value[4] - value[0] <= 20,
  );
  return value as Five;
}

export function readBox(spec: Record<string, unknown> | undefined) {
  const values = readFive(spec?.values);
  const other =
    spec?.series2 === undefined
      ? undefined
      : readFive((spec.series2 as { values?: unknown }).values);
  requireCondition(
    stableStringify(spec) === stableStringify(boxFigure(values, other)),
  );
  return { values, other };
}

export function list(values: readonly number[]) {
  return "$" + values.join(", ") + "$";
}
