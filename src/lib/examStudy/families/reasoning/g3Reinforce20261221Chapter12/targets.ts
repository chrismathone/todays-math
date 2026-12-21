import { prefix } from "./shared";

export const g3Reinforce20261221Chapter12Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "one-end-moved"]: ["e3-1-2-1-c1"],
  [prefix + "same-ray-records"]: ["e3-1-2-1-c4"],
  [prefix + "two-measurements-one-overlap"]: ["e3-1-2-1-c1"],
  [prefix + "connected-track-through-gates"]: ["e3-1-2-1-c4", "e3-1-2-1-c6"],
  [prefix + "restore-order-from-distances"]: ["e3-1-2-1-c1", "e3-1-2-1-c5"],
  [prefix + "shortest-stock-with-overlap"]: ["e3-1-2-1-c1"],
  [prefix + "corner-two-cords"]: ["e3-1-2-2-c4", "e3-1-2-2-c6"],
  [prefix + "finish-corner-with-wedges"]: ["e3-1-2-2-c1", "e3-1-2-2-c4"],
  [prefix + "corner-card-pairs"]: ["e3-1-2-2-c2", "e3-1-2-2-c4"],
  [prefix + "slide-corner-check"]: ["e3-1-2-2-c1", "e3-1-2-2-c4"],
  [prefix + "right-corner-wedge-matching"]: ["e3-1-2-2-c1", "e3-1-2-2-c4"],
  [prefix + "recover-pair-of-turn-notes"]: ["e3-1-2-2-c4"],
  [prefix + "extend-arm-close-triangle"]: ["e3-1-2-3-c1", "e3-1-2-3-c2"],
  [prefix + "corner-kept-by-paper-cut"]: ["e3-1-2-3-c1", "e3-1-2-3-c2"],
  [prefix + "corner-fan-excluding-marked-pair"]: ["e3-1-2-3-c1"],
  [prefix + "match-leg-and-corner"]: ["e3-1-2-3-c1", "e3-1-2-3-c2"],
  [prefix + "diagonal-triangle-strip"]: ["e3-1-2-3-c1", "e3-1-2-3-c2"],
  [prefix + "triangle-legs-with-limits"]: ["e3-1-2-3-c1"],
  [prefix + "hidden-width-between-bands"]: ["e3-1-2-4-c2"],
  [prefix + "rotate-rectangle-for-sleeve"]: ["e3-1-2-4-c1", "e3-1-2-4-c2"],
  [prefix + "rim-two-directions-changed"]: ["e3-1-2-4-c2"],
  [prefix + "recover-rim-from-paired-lengths"]: ["e3-1-2-4-c2"],
  [prefix + "frames-with-shared-center-strip"]: ["e3-1-2-4-c1", "e3-1-2-4-c2"],
  [prefix + "nested-rim-largest-inner-height"]: ["e3-1-2-4-c2"],
  [prefix + "square-seam-and-exposed-edge"]: ["e3-1-2-5-c1"],
  [prefix + "square-border-bell"]: ["e3-1-2-5-c1"],
  [prefix + "move-units-between-sides"]: ["e3-1-2-5-c1", "e3-1-2-5-c2"],
  [prefix + "two-square-frames-with-trims"]: ["e3-1-2-5-c1"],
};
