import { z } from "zod";
import { uuidSchema, isoDateTimeSchema } from "./common.contract";
import {
  classExamReportSchema,
  studentExamReportSchema,
} from "./examReport.contract";
import { EXAM_REPORT_NOTE_LIMIT } from "@/lib/examReport/settings";
import { normalizeExamReportNote } from "@/lib/examReport/v2Note";

export const examReportStyleSchema = z.enum(["H1", "letter", "grid", "ledger"]);
export type ExamReportStyle = z.infer<typeof examReportStyleSchema>;

export const examReportOptionsSchema = z.strictObject({
  /** M1은 기존 저장값·확정 PDF 지문 호환용. 새 선택·출력은 S1 요약만 쓴다. */
  /** V2 = 요약 한 장 + 뒷장(성적표 v2 · Wire A · Hi-fi H1-a · 2026-12-09). */
  format: z.enum(["S1", "M1", "V2"]).default("S1"),
  /** 생략은 H1. 구성(format)과 독립적인 지면 모양이다. */
  style: examReportStyleSchema.optional(),
  wrongQuestions: z.boolean().default(true),
  retries: z.boolean().default(true),
  teacherNote: z.boolean().default(true),
  classAverage: z.boolean().default(false),
  /** v2 의 4쪽 «틀린 문항 다시 보기». 생략 = 꺼짐 — 칸이 없던 저장값 · 확정 지문을 바꾸지 않는다. */
  wrongReplay: z.boolean().optional(),
});
export type ExamReportOptions = z.infer<typeof examReportOptionsSchema>;

/** 기본 양식은 기존 JSON 모양을 유지해 설정·확정 보관본의 지문을 바꾸지 않는다. */
export function examReportOptionsForStorage({
  style,
  wrongReplay,
  ...options
}: ExamReportOptions): ExamReportOptions {
  // 다시 보기는 v2 에서 켰을 때만 남긴다 — 꺼짐 · 다른 구성은 칸이 없던 저장값과 같은 지문이다.
  const replay =
    options.format === "V2" && wrongReplay === true
      ? { wrongReplay: true }
      : {};
  return style && style !== "H1"
    ? { ...options, ...replay, style }
    : { ...options, ...replay };
}

export const examReportWorkflowStatusSchema = z.enum([
  "none",
  "draft",
  "confirmed",
  "stale",
  "absent",
  "ungraded",
  "incomplete",
]);
const revision = z.number().int().nonnegative();
const digest = z.string().regex(/^[a-f0-9]{64}$/);
/** 줄바꿈(\r\n · \r → \n) · NFC 를 맞춰 저장한다 — 화면 미리보기와 서버 PDF 가 같은 글을 그린다. */
const note = z
  .string()
  .max(EXAM_REPORT_NOTE_LIMIT)
  .transform(normalizeExamReportNote);
export const examReportNoteInputSchema = z.strictObject({
  expectedRevision: revision,
  teacherNote: note,
});
export const examReportConfirmInputSchema = z.strictObject({
  expectedRevision: revision,
  teacherNote: note.optional(),
});
export const examReportSettingsInputSchema = z.strictObject({
  expectedOptionsDigest: digest,
  options: examReportOptionsSchema.extend({
    format: z.enum(["S1", "V2"]).default("S1"),
  }),
});
export const examReportPrintInputSchema = z.strictObject({
  scope: z.enum(["confirmed", "all"]).default("confirmed"),
  kind: z.enum(["students", "class"]).default("students"),
});
export const examReportSummarySchema = z.strictObject({
  student: studentExamReportSchema.shape.student,
  gradingStatus: studentExamReportSchema.shape.status,
  score: studentExamReportSchema.shape.score,
  wrongCount: z.number().int().nonnegative(),
  teacherNote: z.string(),
  revision,
  status: examReportWorkflowStatusSchema,
  confirmedAt: isoDateTimeSchema.nullable(),
});
export const examReportStudentResponseSchema = z.strictObject({
  data: z.strictObject({
    report: studentExamReportSchema,
    summary: examReportSummarySchema,
    options: examReportOptionsSchema,
    classComparison: z
      .strictObject({
        averageScore: z.number().nonnegative().nullable(),
        gradedCount: z.number().int().nonnegative(),
      })
      .nullable(),
  }),
});
export const examReportListResponseSchema = z.strictObject({
  data: z.strictObject({
    classReport: classExamReportSchema,
    options: examReportOptionsSchema,
    optionsDigest: digest,
    students: z.array(examReportSummarySchema),
  }),
});
export const examReportRouteParamsSchema = z.strictObject({
  testId: uuidSchema,
});
export const examReportStudentParamsSchema = examReportRouteParamsSchema.extend(
  { studentId: uuidSchema },
);
export type ExamReportSummary = z.infer<typeof examReportSummarySchema>;
export type ExamReportList = z.infer<
  typeof examReportListResponseSchema
>["data"];
export type ExamReportStudent = z.infer<
  typeof examReportStudentResponseSchema
>["data"];
