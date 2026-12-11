import { rainItem } from "./rainItems";
import type { ArcadeRng } from "./rng";

export type CrushItem = {
  text: string;
  answer: number;
  kind: string;
};

export const CRUSH_ITEM_MAX_GLYPHS = 7;

export function fitsCrushBlock(text: string): boolean {
  return Array.from(text.replace(/\s+/g, "")).length <= CRUSH_ITEM_MAX_GLYPHS;
}

/** 기존 학년별 식에서 들어가는 것만 뽑는다. 계산 기호와 원래 답을 그대로 쓴다. */
export function crushItem(grade: string, rng: ArcadeRng): CrushItem {
  let item = rainItem(grade, rng);
  while (!fitsCrushBlock(item.text)) item = rainItem(grade, rng);
  return {
    text: item.text.replace(/\s+/g, ""),
    answer: item.answer,
    kind: item.kind,
  };
}
