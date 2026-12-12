import type { ReasoningFamily } from "./types";
import { typeset } from "./g4Depth/shared";
import { overlays } from "./g4Motion/overlays";
import { stencils } from "./g4Motion/stencils";
import { ticks } from "./g4Motion/ticks";
import { dots } from "./g4Motion/dots";

import { shutters } from "./g4Motion/shutters";
import { limits } from "./g4Motion/limits";

import { folds } from "./g4Motion/folds";
import { ribs } from "./g4Motion/ribs";

export const g4MotionFamilies: readonly ReasoningFamily[] = [
  overlays,
  stencils,
  ticks,
  dots,
  shutters,
  limits,
  folds,
  ribs,
].map((f) => ({ ...f, cases: f.cases.map(typeset) }));

export const g4MotionAnchors: Readonly<Record<string, readonly string[]>> = {
  "reasoning-g4-motion-overlays": ["e4-1-2-1-c2"],
  "reasoning-g4-motion-stencils": ["e4-1-2-1-c2"],
  "reasoning-g4-motion-ticks": ["e4-1-2-2-c3"],
  "reasoning-g4-motion-dots": ["e4-1-2-2-c3"],
  "reasoning-g4-motion-shutters": ["e4-1-2-3-c3"],
  "reasoning-g4-motion-limits": ["e4-1-2-3-c3"],
  "reasoning-g4-motion-folds": ["e4-1-2-4-c2"],
  "reasoning-g4-motion-ribs": ["e4-1-2-4-c2"],
};
