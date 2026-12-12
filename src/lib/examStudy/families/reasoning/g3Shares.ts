import type { ReasoningFamily } from "./types";
import { scraps } from "./g3Shares/scraps";
import { pouch } from "./g3Shares/pouch";
import { middle } from "./g3Shares/middle";
import { records } from "./g3Shares/records";
import { marbles } from "./g3Shares/marbles";
import { cartons } from "./g3Shares/cartons";
import { misread } from "./g3Shares/misread";
import { matches } from "./g3Shares/matches";

export const g3SharesFamilies: readonly ReasoningFamily[] = [
  scraps,
  pouch,
  middle,
  records,
  marbles,
  cartons,
  misread,
  matches,
];

export const g3SharesAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g3-shares-scraps": ["e3-1-6-3-c1", "e3-1-6-3-c2"],
  "reasoning-g3-shares-pouch": ["e3-1-6-3-c1", "e3-1-6-3-c2"],
  "reasoning-g3-shares-middle": ["e3-1-6-7-c1", "e3-1-6-7-c2"],
  "reasoning-g3-shares-records": ["e3-1-6-7-c1", "e3-1-6-7-c2"],
  "reasoning-g3-shares-marbles": ["e3-2-4-1-c1", "e3-2-4-1-c2"],
  "reasoning-g3-shares-cartons": ["e3-2-4-1-c1", "e3-2-4-1-c3"],
  "reasoning-g3-shares-misread": ["e3-2-4-2-c1", "e3-2-4-2-c2"],
  "reasoning-g3-shares-matches": ["e3-2-4-2-c1", "e3-2-4-2-c2"],
};
