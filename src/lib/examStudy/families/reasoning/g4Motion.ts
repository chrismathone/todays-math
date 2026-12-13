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
import { meeting } from "./g4Motion/meeting";
import { itinerary } from "./g4Motion/itinerary";
import { tracing } from "./g4Motion/tracing";
import { stamp } from "./g4Motion/stamp";
import { bands } from "./g4Motion/bands";
import { sweeps } from "./g4Motion/sweeps";
import { windows } from "./g4Motion/windows";
import { arrows } from "./g4Motion/arrows";

export const g4MotionFamilies: readonly ReasoningFamily[] = [
  overlays,
  stencils,
  ticks,
  dots,
  shutters,
  limits,
  folds,
  ribs,
  meeting,
  itinerary,
  tracing,
  stamp,
  bands,
  sweeps,
  windows,
  arrows,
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
  "reasoning-g4-motion-meeting": ["e4-1-4-1-c1", "e4-1-4-1-c2"],
  "reasoning-g4-motion-itinerary": ["e4-1-4-1-c1", "e4-1-4-1-c2"],
  "reasoning-g4-motion-tracing": ["e4-1-4-2-c1", "e4-1-4-2-c3"],
  "reasoning-g4-motion-stamp": ["e4-1-4-2-c1", "e4-1-4-2-c3"],
  "reasoning-g4-motion-bands": ["e4-1-4-3-c3"],
  "reasoning-g4-motion-sweeps": ["e4-1-4-3-c3"],
  "reasoning-g4-motion-windows": ["e4-1-4-4-c1", "e4-1-4-4-c2"],
  "reasoning-g4-motion-arrows": ["e4-1-4-4-c1", "e4-1-4-4-c2"],
};
