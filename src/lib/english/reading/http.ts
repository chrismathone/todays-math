/**
 * 지문 과제 API — 경로 나누기 · 본문 읽기 · 오류 꼴. 서비스와 스위치는 주입이다(시험이 그대로 부른다).
 *
 * 경로 표는 `src/lib/readingTaskRoutes.ts` 한 곳이다. 여기는 그 표의 줄마다 손잡이를 단다 — 손잡이 표의 형(`Record<…RouteKey, …>`)이
 * 표의 줄을 빠짐없이 요구하므로, 표에 줄을 더하고 손잡이를 잊으면 타입 검사가 운다. 관문(교사 `accountRouteAccess.ts` · 학생
 * `studentRouteAccess.ts`)도 같은 표를 읽는다.
 *
 *   교사 `/api/english/reading/…`        — 과제 내기 · 목록 · 한 벌 · 취소 · 정답 열기 · 학생의 답과 판정 · 횟수 더 열기 · 대상에서 빼기
 *   학생 `/api/english/learn/reading/…`  — 받은 과제 · 본인 과제 · 시작 · 답 저장 · 제출 · 해설 확인
 *
 * 스위치(`ENGLISH_READING_TASK`)가 꺼져 있으면 전부 404. 쓰기는 같은 사이트 요청만. 응답은 `{ data }`, 거절은 `{ error: { code, message } }`.
 */
import { z } from "zod";

import type { StudentSession } from "@/contracts/studentAccount.contract";
import {
  READING_STUDENT_ROUTES,
  READING_TEACHER_ROUTES,
  type ReadingStudentRouteKey,
  type ReadingTeacherRouteKey,
} from "@/lib/readingTaskRoutes";

import type {
  ReadingService,
  ReadingStudentSession,
  ReadingTaskDetail,
  ReadingTeacherAccess,
} from "./service";
import { ReadingError } from "./store";

export type ReadingActor =
  | { kind: "teacher"; userId: string }
  | { kind: "student"; session: StudentSession };

export interface ReadingHttpDeps {
  service: ReadingService;
  enabled: () => boolean;
  sameOrigin: (request: Request) => boolean;
  /** 교사의 범위(세트 · 반 · 학생) — 메뉴가 없거나 계정이 막혔으면 `ReadingError` 를 던진다 */
  teacher: (userId: string) => Promise<ReadingTeacherAccess>;
  /** 학생 계정이 지금도 살아 있는지 본 뒤의 학생 — 막혔으면 `ReadingError` 를 던진다 */
  student: (session: StudentSession) => Promise<ReadingStudentSession>;
  /**
   * 이 학생의 결과가 바뀌었다(제출 · 판정 저장 · 대상에서 빼기 · 과제 취소가 끝난 뒤) — 에이와에 «가져가라» 신호. 기다리지 않고 던지지 않는다.
   * 에이와는 신호 하나에 그 연결의 날들을 다시 가져가므로 취소는 학생 하나면 된다(`signalStudentOf`).
   */
  graded: (studentId: string) => void;
}

/**
 * 본문 상한 — 학생이 한 번에 보내는 답은 30개 × 3,000자까지다(계약 `englishReadingStudentSaveSchema`). 한글은 글자마다 3바이트라
 * 가득 채우면 270 KiB 를 넘는다. 계약이 받는 것을 이 문이 먼저 자르지 않게 넉넉히 둔다(교훈 2026-10-21 «본문 상한»).
 */
const MAX_BODY_BYTES = 512 * 1024;
const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const ok = (data: unknown, status = 200) =>
  Response.json({ data }, { status, headers: HEADERS });
const fail = (
  status: number,
  code: string,
  message: string,
  detail?: Record<string, unknown>,
) =>
  Response.json(
    { ...detail, error: { code, message } },
    { status, headers: HEADERS },
  );
const notFound = () => fail(404, "NOT_FOUND", "과제를 찾을 수 없습니다.");

/** 본문 — 없으면 빈 객체(시작 · 취소처럼 보낼 것이 없는 요청) */
async function body(request: Request): Promise<unknown> {
  const tooLarge = () =>
    new ReadingError(413, "PAYLOAD_TOO_LARGE", "요청 본문이 너무 큽니다.");
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES)
    throw tooLarge();
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES)
    throw tooLarge();
  if (!text.trim()) return {};
  try {
    return JSON.parse(text);
  } catch {
    throw new ReadingError(
      400,
      "VALIDATION_ERROR",
      "JSON 본문을 확인해 주세요.",
    );
  }
}

const uuid = z.uuid();
const grantSchema = z.strictObject({ count: z.number().int().min(1).max(5) });

interface Context {
  service: ReadingService;
  request: Request;
  /** 경로의 `{id}` 자리 값(차례대로 · uuid 로 거른 것) */
  ids: string[];
  graded: ReadingHttpDeps["graded"];
}
type Handler<Who> = (context: Context & Who) => Promise<Response>;

/**
 * 과제를 취소한 뒤 신호를 보낼 학생 하나 — 에이와에 결과가 가 있을 학생(제출했고 빼지 않은 학생)을 먼저, 없으면 첫 대상.
 * 고른 학생이 에이와에 묶이지 않은 학생이면 신호가 가지 않는다 — 그때는 에이와가 때맞춰 다시 가져갈 때 맞는다.
 */
const signalStudentOf = (task: ReadingTaskDetail) =>
  (
    task.targets.find(
      (target) =>
        !target.revokedAt && target.attempts.some((a) => a.submittedAt),
    ) ?? task.targets[0]
  )?.studentId;

const TEACHER_HANDLERS: Record<
  ReadingTeacherRouteKey,
  Handler<{ access: ReadingTeacherAccess }>
> = {
  "GET classes": async (c) => ok(await c.service.classes(c.access)),
  "GET tasks": async (c) => ok(await c.service.listTasks(c.access)),
  "POST tasks": async (c) => {
    const result = await c.service.createTask(c.access, await body(c.request));
    return ok(result.task, result.created ? 201 : 200);
  },
  "GET tasks/{id}": async (c) => ok(await c.service.task(c.access, c.ids[0]!)),
  "POST tasks/{id}/cancel": async (c) => {
    await c.service.cancelTask(c.access, c.ids[0]!);
    const task = await c.service.task(c.access, c.ids[0]!);
    const studentId = signalStudentOf(task);
    if (studentId) c.graded(studentId);
    return ok(task);
  },
  "POST tasks/{id}/release": async (c) => {
    await c.service.releaseAnswers(c.access, c.ids[0]!);
    return ok(await c.service.task(c.access, c.ids[0]!));
  },
  "GET tasks/{id}/students/{id}": async (c) =>
    ok(await c.service.studentRecord(c.access, c.ids[0]!, c.ids[1]!)),
  "POST tasks/{id}/students/{id}/verdicts": async (c) => {
    const record = await c.service.judge(
      c.access,
      c.ids[0]!,
      c.ids[1]!,
      await body(c.request),
    );
    c.graded(record.studentId);
    return ok(record);
  },
  "POST tasks/{id}/students/{id}/attempts": async (c) => {
    const input = grantSchema.safeParse(await body(c.request));
    if (!input.success)
      throw new ReadingError(
        400,
        "VALIDATION_ERROR",
        "더 열 횟수는 1 ~ 5 입니다.",
      );
    await c.service.grantAttempts(
      c.access,
      c.ids[0]!,
      c.ids[1]!,
      input.data.count,
    );
    return ok(await c.service.studentRecord(c.access, c.ids[0]!, c.ids[1]!));
  },
  "POST tasks/{id}/students/{id}/revoke": async (c) => {
    await c.service.revokeTarget(c.access, c.ids[0]!, c.ids[1]!);
    c.graded(c.ids[1]!);
    return ok(await c.service.studentRecord(c.access, c.ids[0]!, c.ids[1]!));
  },
};

const STUDENT_HANDLERS: Record<
  ReadingStudentRouteKey,
  Handler<{ session: ReadingStudentSession }>
> = {
  "GET tasks": async (c) => ok(await c.service.studentTasks(c.session)),
  "GET tasks/{id}": async (c) =>
    ok(await c.service.studentView(c.session, c.ids[0]!)),
  "POST tasks/{id}/start": async (c) =>
    ok(await c.service.start(c.session, c.ids[0]!)),
  "POST tasks/{id}/answers": async (c) =>
    ok(await c.service.save(c.session, c.ids[0]!, await body(c.request))),
  "POST tasks/{id}/submit": async (c) => {
    const view = await c.service.submit(
      c.session,
      c.ids[0]!,
      await body(c.request),
    );
    c.graded(c.session.studentId);
    return ok(view);
  },
  "POST tasks/{id}/review": async (c) =>
    ok(await c.service.review(c.session, c.ids[0]!)),
};

/** 표의 줄 가운데 방법 · 경로가 맞는 것 — `{id}` 자리가 uuid 가 아니면 없는 것으로 본다 */
function match(
  routes: readonly { method: string; path: string }[],
  method: string,
  path: readonly string[],
): { key: string; ids: string[] } | null {
  for (const route of routes) {
    if (route.method !== method) continue;
    const parts = route.path.split("/");
    if (
      parts.length !== path.length ||
      !parts.every((part, i) => part === "{id}" || part === path[i])
    )
      continue;
    const ids = parts.flatMap((part, i) => (part === "{id}" ? [path[i]!] : []));
    if (ids.some((id) => !uuid.safeParse(id).success)) return null;
    return { key: `${route.method} ${route.path}`, ids };
  }
  return null;
}

export async function handleReadingHttp(
  request: Request,
  path: readonly string[],
  actor: ReadingActor,
  deps: ReadingHttpDeps,
): Promise<Response> {
  if (!deps.enabled()) return notFound();
  const { method } = request;
  const found = match(
    actor.kind === "teacher" ? READING_TEACHER_ROUTES : READING_STUDENT_ROUTES,
    method,
    path,
  );
  if (!found) return notFound();
  if (method !== "GET" && method !== "HEAD" && !deps.sameOrigin(request))
    return fail(403, "FORBIDDEN", "같은 사이트에서 요청해 주세요.");
  const context = {
    service: deps.service,
    request,
    ids: found.ids,
    graded: deps.graded,
  };
  try {
    if (actor.kind === "student")
      return await STUDENT_HANDLERS[found.key as ReadingStudentRouteKey]({
        ...context,
        session: await deps.student(actor.session),
      });
    return await TEACHER_HANDLERS[found.key as ReadingTeacherRouteKey]({
      ...context,
      access: await deps.teacher(actor.userId),
    });
  } catch (error) {
    if (error instanceof ReadingError)
      return fail(error.status, error.code, error.message, error.detail);
    throw error;
  }
}
