import { z } from "zod";

export const watchKindSchema = z.enum([
  "playing",
  "heartbeat",
  "paused",
  "ended",
  "hidden",
  "buffering",
  "error",
  "rate",
  "seek",
]);
export const watchEventSchema = z.strictObject({
  sessionId: z.uuid(),
  sequence: z.number().int().min(1).max(2_147_483_647),
  kind: watchKindSchema,
  positionMs: z.number().int().min(0).max(2_147_483_647),
  playbackRate: z.number().positive().max(2).multipleOf(0.01),
});
export const lectureWatchOpenSchema = z.strictObject({
  source: z.enum(["list", "student_srs"]),
  lectureId: z.uuid(),
  providerVideoId: z.string().min(1).max(100),
});
export const qrWatchOpenSchema = z.strictObject({
  slug: z.string().regex(/^[A-Za-z0-9_-]{16,100}$/),
  providerVideoId: z.string().min(1).max(100),
});
export const watchIntervalsSchema = z
  .array(z.tuple([z.number().int().min(0), z.number().int().positive()]))
  .refine((value) =>
    value.every(
      ([start, end], i) => start < end && (i === 0 || value[i - 1]![1] < start),
    ),
  );

export const watchEvidenceProgressSchema = z.strictObject({
  maxSeconds: z.number().int().nonnegative(),
  percent: z.number().int().min(0).max(100),
  completed: z.boolean(),
});
export type WatchEvidenceProgress = z.infer<typeof watchEvidenceProgressSchema>;
