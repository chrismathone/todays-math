import type { ReasoningFamily } from "./types";
import { corrections } from "./m1Statistics/corrections";
import { modeTotals } from "./m1Statistics/modeTotals";
import { roundedShare } from "./m1Statistics/roundedShare";
import { dailyShares } from "./m1Statistics/dailyShares";

export const m1StatisticsFamilies: readonly ReasoningFamily[] = [
  corrections,
  modeTotals,
  roundedShare,
  dailyShares,
];

export const m1StatisticsAnchors: Readonly<Record<string, readonly string[]>> =
  {
    "reasoning-m1-statistics-corrections": ["m1-08-01-c5", "m1-08-01-c6"],
    "reasoning-m1-statistics-mode-totals": ["m1-08-01-c5", "m1-08-01-c7"],
    "reasoning-m1-statistics-rounded-share": ["m1-08-06-c1", "m1-08-06-c5"],
    "reasoning-m1-statistics-daily-shares": ["m1-08-06-c5", "m1-08-06-c7"],
  };
