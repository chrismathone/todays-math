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

export const g3ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  [rings.id]: ["e3-1-3-1-c4", "e3-1-3-1-c1"],
  [clips.id]: ["e3-1-3-1-c4", "e3-1-3-1-c1"],
  [notepaper.id]: ["e3-1-6-1-c1"],
  [folds.id]: ["e3-1-6-1-c1"],
  [layers.id]: ["e3-1-2-1-c4", "e3-1-2-1-c7"],
  [traces.id]: ["e3-1-2-1-c4"],
  [repairs.id]: ["e3-2-3-1-c5", "e3-2-3-1-c3"],
  [tags.id]: ["e3-2-3-1-c3"],
  [stamps.id]: ["e3-1-6-6-c4"],
  [mosaics.id]: ["e3-1-6-6-c4"],
  [cups.id]: ["e3-2-5-1-c4", "e3-2-5-1-c3"],
  [guarantee.id]: ["e3-2-5-1-c4", "e3-2-5-1-c3"],
};
