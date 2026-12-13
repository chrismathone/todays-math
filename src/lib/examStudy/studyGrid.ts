import {
  isStatisticsFigure,
  matchesStatisticsFigure,
} from "./statisticsFigure";
import { isDotGrid, matchesDotGrid } from "./pointGrid";
import { isLineGrid, matchesLineGrid } from "./unitLineGrid";

/** A grid conveys givens via ink in addition to any printed labels.
 * Other figures are subject to their own geometry/label checks. */
export function checkStudyGrid(spec: Record<string, unknown>, svg: string) {
  if (isStatisticsFigure(spec)) return matchesStatisticsFigure(spec, svg);
  if (isLineGrid(spec)) return matchesLineGrid(spec, svg);
  if (isDotGrid(spec)) return matchesDotGrid(spec, svg);
  return null;
}
