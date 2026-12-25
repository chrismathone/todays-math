const m1 = "reasoning-m1-gap4-";
const m2 = "reasoning-m2-gap4-";

/** 개념 닻 — 서술형이 놓인 소단원의 개념만 쓴다. */
export const gap4cTargets: Readonly<Record<string, readonly string[]>> = {
  [m1 + "two-goods-surplus-shortage"]: ["m1-03-09-c3", "m1-03-09-c5"],
  [m2 + "tile-perimeter-intersection"]: ["m2-04-09-c1", "m2-04-09-c6"],
  [m2 + "salt-water-dilute"]: ["m2-02-07-c2", "m2-02-07-c3"],
  [m2 + "late-start-same-arrival"]: ["m2-04-07-c1"],
  [m2 + "unsellable-sale-price"]: ["m2-02-04-c1", "m2-02-04-c4"],
  [m2 + "special-system-constants"]: [
    "m2-03-05-c2",
    "m2-03-05-c3",
    "m2-03-05-c4",
  ],
};
