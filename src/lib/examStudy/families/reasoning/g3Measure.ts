import type { ReasoningFamily } from "./types";
import { faded } from "./g3Measure/faded";
import { pin } from "./g3Measure/pin";
import { forks } from "./g3Measure/forks";
import { trail } from "./g3Measure/trail";
import { hands } from "./g3Measure/hands";
import { stars } from "./g3Measure/stars";
import { lights } from "./g3Measure/lights";
import { bells } from "./g3Measure/bells";
import { printing } from "./g3Measure/printing";
import { reading } from "./g3Measure/reading";
import { jugs } from "./g3Measure/jugs";
import { orders } from "./g3Measure/orders";
import { bags } from "./g3Measure/bags";
import { stones } from "./g3Measure/stones";
import { parcel } from "./g3Measure/parcel";
import { post } from "./g3Measure/post";

export const g3MeasureFamilies: readonly ReasoningFamily[] = [
  faded,
  pin,
  forks,
  trail,
  hands,
  stars,
  lights,
  bells,
  printing,
  reading,
  jugs,
  orders,
  bags,
  stones,
  parcel,
  post,
];

export const g3MeasureAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g3-measure-faded": ["e3-1-5-1-c2", "e3-1-5-1-c3"],
  "reasoning-g3-measure-pin": ["e3-1-5-1-c2", "e3-1-5-1-c3"],
  "reasoning-g3-measure-forks": ["e3-1-5-2-c1", "e3-1-5-2-c2"],
  "reasoning-g3-measure-trail": ["e3-1-5-2-c1", "e3-1-5-2-c2"],
  "reasoning-g3-measure-hands": ["e3-1-5-3-c2", "e3-1-5-3-c3"],
  "reasoning-g3-measure-stars": ["e3-1-5-3-c3"],
  "reasoning-g3-measure-lights": ["e3-1-5-4-c2", "e3-1-5-4-c3"],
  "reasoning-g3-measure-bells": ["e3-1-5-4-c1", "e3-1-5-4-c2"],
  "reasoning-g3-measure-printing": ["e3-1-5-5-c1", "e3-1-5-5-c2"],
  "reasoning-g3-measure-reading": ["e3-1-5-5-c1", "e3-1-5-5-c2"],
  "reasoning-g3-measure-jugs": ["e3-2-5-2-c3", "e3-2-5-2-c4"],
  "reasoning-g3-measure-orders": ["e3-2-5-2-c3", "e3-2-5-2-c4"],
  "reasoning-g3-measure-bags": ["e3-2-5-4-c2", "e3-2-5-4-c3"],
  "reasoning-g3-measure-stones": ["e3-2-5-4-c2", "e3-2-5-4-c3"],
  "reasoning-g3-measure-parcel": ["e3-2-5-5-c4"],
  "reasoning-g3-measure-post": ["e3-2-5-5-c4"],
};
