/**
 * 난이도를 아무도 정하지 않은 듣기 문항의 어림(2026-12-22). 원고 · 만들기 · 교사가 정한 난이도가 있으면 쓰지 않는다.
 *
 * - 전국 기출 원본은 «중»이다. 변형 하 · 중 · 상을 원본의 길이와 빠르기에 견주어 지었다(하 0.7 ~ 0.8배 · 중 0.9 ~ 1.1배 · 상 1.2 ~ 1.3배 —
 *   `scripts/listening-practice/variants/metrics.ts`).
 * - 그 밖은 대본의 길이와 문장의 길이로 같은 학년의 변형 가운데 가까운 쪽을 고른다. 난이도를 아는 변형 1,440문항에 회차 하나씩 빼고
 *   맞혀 보면 76% 가 맞는다. 상수는 `scripts/english-items/fit-listening-difficulty.mts` 가 뽑는다. 모델은 부르지 않는다 —
 *   Sonnet 에게 예를 보이고 고르게 한 것이 64 ~ 74%(변형 288문항)로 이보다 낫지 않았다.
 * - 대본 하나를 여러 문항이 같이 쓰면 어림하지 않는다 — 변형은 대본 하나에 문항 하나라, 긴 대본이 문항마다 «상»으로 읽힌다.
 * - 지문형은 견줄 문항이 없어 어림하지 않는다.
 *
 * 🔴 어림한 값의 출처는 `measured` 다. 정한 값은 `source` · `generated` · `teacher` 라 이것으로 가른다.
 */
import type { EnglishGrade } from "@/contracts/english.contract";
import type {
  EnglishItemRow,
  EnglishListeningMetadata,
} from "@/contracts/englishItem.contract";
import type { EnglishItemDraft } from "./draft";

const SENTENCE_WEIGHT = 0.0449;
/** 하|중 · 중|상 이 갈리는 값 — ln(낱말 수) + 무게 × 문장의 평균 낱말 수 */
const CUTS: Record<EnglishGrade, readonly [number, number]> = {
  중1: [3.94, 4.299],
  중2: [4.188, 4.517],
  중3: [4.469, 4.792],
  고1: [4.608, 4.944],
  고2: [4.777, 5.137],
  고3: [4.753, 5.082],
};

function byScript(
  grade: EnglishGrade,
  {
    words,
    averageSentenceWords,
  }: Pick<EnglishListeningMetadata["script"], "words" | "averageSentenceWords">,
): EnglishItemRow["difficulty"] {
  // 대본이 아직 없다
  if (!words) return null;
  const score = Math.log(words) + SENTENCE_WEIGHT * averageSentenceWords;
  const [mid, high] = CUTS[grade];
  return score < mid ? "low" : score < high ? "mid" : "high";
}

/** 난이도가 빈 듣기 문항에 어림을 얹는다. 이미 정한 문항 · 지문형은 그대로 */
export function withEstimatedDifficulty(
  grade: EnglishGrade,
  item: EnglishItemDraft,
  sharedScript = false,
): EnglishItemDraft {
  const { metadata } = item;
  if (item.difficulty || metadata.skill !== "listening") return item;
  const difficulty =
    item.origin === "national"
      ? "mid"
      : sharedScript
        ? null
        : byScript(grade, metadata.script);
  if (!difficulty) return item;
  return {
    ...item,
    difficulty,
    metadata: {
      ...metadata,
      provenance: { ...metadata.provenance, difficulty: "measured" },
    },
  };
}
