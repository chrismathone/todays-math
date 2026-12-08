import { z } from "zod";
import {
  textbookHashSchema,
  textbookTextSchema,
} from "./textbookPrimitives.contract";

export const textbookConceptFormatSchema = z.enum([
  "dialogue",
  "lecture",
  "book",
]);
export type TextbookConceptFormat = z.infer<typeof textbookConceptFormatSchema>;
export const textbookConceptFormatGradeSchema = z.enum([
  "e3",
  "e4",
  "e5",
  "e6",
  "m1",
  "m2",
  "m3",
]);
export type TextbookConceptFormatGrade = z.infer<
  typeof textbookConceptFormatGradeSchema
>;

const sectionKey = z.string().regex(/^(?:[12]-\d+-\d+|\d{2}-\d{2})$/);
const role = z.enum(["teacher", "student1", "student2"]);
const expression = z.enum(["neutral", "question", "thinking", "aha"]);
const purpose = z.enum([
  "opening",
  "explanation",
  "example",
  "misconception",
  "correction",
  "check-question",
  "check-answer",
]);
const text = textbookTextSchema
  .min(1)
  .refine((value) => !!value.trim(), "빈 문장");
const bankId = z.string().min(1);
const common = { lessonTitle: text, covers: z.array(bankId) };
const block = { blockId: z.string().min(1), ...common };
const lines = z.array(text).min(1);

export const textbookConceptTurnSchema = z.strictObject({
  turnId: z.number().int().positive(),
  kind: z.enum(["speech", "board"]),
  role,
  expression,
  purpose,
  ...common,
  markdown: text,
});
export const textbookLectureBlockSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("say"),
    ...block,
    role,
    expression,
    markdown: text,
    purpose: purpose.optional(),
  }),
  z.strictObject({ kind: z.literal("math"), ...block, lines }),
  z.strictObject({ kind: z.literal("steps"), ...block, items: lines }),
  z.strictObject({ kind: z.literal("board"), ...block, markdown: text }),
]);
export const textbookBookBlockSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("head"),
    ...block,
    n: z.number().int().positive(),
    title: text,
  }),
  z.strictObject({ kind: z.literal("text"), ...block, markdown: text }),
  z.strictObject({ kind: z.literal("box"), ...block, lines }),
  z.strictObject({ kind: z.literal("note"), ...block, markdown: text }),
  z.strictObject({ kind: z.literal("see"), ...block, markdown: text }),
  z.strictObject({ kind: z.literal("steps"), ...block, items: lines }),
  z.strictObject({
    kind: z.literal("example"),
    ...block,
    label: text,
    problem: text,
    solution: text,
  }),
  z.strictObject({
    kind: z.literal("sieve"),
    ...block,
    n: z.number().int().min(2).max(100),
  }),
]);
const section = {
  sectionSha256: textbookHashSchema,
  uncovered: z.array(z.strictObject({ id: bankId, reason: text })).optional(),
};
export const textbookConceptDialogueFileSchema = z.strictObject({
  sections: z.record(
    sectionKey,
    z.strictObject({
      ...section,
      turns: z.array(textbookConceptTurnSchema).min(1),
    }),
  ),
});
export const textbookConceptLectureFileSchema = z.strictObject({
  sections: z.record(
    sectionKey,
    z.strictObject({
      ...section,
      blocks: z.array(textbookLectureBlockSchema).min(1),
    }),
  ),
});
export const textbookConceptBookFileSchema = z.strictObject({
  sections: z.record(
    sectionKey,
    z.strictObject({
      ...section,
      blocks: z.array(textbookBookBlockSchema).min(1),
    }),
  ),
});
export const textbookConceptVoiceFileSchema = z.strictObject({
  characterId: z.string().regex(/^(teacher|student)-[fm][1-5]$/),
  revision: z.number().int().positive(),
  promptSha256: textbookHashSchema,
  sections: z.record(
    sectionKey,
    z.strictObject({
      sectionSha256: textbookHashSchema,
      dialogue: z.record(z.string().regex(/^[1-9]\d*$/), text),
      lecture: z.record(z.string().min(1), text),
    }),
  ),
});

export type TextbookConceptTurn = z.infer<typeof textbookConceptTurnSchema>;
export type TextbookLectureBlock = z.infer<typeof textbookLectureBlockSchema>;
export type TextbookBookBlock = z.infer<typeof textbookBookBlockSchema>;
