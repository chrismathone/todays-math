import type { ReasoningFamily } from "./types";
import { presses } from "./m3Layers/presses";
import { threeZeros } from "./m3Layers/threeZeros";
import { triangleCut } from "./m3Layers/triangleCut";
import { pairedSamples } from "./m3Layers/pairedSamples";
import { airTime } from "./m3Layers/airTime";
import { vertexReadings } from "./m3Layers/vertexReadings";
import { parallelogram } from "./m3Layers/parallelogram";
import { upperCount } from "./m3Layers/upperCount";
import { neighbourPairs } from "./m3Layers/neighbourPairs";
import { coefficientSigns } from "./m3Layers/coefficientSigns";
import { splitAngle } from "./m3Layers/splitAngle";
import { changedValues } from "./m3Layers/changedValues";
import { movingSheets } from "./m3Layers/movingSheets";
import { rankedInputs } from "./m3Layers/rankedInputs";
import { crossAreas } from "./m3Layers/crossAreas";
import { secondSpread } from "./m3Layers/secondSpread";

export const m3LayersFamilies: readonly ReasoningFamily[] = [
  presses,
  threeZeros,
  triangleCut,
  pairedSamples,
  airTime,
  vertexReadings,
  parallelogram,
  upperCount,
  neighbourPairs,
  coefficientSigns,
  splitAngle,
  changedValues,
  movingSheets,
  rankedInputs,
  crossAreas,
  secondSpread,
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
  "reasoning-m3-layers-neighbour-pairs": ["m3-03-03-c3", "m3-03-03-c2"],
  "reasoning-m3-layers-coefficient-signs": ["m3-04-02-c6"],
  "reasoning-m3-layers-split-angle": ["m3-05-03-c4", "m3-05-03-c7"],
  "reasoning-m3-layers-changed-values": ["m3-07-01-c10", "m3-07-01-c7"],
  "reasoning-m3-layers-moving-sheets": ["m3-03-03-c5", "m3-03-03-c1"],
  "reasoning-m3-layers-ranked-inputs": ["m3-04-02-c5", "m3-04-02-c3"],
  "reasoning-m3-layers-cross-areas": ["m3-05-03-c8", "m3-05-03-c4"],
  "reasoning-m3-layers-second-spread": ["m3-07-01-c6", "m3-07-01-c7"],
};
