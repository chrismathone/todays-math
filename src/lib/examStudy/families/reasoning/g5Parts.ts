import type { ReasoningFamily } from "./types";
import { pasture } from "./g5Parts/pasture";
import { panorama } from "./g5Parts/panorama";
import { oven } from "./g5Parts/oven";
import { chocolate } from "./g5Parts/chocolate";
import { cycling } from "./g5Parts/cycling";
import { lift } from "./g5Parts/lift";
import { climber } from "./g5Parts/climber";
import { grove } from "./g5Parts/grove";
import { carousel } from "./g5Parts/carousel";
import { grain } from "./g5Parts/grain";
import { partners } from "./g5Parts/partners";
import { passes } from "./g5Parts/passes";
import { gallery } from "./g5Parts/gallery";
import { sheets } from "./g5Parts/sheets";
import { bounce } from "./g5Parts/bounce";
import { paint } from "./g5Parts/paint";

export const g5PartsFamilies: readonly ReasoningFamily[] = [
  pasture,
  panorama,
  oven,
  chocolate,
  cycling,
  lift,
  climber,
  grove,
  carousel,
  grain,
  partners,
  passes,
  gallery,
  sheets,
  bounce,
  paint,
];

export const g5PartsAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g5-parts-pasture": ["e5-1-4-1-c1", "e5-1-4-1-c2"],
  "reasoning-g5-parts-panorama": ["e5-1-4-1-c1", "e5-1-4-1-c3"],
  "reasoning-g5-parts-oven": ["e5-1-5-1-c1", "e5-1-5-1-c2"],
  "reasoning-g5-parts-chocolate": ["e5-1-5-1-c1", "e5-1-5-1-c2"],
  "reasoning-g5-parts-cycling": ["e5-1-5-2-c1", "e5-1-5-2-c2"],
  "reasoning-g5-parts-lift": ["e5-1-5-2-c1", "e5-1-5-2-c2"],
  "reasoning-g5-parts-climber": ["e5-1-5-4-c2"],
  "reasoning-g5-parts-grove": ["e5-1-5-4-c2"],
  "reasoning-g5-parts-carousel": ["e5-2-2-1-c2"],
  "reasoning-g5-parts-grain": ["e5-2-2-1-c1", "e5-2-2-1-c2"],
  "reasoning-g5-parts-partners": ["e5-2-2-2-c1"],
  "reasoning-g5-parts-passes": ["e5-2-2-2-c1", "e5-2-2-2-c2"],
  "reasoning-g5-parts-gallery": ["e5-2-2-3-c2"],
  "reasoning-g5-parts-sheets": ["e5-2-2-3-c2"],
  "reasoning-g5-parts-bounce": ["e5-2-2-4-c1", "e5-2-2-4-c2"],
  "reasoning-g5-parts-paint": ["e5-2-2-4-c1", "e5-2-2-4-c2"],
};
