import { diagonalFamilies } from "./diagonals";
import { polygonFamilies } from "./polygons";
import { regularPolygonFamilies } from "./regularPolygons";
import { tilingFamilies } from "./tiling";

export const g4Reinforce20261221Chapter26Families = [
  ...polygonFamilies,
  ...regularPolygonFamilies,
  ...diagonalFamilies,
  ...tilingFamilies,
];
