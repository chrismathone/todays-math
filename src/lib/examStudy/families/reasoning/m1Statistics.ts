import type { ReasoningFamily } from "./types";
import { corrections } from "./m1Statistics/corrections";
import { modeTotals } from "./m1Statistics/modeTotals";
import { scoreGaps } from "./m1Statistics/scoreGaps";
import { reversedLeaves } from "./m1Statistics/reversedLeaves";
import { retained } from "./m1Statistics/retained";
import { neighbors } from "./m1Statistics/neighbors";
import { meetings } from "./m1Statistics/meetings";
import { mixed } from "./m1Statistics/mixed";
import { roundedShare } from "./m1Statistics/roundedShare";
import { dailyShares } from "./m1Statistics/dailyShares";

export const m1StatisticsFamilies: readonly ReasoningFamily[] = [
  corrections,
  modeTotals,
  scoreGaps,
  reversedLeaves,
  retained,
  neighbors,
  meetings,
  mixed,
  roundedShare,
  dailyShares,
];

export const m1StatisticsAnchors: Readonly<Record<string, readonly string[]>> =
  {
    "reasoning-m1-statistics-corrections": ["m1-08-01-c5", "m1-08-01-c6"],
    "reasoning-m1-statistics-mode-totals": ["m1-08-01-c5", "m1-08-01-c7"],
    "reasoning-m1-statistics-score-gaps": ["m1-08-02-c3", "m1-08-02-c4"],
    "reasoning-m1-statistics-reversed-leaves": ["m1-08-02-c2", "m1-08-02-c3"],
    "reasoning-m1-statistics-retained": ["m1-08-04-c2", "m1-08-04-c5"],
    "reasoning-m1-statistics-neighbors": ["m1-08-04-c2", "m1-08-04-c3"],
    "reasoning-m1-statistics-meetings": ["m1-08-05-c3", "m1-08-05-c5"],
    "reasoning-m1-statistics-mixed": ["m1-08-05-c2", "m1-08-05-c5"],
    "reasoning-m1-statistics-rounded-share": ["m1-08-06-c1", "m1-08-06-c5"],
    "reasoning-m1-statistics-daily-shares": ["m1-08-06-c5", "m1-08-06-c7"],
  };
