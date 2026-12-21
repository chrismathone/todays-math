import { prefix } from "./shared";

export const g3Reinforce20261221Chapter11Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "shared-name-lists"]: ["e3-1-1-1-c1", "e3-1-1-1-c2"],
  [prefix + "opposite-order-changes"]: ["e3-1-1-1-c2"],
  [prefix + "two-overlapping-receipts"]: ["e3-1-1-1-c1", "e3-1-1-1-c2"],
  [prefix + "misread-bundle-receipt"]: ["e3-1-1-1-c2", "e3-1-1-1-c3"],
  [prefix + "nearest-crate-load"]: ["e3-1-1-1-c1", "e3-1-1-1-c3"],
  [prefix + "different-carry-columns"]: ["e3-1-1-1-c1", "e3-1-1-1-c3"],
  [prefix + "common-supply-choices"]: ["e3-1-1-2-c1", "e3-1-1-2-c3"],
  [prefix + "loose-stock-repacked"]: ["e3-1-1-2-c1", "e3-1-1-2-c3"],
  [prefix + "forgotten-handoff"]: ["e3-1-1-2-c1", "e3-1-1-2-c2"],
  [prefix + "switched-delivery-notes"]: ["e3-1-1-2-c1", "e3-1-1-2-c3"],
  [prefix + "balanced-double-loads"]: ["e3-1-1-2-c1", "e3-1-1-2-c3"],
  [prefix + "transfer-with-three-carries"]: ["e3-1-1-2-c1", "e3-1-1-2-c2"],
  [prefix + "reserve-before-unpacking"]: ["e3-1-1-3-c1", "e3-1-1-3-c3"],
  [prefix + "return-check-by-inverse"]: ["e3-1-1-3-c1", "e3-1-1-3-c2"],
  [prefix + "opposing-stock-gaps"]: ["e3-1-1-3-c1", "e3-1-1-3-c3"],
  [prefix + "separated-reading-counter"]: ["e3-1-1-3-c1", "e3-1-1-3-c2"],
  [prefix + "ordered-inventory-pickups"]: ["e3-1-1-3-c1", "e3-1-1-3-c3"],
  [prefix + "compatible-discount-pairs"]: ["e3-1-1-3-c1", "e3-1-1-3-c3"],
  [prefix + "round-removal-and-return"]: ["e3-1-1-4-c1", "e3-1-1-4-c2"],
  [prefix + "double-posted-dispatch"]: ["e3-1-1-4-c1", "e3-1-1-4-c3"],
  [prefix + "two-shelves-reserve"]: ["e3-1-1-4-c1", "e3-1-1-4-c2"],
  [prefix + "equal-shelf-after-dispatch"]: ["e3-1-1-4-c1", "e3-1-1-4-c3"],
  [prefix + "shared-debit-with-two-limits"]: ["e3-1-1-4-c1", "e3-1-1-4-c3"],
  [prefix + "best-lower-remaining-stock"]: ["e3-1-1-4-c1", "e3-1-1-4-c3"],
};
