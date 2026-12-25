/**
 * 오늘 영어 «시험지 만들기» — 지문 문항 은행에서 문항을 골라 엮는 시험지(2026-12-26 원장님 «수학처럼»).
 *
 * 문항 하나의 이름은 «지문 번호 : 판 : 지문 안의 번호»다. 판은 고치지 않으므로(`reading-bank/store.ts`) 이 셋만 저장해도 언제든
 * 골랐을 때의 글 그대로 다시 그린다. 지문은 응답에 한 번씩만 싣고 문항은 지문을 가리킨다.
 *
 * 범위는 학년 × 유형이다. «장문»은 한 지문에 여러 문항이 달린 묶음([1~3])이다.
 */
import { z } from "zod";

import { dataResponseSchema, uuidSchema } from "./common.contract";
import { ENGLISH_ITEM_DIFFICULTY_LABELS } from "./englishItem.contract";
import {
  ENGLISH_BANK_TYPES,
  type EnglishBankType,
} from "./englishReadingBank.contract";
import { readingBankUnitSchema } from "@/lib/english/reading-bank/unit";

export const ENGLISH_BANK_SHEET_PATHS = {
  scopes: "/api/english/questions/bank/scopes",
  candidates: "/api/english/questions/bank/candidates",
  compose: "/api/english/questions/bank/compose",
  resolve: "/api/english/questions/bank/resolve",
} as const;

/** 한 시험지의 문항 상한 — 수학과 같다 */
export const ENGLISH_BANK_SHEET_MAX = 100;
/** «최근 출제 빼기»의 날 수 — 수학과 같다(D-20) */
export const ENGLISH_BANK_RECENT_DAYS = 14;
/** 이 시험지의 저장본이라는 표지(`payload.builder`) — 저장된 세트로 만든 시험지(`englishExam`)와 가른다 */
export const ENGLISH_BANK_SHEET_BUILDER = "englishBankExam";
/** 요청 본문의 상한 — 문항 백 개의 이름을 두 번(뺄 문항 · 뺄 지문) 실어도 남는다 */
export const ENGLISH_BANK_SHEET_BODY_MAX_BYTES = 64 * 1024;

export const ENGLISH_BANK_SHEET_GRADES = [
  "중1",
  "중2",
  "중3",
  "고1",
  "고2",
  "고3",
] as const;
export type EnglishBankSheetGrade = (typeof ENGLISH_BANK_SHEET_GRADES)[number];
export const ENGLISH_BANK_SHEET_TIERS = Object.values(
  ENGLISH_ITEM_DIFFICULTY_LABELS,
);
export type EnglishBankSheetTier = (typeof ENGLISH_BANK_SHEET_TIERS)[number];

export const ENGLISH_BANK_SET_SCOPE = "장문";
/** 범위의 둘째 단계 — 시험지에서 묶이는 갈래 */
export const ENGLISH_BANK_SCOPE_GROUPS = [
  ["중심 내용", ["목적", "요지", "주제", "제목", "요약문"]],
  [
    "세부 내용",
    ["내용 일치", "도표", "지칭 추론", "심경", "답할 수 없는 질문"],
  ],
  [
    "추론 · 글의 흐름",
    ["빈칸 추론", "함축 의미", "무관한 문장", "글의 순서", "문장 삽입"],
  ],
  ["어법 · 어휘", ["어법", "어휘", "영영풀이"]],
  ["대화", ["대화·상황 표현"]],
  ["서술형", ["어형 바꾸기", "단어 배열", "조건 영작", "요약문 완성"]],
  ["한 지문 여러 문항", [ENGLISH_BANK_SET_SCOPE]],
] as const satisfies readonly (readonly [
  string,
  readonly (EnglishBankType | typeof ENGLISH_BANK_SET_SCOPE)[],
])[];
export type EnglishBankScopeType =
  EnglishBankType | typeof ENGLISH_BANK_SET_SCOPE;

export const bankScopeId = (grade: string, type: EnglishBankScopeType) =>
  `${grade}:${type}`;
/** `고1:어법` → 학년과 유형. 우리 범위가 아니면 null */
export function bankScopeOf(
  id: string,
): { grade: EnglishBankSheetGrade; type: EnglishBankScopeType } | null {
  const [grade, type, ...rest] = id.split(":");
  const known: readonly string[] = [
    ...ENGLISH_BANK_TYPES,
    ENGLISH_BANK_SET_SCOPE,
  ];
  return !rest.length &&
    (ENGLISH_BANK_SHEET_GRADES as readonly string[]).includes(grade ?? "") &&
    known.includes(type ?? "")
    ? {
        grade: grade as EnglishBankSheetGrade,
        type: type as EnglishBankScopeType,
      }
    : null;
}

/** 답안 형식 — 수학의 세 칸 그대로. 낱말로 답하면 단답형, 문장으로 답하면 서술형 */
export const bankFormatOf = (type: EnglishBankType) =>
  type === "어형 바꾸기" || type === "요약문 완성"
    ? "단답형"
    : type === "단어 배열" || type === "조건 영작"
      ? "서술형"
      : "객관식";
export type EnglishBankSheetFormat = ReturnType<typeof bankFormatOf>;

// ─── 문항의 이름 ───────────────────────────────────────────────────────────
export const englishBankSheetRefSchema = z.strictObject({
  unitId: uuidSchema.transform((id) => id.toLowerCase()),
  version: z.number().int().min(1).max(1_000_000),
  q: z.number().int().min(1).max(8),
});
export type EnglishBankSheetRef = z.infer<typeof englishBankSheetRefSchema>;
export const bankSheetKey = ({ unitId, version, q }: EnglishBankSheetRef) =>
  `${unitId}:${version}:${q}`;
export function bankSheetRef(key: string): EnglishBankSheetRef {
  const [unitId, version, q] = key.split(":");
  return englishBankSheetRefSchema.parse({
    unitId,
    version: Number(version),
    q: Number(q),
  });
}

// ─── 응답 ─────────────────────────────────────────────────────────────────
export const englishBankSheetItemSchema = englishBankSheetRefSchema.extend({
  /** 이 문항을 뽑은 범위 — 장문이면 «고1:장문» */
  scopeId: z.string().refine((id) => bankScopeOf(id) !== null),
  /** 장문 후보 — 담으면 그 지문의 문항을 전부 담는다 */
  whole: z.boolean().optional(),
});
export type EnglishBankSheetItem = z.infer<typeof englishBankSheetItemSchema>;
export const englishBankSheetUnitSchema = z.strictObject({
  id: uuidSchema,
  version: z.number().int().min(1),
  /** 이 판이 지금 판인가, 고친 판이 나왔나, 은행에서 거뒀나 */
  state: z.enum(["current", "updated", "retired"]),
  /** 문항 번호 → 문항 코드(«ER21-BRQX»). 문항 표에서 빠진 문항은 없다 */
  codes: z.record(z.string().regex(/^[1-8]$/), z.string().max(20)),
  unit: readingBankUnitSchema,
});
export type EnglishBankSheetUnit = z.infer<typeof englishBankSheetUnitSchema>;
const itemsShape = {
  items: z.array(englishBankSheetItemSchema).max(200),
  units: z.array(englishBankSheetUnitSchema).max(200),
};
export const englishBankSheetItemsResponseSchema = dataResponseSchema(
  z.strictObject({
    ...itemsShape,
    /** 후보의 전체 수 */
    total: z.number().int().min(0).optional(),
    /** 구성하며 채우지 못한 것 */
    notes: z.array(z.string().max(300)).max(20).optional(),
  }),
);
export type EnglishBankSheetItems = z.infer<
  typeof englishBankSheetItemsResponseSchema
>["data"];
export const englishBankSheetScopesResponseSchema = dataResponseSchema(
  z.strictObject({
    items: z
      .array(
        z.strictObject({
          id: z.string().refine((id) => bankScopeOf(id) !== null),
          count: z.number().int().min(0),
        }),
      )
      .max(300),
  }),
);

// ─── 요청 ─────────────────────────────────────────────────────────────────
const scopeId = z
  .string()
  .max(40)
  .refine((id) => bankScopeOf(id) !== null, "없는 출제 범위입니다.");
const refs = z.array(englishBankSheetRefSchema).max(ENGLISH_BANK_SHEET_MAX * 2);
/** 최근 만든 시험지 · 낸 과제의 지문을 뺀다. `sheetId` 는 지금 시험지 — 자기 자신은 최근 것으로 치지 않는다 */
const recentShape = {
  recent: z.boolean().default(false),
  sheetId: z.string().max(100).nullable().default(null),
};
export const englishBankSheetScopesQuerySchema = z.strictObject(recentShape);
export type EnglishBankSheetScopesQuery = z.infer<
  typeof englishBankSheetScopesQuerySchema
>;
export const englishBankSheetCandidatesSchema = z.strictObject({
  scopeIds: z.array(scopeId).min(1).max(200),
  difficulty: z.enum(ENGLISH_BANK_SHEET_TIERS).nullable().default(null),
  query: z.string().trim().max(200).default(""),
  page: z.number().int().min(1).max(10_000).default(1),
  pageSize: z.number().int().min(1).max(100).default(10),
  exclude: refs.default([]),
  /** 이 문항들과 같은 글은 빼고 */
  excludePassagesOf: refs.default([]),
  /** 이 문항과 같은 글의 다른 문항만 — 범위는 보지 않는다 */
  samePassageAs: englishBankSheetRefSchema.nullable().default(null),
  ...recentShape,
});
export type EnglishBankSheetCandidates = z.infer<
  typeof englishBankSheetCandidatesSchema
>;
const intent = <K extends string>(keys: readonly [K, ...K[]]) =>
  z.partialRecord(
    z.enum(keys),
    z.number().int().min(0).max(ENGLISH_BANK_SHEET_MAX),
  );
export const englishBankSheetComposeSchema = z
  .strictObject({
    allocations: z
      .array(
        z.strictObject({
          scopeId,
          count: z.number().int().min(1).max(ENGLISH_BANK_SHEET_MAX),
        }),
      )
      .min(1)
      .max(ENGLISH_BANK_SHEET_MAX),
    difficulty: intent(["하", "중", "상"]).default({}),
    formats: intent(["객관식", "단답형", "서술형"]).default({}),
    /** 남긴 문항 — 이 문항과 같은 글은 새로 뽑지 않는다 */
    exclude: refs.default([]),
    ...recentShape,
  })
  .refine(
    ({ allocations }) =>
      allocations.reduce((sum, { count }) => sum + count, 0) <=
        ENGLISH_BANK_SHEET_MAX &&
      new Set(allocations.map((row) => row.scopeId)).size ===
        allocations.length,
    `최대 ${ENGLISH_BANK_SHEET_MAX}문항이며 같은 범위는 한 번만 지정할 수 있습니다.`,
  );
export type EnglishBankSheetCompose = z.infer<
  typeof englishBankSheetComposeSchema
>;
export const englishBankSheetResolveSchema = z.strictObject({
  items: z
    .array(englishBankSheetRefSchema)
    .min(1)
    // 장문을 통째로 담느라 상한을 조금 넘긴 시험지도 다시 열려야 한다
    .max(ENGLISH_BANK_SHEET_MAX + 10),
  /** 저장한 판이 아니라 지금 판으로 — «고친 판으로 바꾸기» */
  current: z.boolean().default(false),
});
export type EnglishBankSheetResolve = z.infer<
  typeof englishBankSheetResolveSchema
>;
