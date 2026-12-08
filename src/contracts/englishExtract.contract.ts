/**
 * 오늘 영어 «문제 추출» 계약 (2026-12-07 · 원장님 «수학하고 같은 디자인하면되잖아»).
 *
 * 화면은 수학 «문제 추출»(`StudioView`) 그대로다. 영어에서 달라지는 것은 셋이다.
 *  ⑴ ② 잘라내기 — 쪽마다 단과 글줄을 찾아 여백에 L1… / R1… 번호표를 찍어 보내고, 모델은 영역마다
 *     [첫 글줄, 끝 글줄] 번호표를 답한다. 영역은 «문항»(번호 줄부터 마지막 보기까지)과 «같이 쓰는 머리»
 *     ([3~4] 발문 줄 · 공통 지문 · 서술형 ※ 안내) 두 종류다. 서버가 번호표를 글줄 사이 경계의 상자로 바꾼다.
 *  ⑵ 묶기 — 한 문항이 단 · 쪽을 넘으면 조각이 여럿이다. 시험지 전체를 읽는 차례로 훑어 문항 하나 =
 *     머리 조각 + 본문 조각들로 묶는다(`src/lib/english/extract/assemble.ts` — 화면이 부르는 순수 함수).
 *  ⑶ ③ 읽기 — 머리는 한 번만, 문항은 본문 조각만 읽어 칸(발문 · 배점 · 지문 · 각주 · 보기 …)으로 받는다.
 *
 * 좌표는 수학 page-ocr 과 같은 축이다: 쪽 전체의 왼쪽 위 (0,0) · 오른쪽 아래 (1000,1000).
 * 시험대 기록: 메모리 «영어 문제 추출 기준 시험지» · `.qa-artifacts/english-extract-bench-20261207/`.
 */
import { z } from "zod";

const coordinate = z.number().finite().min(0).max(1000);
export const englishExtractBoxSchema = z
  .strictObject({
    left: coordinate,
    top: coordinate,
    width: coordinate.positive(),
    height: coordinate.positive(),
  })
  .refine(
    (box) => box.left + box.width <= 1000.5 && box.top + box.height <= 1000.5,
    { message: "영역이 쪽 밖으로 나갔습니다." },
  );
export type EnglishExtractBox = z.infer<typeof englishExtractBoxSchema>;

/** 인쇄된 문항 이름 — "5" · "서술형 1". 이어지는 영역에서 모델이 번호를 모르면 "". */
const label = z.string().trim().max(20);
const imageDataUrl = z
  .string()
  .regex(/^data:image\/(png|jpeg|webp);base64,/, "쪽 그림이 아닙니다.");
const shortText = z.string().max(300);

// ─── ② 쪽 잘라내기: POST /api/english/extract/page ───────────────────────────
export const englishExtractPageRequestSchema = z.strictObject({
  /** 화면이 그린 쪽 그림(돌림까지 반영) — 수학 page-ocr 과 같은 그림. */
  imageDataUrl,
  /** 원본 파일 이름(학년 판별 근거) — 수학과 같다. */
  sourceName: z.string().max(255).nullable(),
});
export type EnglishExtractPageRequest = z.infer<
  typeof englishExtractPageRequestSchema
>;

export const englishExtractRegionSchema = z.strictObject({
  kind: z.enum(["question", "group"]),
  /** question: 인쇄된 이름("5" · "서술형 1"), 이어지는데 모르면 "". group: "". */
  label,
  /** group: 이 머리가 걸리는 첫 문항 · 마지막 문항의 이름. 범위가 안 인쇄됐으면 to = null. question: 둘 다 null. */
  from: label.nullable(),
  to: label.nullable(),
  /** 단 맨 위에서 앞 단(앞 쪽)의 문항 · 공통 지문을 이어 가는 영역. */
  continues: z.boolean(),
  box: englishExtractBoxSchema,
  /** 모델이 답한 글줄 번호표 [첫, 끝]. null 이면 번호표가 맞지 않아 모델의 대략 상자를 글줄에 맞췄다. */
  lines: z.tuple([z.string().max(8), z.string().max(8)]).nullable(),
  /** 안전장치가 영역 끝에 더 붙인 글줄 수(모델이 보기 ①~⑤ 를 떨군 자리). 0 이 보통이다. */
  attachedLines: z.number().int().min(0).max(200),
  /**
   * question 안의 도표 · 그림 상자(쪽 0~1000 · 영역 상자 안으로 자른 것) — 화면은 수학처럼 «내부 도형»으로 두고 ③ 에서
   * 도형 엔진으로 다시 그린다(2026-12-08). 없으면 칸이 없다 — 이 칸을 넣기 전의 응답 · 저장본도 그대로 읽힌다.
   */
  figures: z.array(englishExtractBoxSchema).max(8).optional(),
});
export type EnglishExtractRegion = z.infer<typeof englishExtractRegionSchema>;

export const englishExtractPageResponseSchema = z.strictObject({
  /** 읽는 차례(왼쪽 단 위→아래, 오른쪽 단 위→아래). */
  regions: z.array(englishExtractRegionSchema).max(80),
  /** 찾은 단 수. */
  columns: z.number().int().min(1).max(2),
  /** 수학 page-ocr 과 같은 학년 판별. */
  detectedGrade: z
    .strictObject({
      grade: z.string().max(4),
      confidence: z.enum(["high", "medium", "low"]),
      evidence: shortText,
    })
    .nullable(),
  warnings: z.array(shortText).max(20),
  /**
   * 쪽이 180도 뒤집혀 스캔됐다(2026-12-08 — 수학 «문제 추출»의 거꾸로 스캔된 쪽 자동 회전을 영어에도). 화면은 수학처럼 그
   * 결과를 넣지 않고 쪽을 한 번만 돌려 다시 인식한다(`useStudioAi`). 서버는 true 일 때만 싣는다 — 이 칸을 모르는 옛 화면의
   * 엄격한 계약도 뒤집히지 않은 쪽의 응답은 그대로 읽는다.
   */
  upsideDown: z.boolean().optional(),
});
export type EnglishExtractPageResponse = z.infer<
  typeof englishExtractPageResponseSchema
>;

// ─── ③ 읽기: POST /api/english/extract/read ─────────────────────────────────
export const englishExtractReadRequestSchema = z.strictObject({
  /** 조각을 위에서 아래로 이어 붙인 그림(조각 사이 흰 띠 24px — 화면의 미리보기와 같은 그림). */
  imageDataUrl,
  kind: z.enum(["group", "question"]),
  /** question 의 이름(지시문에 넣는다). group 은 null. */
  label: label.nullable(),
});
export type EnglishExtractReadRequest = z.infer<
  typeof englishExtractReadRequestSchema
>;

const field = z.string().max(20_000);
const notes = z.array(z.string().max(500)).max(30);
const warnings = z.array(shortText).max(20);

/** 같이 쓰는 머리의 칸. */
export const englishExtractGroupFieldsSchema = z.strictObject({
  /** [n~m] 발문 줄 또는 ※ 안내 줄(인쇄된 그대로). */
  instruction: field,
  /** 공통 지문. 없으면 "". */
  passage: field,
  /** 각주 — 별표 묶음마다 하나("*foothold 발판, 기반"). */
  notes,
  warnings,
});
export type EnglishExtractGroupFields = z.infer<
  typeof englishExtractGroupFieldsSchema
>;

/**
 * 문항 본문의 칸. 지면 차례: 발문 → 주어진 문장(given) → 도표 → 지문 → 각주 → 〈보기〉·〈조건〉 상자(boxes) → 보기 ①~⑤ → 답 줄.
 * 글 안의 표기: 밑줄 `<u>…</u>` · 빈칸 `_____` · 이름 붙은 빈칸 `(A)_____` · 빈 괄호 `(   )` ·
 * 대괄호 고르기 `[x/y]` · 문단 머리 `(A) …` · 문단 사이 빈 줄 · 대화는 말하는 이마다 줄바꿈.
 * 서버가 결정적 표기 맞춤(곧은 따옴표 · … · 줄표 · ①뒤 붙임 · *각주)을 거친 뒤 낸다.
 */
export const englishExtractQuestionFieldsSchema = z.strictObject({
  /** 번호 뒤의 한국어 발문(번호 · 배점 빼고). */
  prompt: field,
  /** 배점([2.7점] → 2.7). 없으면 null. */
  points: z.number().min(0).max(100).nullable(),
  /** 상자 속 주어진 문장 · 요약문. */
  given: field,
  passage: field,
  notes,
  /** 보기 ①~⑤(번호 빼고). 표 보기는 칸을 " … " 로 잇는다. 없으면 []. */
  options: z.array(z.string().max(2_000)).max(10),
  /** 표 보기의 머리줄 ["(A)","(B)"]. 없으면 null. */
  optionHeader: z.array(z.string().max(20)).max(6).nullable(),
  /** 도표 · 그림의 제목과 한 줄 설명(그림은 잘라 둔 그대로 쓴다). 없으면 null. */
  figure: z.string().max(500).nullable(),
  /**
   * 이름이 인쇄된 상자 — 〈보기〉 · 〈조건〉(2026-12-08 원장님 «보기가 제대로 구현 안됨. 수학의 보기 구현 참고» · «조건도»).
   * label 은 꺾쇠 없이 이름만(«보기» · «조건»), text 는 상자 속 글 — 항목(1. · (a) …)마다 줄바꿈. 지면 · 카드는 수학 〈보기〉 상자
   * (`BoxQuoteCard`)로 그린다. 자리는 지문 · 각주 뒤, 보기 ①~⑤ · 답 줄 앞. 이름 없는 상자(주어진 문장 · 요약문)는 `given`.
   * 칸이 없을 수 있다 — 이 칸을 넣기 전의 읽기 · 저장본.
   */
  boxes: z
    .array(z.strictObject({ label: z.string().max(20), text: field }))
    .max(6)
    .optional(),
  /**
   * 답을 써 넣는 줄(서술형) — 인쇄 줄마다 하나: «➡ You _____.» · «1) _____» · «Q: …?» · «A: _____». 지면은 빈칸을 줄 끝까지
   * 긋는다(원장님 «You 뒤에 밑줄이 길어야 하는데 짧게 끝남 · 시험지와 비슷한 길이로»). 배점은 뺀다. 칸이 없을 수 있다.
   */
  answerLines: z.array(z.string().max(2_000)).max(20).optional(),
  warnings,
});
export type EnglishExtractQuestionFields = z.infer<
  typeof englishExtractQuestionFieldsSchema
>;
export type EnglishExtractBoxField = NonNullable<
  EnglishExtractQuestionFields["boxes"]
>[number];

export const englishExtractReadResponseSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("group"),
    fields: englishExtractGroupFieldsSchema,
  }),
  z.strictObject({
    kind: z.literal("question"),
    fields: englishExtractQuestionFieldsSchema,
  }),
]);
export type EnglishExtractReadResponse = z.infer<
  typeof englishExtractReadResponseSchema
>;

// ─── ③ 해설: POST /api/english/extract/solution ─────────────────────────────
/*
 * 원장님 2026-12-08 «영어도 전체 해설 생성할 수 있게» · «일반적인 문제지의 지문 해설처럼 같은 구조와 형식으로».
 * 정답은 늘 AI 가 푼다(정답표 입력 길은 없다). 해설지의 칸은 정답 → [해석] → [해설] → [오답 풀이] → [어휘] — 구문 칸은 없다.
 * 배점 · 부분점수 · 채점 기준은 만들지 않는다. 장문 [n~m] 의 공통 지문 해석 · 어휘는 머리마다 한 번(`kind: "group"`).
 * 자료는 ③ 에서 읽은 칸이다. 그림은 도표 문항만 같이 보낸다(`imageDataUrl` — 본문 조각을 이어 붙인 한 장).
 */

/** 낱말 · 어구와 그 뜻 — 해설지의 «[어휘]» 한 짝. */
export const englishExtractVocabularySchema = z.strictObject({
  term: z.string().max(120),
  meaning: z.string().max(200),
});
export type EnglishExtractVocabulary = z.infer<
  typeof englishExtractVocabularySchema
>;

/** 오답 풀이 한 줄 — 정답이 아닌 보기의 번호(«①»)와 틀린 까닭 한 구절. */
export const englishExtractDistractorSchema = z.strictObject({
  mark: z.string().max(4),
  reason: z.string().max(500),
});
export type EnglishExtractDistractor = z.infer<
  typeof englishExtractDistractorSchema
>;

/** 문항 하나의 해설. */
export const englishExtractSolutionSchema = z.strictObject({
  /** 객관식은 원문자(«③» · 정답 둘이면 «②, ④»), 서술형은 모범 답안(인정 답안은 « / »). 못 정하면 «?». */
  answer: z.string().max(3_000),
  /** 유형명 한 줄(«글의 목적 파악» · «어법상 틀린 것 찾기») — 데이터에만 둔다. 지면 · 카드에는 내지 않는다. */
  kind: z.string().max(40),
  /** 이 문항 지문의 전문 해석(문장 차례). 지문이 공통 지문(머리)에만 있으면 "" — 머리 해석은 머리마다 한 번. */
  translation: z.string().max(12_000),
  /** 해설 — 해라체 «~이다» 2~5문장, 끝은 «… 가장 적절한 것은 ③이다.» */
  explanation: z.string().max(6_000),
  /** 지문 속 근거 — 이어진 한두 문장을 글자 그대로(코드가 지문에서 찾는다). 근거가 지문 밖이면 []. */
  evidence: z.array(z.string().max(2_000)).max(3),
  /** 오답 풀이 — 객관식 · 밑줄 번호 문항만, 정답이 아닌 보기마다 한 구절. 서술형은 []. */
  distractors: z.array(englishExtractDistractorSchema).max(10),
  /** 어휘 — 각주에 이미 있는 것은 뺀다. */
  vocabulary: z.array(englishExtractVocabularySchema).max(40),
  /** 모델이 적은 «판독 확인 필요» · 정답을 못 정한 까닭과 서버의 결정적 검사(막지 않는다). */
  warnings,
});
export type EnglishExtractSolution = z.infer<
  typeof englishExtractSolutionSchema
>;

/** 같이 쓰는 머리(공통 지문) 하나의 해석 · 어휘 — 묶음 첫 문항 앞에 한 번. */
export const englishExtractHeadSolutionSchema = z.strictObject({
  translation: z.string().max(20_000),
  vocabulary: z.array(englishExtractVocabularySchema).max(40),
  warnings,
});
export type EnglishExtractHeadSolution = z.infer<
  typeof englishExtractHeadSolutionSchema
>;

/** 학년(«고1») — 크롭의 학년 칸 그대로. */
const grade = z.string().max(10);
const sourceName = z.string().max(255).nullable();

export const englishExtractSolutionRequestSchema = z.discriminatedUnion(
  "kind",
  [
    z.strictObject({
      kind: z.literal("group"),
      /** 머리 이름표(«[3~4]») — 지시문에 넣는다. */
      label: z.string().max(40),
      grade,
      sourceName,
      head: englishExtractGroupFieldsSchema,
      /** 이 머리를 쓰는 문항의 읽은 칸 — 해석을 정답 차례 · «(→ 바른 말)» 로 쓰려면 문항을 풀어 봐야 한다. */
      questions: z
        .array(
          z.strictObject({
            label,
            fields: englishExtractQuestionFieldsSchema,
          }),
        )
        .max(10),
    }),
    z.strictObject({
      kind: z.literal("question"),
      label,
      grade,
      sourceName,
      question: englishExtractQuestionFieldsSchema,
      /** 이 문항에 붙은 머리의 읽은 칸(차례대로). */
      heads: z.array(englishExtractGroupFieldsSchema).max(6),
      /** 도표 문항만 — 본문 조각을 이어 붙인 한 장(읽은 글에는 도표의 수치가 없다). 다른 문항은 보내지 않는다. */
      imageDataUrl: imageDataUrl.optional(),
    }),
  ],
);
export type EnglishExtractSolutionRequest = z.infer<
  typeof englishExtractSolutionRequestSchema
>;

export const englishExtractSolutionResponseSchema = z.discriminatedUnion(
  "kind",
  [
    z.strictObject({
      kind: z.literal("group"),
      solution: englishExtractHeadSolutionSchema,
    }),
    z.strictObject({
      kind: z.literal("question"),
      solution: englishExtractSolutionSchema,
    }),
  ],
);
export type EnglishExtractSolutionResponse = z.infer<
  typeof englishExtractSolutionResponseSchema
>;

// ─── 묶기(화면 안의 순수 함수 — `assembleEnglishExam`) ─────────────────────────
/** 쪽 하나의 잘라내기 결과. pageKey 는 화면이 정한다(수학 `studioPageKey` — 원본 id + 쪽). */
export interface EnglishExtractPageRegions {
  pageKey: string;
  regions: readonly EnglishExtractRegion[];
}
/** 문항 · 머리를 이루는 조각 하나. */
export interface EnglishExtractPart {
  pageKey: string;
  box: EnglishExtractBox;
  role: "group" | "own";
}
/** 같이 쓰는 머리 — 읽기는 이 단위로 한 번. */
export interface EnglishExtractGroup {
  /** 첫 조각의 «쪽 열쇠 #영역 차례» — 같은 시험지 안에서 유일하다. */
  key: string;
  from: string | null;
  to: string | null;
  parts: EnglishExtractPart[];
}
export interface EnglishExtractQuestion {
  /** 첫 본문 조각의 «쪽 열쇠 #영역 차례». */
  key: string;
  /** "5" · "서술형 1" · ""(이어지는 조각만 있고 번호를 모름). */
  label: string;
  /** 이 문항에 붙는 머리들(차례대로). 화면의 이어 붙인 한 장 = 머리 조각들 + 본문 조각들. */
  groupKeys: string[];
  /** 본문 조각(차례대로). */
  parts: EnglishExtractPart[];
}
export interface EnglishExtractExam {
  groups: EnglishExtractGroup[];
  questions: EnglishExtractQuestion[];
}
