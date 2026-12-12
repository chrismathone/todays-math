import type { ReasoningFamily } from "./types";
import { scraps } from "./g3Shares/scraps";
import { pouch } from "./g3Shares/pouch";
import { middle } from "./g3Shares/middle";
import { records } from "./g3Shares/records";

export const g3SharesFamilies: readonly ReasoningFamily[] = [
  scraps,
  pouch,
  middle,
  records,
];

export const g3SharesAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g3-shares-scraps": ["e3-1-6-3-c1", "e3-1-6-3-c2"],
  "reasoning-g3-shares-pouch": ["e3-1-6-3-c1", "e3-1-6-3-c2"],
  "reasoning-g3-shares-middle": ["e3-1-6-7-c1", "e3-1-6-7-c2"],
  "reasoning-g3-shares-records": ["e3-1-6-7-c1", "e3-1-6-7-c2"],
};
