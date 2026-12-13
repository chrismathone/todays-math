import type { ReasoningFamily } from "./types";
import { stars } from "./g3Bridge/stars";
import { panels } from "./g3Bridge/panels";
import { rods } from "./g3Bridge/rods";
import { board } from "./g3Bridge/board";
import { compass } from "./g3Bridge/compass";
import { practice } from "./g3Bridge/practice";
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
  compass,
  practice,
  space,
  buttons,
  scale,
  cart,
  festival,
  harvest,
];

export { g3BridgeAnchors } from "./concepts";
