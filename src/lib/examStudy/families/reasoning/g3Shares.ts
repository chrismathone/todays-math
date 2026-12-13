import type { ReasoningFamily } from "./types";
import { scraps } from "./g3Shares/scraps";
import { pouch } from "./g3Shares/pouch";
import { middle } from "./g3Shares/middle";
import { records } from "./g3Shares/records";
import { marbles } from "./g3Shares/marbles";
import { cartons } from "./g3Shares/cartons";
import { misread } from "./g3Shares/misread";
import { matches } from "./g3Shares/matches";
import { turns } from "./g3Shares/turns";
import { tiles } from "./g3Shares/tiles";
import { notebook } from "./g3Shares/notebook";
import { jumps } from "./g3Shares/jumps";
import { cover } from "./g3Shares/cover";
import { dots } from "./g3Shares/dots";

export const g3SharesFamilies: readonly ReasoningFamily[] = [
  scraps,
  pouch,
  middle,
  records,
  marbles,
  cartons,
  misread,
  matches,
  turns,
  tiles,
  notebook,
  jumps,
  cover,
  dots,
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
  "reasoning-g3-shares-turns": ["e3-2-4-4-c2", "e3-2-4-4-c5"],
  "reasoning-g3-shares-tiles": ["e3-2-4-4-c2", "e3-2-4-4-c5"],
  "reasoning-g3-shares-notebook": ["e3-2-4-5-c1", "e3-2-4-5-c2"],
  "reasoning-g3-shares-jumps": ["e3-2-4-5-c2"],
  "reasoning-g3-shares-cover": ["e3-2-4-6-c2", "e3-2-4-6-c3"],
  "reasoning-g3-shares-dots": ["e3-2-4-6-c1", "e3-2-4-6-c3"],
};
