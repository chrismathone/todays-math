export const prefix = "reasoning-g6-r20261221-ch22-";

const targets = {
  "fraction-of-turn": ["e6-2-2-1-c1", "e6-2-2-1-c2"],
  "offset-index": ["e6-2-2-1-c1", "e6-2-2-1-c2"],
  "joined-water-jets": ["e6-2-2-1-c1", "e6-2-2-1-c2"],
  "all-small-ledger": ["e6-2-2-1-c1", "e6-2-2-1-c2"],
  "frame-factor-pair": ["e6-2-2-1-c1", "e6-2-2-1-c3"],
  "minimum-boost-time": ["e6-2-2-1-c1", "e6-2-2-1-c2"],
  "two-segment-repeat": ["e6-2-2-2-c1", "e6-2-2-2-c2"],
  "rounded-input-label": ["e6-2-2-2-c1", "e6-2-2-2-c2"],
  "weigh-to-count": ["e6-2-2-2-c1", "e6-2-2-2-c2"],
  "fraction-stage-moves": ["e6-2-2-2-c1", "e6-2-2-2-c2"],
  "equal-distance-count-gap": ["e6-2-2-2-c1", "e6-2-2-2-c2"],
  "alternating-log-phase": ["e6-2-2-2-c1", "e6-2-2-2-c2"],
  "measuring-strip-area": ["e6-2-2-3-c1", "e6-2-2-3-c2"],
  "double-period-sensor": ["e6-2-2-3-c2", "e6-2-2-3-c3"],
  "breaks-before-finish": ["e6-2-2-3-c1", "e6-2-2-3-c2"],
  "nested-inspections": ["e6-2-2-3-c1", "e6-2-2-3-c2"],
  "limited-long-bands": ["e6-2-2-3-c1", "e6-2-2-3-c2"],
  "carton-divisor-filter": ["e6-2-2-3-c1", "e6-2-2-3-c2"],
  "display-pass-boundary": ["e6-2-2-4-c2", "e6-2-2-4-c3"],
  "least-precision-tolerance": ["e6-2-2-4-c1", "e6-2-2-4-c2"],
  "rounded-difference-audit": ["e6-2-2-4-c2", "e6-2-2-4-c3"],
  "omitted-reading-report": ["e6-2-2-4-c2", "e6-2-2-4-c3"],
  "two-rounded-records": ["e6-2-2-4-c1", "e6-2-2-4-c3"],
  "precision-for-strict-order": ["e6-2-2-4-c1", "e6-2-2-4-c2"],
  "quotient-fraction-to-weight": ["e6-2-2-5-c1", "e6-2-2-5-c2", "e6-2-2-5-c3"],
  "transfer-to-smaller": ["e6-2-2-5-c1", "e6-2-2-5-c2", "e6-2-2-5-c3"],
  "carry-or-empty": ["e6-2-2-5-c1", "e6-2-2-5-c2"],
  "repeating-night-residue": ["e6-2-2-5-c1", "e6-2-2-5-c3"],
  "choose-paired-remainders": ["e6-2-2-5-c1", "e6-2-2-5-c2"],
};

export type Chapter22TaskKey = keyof typeof targets;

export const g6Reinforce20261221Chapter22Targets: Readonly<
  Record<string, readonly string[]>
> = Object.fromEntries(
  Object.entries(targets).map(([key, ids]) => [prefix + key, ids]),
);
