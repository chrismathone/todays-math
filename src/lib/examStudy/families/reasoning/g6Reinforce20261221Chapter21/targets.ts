const lessonFamilies: readonly (readonly [string, number, ...number[]])[][] = [
  [
    ["unequal-goals", 2],
    ["blend-label", 2],
    ["offset-progress", 2],
    ["same-increase", 2],
    ["two-remainder-signals", 1],
    ["trimmed-comparison", 2],
  ],
  [
    ["margin-as-standard", 2, 3],
    ["slice-calibration", 2, 3],
    ["closing-distance", 2],
    ["nearest-calibration-mark", 2],
    ["same-long-offcuts", 2],
    ["alternating-travel", 2],
  ],
  [
    ["whole-cups-per-row", 1],
    ["retained-samples", 1],
    ["litre-boundaries", 1],
    ["full-trays-only", 1],
    ["split-from-count-and-residue", 1],
    ["capacity-from-two-yields", 1],
  ],
  [
    ["stale-reading-scale", 1, 2],
    ["grade-two-claims", 2],
    ["acceptance-adjusted-output", 2],
    ["two-reported-units", 2],
    ["quotient-card-product", 2],
    ["largest-proper-card-result", 2],
  ],
  [
    ["more-than-half-kit", 1, 2],
    ["pool-by-source", 1, 2, 3],
    ["threshold-combined-crates", 1, 2],
    ["average-and-extra-team", 1, 2],
    ["two-rails-two-lengths", 1, 2],
    ["two-resource-limits", 1, 2],
  ],
];

export const g6Reinforce20261221Chapter21Targets: Readonly<
  Record<string, readonly string[]>
> = Object.fromEntries(
  lessonFamilies.flatMap((families, index) =>
    families.map(([key, ...concepts]) => [
      "reasoning-g6-r20261221-ch21-" + key,
      concepts.map((n) => "e6-2-1-" + (index + 1) + "-c" + n),
    ]),
  ),
);
