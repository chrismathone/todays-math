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

export const g6ReachAnchors: Readonly<Record<string, readonly string[]>> = {
  [visitors.id]: ["e6-1-4-1-c1", "e6-1-4-1-c2"],
  [buttons.id]: ["e6-1-4-1-c1", "e6-1-4-1-c3"],
  [edges.id]: ["e6-1-4-2-c1", "e6-1-4-2-c3"],
  [rods.id]: ["e6-1-4-2-c1", "e6-1-4-2-c3"],
  [harvest.id]: ["e6-1-5-1-c1", "e6-1-5-1-c3"],
  [clubs.id]: ["e6-1-5-1-c1", "e6-1-5-1-c2"],
  [magnets.id]: ["e6-1-5-3-c1", "e6-1-5-3-c3"],
  [courses.id]: ["e6-1-5-3-c1", "e6-1-5-3-c3"],
  [ruler.id]: ["e6-2-5-1-c5", "e6-2-5-1-c6"],
  [lights.id]: ["e6-2-5-1-c1", "e6-2-5-1-c5"],
  [grid.id]: ["e6-2-5-3-c1", "e6-2-5-3-c3"],
  [cutout.id]: ["e6-2-5-3-c1", "e6-2-5-3-c2"],
};
