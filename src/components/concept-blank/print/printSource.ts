import type { z } from "zod";
import {
  printHistorySchema,
  printRecordsSchema,
  printReceiptSchema,
  printRosterSchema,
  printSetupSchema,
  type ConceptBlankPrintInput,
} from "@/contracts/conceptBlankPrint.contract";
const path = "/api/concept-blank/scan/print-batches";
async function send<T>(
  schema: z.ZodType<T>,
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const response = await fetch(path, {
    method: body ? "POST" : "GET",
    credentials: "same-origin",
    cache: "no-store",
    signal,
    ...(body
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {}),
  }).catch(() => {
    throw new Error("서버에 연결하지 못했습니다. 잠시 뒤 다시 시도해 주세요.");
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok)
    throw new Error(
      typeof payload?.error?.message === "string"
        ? payload.error.message
        : "인쇄 자료를 확인하지 못했습니다.",
    );
  const result = schema.safeParse(payload?.data);
  if (!result.success)
    throw new Error("인쇄 응답을 읽지 못했습니다. 다시 시도해 주세요.");
  return result.data;
}
export const printSource = {
  setup: (signal: AbortSignal) => send(printSetupSchema, undefined, signal),
  roster: (classId: string, signal: AbortSignal) =>
    send(printRosterSchema, { action: "roster", classId }, signal),
  issue: (input: ConceptBlankPrintInput) =>
    send(printReceiptSchema, { action: "issue", input }),
  history: (q: string, offset: number, signal: AbortSignal) =>
    send(printHistorySchema, { action: "history", q, offset }, signal),
  records: (id: string, signal: AbortSignal) =>
    send(printRecordsSchema, { action: "records", id }, signal),
};
export const printError = (cause: unknown) =>
  cause instanceof Error ? cause.message : "자료를 불러오지 못했습니다.";
