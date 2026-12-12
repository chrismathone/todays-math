import type { ReasoningFamily } from "./types";
import { visitors } from "./g6Reach/visitors";
import { buttons } from "./g6Reach/buttons";
import { edges } from "./g6Reach/edges";
import { rods } from "./g6Reach/rods";
import { harvest } from "./g6Reach/harvest";
import { clubs } from "./g6Reach/clubs";
import { magnets } from "./g6Reach/magnets";
import { courses } from "./g6Reach/courses";
import { ruler } from "./g6Reach/ruler";
import { lights } from "./g6Reach/lights";
import { grid } from "./g6Reach/grid";
import { cutout } from "./g6Reach/cutout";

export const g6ReachFamilies: readonly ReasoningFamily[] = [
  visitors,
  buttons,
  edges,
  rods,
  harvest,
  clubs,
  magnets,
  courses,
  ruler,
  lights,
  grid,
  cutout,
];

export { g6ReachAnchors } from "./concepts";
