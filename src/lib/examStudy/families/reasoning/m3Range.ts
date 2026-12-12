import type { ReasoningFamily } from "./types";
import { twoDistances } from "./m3Range/twoDistances";
import { sideSquares } from "./m3Range/sideSquares";
import { wholeLegs } from "./m3Range/wholeLegs";
import { cornerLines } from "./m3Range/cornerLines";
import { pointChords } from "./m3Range/pointChords";
import { jointCuts } from "./m3Range/jointCuts";
import { touchingRays } from "./m3Range/touchingRays";
import { integerBases } from "./m3Range/integerBases";
import { markedTriangles } from "./m3Range/markedTriangles";
import { arcReadings } from "./m3Range/arcReadings";
import { pairedScores } from "./m3Range/pairedScores";
import { twoSamples } from "./m3Range/twoSamples";
import { boxInsertion } from "./m3Range/boxInsertion";
import { boxRecords } from "./m3Range/boxRecords";

export const m3RangeFamilies: readonly ReasoningFamily[] = [
  twoDistances,
  sideSquares,
  wholeLegs,
  cornerLines,
  pointChords,
  jointCuts,
  touchingRays,
  integerBases,
  markedTriangles,
  arcReadings,
  pairedScores,
  twoSamples,
  boxInsertion,
  boxRecords,
];

export const m3RangeAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-m3-range-two-distances": ["m3-05-01-c8", "m3-05-01-c1"],
  "reasoning-m3-range-side-squares": ["m3-05-01-c8", "m3-05-01-c7"],
  "reasoning-m3-range-whole-legs": ["m3-05-02-c9", "m3-05-02-c3"],
  "reasoning-m3-range-corner-lines": ["m3-05-02-c9", "m3-05-02-c1"],
  "reasoning-m3-range-point-chords": ["m3-06-01-c7", "m3-06-01-c2"],
  "reasoning-m3-range-joint-cuts": ["m3-06-01-c7", "m3-06-01-c3"],
  "reasoning-m3-range-touching-rays": ["m3-06-02-c4"],
  "reasoning-m3-range-integer-bases": ["m3-06-02-c4", "m3-06-02-c2"],
  "reasoning-m3-range-marked-triangles": ["m3-06-03-c3", "m3-06-03-c2"],
  "reasoning-m3-range-arc-readings": ["m3-06-03-c3", "m3-06-03-c2"],
  "reasoning-m3-range-paired-scores": ["m3-07-02-c3", "m3-07-02-c8"],
  "reasoning-m3-range-two-samples": ["m3-07-02-c1", "m3-07-02-c8"],
  "reasoning-m3-range-box-insertion": ["m3-07-03-c7", "m3-07-03-c1"],
  "reasoning-m3-range-box-records": ["m3-07-03-c7", "m3-07-03-c1"],
};
