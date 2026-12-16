export function withPointMarkers(
  spec: Record<string, unknown>,
  ...names: string[]
) {
  const points = spec.points as Record<string, [number, number]>;
  return {
    ...spec,
    points: {
      ...points,
      ...Object.fromEntries(
        names.map((name) => {
          const [x, y] = points[name];
          return [name, { x, y, dot: true }];
        }),
      ),
    },
  };
}
