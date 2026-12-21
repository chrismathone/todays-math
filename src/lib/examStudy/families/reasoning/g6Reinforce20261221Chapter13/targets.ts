export const chapter13FamilyPrefix = "reasoning-g6-reinforce-20261221-ch13-";

const targets = {
  "tray-tare": ["e6-1-3-1-c1", "e6-1-3-1-c3"],
  "pair-trays": ["e6-1-3-1-c1", "e6-1-3-1-c3"],
  "bundle-subtraction": ["e6-1-3-1-c3"],
  "overlap-seam": ["e6-1-3-1-c3"],
  "consecutive-crates": ["e6-1-3-1-c3"],
  "paired-weights": ["e6-1-3-1-c3"],
  "sealed-samples": ["e6-1-3-2-c1", "e6-1-3-2-c2", "e6-1-3-2-c3"],
  "lunch-servings": ["e6-1-3-2-c2", "e6-1-3-2-c3"],
  "one-seat-switch": ["e6-1-3-2-c1", "e6-1-3-2-c2", "e6-1-3-2-c3"],
  "shared-attendance": ["e6-1-3-2-c2", "e6-1-3-2-c3"],
  "two-room-splits": ["e6-1-3-2-c1", "e6-1-3-2-c3"],
  "best-small-share": ["e6-1-3-2-c1", "e6-1-3-2-c3"],
  "two-dial-settings": ["e6-1-3-3-c2", "e6-1-3-3-c3"],
  "remaining-instruments": ["e6-1-3-3-c2", "e6-1-3-3-c3"],
  "two-stage-casting": ["e6-1-3-3-c2"],
  "pool-leftover": ["e6-1-3-3-c2"],
  "paired-precision": ["e6-1-3-3-c2"],
  "opposite-dose-change": ["e6-1-3-3-c1", "e6-1-3-3-c2"],
  "prefilled-liter": ["e6-1-3-4-c1", "e6-1-3-4-c2"],
  "hundredths-carry": ["e6-1-3-4-c1"],
  "printed-batch-total": ["e6-1-3-4-c1"],
  "double-order": ["e6-1-3-4-c1", "e6-1-3-4-c3"],
  "tenths-crossings": ["e6-1-3-4-c1"],
  "complement-bags": ["e6-1-3-4-c1"],
  "closest-two-lanes": ["e6-1-3-5-c1", "e6-1-3-5-c2"],
  "unequal-days": ["e6-1-3-5-c1", "e6-1-3-5-c2", "e6-1-3-5-c3"],
  "whole-meter-transfer": ["e6-1-3-5-c2"],
  "absent-share": ["e6-1-3-5-c1", "e6-1-3-5-c2", "e6-1-3-5-c3"],
  "unequal-division-sum": ["e6-1-3-5-c1", "e6-1-3-5-c2", "e6-1-3-5-c3"],
  "constant-share-pairs": ["e6-1-3-5-c1", "e6-1-3-5-c2", "e6-1-3-5-c3"],
};

export type Chapter13TaskKey = keyof typeof targets;

export const g6Reinforce20261221Chapter13Targets: Readonly<
  Record<string, readonly string[]>
> = Object.fromEntries(
  Object.entries(targets).map(([key, concepts]) => [
    chapter13FamilyPrefix + key,
    concepts,
  ]),
);
