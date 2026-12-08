// Storage shapes mirror the product lane's textbookConceptFormats.contract.ts.
import { createHash } from "node:crypto";
import { z } from "zod";
import {
  textbookHashSchema,
  textbookTextSchema,
} from "../../src/contracts/textbookPrimitives.contract";
import { canonicalBytes } from "../../src/lib/textbook/canonical";

export const sectionKeySchema = z
  .string()
  .regex(/^(?:[12]-\d+-\d+|\d{2}-\d{2})$/);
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
const blockId = z.string().min(1);
const block = { blockId, ...common };
const lines = z.array(text).min(1);
const uncovered = z
  .array(z.strictObject({ id: bankId, reason: text }))
  .optional();
const review = z.strictObject({
  sectionKey: sectionKeySchema,
  sectionSha256: textbookHashSchema,
  verdict: text,
  notes: z.string(),
});

const turn = z.strictObject({
  turnId: z.int().positive(),
  kind: z.enum(["speech", "board"]),
  role,
  expression,
  purpose,
  ...common,
  markdown: text,
});
const lectureBlock = z.discriminatedUnion("kind", [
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
const bookBlock = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("head"),
    ...block,
    n: z.int().positive(),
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
    n: z.int().min(2).max(100),
  }),
]);
export const formats = ["dialogue", "lecture", "book"] as const;
export type Format = (typeof formats)[number];
export const draftSchema = z.strictObject({
  dialogue: z.array(turn).min(1),
  lecture: z.array(lectureBlock).min(1),
  book: z.array(bookBlock).min(1),
  uncovered,
});
export type Draft = z.infer<typeof draftSchema>;
export type BookBlock = z.infer<typeof bookBlock>;
export type LectureBlock = z.infer<typeof lectureBlock>;

const section = { sectionSha256: textbookHashSchema, uncovered };
export const dialogueFileSchema = z.strictObject({
  sections: z.record(
    sectionKeySchema,
    z.strictObject({ ...section, turns: draftSchema.shape.dialogue }),
  ),
});
export const lectureFileSchema = z.strictObject({
  sections: z.record(
    sectionKeySchema,
    z.strictObject({ ...section, blocks: draftSchema.shape.lecture }),
  ),
});
export const bookFileSchema = z.strictObject({
  sections: z.record(
    sectionKeySchema,
    z.strictObject({ ...section, blocks: draftSchema.shape.book }),
  ),
});

const character = z.string().regex(/^(teacher|student)-[fm][1-5]$/);
const voiceMaps = {
  dialogue: z.record(z.string().regex(/^[1-9]\d*$/), text),
  lecture: z.record(blockId, text),
};
const stamp = {
  revision: z.int().positive(),
  promptSha256: textbookHashSchema,
};
export const voiceDraftSchema = z.strictObject({
  characterId: character,
  sectionSha256: textbookHashSchema,
  ...stamp,
  ...voiceMaps,
});
export const voiceFileSchema = z.strictObject({
  characterId: character,
  ...stamp,
  sections: z.record(
    sectionKeySchema,
    z.strictObject({ sectionSha256: textbookHashSchema, ...voiceMaps }),
  ),
});
export type VoiceDraft = z.infer<typeof voiceDraftSchema>;
export const reviewFileSchema = z.array(review);

export function sectionSha256(draft: Pick<Draft, Format>) {
  const { dialogue, lecture, book } = draft;
  return createHash("sha256")
    .update(canonicalBytes({ dialogue, lecture, book }))
    .digest("hex");
}
