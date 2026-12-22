/**
 * 직접 만든 듣기(직접 쓰기 · 파일 · AI) 발행본을 연습 세트처럼 읽는 꼴 (원장님 2026-12-22).
 *
 * 문항의 꼴은 연습 세트(`listeningPractice.contract.ts`)와 같다 — 학생 화면 · 채점 · 받아쓰기가 그대로 읽는다. 다른 것:
 *  - 전국 세트의 표지(해 · 회 · 난이도 · D-166 승인)가 없고 자료 이름이 있다. 🔴 서비스 전체의 것이 아니라 만든 선생님의 것이다 —
 *    누가 볼 수 있는지는 `src/lib/english/listening/practice/ownSets.ts` 가 판정한다.
 *  - 문항마다 음원이 다를 수 있다(묶음마다 음원 하나).
 *  - 🔴 `sentences` 가 비어 있을 수 있다 — 문장 시각이 없는 직접 녹음이다. 시각을 지어내지 않는다. 문장 다시 듣기와 받아쓰기는
 *    없고 «전체 다시 듣기 + 답 고르기»만 된다(`src/lib/english/listening/practice/wholeListen.ts`). 대본 글은 `script` 에 있다.
 *  - 해석을 비운 문장은 `ko` 가 빈 글이다.
 * `setId` 는 발행 번호다 — 발행본은 고쳐지지 않으므로 판은 늘 1 이다. 자료를 고쳐 다시 발행하면 다른 세트다.
 */
import { z } from "zod";
import { listeningQuestionTypeSchema } from "./englishListeningMetadata.contract";
import {
  checkListeningPracticeItem,
  listeningPracticeAudioSchema,
  listeningPracticeGradeSchema,
  listeningPracticeImageRefSchema,
  listeningPracticeSentenceSchema,
} from "./listeningPractice.contract";

export const ownListeningScriptLineSchema = z.strictObject({
  speaker: z.string().max(20),
  en: z.string().min(1),
  ko: z.string(),
});
export type OwnListeningScriptLine = z.infer<
  typeof ownListeningScriptLineSchema
>;

export const ownListeningItemSchema = z
  .strictObject({
    itemId: z.uuid(),
    /** 자료 안의 차례(1부터) — 묶음 30 × 문항 30 까지 */
    number: z.number().int().min(1).max(900),
    type: listeningQuestionTypeSchema,
    stemKo: z.string().min(1).max(4100),
    stemImage: listeningPracticeImageRefSchema.optional(),
    choices: z
      .array(
        z.strictObject({
          kind: z.literal("text"),
          text: z.string().min(1).max(2000),
        }),
      )
      .min(2)
      .max(5),
    answer: z.number().int().min(1).max(5),
    audio: listeningPracticeAudioSchema,
    sentences: z
      .array(
        listeningPracticeSentenceSchema.safeExtend({
          ko: z.string().max(1000),
        }),
      )
      .max(200),
    /** `sentences` 가 빈 문항의 대본 — 시각이 없는 글이다. 말하는 이를 모르는 줄은 `speaker` 가 빈 글이다 */
    script: z.array(ownListeningScriptLineSchema).optional(),
  })
  .superRefine(checkListeningPracticeItem);
export type OwnListeningItem = z.infer<typeof ownListeningItemSchema>;

export const ownListeningSetSchema = z.strictObject({
  setId: z.uuid(),
  origin: z.literal("own"),
  title: z.string().min(1).max(200),
  /** 자료의 학년이 중1 ~ 고3 이 아니거나 비었으면 null */
  grade: listeningPracticeGradeSchema.nullable(),
  items: z.array(ownListeningItemSchema).min(1).max(900),
});
export type OwnListeningSet = z.infer<typeof ownListeningSetSchema>;

/**
 * 만든 자료를 만든 사람에게 보이는 꼴 — 발행 전의 초안이라 음원 · 보기 글 · 정답이 아직 없을 수 있다. 문항 번호(`itemId`)는 자료의 것
 * 그대로다(`english_item` 의 줄과 같다). 🔴 교사의 «듣기 문항» 화면만 읽는다 — 과제는 발행본(`OwnListeningSet`)으로만 나간다.
 */
export interface MadeListeningItem extends Omit<
  OwnListeningItem,
  "answer" | "audio"
> {
  answer: number | null;
  audio: OwnListeningItem["audio"] | null;
}
export interface MadeListeningSet extends Omit<
  OwnListeningSet,
  "origin" | "items"
> {
  origin: "made";
  items: MadeListeningItem[];
}

/** 과제로 고를 목록의 한 줄 — 자료마다 가장 새 발행본 하나 */
export const ownListeningSetSummarySchema = ownListeningSetSchema
  .omit({ items: true })
  .extend({
    publishedAt: z.iso.datetime(),
    /** 음원 길이의 합 */
    durationMs: z.number().int().min(1),
    items: z
      .array(
        z.strictObject({
          itemId: z.uuid(),
          number: z.number().int().min(1),
          type: listeningQuestionTypeSchema,
          /** 문장 수 — 0 이면 문장 다시 듣기 · 받아쓰기가 없다 */
          sentences: z.number().int().min(0),
        }),
      )
      .min(1),
  });
export type OwnListeningSetSummary = z.infer<
  typeof ownListeningSetSummarySchema
>;
