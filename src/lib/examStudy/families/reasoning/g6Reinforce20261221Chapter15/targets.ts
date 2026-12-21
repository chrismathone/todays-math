const targets = {
  "inspection-window": ["e6-1-5-1-c2", "e6-1-5-1-c3"],
  "folded-halves": ["e6-1-5-1-c2", "e6-1-5-1-c3"],
  "equal-printed-span": ["e6-1-5-1-c1", "e6-1-5-1-c3"],
  "weighted-strips": ["e6-1-5-1-c1", "e6-1-5-1-c2"],
  "shared-students-bounds": ["e6-1-5-1-c1", "e6-1-5-1-c2"],
  "balanced-window": ["e6-1-5-1-c2", "e6-1-5-1-c3"],
  "votes-not-voters": ["e6-1-5-2-c1", "e6-1-5-2-c2", "e6-1-5-2-c3"],
  "centered-labels": ["e6-1-5-2-c1", "e6-1-5-2-c3"],
  "coarsest-strip-grid": ["e6-1-5-2-c1", "e6-1-5-2-c2"],
  "largest-residue-ticks": ["e6-1-5-2-c1", "e6-1-5-2-c2"],
  "smallest-extra-batch": ["e6-1-5-2-c1", "e6-1-5-2-c2"],
  "directed-grid-corrections": ["e6-1-5-2-c2", "e6-1-5-2-c3"],
  "rest-as-ratio-parts": ["e6-1-5-3-c1", "e6-1-5-3-c3"],
  "different-paper-areas": ["e6-1-5-3-c2", "e6-1-5-3-c3"],
  "rounded-sector-headcounts": ["e6-1-5-3-c2", "e6-1-5-3-c3"],
  "inside-two-sectors": ["e6-1-5-3-c1", "e6-1-5-3-c3"],
  "exact-sector-multiples": ["e6-1-5-3-c2", "e6-1-5-3-c3"],
  "two-conditional-circles": ["e6-1-5-3-c1", "e6-1-5-3-c2"],
  "duration-sector-angles": ["e6-1-5-4-c1", "e6-1-5-4-c3"],
  "reverse-clockwise-scale": ["e6-1-5-4-c2", "e6-1-5-4-c3"],
  "nested-ring-boundaries": ["e6-1-5-4-c2", "e6-1-5-4-c3"],
  "small-sectors-as-other": ["e6-1-5-4-c1", "e6-1-5-4-c3"],
  "sector-order-from-inside-marks": ["e6-1-5-4-c2", "e6-1-5-4-c3"],
  "least-worst-angle-error": ["e6-1-5-4-c1", "e6-1-5-4-c3"],
  "unlike-picture-keys": ["e6-1-5-5-c1"],
  "truncated-bar-multiples": ["e6-1-5-5-c1"],
  "cumulative-versus-daily": ["e6-1-5-5-c1", "e6-1-5-5-c2"],
  "unequal-time-spacing": ["e6-1-5-5-c2"],
  "recover-day-order": ["e6-1-5-5-c1", "e6-1-5-5-c2"],
  "composition-reversal": ["e6-1-5-5-c1", "e6-1-5-5-c3"],
};

export const g6Reinforce20261221Chapter15Targets: Readonly<
  Record<string, readonly string[]>
> = Object.fromEntries(
  Object.entries(targets).map(([key, ids]) => [
    `reasoning-g6-r20261221-ch15-${key}`,
    ids,
  ]),
);
