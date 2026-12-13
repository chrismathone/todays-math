import { z } from "zod";
import { scanReadSchema } from "./conceptBlankScan.contract";
import { STUDIO_AI_IMAGE_BUDGET } from "@/lib/studio-ai/limits";
export const scanWrittenNameSchema = z
  .strictObject({
    text: z.string().max(120),
    status: scanReadSchema.shape.status,
  })
  .superRefine((v, ctx) => {
    if (
      (v.status === "read" && !v.text.trim()) ||
      (["blank", "unreadable"].includes(v.status) && v.text !== "")
    )
      ctx.addIssue({
        code: "custom",
        message: "이름과 판독 상태가 맞지 않습니다.",
      });
  });
export type ScanWrittenName = z.infer<typeof scanWrittenNameSchema>;
export const scanNameResultSchema = z.enum([
  "matched",
  "ambiguous",
  "none",
  "mismatch",
]);
export const scanNameMethodSchema = z.enum([
  "assigned-qr",
  "name-exact",
  "teacher-picked",
  "teacher-selected",
  "student-account",
]);
export const scanWrittenNameViewSchema = z.object({
  text: z.string(),
  status: scanReadSchema.shape.status,
  result: scanNameResultSchema,
  method: scanNameMethodSchema,
});
export const scanAssignStudentSchema = z.strictObject({
  studentId: z.uuid(),
  revision: z.number().int().nonnegative(),
});
export const scanNameCaptureInputSchema = z.strictObject({
  assignmentId: z.uuidv4().optional(),
  printedSheetId: z.uuid(),
  requestId: z.uuid(),
  imageDataUrl: z.string().min(1).max(STUDIO_AI_IMAGE_BUDGET),
});
export const scanNameCaptureActionSchema = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("choose"), studentId: z.uuid() }),
  z.strictObject({ action: z.literal("retry") }),
]);
export const scanNameCaptureViewSchema = z.strictObject({
  assignmentId: z.uuidv4().optional(),
  id: z.uuid(),
  printedSheetId: z.uuid(),
  submissionId: z.uuid().nullable(),
  job: z.enum(["reading", "waiting"]).nullable(),
  lastError: z.string().nullable(),
  writtenName: scanWrittenNameSchema.nullable(),
  result: scanNameResultSchema.nullable(),
  students: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      className: z.string(),
      candidate: z.boolean(),
      /** 읽은 이름과 한두 획 다른 명단 이름 — 위에 둘 뿐 자동 연결하지 않는다. */
      similar: z.boolean().optional(),
    }),
  ),
  /** 같은 이름이 없고 비슷한 이름이 꼭 하나일 때 권하는 학생. */
  suggestion: z
    .object({ id: z.uuid(), name: z.string(), className: z.string() })
    .nullable()
    .optional(),
  hasMoreStudents: z.boolean(),
});
export type ScanNameCaptureView = z.infer<typeof scanNameCaptureViewSchema>;
