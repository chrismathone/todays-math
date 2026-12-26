import { linear, ratio, minusText } from "../HC20310/kit";
export {
  general,
  readGeneral,
  minusText,
  plusText,
  linear,
  ratio,
  normal,
  readLinear,
  readPoint,
  par,
  poly,
  fracText,
  shape,
} from "../HC20310/kit";
export const graph = (p: number, q: number, k: number) =>
  ratio(linear(q, k - p * q), minusText("x", p));
