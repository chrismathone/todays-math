import type { ReasoningFamily } from "./types";
import { bookMeans } from "./space/bookMeans";
import { halfTurn } from "./space/halfTurn";
import { surveys } from "./space/surveys";
import { cubeTowers } from "./space/cubeTowers";

export const spaceFamilies: readonly ReasoningFamily[] = [
  bookMeans,
  halfTurn,
  surveys,
  cubeTowers,
];
