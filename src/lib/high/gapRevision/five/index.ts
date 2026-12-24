/**
 * 다섯 과목 새 판의 등록부. 유형 하나가 여러 차시에 걸리면(GE-002) 차시마다 책이 다르다.
 */
import { BOOK as algebraA } from "./algebraA";
import { BOOK as algebraB } from "./algebraB";
import { BOOK as algebraC } from "./algebraC";
import { BOOK as algebraD } from "./algebraD";
import { BOOK as calculusA } from "./calculusA";
import { BOOK as calculusB } from "./calculusB";
import { BOOK as calculusC } from "./calculusC";
import { BOOK as common2A } from "./common2A";
import { BOOK as common2B } from "./common2B";
import { BOOK as common2C } from "./common2C";
import { BOOK as geometry, BOOK_ELLIPSE, BOOK_PARABOLA } from "./geometry";
import { BOOK as probabilityA } from "./probabilityA";
import { BOOK as probabilityB } from "./probabilityB";
import { BOOK as sample } from "./sample";
import type { FiveBook } from "./shared";

export const FIVE_BOOKS: readonly FiveBook[] = [
  common2A,
  common2B,
  common2C,
  sample,
  algebraA,
  algebraB,
  algebraC,
  algebraD,
  calculusA,
  calculusB,
  calculusC,
  probabilityA,
  probabilityB,
  geometry,
  BOOK_ELLIPSE,
  BOOK_PARABOLA,
];
