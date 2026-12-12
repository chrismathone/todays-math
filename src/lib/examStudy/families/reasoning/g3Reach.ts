import type { ReasoningFamily } from "./types";
import { rings } from "./g3Reach/rings";
import { clips } from "./g3Reach/clips";
import { notepaper } from "./g3Reach/notepaper";
import { folds } from "./g3Reach/folds";
import { layers } from "./g3Reach/layers";
import { traces } from "./g3Reach/traces";
import { repairs } from "./g3Reach/repairs";
import { tags } from "./g3Reach/tags";
import { stamps } from "./g3Reach/stamps";
import { mosaics } from "./g3Reach/mosaics";
import { cups } from "./g3Reach/cups";
import { guarantee } from "./g3Reach/guarantee";

export const g3ReachFamilies: readonly ReasoningFamily[] = [
  rings,
  clips,
  notepaper,
  folds,
  layers,
  traces,
  repairs,
  tags,
  stamps,
  mosaics,
  cups,
  guarantee,
];

export { g3ReachAnchors } from "./concepts";
