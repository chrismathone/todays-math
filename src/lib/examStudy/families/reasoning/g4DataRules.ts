import type { ReasoningFamily } from "./types";
import { barLabels } from "./g4DataRules/barLabels";
import { raisedBar } from "./g4DataRules/raisedBar";
import { missingPoint } from "./g4DataRules/missingPoint";
import { dayCards } from "./g4DataRules/dayCards";
import { copiedRow } from "./g4DataRules/copiedRow";
import { twoRows } from "./g4DataRules/twoRows";
import { cardPairs } from "./g4DataRules/cardPairs";
import { threeValues } from "./g4DataRules/threeValues";

export const g4DataRulesFamilies: readonly ReasoningFamily[] = [
  barLabels,
  raisedBar,
  missingPoint,
  dayCards,
  copiedRow,
  twoRows,
  cardPairs,
  threeValues,
];

export { g4DataRulesAnchors } from "./concepts";
