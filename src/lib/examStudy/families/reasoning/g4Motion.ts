import type { ReasoningFamily } from "./types";
import { typeset } from "./g4Depth/shared";
import { overlays } from "./g4Motion/overlays";
import { stencils } from "./g4Motion/stencils";
import { ticks } from "./g4Motion/ticks";
import { dots } from "./g4Motion/dots";

export const g4MotionFamilies: readonly ReasoningFamily[] = [
  overlays,
  stencils,
  ticks,
  dots,
].map((f) => ({ ...f, cases: f.cases.map(typeset) }));

export const g4MotionAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g4-motion-overlays": ["e4-1-2-1-c2"],
  "reasoning-g4-motion-stencils": ["e4-1-2-1-c2"],
  "reasoning-g4-motion-ticks": ["e4-1-2-2-c3"],
  "reasoning-g4-motion-dots": ["e4-1-2-2-c3"],
};
