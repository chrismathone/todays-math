import { z } from "zod";
import {
  CONCEPT_BLANK_FORMS,
  CONCEPT_BLANK_LEVELS,
  sectionKeySchema,
} from "./conceptBlank.contract";
import {
  SCAN_REVIEW_CAUSE_CODES,
  scanGradeLabelSchema,
  scanTargetSchema,
} from "./conceptBlankScan.contract";

export const CONCEPT_BLANK_RECORDS_VERSION = 1;
export const eywaConceptBlankRecordDateSchema = z.iso
  .date()
  .refine((date) => !date.startsWith("0000-"));

const count = z.number().int().nonnegative();
const positive = z.number().int().positive();
const sha256 = z.string().regex(/^[0-9a-f]{64}$/);
const timestamp = z.iso.datetime({ precision: 3 });
const submissionTarget = z.strictObject({
  targetId: scanTargetSchema.shape.id,
  page: positive,
  questionNumber: positive,
  form: z.enum(CONCEPT_BLANK_FORMS),
  targetKind: scanTargetSchema.shape.kind,
  section: sectionKeySchema.nullable(),
  conceptId: z.string().nullable(),
  classificationBasis: z.enum(["frozen", "legacy-bank", "unconfirmed"]),
  level: z.enum(CONCEPT_BLANK_LEVELS).nullable(),
  levelBasis: z.enum(["frozen", "picked", "unknown"]),
  label: scanGradeLabelSchema,
  origin: z.enum(["rule", "model", "teacher"]),
  sequence: positive,
  gradedAt: timestamp,
  reviewCause: z.array(
    z.strictObject({
      code: z.enum(SCAN_REVIEW_CAUSE_CODES),
      slotNumbers: z.array(positive),
    }),
  ),
});

const submissionRow = z.strictObject({
  submissionId: z.uuid(),
  sourceStudentId: z.uuid(),
  sourceClassId: z.uuid().nullable(),
  studentLinkMethod: z.literal("assigned-qr").optional(),
  classBasis: z.enum(["single", "local", "ambiguous", "none"]),
  submittedAt: timestamp,
  firstPublishedAt: timestamp,
  sheetCode: z.string().nullable(),
  targets: z.array(submissionTarget),
});
const feed = {
  schemaVersion: z.literal(CONCEPT_BLANK_RECORDS_VERSION),
  bindingId: z.uuid(),
};
const day = {
  date: eywaConceptBlankRecordDateSchema,
  count,
  sha256,
};

export const eywaConceptBlankRecordsDaysSchema = z.strictObject({
  ...feed,
  from: eywaConceptBlankRecordDateSchema,
  to: eywaConceptBlankRecordDateSchema,
  days: z.array(z.strictObject(day)),
});
export const eywaConceptBlankRecordDaySchema = z.strictObject({
  ...feed,
  ...day,
  rows: z.array(submissionRow),
});

export type EywaConceptBlankRecordsDays = z.infer<
  typeof eywaConceptBlankRecordsDaysSchema
>;
export type EywaConceptBlankRecordDay = z.infer<
  typeof eywaConceptBlankRecordDaySchema
>;
export type EywaConceptBlankRecordRow = z.infer<typeof submissionRow>;
export type EywaConceptBlankRecordTarget = z.infer<typeof submissionTarget>;
