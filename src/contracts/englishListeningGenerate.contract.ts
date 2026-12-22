/**
 * 오늘의 영어 — 듣기 «AI 만들기» 계약 (원장님 2026-12-22 «대본 · 문항 · 음성까지 AI»).
 *
 * 만들기와 음성 사기를 나눈다 — 선생님이 대본을 고친 뒤 음성을 사고, 고친 문장만 다시 사기 위해서다.
 *
 *  ⑴ POST /api/english/listening/generate — 대본 · 문항. **저장하지 않는다**(초안만 돌려준다 — 지문 생성과 같다).
 *  ⑵ 저장은 지금 있는 듣기 자료 길로 한다. 초안의 문항 하나가 묶음(group) 하나다 — `listeningGroupFromItem` 이 바꿔 준다.
 *       POST  /api/english/listening/sets              제목 · `LISTENING_AI_RIGHTS` · `LISTENING_AI_BASIS`
 *       POST  /api/english/listening/sets/{id}/review  {kind:"rights", basis}
 *       PATCH /api/english/listening/sets/{id}         groups(음원 없이 · 문장 시각은 null)
 *     고칠 때는 `transcript.lines` 만 바꾸고 `audio` 는 받은 그대로 보낸다. 대본 글과 «음성이 옛것인가»(`linesStale`)는 서버가 매긴다.
 *  ⑶ POST /api/english/listening/generate/speech — 저장된 묶음 하나의 음성. 서버가 저장된 문장을 읽어 합성하고, 음원을
 *     자료에 매달고, 문장 시각 · 근거 시각까지 써넣은 묶음을 돌려준다. 글 · 목소리 · 빠르기가 그대로인 문장은 앞 음원에서
 *     잘라 쓰고 고친 문장만 산다.
 *
 * 권한: `english-listening` 과 `english-maker`(문제 제작) 둘 다. 한 사람이 동시에 둘까지(⑴ · ⑶ 따로 센다).
 */
import { z } from "zod";
import { englishGradeSchema } from "./english.contract";
import {
  listeningSpeakerSchema,
  type ListeningSpeaker,
} from "./englishListening.contract";
import { listeningDraftGroupSchema } from "./englishListeningHttp.contract";
import { listeningQuestionTypeSchema } from "./englishListeningMetadata.contract";
import type { EnglishV2Rights } from "./englishV2.contract";

export { LISTENING_SPEAKERS } from "./englishListening.contract";
export { listeningSpeakerSchema, type ListeningSpeaker };

/** 난이도 — 연습 세트의 변형본과 같은 이름(하 · 중 · 상). */
export const LISTENING_DIFFICULTIES = ["low", "mid", "high"] as const;
export const listeningDifficultySchema = z.enum(LISTENING_DIFFICULTIES);
export type ListeningDifficulty = z.infer<typeof listeningDifficultySchema>;
export const LISTENING_DIFFICULTY_LABELS = {
  low: "하",
  mid: "중",
  high: "상",
} as const satisfies Record<ListeningDifficulty, string>;

/** 만들 수 있는 유형 — 그림을 골라야 하는 `visual` 은 그림이 없어 뺀다. 이름은 `LISTENING_QUESTION_TYPE_LABELS`. */
export const listeningGenerateTypeSchema = listeningQuestionTypeSchema.exclude([
  "visual",
  "unknown",
]);
export type ListeningGenerateType = z.infer<typeof listeningGenerateTypeSchema>;

/** 한 번에 만드는 문항 수의 끝. */
export const LISTENING_GENERATE_MAX_COUNT = 10;
export const LISTENING_CHOICE_COUNT = 5;

export const listeningGenerateRequestSchema = z
  .strictObject({
    grade: englishGradeSchema,
    difficulty: listeningDifficultySchema,
    count: z.number().int().min(1).max(LISTENING_GENERATE_MAX_COUNT),
    types: z
      .array(listeningGenerateTypeSchema)
      .min(1, "듣기 유형을 하나 이상 고르세요.")
      .max(listeningGenerateTypeSchema.options.length)
      .refine((types) => new Set(types).size === types.length, {
        message: "같은 유형이 두 번 들어 있습니다.",
      }),
    /** 소재(선택) — 비우면 학년에 맞는 일상 소재를 고른다. */
    topic: z.string().trim().max(200).optional(),
  })
  .refine((request) => request.types.length <= request.count, {
    path: ["count"],
    message: "문항 수는 고른 유형 수보다 많거나 같아야 합니다.",
  });
export type ListeningGenerateRequest = z.infer<
  typeof listeningGenerateRequestSchema
>;

const filled = (max: number) => z.string().trim().min(1).max(max);
/** 초안의 대본 한 문장 — 안내(N)는 초안에 없다(읽힐지는 저장할 때 고른다). */
export const listeningScriptLineSchema = z.strictObject({
  id: z.uuid(),
  speaker: listeningSpeakerSchema.exclude(["N"]),
  text: filled(300),
  translation: filled(300),
});
export type ListeningScriptLine = z.infer<typeof listeningScriptLineSchema>;
export const listeningScriptItemSchema = z.strictObject({
  type: listeningGenerateTypeSchema,
  /** 발문(한국어) */
  prompt: filled(300),
  lines: z.array(listeningScriptLineSchema).min(1).max(40),
  choices: z.array(filled(300)).length(LISTENING_CHOICE_COUNT),
  /** 정답 번호 1 ~ 5 */
  answer: z.number().int().min(1).max(LISTENING_CHOICE_COUNT),
  explanation: filled(2000),
  /** 근거 문장 — `lines` 의 id */
  evidenceLineIds: z.array(z.uuid()).min(1).max(10),
});
export type ListeningScriptItem = z.infer<typeof listeningScriptItemSchema>;
export const listeningScriptDraftSchema = z.strictObject({
  title: filled(80),
  items: z
    .array(listeningScriptItemSchema)
    .min(1)
    .max(LISTENING_GENERATE_MAX_COUNT),
});
export type ListeningScriptDraft = z.infer<typeof listeningScriptDraftSchema>;
export const listeningGenerateResponseSchema = z.strictObject({
  data: listeningScriptDraftSchema,
  model: z.strictObject({
    name: z.string().min(1).max(80),
    promptVersion: z.string().min(1).max(16),
  }),
});
export type ListeningGenerateResponse = z.infer<
  typeof listeningGenerateResponseSchema
>;

/** AI 로 만든 듣기 자료의 출처 글과 이용 범위 — 우리가 새로 쓴 글이라 저장 · 검토 · 배포에 쓴다. */
export const LISTENING_AI_BASIS =
  "오늘의 영어 AI 만들기로 새로 쓴 대본 · 문항 · 합성 음성";
export const LISTENING_AI_RIGHTS: EnglishV2Rights = {
  rightsStatus: "approved",
  allowedUses: ["store_original", "teacher_review", "distribution"],
};

/** 한 번에 살 수 있는 글자 수 — 새로 사는 문장만 센다(72세트의 가장 긴 문항이 1,200자 남짓). */
export const LISTENING_SPEECH_MAX_CHARS = 2500;
export const LISTENING_SPEECH_MAX_LINES = 40;

export const listeningSpeechRequestSchema = z.strictObject({
  setId: z.uuid(),
  /** 음성을 만들 묶음(문항) 하나 — 저장된 자료의 묶음이다. */
  groupId: z.uuid(),
  /** 화면이 보고 있는 자료의 판(`ListeningSetDetail.revision`) — 다르면 409. */
  expectedRevision: z.number().int().positive(),
  /** 읽는 빠르기를 정한다(72세트에서 잰 학년 · 난이도별 빠르기). */
  grade: englishGradeSchema,
  difficulty: listeningDifficultySchema,
});
export type ListeningSpeechRequest = z.infer<
  typeof listeningSpeechRequestSchema
>;
export const listeningSpeechResponseSchema = z.strictObject({
  data: z.strictObject({
    setId: z.uuid(),
    /** 음성을 매단 뒤의 자료 판 */
    revision: z.number().int().positive(),
    /** 음원 · 문장 시각 · 근거 시각이 들어간 묶음 */
    group: listeningDraftGroupSchema,
    /** 새로 산 문장 · 앞 음원에서 가져온 문장 */
    boughtLines: z.number().int().min(0),
    reusedLines: z.number().int().min(0),
    boughtChars: z.number().int().min(0),
    voice: z.strictObject({
      vendor: z.string().min(1).max(40),
      model: z.string().min(1).max(80),
    }),
  }),
});
export type ListeningSpeechResponse = z.infer<
  typeof listeningSpeechResponseSchema
>;
