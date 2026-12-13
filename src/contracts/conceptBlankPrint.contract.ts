import { scanRecordRowSchema } from "./conceptBlankScanRecords.contract";
import { z } from "zod";
import { conceptBlankSelectionSchema } from "./conceptBlank.contract";
const digest = z.string().regex(/^[a-f0-9]{64}$/);
const person = z.strictObject({ id: z.uuid(), name: z.string().min(1) });
const group = person.extend({ grade: z.string() });
export const printSetupSchema = z.discriminatedUnion("enabled", [
  z.strictObject({ enabled: z.literal(false) }),
  z.strictObject({ enabled: z.literal(true), classes: z.array(group) }),
]);
export const printRosterSchema = z.strictObject({
  group,
  students: z.array(person),
  rosterDigest: digest,
});
export type PrintRoster = z.infer<typeof printRosterSchema>;
export const conceptBlankPrintInputSchema = z
  .strictObject({
    requestId: z.uuidv4(),
    classId: z.uuid(),
    rosterDigest: digest,
    previewDigest: digest,
    studentIds: z
      .array(z.uuid())
      .min(1)
      .max(500)
      .refine(
        (ids) => new Set(ids.map((s) => s.toLowerCase())).size === ids.length,
      ),
    all: z.boolean(),
    selection: conceptBlankSelectionSchema,
    spareCount: z.number().int().min(0).max(99),
    printName: z.boolean(),
    variants: z.boolean(),
  })
  .refine((v) => !v.variants || !v.selection.pick);
export type ConceptBlankPrintInput = z.infer<
  typeof conceptBlankPrintInputSchema
>;
export const printReceiptSchema = z.strictObject({ id: z.uuidv4() });
export const PRINT_DEFAULTS = {
  spareCount: 1,
  printName: true,
  variants: false,
};

export const printHistoryEntrySchema = z.strictObject({
  id: z.uuid(),
  createdAt: z.iso.datetime(),
  title: z.string(),
  className: z.string(),
  teacher: z.string(),
  studentCount: z.number().int().positive(),
  spareCount: z.number().int().nonnegative(),
  variants: z.boolean(),
});
export const printHistorySchema = z.strictObject({
  items: z.array(printHistoryEntrySchema),
  hasMore: z.boolean(),
});
export const printRecordsSchema = printHistoryEntrySchema.extend({
  rows: z.array(
    z.strictObject({
      name: z.string(),
      ordinal: z.number().int().positive().nullable(),
      spare: z.boolean(),
      copy: z.number().int().positive(),
      version: z.number().int().positive(),
      record: scanRecordRowSchema.nullable(),
    }),
  ),
});
export type PrintHistory = z.infer<typeof printHistorySchema>;
export type PrintRecords = z.infer<typeof printRecordsSchema>;
