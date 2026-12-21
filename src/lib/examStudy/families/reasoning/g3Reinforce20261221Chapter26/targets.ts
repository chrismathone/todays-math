import { prefix } from "./shared";

const legend = "e3-2-6-1-c3";
const reading = "e3-2-6-1-c4";
const table = "e3-2-6-2-c1";
const count = "e3-2-6-2-c2";
const common = "e3-2-6-2-c3";

export const g3Reinforce20261221Chapter26Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "compare-loose-cans-after-packing"]: [legend, reading],
  [prefix + "repeat-one-row-compare-combined-rows"]: [reading, "e3-2-6-1-c2"],
  [prefix + "compare-final-stock-from-in-and-out-rows"]: [legend, reading],
  [prefix + "identify-two-full-pickups-from-total-and-floor"]: [
    reading,
    "e3-2-6-1-c2",
  ],
  [prefix + "regroup-small-icons-in-a-new-total-row"]: [common],
  [prefix + "sort-box-contents-and-loose-parts"]: [table, common],
  [prefix + "recover-two-row-counts-from-shared-total"]: [common],
  [prefix + "fit-a-known-number-of-pictures-by-exchange"]: [common],
  [prefix + "count-layouts-with-limited-large-stickers"]: [common],
  [prefix + "pick-a-shared-legend-between-two-layout-limits"]: [count, common],
};
