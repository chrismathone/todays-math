import { prefix } from "./shared";

const wholeTens = ["e3-1-4-1-c1", "e3-1-4-1-c2"];
const separatePlaces = ["e3-1-4-2-c2", "e3-1-4-2-c3"];
const tensToHundreds = ["e3-1-4-3-c1", "e3-1-4-3-c2"];
const onesToTens = ["e3-1-4-4-c1", "e3-1-4-4-c2"];
const bothPlaces = ["e3-1-4-5-c1", "e3-1-4-5-c2"];

export const g3Reinforce20261221Chapter14Targets: Readonly<
  Record<string, readonly string[]>
> = {
  [prefix + "transfer-changes-both-sides"]: wholeTens,
  [prefix + "recovered-short-crate"]: wholeTens,
  [prefix + "shared-pair-per-class"]: wholeTens,
  [prefix + "shared-audit-marks"]: wholeTens,
  [prefix + "equal-load-under-shared-limit"]: wholeTens,
  [prefix + "three-crate-receipt"]: wholeTens,
  [prefix + "gift-in-every-packet"]: separatePlaces,
  [prefix + "misfiled-packet-slip"]: separatePlaces,
  [prefix + "pair-from-joint-total"]: separatePlaces,
  [prefix + "separate-stocks-with-reserve"]: separatePlaces,
  [prefix + "two-print-runs-one-size"]: separatePlaces,
  [prefix + "limited-sleeve-production"]: separatePlaces,
  [prefix + "reserve-breaks-a-hundred"]: tensToHundreds,
  [prefix + "choose-missing-hundred-tag"]: tensToHundreds,
  [prefix + "join-two-hundred-surpluses"]: tensToHundreds,
  [prefix + "second-run-from-net-stock"]: tensToHundreds,
  [prefix + "paired-production-with-time-limit"]: tensToHundreds,
  [prefix + "extra-runs-reveal-order-size"]: tensToHundreds,
  [prefix + "remove-test-pieces-from-each"]: onesToTens,
  [prefix + "only-new-bundles-for-exchange"]: onesToTens,
  [prefix + "split-destination-carry-log"]: onesToTens,
  [prefix + "best-spare-in-visible-tens"]: onesToTens,
  [prefix + "order-under-capacity-with-carry"]: onesToTens,
  [prefix + "equal-leftover-two-workshops"]: onesToTens,
  [prefix + "carry-credit-deducted-twice"]: bothPlaces,
  [prefix + "mixed-upgrade-order-check"]: bothPlaces,
  [prefix + "reverse-wrong-dispatch-sign"]: bothPlaces,
  [prefix + "hundreds-ticket-and-remaining-window"]: bothPlaces,
  [prefix + "maximize-smaller-library-delivery"]: bothPlaces,
  [prefix + "fewest-runs-from-carry-slip"]: bothPlaces,
};
