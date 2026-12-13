import type { ReasoningFamily } from "./types";
import { arrangements } from "./m1Equations/arrangements";
import { observations } from "./m1Equations/observations";
import { powers } from "./m1Equations/powers";
import { partners } from "./m1Equations/partners";
import { folds } from "./m1Equations/folds";
import { links } from "./m1Equations/links";
import { mean } from "./m1Equations/mean";
import { gaps } from "./m1Equations/gaps";
import { recordedRoots } from "./m1Equations/recordedRoots";
import { cover } from "./m1Equations/cover";
import { birthdays } from "./m1Equations/birthdays";
import { album } from "./m1Equations/album";
import { festivals } from "./m1Equations/festivals";
import { purchases } from "./m1Equations/purchases";
import { track } from "./m1Equations/track";
import { returnTrip } from "./m1Equations/returnTrip";

export const m1EquationsFamilies: readonly ReasoningFamily[] = [
  arrangements,
  observations,
  powers,
  partners,
  folds,
  links,
  mean,
  gaps,
  recordedRoots,
  cover,
  birthdays,
  album,
  festivals,
  purchases,
  track,
  returnTrip,
];

export const m1EquationsAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-m1-equations-arrangements": ["m1-03-01-c4", "m1-03-01-c7"],
  "reasoning-m1-equations-observations": ["m1-03-01-c4", "m1-03-01-c7"],
  "reasoning-m1-equations-powers": ["m1-03-02-c4", "m1-03-02-c8"],
  "reasoning-m1-equations-partners": ["m1-03-02-c4", "m1-03-02-c10"],
  "reasoning-m1-equations-folds": ["m1-03-05-c1", "m1-03-05-c3"],
  "reasoning-m1-equations-links": ["m1-03-05-c3", "m1-03-05-c5"],
  "reasoning-m1-equations-mean": ["m1-03-06-c5", "m1-03-06-c7"],
  "reasoning-m1-equations-gaps": ["m1-03-06-c4", "m1-03-06-c5"],
  "reasoning-m1-equations-recorded-roots": ["m1-03-07-c4"],
  "reasoning-m1-equations-cover": ["m1-03-07-c4", "m1-03-07-c5"],
  "reasoning-m1-equations-birthdays": ["m1-03-09-c1", "m1-03-09-c2"],
  "reasoning-m1-equations-album": ["m1-03-09-c1", "m1-03-09-c2"],
  "reasoning-m1-equations-festivals": ["m1-03-10-c3", "m1-03-10-c4"],
  "reasoning-m1-equations-purchases": ["m1-03-10-c4", "m1-03-10-c5"],
  "reasoning-m1-equations-track": ["m1-03-11-c1", "m1-03-11-c6"],
  "reasoning-m1-equations-return": ["m1-03-11-c1"],
};
