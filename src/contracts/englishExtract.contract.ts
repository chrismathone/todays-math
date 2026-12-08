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
 * 문항 본문의 칸. 글 안의 표기: 밑줄 `<u>…</u>` · 빈칸 `_____` · 이름 붙은 빈칸 `(A)_____` · 빈 괄호 `(   )` ·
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
  warnings,
});
export type EnglishExtractQuestionFields = z.infer<
  typeof englishExtractQuestionFieldsSchema
>;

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
