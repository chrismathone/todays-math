/**
 * f1f06135e^(교재 제작 탭 H1 이전) 화면이 쓰던 교재 요약 계약 그대로 — 옛 탭이 새 서버의 응답을 읽는지 견준다(codex 재검토 2).
 * 지금 계약에서 만들어 내지 않는다(새 칸이 생기면 같이 넓어져 시험이 눈이 먼다). 이 파일은 고치지 않는다.
 */
import { z } from "zod";

import {
  textbookEditionDetailSchema,
  textbookVisibilitySchema,
} from "@/contracts/textbook.contract";
import {
  textbookDateSchema,
  textbookTitleSchema,
} from "@/contracts/textbookPrimitives.contract";

export const oldTextbookBookSummarySchema = z.strictObject({
  id: z.uuid(),
  ownerId: z.uuid(),
  ownerName: z.string().max(100),
  isOwner: z.boolean(),
  title: textbookTitleSchema,
  visibility: textbookVisibilitySchema,
  sharedBranchId: z.uuid().nullable(),
  archivedAt: textbookDateSchema.nullable(),
  createdAt: textbookDateSchema,
  updatedAt: textbookDateSchema,
  draftEditionId: z.uuid().nullable(),
  latestPublishedEditionId: z.uuid().nullable(),
  overview: z
    .strictObject({
      schoolLevel: z.string().max(12).nullable(),
      grade: z.int().nullable(),
      semester: z.int().nullable(),
      firstSection: z.string().max(300).nullable(),
      lastSection: z.string().max(300).nullable(),
      sectionUnitCount: z.int().min(0),
      problemCount: z.int().min(0),
      sectionCount: z.int().min(0),
      mode: z.enum(["integrated", "concept", "practice"]).nullable().optional(),
      pageTarget: z.int().min(0).nullable().optional(),
    })
    .nullable()
    .optional(),
});
export const oldTextbookBookListSchema = z.strictObject({
  data: z.array(oldTextbookBookSummarySchema).max(1000),
});
/** 판본 상세의 나머지 칸은 H1 에서 바뀌지 않았다 — 교재 요약 칸만 옛 것으로 */
export const oldTextbookEditionDetailSchema =
  textbookEditionDetailSchema.extend({
    book: oldTextbookBookSummarySchema,
  });
