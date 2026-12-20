import { compareGraphs } from "./compareGraphs";
import { drawCircles } from "./drawCircles";
import { drawStrips } from "./drawStrips";
import { readCircles } from "./readCircles";
import { readStrips } from "./readStrips";

export const g6Reinforce20261221Chapter15Families = [
  ...readStrips,
  ...drawStrips,
  ...readCircles,
  ...drawCircles,
  ...compareGraphs,
];
