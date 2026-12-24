/**
 * 지문 과제 API — 경로 나누기 · 본문 읽기 · 오류 꼴. 서비스와 스위치는 주입이다(시험이 그대로 부른다).
 *
 * 경로 표는 `src/lib/readingTaskRoutes.ts` 한 곳이다. 여기는 그 표의 줄마다 손잡이를 단다 — 손잡이 표의 형(`Record<…RouteKey, …>`)이
 * 표의 줄을 빠짐없이 요구하므로, 표에 줄을 더하고 손잡이를 잊으면 타입 검사가 운다. 관문(교사 `accountRouteAccess.ts` · 학생
 * `studentRouteAccess.ts`)도 같은 표를 읽는다.
 *
 *   교사 `/api/english/reading/…`        — 은행 지문 미리보기 · 과제 내기 · 목록 · 한 벌 · 취소 · 정답 열기 · 학생의 답과 판정 · 횟수 더 열기 · 대상에서 빼기 ·
 *                                          학생의 주간 오답 · AI 판정 제안 켜고 끄기
 *   학생 `/api/english/learn/reading/…`  — 받은 과제 · 본인 과제 · 시작 · 답 저장 · 제출 · 해설 확인 · 내 학습 · 주간 오답과 다시 풀기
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
  /** 이 학생의 결과가 바뀌었다(제출 · 판정 저장 · 대상에서 빼기가 끝난 뒤) — 에이와에 «가져가라» 신호. 기다리지 않고 던지지 않는다. */
  graded: (studentId: string) => void;
  /** 이 지점의 과제를 취소했다 — 같은 신호를 그 지점의 연결로. 지점이 없는 과제에는 부르지 않는다(에이와로 나가는 결과가 없다). */
  cancelled: (branchId: string) => void;
  /** «AI 판정 제안»을 켜거나 껐다 — 감사 기록. 던지지 않는다. */
  switched: (userId: string, on: boolean) => Promise<void>;
}

/**
 * 본문 상한 — 학생이 한 번에 보내는 답은 100개 × 3,000자까지다(계약 `englishReadingStudentSaveSchema`). 한글은 글자마다 3바이트라
 * 가득 채우면 900 KiB 에 가깝다. 계약이 받는 것을 이 문이 먼저 자르지 않게 넉넉히 둔다(교훈 2026-10-21 «본문 상한»).
 */
const MAX_BODY_BYTES = 1024 * 1024;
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

/** 본문 — 없으면 빈 객체(꼴이 틀린 것은 서비스의 계약이 거른다) */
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

interface Context {
  service: ReadingService;
  request: Request;
  /** 경로의 `{id}` 자리 값(차례대로 · uuid 로 거른 것) */
  ids: string[];
  graded: ReadingHttpDeps["graded"];
  cancelled: ReadingHttpDeps["cancelled"];
  switched: ReadingHttpDeps["switched"];
}
type Handler<Who> = (context: Context & Who) => Promise<Response>;

const TEACHER_HANDLERS: Record<
  ReadingTeacherRouteKey,
  Handler<{ access: ReadingTeacherAccess }>
> = {
  "GET classes": async (c) => ok(await c.service.classes(c.access)),
  "GET sets": async (c) => ok(await c.access.setOptions()),
  "GET bank/{id}": async (c) =>
    ok(await c.service.bankUnit(c.access, c.ids[0]!)),
  "GET tasks": async (c) => ok(await c.service.listTasks(c.access)),
  "POST tasks": async (c) => {
    const result = await c.service.createTask(c.access, await body(c.request));
    return ok(result.task, result.created ? 201 : 200);
  },
  "GET tasks/{id}": async (c) => ok(await c.service.task(c.access, c.ids[0]!)),
  "POST tasks/{id}/cancel": async (c) => {
    const { branchId } = await c.service.cancelTask(c.access, c.ids[0]!);
    if (branchId) c.cancelled(branchId);
    return ok(await c.service.task(c.access, c.ids[0]!));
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
  // 제안은 점수를 바꾸지 않는다 — `graded` 를 부르지 않는다
  "POST tasks/{id}/students/{id}/suggestions": async (c) =>
    ok(await c.service.suggest(c.access, c.ids[0]!, c.ids[1]!)),
  "POST tasks/{id}/students/{id}/attempts": async (c) => {
    await c.service.grantAttempts(
      c.access,
      c.ids[0]!,
      c.ids[1]!,
      await body(c.request),
    );
    return ok(await c.service.studentRecord(c.access, c.ids[0]!, c.ids[1]!));
  },
  "POST tasks/{id}/students/{id}/revoke": async (c) => {
    await c.service.revokeTarget(c.access, c.ids[0]!, c.ids[1]!);
    c.graded(c.ids[1]!);
    return ok(await c.service.studentRecord(c.access, c.ids[0]!, c.ids[1]!));
  },
  "GET students/{id}/weekly": async (c) =>
    ok(await c.service.studentWeekly(c.access, c.ids[0]!)),
  "GET suggestion-switch": async (c) =>
    ok(await c.service.suggestionSwitch(c.access)),
  "POST suggestion-switch": async (c) => {
    const now = await c.service.setSuggestionSwitch(
      c.access,
      await body(c.request),
    );
    await c.switched(c.access.viewer.id, now.on);
    return ok(now);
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
    ok(await c.service.start(c.session, c.ids[0]!, await body(c.request))),
  "POST tasks/{id}/answers": async (c) =>
    ok(await c.service.save(c.session, c.ids[0]!, await body(c.request))),
  "POST tasks/{id}/presence": async (c) => {
    await c.service.presence(c.session, c.ids[0]!, await body(c.request));
    return ok(null);
  },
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
    ok(await c.service.review(c.session, c.ids[0]!, await body(c.request))),
  "GET analysis": async (c) => ok(await c.service.studentAnalysis(c.session)),
  "GET weekly": async (c) => ok(await c.service.weekly(c.session)),
  // 다시 푼 답은 과제의 결과가 아니다 — `graded` 를 부르지 않는다
  "POST weekly/answers": async (c) =>
    ok(await c.service.answerWeekly(c.session, await body(c.request))),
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
    cancelled: deps.cancelled,
    switched: deps.switched,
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
