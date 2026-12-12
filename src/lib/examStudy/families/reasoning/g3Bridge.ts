import type { ReasoningFamily } from "./types";
import { stars } from "./g3Bridge/stars";
import { panels } from "./g3Bridge/panels";
import { rods } from "./g3Bridge/rods";
import { board } from "./g3Bridge/board";
import { space } from "./g3Bridge/space";
import { buttons } from "./g3Bridge/buttons";
import { scale } from "./g3Bridge/scale";
import { cart } from "./g3Bridge/cart";
import { festival } from "./g3Bridge/festival";
import { harvest } from "./g3Bridge/harvest";

export const g3BridgeFamilies: readonly ReasoningFamily[] = [
  stars,
  panels,
  rods,
  board,
  space,
  buttons,
  scale,
  cart,
  festival,
  harvest,
];

export const g3BridgeAnchors: Readonly<Record<string, readonly string[]>> = {
  [stars.id]: ["e3-1-6-4-c2", "e3-1-6-4-c1"],
  [panels.id]: ["e3-1-6-4-c2", "e3-1-6-4-c1"],
  [rods.id]: ["e3-1-2-5-c1"],
  [board.id]: ["e3-1-2-5-c1"],
  [space.id]: ["e3-2-5-3-c1", "e3-2-5-3-c3"],
  [buttons.id]: ["e3-2-5-3-c1", "e3-2-5-3-c2"],
  [scale.id]: ["e3-2-5-6-c1", "e3-2-5-6-c3"],
  [cart.id]: ["e3-2-5-6-c1", "e3-2-5-6-c2"],
  [festival.id]: ["e3-2-6-1-c2", "e3-2-6-1-c4"],
  [harvest.id]: ["e3-2-6-1-c3", "e3-2-6-1-c4"],
};
