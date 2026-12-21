import { prefix } from "./shared";

const separatePlaces = ["e3-2-2-1-c2", "e3-2-2-1-c3"];
const regroup = ["e3-2-2-2-c1", "e3-2-2-2-c2", "e3-2-2-2-c3"];
const remainders = ["e3-2-2-3-c1", "e3-2-2-3-c3"];
const threeDigits = ["e3-2-2-4-c1", "e3-2-2-4-c3"];

export const g3Reinforce20261221Chapter22Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "trade-off-between-tens-and-singles"]: separatePlaces,
  [prefix + "new-tables-keep-the-same-order"]: separatePlaces,
  [prefix + "equal-stacks-by-transferring-produced-shares"]: separatePlaces,
  [prefix + "overlapping-receipts-keep-one-copy"]: separatePlaces,
  [prefix + "both-packing-rules-with-quotient-bounds"]: separatePlaces,
  [prefix + "balance-two-rooms-with-sealed-tens"]: separatePlaces,
  [prefix + "reserve-before-opening-tens"]: regroup,
  [prefix + "top-up-from-a-separate-drawer"]: regroup,
  [prefix + "return-bin-and-unequal-usage-records"]: regroup,
  [prefix + "the-first-day-uses-the-reserve-first"]: regroup,
  [prefix + "two-workshops-with-a-fixed-share-gap"]: regroup,
  [prefix + "smallest-reserve-for-two-attendance-plans"]: regroup,
  [prefix + "collect-a-display-sample-after-bundling"]: remainders,
  [prefix + "the-most-bags-versus-the-most-cards"]: remainders,
  [prefix + "cross-one-hundred-finished-packets"]: [
    ...threeDigits,
    "e3-2-2-4-c2",
  ],
  [prefix + "limit-each-rack-and-collect-the-surplus"]: threeDigits,
  [prefix + "mixed-bag-sizes-from-one-total-count"]: threeDigits,
  [prefix + "limiting-material-in-a-two-part-kit"]: threeDigits,
  [prefix + "two-quotient-logs-and-a-remainder-sum"]: threeDigits,
  [prefix + "maximize-common-crates-while-keeping-reserve"]: threeDigits,
};
