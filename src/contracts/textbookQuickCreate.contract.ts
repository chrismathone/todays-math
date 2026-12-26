import { z } from "zod";
import {
  textbookBookSummarySchema,
  textbookRequestSchema,
} from "./textbook.contract";
import { textbookTitleSchema } from "./textbookPrimitives.contract";
import {
  componentOrderIssue,
  normalizeComponentOrder,
  quickCreateComponentOrderSchema,
  textbookThemeSchema,
} from "./textbookQuickCreateLayout.contract";
import {
  textbookConceptFormatSchema,
  type TextbookConceptFormat,
} from "./textbookConceptFormats.contract";

const scopeFields = {
  schoolLevel: z.enum(["elementary", "middle", "high"]),
  grade: z.number().int().min(1).max(6),
  semester: z.union([z.literal(1), z.literal(2)]),
};
/** 고등은 과목이 곧 범위다. 고1 1학기 하나만 열고, 그것이 공통수학1이다. */
export const QUICK_CREATE_HIGH_COURSE = "공통수학1";
export const QUICK_CREATE_SCOPE_MESSAGE =
  "자동 교재는 초3~초6, 중1~중3, 공통수학1을 지원합니다.";
function supportedScope(value: {
  schoolLevel: string;
  grade: number;
  semester: number;
}) {
  if (value.schoolLevel === "high")
    return value.grade === 1 && value.semester === 1;
  return value.schoolLevel === "elementary"
    ? value.grade >= 3 && value.grade <= 6
    : value.grade <= 3;
}
/** 단원 표의 학년 이름. 고등은 과목 이름이 학년 칸에 있다. */
export function quickCreateGradeLabel(scope: {
  schoolLevel: "elementary" | "middle" | "high";
  grade: number;
}): string {
  if (scope.schoolLevel === "high") return QUICK_CREATE_HIGH_COURSE;
  return `${scope.schoolLevel === "elementary" ? "초" : "중"}${scope.grade}`;
}
/** 화면 · 표지에 쓰는 범위 이름. 과목은 학기를 덧붙이지 않는다. */
export function quickCreateScopeLabel(scope: {
  schoolLevel: "elementary" | "middle" | "high";
  grade: number;
  semester: number;
}): string {
  const label = quickCreateGradeLabel(scope);
  return scope.schoolLevel === "high"
    ? label
    : `${label} ${scope.semester}학기`;
}
export const quickCreateScopeSchema = z
  .strictObject(scopeFields)
  .refine(supportedScope, {
    path: ["grade"],
    message: QUICK_CREATE_SCOPE_MESSAGE,
  });
export const quickCreateDifficultySchema = z.enum([
  "basic",
  "standard",
  "challenge",
]);
export const DEFAULT_QUICK_CREATE_COMPONENTS = {
  unitIntro: true,
  dialogue: true,
  concepts: true,
  termRecall: true,
  clozeRecall: true,
  sentenceRecall: true,
  practice: true,
  workedExamples: false,
  review: false,
  assessment: false,
  written: false,
  rest: false,
  cover: true,
  learningGuide: false,
  learningPlan: false,
  questionLog: false,
  preparation: false,
  errorCheck: false,
  tableOfContents: false,
  dialogueCheck: false,
  conceptStudy: false,
  conceptBlankTest: false,
  basicCheck: false,
  explainActivity: false,
  conceptMap: false,
  reasoning: false,
  conceptIndex: false,
  typeIndex: false,
} as const;
export const RECOMMENDED_QUICK_CREATE_COMPONENTS = {
  ...DEFAULT_QUICK_CREATE_COMPONENTS,
  workedExamples: true,
  learningGuide: true,
  tableOfContents: true,
  conceptStudy: true,
  termRecall: false,
} as const;
export function minimumQuickCreateProblemCount(components: {
  practice: boolean;
  workedExamples: boolean;
  review: boolean;
  assessment: boolean;
  written: boolean;
  basicCheck: boolean;
  reasoning: boolean;
}): number {
  return Math.max(
    1,
    [
      components.practice,
      components.workedExamples,
      components.review,
      components.assessment,
      components.written,
      components.basicCheck,
      components.reasoning,
    ].filter(Boolean).length + Number(components.workedExamples),
  );
}
export const quickCreateComponentsSchema = z.strictObject({
  unitIntro: z.boolean(),
  dialogue: z.boolean(),
  concepts: z.boolean(),
  termRecall: z.boolean(),
  clozeRecall: z.boolean(),
  sentenceRecall: z.boolean(),
  practice: z.boolean(),
  workedExamples: z.boolean().default(false),
  review: z.boolean(),
  assessment: z.boolean(),
  written: z.boolean(),
  rest: z.boolean().default(false),
  cover: z.boolean().default(true),
  learningGuide: z.boolean().default(false),
  learningPlan: z.boolean().default(false),
  questionLog: z.boolean().default(false),
  preparation: z.boolean().default(false),
  errorCheck: z.boolean().default(false),
  tableOfContents: z.boolean().default(false),
  dialogueCheck: z.boolean().default(false),
  conceptStudy: z.boolean().default(false),
  conceptBlankTest: z.boolean().default(false),
  basicCheck: z.boolean().default(false),
  explainActivity: z.boolean().default(false),
  conceptMap: z.boolean().default(false),
  reasoning: z.boolean().default(false),
  conceptIndex: z.boolean().default(false),
  typeIndex: z.boolean().default(false),
});
export const quickCreateCastSchema = z
  .strictObject({
    teacherId: z.string().regex(/^teacher-[fm][1-5]$/),
    student1Id: z.string().regex(/^student-[fm][1-5]$/),
    student2Id: z.string().regex(/^student-[fm][1-5]$/),
  })
  .refine((cast) => cast.student1Id !== cast.student2Id, {
    path: ["student2Id"],
    message: "두 학생은 서로 다른 인물을 선택하세요.",
  });
const quickCreateRequestBase = textbookRequestSchema.extend({
  ...scopeFields,
  startUnitId: z.uuid(),
  endUnitId: z.uuid(),
  difficulty: quickCreateDifficultySchema,
  /** Target maximum per curriculum section, shared between enabled problem components. */
  problemCountPerUnit: z.number().int().min(1).max(30),
  includeConcepts: z.boolean(),
  /** 구성 확인 화면의 차례(묶음 안에서만). 없으면 지금 조립 순서. */
  componentOrder: quickCreateComponentOrderSchema.optional(),
  /** 칸 여섯의 지면 색 — 교재 설정에 저장한다. 없으면 지금 색. */
  theme: textbookThemeSchema.optional(),
  insertLectureQr: z.boolean().optional(),
  /**
   * 일일테스트 연계(원장님 2026-12-26) — 차시마다 미리 만든 일일테스트의 다섯 유형을 교재 문항에 담고,
   * 시험지 문항(네 회차 · 같은 문항의 다른 형식)은 뺀다. 끌 때는 칸을 싣지 않는다(옛 요청 해시 그대로).
   */
  linkDailyTests: z.boolean().optional(),
  title: textbookTitleSchema
    .transform((title) => title.trim())
    .refine((title) => title.length > 0)
    .optional(),
  components: quickCreateComponentsSchema.optional(),
});
const formattedQuickCreateRequest = z
  .discriminatedUnion("conceptFormat", [
    quickCreateRequestBase.extend({
      conceptFormat: z.literal("dialogue"),
      cast: quickCreateCastSchema.optional(),
    }),
    quickCreateRequestBase.extend({
      conceptFormat: z.literal("lecture"),
      cast: quickCreateCastSchema,
    }),
    quickCreateRequestBase.extend({
      conceptFormat: z.literal("book"),
      cast: z.unknown().optional(),
    }),
  ])
  .transform((input) => {
    if (input.conceptFormat !== "book") return input;
    const book: Omit<typeof input, "cast"> & { cast?: never } = {
      ...input,
      cast: undefined,
    };
    delete book.cast;
    return book;
  })
  .refine(supportedScope, {
    path: ["grade"],
    message: QUICK_CREATE_SCOPE_MESSAGE,
  })
  .superRefine((input, ctx) => {
    const components = effectiveQuickCreateComponents(input);
    // 개념 백지 뒤의 강의 QR 도 개념 원고가 있어야 놓인다.
    if (
      input.schoolLevel === "high" &&
      (input.insertLectureQr ||
        input.conceptFormat !== "dialogue" ||
        QUICK_CREATE_HIGH_UNAVAILABLE.some((key) => components[key]))
    )
      ctx.addIssue({
        code: "custom",
        path: ["components"],
        message:
          "공통수학1은 개념 원고와 대표예제 짝이 아직 없어 문제 구성만 담을 수 있습니다. 준비 중인 구성을 꺼 주세요.",
      });
    const orderIssue =
      input.componentOrder &&
      componentOrderIssue(
        normalizeComponentOrder(input.componentOrder),
        components,
      );
    if (orderIssue)
      ctx.addIssue({
        code: "custom",
        path: ["componentOrder", "section"],
        message: orderIssue,
      });
    if (
      !Object.entries(components).some(
        ([key, enabled]) => key !== "cover" && enabled,
      )
    )
      ctx.addIssue({
        code: "custom",
        path: ["components"],
        message: "교재 구성요소를 하나 이상 선택하세요.",
      });
    if (components.workedExamples && input.problemCountPerUnit < 2)
      ctx.addIssue({
        code: "custom",
        path: ["problemCountPerUnit"],
        message:
          "대표예제와 확인문제는 한 쌍이므로 문항 수를 2개 이상 선택하세요.",
      });
    else if (
      minimumQuickCreateProblemCount(components) > input.problemCountPerUnit
    )
      ctx.addIssue({
        code: "custom",
        path: ["problemCountPerUnit"],
        message:
          "선택한 문제 활동마다 최소 1문항이 필요하며 대표예제와 확인문제는 2문항으로 셉니다.",
      });
  });
export const quickCreateInputSchema = z.preprocess((value) => {
  if (
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    (!("conceptFormat" in value) || value.conceptFormat === undefined)
  ) {
    return { ...value, conceptFormat: "dialogue" };
  }
  return value;
}, formattedQuickCreateRequest);
/**
 * 개념 은행 · 단원 도입 · 쉬어가기 원고에서 오는 구성. 원고는 초3~중3에만 있어 공통수학1에서는 담지 않는다.
 * 대표예제 짝도 담지 않는다 — 고등 유형 하나에는 풀이 구조가 여럿이라 «같은 방법으로 연습하기»를 보장할 수 없다.
 * 켠 채로 보내면 빈 지면을 만드는 대신 거절한다.
 */
export const QUICK_CREATE_HIGH_UNAVAILABLE = [
  "unitIntro",
  "dialogue",
  "concepts",
  "termRecall",
  "clozeRecall",
  "sentenceRecall",
  "preparation",
  "errorCheck",
  "dialogueCheck",
  "conceptStudy",
  "conceptBlankTest",
  "explainActivity",
  "conceptMap",
  "conceptIndex",
  "rest",
  "workedExamples",
] as const satisfies readonly (keyof QuickCreateComponents)[];
/** 그 학교급에서 담을 수 있는 구성만 남긴다. 초 · 중은 그대로다. */
export function availableQuickCreateComponents(
  schoolLevel: "elementary" | "middle" | "high",
  components: QuickCreateComponents,
): QuickCreateComponents {
  if (schoolLevel !== "high") return components;
  const result = { ...components };
  for (const key of QUICK_CREATE_HIGH_UNAVAILABLE) result[key] = false;
  return result;
}
export type QuickCreateComponents = z.infer<typeof quickCreateComponentsSchema>;
export type QuickCreateCast = z.infer<typeof quickCreateCastSchema>;
export type QuickCreateScope = z.infer<typeof quickCreateScopeSchema>;
export type QuickCreateInput = z.input<typeof quickCreateRequestBase> & {
  conceptFormat?: TextbookConceptFormat;
  cast?: QuickCreateCast;
};
export function effectiveQuickCreateComponents(input: {
  includeConcepts: boolean;
  components?: Partial<QuickCreateComponents>;
}): QuickCreateComponents {
  const result = { ...DEFAULT_QUICK_CREATE_COMPONENTS, ...input.components };
  if (!input.includeConcepts) {
    result.dialogue = false;
    result.concepts = false;
    result.termRecall = false;
    result.clozeRecall = false;
    result.sentenceRecall = false;
    result.preparation = false;
    result.errorCheck = false;
    result.dialogueCheck = false;
    result.conceptStudy = false;
    result.conceptBlankTest = false;
    result.basicCheck = false;
    result.explainActivity = false;
    result.conceptMap = false;
    result.conceptIndex = false;
  }
  return result;
}

/** The new UI sends its explicit selections; old API callers keep includeConcepts semantics. */
export function quickCreateSelectionInput(components: QuickCreateComponents) {
  const conceptActivities: (keyof QuickCreateComponents)[] = [
    "dialogue",
    "concepts",
    "termRecall",
    "clozeRecall",
    "sentenceRecall",
    "preparation",
    "errorCheck",
    "dialogueCheck",
    "conceptStudy",
    "conceptBlankTest",
    "basicCheck",
    "explainActivity",
    "conceptMap",
    "conceptIndex",
  ];
  return {
    components,
    includeConcepts: conceptActivities.some((key) => components[key]),
  };
}
export const quickCreateCatalogSchema = z.strictObject({
  writerReady: z.boolean().optional(),
  units: z
    .array(
      z.strictObject({
        id: z.uuid(),
        chapter: z.string().min(1).max(100),
        section: z.string().min(1).max(100),
        label: z.string().min(1).max(300),
        problemCount: z.number().int().nonnegative(),
        conceptCount: z.number().int().nonnegative(),
        /**
         * 난이도마다 서로 다른 유형의 수. 한 소단원에는 유형마다 한 문항만 담으므로, 유형이 적은 과목은
         * 문항 수만 보이면 담을 수 있는 양을 크게 읽는다. 지금은 공통수학1만 보낸다.
         */
        families: z
          .strictObject({
            basic: z.number().int().nonnegative(),
            standard: z.number().int().nonnegative(),
            challenge: z.number().int().nonnegative(),
          })
          .optional(),
        /** Bank eligibility counts; actual printable counts may be lower if figures are missing. */
        availability: z
          .strictObject({
            basic: z.strictObject({
              total: z.number().int().nonnegative(),
              written: z.number().int().nonnegative(),
            }),
            standard: z.strictObject({
              total: z.number().int().nonnegative(),
              written: z.number().int().nonnegative(),
            }),
            challenge: z.strictObject({
              total: z.number().int().nonnegative(),
              written: z.number().int().nonnegative(),
            }),
          })
          .optional(),
      }),
    )
    .max(500),
});
export const quickCreateResultSchema = z.strictObject({
  book: textbookBookSummarySchema,
  conceptFormat: textbookConceptFormatSchema.default("dialogue"),
  problemCount: z.number().int().nonnegative(),
  conceptCount: z.number().int().nonnegative(),
  warnings: z.array(z.string().min(1).max(2000)).max(1000),
});
export type QuickCreateCatalog = z.infer<typeof quickCreateCatalogSchema>;
export type QuickCreateResult = z.infer<typeof quickCreateResultSchema>;
