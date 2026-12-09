import { z } from "zod";

/**
 * 사진 위 첨삭 한 개 (docs/planning/cb-scan-markup-plan-20261126.md §3.1 · §6).
 * 모델은 «말»만 낸다 — 자리는 코드가 정한다. 좌표 칸은 없다.
 */
const line = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .refine((s) => !/[\r\n]/.test(s), "첨삭은 한 줄입니다.");

export const SCAN_MARKUP_MAX_NOTES_PER_TARGET = 3;

export const scanMarkupNoteSchema = z.strictObject({
  targetId: z.string().min(1).max(240),
  slotId: z.string().min(1).max(240),
  /** wrong 틀린 말 · missing 빠진 근거 · example 예의 계산 실수 */
  kind: z.enum(["wrong", "missing", "example"]),
  /** 학생이 그 칸에 쓴 글에서 그대로 따온 부분 */
  quote: line(120).pipe(z.string().min(1)),
  /** 종이에 쓰는 말 */
  say: line(60).pipe(z.string().min(1)),
  /** 바른 계산·문장 — 교사 승인 화면에만 (D3). 없으면 빈 문자열 */
  fix: line(80),
});
export type ScanMarkupNote = z.infer<typeof scanMarkupNoteSchema>;

const mm = z.number().min(-10).max(310);
/** 사진 위 자리(A4 mm) — 코드가 펴진 사진에서 잰 것(penPlace.ts). 모델 좌표가 아니다. */
export const scanNotePlaceSchema = z.strictObject({
  /** 인용이 든 글줄 전체의 물결 밑줄 */
  underline: z.array(z.strictObject({ x0: mm, y0: mm, x1: mm, y1: mm })).max(8),
  /** 밑줄 끝의 빨간 원 번호 */
  badge: z.strictObject({ x: mm, y: mm }),
  /** 말을 쓸 빈자리 — 없으면 말은 결과 목록에만 */
  say: z
    .strictObject({
      x: mm,
      baseline: mm,
      width: z.number().min(0).max(220),
      /** 사진 기울기(mm/mm) — 글을 줄과 나란히 */
      slope: z.number().min(-0.1).max(0.1),
      /** 이 자리에 들어가는 가장 큰 글자(mm) */
      size: z.number().min(3).max(8),
    })
    .nullable(),
});
export type ScanNotePlace = z.infer<typeof scanNotePlaceSchema>;

export const SCAN_MARKUP_DROP_REASONS = [
  "malformed",
  "unknown-target",
  "not-model-graded",
  "label-not-marked",
  "slot-not-in-target",
  "direct-entry",
  "reading-not-read",
  "quote-not-found",
  "quote-not-unique",
  "duplicate",
  "too-many",
] as const;
export type ScanMarkupDropReason = (typeof SCAN_MARKUP_DROP_REASONS)[number];
export type ScanMarkupResult = {
  notes: ScanMarkupNote[];
  dropped: { index: number; reason: ScanMarkupDropReason; targetId?: string }[];
};

export type ScanMarkupEntry = { id: string; note: ScanMarkupNote };

const actionBase = {
  gradeId: z.uuid(),
  requestId: z.uuid(),
  sequence: z.number().int().nonnegative(),
};
export const scanMarkupActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ ...actionBase, action: z.literal("publish") }),
  z.strictObject({
    ...actionBase,
    action: z.literal("remove"),
    noteId: z.uuid(),
  }),
  z.strictObject({
    ...actionBase,
    action: z.literal("edit"),
    noteId: z.uuid(),
    ...scanMarkupNoteSchema.pick({ kind: true, say: true, fix: true }).shape,
  }),
]);
export type ScanMarkupAction = z.infer<typeof scanMarkupActionSchema>;

const publicNote = z.strictObject({
  id: z.uuid(),
  slotId: scanMarkupNoteSchema.shape.slotId,
  say: scanMarkupNoteSchema.shape.say,
  place: scanNotePlaceSchema.nullable().optional(),
});
const studentTarget = z.strictObject({
  gradeId: z.uuid(),
  notes: z.array(publicNote),
});
const teacherTarget = z.strictObject({
  gradeId: z.uuid(),
  sequence: z.number().int().nonnegative(),
  notes: z.array(
    scanMarkupNoteSchema.extend({
      id: z.uuid(),
      published: z.boolean(),
      place: scanNotePlaceSchema.nullable().optional(),
    }),
  ),
});
const markupTarget = z.union([studentTarget, teacherTarget]);
export const scanMarkupViewSchema = z.strictObject({
  targets: z.array(markupTarget),
});
export type ScanMarkupTarget = z.infer<typeof markupTarget>;
