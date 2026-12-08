// Storage shapes mirror the product lane's textbookConceptFormats.contract.ts.
import { createHash } from "node:crypto";
import { z } from "zod";
import {
  textbookConceptFigureIdSchema as figureRef,
  textbookConceptFigureRequestsSchema,
  textbookConceptFigureSizes as figureSizes,
} from "../../src/contracts/textbookConceptFormats.contract";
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
/**
 * 그림 — 도형 엔진(문제 추출과 같은 `scripts/figure/render_spec.py`)이 그린다.
 * 집필자는 `request`(무엇을 그릴지)와 `alt`만 쓰고, Codex가 `spec`
 * (FigureSpec v2 · `graph-1` · `elem-1`)을 채운다. 세 형식이 같은 그림을 `id`로 함께 쓴다.
 * 스펙의 권장 폭은 small 240, medium 340, wide 480 엔진 단위다.
 */
export { figureSizes };
const figureEntry = z.strictObject({
  id: figureRef,
  size: z.enum(figureSizes),
  request: text,
  alt: text,
  spec: z.record(z.string(), z.unknown()).optional(),
});
export type FigureEntry = z.infer<typeof figureEntry>;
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
  figure: figureRef.optional(),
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
  z.strictObject({
    kind: z.literal("board"),
    ...block,
    markdown: text,
    figure: figureRef.optional(),
  }),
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
  z.strictObject({
    kind: z.literal("figure"),
    ...block,
    ref: figureRef,
    caption: text.optional(),
  }),
]);
export const formats = ["dialogue", "lecture", "book"] as const;
export type Format = (typeof formats)[number];
export const draftSchema = z.strictObject({
  dialogue: z.array(turn).min(1),
  lecture: z.array(lectureBlock).min(1),
  book: z.array(bookBlock).min(1),
  figures: z.array(figureEntry).optional(),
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
    z.strictObject({
      ...section,
      blocks: draftSchema.shape.book,
      // The drawing request is authoring metadata and remains part of the draft hash.
      figureRequests: textbookConceptFigureRequestsSchema.optional(),
    }),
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

export function sectionSha256(
  draft: Pick<Draft, Format> & Partial<Pick<Draft, "figures">>,
) {
  const { dialogue, lecture, book, figures } = draft;
  // 그림이 없는 원고는 그림 칸이 생기기 전과 같은 지문을 낸다(저장된 판정 · 말씨 유지).
  const content = figures?.length
    ? { dialogue, lecture, book, figures }
    : { dialogue, lecture, book };
  return createHash("sha256").update(canonicalBytes(content)).digest("hex");
}
