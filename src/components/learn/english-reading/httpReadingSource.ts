/** 지문 과제 — 학생 API 에 붙은 원천. 주소는 경로 표(`readingTaskRoutes.ts`)의 학생 뿌리 하나다. */
import { z } from "zod";

import {
  englishReadingStudentTaskSchema,
  englishReadingStudentViewSchema,
} from "@/contracts/englishReadingStudent.contract";
import {
  englishReadingWeeklyResultSchema,
  englishReadingWeeklyViewSchema,
} from "@/contracts/englishReadingWeekly.contract";
import { READING_STUDENT_BASE } from "@/lib/readingTaskRoutes";

import {
  ReadingSourceError,
  type ReadingSource,
  type ReadingWeeklySource,
} from "./source";

const errorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  body?: unknown,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${READING_STUDENT_BASE}/${path}`, {
      method: body === undefined ? "GET" : "POST",
      cache: "no-store",
      credentials: "same-origin",
      ...(body === undefined
        ? {}
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          }),
    });
  } catch {
    throw new ReadingSourceError(
      "연결이 끊겼습니다. 잠시 뒤 다시 시도해 주세요.",
      0,
      "NETWORK",
    );
  }
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const error = errorSchema.safeParse(payload);
    throw new ReadingSourceError(
      error.success
        ? error.data.error.message
        : "요청을 확인하지 못했습니다. 다시 시도해 주세요.",
      response.status,
      error.success ? error.data.error.code : "UNKNOWN",
    );
  }
  const parsed = z.object({ data: schema }).safeParse(payload);
  if (!parsed.success)
    throw new ReadingSourceError(
      "과제를 확인하지 못했습니다. 다시 불러와 주세요.",
      502,
      "BAD_RESPONSE",
    );
  return parsed.data.data;
}

export function createHttpReadingSource(): ReadingSource & ReadingWeeklySource {
  const task = (id: string, tail = "") =>
    `tasks/${encodeURIComponent(id)}${tail}`;
  const view = englishReadingStudentViewSchema;
  return {
    tasks: () => request("tasks", z.array(englishReadingStudentTaskSchema)),
    view: (id) => request(task(id), view),
    start: (id, input) => request(task(id, "/start"), view, input),
    save: (id, input) => request(task(id, "/answers"), view, input),
    submit: (id, input) => request(task(id, "/submit"), view, input),
    review: (id, input) => request(task(id, "/review"), view, input),
    weekly: () => request("weekly", englishReadingWeeklyViewSchema),
    answerWeekly: (input) =>
      request("weekly/answers", englishReadingWeeklyResultSchema, input),
  };
}
