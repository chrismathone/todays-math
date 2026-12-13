import { z } from "zod";
import { conceptBlankSelectionSchema } from "./conceptBlank.contract";

export const scanIssueInputSchema = z.strictObject({
  requestId: z.uuid(),
  selection: conceptBlankSelectionSchema,
});
export const scanIssueResponseSchema = z.strictObject({
  data: z.strictObject({ id: z.uuid() }),
});

const slotId = z.string().min(1).max(240);
const coordinate = z.number().finite().nonnegative();
export const scanBoxSchema = z.strictObject({
  x: coordinate,
  y: coordinate,
  width: z.number().finite().positive(),
  height: z.number().finite().positive(),
});
export const SCAN_MARKER_IDS = ["tl", "tr", "br", "bl"] as const;
/** 한 문항을 인쇄한 자리 — `box` 는 문항 전체, `number` 는 번호 글자의 상자. */
export const scanLayoutQuestionSchema = z.strictObject({
  questionId: slotId,
  box: scanBoxSchema,
  number: scanBoxSchema.optional(),
});
export const scanLayoutPageSchema = z
  .strictObject({
    part: z.enum(["student", "key"]),
    number: z.number().int().positive(),
    /** Physical millimetres, measured after the exact fonts and final QR/marks have loaded. */
    width: z.literal(210),
    height: z.literal(297),
    markers: z
      .array(
        z.strictObject({
          id: z.enum(SCAN_MARKER_IDS),
          x: coordinate,
          y: coordinate,
        }),
      )
      .length(4)
      // 채점표 쪽은 촬영 대상이 아니라 QR · 표식이 없다(원장님 2026-11-25). 옛 발행 행의 채점표에는 있다.
      .optional(),
    qr: scanBoxSchema.optional(),
    /** 여분 첫 쪽에서 손글씨를 남기고 반을 가릴 때의 위치 */
    classBox: scanBoxSchema.optional(),
    slots: z.array(z.strictObject({ slotId, box: scanBoxSchema })).max(8000),
    /**
     * 문항마다 인쇄한 자리 — 사진 위 ○·△·× 를 문항 번호 위에 쓴다(원장님 2026-12-04 «문항위에다가»).
     * `number` 는 번호 글자의 상자. 2026-12-04 전에 발행한 행에는 없을 수 있다(읽는 쪽이 먼저 나간다).
     */
    questions: z.array(scanLayoutQuestionSchema).max(2000).optional(),
  })
  .superRefine((page, ctx) => {
    const contained = (box: z.infer<typeof scanBoxSchema>) =>
      box.x + box.width <= page.width + 0.001 &&
      box.y + box.height <= page.height + 0.001;
    if (
      page.part === "student" &&
      (page.qr === undefined || page.markers === undefined)
    ) {
      ctx.addIssue({
        code: "custom",
        message: "학생지 쪽에는 QR · 모서리 표식이 있어야 합니다.",
      });
      return;
    }
    if (
      (page.qr && !contained(page.qr)) ||
      (page.classBox && !contained(page.classBox)) ||
      page.slots.some((s) => !contained(s.box)) ||
      page.questions?.some(
        (q) => !contained(q.box) || (q.number && !contained(q.number)),
      )
    )
      ctx.addIssue({
        code: "custom",
        message: "답 칸 또는 QR이 지면 밖입니다.",
      });
    const markers = page.markers;
    if (
      markers &&
      (markers.some(
        (m, i) =>
          m.id !== SCAN_MARKER_IDS[i] ||
          m.x >= page.width ||
          m.y >= page.height,
      ) ||
        new Set(markers.map((m) => `${m.x}:${m.y}`)).size !== 4 ||
        markers[0].x >= markers[1].x ||
        markers[3].x >= markers[2].x ||
        markers[0].y >= markers[3].y ||
        markers[1].y >= markers[2].y)
    )
      ctx.addIssue({
        code: "custom",
        message: "모서리 표식의 위치·차례가 맞지 않습니다.",
      });
    if (
      new Set(page.slots.map((s) => s.slotId)).size !== page.slots.length ||
      (page.part === "key" && page.slots.length > 0) ||
      (page.part === "student" && page.slots.length === 0)
    )
      ctx.addIssue({
        code: "custom",
        message: "답 칸의 몫·id가 맞지 않습니다.",
      });
  });
export const scanIssuedLayoutSchema = z
  .strictObject({
    // 학생별 발행은 부별 참조가 필수다. 이 표지가 없는 예전 지면은 p 주소를 그대로 쓴다.
    printBatchId: z.uuid().optional(),
    version: z.literal(1),
    pages: z.array(scanLayoutPageSchema).min(1).max(4000),
  })
  .superRefine((layout, ctx) => {
    for (const part of ["student", "key"] as const) {
      if (
        layout.pages
          .filter((p) => p.part === part)
          .some((p, i) => p.number !== i + 1)
      )
        ctx.addIssue({
          code: "custom",
          message: "발행 지면의 쪽 차례가 맞지 않습니다.",
        });
    }
  });
export const scanPaperArtifactSchema = z.strictObject({
  version: z.literal(1),
  // Additive reader: legacy immutable rows keep embedded faces and their original hash.
  fontFingerprint: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  publicationKey: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
  css: z.string().min(1).max(16_000_000),
  pages: z
    .array(
      z.strictObject({
        part: z.enum(["student", "key"]),
        number: z.number().int().positive(),
        html: z.string().min(1).max(2_000_000),
      }),
    )
    .min(1)
    .max(4000),
});
const qrPage = z.number().int().positive().max(2000);
export const scanQrSchema = z.union([
  z.strictObject({
    printedSheetId: z.uuid(),
    page: qrPage,
    part: z.enum(["student", "key"]),
  }),
  z.strictObject({
    assignmentId: z.uuidv4(),
    page: qrPage,
    part: z.literal("student"),
  }),
]);
/**
 * 번호 자리를 재기 전(2026-12-04 20:09 전)에 발행한 지면의 문항 자리 — 곁 표 `concept_blank_printed_sheet_spot.pages`.
 * 발행 지면은 고칠 수 없어 저장된 HTML 을 다시 재어 한 번 적는다(원장님 2026-12-04 «지금 첨삭도 해줄 수 있음 해줘»).
 */
export const scanSheetSpotPagesSchema = z
  .array(
    z.strictObject({
      number: z.number().int().positive(),
      questions: z.array(scanLayoutQuestionSchema).max(2000),
    }),
  )
  .max(4000);
export type ScanBox = z.infer<typeof scanBoxSchema>;
export type ScanLayoutPage = z.infer<typeof scanLayoutPageSchema>;
export type ScanIssuedLayout = z.infer<typeof scanIssuedLayoutSchema>;
export type ScanPaperArtifact = z.infer<typeof scanPaperArtifactSchema>;
export type ScanQr = z.infer<typeof scanQrSchema>;
