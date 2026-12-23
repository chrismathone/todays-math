import { RAIN_GRADES, rainItem } from "./rainItems";
import type { ArcadeRng } from "./rng";

export type CrushItem = {
  text: string;
  answer: number;
  kind: string;
};

export const CRUSH_ITEM_MAX_GLYPHS = 7;

/**
 * 한 학년에서 판에 없는 답을 찾아보는 횟수. 드문 답(뽑힐 확률 0.1% 남짓)까지 닿을 만큼 둔다.
 * 이만큼 뽑아도 판에 없는 답이 안 나오면 그 학년의 답이 바닥난 것으로 보고 아래 학년의 식으로 내려간다.
 */
export const CRUSH_UNIQUE_TRIES = 600;

export function fitsCrushBlock(text: string): boolean {
  return Array.from(text.replace(/\s+/g, "")).length <= CRUSH_ITEM_MAX_GLYPHS;
}

/** 기존 학년별 식에서 들어가는 것만 뽑는다. 계산 기호와 원래 답을 그대로 쓴다. */
function drawFitting(grade: string, rng: ArcadeRng): CrushItem {
  let item = rainItem(grade, rng);
  while (!fitsCrushBlock(item.text)) item = rainItem(grade, rng);
  return {
    text: item.text.replace(/\s+/g, ""),
    answer: item.answer,
    kind: item.kind,
  };
}

/** 그 학년 → 바로 아래 학년 → … 초3. 모르는 학년은 그 학년(식 생성기가 정한 대로) 다음에 아래 학년 전부. */
function gradeLadder(grade: string): string[] {
  const index = (RAIN_GRADES as readonly string[]).indexOf(grade);
  const below = RAIN_GRADES.slice(0, index < 0 ? RAIN_GRADES.length : index);
  return [grade, ...[...below].reverse()];
}

/**
 * 단원 재료에서 판에 없는 답 하나 — 유형을 먼저 고르게 뽑는다(식이 많은 유형만 나오지 않게).
 * 재료가 없거나 답이 바닥나면 null — 부르는 쪽이 학년 식으로 채운다.
 */
export function crushPoolItem(
  pool: readonly CrushItem[],
  rng: ArcadeRng,
  taken: ReadonlySet<number>,
): CrushItem | null {
  const open = pool.filter((item) => !taken.has(item.answer));
  if (!open.length) return null;
  const kind = rng.pick([...new Set(open.map((item) => item.kind))]);
  return rng.pick(open.filter((item) => item.kind === kind));
}

/**
 * 판에 들어갈 식 하나. `taken` 은 지금 판에 있는 답(켜진 블록 포함)이다 — 같은 답이 화면에 둘 있으면
 * 한 번 계산한 답(또는 흔한 수)을 되풀이해 치는 것만으로 블록이 켜진다(원장님 2026-12-12 «같은 답이 화면에 없도록»).
 * 중3(답 38가지) · 초6(48가지)처럼 답의 가짓수가 판(54칸)보다 적은 학년은 판이 차면 아래 학년의 식으로 채운다.
 */
export function crushItem(
  grade: string,
  rng: ArcadeRng,
  taken: ReadonlySet<number> = new Set(),
): CrushItem {
  let item: CrushItem | undefined;
  for (const step of gradeLadder(grade)) {
    for (let i = 0; i < CRUSH_UNIQUE_TRIES; i++) {
      item = drawFitting(step, rng);
      if (!taken.has(item.answer)) return item;
    }
  }
  // 일곱 학년의 답을 다 합치면 판의 칸 수보다 훨씬 많아 여기에 오지 않는다(시험이 지킨다).
  return item!;
}
