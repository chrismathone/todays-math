const lessons: readonly Readonly<Record<string, readonly number[]>>[] = [
  {
    "mirror-columns": [1, 2],
    "colored-panels": [1, 2],
    "two-landmarks": [1, 2],
    "window-threshold": [2, 3],
    "camera-budget": [2, 3],
    "ordered-side-photos": [1, 2],
  },
  {
    "side-and-roof": [2, 3],
    "behind-both-ends": [2],
    "shortened-screen": [2],
    "scale-behind-wall": [2, 3],
    "hidden-pair-count": [2, 3],
    "permutation-curtain": [2, 3],
  },
  {
    "single-peak-location": [2, 3],
    "upper-floor-mask": [1, 3],
    "pair-height-labels": [3],
    "raise-crossing": [2, 3],
    "diagonal-peak-placements": [2, 3],
    "trim-to-two-views": [2, 3],
  },
  {
    "matched-height-groups": [1, 2, 3],
    "balanced-height-register": [1, 2],
    "tiered-inspection": [1, 2],
    "regular-label-gap": [2, 3],
    "mirror-height-transfers": [1, 2],
    "total-with-new-profile": [1, 2, 3],
  },
  {
    "layer-to-tower-histogram": [1, 2, 3],
    "support-completion": [2, 3],
    "l-stencil-on-two-rows": [2, 3],
    "lifted-base-strip": [1, 2, 3],
    "shift-layer-and-repair": [2, 3],
    "two-separated-supports": [2, 3],
  },
  {
    "complete-the-frame": [1, 2],
    "corner-to-edge": [1],
    "connect-via-marker": [2],
    "rotate-before-moving": [1, 3],
    "join-for-carrier": [2],
    "border-tower-orbits": [1, 3],
  },
];

export const g6Reinforce20261221Chapter23Targets: Readonly<
  Record<string, readonly string[]>
> = Object.fromEntries(
  lessons.flatMap((targets, i) =>
    Object.entries(targets).map(([key, concepts]) => [
      `reasoning-g6-r20261221-ch23-${key}`,
      concepts.map((number) => `e6-2-3-${i + 1}-c${number}`),
    ]),
  ),
);
