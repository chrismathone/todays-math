/**
 * 지문 과제 교사 화면의 운영 원천 — `/api/english/reading/…`(`readingTaskRoutes.ts` 의 교사 표)와, 고를 세트는 문제 보관함이
 * 읽는 주소(`/api/english/exams` · `…/{id}/sets`) 그대로다. 두 쪽 다 `{ data }` 봉투, 거절은 `{ error: { code, message } }`.
 */
import {
  englishExamListResponseSchema,
  englishSetListResponseSchema,
} from "@/contracts/english.contract";
import { kstDateOf } from "@/lib/kstDate";
import { READING_TEACHER_BASE } from "@/lib/readingTaskRoutes";

import { examLabel } from "../englishClient";
import {
  ReadingRequestError,
  type ReadingClassOption,
  type ReadingFreezeIssue,
  type ReadingSetOption,
  type ReadingStudentRecord,
  type ReadingTaskDetail,
  type ReadingTaskSource,
  type ReadingTaskSummary,
} from "./source";

const isIssues = (value: unknown): value is ReadingFreezeIssue[] =>
  Array.isArray(value) &&
  value.every(
    (issue) =>
      typeof (issue as { message?: unknown } | null)?.message === "string",
  );

async function call(
  url: string,
  init: RequestInit = {},
): Promise<{ status: number; body: unknown }> {
  const response = await fetch(url, { cache: "no-store", ...init });
  // 본문이 JSON 이 아닌 응답(502 등)은 상태로만 판단한다
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const refused = body as {
      error?: { code?: unknown; message?: unknown };
      issues?: unknown;
    } | null;
    const { code, message } = refused?.error ?? {};
    throw new ReadingRequestError(
      typeof message === "string" ? message : "",
      response.status,
      typeof code === "string" ? code : "",
      isIssues(refused?.issues) ? refused.issues : [],
    );
  }
  return { status: response.status, body };
}

const dataOf = <T>({ body }: { body: unknown }) => (body as { data: T }).data;

export function createHttpReadingTaskSource(): ReadingTaskSource {
  const read = async <T>(path: string, signal?: AbortSignal) =>
    dataOf<T>(await call(`${READING_TEACHER_BASE}/${path}`, { signal }));
  const send = (path: string, payload?: unknown) =>
    call(`${READING_TEACHER_BASE}/${path}`, {
      method: "POST",
      ...(payload === undefined
        ? {}
        : {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          }),
    });
  const student = (taskId: string, studentId: string) =>
    `tasks/${taskId}/students/${studentId}`;

  return {
    today: () => kstDateOf(new Date()),
    classes: (signal) => read<ReadingClassOption[]>("classes", signal),
    async sets(signal) {
      const exams = englishExamListResponseSchema.parse(
        (await call("/api/english/exams", { signal })).body,
      ).data;
      const lists = await Promise.all(
        exams.map(async (exam) => {
          const { body } = await call(`/api/english/exams/${exam.id}/sets`, {
            signal,
          });
          return englishSetListResponseSchema
            .parse(body)
            .data.map((set): ReadingSetOption => ({
              id: set.id,
              title: set.title,
              examId: exam.id,
              exam: `${exam.school} · ${examLabel(exam)}`,
              status: set.status,
              questions: set.questionCount,
            }));
        }),
      );
      return lists.flat();
    },
    tasks: (signal) => read<ReadingTaskSummary[]>("tasks", signal),
    task: (id, signal) => read<ReadingTaskDetail>(`tasks/${id}`, signal),
    async create(input) {
      const response = await send("tasks", input);
      return {
        task: dataOf<ReadingTaskDetail>(response),
        created: response.status === 201,
      };
    },
    cancel: async (id) =>
      dataOf<ReadingTaskDetail>(await send(`tasks/${id}/cancel`)),
    release: async (id) =>
      dataOf<ReadingTaskDetail>(await send(`tasks/${id}/release`)),
    record: (taskId, studentId, signal) =>
      read<ReadingStudentRecord>(student(taskId, studentId), signal),
    judge: async (taskId, studentId, input) =>
      dataOf<ReadingStudentRecord>(
        await send(`${student(taskId, studentId)}/verdicts`, input),
      ),
    grant: async (taskId, studentId, count) =>
      dataOf<ReadingStudentRecord>(
        await send(`${student(taskId, studentId)}/attempts`, { count }),
      ),
    revoke: async (taskId, studentId) =>
      dataOf<ReadingStudentRecord>(
        await send(`${student(taskId, studentId)}/revoke`),
      ),
  };
}
