export const idPrefix = "reasoning-g4-r20261221-ch26-";

const targets: Readonly<Record<string, readonly string[]>> = {
  "curve-replacement": [
    "e4-2-6-1-c1",
    "e4-2-6-1-c2",
    "e4-2-6-1-c3",
    "e4-2-6-1-c4",
    "e4-2-6-1-c5",
  ],
  "missing-survey-legs": ["e4-2-6-1-c1", "e4-2-6-1-c3"],
  "side-interior-cut": [
    "e4-2-6-1-c2",
    "e4-2-6-1-c3",
    "e4-2-6-1-c4",
    "e4-2-6-1-c5",
    "e4-2-6-1-c6",
  ],
  "wrapped-vertex-labels": [
    "e4-2-6-1-c2",
    "e4-2-6-1-c3",
    "e4-2-6-1-c4",
    "e4-2-6-1-c5",
    "e4-2-6-1-c6",
  ],
  "three-blue-boundary-runs": ["e4-2-6-1-c6"],
  "minimum-corners-after-trim": ["e4-2-6-1-c1", "e4-2-6-1-c6"],
  "one-stick-triangle-repair": ["e4-2-6-2-c1", "e4-2-6-2-c2"],
  "same-perimeter-different-frames": ["e4-2-6-2-c1", "e4-2-6-2-c2"],
  "swapped-rhombus-angle-labels": ["e4-2-6-2-c1", "e4-2-6-2-c2"],
  "linked-side-measurements": ["e4-2-6-2-c1", "e4-2-6-2-c2"],
  "two-frames-whole-stick-budget": ["e4-2-6-2-c1"],
  "smallest-square-patch": ["e4-2-6-2-c1", "e4-2-6-2-c2"],
  "one-diagonal-two-records": ["e4-2-6-3-c1", "e4-2-6-3-c3"],
  "cord-across-a-divider": ["e4-2-6-3-c1"],
  "new-diagonals-after-edge-split": ["e4-2-6-3-c1", "e4-2-6-3-c3"],
  "red-blue-diagonals": ["e4-2-6-3-c1"],
  "three-noncrossing-diagonal-pairs": ["e4-2-6-3-c1"],
  "hidden-diagonals-from-two-vertices": ["e4-2-6-3-c1"],
  "one-direction-strip-tiling": ["e4-2-6-4-c1"],
  "half-turn-board-coverage": ["e4-2-6-4-c1"],
  "checkerboard-missing-cell": ["e4-2-6-4-c1"],
  "flush-corner-tile-order": ["e4-2-6-4-c1", "e4-2-6-4-c2"],
  "staggered-seam-strip-tiling": ["e4-2-6-4-c1"],
  "least-horizontal-tiles-between-holes": ["e4-2-6-4-c1"],
};

export const g4Reinforce20261221Chapter26Targets = Object.fromEntries(
  Object.entries(targets).map(([key, concepts]) => [idPrefix + key, concepts]),
);
