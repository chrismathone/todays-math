import type { ReasoningFamily } from "./types";
import { presses } from "./m3Layers/presses";
import { threeZeros } from "./m3Layers/threeZeros";
import { triangleCut } from "./m3Layers/triangleCut";
import { pairedSamples } from "./m3Layers/pairedSamples";
import { airTime } from "./m3Layers/airTime";
import { vertexReadings } from "./m3Layers/vertexReadings";
import { parallelogram } from "./m3Layers/parallelogram";
import { upperCount } from "./m3Layers/upperCount";

export const m3LayersFamilies: readonly ReasoningFamily[] = [
  presses,
  threeZeros,
  triangleCut,
  pairedSamples,
  airTime,
  vertexReadings,
  parallelogram,
  upperCount,
];

export const m3LayersAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-m3-layers-presses": ["m3-03-03-c1", "m3-03-03-c2"],
  "reasoning-m3-layers-three-zeros": ["m3-04-02-c3", "m3-04-02-c4"],
  "reasoning-m3-layers-triangle-cut": ["m3-05-03-c1", "m3-05-03-c6"],
  "reasoning-m3-layers-paired-samples": ["m3-07-01-c6", "m3-07-01-c7"],
  "reasoning-m3-layers-air-time": ["m3-03-03-c4", "m3-03-03-c2"],
  "reasoning-m3-layers-vertex-readings": ["m3-04-02-c7", "m3-04-02-c2"],
  "reasoning-m3-layers-parallelogram": ["m3-05-03-c2", "m3-05-03-c5"],
  "reasoning-m3-layers-upper-count": ["m3-07-01-c4", "m3-07-01-c6"],
};
