/**
 * 듣기평가 연습 — 세트 · 문항 · 문장 구간 계약 (D-166 · 2026-12-10).
 *
 * 범위: 2025 · 2026 전국 영어듣기능력평가 · 중1 ~ 고3 · 봄(회차 1) · 가을(회차 2) — 24회차.
 * 회차마다 원본 한 벌(`original`)과 변형 하 · 중 · 상 한 벌씩(`low` · `mid` · `high` — 72세트).
 * 학생 한 문항의 흐름(듣기 → 문제 → 틀리면 문장마다 다시 듣기 → 받아쓰기)의 바탕이 `sentences` 다
 * (`docs/planning/tracks/reports/seoil-power-listening-analysis-20261210.md` §2 · §6).
 *
 * 🔴 이 꼴의 주인은 `listen-core` 갈래다. 학생 기록 · 숙제 · 연습 API(`listen-feature`)는 이 꼴을 그대로 쓴다.
 * 🔴 세트마다 원장님 승인 기록(`approval`)이 있어야 parse 가 통과한다 — 은행 문서와 같은 기록이다
 *    (`englishListeningSource.contract.ts` · 판정은 `src/lib/english/listening/externalSourcePolicy.ts`).
 * 시각은 모두 그 문항 음원(`audio.assetId`) 안의 ms 다 — 음원 파일은 자르지 않고 구간만 적는다.
 */
import { z } from "zod";
import { listeningQuestionTypeSchema } from "./englishListeningMetadata.contract";
import {
  LISTENING_MAX_DURATION_MS,
  listeningSourceApprovalSchema,
} from "./englishListeningSource.contract";

export const LISTENING_PRACTICE_GRADES = [
  "middle1",
  "middle2",
  "middle3",
  "high1",
  "high2",
  "high3",
] as const;
export const listeningPracticeGradeSchema = z.enum(LISTENING_PRACTICE_GRADES);
export type ListeningPracticeGrade = z.infer<
  typeof listeningPracticeGradeSchema
>;
/** 화면 · 은행의 학년 표기(`ENGLISH_GRADES`)와 맞대는 표. */
export const LISTENING_PRACTICE_GRADE_LABELS = {
  middle1: "중1",
  middle2: "중2",
  middle3: "중3",
  high1: "고1",
  high2: "고2",
  high3: "고3",
} as const satisfies Record<ListeningPracticeGrade, string>;

/** 원본 · 변형 하 · 중 · 상. 변형은 다른 갈래가 만든다. */
export const LISTENING_PRACTICE_SET_KINDS = [
  "original",
  "low",
  "mid",
  "high",
] as const;
export const listeningPracticeSetKindSchema = z.enum(
  LISTENING_PRACTICE_SET_KINDS,
);
export type ListeningPracticeSetKind = z.infer<
  typeof listeningPracticeSetKindSchema
>;

const ms = z.number().int().min(0).max(LISTENING_MAX_DURATION_MS);
const filled = (max: number) =>
  z
    .string()
    .min(1)
    .max(max)
    .refine((value) => value.trim().length > 0, "빈 글은 받지 않습니다.");

/**
 * 그림 한 장의 자리. 파일 자체는 이 계약 밖(저장소 열쇠)이다 — 데이터 URL 을 싣지 않는다.
 * 열쇠는 상대 경로 꼴(`2026-2/middle2/q01-choice1.png`)이고 `..` 는 받지 않는다.
 */
export const listeningPracticeImageRefSchema = z.strictObject({
  key: z
    .string()
    .min(5)
    .max(300)
    .regex(/^[A-Za-z0-9][A-Za-z0-9/_.-]*\.(?:png|webp)$/)
    .refine(
      (key) => !key.split("/").includes(".."),
      "상위 경로는 받지 않습니다.",
    ),
  width: z.number().int().min(1).max(4000),
  height: z.number().int().min(1).max(4000),
  /** 화면 읽기용 짧은 한국어 설명. */
  alt: z.string().trim().max(200).optional(),
  /**
   * 그림 파일의 sha256(소문자 hex 64자) — 세트 저장소가 싣기 때 채운다(세트 저장소 3차 검토 3F1 · 리드 결정).
   * 열쇠는 이름이라 같은 열쇠의 다른 그림이 있다 — «정답만 고친 문항» 다시 판정(`rejudgeFirstAnswer`)이 이 값으로 그림 바이트를
   * 견준다. 없으면 그 판의 그림은 «바뀐 것»으로 본다(다시 판정하지 않는다).
   */
  sha256: z
    .string()
    .regex(/^[0-9a-f]{64}$/)
    .optional(),
});
export type ListeningPracticeImageRef = z.infer<
  typeof listeningPracticeImageRefSchema
>;

/** 보기 하나 — 글이거나 그림이다. */
export const listeningPracticeChoiceSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("text"), text: filled(500) }),
  z.strictObject({
    kind: z.literal("image"),
    image: listeningPracticeImageRefSchema,
  }),
]);
export type ListeningPracticeChoice = z.infer<
  typeof listeningPracticeChoiceSchema
>;

/** 문항 음원의 구간 — 회차 전체 음원 하나를 문항마다 구간으로 나눠 쓴다. */
export const listeningPracticeAudioSchema = z
  .strictObject({ assetId: z.uuid(), startMs: ms, endMs: ms })
  .refine(
    (audio) => audio.startMs < audio.endMs,
    "구간의 끝이 시작보다 늦어야 합니다.",
  );

/**
 * 대본 한 문장 — 다시 듣기 · 받아쓰기의 단위.
 * `index` 는 배열 자리(0부터)와 같다. `speaker` 는 대본의 화자 표지(`M` · `W` · `B` · `G` · 안내는 `N`).
 * `ko` 는 우리가 만든 해석이다(서일 등 남의 해석을 싣지 않는다).
 */
export const listeningPracticeSentenceSchema = z
  .strictObject({
    index: z.number().int().min(0).max(199),
    speaker: z.string().trim().min(1).max(20),
    en: filled(1000),
    ko: filled(1000),
    startMs: ms,
    endMs: ms,
  })
  .refine(
    (sentence) => sentence.startMs < sentence.endMs,
    "문장 구간의 끝이 시작보다 늦어야 합니다.",
  );
export type ListeningPracticeSentence = z.infer<
  typeof listeningPracticeSentenceSchema
>;

/** 문항의 자리 규칙 — 정답 번호 · 문장 차례 · 문장 구간. 직접 만든 듣기의 문항도 같은 규칙이다(`listeningPracticeOwn.contract.ts`). */
export function checkListeningPracticeItem(
  item: {
    answer: number;
    choices: readonly unknown[];
    audio: z.infer<typeof listeningPracticeAudioSchema>;
    sentences: readonly ListeningPracticeSentence[];
  },
  ctx: Pick<z.RefinementCtx, "addIssue">,
) {
  if (item.answer > item.choices.length)
    ctx.addIssue({
      code: "custom",
      path: ["answer"],
      message: "정답 번호가 보기 수보다 큽니다.",
    });
  let previousEnd = item.audio.startMs;
  item.sentences.forEach((sentence, position) => {
    if (sentence.index !== position)
      ctx.addIssue({
        code: "custom",
        path: ["sentences", position, "index"],
        message: "문장 번호는 0부터 차례로 매깁니다.",
      });
    if (sentence.startMs < previousEnd)
      ctx.addIssue({
        code: "custom",
        path: ["sentences", position, "startMs"],
        message: "문장 구간은 문항 음원 안에서 앞 문장 뒤에 와야 합니다.",
      });
    if (sentence.endMs > item.audio.endMs)
      ctx.addIssue({
        code: "custom",
        path: ["sentences", position, "endMs"],
        message: "문장 구간이 문항 음원 밖으로 나갑니다.",
      });
    previousEnd = Math.max(previousEnd, sentence.endMs);
  });
}

export const listeningPracticeItemSchema = z
  .strictObject({
    itemId: z.uuid(),
    /** 시험지의 문항 번호(1부터). */
    number: z.number().int().min(1).max(30),
    /** `assessment-patterns.json` 의 유형 키와 같다. */
    type: listeningQuestionTypeSchema,
    stemKo: filled(1000),
    /** 보기 말고 발문에 붙은 그림(번호 붙은 그림 한 장 · 표 · 도표). 없으면 뺀다. */
    stemImage: listeningPracticeImageRefSchema.optional(),
    choices: z.array(listeningPracticeChoiceSchema).min(2).max(5),
    /** 정답 보기 번호(1부터). */
    answer: z.number().int().min(1).max(5),
    audio: listeningPracticeAudioSchema,
    sentences: z.array(listeningPracticeSentenceSchema).min(1).max(200),
  })
  .superRefine(checkListeningPracticeItem);
export type ListeningPracticeItem = z.infer<typeof listeningPracticeItemSchema>;

/** 세트 안의 문항 — 번호가 겹치지 않고 오름차순이다. 은행 묶음도 같은 규칙이다(`listeningPracticeBank.contract.ts`). */
export function checkListeningPracticeItemOrder(
  set: { items: readonly Pick<ListeningPracticeItem, "itemId" | "number">[] },
  ctx: Pick<z.RefinementCtx, "addIssue">,
) {
  const ids = new Set<string>();
  let previousNumber = 0;
  set.items.forEach((item, position) => {
    if (ids.has(item.itemId))
      ctx.addIssue({
        code: "custom",
        path: ["items", position, "itemId"],
        message: "문항 ID 가 겹칩니다.",
      });
    ids.add(item.itemId);
    if (item.number <= previousNumber)
      ctx.addIssue({
        code: "custom",
        path: ["items", position, "number"],
        message: "문항 번호는 겹치지 않게 오름차순으로 둡니다.",
      });
    previousNumber = item.number;
  });
}

export const listeningPracticeSetSchema = z
  .strictObject({
    setId: z.uuid(),
    grade: listeningPracticeGradeSchema,
    year: z.union([z.literal(2025), z.literal(2026)]),
    /** 1 = 봄(3월 말 ~ 4월 초 시행), 2 = 가을(9월 초 시행). */
    round: z.union([z.literal(1), z.literal(2)]),
    kind: listeningPracticeSetKindSchema,
    /** 원장님 승인 기록(D-166) — 원본도 변형도 이 결정 아래에 있다. */
    approval: listeningSourceApprovalSchema,
    items: z.array(listeningPracticeItemSchema).min(1).max(30),
  })
  .superRefine(checkListeningPracticeItemOrder);
export type ListeningPracticeSet = z.infer<typeof listeningPracticeSetSchema>;
