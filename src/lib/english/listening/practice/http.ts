/**
 * 듣기평가 연습 API(D-166) — 경로 나누기 · 요청 계약 · 오류 꼴. 서비스와 스위치는 주입이다(시험이 그대로 부른다).
 *
 * 학생 `/api/english/learn/listening/practice/…` — 경로 표 `PRACTICE_STUDENT_ROUTES` 하나로 나눈다(아래)
 *   GET sets · GET sets/{id}(문항 차례 · 걸음) · GET me(연습 학년) · GET today · GET calendar?month=(학생 달력) · GET records[?setId=](회차 기록 · 한 번에 맞힘)
 *   POST runs(숙제 번호가 없으면 403 HOMEWORK_ONLY — 이미 열린 판은 그 판) · GET runs/{id} · POST runs/{id}/events
 *   POST exams(403 HOMEWORK_ONLY — 열린 실전은 그 실전 · 되돌리면 숙제 몫에 든 문항이 있는 회차는 409 HOMEWORK_FIRST)
 *   · GET exams/{id}(저장하지 않는다) · POST exams/{id}/events
 *   POST runs/{id}/signals · POST exams/{id}/signals(학습 신호 꾸러미 — `deps.signals` 가 받는다)
 * 교사 `/api/english/listening/practice/…` — 경로 표 `PRACTICE_TEACHER_ROUTES` 하나로 나눈다(아래)
 *   GET homeworks · POST homeworks · GET homeworks/{id} · POST homeworks/{id}/cancel
 *   GET templates · POST templates · PUT templates/{id} · POST templates/{id}/delete(과제 틀 — 표가 아직 없으면 503)
 *   GET homeworks/{id}/plan?date= · GET homeworks/{id}/check[?month=](없으면 이번 달)
 *   GET students/{id}/report[?from=&to=&homeworkId=](학생 리포트 A4 — 기간은 둘 다 또는 둘 다 빼기 · 빼면 지난달)
 *   GET students/{id}/sets/{setId}/report
 *   GET students/{id}/signals[?from=&to=] · GET students/{id}/sets/{setId}/signals · GET classes/{id}/signals[?from=&to=]
 *   (학습 신호 지표 — `deps.signals` 가 읽는다)
 * 서비스 스위치 `ENGLISH_LISTENING_ENABLED=false` 면 전부 404. 쓰기는 같은 사이트 요청만.
 */
import { ZodError } from "zod";
import type { StudentSession } from "@/contracts/studentAccount.contract";
import {
  practiceCalendarQuerySchema,
  practiceDateSchema,
  practiceExamCommandSchema,
  practiceExamStartSchema,
  practiceMonthSchema,
  practiceRecordsQuerySchema,
  practiceRevisionSchema,
  practiceRunCommandSchema,
  practiceRunStartSchema,
  practiceStudentReportQuerySchema,
  practiceReportNoteSchema,
  practiceTemplateCreateSchema,
  practiceTemplateUpdateSchema,
  practiceUuidSchema,
} from "@/contracts/listeningPracticeHttp.contract";
import { practiceHomeworkCreateSchema } from "@/contracts/listeningPracticeHomework.contract";
import type { PracticeService } from "./service";
import { PracticeError } from "./store";

export type PracticeActor =
  | { kind: "teacher"; userId: string }
  | { kind: "student"; session: StudentSession };

/** 학습 신호(listen-signals)의 경로 하나 — 학생 받기 · 교사 읽기 셋(`./signals/http.ts` 의 `SignalRoute` 와 같은 꼴) */
export type PracticeSignalRoute =
  | { kind: "receive"; target: "run" | "exam"; id: string }
  | { kind: "student"; studentId: string }
  | { kind: "class"; classId: string }
  | { kind: "round"; studentId: string; setId: string };
/**
 * 학습 신호 손잡이(`./signals/http.ts` `signalHandler`). 라우터는 표의 줄로 나누기만 하고, 본문(상한 60 KiB) · 쿼리 · 권한은
 * 신호 쪽이 본다.
 */
export type PracticeSignalHandler = (
  request: Request,
  route: PracticeSignalRoute,
  actor: PracticeActor,
) => Promise<Response>;

/** 과제의 결과가 바뀐 뒤 부르는 자리(에이와에 «가져가라») — 운영 연결만 넣는다. 없거나 던져도 응답은 그대로다 */
export interface PracticeResultHooks {
  /** 학생이 과제의 문항 · 실전을 끝냈다 */
  graded?: (studentId: string) => void;
  /** 교사가 과제를 취소했다 */
  cancelled?: (homeworkId: string) => void;
}

export interface PracticeHttpDeps extends PracticeResultHooks {
  service: PracticeService;
  enabled: () => boolean;
  sameOrigin: (request: Request) => boolean;
  /** 없으면 신호 경로는 503 */
  signals?: PracticeSignalHandler;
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
  const parsed = practiceUuidSchema.safeParse(value);
  if (!parsed.success)
    throw new PracticeError(
      404,
      "NOT_FOUND",
      "듣기평가 연습을 찾을 수 없습니다.",
    );
  return parsed.data;
};

const day = (value: string | undefined) => {
  const parsed = practiceDateSchema.safeParse(value);
  if (!parsed.success)
    throw new PracticeError(
      404,
      "NOT_FOUND",
      "듣기평가 연습을 찾을 수 없습니다.",
    );
  return parsed.data;
};

/** 결과 신호를 부른다 — 신호는 덤이라 실패가 제출 · 취소로 새지 않는다 */
const notify = (send: () => void) => {
  try {
    send();
  } catch {
    // 에이와의 안전망(주기로 가져가기)이 같은 결과를 가져간다
  }
};
/** 끝난 과제 실전이면 신호 — 시각이 끝낸 판은 거절(409)의 `detail.exam` 으로도 온다(그때 저장됐다) */
const examGraded = (
  c: RouteContext & { session: StudentSession },
  view: unknown,
) => {
  const exam = view as { finished?: boolean; homework?: unknown } | undefined;
  if (exam?.finished && exam.homework)
    notify(() => c.graded?.(c.session.studentId));
};

interface RouteContext extends PracticeResultHooks {
  service: PracticeService;
  request: Request;
  url: URL;
  /** 경로의 `{id}` 자리 값(차례대로 · uuid 로 거른 것) */
  ids: string[];
  /** 경로의 `{date}` 자리 값(차례대로 · 학원 날짜 YYYY-MM-DD 로 거른 것 — 아니면 404) */
  dates: string[];
  signals?: PracticeSignalHandler;
}
/** 신호 경로 표의 줄을 신호 쪽에 넘긴다 — 손잡이가 없으면 503 */
const toSignals = (
  c: RouteContext,
  route: PracticeSignalRoute,
  actor: PracticeActor,
) => {
  if (!c.signals)
    throw new PracticeError(
      503,
      "UNAVAILABLE",
      "학습 기록을 읽거나 받을 수 없습니다.",
    );
  return c.signals(c.request, route, actor);
};
/**
 * 경로 표의 한 줄 — `Who` 는 부르는 사람(학생 `{ session }` · 교사 `{ userId }`).
 * 줄은 둘 중 하나다: 이 라우터가 받는 줄(`run`) · 같은 연습 뿌리 아래의 **다른 라우트 파일**이 받는 줄(`file` — 뿌리 뒤의 폴더,
 * 예 `media/[...path]`. Next 는 더 구체적인 폴더를 먼저 고르므로 그 경로는 이 라우터에 오지 않는다 · 와도 404).
 * 다른 파일이 받는 경로도 이 표에 적는다 — 관문과의 전수 시험이 연습 뿌리 폴더의 `route.ts` 를 **전부** 세어 이 표에 맞대기
 * 때문이다(검토 4차 F12 — 표에 없는 라우트 파일은 운다).
 */
export type PracticeRoute<Who> = {
  method: "GET" | "HEAD" | "POST" | "PUT";
  /** `…/practice/` 뒤의 경로 — `{id}` 는 uuid 자리(아니면 404). 끝의 `/**` 는 그 아래 전부(다른 파일이 받는 줄만) */
  path: string;
} & (
  | { run: (c: RouteContext & Who) => Promise<Response>; file?: undefined }
  | { file: string; run?: undefined }
);
/**
 * 학생 경로 표 — **라우터는 이 표 하나로 나눈다**(표에 없으면 404). 관문(`studentRouteAccess.ts` 허용 목록)과는 시험이
 * 짝짓는다: `listeningPracticeRouteAccess.test.ts` 가 학생 라우트 파일을 파일 시스템에서 세어 이 표를 펴고 관문에 하나하나
 * 묻는다 — 표에 줄을 더하거나 이름을 바꾸고 관문을 잊으면 운다(검토 3차 F9 · 교훈 2026-10-20 «학생의 알겠어요가 운영에서 403»).
 */
export const PRACTICE_STUDENT_ROUTES: readonly PracticeRoute<{
  session: StudentSession;
}>[] = [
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
    path: "calendar",
    run: async (c) =>
      ok(
        await c.service.studentCalendar(
          c.session,
          practiceCalendarQuerySchema.parse(
            Object.fromEntries(c.url.searchParams),
          ),
        ),
      ),
  },
  {
    method: "GET",
    path: "analysis",
    run: async (c) => ok(await c.service.studentAnalysis(c.session)),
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
    run: async (c) => {
      const run = await c.service.runCommand(
        c.session,
        c.ids[0]!,
        practiceRunCommandSchema.parse(await body(c.request)),
      );
      if (run.phase === "done" && run.homeworkId)
        notify(() => c.graded?.(c.session.studentId));
      return ok(run);
    },
  },
  {
    // 학습 신호 꾸러미(listen-signals) — 판 주인만 · 끝난 판도 5분 · 같은 꾸러미는 한 번
    method: "POST",
    path: "runs/{id}/signals",
    run: (c) =>
      toSignals(
        c,
        { kind: "receive", target: "run", id: c.ids[0]! },
        { kind: "student", session: c.session },
      ),
  },
  {
    method: "POST",
    path: "exams",
    run: async (c) => {
      const input = practiceExamStartSchema.parse(await body(c.request));
      return ok(
        "homeworkId" in input
          ? await c.service.startHomeworkExam(c.session, input)
          : await c.service.startExam(c.session, input.setId),
        201,
      );
    },
  },
  {
    method: "GET",
    path: "exams/{id}",
    run: async (c) => ok(await c.service.getExam(c.session, c.ids[0]!)),
  },
  {
    method: "POST",
    path: "exams/{id}/events",
    run: async (c) => {
      const command = practiceExamCommandSchema.parse(await body(c.request));
      try {
        const exam = await c.service.examCommand(c.session, c.ids[0]!, command);
        examGraded(c, exam);
        return ok(exam);
      } catch (error) {
        if (error instanceof PracticeError) examGraded(c, error.detail?.exam);
        throw error;
      }
    },
  },
  // 세트 저장소의 음원 · 그림(`media/[...path]` — 이 라우터가 아니다 · 읽기만) — 합칠 때 더한 줄(listen-store ↔ listen-feature)
  ...(["GET", "HEAD"] as const).flatMap((method) =>
    [
      "media/sets/{id}/audio/{id}",
      "media/exams/{id}/items/{id}/audio",
      "media/sets/{id}/images/**",
    ].map((path) => ({ method, path, file: "media/[...path]" })),
  ),
  {
    method: "POST",
    path: "exams/{id}/signals",
    run: (c) =>
      toSignals(
        c,
        { kind: "receive", target: "exam", id: c.ids[0]! },
        { kind: "student", session: c.session },
      ),
  },
];

/**
 * 교사 경로 표 — **라우터는 이 표 하나로 나눈다**(표에 없으면 404). 관문은 `accountRouteAccess.ts` 의
 * `LISTENING_PRACTICE_TEACHER_RULES`(영어듣기 메뉴) — 둘은 `listeningPracticeRouteAccess.test.ts` 가 짝짓는다(교사 라우트 파일을
 * 파일 시스템에서 세어 이 표를 펴고 관문에 묻고, 관문의 줄이 이 표에 다 있는지 본다). 학생 표와 같은 꼴이다.
 */
export const PRACTICE_TEACHER_ROUTES: readonly PracticeRoute<{
  userId: string;
}>[] = [
  {
    method: "GET",
    path: "homeworks",
    run: async (c) => ok(await c.service.listHomeworks(c.userId)),
  },
  {
    method: "POST",
    path: "homeworks",
    run: async (c) =>
      ok(
        await c.service.createHomework(
          c.userId,
          practiceHomeworkCreateSchema.parse(await body(c.request)),
        ),
        201,
      ),
  },
  {
    method: "GET",
    path: "homeworks/{id}",
    run: async (c) => ok(await c.service.getHomework(c.userId, c.ids[0]!)),
  },
  {
    method: "POST",
    path: "homeworks/{id}/cancel",
    run: async (c) => {
      const homework = await c.service.cancelHomework(
        c.userId,
        c.ids[0]!,
        practiceRevisionSchema.parse(await body(c.request)).revision,
      );
      notify(() => c.cancelled?.(homework.homeworkId));
      return ok(homework);
    },
  },
  {
    method: "GET",
    path: "templates",
    run: async (c) => ok(await c.service.listTemplates(c.userId)),
  },
  {
    method: "POST",
    path: "templates",
    run: async (c) =>
      ok(
        await c.service.createTemplate(
          c.userId,
          practiceTemplateCreateSchema.parse(await body(c.request)),
        ),
        201,
      ),
  },
  {
    method: "PUT",
    path: "templates/{id}",
    run: async (c) =>
      ok(
        await c.service.updateTemplate(
          c.userId,
          c.ids[0]!,
          practiceTemplateUpdateSchema.parse(await body(c.request)),
        ),
      ),
  },
  {
    method: "POST",
    path: "templates/{id}/delete",
    run: async (c) =>
      ok(
        await c.service.deleteTemplate(
          c.userId,
          c.ids[0]!,
          practiceRevisionSchema.parse(await body(c.request)).revision,
        ),
      ),
  },
  {
    method: "GET",
    path: "homeworks/{id}/plan",
    run: async (c) =>
      ok(
        await c.service.homeworkPlan(
          c.userId,
          c.ids[0]!,
          practiceDateSchema.parse(c.url.searchParams.get("date")),
        ),
      ),
  },
  {
    method: "GET",
    path: "homeworks/{id}/check",
    run: async (c) => {
      const month = c.url.searchParams.get("month");
      return ok(
        await c.service.homeworkCheck(
          c.userId,
          c.ids[0]!,
          month === null ? undefined : practiceMonthSchema.parse(month),
        ),
      );
    },
  },
  {
    method: "GET",
    path: "students/{id}/report",
    run: async (c) =>
      ok(
        await c.service.studentReport(
          c.userId,
          c.ids[0]!,
          practiceStudentReportQuerySchema.parse(
            Object.fromEntries(c.url.searchParams),
          ),
        ),
      ),
  },
  {
    method: "PUT",
    path: "students/{id}/report-note",
    run: async (c) =>
      ok(
        await c.service.putReportNote(
          c.userId,
          c.ids[0]!,
          practiceReportNoteSchema.parse(await body(c.request)),
        ),
      ),
  },
  {
    method: "GET",
    path: "homeworks/{id}/students/{id}/days/{date}",
    run: async (c) =>
      ok(
        await c.service.homeworkDay(
          c.userId,
          c.ids[0]!,
          c.ids[1]!,
          c.dates[0]!,
        ),
      ),
  },
  {
    method: "GET",
    path: "students/{id}/sets/{id}/report",
    run: async (c) =>
      ok(await c.service.studentRoundReport(c.userId, c.ids[0]!, c.ids[1]!)),
  },
  // 교사 미리 듣기(«회차» 탭 · `preview/[...path]` — 이 라우터가 아니다 · 읽기만) — 합칠 때 더한 줄(listen-store ↔ listen-feature)
  ...(["GET", "HEAD"] as const).flatMap((method) =>
    [
      "preview/sets",
      "preview/sets/{id}",
      "preview/sets/{id}/audio/{id}",
      "preview/sets/{id}/images/**",
      // 직접 만든 듣기
      "preview/own",
      "preview/own/{id}",
      "preview/own/{id}/audio/{id}",
      "preview/own/{id}/images/**",
      // 만든 자료의 지금 모습(발행 전이어도)
      "preview/made/{id}",
      "preview/made/{id}/audio/{id}",
      "preview/made/{id}/images/**",
    ].map((path) => ({ method, path, file: "preview/[...path]" })),
  ),
  // 학습 신호 지표(listen-signals) — 학생 기간[?from=&to=] · 학생 한 회차 · 반[?from=&to=]. 읽기만
  {
    method: "GET",
    path: "students/{id}/signals",
    run: (c) =>
      toSignals(
        c,
        { kind: "student", studentId: c.ids[0]! },
        { kind: "teacher", userId: c.userId },
      ),
  },
  {
    method: "GET",
    path: "students/{id}/sets/{id}/signals",
    run: (c) =>
      toSignals(
        c,
        { kind: "round", studentId: c.ids[0]!, setId: c.ids[1]! },
        { kind: "teacher", userId: c.userId },
      ),
  },
  {
    method: "GET",
    path: "classes/{id}/signals",
    run: (c) =>
      toSignals(
        c,
        { kind: "class", classId: c.ids[0]! },
        { kind: "teacher", userId: c.userId },
      ),
  },
];

/**
 * 표 하나로 나눈다 — 방법 · 경로가 맞는 이 라우터의 줄(`run`)을 부르고, 없으면 404. `{id}` 자리는 uuid 로 거른다(아니면 404).
 * 🔴 `handlePracticeHttp` 는 경로를 이 함수에만 넘긴다 — 표 앞에서 경로를 따로 받지 않는다(검토 4차 S13 · 시험이 글로 잠근다).
 */
async function dispatch<Who>(
  routes: readonly PracticeRoute<Who>[],
  method: string,
  path: readonly string[],
  context: Omit<RouteContext, "ids" | "dates"> & Who,
): Promise<Response> {
  for (const route of routes) {
    if (!route.run || route.method !== method) continue;
    const parts = route.path.split("/");
    if (
      parts.length !== path.length ||
      !parts.every(
        (part, i) => part === "{id}" || part === "{date}" || part === path[i],
      )
    )
      continue;
    return route.run({
      ...context,
      ids: parts.flatMap((part, i) => (part === "{id}" ? [id(path[i])] : [])),
      dates: parts.flatMap((part, i) =>
        part === "{date}" ? [day(path[i])] : [],
      ),
    });
  }
  return notFound();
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
  try {
    if (actor.kind === "student")
      return await dispatch(PRACTICE_STUDENT_ROUTES, method, path, {
        service,
        request,
        url,
        session: actor.session,
        signals: deps.signals,
        graded: deps.graded,
      });
    return await dispatch(PRACTICE_TEACHER_ROUTES, method, path, {
      service,
      request,
      url,
      userId: actor.userId,
      signals: deps.signals,
      cancelled: deps.cancelled,
    });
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
