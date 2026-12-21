export const idPrefix = "reasoning-g4-r20261221-ch14-";

const lessons = [
  [
    1,
    ["c1", "c2"],
    [
      "checkpoint-detour",
      "checkerboard-arrivals",
      "wall-gates",
      "one-upward-move",
      "three-row-paths",
      "two-sensor-windows",
    ],
  ],
  [
    2,
    ["c1", "c3"],
    [
      "shared-sheet-margins",
      "overlap-and-new-edge",
      "equal-empty-margins",
      "first-slide-overlap",
      "swept-rectangle",
      "two-sliding-windows",
    ],
  ],
  [
    3,
    ["c1", "c3"],
    [
      "paired-sticker-crease",
      "matching-mirror-marks",
      "two-parallel-creases",
      "one-flap-cover",
      "paired-crossed-creases",
      "two-fold-punches",
    ],
  ],
  [
    4,
    ["c1"],
    [
      "two-fixed-pivots",
      "passing-angle-marks",
      "total-angle-and-position",
      "interchange-pivots",
      "safe-dial-orders",
    ],
  ],
  [4, ["c1", "c2"], ["hinged-card-clearance"]],
] as const;

export const g4Reinforce20261221Chapter14Targets: Readonly<
  Record<string, readonly string[]>
> = Object.fromEntries(
  lessons.flatMap(([lesson, concepts, keys]) =>
    keys.map((key) => [
      idPrefix + key,
      concepts.map((id) => `e4-1-4-${lesson}-${id}`),
    ]),
  ),
);
