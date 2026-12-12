import type { ReasoningFamily } from "./types";
import { trackRecords } from "./upper/trackRecords";
import { flashIntervals } from "./upper/flashIntervals";
import { paperTransfer } from "./upper/paperTransfer";
import { beadShares } from "./upper/beadShares";

export const upperFamilies: readonly ReasoningFamily[] = [
  trackRecords,
  flashIntervals,
  paperTransfer,
  beadShares,
];
