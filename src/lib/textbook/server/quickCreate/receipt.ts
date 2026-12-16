import "server-only";

import { z } from "zod";
import { quickCreateResultSchema } from "@/contracts/textbookQuickCreate.contract";

export const quickCreateReceiptSchema = quickCreateResultSchema.extend({
  pageFill: z
    .strictObject({
      targetProblemCount: z.number().int().nonnegative(),
      baseProblemCount: z.number().int().nonnegative(),
      addedProblemCount: z.number().int().nonnegative(),
      supplyShortPages: z.number().int().nonnegative(),
      measured: z.boolean(),
    })
    .optional(),
});

export type QuickCreateReceipt = z.infer<typeof quickCreateReceiptSchema>;
