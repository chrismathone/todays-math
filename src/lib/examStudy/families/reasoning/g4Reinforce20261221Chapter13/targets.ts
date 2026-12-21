export const prefix = "reasoning-g4-r20261221-ch13-";

const strategies: readonly (readonly [number, string, readonly number[]])[] = [
  [1, "paired-crates", [1, 2]],
  [1, "sealed-permit", [1, 2]],
  [1, "reused-tens", [1, 2]],
  [1, "packed-used", [1, 2]],
  [1, "minimum-mixed-pallets", [1, 2]],
  [1, "tail-and-range", [1, 2]],
  [2, "withheld-units", [1, 2]],
  [2, "paired-labels", [1, 2]],
  [3, "estimate-label", [1]],
  [3, "tied-shelf", [1]],
  [3, "opposite-error-parts", [1, 2]],
  [3, "mixed-line-rounding", [1]],
  [3, "double-round-catalog", [1]],
  [3, "estimate-budget-max", [1, 2]],
  [4, "loose-and-tens", [1, 2]],
  [4, "same-quotient-loss", [1, 2]],
  [4, "joined-parcels", [1, 2]],
  [4, "rescued-label", [1, 2]],
  [4, "tens-remainder-codes", [1, 2]],
  [4, "maximum-balanced-load", [1, 2]],
  [5, "missing-row-piece", [1, 2]],
  [5, "spare-seat-row", [1, 2]],
  [5, "relay-lines", [1, 2]],
  [5, "interval-catalog", [1, 2]],
  [5, "digit-total-pairs", [1, 2]],
  [5, "minimum-two-halls", [1, 2]],
  [6, "spill-from-full", [1, 2]],
  [6, "partial-cart", [1, 2]],
  [6, "minimum-move", [1, 2]],
  [6, "printed-slip", [1, 2]],
  [6, "remainder-exchange", [1, 2]],
  [6, "minimum-pack-waste", [1, 2]],
  [7, "biased-quotient", [1, 2]],
  [7, "closer-stock-benchmark", [1]],
  [7, "minimum-reserve", [1, 2]],
  [7, "estimate-splits", [1, 2]],
  [7, "estimate-audit-grid", [1, 2]],
  [7, "forecast-on-two-logs", [1]],
];

export const g4Reinforce20261221Chapter13Targets: Readonly<
  Record<string, readonly string[]>
> = Object.fromEntries(
  strategies.map(([lesson, key, concepts]) => [
    prefix + key,
    concepts.map((concept) => `e4-1-3-${lesson}-c${concept}`),
  ]),
);
