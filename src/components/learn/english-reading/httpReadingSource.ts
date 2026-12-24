/** 지문 과제 — 학생 API 에 붙은 원천. 주소는 경로 표(`readingTaskRoutes.ts`)의 학생 뿌리 하나다. */
import { z } from "zod";

import { englishReadingAnalysisSchema } from "@/contracts/englishReadingAnalysis.contract";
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
  type ReadingAnalysisSource,
  type ReadingSource,
  type ReadingWeeklySource,
} from "./source";

const errorSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});

/**
 * 화면이 닫혀도 끝까지 보낼 본문의 크기 — 브라우저는 닫힌 화면의 요청을 모두 더해 64KB 까지만 받고, 넘으면 요청째 거절한다.
 * 한글은 글자마다 3바이트다. 이보다 긴 답은 보통 요청으로 보낸다.
 */
const KEEPALIVE_CHARS = 18_000;

async function request<T>(
  path: string,
  schema: z.ZodType<T>,
  body?: unknown,
): Promise<T> {
  let response: Response;
  const text = body === undefined ? undefined : JSON.stringify(body);
  try {
    response = await fetch(`${READING_STUDENT_BASE}/${path}`, {
      method: text === undefined ? "GET" : "POST",
      cache: "no-store",
      credentials: "same-origin",
      ...(text === undefined
        ? {}
        : {
            headers: { "Content-Type": "application/json" },
            body: text,
            keepalive: text.length <= KEEPALIVE_CHARS,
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

export function createHttpReadingSource(): ReadingSource &
  ReadingWeeklySource &
  ReadingAnalysisSource {
  const task = (id: string, tail = "") =>
    `tasks/${encodeURIComponent(id)}${tail}`;
  const view = englishReadingStudentViewSchema;
  return {
    tasks: () => request("tasks", z.array(englishReadingStudentTaskSchema)),
    view: (id) => request(task(id), view),
    start: (id, input) => request(task(id, "/start"), view, input),
    save: (id, input) => request(task(id, "/answers"), view, input),
    submit: (id, input) => request(task(id, "/submit"), view, input),
    presence: (id, input) =>
      request(task(id, "/presence"), z.unknown(), input).then(() => {}),
    review: (id, input) => request(task(id, "/review"), view, input),
    analysis: () => request("analysis", englishReadingAnalysisSchema),
    weekly: () => request("weekly", englishReadingWeeklyViewSchema),
    answerWeekly: (input) =>
      request("weekly/answers", englishReadingWeeklyResultSchema, input),
  };
}
