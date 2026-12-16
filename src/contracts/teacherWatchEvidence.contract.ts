import { z } from "zod";
import {
  isoDateSchema,
  isoDateTimeSchema,
  uuidSchema,
} from "./common.contract";

const count = z.number().int().nonnegative();
const percent = count.max(100);
const revision = z.strictObject({
  id: uuidSchema,
  number: count.positive(),
  durationMs: count.positive(),
});
const segment = z
  .strictObject({
    kind: z.enum(["confirmed", "unverified", "other"]),
    startMs: count,
    endMs: count.positive(),
  })
  .refine(({ startMs, endMs }) => endMs > startMs);
const timeline = z
  .array(segment)
  .min(1)
  .refine((segments) =>
    segments.every(
      (entry, i) => entry.startMs === (segments[i - 1]?.endMs ?? 0),
    ),
  );
const measures = {
  coveredMs: count,
  unverifiedMs: count,
  playMs: count,
  percent,
  startedAt: isoDateTimeSchema.nullable(),
  lastWatchedAt: isoDateTimeSchema.nullable(),
  completedAt: isoDateTimeSchema.nullable(),
};

const student = z.strictObject({
  studentId: uuidSchema,
  name: z.string(),
  status: z.enum([
    "no-record",
    "legacy-only",
    "previous-complete",
    "previous-only",
    "partial",
    "late",
    "on-time",
    "complete-undetermined",
  ]),
  deadlineStatus: z.enum([
    "before",
    "overdue",
    "on-time",
    "late",
    "undetermined",
  ]),
  current: z
    .strictObject({ ...measures, timeline: timeline.nullable() })
    .nullable(),
  previous: z.array(z.strictObject({ ...measures, revision })),
  legacy: z
    .strictObject({
      maxSeconds: count,
      percent,
      displayedComplete: z.boolean(),
      savedAt: isoDateTimeSchema,
    })
    .nullable(),
});

const lecture = z.strictObject({
  id: uuidSchema,
  title: z.string(),
  published: z.boolean(),
  revision: revision.nullable(),
  counts: z.strictObject({ withoutCurrent: count, followUp: count }),
  students: z.array(student),
});
const lesson = z.strictObject({
  progressId: uuidSchema,
  unitId: uuidSchema,
  title: z.string(),
  recordedDate: isoDateSchema,
  deadline: z
    .strictObject({
      date: isoDateSchema,
      source: z.enum(["plan", "next-progress"]),
      sourceId: uuidSchema,
    })
    .nullable(),
  withoutCurrent: count.nullable(),
  lectures: z.array(lecture),
});
const evidence = z.strictObject({
  classId: uuidSchema,
  className: z.string(),
  asOf: isoDateTimeSchema,
  today: isoDateSchema,
  studentCount: count,
  lessons: z.array(lesson).max(6),
});

export const teacherWatchEvidenceQuerySchema = z.strictObject({
  classId: uuidSchema,
});
export const teacherWatchEvidenceResponseSchema = z.strictObject({
  data: evidence,
});
export type TeacherWatchEvidence = z.infer<typeof evidence>;
export type TeacherWatchLesson = z.infer<typeof lesson>;
export type TeacherWatchLecture = z.infer<typeof lecture>;
export type TeacherWatchStudent = z.infer<typeof student>;
export type TeacherWatchSegment = z.infer<typeof segment>;
