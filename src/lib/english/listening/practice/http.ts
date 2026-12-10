/**
 * 듣기평가 연습 API(D-166) — 경로 나누기 · 요청 계약 · 오류 꼴. 서비스와 스위치는 주입이다(시험이 그대로 부른다).
 *
 * 학생 `/api/english/learn/listening/practice/…` — 경로 표 `PRACTICE_STUDENT_ROUTES` 하나로 나눈다(아래)
 *   GET sets · GET sets/{id}(문항 차례 · 걸음) · GET me(연습 학년) · GET today · GET records[?setId=](회차 기록 · 한 번에 맞힘)
 *   POST runs · GET runs/{id} · POST runs/{id}/events
 *   POST exams(숙제 몫에 든 문항이 있는 회차는 409 HOMEWORK_FIRST) · GET exams/{id}(저장하지 않는다) · POST exams/{id}/events
 *   POST runs/{id}/signals · POST exams/{id}/signals(학습 신호 꾸러미 — `deps.signals` 가 받는다)
 * 교사 `/api/english/listening/practice/…`
 *   GET homeworks · POST homeworks · GET homeworks/{id} · POST homeworks/{id}/cancel
 *   GET homeworks/{id}/plan?date= · GET homeworks/{id}/check[?month=](없으면 이번 달)
 *   GET students/{id}/report[?from=&to=&homeworkId=](학생 리포트 A4 — 기간은 둘 다 또는 둘 다 빼기 · 빼면 지난달)
 *   GET students/{id}/sets/{setId}/report
 * 서비스 스위치 `ENGLISH_LISTENING_ENABLED=false` 면 전부 404. 쓰기는 같은 사이트 요청만.
 */
import { z, ZodError } from "zod";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import {
  practiceDateSchema,
  practiceExamCommandSchema,
  practiceExamStartSchema,
  practiceHomeworkCreateSchema,
  practiceMonthSchema,
  practiceRecordsQuerySchema,
  practiceRevisionSchema,
  practiceRunCommandSchema,
  practiceRunStartSchema,
  practiceStudentReportQuerySchema,
} from "@/contracts/listeningPracticeHttp.contract";
import type { PracticeService } from "./service";
import { PracticeError } from "./store";

export type PracticeActor =
  | { kind: "teacher"; userId: string }
  | { kind: "student"; session: StudentSession };

/**
 * 학습 신호 꾸러미 받기(listen-signals — `./signals/http.ts`). 라우터는 표의 줄로 나누기만 하고 본문(상한 60 KiB)은 받는 쪽이 읽는다.
 */
export type PracticeSignalReceiver = (
  request: Request,
  target: "run" | "exam",
  id: string,
  session: StudentSession,
) => Promise<Response>;

export interface PracticeHttpDeps {
  service: PracticeService;
  enabled: () => boolean;
  sameOrigin: (request: Request) => boolean;
  /** 없으면 신호 받기는 503 */
  signals?: PracticeSignalReceiver;
}

const MAX_BODY_BYTES = 256 * 1024;
const HEADERS = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const ok = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: HEADERS });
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
const notFound = () =>
  fail(404, "NOT_FOUND", "듣기평가 연습을 찾을 수 없습니다.");

async function body(request: Request): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES)
    throw new PracticeError(
      413,
      "VALIDATION_ERROR",
      "요청 본문이 너무 큽니다.",
    );
  const text = await request.text();
  if (new TextEncoder().encode(text).byteLength > MAX_BODY_BYTES)
    throw new PracticeError(
      413,
      "VALIDATION_ERROR",
      "요청 본문이 너무 큽니다.",
    );
  try {
    return JSON.parse(text);
  } catch {
    throw new PracticeError(
      400,
      "VALIDATION_ERROR",
      "JSON 본문을 확인해 주세요.",
    );
  }
}
const id = (value: string | undefined) => {
  const parsed = z.uuid().safeParse(value);
  if (!parsed.success)
    throw new PracticeError(
      404,
      "NOT_FOUND",
      "듣기평가 연습을 찾을 수 없습니다.",
    );
  return parsed.data;
};

interface StudentRouteContext {
  service: PracticeService;
  session: StudentSession;
  request: Request;
  url: URL;
  /** 경로의 `{id}` 자리 값(차례대로 · uuid 로 거른 것) */
  ids: string[];
  signals?: PracticeSignalReceiver;
}
const receiveSignals = (c: StudentRouteContext, target: "run" | "exam") => {
  if (!c.signals)
    throw new PracticeError(
      503,
      "UNAVAILABLE",
      "학습 기록을 받을 수 없습니다.",
    );
  return c.signals(c.request, target, c.ids[0]!, c.session);
};
export interface PracticeStudentRoute {
  method: "GET" | "POST";
  /** `…/practice/` 뒤의 경로 — `{id}` 는 uuid 자리(아니면 404) */
  path: string;
  run: (c: StudentRouteContext) => Promise<Response>;
}
/**
 * 학생 경로 표 — **라우터는 이 표 하나로 나눈다**(표에 없으면 404). 관문(`studentRouteAccess.ts` 허용 목록)과는 시험이
 * 짝짓는다: `listeningPracticeRouteAccess.test.ts` 가 학생 라우트 파일을 파일 시스템에서 세어 이 표를 펴고 관문에 하나하나
 * 묻는다 — 표에 줄을 더하거나 이름을 바꾸고 관문을 잊으면 운다(검토 3차 F9 · 교훈 2026-10-20 «학생의 알겠어요가 운영에서 403»).
 */
export const PRACTICE_STUDENT_ROUTES: readonly PracticeStudentRoute[] = [
  {
    method: "GET",
    path: "sets",
    run: async (c) => ok(await c.service.sets(c.session)),
  },
  {
    method: "GET",
    path: "sets/{id}",
    run: async (c) => ok(await c.service.setOutline(c.session, c.ids[0]!)),
  },
  {
    method: "GET",
    path: "me",
    run: async (c) => ok(await c.service.me(c.session)),
  },
  {
    method: "GET",
    path: "today",
    run: async (c) => ok(await c.service.today(c.session)),
  },
  {
    method: "GET",
    path: "records",
    run: async (c) =>
      ok(
        await c.service.studentRecords(
          c.session,
          practiceRecordsQuerySchema.parse(
            Object.fromEntries(c.url.searchParams),
          ),
        ),
      ),
  },
  {
    method: "POST",
    path: "runs",
    run: async (c) =>
      ok(
        await c.service.startRun(
          c.session,
          practiceRunStartSchema.parse(await body(c.request)),
        ),
        201,
      ),
  },
  {
    method: "GET",
    path: "runs/{id}",
    run: async (c) => ok(await c.service.getRun(c.session, c.ids[0]!)),
  },
  {
    method: "POST",
    path: "runs/{id}/events",
    run: async (c) =>
      ok(
        await c.service.runCommand(
          c.session,
          c.ids[0]!,
          practiceRunCommandSchema.parse(await body(c.request)),
        ),
      ),
  },
  {
    // 학습 신호 꾸러미(listen-signals) — 판 주인만 · 끝난 판도 5분 · 같은 꾸러미는 한 번
    method: "POST",
    path: "runs/{id}/signals",
    run: (c) => receiveSignals(c, "run"),
  },
  {
    method: "POST",
    path: "exams",
    run: async (c) =>
      ok(
        await c.service.startExam(
          c.session,
          practiceExamStartSchema.parse(await body(c.request)).setId,
        ),
        201,
      ),
  },
  {
    method: "GET",
    path: "exams/{id}",
    run: async (c) => ok(await c.service.getExam(c.session, c.ids[0]!)),
  },
  {
    method: "POST",
    path: "exams/{id}/events",
    run: async (c) =>
      ok(
        await c.service.examCommand(
          c.session,
          c.ids[0]!,
          practiceExamCommandSchema.parse(await body(c.request)),
        ),
      ),
  },
  {
    method: "POST",
    path: "exams/{id}/signals",
    run: (c) => receiveSignals(c, "exam"),
  },
];

/** 표에서 방법 · 경로가 맞는 줄 — `{id}` 자리는 uuid 로 거른다(아니면 404 를 던진다) */
function studentRoute(method: string, path: readonly string[]) {
  for (const route of PRACTICE_STUDENT_ROUTES) {
    if (route.method !== method) continue;
    const parts = route.path.split("/");
    if (
      parts.length !== path.length ||
      !parts.every((part, i) => part === "{id}" || part === path[i])
    )
      continue;
    return {
      route,
      ids: parts.flatMap((part, i) => (part === "{id}" ? [id(path[i])] : [])),
    };
  }
  return null;
}

export async function handlePracticeHttp(
  request: Request,
  path: readonly string[],
  actor: PracticeActor,
  deps: PracticeHttpDeps,
): Promise<Response> {
  if (!deps.enabled()) return notFound();
  const method = request.method;
  if (method !== "GET" && method !== "HEAD" && !deps.sameOrigin(request))
    return fail(403, "FORBIDDEN", "같은 사이트에서 요청해 주세요.");
  const { service } = deps;
  const url = new URL(request.url);
  const [a, b, c, d, e, ...rest] = path;
  try {
    if (actor.kind === "student") {
      const found = studentRoute(method, path);
      if (!found) return notFound();
      return await found.route.run({
        service,
        session: actor.session,
        request,
        url,
        ids: found.ids,
        signals: deps.signals,
      });
    }
    const u = actor.userId;
    if (a === "homeworks" && d === undefined) {
      if (method === "GET" && b === undefined)
        return ok(await service.listHomeworks(u));
      if (method === "POST" && b === undefined)
        return ok(
          await service.createHomework(
            u,
            practiceHomeworkCreateSchema.parse(await body(request)),
          ),
          201,
        );
      if (method === "GET" && b && c === undefined)
        return ok(await service.getHomework(u, id(b)));
      if (method === "POST" && b && c === "cancel")
        return ok(
          await service.cancelHomework(
            u,
            id(b),
            practiceRevisionSchema.parse(await body(request)).revision,
          ),
        );
      if (method === "GET" && b && c === "plan")
        return ok(
          await service.homeworkPlan(
            u,
            id(b),
            practiceDateSchema.parse(url.searchParams.get("date")),
          ),
        );
      if (method === "GET" && b && c === "check") {
        const month = url.searchParams.get("month");
        return ok(
          await service.homeworkCheck(
            u,
            id(b),
            month === null ? undefined : practiceMonthSchema.parse(month),
          ),
        );
      }
    }
    if (
      method === "GET" &&
      a === "students" &&
      c === "report" &&
      d === undefined
    )
      return ok(
        await service.studentReport(
          u,
          id(b),
          practiceStudentReportQuerySchema.parse(
            Object.fromEntries(url.searchParams),
          ),
        ),
      );
    if (
      method === "GET" &&
      a === "students" &&
      c === "sets" &&
      e === "report" &&
      !rest.length
    )
      return ok(await service.studentRoundReport(u, id(b), id(d)));
    return notFound();
  } catch (error) {
    if (error instanceof ZodError)
      return Response.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: "요청 값을 확인해 주세요.",
            details: error.issues.map((i) => ({
              path: i.path.join("."),
              message: i.message,
            })),
          },
        },
        { status: 400, headers: HEADERS },
      );
    if (error instanceof PracticeError)
      return fail(error.status, error.code, error.message, error.detail);
    throw error;
  }
}
