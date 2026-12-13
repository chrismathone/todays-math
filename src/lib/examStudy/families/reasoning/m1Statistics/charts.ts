import { z } from "zod";

type Kind = "histogram" | "freqPolygon";

export function chart(
  kind: Kind,
  width: number,
  values: number[],
  lower?: number[],
) {
  const first = kind === "histogram" ? 0 : width;
  return {
    version: "elem-1",
    kind,
    classes: Array.from(
      { length: values.length + 1 },
      (_, i) => first + width * i,
    ),
    values: values.slice(),
    xLabel: "(분)",
    yLabel: "(명)",
    yMax: 12,
    yStep: 2,
    ...(lower
      ? {
          label: "큰 도수",
          series2: { values: lower.slice(), label: "작은 도수" },
        }
      : {}),
  };
}

// A one-person grid subdivision must represent each student exactly. Reject
// omitted bars, extra series, hidden values and changes to the printed scales.
const scale = {
  version: z.literal("elem-1"),
  xLabel: z.literal("(분)"),
  yLabel: z.literal("(명)"),
  yMax: z.literal(12),
  yStep: z.literal(2),
  classes: z.array(z.number().int().min(0).max(99)),
  values: z.array(z.number().int().min(1).max(12)),
};
const single = z.strictObject({
  ...scale,
  kind: z.enum(["histogram", "freqPolygon"]),
});
const double = z.strictObject({
  ...scale,
  kind: z.literal("freqPolygon"),
  label: z.literal("큰 도수"),
  series2: z.strictObject({
    label: z.literal("작은 도수"),
    values: scale.values.length(5),
  }),
});

function readScale(
  { classes, values }: z.infer<typeof single>,
  firstIsZero: boolean,
  size: number,
) {
  const width = classes[1] - classes[0];
  if (
    values.length !== size ||
    classes.length !== size + 1 ||
    width <= 0 ||
    classes[0] !== (firstIsZero ? 0 : width) ||
    classes.some((x, i) => i > 0 && x - classes[i - 1] !== width)
  )
    throw Error("그래프의 계급 수 또는 눈금이 맞지 않습니다.");
  return { width, values };
}

export function readChart(
  figure: Record<string, unknown> | undefined,
  kind: Kind,
  size: 4 | 5,
) {
  const printed = single.parse(figure);
  if (printed.kind !== kind) throw Error("그래프의 종류가 다릅니다.");
  return readScale(printed, kind === "histogram", size);
}

export function readBoth(figure: Record<string, unknown> | undefined) {
  const printed = double.parse(figure);
  const { width, values } = readScale(printed, false, 5);
  const lower = printed.series2.values;
  if (lower.some((x, i) => x >= values[i]))
    throw Error("두 도수의 대소 관계가 맞지 않습니다.");
  return { width, upper: values, lower };
}
