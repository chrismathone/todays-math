/**
 * 영어 문항 한 줄 — 지문형 · 듣기형 문항의 메타데이터와 찾기 계약 (2026-12-22).
 *
 * 원장님: «생성되는 모든 영어문제에 수학처럼 메타데이터를 삽입하여 사용할 수 있게» · «지문형과 듣기형 문제는 서로 다른
 * 메타데이터가 필요할것이니 … 필요한 모든 메타데이터를 집어놓도록». 칸을 고른 근거는
 * `docs/planning/english-item-metadata-20261222.md`.
 *
 * - 문항마다 한 줄이다. 원본은 그대로 제 문서(연습 세트 · 듣기 자료 · 지문 세트)에 있고, 이 줄은 찾고 고르기 위한 것이다.
 *   🔴 값을 문서 JSON 안에 넣지 않는다 — 그 계약들은 strictObject 라 운영의 옛 판이 읽다가 깨진다. 따로 둔 표에만 쓴다.
 * - 값마다 어디서 왔는지를 적는다(`provenance`). 잰 값(`measured`)은 다시 재면 덮고, 교사가 고친 칸(`teacher`)은 덮지 않는다.
 * - 모르는 값은 null 이다. 짐작해서 채우지 않는다 — 성취기준 번호는 특히 그렇다(AI 가 지어낸다).
 */
import { z } from "zod";
import { LISTENING_MAX_DURATION_MS } from "./englishListeningSource.contract";
import {
  englishGradeSchema,
  englishQuestionTypeSchema,
} from "./english.contract";
import { listeningQuestionTypeSchema } from "./englishListeningMetadata.contract";
import { englishBankTypeSchema } from "./englishReadingBank.contract";
import { PROBLEM_CODE_ALPHABET } from "./problemCode.contract";

const label = z.string().trim().min(1).max(100);
const count = z.number().int().min(0).max(100_000);
/** 문항 하나의 길이 — `count` 는 100초에서 끊긴다 */
const ms = z.number().int().min(0).max(LISTENING_MAX_DURATION_MS);
const share = z.number().min(0).max(1);

/** `EL21-K7M2` — E · L(듣기) R(지문) · 학교급 1~2(중 · 고)와 학년 · 무작위 4자. 한 번 붙이면 바꾸지 않는다. */
export const ENGLISH_ITEM_CODE_PATTERN = `^E[LR][12][123]-[${PROBLEM_CODE_ALPHABET}]{4}$`;
export const englishItemCodeSchema = z
  .string()
  .regex(new RegExp(ENGLISH_ITEM_CODE_PATTERN), "문항 코드가 아닙니다.");

export const ENGLISH_ITEM_SKILLS = ["reading", "listening"] as const;
export const englishItemSkillSchema = z.enum(ENGLISH_ITEM_SKILLS);
export type EnglishItemSkill = z.infer<typeof englishItemSkillSchema>;
export const ENGLISH_ITEM_SKILL_LABELS = {
  reading: "지문",
  listening: "듣기",
} as const satisfies Record<EnglishItemSkill, string>;

export const englishItemDifficultySchema = z.enum(["low", "mid", "high"]);
export const ENGLISH_ITEM_DIFFICULTY_LABELS = {
  low: "하",
  mid: "중",
  high: "상",
} as const;

/** 평가 요소 — 기출분석의 영어 능력 다섯과 같은 키(`exam-analysis/english/constants.ts` — 수능 이원분류표의 행동영역). */
export const englishItemAbilitySchema = z.enum([
  "detail",
  "main_idea",
  "inference",
  "form",
  "production",
]);

/** 어디서 온 문항인가 */
export const ENGLISH_ITEM_ORIGINS = [
  "national",
  "national_variant",
  "bank",
  "ai",
  "authored",
  "pdf",
  "restored",
] as const;
export const englishItemOriginSchema = z.enum(ENGLISH_ITEM_ORIGINS);
export type EnglishItemOrigin = z.infer<typeof englishItemOriginSchema>;
export const ENGLISH_ITEM_ORIGIN_LABELS = {
  national: "실제 기출",
  national_variant: "기출 변형",
  bank: "은행",
  ai: "AI로 만든 문항",
  authored: "직접 쓴 문항",
  pdf: "문제지에서 가져온 문항",
  restored: "원문 복원",
} as const satisfies Record<EnglishItemOrigin, string>;

/** 소재 — 두 갈래가 같이 쓴다. 우리 분류다(교육과정 별표의 글이 아니다). */
export const ENGLISH_ITEM_THEMES = {
  daily: "일상 · 가정",
  school: "학교 · 교우",
  social: "사회생활 · 대인 관계",
  leisure: "취미 · 여행 · 운동",
  health: "건강 · 안전",
  food_shopping: "음식 · 쇼핑",
  culture: "문화 · 풍습",
  nature: "동식물 · 날씨 · 자연",
  environment: "환경 · 에너지",
  arts: "문학 · 예술",
  people: "인물 · 전기",
  career: "진로 · 직업",
  society: "사회 · 경제 · 시민",
  history: "역사 · 지리",
  science: "과학 · 기술",
  humanities: "인문 · 심리 · 철학",
} as const;
export const englishItemThemeSchema = z.enum(
  Object.keys(ENGLISH_ITEM_THEMES) as [
    keyof typeof ENGLISH_ITEM_THEMES,
    ...(keyof typeof ENGLISH_ITEM_THEMES)[],
  ],
);

/** 문법 항목 — 지문형은 어법 문항이 묻는 것과 지문에 나온 것, 듣기형은 대본에 나온 것. */
export const ENGLISH_ITEM_GRAMMAR = {
  tense: "시제",
  agreement: "수 일치",
  modal: "조동사",
  voice: "수동태",
  infinitive: "to부정사",
  gerund: "동명사",
  participle: "분사 · 분사구문",
  causative: "사역 · 지각동사",
  relative: "관계사",
  conjunction: "접속사 · 전치사",
  noun_clause: "명사절 · 간접의문문",
  subjunctive: "가정법",
  comparison: "비교",
  pronoun: "대명사",
  adjective_adverb: "형용사 · 부사",
  parallel: "병렬",
  inversion_emphasis: "도치 · 강조",
  sentence_pattern: "문장 형식",
} as const;
export const englishItemGrammarSchema = z.enum(
  Object.keys(ENGLISH_ITEM_GRAMMAR) as [
    keyof typeof ENGLISH_ITEM_GRAMMAR,
    ...(keyof typeof ENGLISH_ITEM_GRAMMAR)[],
  ],
);

/** 값이 온 길 — 뒤로 갈수록 이긴다(교사가 고친 값이 맨 위). */
export const englishItemProvenanceSchema = z.enum([
  "measured",
  "ai",
  "generated",
  "source",
  "teacher",
]);

const vocabularySchema = z.strictObject({
  /** 내용어 수와 서로 다른 내용어 수 */
  contentWords: count,
  uniqueWords: count,
  /** 교육과정 기본 어휘 · NGSL 밖의 낱말 몫. 이름 · 숫자는 뺀다. 목록이 없으면 null */
  beyondBasicShare: share.nullable(),
  hardWords: z.array(label).max(30),
});
const sentenceShape = {
  words: count,
  sentences: count,
  averageSentenceWords: z.number().min(0).max(500),
  longestSentenceWords: count,
  /** 부정 표현이 든 문장 수 — 듣기에서 난이도와 이어진 값 */
  negatives: count,
};

/** 정답을 찾는 길 — 두 갈래가 같이 쓴다. */
const answerPathSchema = z.strictObject({
  /** 근거가 글 · 대본에 그대로 있나, 미루어 알아야 하나 */
  explicitness: z.enum(["explicit", "implied"]).nullable(),
  /** 근거가 놓인 자리(글 · 대본의 앞 0 ~ 뒤 1)와 문장 수 */
  evidenceAt: share.nullable(),
  evidenceSentences: count.nullable(),
  /** 정답 · 오답 보기의 낱말이 글 · 대본에 그대로 나오는 몫(보기가 영어일 때만) */
  answerOverlap: share.nullable(),
  distractorOverlap: share.nullable(),
});

const commonShape = {
  schemaVersion: z.literal(1),
  ability: englishItemAbilitySchema.nullable(),
  /** 성취기준 — 교육과정과 번호를 같이 적는다. 교사나 원본이 준 것만(AI 가 채우지 않는다) */
  standards: z
    .array(
      z.strictObject({
        curriculum: z.enum(["2015", "2022"]),
        code: z.string().trim().min(3).max(24),
      }),
    )
    .max(6),
  answer: z.strictObject({
    format: z.enum([
      "choice",
      "short",
      "sentence",
      "translation",
      "word_order",
      "restore",
    ]),
    choiceCount: z.number().int().min(2).max(5).nullable(),
    choiceKind: z
      .enum(["korean", "english", "number", "image", "mark"])
      .nullable(),
    position: z.number().int().min(1).max(5).nullable(),
    /** «않은 것 · 없는 것»을 묻는가 */
    negativeStem: z.boolean(),
  }),
  topics: z.array(label).max(12),
  keywords: z.array(label).max(30),
  source: z.strictObject({
    label: z.string().trim().max(200).nullable(),
    provider: z.string().trim().max(200).nullable(),
    school: z.string().trim().max(80).nullable(),
    textbook: z.string().trim().max(120).nullable(),
    year: z.number().int().min(1900).max(2200).nullable(),
    round: z.number().int().min(1).max(10).nullable(),
    month: z.number().int().min(1).max(12).nullable(),
    number: z.number().int().min(1).max(100).nullable(),
    /** 변형이면 원본 문항의 코드 */
    parentCode: englishItemCodeSchema.nullable(),
  }),
  generation: z
    .strictObject({
      model: z.string().trim().min(1).max(80).nullable(),
      promptVersion: z.string().trim().min(1).max(24).nullable(),
      mode: z.string().trim().min(1).max(24).nullable(),
      generatedAt: z.iso.datetime().nullable(),
    })
    .nullable(),
  /** 칸 이름 → 값이 온 길. 없는 칸은 `measured` */
  provenance: z.record(z.string().max(60), englishItemProvenanceSchema),
};

export const englishReadingMetadataSchema = z.strictObject({
  ...commonShape,
  skill: z.literal("reading"),
  passage: z.strictObject({
    /** 같은 지문을 쓰는 문항끼리 같은 값(지문 글의 지문) */
    key: z.string().regex(/^[a-f0-9]{64}$/),
    /** 한 지문에 딸린 문항 수와 그 가운데 몇째 */
    questionCount: z.number().int().min(1).max(30),
    questionIndex: z.number().int().min(1).max(30),
    textType: z
      .enum([
        "expository",
        "argument",
        "narrative",
        "biography",
        "letter",
        "notice",
        "advertisement",
        "chart",
        "dialogue",
        "article",
        "diary",
        "poem",
      ])
      .nullable(),
    /** 글의 전개 — 읽기 문항 난이도와 이어진 값 */
    organization: z
      .enum([
        "description",
        "sequence",
        "cause",
        "compare",
        "problem_solution",
        "claim_support",
      ])
      .nullable(),
    abstractness: z.enum(["concrete", "mixed", "abstract"]).nullable(),
    paragraphs: count,
    /** Flesch-Kincaid 학년 — 글에서 잰다 */
    readingGrade: z.number().min(-10).max(40).nullable(),
    ...sentenceShape,
    vocabulary: vocabularySchema,
    grammar: z.array(englishItemGrammarSchema).max(18),
    /** 원문 그대로 · 고친 글 · 새로 쓴 글 */
    text: z.enum(["original", "modified", "new"]).nullable(),
  }),
  /**
   * 지문 은행의 문항에만 있다. 영역 · 세부 유형 · 요구 사고 · 단원은 기출분석과 같은 열쇠다(`exam-analysis/english`) — 시험지에서
   * 나온 약한 자리를 같은 열쇠로 찾는다. 🔴 이 칸을 모르는 배포판은 은행 지문의 줄을 읽지 않는다(원본 표를 모른다)
   */
  bank: z
    .strictObject({
      /** 글까지 AI 가 쓴 것 · 그 글로 코드가 만든 것 */
      engine: z.enum(["passage", "item"]),
      /** 한 문항 · 늘 같이 내는 장문 · 골라서 내는 묶음 */
      grouping: z.enum(["single", "together", "pool"]),
      field: label.nullable(),
      area: label,
      subtype: label,
      thinking: label,
      /** «고1 영어 > 독해 > 주제·요지» */
      topic: label.nullable(),
      /** 지을 때 정한 난이도 1 ~ 5 */
      level: z.number().int().min(1).max(5),
      skills: z.array(label).max(4),
      /** 익히라고 배정한 것 가운데 글에 실제로 쓰인 것 */
      words: z.array(label).max(40),
      phrases: z.array(label).max(20),
      grammar: label,
    })
    .optional(),
  question: z.strictObject({
    path: answerPathSchema,
    /** 어법 문항이 묻는 항목 */
    grammarTargets: z.array(englishItemGrammarSchema).max(5),
    /** 어휘 · 영영풀이 · 공통 빈칸 문항이 묻는 낱말 */
    vocabularyTargets: z.array(label).max(10),
    blankUnit: z.enum(["word", "phrase", "clause", "sentence"]).nullable(),
    /** 서술형 — 조건 수 · 낱말을 주는가 · 답의 낱말 수 */
    open: z
      .strictObject({
        conditions: count,
        wordsGiven: z.boolean(),
        answerWords: count,
      })
      .nullable(),
  }),
});

export const englishListeningMetadataSchema = z.strictObject({
  ...commonShape,
  skill: z.literal("listening"),
  audio: z.strictObject({
    /** 음성을 아직 만들지 않았으면 모두 null */
    durationMs: ms.nullable(),
    /** 말하는 시간만으로 잰 분당 낱말 수와, 말 사이 쉼의 합 */
    wordsPerMinute: z.number().min(20).max(400).nullable(),
    pauseMs: ms.nullable(),
    voice: z.enum(["recorded", "synthetic"]).nullable(),
    voiceVendor: z.string().trim().max(40).nullable(),
    accent: z.enum(["us", "uk", "au", "mixed"]).nullable(),
    /** 문장마다 시각이 있는가 — 다시 듣기 · 받아쓰기를 쓸 수 있는가 */
    sentenceTimed: z.boolean(),
  }),
  script: z.strictObject({
    format: z
      .enum(["dialogue", "monologue", "announcement", "phone", "broadcast"])
      .nullable(),
    register: z.enum(["casual", "neutral", "formal"]).nullable(),
    /** 어디에서 · 어떤 때 나누는 말인가 */
    situation: z.string().trim().max(100).nullable(),
    relationship: z.string().trim().max(100).nullable(),
    /** 화자 표지가 없는 대본은 null */
    speakers: z.number().int().min(1).max(6).nullable(),
    voices: z.enum(["female", "male", "mixed"]).nullable(),
    turns: count,
    ...sentenceShape,
    /** 대본에 나오는 수(금액 · 시각 · 개수) */
    numbers: count,
    /** 말하다가 계획이나 조건이 바뀌는가 — 끝까지 들어야 하는 문항 */
    changesMind: z.boolean().nullable(),
    /** 의사소통 기능 — 제안 · 부탁 · 길 묻기 … */
    functions: z.array(label).max(6),
    vocabulary: vocabularySchema,
    grammar: z.array(englishItemGrammarSchema).max(18),
  }),
  question: z.strictObject({
    path: answerPathSchema,
    /** 수 · 계산 문항의 셈 단계 */
    calculationSteps: z.number().int().min(0).max(6).nullable(),
    image: z
      .enum(["picture", "people", "map", "table", "chart", "schedule"])
      .nullable(),
    /** 적절한 응답 문항에서 답하는 사람 */
    respondent: z.enum(["female", "male"]).nullable(),
  }),
});
export const englishItemMetadataSchema = z.discriminatedUnion("skill", [
  englishReadingMetadataSchema,
  englishListeningMetadataSchema,
]);
export type EnglishItemMetadata = z.infer<typeof englishItemMetadataSchema>;
export type EnglishReadingMetadata = z.infer<
  typeof englishReadingMetadataSchema
>;
export type EnglishListeningMetadata = z.infer<
  typeof englishListeningMetadataSchema
>;

/** 원본이 있는 자리. 연습 세트 · 은행 묶음 · 은행 지문은 판까지, 나머지는 그 문서의 revision 을 적는다. */
export const ENGLISH_ITEM_STORES = [
  "practice_set",
  "bank_set",
  "listening_set",
  "question_set",
  /** 지문 문항 은행의 지문 하나 — 문항은 하나에서 여덟 */
  "reading_unit",
] as const;
export const englishItemRefSchema = z.strictObject({
  store: z.enum(ENGLISH_ITEM_STORES),
  setId: z.uuid(),
  version: z.number().int().positive(),
  itemId: z.string().trim().min(1).max(100),
});
export type EnglishItemRef = z.infer<typeof englishItemRefSchema>;

export const englishItemTypeSchema = z.union([
  englishQuestionTypeSchema,
  englishBankTypeSchema,
  listeningQuestionTypeSchema,
]);

/** 목록 한 줄 */
export const englishItemRowSchema = z.strictObject({
  code: englishItemCodeSchema,
  ref: englishItemRefSchema,
  skill: englishItemSkillSchema,
  grade: englishGradeSchema,
  difficulty: englishItemDifficultySchema.nullable(),
  type: englishItemTypeSchema,
  theme: englishItemThemeSchema.nullable(),
  origin: englishItemOriginSchema,
  /** 들어 있는 묶음 — «중2 2026 1회 · 변형 중» · 자료 이름 */
  setTitle: z.string().max(200),
  setItemCount: z.number().int().min(1),
  number: z.number().int().min(1).max(100),
  prompt: z.string().max(2000),
  mine: z.boolean(),
  /** 이 사람이 메타데이터를 고칠 수 있다 — 모든 지점이 같이 쓰는 연습 세트 · 은행은 서비스 관리자만 */
  editable: z.boolean(),
  /** 과제로 낼 수 있는가. 못 내면 까닭(«음성을 아직 만들지 않았습니다») */
  assignable: z.boolean(),
  blockedReason: z.string().max(200).nullable(),
  use: z.strictObject({
    assignments: count,
    lastUsedOn: z.iso.date().nullable(),
    /** 첫 답의 정답률과 푼 학생 수 — 다섯 명이 안 되면 null */
    correctRate: share.nullable(),
    answered: count,
  }),
  metadata: englishItemMetadataSchema,
});
export type EnglishItemRow = z.infer<typeof englishItemRowSchema>;

const many = <T extends z.ZodType>(one: T, max: number) =>
  z.array(one).max(max).optional();
/** 찾기 조건 — 한 칸 안은 «또는», 칸끼리는 «그리고». */
export const englishItemQuerySchema = z.strictObject({
  skill: englishItemSkillSchema,
  /** 문항마다 한 줄 · 묶음마다 한 줄 */
  view: z.enum(["items", "sets"]).default("items"),
  origins: many(englishItemOriginSchema, ENGLISH_ITEM_ORIGINS.length),
  grades: many(englishGradeSchema, 6),
  difficulties: many(englishItemDifficultySchema, 3),
  types: many(englishItemTypeSchema, 30),
  themes: many(englishItemThemeSchema, 16),
  abilities: many(englishItemAbilitySchema, 5),
  grammar: many(englishItemGrammarSchema, 18),
  years: many(z.number().int().min(1900).max(2200), 10),
  rounds: many(z.number().int().min(1).max(10), 10),
  mine: z.boolean().optional(),
  assignable: z.boolean().optional(),
  /** 과제로 낸 적 없는 것만 */
  unused: z.boolean().optional(),
  words: z.tuple([count, count]).optional(),
  wordsPerMinute: z.tuple([count, count]).optional(),
  setId: z.uuid().optional(),
  /** 발문 · 묶음 이름 · 소재 · 낱말 · 코드. 대본과 정답은 찾지 않는다 */
  q: z.string().trim().max(100).optional(),
  sort: z.enum(["recent", "source", "difficulty", "least_used"]).optional(),
  cursor: z.string().max(400).nullable().optional(),
  limit: z.number().int().min(1).max(100).default(40),
});
export type EnglishItemQuery = z.input<typeof englishItemQuerySchema>;

/** 묶음 한 줄 — 같은 회차의 실제 기출 · 변형 하 · 중 · 상은 `family` 가 같다. */
export const englishItemSetRowSchema = z.strictObject({
  store: englishItemRefSchema.shape.store,
  setId: z.uuid(),
  version: z.number().int().positive(),
  title: z.string().max(200),
  family: z.string().max(80).nullable(),
  origin: englishItemOriginSchema,
  grade: englishGradeSchema,
  difficulty: englishItemDifficultySchema.nullable(),
  itemCount: z.number().int().min(1),
  /** 지금 조건에 맞는 문항 수 */
  matched: z.number().int().min(0),
  /** 묶음 전체 — 문항 길이의 합이라 음원 하나의 상한보다 클 수 있다 */
  durationMs: z
    .number()
    .int()
    .min(0)
    .max(8 * LISTENING_MAX_DURATION_MS)
    .nullable(),
  types: z.array(englishItemTypeSchema).max(30),
  mine: z.boolean(),
  assignable: z.boolean(),
  blockedReason: z.string().max(200).nullable(),
  assignments: count,
  updatedAt: z.iso.datetime(),
});
export type EnglishItemSetRow = z.infer<typeof englishItemSetRowSchema>;

const facet = z.record(z.string(), count);
export const englishItemPageSchema = z.strictObject({
  items: z.array(englishItemRowSchema).max(100),
  /** 어떤 정렬에서도 같은 `family` 의 묶음은 이어서 온다 */
  sets: z.array(englishItemSetRowSchema).max(100),
  /** 조건에 맞는 전체 수 — `view: "items"` 면 문항, `"sets"` 면 묶음 */
  total: count,
  /** 칸마다 «그 칸만 풀었을 때»의 문항 수(두 보기 모두) — 고르기 전에 몇 개인지 보인다 */
  facets: z.strictObject({
    origins: facet,
    grades: facet,
    difficulties: facet,
    types: facet,
    themes: facet,
    abilities: facet,
    years: facet,
    rounds: facet,
  }),
  nextCursor: z.string().max(400).nullable(),
});
export type EnglishItemPage = z.infer<typeof englishItemPageSchema>;

/** 교사가 고치는 칸 — 고친 칸은 다시 재거나 분류해도 덮이지 않는다. null 은 «비운다» */
export const englishItemPatchSchema = z
  .strictObject({
    difficulty: englishItemDifficultySchema.nullable().optional(),
    type: englishItemTypeSchema.optional(),
    theme: englishItemThemeSchema.nullable().optional(),
    ability: englishItemAbilitySchema.nullable().optional(),
    topics: z.array(label).max(12).optional(),
    keywords: z.array(label).max(30).optional(),
    standards: commonShape.standards.optional(),
  })
  .refine((patch) => Object.keys(patch).length > 0, "고친 칸이 없습니다.");
export type EnglishItemPatch = z.infer<typeof englishItemPatchSchema>;

/** 과제에 담은 문항 — 차례가 곧 푸는 차례다. 출제할 때의 판을 얼린다. */
export const ENGLISH_PICKED_ITEMS_MAX = 100;
export const englishPickedItemsSchema = z
  .array(englishItemRefSchema)
  .min(1)
  .max(ENGLISH_PICKED_ITEMS_MAX)
  .refine(
    (items) =>
      new Set(items.map(({ setId, itemId }) => `${setId}/${itemId}`)).size ===
      items.length,
    "같은 문항이 두 번 들어 있습니다.",
  );

/**
 * 주소
 *   GET   /api/english/items?query=…             → { data: EnglishItemPage }
 *   GET   /api/english/items/{code}              → { data: EnglishItemRow }
 *   PATCH /api/english/items/{code}              → { data: EnglishItemRow }
 */
export const englishItemPaths = {
  list: (query: EnglishItemQuery) =>
    `/api/english/items?query=${encodeURIComponent(JSON.stringify(query))}`,
  item: (code: string) => `/api/english/items/${encodeURIComponent(code)}`,
};
