const prefix = "reasoning-g4-r20261221-ch15-";
const readBars = ["e4-1-5-1-c2", "e4-1-5-1-c3"];
const sumBars = ["e4-1-5-1-c1", ...readBars];
const drawBars = ["e4-1-5-2-c1", "e4-1-5-2-c2"];
const useBars = ["e4-1-5-3-c1", "e4-1-5-3-c2"];

export const g4Reinforce20261221Chapter15Targets = Object.fromEntries(
  Object.entries({
    "shared-visitors": sumBars,
    "sparse-labels": readBars,
    "equal-pair-loads": sumBars,
    "threshold-bands": readBars,
    "agreeing-notes": sumBars,
    "one-grid-error": sumBars,
    "mixed-icons": drawBars,
    "crooked-axis": drawBars,
    "half-cell": drawBars,
    "label-stride": drawBars,
    "pair-totals": drawBars,
    "coarsened-grid": drawBars,
    "complete-kits": ["e4-1-5-3-c1"],
    "separate-shortfalls": useBars,
    "least-surplus": ["e4-1-5-3-c1"],
    "loading-rounds": ["e4-1-5-3-c1"],
    "matching-packs": ["e4-1-5-3-c1"],
    "guaranteed-lead": useBars,
  }).map(([key, ids]) => [prefix + key, ids]),
);
