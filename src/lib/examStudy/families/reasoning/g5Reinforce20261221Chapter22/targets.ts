const repeatedProper = "e5-2-2-1-c1";
const repeatedMixed = "e5-2-2-1-c2";
const reduceBefore = "e5-2-2-1-c3";
const naturalPart = "e5-2-2-2-c1";
const naturalMixed = "e5-2-2-2-c2";
const unitProduct = "e5-2-2-3-c1";
const properProduct = "e5-2-2-3-c2";
const partOfPart = "e5-2-2-3-c3";
const mixedProduct = "e5-2-2-4-c1";
const chainProduct = "e5-2-2-4-c2";
const chainReduction = "e5-2-2-4-c3";

export const g5Reinforce20261221Chapter22Targets: Readonly<
  Record<string, readonly string[]>
> = {
  "reasoning-g5-r20261221-ch22-matched-packets": [
    repeatedMixed,
    repeatedProper,
  ],
  "reasoning-g5-r20261221-ch22-meter-after-flush": [repeatedProper],
  "reasoning-g5-r20261221-ch22-long-strip-upgrades": [repeatedProper],
  "reasoning-g5-r20261221-ch22-separate-or-pooled-tins": [repeatedProper],
  "reasoning-g5-r20261221-ch22-two-dispenser-windows": [repeatedProper],
  "reasoning-g5-r20261221-ch22-whole-liters-together": [
    repeatedProper,
    reduceBefore,
  ],
  "reasoning-g5-r20261221-ch22-larger-share-smaller-base": [
    naturalPart,
    naturalMixed,
  ],
  "reasoning-g5-r20261221-ch22-free-seats-after-two-reservations": [
    naturalPart,
  ],
  "reasoning-g5-r20261221-ch22-packing-from-a-printed-share": [naturalPart],
  "reasoning-g5-r20261221-ch22-same-display-after-moving-tickets": [
    naturalPart,
  ],
  "reasoning-g5-r20261221-ch22-two-sampling-days": [naturalPart],
  "reasoning-g5-r20261221-ch22-two-badges-after-swapping": [naturalPart],
  "reasoning-g5-r20261221-ch22-difference-within-common-sample": [
    properProduct,
    partOfPart,
  ],
  "reasoning-g5-r20261221-ch22-painted-area-against-promise": [properProduct],
  "reasoning-g5-r20261221-ch22-height-from-combined-paint-record": [
    properProduct,
  ],
  "reasoning-g5-r20261221-ch22-one-color-only": [properProduct],
  "reasoning-g5-r20261221-ch22-largest-window-with-two-edge-limits": [
    unitProduct,
    properProduct,
  ],
  "reasoning-g5-r20261221-ch22-height-and-width-from-two-area-records": [
    unitProduct,
    properProduct,
  ],
  "reasoning-g5-r20261221-ch22-stretch-then-fold": [mixedProduct, chainProduct],
  "reasoning-g5-r20261221-ch22-wider-but-shorter-covers": [mixedProduct],
  "reasoning-g5-r20261221-ch22-single-setting-replacement": [
    mixedProduct,
    chainProduct,
  ],
  "reasoning-g5-r20261221-ch22-two-streams-one-finish": [mixedProduct],
  "reasoning-g5-r20261221-ch22-best-order-for-fixed-loss": [
    mixedProduct,
    chainProduct,
  ],
  "reasoning-g5-r20261221-ch22-integer-output-card-pairs": [
    mixedProduct,
    chainProduct,
    chainReduction,
  ],
};
