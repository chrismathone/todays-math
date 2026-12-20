const readsRule = "e5-1-3-1-c1";
const readsTable = "e5-1-3-1-c2";
const checksPairs = "e5-1-3-1-c3";
const writesExpression = "e5-1-3-2-c1";
const usesExpression = "e5-1-3-2-c2";
const reversesExpression = "e5-1-3-2-c3";
const tracksChange = "e5-1-3-3-c1";
const modelsGroups = "e5-1-3-3-c2";

export const g5Reinforce20261221Chapter13Targets: Readonly<
  Record<string, readonly string[]>
> = {
  "reasoning-g5-r20261221-ch13-paired-reserve": [readsRule, readsTable],
  "reasoning-g5-r20261221-ch13-same-full-bundles": [readsRule],
  "reasoning-g5-r20261221-ch13-two-tally-intervals": [readsRule, readsTable],
  "reasoning-g5-r20261221-ch13-overlapping-register": [readsRule],
  "reasoning-g5-r20261221-ch13-two-reading-windows": [readsRule, checksPairs],
  "reasoning-g5-r20261221-ch13-neighboring-box-totals": [
    readsRule,
    checksPairs,
  ],
  "reasoning-g5-r20261221-ch13-two-kinds-of-labels": [
    writesExpression,
    usesExpression,
  ],
  "reasoning-g5-r20261221-ch13-decreasing-stock-rows": [
    writesExpression,
    reversesExpression,
  ],
  "reasoning-g5-r20261221-ch13-production-then-packing": [
    writesExpression,
    reversesExpression,
  ],
  "reasoning-g5-r20261221-ch13-shared-input-score-gap": [
    writesExpression,
    usesExpression,
    reversesExpression,
  ],
  "reasoning-g5-r20261221-ch13-there-and-back-readings": [
    writesExpression,
    usesExpression,
    reversesExpression,
  ],
  "reasoning-g5-r20261221-ch13-common-display-with-limits": [
    writesExpression,
    reversesExpression,
  ],
  "reasoning-g5-r20261221-ch13-unreturned-visitor-badges": [
    tracksChange,
    modelsGroups,
  ],
  "reasoning-g5-r20261221-ch13-alternating-bus-pairs": [
    tracksChange,
    modelsGroups,
  ],
  "reasoning-g5-r20261221-ch13-paired-days-stamp-count": [
    tracksChange,
    modelsGroups,
  ],
  "reasoning-g5-r20261221-ch13-two-recycling-orders": [
    tracksChange,
    modelsGroups,
  ],
  "reasoning-g5-r20261221-ch13-least-storage-rental-cost": [
    tracksChange,
    modelsGroups,
  ],
  "reasoning-g5-r20261221-ch13-garden-replanting-factor-pairs": [
    tracksChange,
    modelsGroups,
  ],
};
