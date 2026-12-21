const prefix = "reasoning-g6-r20261221-ch16-";

export const g6Reinforce20261221Chapter16Targets = {
  [prefix + "unpainted-band"]: ["e6-1-6-1-c1", "e6-1-6-1-c2"],
  [prefix + "net-seam-allowance"]: ["e6-1-6-1-c1", "e6-1-6-1-c2"],
  [prefix + "paired-face-readings"]: ["e6-1-6-1-c2"],
  [prefix + "surface-height-change"]: ["e6-1-6-1-c1", "e6-1-6-1-c2"],
  [prefix + "carton-catalog"]: ["e6-1-6-1-c2"],
  [prefix + "surface-transfer-threshold"]: ["e6-1-6-1-c2"],
  [prefix + "two-width-layers"]: ["e6-1-6-2-c3", "e6-1-6-2-c6"],
  [prefix + "closed-shell-volume"]: ["e6-1-6-2-c4"],
  [prefix + "crossed-grooves"]: ["e6-1-6-2-c1", "e6-1-6-2-c4"],
  [prefix + "three-step-widths"]: ["e6-1-6-2-c4"],
  [prefix + "mixed-dimension-labels"]: ["e6-1-6-3-c2", "e6-1-6-3-c3"],
  [prefix + "fraction-of-cubic-stock"]: ["e6-1-6-3-c1", "e6-1-6-3-c2"],
  [prefix + "cumulative-counter-audit"]: ["e6-1-6-3-c2", "e6-1-6-3-c3"],
  [prefix + "equal-volume-different-depth"]: ["e6-1-6-3-c2", "e6-1-6-3-c3"],
  [prefix + "replacement-load-range"]: ["e6-1-6-3-c2", "e6-1-6-3-c3"],
  [prefix + "stepped-tank-fill"]: ["e6-1-6-3-c2", "e6-1-6-3-c3"],
} satisfies Readonly<Record<string, readonly string[]>>;
