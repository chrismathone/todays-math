import { prefix } from "./shared";

const equalParts = ["e3-1-6-1-c1", "e3-1-6-1-c3"];
const counts = ["e3-1-6-2-c2", "e3-1-6-2-c3"];
const changingWhole = [...counts, "e3-1-6-2-c5"];
const copies = ["e3-1-6-3-c1", "e3-1-6-3-c2"];
const whole = [...copies, "e3-1-6-3-c3"];
const sameDenominator = ["e3-1-6-4-c1", "e3-1-6-4-c2"];
const unitOrder = ["e3-1-6-5-c1", "e3-1-6-5-c2", "e3-1-6-5-c3"];
const tenths = ["e3-1-6-6-c3", "e3-1-6-6-c4"];
const decimalPlaces = ["e3-1-6-6-c2", ...tenths];
const decimalOrder = ["e3-1-6-7-c1", "e3-1-6-7-c2"];
const decimalTicks = [...decimalOrder, "e3-1-6-7-c3"];

export const g3Reinforce20261221Chapter16Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "join-matching-parts"]: equalParts,
  [prefix + "minimum-extension-cells"]: equalParts,
  [prefix + "most-matching-display-mats"]: equalParts,
  [prefix + "one-stock-strip-set-aside"]: equalParts,
  [prefix + "whole-pieces-in-two-banners"]: equalParts,
  [prefix + "two-cut-plans-for-lost-length"]: equalParts,
  [prefix + "reversed-fraction-tag"]: counts,
  [prefix + "same-pattern-across-pocket-rows"]: counts,
  [prefix + "separate-box-receipts-and-loose-slips"]: changingWhole,
  [prefix + "labels-after-two-color-changes"]: changingWhole,
  [prefix + "reference-counts-from-sealed-tins"]: counts,
  [prefix + "one-surviving-display-with-two-log-entries"]: counts,
  [prefix + "remove-gaps-from-painted-band"]: copies,
  [prefix + "split-the-colored-remainder"]: copies,
  [prefix + "qualify-complete-pattern-bundles"]: whole,
  [prefix + "whole-scenes-from-packet-counts"]: whole,
  [prefix + "reuse-unit-pieces-across-two-rehearsals"]: copies,
  [prefix + "which-template-uses-the-reclaimed-units"]: whole,
  [prefix + "nearest-ticket-above-the-line"]: sameDenominator,
  [prefix + "rank-after-one-blurred-mark"]: sameDenominator,
  [prefix + "pass-both-days-with-one-badge"]: sameDenominator,
  [prefix + "least-stamps-with-run-rule"]: sameDenominator,
  [prefix + "attendance-changes-before-the-cut"]: unitOrder,
  [prefix + "unit-label-and-actual-strip-length"]: unitOrder,
  [prefix + "largest-legal-sample-under-a-unit-limit"]: unitOrder,
  [prefix + "guest-transfer-with-two-receipt-tests"]: unitOrder,
  [prefix + "protect-the-smallest-of-three-servings"]: unitOrder,
  [prefix + "both-unit-comparisons-among-divisible-cuts"]: unitOrder,
  [prefix + "decimal-length-from-shifted-ruler"]: decimalPlaces,
  [prefix + "read-after-returning-whole-bundles"]: decimalPlaces,
  [prefix + "leftover-chips-from-two-runs"]: tenths,
  [prefix + "match-length-label-to-displaced-tenths"]: decimalPlaces,
  [prefix + "select-one-pack-rule-from-two-decimal-logs"]: tenths,
  [prefix + "smallest-incomplete-packing-remainder"]: tenths,
  [prefix + "nearer-target-on-opposite-sides"]: decimalTicks,
  [prefix + "middle-ticket-after-transposed-reading"]: decimalOrder,
  [prefix + "which-reading-must-be-largest"]: decimalOrder,
  [prefix + "count-two-shelf-length-pairs"]: decimalTicks,
  [prefix + "minimum-extra-pieces-for-two-fit-orders"]: decimalTicks,
  [prefix + "one-lens-change-among-reading-logs"]: decimalTicks,
};
