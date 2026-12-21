type ConceptNumber = 1 | 2 | 3 | 4;

function targets(
  lesson: number,
  entries: Record<string, readonly ConceptNumber[]>,
) {
  return Object.fromEntries(
    Object.entries(entries).map(([key, concepts]) => [
      "reasoning-g4-r20261221-ch23-" + key,
      concepts.map((concept) => "e4-2-3-" + lesson + "-c" + concept),
    ]),
  );
}

export const g4Reinforce20261221Chapter23Targets: Readonly<
  Record<string, readonly string[]>
> = {
  ...targets(1, {
    "single-place-revision": [1, 2, 3, 4],
    "clipped-display": [2, 3],
    "digit-sum-lock": [1, 2, 3, 4],
    "two-erasures": [1, 2, 3, 4],
    "exactly-two-claims": [1, 3, 4],
    "paired-registers": [1, 2, 3, 4],
  }),
  ...targets(2, {
    "entry-window": [1, 2],
    "single-wheel": [1],
    "masked-opponent": [1],
    "quota-with-ties": [1, 2],
    "three-display-matching": [1, 2],
    "double-gate-count": [1, 2],
  }),
  ...targets(3, {
    "one-reading-three-windows": [3],
    "equivalent-density": [1, 2],
    "up-down-limiter": [3],
    "mixed-sample-archives": [3],
    "reserved-smallest-units": [1, 2],
    "opposite-calibrations": [3],
  }),
  ...targets(4, {
    "gift-changes-columns": [1, 2],
    "badge-at-the-line": [1, 2],
    "three-paired-ledgers": [1],
    "overlapping-gauge-blocks": [1],
    "maximin-gift-pairs": [1],
    "scheduled-fill": [1],
  }),
  ...targets(5, {
    "whole-stop-shortfall": [1, 2],
    "parallel-drains": [1, 2],
    "borrow-and-reserve": [1, 2],
    "unlabelled-two-bottles": [1],
    "sealed-pail-audit": [1],
    "two-checkpoint-cut-order": [1],
  }),
  ...targets(6, {
    "double-carry-choice": [1, 2],
    "ledger-unit-receipts": [1, 2],
    "four-box-weight-mix": [1],
    "mailroom-entry-restore": [1, 2],
    "small-order-surcharge": [1],
    "heaviest-equal-pair-orders": [1, 2],
  }),
  ...targets(7, {
    "shift-to-whole": [1],
    "gap-between-notches": [1, 2],
    "gauge-zero-error": [1],
    "closest-finished-rolls": [1],
    "two-inspection-windows": [1],
    "longest-common-tail": [1],
  }),
};
