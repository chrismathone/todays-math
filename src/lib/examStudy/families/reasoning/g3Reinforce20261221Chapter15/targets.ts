import { prefix } from "./shared";

const millimeters = ["e3-1-5-1-c1", "e3-1-5-1-c2"];
const ruler = ["e3-1-5-1-c2", "e3-1-5-1-c3"];
const distance = ["e3-1-5-2-c1", "e3-1-5-2-c2"];
const referenceEstimate = ["e3-1-5-3-c2", "e3-1-5-3-c3"];
const compareEstimate = ["e3-1-5-3-c1", "e3-1-5-3-c3"];
const timeUnits = ["e3-1-5-4-c1", "e3-1-5-4-c3"];
const secondHand = ["e3-1-5-4-c1", "e3-1-5-4-c2", "e3-1-5-4-c3"];
const sum = ["e3-1-5-5-c1", "e3-1-5-5-c2"];
const durationDifference = ["e3-1-5-6-c1", "e3-1-5-6-c2"];
const elapsedTime = ["e3-1-5-6-c2", "e3-1-5-6-c3"];

export const g3Reinforce20261221Chapter15Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "covered-length-at-joint"]: millimeters,
  [prefix + "kerf-between-equal-pieces"]: millimeters,
  [prefix + "transfer-to-even-strips"]: millimeters,
  [prefix + "wrong-unit-on-one-label"]: millimeters,
  [prefix + "three-unlabelled-pair-lengths"]: millimeters,
  [prefix + "two-cuts-protect-shortest"]: ruler,
  [prefix + "outbound-versus-walking-log"]: distance,
  [prefix + "different-distance-origins"]: distance,
  [prefix + "midpoint-from-opposite-gates"]: distance,
  [prefix + "duplicated-spur-in-distance-book"]: distance,
  [prefix + "distance-budget-for-two-detours"]: distance,
  [prefix + "fewer-stops-with-maximum-leg"]: distance,
  [prefix + "reference-block-and-tail"]: referenceEstimate,
  [prefix + "calibrate-hand-made-reference"]: referenceEstimate,
  [prefix + "opposite-errors-on-two-surfaces"]: compareEstimate,
  [prefix + "two-full-unit-estimation-ranges"]: referenceEstimate,
  [prefix + "safe-estimate-at-range-ends"]: compareEstimate,
  [prefix + "two-estimates-one-shared-correction"]: compareEstimate,
  [prefix + "working-time-and-paused-time"]: timeUnits,
  [prefix + "one-minute-clips-from-tails"]: timeUnits,
  [prefix + "two-delayed-minute-labels"]: timeUnits,
  [prefix + "hidden-seconds-between-photos"]: timeUnits,
  [prefix + "whole-minute-meets-offset-click"]: timeUnits,
  [prefix + "extra-laps-across-two-legs"]: secondHand,
  [prefix + "start-lag-versus-shorter-route"]: sum,
  [prefix + "one-paused-transition-for-two-steps"]: sum,
  [prefix + "same-finish-from-two-programs"]: sum,
  [prefix + "equal-checks-under-two-time-limits"]: sum,
  [prefix + "order-with-conditional-cleaning-and-deadlines"]: sum,
  [prefix + "paired-time-savings-after-setup"]: ["e3-1-5-5-c1", "e3-1-5-5-c3"],
  [prefix + "earliest-required-warmup"]: elapsedTime,
  [prefix + "remaining-time-after-altered-countdown"]: durationDifference,
  [prefix + "subtract-shared-light-outage"]: elapsedTime,
  [prefix + "total-lap-and-time-gap"]: durationDifference,
  [prefix + "largest-legal-two-edits"]: elapsedTime,
  [prefix + "one-clock-entry-has-offset"]: elapsedTime,
};
