import { prefix } from "./shared";

const place = ["e3-2-1-1-c2"];
const regroup = ["e3-2-1-2-c1", "e3-2-1-2-c2"];
const correctedCarry = ["e3-2-1-2-c1", "e3-2-1-2-c3"];
const timesTen = ["e3-2-1-3-c1"];
const split = ["e3-2-1-4-c1", "e3-2-1-4-c3"];

export const g3Reinforce20261221Chapter21Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "mixed-width-replacement"]: place,
  [prefix + "exact-space-crate-label"]: place,
  [prefix + "two-lists-one-packing-day"]: place,
  [prefix + "closed-and-open-dispatch-window"]: place,
  [prefix + "largest-three-press-assignment"]: place,
  [prefix + "lead-desk-packet-distributions"]: place,
  [prefix + "carry-slip-fault-finder"]: correctedCarry,
  [prefix + "inspection-reserve-stock"]: regroup,
  [prefix + "usable-count-from-seal"]: regroup,
  [prefix + "delivery-with-night-reserve"]: regroup,
  [prefix + "balanced-two-reading-rooms"]: regroup,
  [prefix + "five-day-label-runs"]: regroup,
  [prefix + "pool-envelope-leftovers"]: timesTen,
  [prefix + "swapped-card-runs-one-reject"]: [...timesTen, "e3-2-1-3-c2"],
  [prefix + "one-kiosk-tenfold-hall"]: timesTen,
  [prefix + "ribbon-length-with-untouched-end"]: timesTen,
  [prefix + "two-print-jobs-under-credit"]: [...timesTen, "e3-2-1-3-c3"],
  [prefix + "two-shipping-lists-fixed-surplus"]: timesTen,
  [prefix + "new-rows-or-longer-rows"]: split,
  [prefix + "marked-trays-only"]: split,
  [prefix + "crossed-notebook-bundle-counts"]: split,
  [prefix + "matched-rows-plus-a-wing"]: split,
  [prefix + "even-rows-best-seat-count"]: split,
  [prefix + "sample-carton-orders"]: split,
};
