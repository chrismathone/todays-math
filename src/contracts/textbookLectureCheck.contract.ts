import { z } from "zod";
import { normalizeYouTubeUrl } from "@/lib/concept/youtube";
import {
  textbookHashSchema,
  textbookIdSchema,
  textbookKeySchema,
  textbookTextSchema,
  textbookTitleSchema,
} from "./textbookPrimitives.contract";

const number = z.number().int().positive().max(100);
const lectureId = z
  .string()
  .max(100)
  .regex(/^m[123]-[a-z0-9-]+$/);
const material = {
  id: textbookIdSchema,
  sha256: textbookHashSchema,
  problemNumbers: z.array(number).nonempty().max(100),
  caption: z
    .strictObject({
      markdown: textbookTextSchema,
      problemNumbers: z.array(number).nonempty().max(100),
    })
    .optional(),
};
const cell = z.strictObject({
  markdown: textbookTextSchema,
  heading: z.boolean().optional(),
  rowSpan: number.optional(),
  colSpan: number.optional(),
});
const sharedMaterial = z.discriminatedUnion("kind", [
  z.strictObject({
    ...material,
    kind: z.enum(["instruction", "data"]),
    markdown: textbookTextSchema,
  }),
  z.strictObject({
    ...material,
    kind: z.literal("figure"),
    assetId: textbookIdSchema,
  }),
  z.strictObject({
    ...material,
    kind: z.literal("table"),
    rows: z.array(z.array(cell).nonempty().max(100)).nonempty().max(100),
  }),
]);
const asset = { assetId: textbookIdSchema, sha256: textbookHashSchema };
export const lectureVideoSchema = z.strictObject({
  conceptLectureId: z.uuid(),
  sourceJobId: z.string().min(1).max(120),
  videoUrl: z
    .string()
    .max(200)
    .refine(
      (url) => normalizeYouTubeUrl(url) === url,
      "등록된 유튜브 주소가 필요합니다.",
    ),
  title: z.string().min(1).max(200),
  seconds: z.number().int().positive(),
});

/** 칠판의 독립 발문과 자료만 보존한다. 그림 원문과 풀이 후보 판서는 교환하지 않는다. */
export const textbookLectureCheckSchema = z
  .strictObject({
    lectureId,
    unitCode: z.string().regex(/^J[123]\d{4}$/),
    editionRevision: textbookHashSchema,
    video: lectureVideoSchema,
    ordinal: number,
    displayNumber: z
      .string()
      .regex(/^\d+\.$/)
      .nullable(),
    prompt: textbookTextSchema.min(1),
    choices: z
      .array(
        z.strictObject({
          label: z.string().max(100).nullable(),
          markdown: textbookTextSchema,
          figureAssetId: textbookIdSchema.optional(),
        }),
      )
      .max(100),
    choicePresentation: z.enum(["inline", "box"]).optional(),
    sharedMaterialIds: z.array(textbookIdSchema).max(100),
    materials: z.array(sharedMaterial).max(100),
    solutionLayout: z.enum(["two-column", "full-width"]),
    answerKind: z.enum(["text", "figure"]),
    answerFigures: z
      .array(
        z.strictObject({
          ...asset,
          sourceWidthMm: z.number().positive().max(1000),
          widthPx: z.number().int().positive(),
          heightPx: z.number().int().positive(),
          altText: z.string().min(1).max(2000),
        }),
      )
      .max(100),
    teacherOverlay: z
      .strictObject({ ...asset, targetAssetId: textbookIdSchema })
      .optional(),
  })
  .superRefine((check, ctx) => {
    const reject = (message: string) =>
      ctx.addIssue({ code: "custom", message });
    if (
      check.displayNumber !== null &&
      check.displayNumber !== check.ordinal + "."
    )
      reject("강의의 표시 번호와 칠판 순번이 다릅니다.");
    if (
      (check.answerKind === "figure") !== !!check.answerFigures.length ||
      (check.teacherOverlay && !check.answerFigures.length)
    )
      reject("그림 답과 완성 그림의 짝을 확인하세요.");
    if (
      check.materials.length !== check.sharedMaterialIds.length ||
      new Set(check.sharedMaterialIds).size !== check.materials.length ||
      check.materials.some(
        (m, i) =>
          m.id !== check.sharedMaterialIds[i] ||
          !m.problemNumbers.includes(check.ordinal),
      )
    )
      reject("공통 자료의 번호와 참조 범위가 다릅니다.");
  });

/** 묶음 전체가 사라져도 발행에서 알 수 있게 차시별 기대값을 목차에 보존한다. */
export const textbookLecturePlanSchema = z
  .strictObject({
    unitId: z.uuid(),
    sectionKey: textbookKeySchema,
    title: textbookTitleSchema,
    lectureId,
    editionRevision: textbookHashSchema,
    questionCount: number,
    generalLimit: z.number().int().min(0).max(30),
    generalCount: z.number().int().min(0).max(30),
    pageFillCount: z.number().int().positive().max(2000).optional(),
  })
  .refine(
    (plan) => plan.generalCount <= plan.generalLimit,
    "일반 문항 수가 요청한 최대치를 넘었습니다.",
  );

export type TextbookLectureCheck = z.infer<typeof textbookLectureCheckSchema>;
export type TextbookLecturePlan = z.infer<typeof textbookLecturePlanSchema>;
export type LectureMaterial = TextbookLectureCheck["materials"][number];
