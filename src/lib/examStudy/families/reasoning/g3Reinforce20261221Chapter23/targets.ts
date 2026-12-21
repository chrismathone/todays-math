import { prefix } from "./shared";

const radius = "e3-2-3-1-c2";
const diameter = "e3-2-3-1-c3";
const nonDiameter = "e3-2-3-1-c4";
const halves = "e3-2-3-1-c5";
const sameRadius = "e3-2-3-2-c1";
const double = "e3-2-3-2-c2";
const sameSize = "e3-2-3-2-c3";
const needle = "e3-2-3-3-c1";
const width = "e3-2-3-3-c2";
const opening = "e3-2-3-3-c3";

export const g3Reinforce20261221Chapter23Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "three-lengths-in-one-trace"]: [radius, diameter, halves],
  [prefix + "longer-line-past-the-rim"]: [diameter, nonDiameter],
  [prefix + "midpoint-on-shifted-ruler"]: [halves],
  [prefix + "cancel-the-common-ink"]: [radius, halves],
  [prefix + "two-diameters-share-an-end"]: [diameter, halves],
  [prefix + "cutting-roles-for-two-tapes"]: [radius, diameter, halves],
  [prefix + "equal-badges-with-tabs"]: [sameRadius, sameSize],
  [prefix + "different-growth-records"]: [double, sameSize],
  [prefix + "equal-radius-after-a-transfer"]: [double, sameSize],
  [prefix + "largest-possible-smallest-circle"]: [double, sameSize],
  [prefix + "pairwise-circle-measurements"]: [double, sameSize],
  [prefix + "fit-circle-across-a-strip"]: [needle, width, opening],
  [prefix + "compass-gauge-with-offsets"]: [width],
  [prefix + "one-opening-at-two-boards"]: [needle, width],
  [prefix + "rewind-the-compass-setting"]: [width, opening],
  [prefix + "opening-window-at-two-centers"]: [needle, width],
  [prefix + "two-centers-one-border-mark"]: [needle, width],
};
