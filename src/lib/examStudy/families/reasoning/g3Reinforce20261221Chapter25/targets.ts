const prefix = "reasoning-g3-r20261221-ch25-";

const capacity = "e3-2-5-1-c1";
const sameCup = "e3-2-5-1-c3";
const litre = "e3-2-5-2-c3";
const capacityUnitCompare = "e3-2-5-2-c4";
const volumeArithmetic = "e3-2-5-3-c1";
const scale = "e3-2-5-4-c2";
const sameWeight = "e3-2-5-4-c3";
const tonne = "e3-2-5-5-c3";
const kilogram = "e3-2-5-5-c4";
const massArithmetic = "e3-2-5-6-c1";

export const g3Reinforce20261221Chapter25Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "two-full-jars"]: [capacity, sameCup],
  [prefix + "unfinished-test-proves-smaller"]: [capacity, sameCup],
  [prefix + "shared-jar-in-two-records"]: [capacity, sameCup],
  [prefix + "spill-and-shortfall"]: [capacity, sameCup],
  [prefix + "three-growing-capacities"]: [capacity, sameCup],
  [prefix + "four-tags-two-tests"]: [capacity, sameCup],
  [prefix + "smallest-bottle-with-room"]: [litre, capacityUnitCompare],
  [prefix + "nearer-to-recipe-mark"]: [litre, capacityUnitCompare],
  [prefix + "count-the-markings"]: [litre],
  [prefix + "one-misprinted-graduation"]: [litre],
  [prefix + "two-exact-refilling-lines"]: [litre, capacityUnitCompare],
  [prefix + "three-scoop-recipe"]: [litre, capacityUnitCompare],
  [prefix + "refill-ticket"]: [volumeArithmetic],
  [prefix + "equal-after-pouring"]: [volumeArithmetic],
  [prefix + "swapped-slip-and-spill"]: [volumeArithmetic],
  [prefix + "two-taps-protect-both-reserves"]: [volumeArithmetic],
  [prefix + "matched-scale-baskets"]: [scale, sameWeight],
  [prefix + "swap-in-the-matching-blocks"]: [scale, sameWeight],
  [prefix + "between-two-tilts"]: [scale, sameWeight],
  [prefix + "two-balanced-receipts"]: [scale, sameWeight],
  [prefix + "balance-with-unused-tag"]: [scale, sameWeight],
  [prefix + "only-one-test-weight"]: [scale, sameWeight],
  [prefix + "scale-hides-the-grams"]: [kilogram],
  [prefix + "complete-the-tonne"]: [tonne],
  [prefix + "unit-card-for-two-powders"]: [kilogram],
  [prefix + "shared-tray-two-loads"]: [kilogram],
  [prefix + "two-freight-cars"]: [tonne],
  [prefix + "kilogram-change-on-two-shelves"]: [kilogram],
  [prefix + "spare-space-for-a-third-parcel"]: [massArithmetic],
  [prefix + "wrap-on-and-tag-off"]: [massArithmetic],
  [prefix + "sets-with-one-shared-box"]: [massArithmetic],
  [prefix + "heavier-must-stay-heavier"]: [massArithmetic],
  [prefix + "one-parcel-on-each-crew"]: [massArithmetic],
};
